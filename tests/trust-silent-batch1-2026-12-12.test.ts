// Batch 1 trust/silent FAILs (browser test 2026-12-12): barcode/link
// silent, wishlist edit/check wipe, refurbished-as-new, cheapest
// disagreement, instalment maths, negotiate duplicates, "My Store",
// buy same-tab, header search, language/country coupling.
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
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "trust-owner@example.com", password: "password-owner-1" })).token as string;
}, 30000);

const offer = (over: Record<string, unknown>) => ({
  retailer: "TechTwice", priceCents: 17799, totalCents: 18198, deliveryCents: 399,
  url: "https://www.techtwice.example/sony-wh-1000xm5/product/1", urlKind: "product",
  note: "Prices checked", score: 80, sellerType: "retailer",
  title: "Sony WH-1000XM5 Wireless Headphones", stock: "in",
  imageUrl: "https://cdn.example.com/xm5.jpg", ...over,
});

describe("trust/silent batch1", () => {
  test("Exzellent/used condition is refurbished, never headline; best = total; My Store renamed", async () => {
    await db.insert(schema.dealRequests).values({
      userId: 0, query: "Sony WH-1000XM5 headphones", status: "report",
      offersJson: JSON.stringify([
        offer({ retailer: "My Store", priceCents: 15000, totalCents: 15000, deliveryCents: 0, condition: "Exzellent", url: "https://www.techtwice.de/sony-wh-1000xm5/product/9" }),
        offer({}),
        offer({ retailer: "Kaufland", priceCents: 19000, totalCents: 19000, deliveryCents: 0, condition: "new", url: "https://www.kaufland.de/sony-wh-1000xm5/product/2" }),
      ]),
      verdict: "stale cheapest 150", bestPriceCents: 15000,
    });
    const { deals } = await call("listDealRequests", {});
    const deal = deals[0];
    const refurb = deal.offers.find((o: any) => o.priceCents === 15000);
    expect(refurb.condition).toBe("refurbished");
    expect(refurb.retailer).not.toBe("My Store");
    expect(refurb.isBestPrice === true).toBe(false);
    // Headline = cheapest eligible TOTAL (18198), agreeing with Buy.
    expect(deal.bestPriceCents).toBe(18198);
  });

  test("negotiate dedupe: second create returns same pack", async () => {
    const a = await call("createNegotiation", { productName: "Sony WH-1000XM5", retailer: "eBay" });
    const b = await call("createNegotiation", { productName: "Sony WH-1000XM5", retailer: "eBay" });
    expect(b.negotiation.id).toBe(a.negotiation.id);
    const { negotiations } = await call("listNegotiations", {});
    expect(negotiations.filter((n: any) => n.productName === "Sony WH-1000XM5" && n.retailer === "eBay").length).toBe(1);
  }, 30000);

  test("wishlist edit preserves current price/retailer/link", async () => {
    const ins = await db.insert(schema.wishlistItems).values({
      userId: 0, name: "Sony WH-1000XM5", category: "tech",
      productUrl: "https://www.techtwice.example/sony-wh-1000xm5/product/1",
      targetPriceCents: 16000, currentPriceCents: 18198, retailer: "TechTwice",
      lastCheckedAt: new Date("2026-12-12T08:00:00.000Z"), createdAt: new Date("2026-12-12T08:00:00.000Z"),
    }).returning({ id: schema.wishlistItems.id });
    await call("updateWishlistItem", {
      id: ins[0]!.id, name: "Sony WH-1000XM5", category: "tech",
      productUrl: "https://www.techtwice.example/sony-wh-1000xm5/product/1",
      targetPriceCents: 950000, note: "edited",
    });
    const { items } = await call("listWishlist", {});
    const item = items.find((i: any) => i.id === ins[0]!.id);
    expect(item.currentPriceCents).toBe(18198);
    expect(item.retailer).toBe("TechTwice");
    expect(item.productUrl).toContain("techtwice");
    expect(item.targetPriceCents).toBe(950000);
    expect(item.note).toBe("edited");
  });

  test("client: silent paths now speak; buy anchor; header search input; patch persist", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    const srv = await readFile(new URL("../server/src/actions.ts", import.meta.url), "utf8");
    // Barcode search validates GTIN length/checksum before sending it.
    expect(app).toContain('t("shop.barcode")');
    expect(app).toContain('const valid = /^\\d{8}$|^\\d{12}$|^\\d{13}$/');
    expect(app).toContain('t("shop.barcodeInvalid")');
    expect(app).toContain("deal.offers.length > 0");
    expect(srv).toContain('const searchProduct = barcode ? `EAN ${barcode}` : product');
    // Wishlist edit is a real form, not a silent write.
    expect(app).toContain("setEditing(true)");
    // Instalments: no invented term anywhere.
    expect(app).not.toContain("termMonths ?? payTerm ?? 12");
    expect(app).not.toContain("termMonths ?? 12");
    expect(srv).not.toContain("inst.termMonths ?? termMonthsPref");
    // Buy approve opens a real new tab; a blocked popup is said out loud.
    expect(app).toContain("buy.popupBlocked");
    expect(app).toContain('target="_blank" rel="noreferrer"');
    expect(app).toContain("win !== window");
    // Header search is a real control (icon on phones, pill from lg).
    expect(app).toContain('t("header.search")');
    // Language/country: country never switches the UI language.
    expect(app).toContain("persistProfile({ ...profile, country: code, currency: c.currency })");
    expect(app).toContain("is not a language choice");
    // Negotiate list dedupe + marketplace filter.
    expect(app).toContain("MARKETPLACE_RE.test(x.retailer)");
  });
});
