// Checkout strict-selection regression: an explicit/approved offer
// that no longer matches an eligible offer must NEVER silently fall
// back to a different (cheapest) offer — that would open/file a
// purchase the user never approved, at a different retailer/total.
import { describe, test, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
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
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "checkout-strict-owner@example.com", password: "password-owner-1" })).token as string;
});

const offer = (over: Record<string, unknown>) => ({
  retailer: "CheapShop", priceCents: 10000,
  url: "https://www.cheapshop.example/sony-wh-1000xm5/product/1",
  urlKind: "product", note: "Prices checked", totalCents: 10000, deliveryCents: 0,
  score: 80, sellerType: "retailer", title: "Sony WH-1000XM5 headphones",
  stock: "in_stock", imageUrl: "https://cdn.example.com/xm5.jpg", ...over,
});
const trusted = offer({
  retailer: "TrustedShop", priceCents: 15000, totalCents: 15000,
  url: "https://www.trustedshop.example/sony-wh-1000xm5/product/2",
});
const staleUrl = "https://www.goneshop.example/sony-wh-1000xm5/product/9";

async function seedDeal(over: Record<string, unknown> = {}): Promise<number> {
  const [deal] = await db.insert(schema.dealRequests).values({
    userId: 0, query: "Sony WH-1000XM5 headphones", status: "report",
    offersJson: JSON.stringify([offer({}), trusted]),
    verdict: "x", bestPriceCents: 10000, ...over,
  }).returning({ id: schema.dealRequests.id });
  return deal!.id;
}

describe("checkout strict offer selection", () => {
  test("explicit valid alternative is honoured", async () => {
    const dealId = await seedDeal();
    const quote = await call("prepareBuy", { dealId, offerUrl: trusted.url });
    expect(quote.eligible).toBe(true);
    expect(quote.retailer).toBe("TrustedShop");
    expect(quote.totalCents).toBe(15000);
  });

  test("explicit unknown offer does not fall back to cheapest", async () => {
    const dealId = await seedDeal();
    const quote = await call("prepareBuy", { dealId, offerUrl: staleUrl });
    expect(quote.eligible).toBe(false);
    await expect(call("buyDealForMe", { dealId, offerUrl: staleUrl })).rejects.toThrow();
    await expect(call("prepareAgentCheckout", { dealId, offerUrl: staleUrl })).rejects.toThrow();
    const rows = await db.select().from(schema.dealRequests);
    expect(rows.find((r) => r.id === dealId)!.status).toBe("report");
  });

  test("confirm with stale approved offer files nothing", async () => {
    const dealId = await seedDeal({ status: "approved", approvedOfferUrl: staleUrl });
    const before = (await db.select().from(schema.ownedItems)).length;
    await expect(call("confirmDealBought", { dealId })).rejects.toThrow();
    const after = (await db.select().from(schema.ownedItems)).length;
    expect(after).toBe(before);
    const rows = await db.select().from(schema.dealRequests);
    expect(rows.find((r) => r.id === dealId)!.status).toBe("approved");
  });
});
