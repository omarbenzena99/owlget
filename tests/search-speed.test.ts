// Search-speed regression: retailer-group Tavily calls used to run
// strictly one after another (3 groups + 2 open queries + extract),
// the LLM extraction ran even with plenty of deterministic offers,
// Gemini/Groq fetches had no timeout, and a repeat search re-ran
// everything except evidence gathering. Live 2026-12-12: fresh
// searches 2.1–16.3s, identical repeat 1.28s.
// Mocked providers each take 300ms; sequential would be >1.8s of
// Tavily alone before LLM/link checks.
import { describe, test, expect, beforeAll, afterAll } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions, __clearSearchCachesForTests, __resetEnvCacheForTests, withDeadline } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
let ownerToken = "";
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), { ...(ownerToken ? { sessionToken: ownerToken } : {}), ...args } as never);

const realFetch = globalThis.fetch;
let tavilySearchCalls = 0;
let tavilyExtractCalls = 0;
let geminiCalls = 0;
let inFlight = 0;
let maxInFlight = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SHOPS = ["amazon.de", "mediamarkt.de", "saturn.de", "otto.de", "ebay.de", "galaxus.de", "kaufland.de", "alternate.de", "conrad.de", "cyberport.de"];
let shopIdx = 0;
function results(n: number) {
  return Array.from({ length: n }, () => {
    const host = SHOPS[shopIdx++ % SHOPS.length]!;
    const price = 189 + (shopIdx % 7) * 5;
    return {
      title: `Sony WH-1000XM5 Wireless Headphones ${host}`,
      url: `https://www.${host}/sony-wh-1000xm5/product/${100000 + shopIdx}`,
      content: `Sony WH-1000XM5 headphones. Price: ${price},99 €. Kostenloser Versand. Auf Lager.`,
      images: [`https://cdn.example.com/sony-xm5-${shopIdx}.jpg`],
    };
  });
}

beforeAll(async () => {
  process.env.GEMINI_API_KEY = "test-gemini-key-123456";
  process.env.TAVILY_API_KEY = "test-tavily-key-123456";
  __resetEnvCacheForTests();
  const client = new PGlite();
  __setDbForTests(drizzle(client, { schema }) as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "search-owner@example.com", password: "password-owner-1" })).token as string;
  globalThis.fetch = (async (input: unknown, init?: { body?: string }) => {
    const url = String(input);
    if (url.includes("api.tavily.com/search")) {
      tavilySearchCalls++; inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
      await sleep(300); inFlight--;
      return Response.json({ results: results(4) });
    }
    if (url.includes("api.tavily.com/extract")) {
      tavilyExtractCalls++;
      await sleep(300);
      const urls = (JSON.parse(init?.body ?? "{}").urls ?? []) as string[];
      return Response.json({ results: urls.map((u) => ({ url: u, raw_content: `Sony WH-1000XM5 Wireless Headphones\nPrice: 194,99 €\nKostenloser Versand. Auf Lager. ${"details ".repeat(60)}` })) });
    }
    if (url.includes("generativelanguage.googleapis.com")) {
      geminiCalls++;
      await sleep(2000); // slow brain: must not gate a priced report
      return Response.json({ candidates: [{ content: { parts: [{ text: "Hi, would you accept a lower price? Ready to buy today." }] } }] });
    }
    if (url.includes("mcp.shop.com")) {
      await sleep(300);
      return Response.json({ jsonrpc: "2.0", id: 1, result: { structuredContent: {} } });
    }
    // Retailer product pages (link validation).
    await sleep(50);
    return new Response("<html><head><title>Sony WH-1000XM5 Wireless Headphones</title></head><body>199,99 €</body></html>", { status: 200, headers: { "content-type": "text/html" } });
  }) as typeof fetch;
}, 30000);
afterAll(() => { globalThis.fetch = realFetch; });

describe("search speed", () => {
  test("withDeadline falls back instead of waiting", async () => {
    const t = Date.now();
    expect(await withDeadline(sleep(5000).then(() => "late"), 50, "fallback")).toBe("fallback");
    expect(Date.now() - t).toBeLessThan(1000);
  });

  test("fresh search: Tavily groups parallel, LLM extraction skipped with enough offers", async () => {
    __clearSearchCachesForTests();
    const t = Date.now();
    const res = await call("runDealSearch", { query: "Sony WH-1000XM5 headphones", language: "en", forceFresh: true });
    const elapsed = Date.now() - t;
    console.log(`fresh search ${elapsed}ms tavilySearch=${tavilySearchCalls} extract=${tavilyExtractCalls} gemini=${geminiCalls} maxInFlight=${maxInFlight} offers=${res.deal.offers.length}`);
    expect(res.deal.offers.length).toBeGreaterThanOrEqual(4);
    expect(maxInFlight).toBeGreaterThanOrEqual(2); // parallel, not sequential
    // No Gemini at all: extraction skipped with enough offers, and the
    // negotiation draft is only written for seller-chat marketplace
    // offers (none headline here) — never for corporate retailers.
    expect(geminiCalls).toBe(0);
    expect(elapsed).toBeLessThan(4500);
  });

  test("identical repeat is served from result cache, no provider calls", async () => {
    const before = { tavilySearchCalls, tavilyExtractCalls, geminiCalls };
    const t = Date.now();
    const res = await call("runDealSearch", { query: "Sony WH-1000XM5 headphones", language: "en" });
    const elapsed = Date.now() - t;
    console.log(`repeat search ${elapsed}ms offers=${res.deal.offers.length}`);
    expect(res.deal.offers.length).toBeGreaterThanOrEqual(4);
    expect(tavilySearchCalls).toBe(before.tavilySearchCalls);
    expect(tavilyExtractCalls).toBe(before.tavilyExtractCalls);
    expect(geminiCalls).toBe(before.geminiCalls);
    expect(elapsed).toBeLessThan(1000);
  });

  test("forceFresh bypasses the result cache", async () => {
    const before = tavilySearchCalls;
    await call("runDealSearch", { query: "Sony WH-1000XM5 headphones", language: "en", forceFresh: true });
    expect(tavilySearchCalls).toBeGreaterThan(before);
  });

  test("repeat on a cold instance (in-memory caches cleared) is instant from the saved report", async () => {
    __clearSearchCachesForTests(); // new Vercel instance: no in-memory cache
    const before = { tavilySearchCalls, tavilyExtractCalls, geminiCalls };
    const t = Date.now();
    const res = await call("runDealSearch", { query: "Sony WH-1000XM5 headphones", language: "en" });
    const elapsed = Date.now() - t;
    console.log(`cold repeat ${elapsed}ms offers=${res.deal.offers.length} id=${res.deal.id}`);
    expect(elapsed).toBeLessThan(1000);
    expect(tavilySearchCalls).toBe(before.tavilySearchCalls);
    expect(tavilyExtractCalls).toBe(before.tavilyExtractCalls);
    expect(geminiCalls).toBe(before.geminiCalls);
    // Count integrity: verdict N == offers shown; one saved report, not duplicates.
    const m = /Found (\d+) real offer/.exec(res.deal.verdict);
    expect(Number(m?.[1])).toBe(res.deal.offers.length);
    const list = await call("listDealRequests", { limit: 30 });
    expect(list.deals.filter((d: any) => d.query === "Sony WH-1000XM5 headphones").length).toBe(1);
  });

  test("client only forceFresh on explicit retry, never by default", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    expect(app).not.toContain("forceFresh: vars.forceFresh ?? true");
    expect(app.match(/forceFresh: true/g)?.length ?? 0).toBe(1); // Search-again retry only
  });
});
