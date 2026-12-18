// Backend port verification — runs the REAL ported actions
// (api/_lib/actions.ts) against a REAL Postgres engine running
// in-process (PGlite, the Postgres WASM build), with no external
// accounts or keys:
//
//   • schema self-provisioning (ensureSchema over the shipped DDL)
//   • register → sign in → wrong password / duplicate email handling
//   • per-user isolation: user B cannot see or delete user A's rows
//   • owner scope: the first account sees the legacy (user_id 0) rows
//   • honest degradation with NO provider keys: deal search returns
//     zero offers with an explanatory verdict (never invented prices),
//     speech returns a plain note instead of audio, chat answers via
//     its deterministic fallback
//   • AI connections status reports env keys as absent (booleans only)
//
// Run: bun test tests/backend.test.ts   (or npm run test:backend)

import { describe, test, expect, beforeAll } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<Record<string, unknown>>;
const call = (name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
  const def = (Actions as Record<string, { handler: Handler }>)[name];
  if (!def) throw new Error(`missing action ${name}`);
  return def.handler(createCtx(), args as never);
};

let tokenA = "";
let tokenB = "";
let wishlistIdA = 0;

beforeAll(async () => {
  const client = new PGlite();
  __setDbForTests(drizzle(client, { schema }) as never);
  await ensureSchema();
}, 30000);

describe("accounts + sessions", () => {
  test("register user A returns a session token", async () => {
    const res = await call("registerWithEmail", {
      name: "User A",
      email: "a@example.com",
      password: "password-a-123",
    });
    expect(res.ok).toBe(true);
    expect(typeof res.token).toBe("string");
    tokenA = res.token as string;
  });

  test("duplicate email is rejected", async () => {
    const res = await call("registerWithEmail", {
      name: "Copy",
      email: "a@example.com",
      password: "password-x-123",
    });
    expect(res.ok).toBe(false);
  });

  test("wrong password is rejected, right password signs in", async () => {
    const bad = await call("signInWithEmail", { email: "a@example.com", password: "wrong-password" });
    expect(bad.ok).toBe(false);
    const good = await call("signInWithEmail", { email: "a@example.com", password: "password-a-123" });
    expect(good.ok).toBe(true);
    expect(good.token).toBeTruthy();
  });

  test("register user B", async () => {
    const res = await call("registerWithEmail", {
      name: "User B",
      email: "b@example.com",
      password: "password-b-123",
    });
    expect(res.ok).toBe(true);
    tokenB = res.token as string;
  });

  test("getAccount resolves each token to its own user", async () => {
    const a = await call("getAccount", { token: tokenA });
    const b = await call("getAccount", { token: tokenB });
    expect((a.user as { email: string }).email).toBe("a@example.com");
    expect((b.user as { email: string }).email).toBe("b@example.com");
  });
});

describe("per-user isolation", () => {
  test("user A adds a wishlist item", async () => {
    const res = await call("addWishlistItem", {
      sessionToken: tokenA,
      name: "Sony WH-1000XM5",
      category: "Tech",
      targetPriceCents: 20000,
    });
    wishlistIdA = res.id as number;
    expect(wishlistIdA).toBeGreaterThan(0);
  });

  test("user B's wishlist is empty; user A's has the item", async () => {
    const bList = await call("listWishlist", { sessionToken: tokenB });
    expect((bList.items as unknown[]).length).toBe(0);
    const aList = await call("listWishlist", { sessionToken: tokenA });
    expect((aList.items as unknown[]).length).toBe(1);
  });

  test("user B cannot delete user A's item", async () => {
    await call("deleteWishlistItem", { sessionToken: tokenB, id: wishlistIdA });
    const aList = await call("listWishlist", { sessionToken: tokenA });
    expect((aList.items as unknown[]).length).toBe(1);
  });

  test("dashboards are independent", async () => {
    const a = await call("getDashboard", { sessionToken: tokenA });
    const b = await call("getDashboard", { sessionToken: tokenB });
    expect(a.wishlistCount).toBe(1);
    expect(b.wishlistCount).toBe(0);
  });

  test("owner-gate: user B cannot manage AI keys", async () => {
    await expect(call("saveAiKey", { sessionToken: tokenB, provider: "gemini", key: "sk-test-1234567890" })).rejects.toThrow();
  });

  test("resetAllData as user B wipes only B's own data — A's rows survive", async () => {
    await call("addWishlistItem", { sessionToken: tokenB, name: "B's item", category: "Tech" });
    const bBefore = await call("listWishlist", { sessionToken: tokenB });
    expect((bBefore.items as unknown[]).length).toBe(1);
    const res = await call("resetAllData", { sessionToken: tokenB, confirm: true });
    expect(res.ok).toBe(true);
    // B's account is deleted by the reset, so B's stale token now
    // resolves to the anonymous owner scope (the Muse app's documented
    // model): it must see A's item and NEVER B's deleted item.
    const bAfter = await call("listWishlist", { sessionToken: tokenB });
    const names = (bAfter.items as { name: string }[]).map((i) => i.name);
    expect(names).toContain("Sony WH-1000XM5");
    expect(names).not.toContain("B's item");
    const aAfter = await call("listWishlist", { sessionToken: tokenA });
    expect((aAfter.items as unknown[]).length).toBe(1);
  });

  test("sign out invalidates the session", async () => {
    await call("signOut", { token: tokenB });
    const after = await call("getAccount", { token: tokenB });
    expect(after.user).toBeNull();
  });
});

