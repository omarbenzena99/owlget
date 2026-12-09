// ─────────────────────────────────────────────────────────────────────────────
// Owlget — FRONTEND-ONLY BACKEND STUB for the standalone Vercel build.
//
// The full Owlget backend (112 typed actions: live retailer search, AI chat,
// voice, receipt scanning, accounts) runs on the Muse space runtime — see
// `server/src/` in this repo, which ships as the reference implementation.
// That runtime (SQLite + ctx.inference + ctx.tool.web_search) does not exist
// on Vercel, so this package is deliberately FRONTEND-ONLY:
//
//   • Every personal-data feature (wishlist, library, money, lists,
//     reminders, negotiations, group buys, loyalty, profile…) works fully,
//     stored in the browser's localStorage on this device only.
//   • Features that genuinely need the server/AI (live deal search, chat
//     brain, voice synthesis, receipt-photo scanning, price checks) return
//     an honest "not connected in this build" result — never fake prices,
//     never invented offers.
//   • Sign-in is a local profile only (no password leaves the device, no
//     account is created anywhere).
//
// To go fully live on Vercel: implement the actions from `server/src/`
// as Vercel Functions backed by Postgres (schema in `server/src/schema.ts`,
// migrations in `drizzle/`), then set VITE_OWLGET_API_URL and switch
// `src/api.ts` to the fetch transport described there.
// ─────────────────────────────────────────────────────────────────────────────

type Row = Record<string, any>;
type Args = Record<string, any>;

const LS_KEY = "owlget-vercel-db-v1";
const STUB_NOTE =
  "Live search and AI are not connected in this standalone build yet — your data is stored on this device only. Nothing was searched and no prices were invented.";

type Db = {
  seq: number;
  collections: Record<string, Row[]>;
  settings: Record<string, any>;
  user: Row | null;
  waitlists: Record<string, string[]>;
};

const COLLECTIONS = [
  "deals", "wishlist", "owned", "subscriptions", "expenses", "lists",
  "reminders", "loyalty", "giftCards", "coupons", "plans", "contracts",
  "goals", "giftPlans", "negotiations", "groups", "threads", "messages",
  "priceHistory",
];

function emptyDb(): Db {
  const collections: Record<string, Row[]> = {};
  for (const c of COLLECTIONS) collections[c] = [];
  return { seq: 1, collections, settings: {}, user: null, waitlists: {} };
}

function load(): Db {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Db;
      if (parsed && typeof parsed === "object" && parsed.collections) {
        const base = emptyDb();
        return { ...base, ...parsed, collections: { ...base.collections, ...parsed.collections } };
      }
    }
  } catch { /* private mode / corrupt → start empty */ }
  return emptyDb();
}

