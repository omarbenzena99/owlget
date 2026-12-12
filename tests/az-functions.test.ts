// A-Z function audit fixes (2026-12-12): receipt price parsing must
// not glue a model digit onto the price (XM5 249,00 != 5.249,00),
// OAuth config must not advertise dead buttons, referral codes are
// unique per account, and rate limits are per-caller.
import { describe, test, expect, beforeAll } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<Record<string, unknown>>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
  const def = (Actions as Record<string, { handler: Handler; request: { parse: (a: unknown) => unknown } }>)[name];
  if (!def) throw new Error(`missing action ${name}`);
  return def.handler(createCtx(), def.request.parse(args) as never);
};

beforeAll(async () => {
  __setDbForTests(drizzle(new PGlite(), { schema }) as never);
  await ensureSchema();
}, 30000);

describe("receipt price parsing", () => {
  test("model digit is not a thousands group", async () => {
    const res = await call("parseReceiptText", { text: "MediaMarkt\nSony WH-1000XM5 249,00 EUR\n01.12.2026" });
    expect(res.priceCents).toBe(24900);
    expect(res.date).toBe("2026-12-01");
  });
  test("real thousands price still parses", async () => {
    const res = await call("parseReceiptText", { text: "Receipt total 1.299,00 EUR paid" });
    expect(res.priceCents).toBe(129900);
  });
});

describe("oauth config honesty", () => {
  test("no dead Apple/Facebook buttons without server readiness", async () => {
    const res = await call("getOAuthConfig", {});
    expect(res.appleClientId).toBeNull();
    // Facebook needs FACEBOOK_APP_SECRET server-side; unset in tests.
    expect(res.facebookAppId).toBeNull();
  });
});

describe("referral + rate limit scoping", () => {
  test("two accounts get distinct codes; many distinct registrations are not locked out", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const reg = await call("registerWithEmail", {
        name: `AZ ${i}`,
        email: `az-fn-${i}@example.com`,
        password: "az-password-123",
      });
      expect(reg.ok).toBe(true);
      const ref = await call("getReferralCode", { sessionToken: reg.token });
      expect(/^OWLGET-[A-Z0-9]{6}$/.test(ref.code as string)).toBe(true);
      codes.add(ref.code as string);
    }
    expect(codes.size).toBe(12);
  });
});

describe("auditor smallest FAILs stay fixed", () => {
  test("negotiate/UCP/car/budget gates in both mirrors", async () => {
    for (const fn of ["server/src/actions.ts", "api/_lib/actions.ts"]) {
      const { readFile } = await import("node:fs/promises");
      const src = await readFile(new URL(`../${fn}`, import.meta.url), "utf8");
      expect(src.includes("/marketplace/i.test(o.retailer)")).toBe(false);
      expect(src.includes("const draftTarget = offers.filter")).toBe(true);
      expect(src.includes("hits.find((h) => h.available) ??")).toBe(false);
      expect(src.includes("best.priceCents <= budgetCents")).toBe(false);
      expect(src.includes("o.carYear == null || o.carYear >=")).toBe(false);
      expect(src.includes("car seat|child seat")).toBe(true);
    }
  });
});
