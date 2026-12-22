// Checkout repeat-reuse regression: prepareAgentCheckout double-tap /
// retry / concurrent calls for the SAME deal+offer+quantity must create
// exactly ONE Shop/UCP checkout and return the same checkoutUrl.
// A different quantity is a different approval and may create anew.
import { describe, test, expect, beforeAll, afterAll } from "vitest";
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
let createCalls = 0;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "checkout-owner@example.com", password: "password-owner-1" })).token as string;
  globalThis.fetch = (async (_input: unknown, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}") as { params?: { name?: string } };
    if (body.params?.name === "create_checkout") {
      createCalls++;
      const n = createCalls;
      // Small delay so concurrent calls genuinely overlap.
      await new Promise((r) => setTimeout(r, 30));
      return new Response(JSON.stringify({
        jsonrpc: "2.0", id: 1,
        result: { structuredContent: {
          continue_url: `https://shop.example/checkout/${n}`,
          currency: "EUR",
          totals: [{ type: "total", amount: 10000 }],
          ucp: { version: "2026-01", payment_handlers: { shop_pay: {} } },
        } },
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
});
afterAll(() => { globalThis.fetch = realFetch; });

const offer = {
  retailer: "CheapShop", priceCents: 10000,
  url: "https://www.cheapshop.example/sony-wh-1000xm5/product/1",
  urlKind: "product", note: "Prices checked", totalCents: 10000, deliveryCents: 0,
  score: 80, sellerType: "retailer", title: "Sony WH-1000XM5 headphones",
  stock: "in_stock", imageUrl: "https://cdn.example.com/xm5.jpg",
  shopVariantId: "gid://shopify/ProductVariant/1", shopDomain: "cheapshop.example",
};

async function seedDeal(): Promise<number> {
  const [deal] = await db.insert(schema.dealRequests).values({
    userId: 0, query: "Sony WH-1000XM5 headphones", status: "report",
    offersJson: JSON.stringify([offer]), verdict: "x", bestPriceCents: 10000,
  }).returning({ id: schema.dealRequests.id });
  return deal!.id;
}

describe("checkout repeat reuse", () => {
  test("retry returns same checkout, creates one", async () => {
    const dealId = await seedDeal();
    const before = createCalls;
    const first = await call("prepareAgentCheckout", { dealId, offerUrl: offer.url });
    const retry = await call("prepareAgentCheckout", { dealId, offerUrl: offer.url });
    expect(first.route).toBe("shop_mcp");
    expect(retry.checkoutUrl).toBe(first.checkoutUrl);
    expect(createCalls - before).toBe(1);
  });

  test("concurrent calls create one checkout, same URL", async () => {
    const dealId = await seedDeal();
    const before = createCalls;
    const results = await Promise.all([
      call("prepareAgentCheckout", { dealId, offerUrl: offer.url }),
      call("prepareAgentCheckout", { dealId, offerUrl: offer.url }),
      call("prepareAgentCheckout", { dealId, offerUrl: offer.url }),
    ]);
    expect(new Set(results.map((r) => r.checkoutUrl)).size).toBe(1);
    expect(createCalls - before).toBe(1);
  });

  test("different quantity creates a new checkout for that quantity", async () => {
    const dealId = await seedDeal();
    const before = createCalls;
    const one = await call("prepareAgentCheckout", { dealId, offerUrl: offer.url, quantity: 1 });
    const two = await call("prepareAgentCheckout", { dealId, offerUrl: offer.url, quantity: 2 });
    const twoRetry = await call("prepareAgentCheckout", { dealId, offerUrl: offer.url, quantity: 2 });
    expect(two.checkoutUrl).not.toBe(one.checkoutUrl);
    expect(twoRetry.checkoutUrl).toBe(two.checkoutUrl);
    expect(createCalls - before).toBe(2);
  });
});