describe("honest degradation without provider keys", () => {
  test("deal search without provider keys never invents prices — offers are empty or real fetched product pages", async () => {
    // Since the Dec 2026 search-pipeline fix, a keyless search still
    // tries Tavily keyless mode and direct retailer-page fetches, so
    // in an environment WITH network access it may return real
    // offers; without network it returns none. The invariant that
    // must always hold: every returned offer is a real https product
    // page with a real positive price — never an invented one — and
    // the verdict always explains the outcome.
    const res = await call("runDealSearch", {
      sessionToken: tokenA,
      query: "Sony WH-1000XM5 headphones",
      budgetCents: 25000,
    });
    const deal = res.deal as { offers: { url: string | null; priceCents: number }[]; verdict: string };
    expect(Array.isArray(deal.offers)).toBe(true);
    for (const o of deal.offers) {
      expect(typeof o.url === "string" && /^https:\/\//.test(o.url)).toBe(true);
      expect(o.priceCents).toBeGreaterThan(0);
    }
    expect(deal.verdict.length).toBeGreaterThan(0);
  }, 30_000);

  test("speech synthesis returns a note, not fake audio", async () => {
    const res = await call("synthesizeSpeech", { sessionToken: tokenA, text: "Hello from Owlget.", lang: "en" });
    expect(res.audioBase64 ?? null).toBeNull();
    expect(typeof res.note === "string" || res.note === null).toBe(true);
  }, 30_000);

  test("chat answers through its deterministic fallback", async () => {
    // Product message → deal_search intent with the exact product and
    // budget extracted deterministically (reply is empty by design:
    // the client runs the real search and answers with its verdict).
    const res = await call("modoChat", { sessionToken: tokenA, message: "I want Sony WH-1000XM5 headphones under €250", history: [] });
    expect(res.intent).toBe("deal_search");
    // The deterministic extractor keeps the full brand + model (it may
    // keep the "I want" lead-in — the LLM pass normally trims that);
    // the binding contract is it NEVER degrades to just "headphones".
    expect(typeof res.product).toBe("string");
    expect(res.product as string).toContain("Sony WH-1000XM5");
    expect(res.product).not.toBe("headphones");
    expect(res.budgetCents).toBe(25000);
    // A message with no extractable product (too short to be one)
    // → general intent with the canned fallback reply. (Free-text
    // greetings are classified by the LLM when a key is configured;
    // the deterministic path errs toward searching, by design.)
    const hello = await call("modoChat", { sessionToken: tokenA, message: "hi", history: [] });
    expect(hello.intent).toBe("general");
    expect((hello.reply as string).length).toBeGreaterThan(0);
  }, 30_000);

  test("AI connections report no keys connected (env empty in tests)", async () => {
    const res = await call("getAiConnections", { sessionToken: tokenA });
    const providers = res.providers as { id: string; connected: boolean }[];
    expect(providers.length).toBeGreaterThan(0);
    for (const p of providers) expect(p.connected).toBe(false);
  });

  test("production config reports DATABASE_URL/AUTH_SECRET unset in tests", async () => {
    const res = await call("getProductionConfig", { sessionToken: tokenA });
    expect(res.databaseUrlSet).toBe(false);
    expect(res.authSecretSet).toBe(false);
  });
});

describe("HTTP dispatcher (api/actions.ts)", () => {
  function mockRes() {
    return {
      code: 0,
      body: undefined as unknown,
      status(code: number) {
        this.code = code;
        return this;
      },
      json(body: unknown) {
        this.body = body;
      },
      setHeader() {
        /* no-op */
      },
    };
  }

  test("GET health reports action count and no secrets", async () => {
    const { default: handler } = await import("../api/actions.js");
    const res = mockRes();
    await handler({ method: "GET" }, res as never);
    expect(res.code).toBe(200);
    const body = res.body as { ok: boolean; actions: number; database: boolean };
    expect(body.ok).toBe(true);
    expect(body.actions).toBe(151);
    expect(body.database).toBe(false);
  });

  test("POST validates args, dispatches, and shapes errors", async () => {
    const { default: handler } = await import("../api/actions.js");
    // Unknown action → 404 with a readable error.
    const res404 = mockRes();
    await handler({ method: "POST", body: { action: "nope", args: {} } }, res404 as never);
    expect(res404.code).toBe(404);
    // Schema violation (missing password) → 400.
    const res400 = mockRes();
    await handler(
      { method: "POST", body: { action: "registerWithEmail", args: { name: "X", email: "x@example.com" } } },
      res400 as never,
    );
    expect(res400.code).toBe(400);
    // A real round-trip through the dispatcher, incl. Zod defaults
    // (modoChat history defaults to []).
    const resOk = mockRes();
    await handler(
      { method: "POST", body: { action: "modoChat", args: { message: "hello", sessionToken: tokenA } } },
      resOk as never,
    );
    expect(resOk.code).toBe(200);
    expect(typeof (resOk.body as { reply: string }).reply).toBe("string");
  }, 30_000);
});