let db = load();
function save() {
  try { window.localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch { /* ignore */ }
}
function col(name: string): Row[] { return db.collections[name] ?? (db.collections[name] = []); }
function nextId(): number { return db.seq++; }
function nowIso(): string { return new Date().toISOString(); }
function todayStr(): string { return nowIso().slice(0, 10); }

function insert(name: string, row: Row): Row {
  const r = { id: nextId(), createdAt: nowIso(), ...row };
  col(name).unshift(r);
  save();
  return r;
}
function update(name: string, id: unknown, patch: Row): Row | null {
  const r = col(name).find((x) => x.id === id);
  if (!r) return null;
  Object.assign(r, patch);
  save();
  return r;
}
function remove(name: string, id: unknown): void {
  db.collections[name] = col(name).filter((x) => x.id !== id);
  save();
}
function byId(name: string, id: unknown): Row | null {
  return col(name).find((x) => x.id === id) ?? null;
}

// ── Row shapers: give stored rows the exact field shape the UI renders ──
function dealRow(r: Row): Row {
  return {
    id: r.id, query: r.query ?? "", inputUrl: r.inputUrl ?? null,
    budgetCents: r.budgetCents ?? null, status: r.status ?? "report",
    offers: Array.isArray(r.offers) ? r.offers : [], verdict: r.verdict ?? "",
    negotiationDraft: r.negotiationDraft ?? null,
    bestPriceCents: r.bestPriceCents ?? null,
    createdAt: r.createdAt ?? nowIso(),
  };
}
function ownedRow(r: Row): Row {
  return {
    protectionStatus: "none", protectionUntil: null, protectionBestCents: null,
    protectionRetailer: null, protectionUrl: null, protectionCheckedAt: null,
    protectionRefundCents: null, resaleStatus: "none", resalePriceCents: null,
    orderStatus: "ordered", trackingNumber: null, trackingUrl: null,
    deliveryEta: null, returnBy: null, retailer: null, warrantyEndDate: null,
    manualUrl: null, repairGuide: null, spareParts: null, serialNumber: null,
    notes: null, dealRequestId: null, ...r,
  };
}
function groupRow(r: Row): Row {
  return {
    targetPriceCents: null, agreedPriceCents: null, agreedUrl: null,
    dealRequestId: null, status: "gathering", ...r,
    members: Array.isArray(r.members) ? r.members : [],
    memberCount: Array.isArray(r.members) ? r.members.length + 1 : 1,
  };
}
function negotiationRow(r: Row): Row {
  return {
    dealRequestId: null, groupBuyId: null, targetPriceCents: null,
    bestVerifiedCents: null, openingCents: null, walkawayCents: null,
    landingLowCents: null, landingHighCents: null, status: "draft",
    sellerOfferCents: null, agreedPriceCents: null, productUrl: null,
    ...r, log: Array.isArray(r.log) ? r.log : [],
  };
}

function monthlySubCents(s: Row): number {
  const a = typeof s.amountCents === "number" ? s.amountCents : 0;
  if (s.cycle === "weekly") return Math.round((a * 52) / 12);
  if (s.cycle === "yearly") return Math.round(a / 12);
  return a;
}

function dashboard(): Row {
  const month = todayStr().slice(0, 7);
  const monthSpend = col("expenses")
    .filter((e) => typeof e.date === "string" && e.date.startsWith(month))
    .reduce((sum, e) => sum + (e.amountCents ?? 0), 0);
  const subs = col("subscriptions").filter((s) => s.active !== 0 && s.active !== false);
  const profile = db.settings.profile ?? null;
  const negs = col("negotiations");
  const negotiated = negs
    .filter((n) => n.status === "accepted" || n.status === "bought")
    .reduce((sum, n) => sum + Math.max(0, (n.bestVerifiedCents ?? 0) - (n.agreedPriceCents ?? n.bestVerifiedCents ?? 0)), 0);
  const owned = col("owned");
  const protReceived = owned.reduce((sum, o) => sum + (o.protectionRefundCents ?? 0), 0);
  const protPending = owned
    .filter((o) => o.protectionStatus === "drop_found")
    .reduce((sum, o) => sum + Math.max(0, (o.pricePaidCents ?? 0) - (o.protectionBestCents ?? o.pricePaidCents ?? 0)), 0);
  const resale = owned
    .filter((o) => o.resaleStatus === "sold")
    .reduce((sum, o) => sum + (o.resalePriceCents ?? 0), 0);
  return {
    dealCount: col("deals").length,
    openDealCount: col("deals").filter((d) => d.status === "report" || d.status === "approved").length,
    boughtDealCount: col("deals").filter((d) => d.status === "bought").length,
    totalSavedCents: negotiated + protReceived + resale,
    wishlistCount: col("wishlist").length,
    wishlistAtTarget: col("wishlist").filter((w) => w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents).length,
    ownedCount: owned.length,
    ownedValueCents: owned.reduce((sum, o) => sum + (o.pricePaidCents ?? 0), 0),
    monthSpendCents: monthSpend,
    monthlyBudgetCents: db.settings.monthlyBudgetCents ?? profile?.monthlyBudgetCents ?? null,
    subscriptionMonthlyCents: subs.reduce((sum, s) => sum + monthlySubCents(s), 0),
    activeSubscriptions: subs.length,
    openLists: col("lists").length,
    openListItems: col("lists").reduce((sum, l) => sum + (Array.isArray(l.items) ? l.items.filter((i: Row) => !i.bought).length : 0), 0),
    protectionPendingCents: protPending,
    protectionReceivedCents: protReceived,
    negotiatedSavingsCents: negotiated,
    resaleReceivedCents: resale,
    activeNegotiations: negs.filter((n) => !["accepted", "rejected", "bought"].includes(n.status)).length,
    activeGroupBuys: col("groups").filter((g) => g.status === "gathering" || g.status === "negotiating").length,
  };
}

const AI_PROVIDERS = ["gemini", "tavily", "groq", "chirp", "cartesia", "elevenlabs"];

const handlers: Record<string, (a: Args) => unknown> = {
  // ── Dashboard ──────────────────────────────────────────────────────────
  getDashboard: () => dashboard(),

  // ── Deals (search itself needs the live backend) ───────────────────────
  runDealSearch: (a) => ({
    deal: {
      id: -1, query: String(a.query ?? ""), inputUrl: a.inputUrl ?? null,
      budgetCents: a.budgetCents ?? null, status: "report", offers: [],
      verdict: STUB_NOTE, negotiationDraft: null, bestPriceCents: null,
      createdAt: nowIso(),
    },
    cached: false,
  }),
  listDealRequests: () => ({ deals: col("deals").map(dealRow) }),
  draftNegotiation: () => ({ message: "" }),
  approveDealPurchase: (a) => {
    const item = insert("owned", ownedRow({
      name: String(a.name ?? "Item"), category: a.category ?? "Other",
      retailer: a.retailer ?? null, purchaseDate: a.purchaseDate ?? todayStr(),
      pricePaidCents: a.pricePaidCents ?? 0, warrantyEndDate: a.warrantyEndDate ?? null,
      dealRequestId: a.dealId ?? null, protectionStatus: "watching",
      protectionUntil: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
    }));
    if (a.dealId != null) update("deals", a.dealId, { status: "bought" });
    return { ownedId: item.id };
  },
  setDealStatus: (a) => { if (a.id != null) update("deals", a.id, { status: a.status }); return { ok: true }; },
  deleteDealRequest: (a) => { remove("deals", a.id); return { ok: true }; },
  dealInsights: (a) => {
    const deal = byId("deals", a.dealId);
    const best = deal && Array.isArray(deal.offers) && deal.offers.length
      ? Math.min(...deal.offers.map((o: Row) => o.totalCents || o.priceCents || 0))
      : null;
    return {
      verdict: "either", confidence: "low", bestCents: best,
      historyCount: 0, historyMinCents: null, historyAvgCents: null,
      historyFirstDate: null, vsAvgPct: null, saleKey: null,
      saleDaysAway: null, saleNow: false,
      reasons: ["Price history builds up as you run searches in the full Owlget app."],
    };
  },
  getPriceHistory: () => ({ points: [] }),
  findCoupons: (a) => ({ retailer: String(a.retailer ?? ""), checkedAt: nowIso(), coupons: [] }),
  purgeImplausiblePrices: () => ({ reportsScanned: col("deals").length, reportsFixed: 0, offersRemoved: 0, wishlistCleared: 0 }),

  // ── Wishlist ───────────────────────────────────────────────────────────
  listWishlist: () => ({
    items: col("wishlist").map((r) => ({
      category: "Other", productUrl: null, retailer: null, targetPriceCents: null,
      currentPriceCents: null, lastCheckedAt: null, note: null, ...r,
    })),
  }),
  addWishlistItem: (a) => ({ id: insert("wishlist", { ...a, sessionToken: undefined }).id }),
  updateWishlistItem: (a) => { const { id, ...rest } = a; update("wishlist", id, rest); return { ok: true }; },
  deleteWishlistItem: (a) => { remove("wishlist", a.id); return { ok: true }; },
  checkWishlistPrice: (a) => {
    const w = byId("wishlist", a.id);
    return { found: !!w, currentPriceCents: w?.currentPriceCents ?? null, retailer: w?.retailer ?? null, note: STUB_NOTE };
  },

  // ── Library / owned items ──────────────────────────────────────────────
  listOwned: () => ({ items: col("owned").map(ownedRow) }),
  addOwnedItem: (a) => ({ id: insert("owned", ownedRow({ ...a })).id }),
  updateOwnedItem: (a) => { const { id, ...rest } = a; update("owned", id, rest); return { ok: true }; },
  deleteOwnedItem: (a) => { remove("owned", a.id); return { ok: true }; },
  setOrderTracking: (a) => { const { id, ...rest } = a; update("owned", id, rest); return { ok: true }; },
  checkPriceProtection: (a) => {
    const o = byId("owned", a.ownedId ?? a.id);
    return {
      status: o?.protectionStatus ?? "none", bestPriceCents: o?.protectionBestCents ?? null,
      retailer: o?.protectionRetailer ?? null, url: o?.protectionUrl ?? null,
      refundCents: 0, claimDraft: null, checkedAt: nowIso(), note: STUB_NOTE,
    };
  },
  setProtectionState: (a) => { const { id, ownedId, ...rest } = a; update("owned", ownedId ?? id, rest); return { ok: true }; },
  resaleListing: (a) => {
    const o = byId("owned", a.ownedId ?? a.id);
    const basis = o?.pricePaidCents ?? 0;
    return {
      title: o ? `Sell: ${o.name}` : "Sell your item",
      description: "Suggested from the price you paid. Live market checks need the full Owlget backend.",
      lowCents: Math.round(basis * 0.4), highCents: Math.round(basis * 0.6),
      basisNewCents: basis, basis: "price_paid",
    };
  },
  setResaleStatus: (a) => { const { id, ownedId, ...rest } = a; update("owned", ownedId ?? id, rest); return { ok: true }; },
  summarizeManual: () => ({ summary: STUB_NOTE, provider: "none" }),
  findPassportLinks: () => ({ manualUrl: null, repairGuide: null, spareParts: null }),

  // ── Money ──────────────────────────────────────────────────────────────
  listMoney: () => ({
    subscriptions: col("subscriptions").map((r) => ({ category: "Other", active: 1, cycle: "monthly", ...r })),
    expenses: col("expenses").map((r) => ({ category: "Other", ...r })),
    monthlyBudgetCents: db.settings.monthlyBudgetCents ?? db.settings.profile?.monthlyBudgetCents ?? null,
  }),
  addSubscription: (a) => ({ id: insert("subscriptions", { ...a }).id }),
  updateSubscription: (a) => { const { id, ...rest } = a; update("subscriptions", id, rest); return { id: a.id }; },
  deleteSubscription: (a) => { remove("subscriptions", a.id); return { id: a.id }; },
  addExpense: (a) => ({ id: insert("expenses", { ...a }).id }),
  deleteExpense: (a) => { remove("expenses", a.id); return { id: a.id }; },
  setMonthlyBudget: (a) => { db.settings.monthlyBudgetCents = a.monthlyBudgetCents ?? null; save(); return { ok: true }; },
  listMoneyExtras: () => ({
    plans: col("plans").map((r) => {
      const total = r.totalCents ?? r.monthlyCents * r.termMonths;
      return { retailer: null, totalCents: null, ...r, payoffDate: r.startDate, remainingCents: Math.max(0, total - r.monthlyCents * (r.paidMonths ?? 0)) };
    }),
    monthlyTotalCents: col("plans").reduce((s, p) => s + (p.monthlyCents ?? 0), 0),
    contracts: col("contracts").map((r) => ({ kind: "other", provider: null, monthlyCents: null, renewalDate: null, cancelByDate: null, note: null, ...r })),
    goals: col("goals").map((r) => ({ savedCents: 0, ...r })),
  }),
  saveInstallmentPlan: (a) => a.id ? (update("plans", a.id, a), { id: a.id }) : { id: insert("plans", { ...a }).id },
  deleteInstallmentPlan: (a) => { remove("plans", a.id); return { id: a.id }; },
  saveContract: (a) => a.id ? (update("contracts", a.id, a), { id: a.id }) : { id: insert("contracts", { ...a }).id },
  deleteContract: (a) => { remove("contracts", a.id); return { id: a.id }; },
  draftContractNegotiation: () => ({ message: "" }),
  saveSavingsGoal: (a) => a.id ? (update("goals", a.id, a), { id: a.id }) : { id: insert("goals", { ...a }).id },
  deleteSavingsGoal: (a) => { remove("goals", a.id); return { id: a.id }; },
  listGiftPlans: () => ({ plans: col("giftPlans").map((r) => ({ budgetCents: null, idea: null, ...r })) }),
  saveGiftPlan: (a) => a.id ? (update("giftPlans", a.id, a), { id: a.id }) : { id: insert("giftPlans", { ...a }).id },
  deleteGiftPlan: (a) => { remove("giftPlans", a.id); return { id: a.id }; },

  // ── Shared lists ───────────────────────────────────────────────────────
  listSharedLists: () => ({
    lists: col("lists").map((l) => ({ ...l, items: Array.isArray(l.items) ? l.items : [] })),
  }),
  createSharedList: (a) => ({ id: insert("lists", { name: a.name ?? "List", items: [] }).id }),
  deleteSharedList: (a) => { remove("lists", a.id); return { ok: true }; },
  addSharedListItem: (a) => {
    const l = byId("lists", a.listId);
    if (!l) return { id: -1 };
    const item = { id: nextId(), name: a.name ?? "", quantity: a.quantity ?? null, addedBy: a.addedBy ?? null, claimedBy: null, bought: 0, priceCents: a.priceCents ?? null, createdAt: nowIso() };
    l.items = [item, ...(Array.isArray(l.items) ? l.items : [])];
    save();
    return { id: item.id };
  },
  updateSharedListItem: (a) => {
    for (const l of col("lists")) {
      const items = Array.isArray(l.items) ? l.items : [];
      const it = items.find((i: Row) => i.id === a.id);
      if (it) { const { id, listId, ...rest } = a; Object.assign(it, rest); save(); break; }
    }
    return { ok: true };
  },
  deleteSharedListItem: (a) => {
    for (const l of col("lists")) {
      if (Array.isArray(l.items)) l.items = l.items.filter((i: Row) => i.id !== a.id);
    }
    save();
    return { ok: true };
  },

  // ── Reminders ──────────────────────────────────────────────────────────
  listReminders: () => ({
    reminders: col("reminders")
      .map((r) => ({ note: null, kind: "custom", done: 0, ...r }))
      .sort((x, y) => String(x.dueDate).localeCompare(String(y.dueDate))),
  }),
  addReminder: (a) => ({ id: insert("reminders", { done: 0, note: null, kind: "custom", ...a }).id }),
  setReminderDone: (a) => { update("reminders", a.id, { done: a.done ? 1 : 0 }); return { ok: true }; },
  deleteReminder: (a) => { remove("reminders", a.id); return { ok: true }; },

  // ── Negotiations & group buys ──────────────────────────────────────────
  listNegotiations: () => ({ negotiations: col("negotiations").map(negotiationRow) }),
  createNegotiation: (a) => {
    const n = insert("negotiations", negotiationRow({ ...a, log: Array.isArray(a.log) ? a.log : [] }));
    return { negotiation: negotiationRow(n) };
  },
  logSellerReply: (a) => {
    const n = byId("negotiations", a.negotiationId ?? a.id);
    const price = typeof a.priceCents === "number" ? a.priceCents : null;
    if (n) {
      n.log = [...(Array.isArray(n.log) ? n.log : []), { at: nowIso(), who: "seller", text: String(a.text ?? ""), ...(price != null ? { priceCents: price } : {}) }];
      if (price != null) n.sellerOfferCents = price;
      save();
    }
    const target = n?.targetPriceCents ?? null;
    const counter = price != null && target != null ? Math.round((price + target) / 2) : price;
    return { sellerPriceCents: price, suggestedCounterCents: counter, draft: "" };
  },
  setNegotiationStatus: (a) => { const { id, negotiationId, ...rest } = a; update("negotiations", negotiationId ?? id, rest); return { ok: true }; },
  acceptNegotiation: (a) => {
    const n = byId("negotiations", a.negotiationId ?? a.id);
    if (!n) return { ownedId: -1 };
    update("negotiations", n.id, { status: "accepted", agreedPriceCents: a.agreedPriceCents ?? n.sellerOfferCents ?? n.targetPriceCents });
    const item = insert("owned", ownedRow({
      name: n.productName, retailer: n.retailer, purchaseDate: todayStr(),
      pricePaidCents: a.agreedPriceCents ?? n.sellerOfferCents ?? 0,
      protectionStatus: "watching",
      protectionUntil: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
    }));
    return { ownedId: item.id };
  },
  listGroupBuys: () => ({ groups: col("groups").map(groupRow) }),
  createGroupBuy: (a) => {
    const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    const g = insert("groups", groupRow({ ...a, code, members: [] }));
    return { group: groupRow(g) };
  },
  joinGroupBuy: (a) => {
    const g = col("groups").find((x) => String(x.code).toUpperCase() === String(a.code ?? "").toUpperCase());
    if (!g) return { group: null };
    g.members = [...(Array.isArray(g.members) ? g.members : []), { id: nextId(), name: a.name ?? "Member", createdAt: nowIso() }];
    if (g.status === "gathering") g.status = "negotiating";
    save();
    return { group: groupRow(g) };
  },
  setGroupBuyStatus: (a) => { const { id, groupBuyId, ...rest } = a; update("groups", groupBuyId ?? id, rest); return { ok: true }; },

  // ── Negotiate Hub threads ──────────────────────────────────────────────
  listThreads: () => ({
    threads: col("threads").map((tRow) => {
      const msgs = col("messages").filter((m) => m.threadId === tRow.id);
      const last = msgs[msgs.length - 1];
      return { kind: "buyer", productName: null, groupBuyId: null, unreadCount: 0, blocked: 0, reported: 0, ...tRow, lastText: last?.text ?? null, lastAt: last?.createdAt ?? tRow.createdAt ?? null };
    }),
  }),
  createThread: (a) => ({ id: insert("threads", { kind: "buyer", unreadCount: 0, blocked: 0, reported: 0, ...a }).id }),
  listThreadMessages: (a) => ({
    messages: col("messages").filter((m) => m.threadId === a.threadId)
      .map((m) => ({ who: "me", offerCents: null, offerKind: null, ...m, at: m.createdAt })),
  }),
  sendThreadMessage: (a) => ({ id: insert("messages", { who: "me", offerCents: null, offerKind: null, ...a }).id }),
  setThreadFlags: (a) => { const { id, threadId, ...rest } = a; update("threads", threadId ?? id, rest); return { ok: true }; },
  suggestThreadCounter: (a) => ({ suggestedCents: a.offerCents ?? null, message: "", leverageCents: null }),

  // ── Loyalty, gift cards, coupons ───────────────────────────────────────
  listLoyalty: () => ({
    accounts: col("loyalty").map((r) => ({
      kind: "airline", memberMasked: r.memberNumber ? `••••${String(r.memberNumber).slice(-4)}` : null,
      points: 0, valueCents: null, expiryDate: null, note: null, ...r,
    })),
    giftCards: col("giftCards").map((r) => ({ balanceCents: 0, codeHint: null, expiryDate: null, ...r })),
    coupons: col("coupons").map((r) => ({ store: null, code: null, discountText: null, expiryDate: null, ...r, used: !!r.used })),
    totalPointsValueCents: col("loyalty").reduce((s, r) => s + (r.valueCents ?? 0), 0),
    giftTotalCents: col("giftCards").reduce((s, r) => s + (r.balanceCents ?? 0), 0),
  }),
  saveLoyaltyAccount: (a) => a.id ? (update("loyalty", a.id, a), { id: a.id }) : { id: insert("loyalty", { ...a }).id },
  deleteLoyaltyAccount: (a) => { remove("loyalty", a.id); return { id: a.id }; },
  extractLoyaltyFromText: () => ({ program: "", points: 0, valueCents: null, expiryDate: null, found: false }),
  saveGiftCard: (a) => a.id ? (update("giftCards", a.id, a), { id: a.id }) : { id: insert("giftCards", { ...a }).id },
  deleteGiftCard: (a) => { remove("giftCards", a.id); return { id: a.id }; },
  saveCoupon: (a) => a.id ? (update("coupons", a.id, a), { id: a.id }) : { id: insert("coupons", { ...a }).id },
  deleteCoupon: (a) => { remove("coupons", a.id); return { id: a.id }; },

  // ── Waitlists (stored locally; no payment, exactly like the real app) ──
  joinPremiumWaitlist: (a) => {
    const list = (db.waitlists.premium ??= []);
    if (a.email && !list.includes(a.email)) list.push(a.email);
    save();
    return { ok: true, count: list.length };
  },
  getPremiumWaitlist: () => ({ count: (db.waitlists.premium ?? []).length }),
  joinCardWaitlist: (a) => {
    const list = (db.waitlists.card ??= []);
    const key = a.email ?? "me";
    if (!list.includes(key)) list.push(key);
    save();
    return { joined: true, count: list.length };
  },
  getCardWaitlist: () => ({ joined: (db.waitlists.card ?? []).length > 0, count: (db.waitlists.card ?? []).length }),
  getReferralCode: () => ({ code: "OWLGET" }),

  // ── Receipts ───────────────────────────────────────────────────────────
  parseReceiptText: (a) => {
    const text = String(a.text ?? "");
    const amount = text.match(/(\d{1,5})[.,](\d{2})\s*€|€\s*(\d{1,5})[.,](\d{2})/);
    const priceCents = amount ? Number(amount[1] ?? amount[3]) * 100 + Number(amount[2] ?? amount[4]) : null;
    const dateM = text.match(/(\d{4}-\d{2}-\d{2})|(\d{2})\.(\d{2})\.(\d{4})/);
    const date = dateM ? (dateM[1] ?? `${dateM[4]}-${dateM[3]}-${dateM[2]}`) : null;
    const firstLine = text.split("\n").map((s) => s.trim()).find((s) => s.length > 2) ?? "";
    return {
      name: firstLine.slice(0, 80), retailer: null, priceCents, date,
      orderNumber: null, serialNumber: null, trackingNumber: null,
      category: "Other", confidence: priceCents != null ? 0.4 : 0.2,
    };
  },
  scanReceiptImage: () => ({
    found: false, name: null, category: null, retailer: null, purchaseDate: null,
    priceEur: null, warrantyEndDate: null, serialNumber: null, summary: null, note: STUB_NOTE,
  }),

  // ── Profile / settings / household / roadmap ───────────────────────────
  getProfile: () => ({ profile: db.settings.profile ?? null }),
  updateProfile: (a) => {
    const { sessionToken, ...profile } = a;
    db.settings.profile = { ...(db.settings.profile ?? {}), ...profile };
    if (typeof a.monthlyBudgetCents !== "undefined") db.settings.monthlyBudgetCents = a.monthlyBudgetCents;
    save();
    return { profile: db.settings.profile };
  },
  getHousehold: () => ({ members: db.settings.household ?? [] }),
  saveHousehold: (a) => { db.settings.household = Array.isArray(a.members) ? a.members : []; save(); return { ok: true }; },
  getRoadmapState: () => ({ checked: Array.isArray(db.settings.roadmap) ? db.settings.roadmap : [] }),
  saveRoadmapState: (a) => { db.settings.roadmap = Array.isArray(a.checked) ? a.checked : []; save(); return { ok: true }; },
  resetAllData: () => {
    db = emptyDb();
    save();
    try { window.localStorage.removeItem("modo-session"); } catch { /* ignore */ }
    return { ok: true };
  },
  exportMyData: () => ({ json: JSON.stringify({ exportedAt: nowIso(), build: "owlget-vercel-frontend-only", data: db }, null, 2) }),
  autopilotRefresh: () => ({ ran: false, wishlistChecked: 0, wishlistAtTarget: 0, protectionChecked: 0, dropsFound: 0, checkedAt: nowIso() }),

  // ── Chat / AI / voice (need the live backend) ──────────────────────────
  modoChat: () => ({
    intent: "general", product: null, budgetCents: null, paymentMode: null,
    topic: null, reply: STUB_NOTE,
  }),
  synthesizeSpeech: () => ({ audioBase64: null, mimeType: "", provider: "none", cached: false, note: STUB_NOTE }),
  transcribeAudio: () => ({ text: "", provider: "none", note: STUB_NOTE }),
  getFxRates: () => ({ base: "EUR", date: null, rates: { EUR: 1 } }),

  // ── AI connections (keys belong in Vercel env vars in a real deploy) ──
  getAiConnections: () => ({
    providers: AI_PROVIDERS.map((id) => ({
      id, connected: false, source: "none", masked: null, lastTestOk: null, lastTestMessage: null,
    })),
    usage: {
      chatRequests: 0, searches: 0, voiceChars: 0, voiceGenerations: 0,
      cartesiaChars: 0, elevenlabsChars: 0, transcriptionMinutes: 0,
    },
  }),
  saveAiKey: () => ({ ok: false, message: STUB_NOTE }),
  removeAiKey: () => ({ ok: true, message: "No key is stored in this build." }),
  testAiConnection: () => ({ ok: false, message: STUB_NOTE }),

  // ── Accounts (local profile only in this build) ────────────────────────
  registerWithEmail: (a) => {
    db.user = { id: 1, name: String(a.name ?? ""), email: String(a.email ?? "") };
    save();
    return { ok: true, token: "local-stub-token", user: db.user };
  },
  signInWithEmail: (a) => {
    if (!db.user) db.user = { id: 1, name: "", email: String(a.email ?? "") };
    save();
    return { ok: true, token: "local-stub-token", user: db.user };
  },
  signInWithOAuthToken: () => ({ ok: false, token: null, user: null }),
  getAccount: () => ({ user: db.user }),
  signOut: () => ({ ok: true }),
  getOAuthConfig: () => ({ googleClientId: null, facebookAppId: null, appleClientId: null }),
  saveOAuthConfig: () => ({ ok: false }),
  getAccessInfo: () => ({ signedIn: !!db.user, isOwner: true, accountsExist: !!db.user }),
  getProductionConfig: () => ({
    envKeys: { gemini: false, tavily: false, groq: false, cartesia: false, elevenlabs: false },
    databaseUrlSet: false, authSecretSet: false,
    oauth: { google: false, facebook: false, apple: false },
  }),
};

/** Dispatch one action call to the local stub. Unknown actions resolve to
 *  an empty object so optional UI surfaces degrade to their empty states. */
export async function callAction(name: string, args: Args): Promise<unknown> {
  const fn = handlers[name];
  if (!fn) return {};
  const { sessionToken: _ignored, ...rest } = args ?? {};
  return fn(rest);
}
