// profileLocale global FAIL: server-generated strings / search country /
// pay mode read the unscoped "profile_json" (owner/guest) for every
// caller, so a signed-in non-owner got the owner's language instead of
// their own u:<id>:profile_json. Run: bun test tests/profile-locale.test.ts

import { describe, test, expect, beforeAll } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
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

beforeAll(async () => {
  delete process.env.OWLGET_REQUIRE_AUTH;
  __resetEnvCacheForTests();
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  // Seed users+sessions directly: registerWithEmail is rate-limited
  // (10/min shared across the whole suite in one bun process).
  owner = "owner-token-profile-locale-test-0001";
  other = "other-token-profile-locale-test-0002";
  const hash = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await db.insert(schema.users).values([
    { email: "owner@example.com", name: "Owner" },
    { email: "other@example.com", name: "Other" },
  ]);
  await db.insert(schema.authSessions).values([
    { userId: 1, tokenHash: await hash(owner), expiresAt: Date.now() + 3600_000 },
    { userId: 2, tokenHash: await hash(other), expiresAt: Date.now() + 3600_000 },
  ]);
  // Owner/guest profile: German. Other user's own profile: French.
  await db.insert(schema.settings).values([
    { key: "profile_json", value: JSON.stringify({ language: "de-DE", country: "Germany", currency: "EUR" }) },
    { key: "u:2:profile_json", value: JSON.stringify({ language: "fr-FR", country: "France", currency: "EUR" }) },
  ]);
  await db.insert(schema.ownedItems).values([
    { userId: 1, name: "OwnerWidget", purchaseDate: "2026-01-01", pricePaidCents: 1000, warrantyEndDate: "2027-01-01" },
    { userId: 2, name: "OtherWidget", purchaseDate: "2026-01-01", pricePaidCents: 1000, warrantyEndDate: "2027-01-01" },
  ]);
});

describe("profileLocale is per-user, not global", () => {
  test("non-owner reminders use their own language (fr), not owner's (de)", async () => {
    const r = await call("listReminders", { sessionToken: other });
    const titles = r.reminders.map((x: any) => x.title);
    expect(titles).toContain("Fin de garantie : OtherWidget");
    expect(titles.join(" ")).not.toContain("Garantie endet");
  });
  test("owner reminders still German; guest still owner profile", async () => {
    const o = await call("listReminders", { sessionToken: owner });
    expect(o.reminders.map((x: any) => x.title)).toContain("Garantie endet: OwnerWidget");
    const g = await call("listReminders", {});
    expect(g.reminders.map((x: any) => x.title)).toContain("Garantie endet: OwnerWidget");
  });
});
