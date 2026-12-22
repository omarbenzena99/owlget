// Invalid calendar dates + one-prompt-agent quantity regression.
// Date fields were shape-only regexes: 2026-02-30 / 2026-13-01 passed
// validation, then silently rolled over (protection/payoff dates) or
// threw RangeError on toISOString(). Quantity was parsed by the agent
// and then dropped: quote, checkout, handoff and filed total were all
// for ONE item however many the user asked for.
import { describe, test, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../api/_lib/schema.js";
import { __setDbForTests, ensureSchema } from "../api/_lib/db.js";
import { createCtx } from "../api/_lib/runtime.js";
import { Actions, extractQuantity, isValidIsoDate, quantityTotalCents } from "../api/_lib/actions.js";

type Handler = (ctx: ReturnType<typeof createCtx>, args: never) => Promise<any>;
let ownerToken = "";
const call = (name: string, args: Record<string, unknown> = {}): Promise<any> =>
  (Actions as Record<string, { handler: Handler }>)[name]!.handler(createCtx(), { ...(ownerToken ? { sessionToken: ownerToken } : {}), ...args } as never);
const parse = (name: string, args: Record<string, unknown>): boolean =>
  (Actions as Record<string, { request: { safeParse: (a: unknown) => { success: boolean } } }>)[name]!.request.safeParse(args).success;

let db: ReturnType<typeof drizzle<typeof schema>>;

beforeAll(async () => {
  const client = new PGlite();
  db = drizzle(client, { schema });
  __setDbForTests(db as never);
  await ensureSchema();
  ownerToken = (await call("registerWithEmail", { name: "Owner", email: "dates-owner@example.com", password: "password-owner-1" })).token as string;
});

describe("invalid calendar dates are rejected at the request boundary", () => {
  test("isValidIsoDate knows real month lengths and leap years", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true); // leap year
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-04-31")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2026-00-10")).toBe(false);
    expect(isValidIsoDate("2026-01-00")).toBe(false);
    expect(isValidIsoDate("not-a-date")).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  test("owned-item / purchase / money / gift / coupon date fields reject impossible dates", () => {
    const owned = { name: "Sony WH-1000XM5", category: "Audio", pricePaidCents: 17799 };
    expect(parse("addOwnedItem", { ...owned, purchaseDate: "2026-02-30" })).toBe(false);
    expect(parse("addOwnedItem", { ...owned, purchaseDate: "2024-02-29" })).toBe(true);
    expect(parse("addOwnedItem", { ...owned, purchaseDate: "2026-01-15", warrantyEndDate: "2028-13-01" })).toBe(false);
    expect(parse("addOwnedItem", { ...owned, purchaseDate: "2026-01-15", tuvUntil: "2027-04-31" })).toBe(false);
    expect(parse("approveDealPurchase", {
      dealId: 1, retailer: "TechTwice", priceCents: 17799, name: "Sony", category: "Audio",
      purchaseDate: "2026-02-30",
    })).toBe(false);
    expect(parse("saveInstallmentPlan", {
      name: "Phone", monthlyCents: 2000, termMonths: 12, startDate: "2026-04-31",
    })).toBe(false);
    expect(parse("saveInstallmentPlan", {
      name: "Phone", monthlyCents: 2000, termMonths: 12, startDate: "2026-04-30",
    })).toBe(true);
    expect(parse("saveGiftPlan", { person: "Mum", occasion: "Birthday", date: "2026-02-30" })).toBe(false);
    expect(parse("saveCoupon", { title: "10% off", expiryDate: "2026-13-01" })).toBe(false);
    expect(parse("saveCoupon", { title: "10% off", expiryDate: null })).toBe(true);
  });

  test("legacy invalid stored dates do not crash list/protection paths", async () => {
    await db.insert(schema.installmentPlans).values({
      userId: 0, name: "Legacy", monthlyCents: 1000, termMonths: 12, paidMonths: 1,
      totalCents: 12000, startDate: "2026-02-30",
    });
    const extras = await call("listMoneyExtras", {});
    const legacy = extras.plans.find((p: any) => p.name === "Legacy");
    expect(legacy).toBeTruthy();
    expect(legacy.payoffDate).toBe("2026-02-30"); // surfaced as-is, no RangeError

    const [item] = await db.insert(schema.ownedItems).values({
      userId: 0, name: "Legacy item", category: "Audio", purchaseDate: "2026-13-01",
      pricePaidCents: 10000, protectionStatus: "none",
    }).returning({ id: schema.ownedItems.id });
    const res = await call("setProtectionState", { ownedId: item!.id, state: "watching", windowDays: 30 });
    expect(res.ok).toBe(true);
    const rows = await db.select().from(schema.ownedItems);
    const row = rows.find((r) => r.id === item!.id)!;
    // No invented protection end from an impossible purchase date.
    expect(row.protectionUntil).toBeNull();
  });
});

describe("one-prompt agent quantity is honoured end to end", () => {
  test("deterministic quantity extraction (no AI key needed)", () => {
    expect(extractQuantity("Buy me 3 Sony WH-1000XM5 headphones")).toBe(3);
    expect(extractQuantity("I want 2x AirPods Pro 2")).toBe(2);
    expect(extractQuantity("order quantity 4 of the Bose QC Ultra")).toBe(4);
    expect(extractQuantity("Buy me Sony WH-1000XM5 headphones under €250")).toBe(1);
    expect(extractQuantity("AirPods Pro 2 under 200 euros")).toBe(1); // model number, not qty
  });

  test("quantity total = price × qty + delivery once", () => {
    expect(quantityTotalCents(10000, 499, 3)).toBe(30499);
    expect(quantityTotalCents(10000, null, 1)).toBe(10000);
    expect(quantityTotalCents(10000, 0, 2)).toBe(20000);
  });

  test("prepare/confirm request schemas bound quantity 1–10", () => {
    expect(parse("prepareAgentCheckout", { dealId: 1, quantity: 3 })).toBe(true);
    expect(parse("prepareAgentCheckout", { dealId: 1 })).toBe(true);
    expect(parse("prepareAgentCheckout", { dealId: 1, quantity: 0 })).toBe(false);
    expect(parse("prepareAgentCheckout", { dealId: 1, quantity: 11 })).toBe(false);
    expect(parse("confirmDealBought", { dealId: 1, quantity: 2.5 })).toBe(false);
  });

  test("confirm files the quantity total, not the single-item total", async () => {
    const offer = {
      retailer: "CheapShop", priceCents: 10000,
      url: "https://www.cheapshop.example/sony-wh-1000xm5/product/1",
      urlKind: "product", note: "Prices checked", totalCents: 10499, deliveryCents: 499,
      score: 80, sellerType: "retailer", title: "Sony WH-1000XM5 headphones",
      stock: "in_stock", imageUrl: "https://cdn.example.com/xm5.jpg",
    };
    const [deal] = await db.insert(schema.dealRequests).values({
      userId: 0, query: "Sony WH-1000XM5 headphones", status: "approved",
      offersJson: JSON.stringify([offer]), verdict: "x", bestPriceCents: 10000,
      approvedOfferUrl: offer.url,
    }).returning({ id: schema.dealRequests.id });
    const filed = await call("confirmDealBought", { dealId: deal!.id, offerUrl: offer.url, quantity: 3 });
    expect(filed.totalCents).toBe(30499);
    const rows = await db.select().from(schema.ownedItems);
    const passport = rows.find((r) => r.id === filed.ownedId)!;
    expect(passport.pricePaidCents).toBe(30499);
  });
});
