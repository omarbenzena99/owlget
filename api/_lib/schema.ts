// Owlget schema — POSTGRES port for the Vercel deployment.
//
// This mirrors `server/src/schema.ts` (the Muse app's SQLite schema)
// table-for-table and column-for-column: same table names, same column
// names, same JS property names, so the ported action code in
// `./actions.ts` runs unchanged. Dialect differences only:
//   • integer autoincrement PKs      → serial
//   • integer timestamp_ms columns   → timestamptz (mode "date": the
//     action code calls .toISOString() on them, exactly as on SQLite)
//   • auth_sessions.expires_at       → bigint (mode "number": it holds
//     epoch milliseconds, which overflow a 32-bit integer)
//   • money stays integer cents (EUR); calendar dates stay YYYY-MM-DD
//     text, exactly as in the Muse app.
//
// DDL for these tables lives in `./ddl.ts` (and as a plain SQL file in
// `drizzle-pg/0001_postgres_schema.sql` for manual setup).

import { bigint, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { mode: "date", withTimezone: true })
    .notNull()
    .$defaultFn(() => new Date());

export const dealRequests = pgTable("deal_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  query: text("query").notNull(),
  inputUrl: text("input_url"),
  budgetCents: integer("budget_cents"),
  status: text("status", {
    enum: ["report", "approved", "bought", "dismissed"],
  })
    .notNull()
    .default("report"),
  // JSON array of { retailer, priceCents, url, note }
  offersJson: text("offers_json").notNull().default("[]"),
  verdict: text("verdict").notNull().default(""),
  negotiationDraft: text("negotiation_draft"),
  bestPriceCents: integer("best_price_cents"),
  approvedOfferUrl: text("approved_offer_url"),
  preparedCheckoutKey: text("prepared_checkout_key"),
  preparedCheckoutState: text("prepared_checkout_state"),
  preparedCheckoutJson: text("prepared_checkout_json"),
  preparedCheckoutAt: text("prepared_checkout_at"),
  searchCacheKey: text("search_cache_key"),
  lastCheckedAt: text("last_checked_at"),
  createdAt: createdAt(),
});

export const wishlistItems = pgTable("wishlist_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  category: text("category").notNull().default("Other"),
  productUrl: text("product_url"),
  retailer: text("retailer"),
  targetPriceCents: integer("target_price_cents"),
  currentPriceCents: integer("current_price_cents"),
  lastCheckedAt: timestamp("last_checked_at", { mode: "date", withTimezone: true }),
  note: text("note"),
  createdAt: createdAt(),
});

export const ownedItems = pgTable("owned_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  category: text("category").notNull().default("Other"),
  retailer: text("retailer"),
  purchaseDate: text("purchase_date").notNull(),
  pricePaidCents: integer("price_paid_cents").notNull(),
  warrantyEndDate: text("warranty_end_date"),
  manualUrl: text("manual_url"),
  repairGuide: text("repair_guide"),
  spareParts: text("spare_parts"),
  serialNumber: text("serial_number"),
  // Product identifiers from the retailer's / manufacturer's own
  // data (JSON-LD gtin/mpn/model on the product page, or the receipt):
  // shown on the passport when they exist, honestly empty otherwise.
  modelNumber: text("model_number"),
  ean: text("ean"),
  mpn: text("mpn"),
  // Car passport (category "Motors"): VIN, plate, mileage, fuel /
  // gearbox, first registration and the TÜV / insurance / service
  // dates; documents_json is the stored-documents checklist.
  vin: text("vin"),
  licensePlate: text("license_plate"),
  mileageKm: integer("mileage_km"),
  fuelType: text("fuel_type"),
  gearbox: text("gearbox"),
  firstRegistration: text("first_registration"),
  tuvUntil: text("tuv_until"),
  insuranceUntil: text("insurance_until"),
  serviceUntil: text("service_until"),
  documentsJson: text("documents_json").notNull().default("[]"),
  notes: text("notes"),
  dealRequestId: integer("deal_request_id"),
  negotiationId: integer("negotiation_id"),
  // Price protection: watching / drop_found / claimed / refund_received
  // / expired / none. Window end is a YYYY-MM-DD calendar date.
  protectionStatus: text("protection_status").notNull().default("none"),
  protectionUntil: text("protection_until"),
  protectionBestCents: integer("protection_best_cents"),
  protectionRetailer: text("protection_retailer"),
  protectionUrl: text("protection_url"),
  protectionCheckedAt: timestamp("protection_checked_at", { mode: "date", withTimezone: true }),
  protectionRefundCents: integer("protection_refund_cents"),
  // Resale: none / listed / sold / cancelled.
  resaleStatus: text("resale_status").notNull().default("none"),
  resalePriceCents: integer("resale_price_cents"),
  // Delivery & returns tracking. Status is one of ordered / shipped /
  // out_for_delivery / delivered / returned; deliveryEta and returnBy
  // are YYYY-MM-DD calendar dates.
  orderStatus: text("order_status").notNull().default("ordered"),
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),
  deliveryEta: text("delivery_eta"),
  returnBy: text("return_by"),
  createdAt: createdAt(),
});

