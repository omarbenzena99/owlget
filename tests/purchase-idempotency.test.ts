// Purchase idempotency regression: double-tap / retry / concurrent
// confirm must file exactly ONE passport and return the same ownedId,
// on every purchase-filing path (confirmDealBought,
// approveDealPurchase, acceptNegotiation).
import { describe, test, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<Record<string, unknown>>;
let ownerToken = "";
const call = (name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
  const def = (Actions as Record<string, { handler: Handler }>)[name];
  if (!def) throw new Error(`missing action ${name}`);
  return def.handler(createCtx(), { ...(ownerToken ? { sessionToken: ownerToken } : {}), ...args } as never);
};

let db: ReturnType<typeof drizzle<typeof schema>>;

beforeAll(async () => {
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "purchase-owner@example.com", password: "password-owner-1" })).token as string;
});

const offer = {
  retailer: "CheapShop", priceCents: 10000,
  url: "https://www.cheapshop.example/sony-wh-1000xm5/product/1",
  urlKind: "product", note: "Prices checked", totalCents: 10000, deliveryCents: 0,
  score: 80, sellerType: "retailer", title: "Sony WH-1000XM5 headphones",
  stock: "in_stock", imageUrl: "https://cdn.example.com/xm5.jpg",
};

async function seedDeal(over: Record<string, unknown> = {}): Promise<number> {
  const [deal] = await db.insert(schema.dealRequests).values({
    userId: 0, query: "Sony WH-1000XM5 headphones", status: "approved",
    offersJson: JSON.stringify([offer]), verdict: "x", bestPriceCents: 10000,
    approvedOfferUrl: offer.url, ...over,
  }).returning({ id: schema.dealRequests.id });
  return deal!.id;
}

const ownedForDeal = async (dealId: number) =>
  db.select().from(schema.ownedItems).where(eq(schema.ownedItems.dealRequestId, dealId));

describe("purchase idempotency", () => {
  test("confirmDealBought retry returns same passport, files one", async () => {
    const dealId = await seedDeal();
    const first = await call("confirmDealBought", { dealId, offerUrl: offer.url });
    const retry = await call("confirmDealBought", { dealId, offerUrl: offer.url });
    expect(retry.ownedId).toBe(first.ownedId);
    expect((await ownedForDeal(dealId)).length).toBe(1);
  });

  test("confirmDealBought concurrent calls file one passport", async () => {
    const dealId = await seedDeal();
    const results = await Promise.allSettled([
      call("confirmDealBought", { dealId, offerUrl: offer.url }),
      call("confirmDealBought", { dealId, offerUrl: offer.url }),
      call("confirmDealBought", { dealId, offerUrl: offer.url }),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled") as PromiseFulfilledResult<Record<string, unknown>>[];
    expect(ok.length).toBeGreaterThanOrEqual(1);
    expect(new Set(ok.map((r) => r.value.ownedId)).size).toBe(1);
    expect((await ownedForDeal(dealId)).length).toBe(1);
    // A later retry still returns that same passport.
    const retry = await call("confirmDealBought", { dealId, offerUrl: offer.url });
    expect(retry.ownedId).toBe(ok[0]!.value.ownedId);
  });

  test("approveDealPurchase retry returns same passport, files one", async () => {
    const dealId = await seedDeal({ status: "report", approvedOfferUrl: null });
    const args = {
      dealId, retailer: "CheapShop", priceCents: 10000,
      name: "Sony WH-1000XM5 headphones", category: "Tech", purchaseDate: "2026-12-12",
    };
    const first = await call("approveDealPurchase", args);
    const retry = await call("approveDealPurchase", args);
    expect(retry.ownedId).toBe(first.ownedId);
    expect((await ownedForDeal(dealId)).length).toBe(1);
  });

  test("acceptNegotiation retry + concurrent file one passport", async () => {
    const [n] = await db.insert(schema.negotiations).values({
      userId: 0, productName: "Sony WH-1000XM5 headphones", retailer: "SellerShop",
      status: "countered", sellerOfferCents: 9000,
    }).returning({ id: schema.negotiations.id });
    const results = await Promise.allSettled([
      call("acceptNegotiation", { id: n!.id, agreedPriceCents: 9000 }),
      call("acceptNegotiation", { id: n!.id, agreedPriceCents: 9000 }),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled") as PromiseFulfilledResult<Record<string, unknown>>[];
    expect(ok.length).toBeGreaterThanOrEqual(1);
    const retry = await call("acceptNegotiation", { id: n!.id, agreedPriceCents: 9000 });
    expect(retry.ownedId).toBe(ok[0]!.value.ownedId);
    const filed = (await db.select().from(schema.ownedItems))
      .filter((o) => o.retailer === "SellerShop" && o.pricePaidCents === 9000);
    expect(filed.length).toBe(1);
  });
});
