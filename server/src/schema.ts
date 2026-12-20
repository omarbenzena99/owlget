// Owlget schema — all money stored as integer cents (EUR).
// Dates that belong to the user's world (purchase date, warranty end,
// renewal, reminder due) are stored as YYYY-MM-DD text and rendered as
// calendar dates; created_at is a real timestamp.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const dealRequests = sqliteTable("deal_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  // The exact offer URL the user approved (buyDealForMe /
  // prepareAgentCheckout). confirmDealBought files THIS offer, so a
  // different offerUrl at confirm time can never swap the purchase.
  approvedOfferUrl: text("approved_offer_url"),
  preparedCheckoutKey: text("prepared_checkout_key"),
  preparedCheckoutState: text("prepared_checkout_state"),
  preparedCheckoutJson: text("prepared_checkout_json"),
  preparedCheckoutAt: text("prepared_checkout_at"),
  // Durable repeat-search cache: same exact ask checked <10min ago
  // returns this saved report instead of re-running the pipeline.
  // last_checked_at is an ISO instant (text), set on every fresh run.
  searchCacheKey: text("search_cache_key"),
  lastCheckedAt: text("last_checked_at"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const wishlistItems = sqliteTable("wishlist_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  category: text("category").notNull().default("Other"),
  productUrl: text("product_url"),
  retailer: text("retailer"),
  targetPriceCents: integer("target_price_cents"),
  currentPriceCents: integer("current_price_cents"),
  lastCheckedAt: integer("last_checked_at", { mode: "timestamp_ms" }),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const ownedItems = sqliteTable("owned_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  // Car passport (category "Motors"): the fields a car owner tracks —
  // VIN, plate, mileage, fuel/gearbox, first registration and the
  // three dates that matter (TÜV/inspection, insurance renewal, next
  // service), all YYYY-MM-DD calendar dates like the other passport
  // dates. documents_json is a JSON array of document keys the owner
  // has stored (registration, service book, TÜV report, insurance
  // policy, purchase contract, spare key) — a checklist, not files.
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
  // Negotiation that filed this purchase (acceptNegotiation) — the
  // idempotency key that lets a retry return this same passport.
  negotiationId: integer("negotiation_id"),
  // Price protection: watching / drop_found / claimed / refund_received
  // / expired / none. Window end is a YYYY-MM-DD calendar date.
  protectionStatus: text("protection_status").notNull().default("none"),
  protectionUntil: text("protection_until"),
  protectionBestCents: integer("protection_best_cents"),
  protectionRetailer: text("protection_retailer"),
  protectionUrl: text("protection_url"),
  protectionCheckedAt: integer("protection_checked_at", { mode: "timestamp_ms" }),
  protectionRefundCents: integer("protection_refund_cents"),
  // Resale: none / listed / sold / cancelled.
  resaleStatus: text("resale_status").notNull().default("none"),
  resalePriceCents: integer("resale_price_cents"),
  // Delivery & returns tracking: the order's journey from the
  // retailer's confirmation to the doorstep and back. Status is one
  // of ordered / shipped / out_for_delivery / delivered / returned;
  // deliveryEta and returnBy are YYYY-MM-DD calendar dates.
  orderStatus: text("order_status").notNull().default("ordered"),
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),
  deliveryEta: text("delivery_eta"),
  returnBy: text("return_by"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const negotiations = sqliteTable("negotiations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const groupBuys = sqliteTable("group_buys", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const groupBuyMembers = sqliteTable("group_buy_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  groupBuyId: integer("group_buy_id").notNull(),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const subscriptions = sqliteTable("subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  amountCents: integer("amount_cents").notNull(),
  cycle: text("cycle", { enum: ["weekly", "monthly", "yearly"] })
    .notNull()
    .default("monthly"),
  nextRenewalDate: text("next_renewal_date").notNull(),
  category: text("category").notNull().default("Other"),
  active: integer("active").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const expenses = sqliteTable("expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  category: text("category").notNull().default("Other"),
  date: text("date").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const sharedLists = sqliteTable("shared_lists", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  shareCode: text("share_code"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sharedListMembers = sqliteTable("shared_list_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  listId: integer("list_id").notNull(),
  name: text("name").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sharedListItems = sqliteTable("shared_list_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  listId: integer("list_id").notNull(),
  name: text("name").notNull(),
  quantity: text("quantity"),
  addedBy: text("added_by"),
  claimedBy: text("claimed_by"),
  bought: integer("bought").notNull().default(0),
  priceCents: integer("price_cents"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Accounts: email/password (PBKDF2 hash only, never the password) and
// social sign-in identities. Sessions store only a SHA-256 hash of the
// bearer token the client holds.
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  passwordHash: text("password_hash"),
  provider: text("provider").notNull().default("email"),
  providerSub: text("provider_sub"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Password reset: only a SHA-256 hash of the emailed token is stored,
// with a short expiry and a used-at stamp (single use).
export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: integer("expires_at").notNull(),
  usedAt: integer("used_at"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const authSessions = sqliteTable("auth_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const reminders = sqliteTable("reminders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  title: text("title").notNull(),
  dueDate: text("due_date").notNull(),
  note: text("note"),
  done: integer("done").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const loyaltyAccounts = sqliteTable("loyalty_accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  program: text("program").notNull(),
  kind: text("kind").notNull().default("airline"),
  memberNumber: text("member_number"),
  points: integer("points").notNull().default(0),
  valueCents: integer("value_cents"),
  expiryDate: text("expiry_date"),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const giftCards = sqliteTable("gift_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  store: text("store").notNull(),
  balanceCents: integer("balance_cents").notNull().default(0),
  codeHint: text("code_hint"),
  expiryDate: text("expiry_date"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const coupons = sqliteTable("coupons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  title: text("title").notNull(),
  store: text("store"),
  code: text("code"),
  discountText: text("discount_text"),
  expiryDate: text("expiry_date"),
  used: integer("used").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const priceHistory = sqliteTable("price_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  productKey: text("product_key").notNull(),
  productName: text("product_name").notNull(),
  retailer: text("retailer").notNull(),
  priceCents: integer("price_cents").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const installmentPlans = sqliteTable("installment_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  retailer: text("retailer"),
  monthlyCents: integer("monthly_cents").notNull(),
  termMonths: integer("term_months").notNull(),
  paidMonths: integer("paid_months").notNull().default(0),
  totalCents: integer("total_cents"),
  startDate: text("start_date").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const contracts = sqliteTable("contracts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("other"),
  provider: text("provider"),
  monthlyCents: integer("monthly_cents"),
  renewalDate: text("renewal_date"),
  cancelByDate: text("cancel_by_date"),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const savingsGoals = sqliteTable("savings_goals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  name: text("name").notNull(),
  targetCents: integer("target_cents").notNull(),
  savedCents: integer("saved_cents").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const giftPlans = sqliteTable("gift_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  person: text("person").notNull(),
  occasion: text("occasion").notNull(),
  date: text("date").notNull(),
  budgetCents: integer("budget_cents"),
  idea: text("idea"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const threads = sqliteTable("threads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  kind: text("kind").notNull().default("buyer"),
  title: text("title").notNull(),
  productName: text("product_name"),
  groupBuyId: integer("group_buy_id"),
  // Seller inbox threads (kind "seller") link to the listing they
  // belong to; buyer/group/household/community/dm threads leave it null.
  listingId: integer("listing_id"),
  unreadCount: integer("unread_count").notNull().default(0),
  blocked: integer("blocked").notNull().default(0),
  reported: integer("reported").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const threadMessages = sqliteTable("thread_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  threadId: integer("thread_id").notNull(),
  who: text("who").notNull().default("me"),
  text: text("text").notNull(),
  offerCents: integer("offer_cents"),
  offerKind: text("offer_kind"),
  // JSON array of { emoji, count, mine } — the user's own reactions.
  reactionsJson: text("reactions_json").notNull().default("[]"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Seller platform: one listing per thing being sold, one channel row
// per marketplace it is offered on. Platform APIs are NOT connected
// (no marketplace seller API is linked), so channel stats (views,
// watchers, inquiries) are entered/imported by the user manually and
// sales are recorded by hand — the UI says so plainly.
export const listings = sqliteTable("listings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  ownedItemId: integer("owned_item_id"),
  title: text("title").notNull(),
  askingPriceCents: integer("asking_price_cents").notNull(),
  status: text("status", { enum: ["draft", "live", "sold", "ended"] })
    .notNull()
    .default("draft"),
  soldPriceCents: integer("sold_price_cents"),
  soldPlatform: text("sold_platform"),
  description: text("description"),
  condition: text("condition"),
  shipping: text("shipping"),
  photoBlobKey: text("photo_blob_key"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Web Push subscriptions: one row per browser/device that opted in.
// endpoint is the push service URL the browser issued; p256dh/auth are
// the subscription's own encryption keys (RFC 8291) — payloads are
// encrypted to them, the push service only relays ciphertext. Rows
// are deleted when the user turns push off on that device or the
// push service reports the subscription gone (404/410).
export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const listingChannels = sqliteTable("listing_channels", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  listingId: integer("listing_id").notNull(),
  platform: text("platform").notNull(),
  url: text("url"),
  status: text("status", { enum: ["not_listed", "listed", "sold"] })
    .notNull()
    .default("not_listed"),
  views: integer("views").notNull().default(0),
  watchers: integer("watchers").notNull().default(0),
  inquiries: integer("inquiries").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