export const negotiations = pgTable("negotiations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  productName: text("product_name").notNull(),
  retailer: text("retailer").notNull(),
  dealRequestId: integer("deal_request_id"),
  groupBuyId: integer("group_buy_id"),
  targetPriceCents: integer("target_price_cents"),
  bestVerifiedCents: integer("best_verified_cents"),
  openingCents: integer("opening_cents"),
  walkawayCents: integer("walkaway_cents"),
  landingLowCents: integer("landing_low_cents"),
  landingHighCents: integer("landing_high_cents"),
  status: text("status", {
    enum: ["draft", "sent", "replied", "countered", "accepted", "rejected", "bought"],
  })
    .notNull()
    .default("draft"),
  sellerOfferCents: integer("seller_offer_cents"),
  agreedPriceCents: integer("agreed_price_cents"),
  productUrl: text("product_url"),
  // JSON array of { at, who: "modo"|"seller"|"user", text, priceCents? }
  logJson: text("log_json").notNull().default("[]"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const groupBuys = pgTable("group_buys", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  productName: text("product_name").notNull(),
  code: text("code").notNull(),
  targetPriceCents: integer("target_price_cents"),
  status: text("status", {
    enum: ["gathering", "negotiating", "secured", "closed"],
  })
    .notNull()
    .default("gathering"),
  agreedPriceCents: integer("agreed_price_cents"),
  agreedUrl: text("agreed_url"),
  dealRequestId: integer("deal_request_id"),
  createdAt: createdAt(),
});

export const groupBuyMembers = pgTable("group_buy_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  groupBuyId: integer("group_buy_id").notNull(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  amountCents: integer("amount_cents").notNull(),
  cycle: text("cycle", { enum: ["weekly", "monthly", "yearly"] })
    .notNull()
    .default("monthly"),
  nextRenewalDate: text("next_renewal_date").notNull(),
  category: text("category").notNull().default("Other"),
  active: integer("active").notNull().default(1),
  createdAt: createdAt(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  category: text("category").notNull().default("Other"),
  date: text("date").notNull(),
  createdAt: createdAt(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const sharedLists = pgTable("shared_lists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  shareCode: text("share_code"),
  createdAt: createdAt(),
});

export const sharedListMembers = pgTable("shared_list_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  listId: integer("list_id").notNull(),
  name: text("name").notNull().default(""),
  createdAt: createdAt(),
});

export const sharedListItems = pgTable("shared_list_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  listId: integer("list_id").notNull(),
  name: text("name").notNull(),
  quantity: text("quantity"),
  addedBy: text("added_by"),
  claimedBy: text("claimed_by"),
  bought: integer("bought").notNull().default(0),
  priceCents: integer("price_cents"),
  createdAt: createdAt(),
});

// Accounts: email/password (PBKDF2 hash only, never the password) and
// social sign-in identities. Sessions store only a SHA-256 hash of the
// bearer token the client holds.
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  passwordHash: text("password_hash"),
  provider: text("provider").notNull().default("email"),
  providerSub: text("provider_sub"),
  createdAt: createdAt(),
});

export const authSessions = pgTable("auth_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  createdAt: createdAt(),
});

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  title: text("title").notNull(),
  dueDate: text("due_date").notNull(),
  note: text("note"),
  done: integer("done").notNull().default(0),
  createdAt: createdAt(),
});

