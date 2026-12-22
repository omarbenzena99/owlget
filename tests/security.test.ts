// Security FAIL fix verification: unscoped masked reads, plaintext
// settings secrets, anonymous=owner scope.
// Run alone: bun test tests/security.test.ts
// (flips OWLGET_REQUIRE_AUTH mid-file via __resetEnvCacheForTests)

import { describe, test, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions, __resetEnvCacheForTests } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), args as never);

let db: ReturnType<typeof drizzle<typeof schema>>;
let owner = "";
let other = "";
const FAKE_KEY = "testkey-1234567890wxyz";

beforeAll(async () => {
  process.env.AUTH_SECRET = "test-auth-secret-at-least-16-chars";
  delete process.env.OWLGET_REQUIRE_AUTH;
  __resetEnvCacheForTests();
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  owner = (await call("registerWithEmail", { name: "Owner", email: "owner@example.com", password: "password-owner-1" })).token;
  other = (await call("registerWithEmail", { name: "Other", email: "other@example.com", password: "password-other-1" })).token;
});

describe("masked reads are owner-only; signed-out users see no secrets", () => {
  test("owner saves AI key; stored encrypted, not plaintext", async () => {
    await call("saveAiKey", { sessionToken: owner, provider: "groq", apiKey: FAKE_KEY });
    const rows = await db.select().from(schema.settings).where(eq(schema.settings.key, "ai_key_groq"));
    expect(rows[0]!.value.startsWith("enc:v1:")).toBe(true);
    expect(rows[0]!.value).not.toContain(FAKE_KEY);
  });
  test("owner + anonymous guest see mask; non-owner sees none/zero usage", async () => {
    const o = await call("getAiConnections", { sessionToken: owner });
    expect(o.providers.find((p: any) => p.id === "groq").masked).toBe("••••wxyz");
    await expect(call("getAiConnections", {})).rejects.toThrow("sign in");
    const n = await call("getAiConnections", { sessionToken: other });
    const g = n.providers.find((p: any) => p.id === "groq");
    expect(g.connected).toBe(true);
    expect(g.masked).toBeNull();
    expect(g.lastTestMessage).toBeNull();
    expect(n.usage.chatRequests).toBe(0);
    expect(n.searchProviderNote).toBeNull();
  });
  test("retailer/connected masks redacted for non-owner", async () => {
    await call("saveAmazonPaapiCredentials", { sessionToken: owner, accessKey: "AKIAFAKE1234ABCD", secretKey: "fake-secret-value-123", partnerTag: "tag-21", marketplace: "www.amazon.de" });
    const n = await call("getRetailerApiConnections", { sessionToken: other });
    expect(n.amazon.configured).toBe(true);
    expect(n.amazon.accessKeyMasked).toBeNull();
    expect(n.amazon.partnerTag).toBeNull();
    const o = await call("getRetailerApiConnections", { sessionToken: owner });
    expect(o.amazon.accessKeyMasked).toBe("••••ABCD");
    const rows = await db.select().from(schema.settings).where(eq(schema.settings.key, "mp_cred_amazon_paapi"));
    expect(rows[0]!.value.startsWith("enc:v1:")).toBe(true);
    expect(rows[0]!.value).not.toContain("fake-secret-value-123");
  });
  test("short loyalty member number never returned whole", async () => {
    await call("saveLoyaltyAccount", { sessionToken: owner, program: "TestAir", kind: "airline", memberNumber: "AB12", points: 10 });
    const l = await call("listLoyalty", { sessionToken: owner });
    expect(l.accounts[0].memberMasked).toBe("••••");
  });
});

describe("price history / deal insights scoped", () => {
  test("other user sees no owner price history; dealInsights rejects other's deal", async () => {
    const ins = await db.insert(schema.dealRequests).values({ userId: 1, query: "Widget X", offersJson: "[]", bestPriceCents: 1000 }).returning({ id: schema.dealRequests.id });
    await db.insert(schema.priceHistory).values({ userId: 1, productKey: "widget x", productName: "Widget X", retailer: "Shop", priceCents: 1000 });
    const mine = await call("getPriceHistory", { sessionToken: owner, query: "Widget X" });
    expect(mine.points.length).toBe(1);
    const theirs = await call("getPriceHistory", { sessionToken: other, query: "Widget X" });
    expect(theirs.points.length).toBe(0);
    await expect(call("dealInsights", { sessionToken: other, dealId: ins[0]!.id })).rejects.toThrow();
    const ok = await call("dealInsights", { sessionToken: owner, dealId: ins[0]!.id });
    expect(ok.bestCents).toBe(1000);
  });
});

describe("OWLGET_REQUIRE_AUTH=1: anonymous != owner", () => {
  test("anon blocked, access info honest, owner unaffected", async () => {
    process.env.OWLGET_REQUIRE_AUTH = "1";
    __resetEnvCacheForTests();
    try {
      await expect(call("listWishlist", {})).rejects.toThrow("sign in");
      await expect(call("getAiConnections", {})).rejects.toThrow("sign in");
      await expect(call("saveAiKey", { provider: "groq", apiKey: FAKE_KEY })).rejects.toThrow("sign in");
      const info = await call("getAccessInfo", {});
      expect(info.signedIn).toBe(false); expect(info.isOwner).toBe(false); expect(info.accountsExist).toBe(true);
      const alert = await call("getAlertSetup", {});
      expect(alert.subscriptionCount).toBe(0);
      const mine = await call("getAiConnections", { sessionToken: owner });
      expect(mine.providers.find((p: any) => p.id === "groq").masked).toBe("••••wxyz");
      const wish = await call("listWishlist", { sessionToken: owner });
      expect(Array.isArray(wish.items)).toBe(true);
    } finally {
      delete process.env.OWLGET_REQUIRE_AUTH;
      __resetEnvCacheForTests();
    }
  });
  test("explicit local guest mode remains data-empty", async () => {
    process.env.OWLGET_REQUIRE_AUTH = "0";
    __resetEnvCacheForTests();
    const guest = await call("listWishlist", {});
    expect(Array.isArray(guest.items)).toBe(true);
    expect(guest.items).toEqual([]);
    delete process.env.OWLGET_REQUIRE_AUTH;
    __resetEnvCacheForTests();
  });
});
