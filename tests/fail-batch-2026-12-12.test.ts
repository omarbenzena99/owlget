// FAIL batch 2026-12-12: XM4 offer inside an XM5 report (wrong sibling
// model), stale deal-header date (row createdAt shown after a re-check
// updated lastCheckedAt), bottom-nav Chat pill clipped + Profile active
// state indistinguishable.
import { describe, test, expect, beforeAll } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
let ownerToken = "";
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), { ...(ownerToken ? { sessionToken: ownerToken } : {}), ...args } as never);

let db: ReturnType<typeof drizzle<typeof schema>>;
beforeAll(async () => {
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "fail-batch-owner@example.com", password: "password-owner-1" })).token as string;
});

const offer = (model: string, priceCents: number, n: number) => ({
  retailer: `Shop${n}`, priceCents,
  url: `https://www.shop${n}.example/sony-wh-1000${model.toLowerCase()}/product/${n}`,
  urlKind: "product", note: "Prices checked", totalCents: priceCents, deliveryCents: 0,
  score: 80, sellerType: "retailer", title: `Sony WH-1000${model} Wireless Headphones`,
  stock: "in", imageUrl: `https://cdn.example.com/${model.toLowerCase()}.jpg`,
});

describe("fail batch 2026-12-12", () => {
  test("XM4 offer is dropped from an XM5 report on read; XM5 kept", async () => {
    await db.insert(schema.dealRequests).values({
      userId: 0, query: "Sony WH-1000XM5 headphones", status: "report",
      offersJson: JSON.stringify([offer("XM4", 14999, 1), offer("XM5", 17799, 2), offer("XM6", 24999, 3)]),
      verdict: "x", bestPriceCents: 14999,
      createdAt: new Date("2026-12-09T10:00:00Z"),
      lastCheckedAt: "2026-12-12T08:00:00.000Z",
    });
    const { deals } = await call("listDealRequests", {});
    const deal = deals[0];
    expect(deal.offers.map((o: any) => o.title)).toEqual(["Sony WH-1000XM5 Wireless Headphones"]);
    expect(deal.bestPriceCents).toBe(17799);
    // Header date source: last re-check, not the stale row creation.
    expect(deal.lastCheckedAt).toBe("2026-12-12T08:00:00.000Z");
  });

  test("client header uses lastCheckedAt and nav chat/profile states are distinct", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    expect(app).toContain("deal.lastCheckedAt ?? deal.createdAt");
    // Chat pill fits inside the 56px nav button with label headroom.
    expect(app).toContain("h-8 w-11");
    expect(app).not.toContain("h-9 w-12 items-center justify-center rounded-full bg-[#cdf463]");
    // Every mobile tab, including Profile, exposes its current state.
    expect(app).toContain('aria-current={tab === b.id ? "page" : undefined}');
    expect(app).toContain('tab === b.id ? "text-[var(--text)]" : "text-[var(--dim)]"');
  });
});
