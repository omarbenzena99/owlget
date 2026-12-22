// eBay / Awin / Stripe readiness — mock-fetch proofs, no real accounts,
// no secrets, no charges. A readiness test must never PASS on a
// connection that produced nothing usable:
//   • eBay Browse answering with zero usable (EUR/new/relevant) listings
//   • Awin listing feeds whose download then fails, or listing only
//     programmes the publisher has not joined
//   • Stripe env vars that are present but malformed / mode-mismatched
// Run: bun test tests/retailer-readiness.test.ts

import { describe, test, expect, beforeAll, afterAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions, __resetEnvCacheForTests } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<Record<string, unknown>>;
let ownerToken = "";
const call = (name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
  const def = (Actions as Record<string, { handler: Handler }>)[name];
  if (!def) throw new Error(`missing action ${name}`);
  return def.handler(createCtx(), { ...(ownerToken ? { sessionToken: ownerToken } : {}), ...args } as never);
};

// ---- mock network ----------------------------------------------------
let ebayItems: unknown[] = [];
let awinListCsv = "";
let awinDownloadStatus = 200;
const seenUrls: string[] = [];
const realFetch = globalThis.fetch;

const AWIN_FEED_CSV = [
  "aw_deep_link,product_name,search_price,merchant_name,merchant_image_url,aw_image_url,delivery_cost,currency,last_updated",
  "https://www.awin1.com/cread.php?awinmid=1&awinaffid=2,Sony WH-1000XM5 headphones,249.99,ExampleShop,,,0,EUR,2026-12-12",
].join("\n");

function awinList(membership: string): string {
  return [
    "Advertiser ID,Advertiser Name,Primary Region,Membership Status,Datafeed Format,Feed ID,Feed Name,Language,Vertical,Last Imported,Last Checked,No of products,URL",
    `123,ExampleShop DE,DE,${membership},Awin,94888,Default,German,,2026-12-12,2026-12-12,1000,https://example.invalid/feed`,
  ].join("\n");
}

beforeAll(async () => {
  const client = new PGlite();
  __setDbForTests(drizzle(client, { schema }) as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "readiness-owner@example.com", password: "password-owner-1" })).token as string;
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    seenUrls.push(url);
    if (url.includes("api.ebay.com/identity/v1/oauth2/token")) {
      return Response.json({ access_token: "mock-token", expires_in: 7200 });
    }
    if (url.includes("api.ebay.com/buy/browse")) {
      return Response.json({ itemSummaries: ebayItems });
    }
    if (url.includes("awin.com") && (url.includes("feedList") || url.includes("datafeed/list"))) {
      return new Response(awinListCsv, { status: 200, headers: { "Content-Type": "text/csv" } });
    }
    if (url.includes("awin.com") && url.includes("datafeed/download")) {
      return new Response(awinDownloadStatus === 200 ? AWIN_FEED_CSV : "nope", { status: awinDownloadStatus });
    }
    return new Response("not mocked", { status: 404 });
  }) as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = realFetch;
});

describe("eBay readiness test", () => {
  test("zero usable listings is not a PASS", async () => {
    await call("saveEbayCredentials", { clientId: "mock-app-id", clientSecret: "mock-cert", ruName: "mock-runame" });
    ebayItems = [{
      title: "Sony WH-1000XM5 headphones", itemWebUrl: "https://www.ebay.co.uk/itm/1",
      condition: "New", price: { value: "199.99", currency: "GBP" },
    }];
    const res = await call("testRetailerApi", { retailer: "ebay" });
    expect(res.ok).toBe(false);
  });

  test("a usable EUR listing is a PASS", async () => {
    ebayItems = [{
      title: "Sony WH-1000XM5 headphones", itemWebUrl: "https://www.ebay.de/itm/1",
      condition: "New", price: { value: "159.99", currency: "EUR" },
      shippingOptions: [{ shippingCost: { value: "0", currency: "EUR" } }],
    }];
    const res = await call("testRetailerApi", { retailer: "ebay" });
    expect(res.ok).toBe(true);
  });
});

describe("Awin readiness test", () => {
  test("feeds listed but download failing is not a PASS", async () => {
    await call("saveAwinCredentials", { publisherId: "123456", feedApiKey: "mock-feed-key" });
    awinListCsv = awinList("active");
    awinDownloadStatus = 500;
    const res = await call("testRetailerApi", { retailer: "awin" });
    expect(res.ok).toBe(false);
  });

  test("joined programme with a readable feed is a PASS, list call carries the publisher ID", async () => {
    awinDownloadStatus = 200;
    const res = await call("testRetailerApi", { retailer: "awin" });
    expect(res.ok).toBe(true);
    expect(seenUrls.some((u) => u.includes("awin.com") && u.includes("123456"))).toBe(true);
  });

  test("only unjoined programmes listed is not a PASS", async () => {
    awinListCsv = awinList("not joined");
    const res = await call("testRetailerApi", { retailer: "awin" });
    expect(res.ok).toBe(false);
  });
});

describe("Stripe env readiness", () => {
  const setStripeEnv = (secret: string, publishable: string, price: string) => {
    process.env.STRIPE_SECRET_KEY = secret;
    process.env.STRIPE_PUBLISHABLE_KEY = publishable;
    process.env.STRIPE_PRICE_ID = price;
    __resetEnvCacheForTests();
  };
  afterAll(() => {
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_PUBLISHABLE_KEY;
    delete process.env.STRIPE_PRICE_ID;
    __resetEnvCacheForTests();
  });

  test("present-but-garbage values do not count as set", async () => {
    setStripeEnv("hello", "world", "premium-monthly");
    const res = await call("getProductionConfig", {});
    const payments = res.payments as Record<string, boolean>;
    expect(payments.stripeSecretSet).toBe(false);
    expect(payments.stripePublishableSet).toBe(false);
    expect(payments.stripePriceSet).toBe(false);
  });

  test("well-formed matching test-mode values count as set", async () => {
    setStripeEnv("sk_test_mockmockmock", "pk_test_mockmockmock", "price_mockmock");
    const res = await call("getProductionConfig", {});
    const payments = res.payments as Record<string, boolean>;
    expect(payments.stripeSecretSet).toBe(true);
    expect(payments.stripePublishableSet).toBe(true);
    expect(payments.stripePriceSet).toBe(true);
  });

  test("live/test mode mismatch does not count the publishable key as set", async () => {
    setStripeEnv("sk_live_mockmockmock", "pk_test_mockmockmock", "price_mockmock");
    const res = await call("getProductionConfig", {});
    const payments = res.payments as Record<string, boolean>;
    expect(payments.stripePublishableSet).toBe(false);
  });
});