export const loyaltyAccounts = pgTable("loyalty_accounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  program: text("program").notNull(),
  kind: text("kind").notNull().default("airline"),
  memberNumber: text("member_number"),
  points: integer("points").notNull().default(0),
  valueCents: integer("value_cents"),
  expiryDate: text("expiry_date"),
  note: text("note"),
  createdAt: createdAt(),
});

export const giftCards = pgTable("gift_cards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  store: text("store").notNull(),
  balanceCents: integer("balance_cents").notNull().default(0),
  codeHint: text("code_hint"),
  expiryDate: text("expiry_date"),
  createdAt: createdAt(),
});

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  title: text("title").notNull(),
  store: text("store"),
  code: text("code"),
  discountText: text("discount_text"),
  expiryDate: text("expiry_date"),
  used: integer("used").notNull().default(0),
  createdAt: createdAt(),
});

export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  productKey: text("product_key").notNull(),
  productName: text("product_name").notNull(),
  retailer: text("retailer").notNull(),
  priceCents: integer("price_cents").notNull(),
  createdAt: createdAt(),
});

export const installmentPlans = pgTable("installment_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  retailer: text("retailer"),
  monthlyCents: integer("monthly_cents").notNull(),
  termMonths: integer("term_months").notNull(),
  paidMonths: integer("paid_months").notNull().default(0),
  totalCents: integer("total_cents"),
  startDate: text("start_date").notNull(),
  createdAt: createdAt(),
});

export const contracts = pgTable("contracts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("other"),
  provider: text("provider"),
  monthlyCents: integer("monthly_cents"),
  renewalDate: text("renewal_date"),
  cancelByDate: text("cancel_by_date"),
  note: text("note"),
  createdAt: createdAt(),
});

export const savingsGoals = pgTable("savings_goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  targetCents: integer("target_cents").notNull(),
  savedCents: integer("saved_cents").notNull().default(0),
  createdAt: createdAt(),
});

export const giftPlans = pgTable("gift_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  person: text("person").notNull(),
  occasion: text("occasion").notNull(),
  date: text("date").notNull(),
  budgetCents: integer("budget_cents"),
  idea: text("idea"),
  createdAt: createdAt(),
});

export const threads = pgTable("threads", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  kind: text("kind").notNull().default("buyer"),
  title: text("title").notNull(),
  productName: text("product_name"),
  groupBuyId: integer("group_buy_id"),
  listingId: integer("listing_id"),
  unreadCount: integer("unread_count").notNull().default(0),
  blocked: integer("blocked").notNull().default(0),
  reported: integer("reported").notNull().default(0),
  createdAt: createdAt(),
});

export const threadMessages = pgTable("thread_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  threadId: integer("thread_id").notNull(),
  who: text("who").notNull().default("me"),
  text: text("text").notNull(),
  offerCents: integer("offer_cents"),
  offerKind: text("offer_kind"),
  reactionsJson: text("reactions_json").notNull().default("[]"),
  createdAt: createdAt(),
});

// Seller platform (mirrors the Muse schema): one listing per thing
// being sold, one channel row per marketplace it is offered on.
// Channel stats are entered/imported by the user until real
// marketplace APIs are connected — never fabricated.
export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  ownedItemId: integer("owned_item_id"),
  title: text("title").notNull(),
  askingPriceCents: integer("asking_price_cents").notNull(),
  status: text("status").notNull().default("draft"),
  soldPriceCents: integer("sold_price_cents"),
  soldPlatform: text("sold_platform"),
  description: text("description"),
  condition: text("condition"),
  shipping: text("shipping"),
  photoBlobKey: text("photo_blob_key"),
  createdAt: createdAt(),
});

export const listingChannels = pgTable("listing_channels", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  listingId: integer("listing_id").notNull(),
  platform: text("platform").notNull(),
  url: text("url"),
  status: text("status").notNull().default("not_listed"),
  views: integer("views").notNull().default(0),
  watchers: integer("watchers").notNull().default(0),
  inquiries: integer("inquiries").notNull().default(0),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Web Push subscriptions (migration 0013): one row per browser/device
// that opted in; endpoint unique, payloads encrypted to p256dh/auth.
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Password reset tokens: SHA-256 hash only, single use, short expiry.
// expires_at/used_at hold epoch milliseconds (bigint, mode number).
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  usedAt: bigint("used_at", { mode: "number" }),
  createdAt: createdAt(),
});
