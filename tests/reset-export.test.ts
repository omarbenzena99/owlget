// Reset/export completeness: listings, listingChannels and
// pushSubscriptions must be exported (push as metadata only — never
// the p256dh/auth encryption keys) and deleted by resetAllData in
// both branches (non-owner scoped, owner full).
// Run: bun test tests/reset-export.test.ts

import { describe, test, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { asc, eq } from "drizzle-orm";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions, __resetEnvCacheForTests } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), args as never);

let db: ReturnType<typeof drizzle<typeof schema>>;
let tokenA = "";
let tokenB = "";
let idA = 0;
let idB = 0;

async function seed(uid: number, tag: string) {
  const [listing] = await db
    .insert(schema.listings)
    .values({ userId: uid, title: `Listing ${tag}`, askingPriceCents: 12345, status: "live" })
    .returning();
  await db.insert(schema.listingChannels).values({
    userId: uid,
    listingId: listing!.id,
    platform: "ebay",
    url: `https://example.com/${tag}`,
    status: "listed",
    views: 7,
  });
  await db.insert(schema.pushSubscriptions).values({
    userId: uid,
    endpoint: `https://push.example.com/send/${tag}-secret-endpoint-token`,
    p256dh: `P256DH-SECRET-${tag}`,
    auth: `AUTH-SECRET-${tag}`,
    userAgent: `TestBrowser/${tag}`,
  });
}

beforeAll(async () => {
  delete process.env.OWLGET_REQUIRE_AUTH;
  __resetEnvCacheForTests();
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  tokenA = (await call("registerWithEmail", { name: "User A", email: "a@example.com", password: "password-a-123" })).token;
  tokenB = (await call("registerWithEmail", { name: "User B", email: "b@example.com", password: "password-b-123" })).token;
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.id));
  idA = users[0]!.id;
  idB = users[1]!.id;
  await seed(idA, "A");
  await seed(idB, "B");
  // Household + budget settings docs (owner keys + B's scoped keys).
  await db.insert(schema.settings).values([
    { key: "household_json", value: JSON.stringify({ members: ["OwnerHousehold"] }) },
    { key: "monthly_budget_cents", value: "250000" },
    { key: `u:${idB}:household_json`, value: JSON.stringify({ members: ["BHousehold"] }) },
    { key: `u:${idB}:monthly_budget_cents`, value: "99000" },
  ]);
});

describe("exportMyData includes listings/channels/push metadata", () => {
  test("owner export has listing + channel + push metadata, never push keys", async () => {
    const { json } = await call("exportMyData", { sessionToken: tokenA });
    const data = JSON.parse(json);
    expect(data.listings.map((l: any) => l.title)).toContain("Listing A");
    expect(data.listings.map((l: any) => l.title)).not.toContain("Listing B");
    expect(data.listingChannels.length).toBe(1);
    expect(data.listingChannels[0].platform).toBe("ebay");
    expect(data.pushSubscriptions.length).toBe(1);
    expect(data.pushSubscriptions[0].endpointHost).toBe("push.example.com");
    expect(data.pushSubscriptions[0].userAgent).toBe("TestBrowser/A");
    expect(data.pushSubscriptions[0].createdAt).toBeTruthy();
    // Secrets never leave: no key material, no full endpoint, no field names.
    expect(json).not.toContain("P256DH-SECRET");
    expect(json).not.toContain("AUTH-SECRET");
    expect(json).not.toContain("secret-endpoint-token");
    expect(json).not.toContain('"p256dh"');
    expect(json).not.toContain('"auth"');
    // Household + budget settings docs ride along.
    expect(data.household.members).toContain("OwnerHousehold");
    expect(data.monthlyBudgetCents).toBe(250000);
  });

  test("signed-out export is refused", async () => {
    await expect(call("exportMyData", {})).rejects.toThrow("sign in");
  });

  test("non-owner export has only own listing/channel/push + own settings", async () => {
    const { json } = await call("exportMyData", { sessionToken: tokenB });
    const data = JSON.parse(json);
    expect(data.listings.map((l: any) => l.title).join(",")).toBe("Listing B");
    expect(data.listingChannels.length).toBe(1);
    expect(data.pushSubscriptions.length).toBe(1);
    expect(data.pushSubscriptions[0].userAgent).toBe("TestBrowser/B");
    expect(json).not.toContain("P256DH-SECRET");
    expect(json).not.toContain("AUTH-SECRET");
    expect(data.household.members).toContain("BHousehold");
    expect(data.monthlyBudgetCents).toBe(99000);
  });
});

describe("resetAllData deletes listings/channels/push", () => {
  test("non-owner B reset removes B's rows; A's survive", async () => {
    const res = await call("resetAllData", { sessionToken: tokenB, confirm: true });
    expect(res.ok).toBe(true);
    for (const table of [schema.listings, schema.listingChannels, schema.pushSubscriptions]) {
      const bRows = await db.select().from(table).where(eq(table.userId, idB));
      const aRows = await db.select().from(table).where(eq(table.userId, idA));
      expect(bRows.length).toBe(0);
      expect(aRows.length).toBe(1);
    }
    const listed = await call("listListings", { sessionToken: tokenA });
    expect(listed.listings.map((l: any) => l.title).join(",")).toBe("Listing A");
  });

  test("owner reset empties all three tables; listListings empty", async () => {
    const res = await call("resetAllData", { sessionToken: tokenA, confirm: true });
    expect(res.ok).toBe(true);
    expect((await db.select().from(schema.listings)).length).toBe(0);
    expect((await db.select().from(schema.listingChannels)).length).toBe(0);
    expect((await db.select().from(schema.pushSubscriptions)).length).toBe(0);
    // The owner account itself is removed by a full reset, so its old
    // session can no longer read any personal action.
    await expect(call("listListings", { sessionToken: tokenA })).rejects.toThrow("sign in");
  });
});
