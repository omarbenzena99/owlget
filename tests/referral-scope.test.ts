// Referral code per-user isolation regression.
// getReferralCode took no sessionToken and stored ONE global
// "referral_code" setting: every signed-in account was handed the
// owner's personal invite code, so invites from any other user would
// be credited to (and expose) the owner's code. The client already
// auto-attaches sessionToken; the request schema just dropped it.
// Run alone: bun test tests/referral-scope.test.ts
import { describe, test, expect, beforeAll } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), args as never);
const parse = (name: string, args: Record<string, unknown>): boolean =>
  (Actions as Record<string, { request: { safeParse: (a: unknown) => { success: boolean } } }>)[name]!.request.safeParse(args).success;

let owner = "";
let other = "";

beforeAll(async () => {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  owner = (await call("registerWithEmail", { name: "Owner", email: "ref-owner@example.com", password: "password-owner-1" })).token;
  other = (await call("registerWithEmail", { name: "Other", email: "ref-other@example.com", password: "password-other-1" })).token;
});

describe("referral code is personal per account", () => {
  test("request schema accepts the auto-attached sessionToken", () => {
    expect(parse("getReferralCode", { sessionToken: "x".repeat(40) })).toBe(true);
    expect(parse("getReferralCode", {})).toBe(true);
  });

  test("non-owner gets their OWN stable code, never the owner's", async () => {
    const mine = await call("getReferralCode", { sessionToken: owner });
    const theirs = await call("getReferralCode", { sessionToken: other });
    expect(/^OWLGET-[A-Z0-9]{6}$/.test(mine.code)).toBe(true);
    expect(/^OWLGET-[A-Z0-9]{6}$/.test(theirs.code)).toBe(true);
    expect(theirs.code).not.toBe(mine.code);
    // Stable across calls for both accounts.
    expect((await call("getReferralCode", { sessionToken: other })).code).toBe(theirs.code);
    expect((await call("getReferralCode", { sessionToken: owner })).code).toBe(mine.code);
  });

  test("anonymous guest keeps the legacy owner code (guest behaviour preserved)", async () => {
    const mine = await call("getReferralCode", { sessionToken: owner });
    const guest = await call("getReferralCode", {});
    expect(guest.code).toBe(mine.code);
  });
});
