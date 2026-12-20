// ─────────────────────────────────────────────────────────────────────────────
// Owlget actions — VERCEL PORT. This file is the Muse app's
// `server/src/actions.ts` carried over verbatim except for four import
// lines: `@hatch/space-sdk` → `./sdk.js`, `@space/privileged` →
// `./privileged.js`, `./schema` → `./schema.js` (the Postgres schema
// in this folder), and `./push` → `./push.js` (verbatim copy of
// `server/src/push.ts`, the free Web Push/VAPID module). The `.js` extensions are REQUIRED: the package is
// pure ESM ("type": "module") and Node's ESM loader — which runs the
// Vercel Function — rejects extensionless relative imports with
// ERR_MODULE_NOT_FOUND ("Cannot find module './_lib/actions'").
// All business logic — live deal search, chat, voice, receipt scanning,
// accounts with per-user isolation, price sanity, quotas — is the exact
// code the Muse app runs. Regenerate from the Muse source with:
//   sed -e 's|from "@hatch/space-sdk"|from "./sdk.js"|' \
//       -e 's|from "@space/privileged"|from "./privileged.js"|' \
//       -e 's|from "./schema"|from "./schema.js"|' \
//       -e 's|from "./push"|from "./push.js"|' \
// Owlget actions. Money crosses the wire in integer cents (EUR).
// The Deal Agent uses live web search for retailer prices and model
// inference only to extract offers that actually appear in the search
// text — a price is never invented.

import { defineAction, z, type ActionsModule, type Ctx } from "./sdk.js";
import { privileged } from "./privileged.js";
import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import * as schema from "./schema.js";
import {
  generateVapidKeyPair,
  isValidVapidPrivateKey,
  isValidVapidPublicKey,
  sendWebPush,
  type PushPayload,
  type VapidKeys,
} from "./push.js";


// ---- Real calendar dates + agent quantity ----
// Date request fields used to be shape-only regexes, so impossible
// dates (2026-02-30, 2026-13-01) were stored and later silently
// rolled over by Date arithmetic (wrong protection/payoff dates) or
// threw RangeError on toISOString(). isoDate rejects anything that
// is not a real calendar day; read paths guard legacy rows with
// isValidIsoDate instead of crashing or inventing a date.
export function isValidIsoDate(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return false;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]!;
  return d <= days;
}
const isoDate = z.string().refine(isValidIsoDate, "Enter a real calendar date (YYYY-MM-DD).");
// ISO date + N days, or null when the stored date is not a real day
// (legacy rows) — callers surface that honestly, never a rolled-over
// or invented date.
function addDaysIso(iso: string, days: number): string | null {
  if (!isValidIsoDate(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
// Deterministic quantity for the one-prompt agent when no AI brain
// parsed one: only explicit forms ("buy 3 …", "2x …", "quantity 4"),
// never a model/generation number ("AirPods Pro 2"). Capped at the
// same 10 the agent schema allows.
export function extractQuantity(prompt: string): number {
  const m =
    /\b(?:quantity|qty)\s*(?:of\s*)?(\d{1,2})\b/i.exec(prompt) ??
    /\b(?:buy|get|order|want|need)\s+(?:me\s+)?(\d{1,2})\b/i.exec(prompt) ??
    /\b(\d{1,2})\s*(?:x|×|pcs|pieces|units|items)\b/i.exec(prompt);
  const n = m ? Number(m[1]) : 1;
  return Number.isFinite(n) && n >= 1 ? Math.min(10, n) : 1;
}
// What quantity actually costs: unit price × quantity, delivery once.
export function quantityTotalCents(priceCents: number, deliveryCents: number | null, quantity: number): number {
  return priceCents * quantity + (deliveryCents ?? 0);
}

// ---- SSRF guard for user/store-supplied URLs ----
// Scanned links, search-evidence offer URLs, a store's UCP profile and
// its MCP endpoint are all attacker-influencable and were fetched
// server-side unchecked: https://169.254.169.254/… (cloud metadata),
// https://127.0.0.1:… or a public URL redirecting to either would be
// fetched by Owlget itself. Only public https URLs are fetched now,
// and redirects are followed manually so every hop is re-validated.
// Residual: a public hostname whose DNS resolves to a private address
// (rebinding) is not resolved here — no DNS API in the artifact runtime.
function isPrivateIpv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 88 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0)
  );
}
export function isPublicHttpsUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  const host = u.hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || /\.(local|internal|home\.arpa|lan|intranet|corp)$/.test(host)) return false;
  if (isPrivateIpv4(host)) return false;
  if (host.includes(":")) {
    // IPv6 literal (URL parser normalises forms, incl. ::ffff:7f00:1).
    if (host === "::" || host === "::1") return false;
    if (/^f[cd]/.test(host) || /^fe[89ab]/.test(host) || host.startsWith("ff")) return false;
    if (host.startsWith("2001:db8")) return false;
    const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(host);
    if (mapped) {
      const hi = parseInt(mapped[1]!, 16), lo = parseInt(mapped[2]!, 16);
      if (isPrivateIpv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`)) return false;
    }
    return true;
  }
  // Bare hostnames / intranet names are never a public retailer.
  return host.includes(".");
}
// fetch() that refuses non-public https URLs and re-validates every
// redirect hop (max 5). Throws on a blocked URL/hop; callers already
// treat fetch failure as "no evidence", never as a fake success.
async function safeFetch(rawUrl: string, init: RequestInit = {}): Promise<Response> {
  let url = rawUrl;
  for (let hop = 0; hop <= 5; hop++) {
    if (!isPublicHttpsUrl(url)) throw new Error("Blocked non-public URL");
    const res = await fetch(url, { ...init, redirect: "manual" });
    if (res.status < 300 || res.status >= 400) return res;
    const loc = res.headers.get("location");
    if (!loc) return res;
    try { await res.body?.cancel(); } catch { /* ignore */ }
    url = new URL(loc, url).toString();
  }
  throw new Error("Too many redirects");
}


const offerSchema = z.object({
  retailer: z.string(),
  priceCents: z.number().int(),
  url: z.string().nullable(),
  // "product" = verified product page; "search" = the retailer's own
  // search page for the exact product, used ONLY as a clearly labelled
  // fallback when the product URL itself could not be verified.
  // Defaults keep older saved reports parseable.
  urlKind: z.enum(["product", "search"]).default("product"),
  note: z.string(),
  // True-cost fields (computed deterministically from verified data:
  // parsed delivery, retailer type). Defaults keep older saved
  // reports parseable.
  totalCents: z.number().int().default(0),
  deliveryCents: z.number().int().nullable().default(null),
  score: z.number().int().default(0),
  sellerType: z.string().default("retailer"),
  // --- Source verification + payment + seller trust (A-to-Z upgrade) ---
  // All optional so reports saved before this upgrade still parse.
  verifiedFromSource: z.boolean().optional(),
  stock: z.string().optional(),
  condition: z.string().optional(),
  deliveryTime: z.string().nullable().optional(),
  paymentType: z.enum(["cash", "installment", "both"]).optional(),
  monthlyCents: z.number().int().nullable().optional(),
  termMonths: z.number().int().nullable().optional(),
  totalPayableCents: z.number().int().nullable().optional(),
  depositCents: z.number().int().nullable().optional(),
  aprPercent: z.number().nullable().optional(),
  financeProvider: z.string().nullable().optional(),
  sellerName: z.string().nullable().optional(),
  sellerRatingPct: z.number().nullable().optional(),
  sellerReviews: z.number().int().nullable().optional(),
  sellerVerified: z.boolean().optional(),
  sellerTopRated: z.boolean().optional(),
  sellerLocation: z.string().nullable().optional(),
  returnsPolicy: z.string().nullable().optional(),
  reviewRating: z.number().nullable().optional(),
  reviewCount: z.number().int().nullable().optional(),
  trustScore: z.number().int().optional(),
  trustLabel: z.string().optional(),
  trustReasons: z.array(z.string()).optional(),
  isRisky: z.boolean().optional(),
  // Set when the price came from the retailer's own official API
  // (eBay Browse / Amazon Product Advertising) instead of web search:
  // the display name of that API, e.g. "eBay API". Null otherwise.
  apiSource: z.string().nullable().optional(),
  // --- Free agent checkout rails (Shop MCP / UCP) ---
  // Set only for offers that came from Shopify's free Shop catalog
  // (mcp.shop.com) or were resolved to a catalog variant through it:
  // the Shopify variant id + the store domain are what the agent
  // checkout (prepareAgentCheckout) needs to open a real checkout
  // at that store, and shopCheckoutUrl is the variant's own buy-now
  // link from the catalog. Null for every web-search offer.
  shopVariantId: z.string().nullable().optional(),
  shopDomain: z.string().nullable().optional(),
  shopCheckoutUrl: z.string().nullable().optional(),
  // The exact product title as the source page / retailer API named
  // it (model name included) — the buy flow shows and files THIS,
  // never the bare search query. Optional: older reports parse.
  title: z.string().nullable().optional(),
  // Product identifiers parsed from the source page's own structured
  // data (JSON-LD model/mpn/gtin) — filed onto the passport at buy
  // time. Optional: older reports parse, pages without them stay null.
  modelNumber: z.string().nullable().optional(),
  ean: z.string().nullable().optional(),
  mpn: z.string().nullable().optional(),
  // Exact product image from the source page/API (og:image, JSON-LD
  // image, retailer API image). An offer without one is not a verified
  // exact-product offer and is rejected by the search/read gates.
  imageUrl: z.string().nullable().optional(),
  // THE one "cheapest / best price" flag: set server-side by
  // markBestOffer (single source of truth) on exactly one offer per
  // report — the cheapest headline-eligible offer. Every surface
  // (Find deals card, chat rows, live orb, swipe deck) renders the
  // badge from THIS flag and never recomputes its own cheapest, so
  // the badge, the "Best price" header and the verdict can never
  // contradict each other again.
  isBestPrice: z.boolean().optional(),
  // --- Car listings (Motors) ---
  // Set only by runCarSearch, only with values the listing's own page
  // stated (validated against the page text server-side); anything
  // the page did not state stays null and renders as "not stated" —
  // never estimated into the listing itself. priceCents is always
  // EUR; a listing priced in another currency keeps its original
  // price text + the conversion rate used in carPriceNote.
  carKm: z.number().int().nullable().optional(),
  carYear: z.number().int().nullable().optional(),
  carFuel: z.string().nullable().optional(),
  carGearbox: z.string().nullable().optional(),
  carSellerKind: z.enum(["dealer", "private", "auction"]).nullable().optional(),
  carTitleStatus: z.enum(["clean", "salvage", "unknown"]).nullable().optional(),
  carAuction: z.boolean().optional(),
  carPriceNote: z.string().nullable().optional(),
});
type Offer = z.infer<typeof offerSchema>;

const dealRow = z.object({
  id: z.number(),
  query: z.string(),
  inputUrl: z.string().nullable(),
  budgetCents: z.number().nullable(),
  status: z.string(),
  offers: z.array(offerSchema),
  verdict: z.string(),
  negotiationDraft: z.string().nullable(),
  bestPriceCents: z.number().nullable(),
  createdAt: z.string(),
  lastCheckedAt: z.string().nullable(),
});

// Display title for a stored deal query / negotiation product name.
// The stored text is the customer's raw words, which can be a whole
// chat sentence ("ok i see me the cheapest playstation and buy it for
// me"); feed lines and other customer-facing titles show a cleaned
// product title instead. Display-only — stored rows are never
// rewritten. Mirrors dealTitle() in the client.
const DEAL_TITLE_LEAD =
  /^(ok(ay)?|hi|hey|hello|please|pls|so|well|um|i see|i want|i need|i would like|i'?m looking for|looking for|find me|find|get me|buy me|show me|search for|can you|could you|help me|help|the cheapest|cheapest|best price for|a cheap|an cheap|cheap|a|an|the|me|ich suche|ich möchte|ich will|such mir|finde mir|die günstigsten?|günstigsten?|günstige[nrsm]?|billige[nrsm]?)[\s,:\-]+/i;
const DEAL_TITLE_TRAIL =
  /[\s,]+(and\s+)?(buy|get|order|purchase)(\s+(it|this|that|one))?(\s+for\s+me)?[.!?]*$|\s+(for me|please|thanks|thank you)[.!?]*$|[.!?]+$/i;
function cleanDealTitle(raw: string): string {
  const original = raw.trim().replace(/\s+/g, " ");
  let s = original.replace(/https?:\/\/\S+/gi, " ").replace(/\s+/g, " ").trim();
  for (let i = 0; i < 6; i++) {
    const next = s.replace(DEAL_TITLE_LEAD, "").trim();
    if (next === s) break;
    s = next;
  }
  for (let i = 0; i < 4; i++) {
    const next = s.replace(DEAL_TITLE_TRAIL, "").trim();
    if (next === s) break;
    s = next;
  }
  if (s.length < 2) s = original;
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (s.length > 64) {
    const cut = s.slice(0, 64);
    const at = cut.lastIndexOf(" ");
    s = `${(at > 24 ? cut.slice(0, at) : cut).trim()}…`;
  }
  return s;
}

// The EXACT product name for My products: the brand's own name for
// the product, never the customer's raw chat sentence. Sentence
// fragments are stripped by cleanDealTitle; the brand casing map then
// restores the manufacturer's own spelling (PlayStation, iPhone,
// AirPods …) and the PS5/PS4 shorthands expand to the full product
// name. Casing/expansion only — no model or generation is ever
// invented beyond what the words themselves say.
const BRAND_CASING: [RegExp, string][] = [
  [/\bplaystation\b/gi, "PlayStation"],
  [/\biphone\b/gi, "iPhone"],
  [/\bipad\b/gi, "iPad"],
  [/\bmacbook\b/gi, "MacBook"],
  [/\bairpods\b/gi, "AirPods"],
  [/\bhomepod\b/gi, "HomePod"],
  [/\bdelonghi\b/gi, "DeLonghi"],
  [/\bde'longhi\b/gi, "DeLonghi"],
  [/\bmiele\b/gi, "Miele"],
  [/\bdyson\b/gi, "Dyson"],
  [/\bnespresso\b/gi, "Nespresso"],
  [/\bjbl\b/gi, "JBL"],
  [/\bbose\b/gi, "Bose"],
  [/\bsony\b/gi, "Sony"],
  [/\bsamsung\b/gi, "Samsung"],
  [/\bnintendo\b/gi, "Nintendo"],
  [/\bxbox\b/gi, "Xbox"],
  [/\blego\b/gi, "LEGO"],
  [/\bikea\b/gi, "IKEA"],
];
function exactProductName(raw: string): string {
  let s = cleanDealTitle(raw);
  // Chat filler that survives the lead strip ("a cheap …" after
  // "I want", "help me a cheap …") is never part of a product name.
  s = s.replace(/^(a|an|the)\s+(cheap|cheapest|best)\s+/i, "").replace(/^(cheap|cheapest)\s+/i, "");
  // Spelled-out console generations ("PlayStation five").
  s = s.replace(/\bplaystation\s+five\b/gi, "PlayStation 5").replace(/\bplaystation\s+four\b/gi, "PlayStation 4");
  if (!/playstation/i.test(s)) {
    s = s.replace(/\bps5\b/gi, "PlayStation 5").replace(/\bps4\b/gi, "PlayStation 4");
  } else {
    s = s.replace(/playstation\s+ps5\b/gi, "PlayStation 5").replace(/playstation\s+ps4\b/gi, "PlayStation 4");
  }
  for (const [re, rep] of BRAND_CASING) s = s.replace(re, rep);
  // Manufacturer prefix + model casing for the unambiguous families:
  // PlayStation is Sony's, iPhone/AirPods are Apple's. Only added
  // when the product itself is named — a generic category
  // ("Wireless headphones") stays a category, no brand invented.
  if (/^PlayStation\b/.test(s)) s = `Sony ${s}`;
  if (/^iPhone\b/.test(s)) {
    s = s.replace(/\bpro\s+max\b/gi, "Pro Max").replace(/\bpro\b/gi, "Pro").replace(/\bmax\b/gi, "Max").replace(/\bplus\b/gi, "Plus").replace(/\bmini\b/gi, "mini");
    s = `Apple ${s}`;
  }
  if (/^AirPods\b/.test(s)) {
    s = s.replace(/\bpro\b/gi, "Pro").replace(/\bmax\b/gi, "Max");
    s = `Apple ${s}`;
  }
  if (/^wireless headphones$/i.test(s)) s = "Wireless headphones";
  return s;
}
// A future/unreleased model named in chat (iPhone 18 in Dec 2026)
// must not be filed as if it were a bought, released product.
function unreleasedModelNote(name: string): string | null {
  const ip = /iPhone\s+(\d{1,2})\b/i.exec(name);
  if (ip && Number(ip[1]) >= 18) return "Unreleased model — verify before buying";
  return null;
}

// Exact product name recovered from the retailer's own offer URL
// when the offer carries no title (older reports): the model is
// read out of the URL slug itself — "…/Sony-PlayStation-5-Blu-Ray-
// Edition-…" IS the retailer's naming of the product — never
// guessed from the chat text. Only well-known model patterns are
// extracted; anything else returns null and the caller falls back
// to the cleaned name.
function nameFromOfferUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  let slug = "";
  try {
    slug = decodeURIComponent(new URL(rawUrl).pathname).replace(/[-_/]+/g, " ").toLowerCase();
  } catch {
    return null;
  }
  const ps = /playstation\s*([45])\b/.exec(slug) ?? /\bps([45])\b/.exec(slug);
  if (ps) return `PlayStation ${ps[1]}`;
  const ip = /iphone\s*(\d{1,2})(?:\s*(pro|max|plus|mini))?/.exec(slug);
  if (ip) return `iPhone ${ip[1]}${ip[2] ? ` ${ip[2] === "pro" ? "Pro" : ip[2] === "max" ? "Max" : ip[2] === "plus" ? "Plus" : "mini"}` : ""}`;
  const xm = /wh\s*1000xm(\d)/.exec(slug);
  if (xm) return `Sony WH-1000XM${xm[1]}`;
  const gal = /galaxy\s*s(\d{2})(?:\s*(ultra|plus))?/.exec(slug);
  if (gal) return `Samsung Galaxy S${gal[1]}${gal[2] ? (gal[2] === "ultra" ? " Ultra" : "+") : ""}`;
  const ap = /airpods\s*(pro)?\s*(\d)?/.exec(slug);
  if (ap) return `AirPods${ap[1] ? " Pro" : ""}${ap[2] ? ` ${ap[2]}` : ""}`;
  return null;
}

// Category for a filed product, inferred from the product's own name
// — the same category set the UI offers (client CATEGORIES). Used
// when a buy is filed automatically (chat Buy, negotiation accept),
// where the old code filed everything as "Other". Conservative
// keyword rules, first match wins; anything unrecognised stays
// "Other" rather than guessing.
const CATEGORY_RULES: [RegExp, string][] = [
  [/playstation|xbox|nintendo|\bswitch\b|\bps[45]\b|console|spielkonsole|gaming/i, "Gaming"],
  [/washing machine|waschmaschine|tumble dryer|wäschetrockner|vacuum|staubsauger|espresso|coffee machine|kaffeemaschine|fridge|kühlschrank|dishwasher|spülmaschine|air fryer|heißluftfritteuse|oven|backofen|microwave|mikrowelle/i, "Home"],
  [/hair dryer|haartrockner|perfume|parfüm|skincare|hautpflege|lipstick|lippenstift|make-?up|shampoo|hair straightener|glätteisen/i, "Beauty"],
  [/sneaker|trainer|shoe|schuh|jacket|jacke|dress|kleid|handbag|handtasche|\bwatch\b(?!\s*pro)|armbanduhr/i, "Fashion"],
  [/bicycle|fahrrad|e-?bike|dumbbell|hantel|treadmill|laufband|yoga|tent|zelt|\bski\b|football|fußball|basketball/i, "Sports"],
  [/lego|spielzeug|\btoy\b|stroller|kinderwagen|baby/i, "Kids"],
  [/iphone|ipad|smartphone|galaxy|pixel|handy|macbook|laptop|notebook|tablet|headphone|kopfhörer|earbud|airpod|in-?ear|over-?ear|smartwatch|apple watch|monitor|\btv\b|fernseher|camera|kamera|drone|drohne|speaker|lautsprecher|keyboard|tastatur|computer mouse|router|\bssd\b|printer|drucker/i, "Tech"],
];
function inferCategory(name: string): string {
  for (const [re, cat] of CATEGORY_RULES) if (re.test(name)) return cat;
  return "Other";
}

// Negotiation landing zone — ONE rule for every pack (manual and
// autopilot): the zone sits INSIDE opening…walkaway, its low end a
// touch above the opening offer, its high end the walkaway. The old
// formula (low = opening × 1.03, high = walkaway) produced an
// INVERTED zone whenever the walkaway had been clamped down to the
// opening (low > high, e.g. "€184.00 – €179.00"); clamping the low
// end into [opening, walkaway] makes an inverted zone impossible.
function landingZone(opening: number, walkaway: number): { low: number; high: number } {
  const high = Math.max(opening, walkaway);
  const low = Math.min(Math.max(opening, Math.round(opening * 1.03)), high);
  return { low, high };
}

// =====================================================================
// ONE headline rule — the single source of truth for what "best
// price" / "cheapest" may mean on EVERY surface (report header,
// cheapest badge, verdict sentence, Buy pick, dashboard total).
// An offer may headline only when a buyer could actually act on it:
//   • NOT out of stock (an unpayable price is not a best price — the
//     live AirPods failure headlined an out-of-stock offer cheapest);
//   • NOT refurbished / used / B-Ware, UNLESS the user's own words
//     asked for refurbished stock (a refurb marketplace — Back
//     Market, refurbed — is refurb by definition, whatever its page
//     calls the item).
// Stock "unknown" stays eligible: the source simply didn't state
// stock, and the UI labels it exactly that ("Stock not confirmed").
// =====================================================================
const REFURB_QUERY_RE = /\b(refurbished|refurb|renewed|gebraucht|generalüberholt|second[-\s]?hand|pre[-\s]?owned|b[-\s]?ware|used)\b/i;
function wantsRefurbished(text: string | null | undefined): boolean {
  return REFURB_QUERY_RE.test(text ?? "");
}
const REFURB_RETAILER_RE = /back\s?market|refurbed/i;
const REFURB_TEXT_RE = /\b(refurbished|renewed|pre[-\s]?owned|second[-\s]?hand|b[-\s]?ware|gebraucht|generalüberholt|open[-\s]?box|like[-\s]?new|neuwertig)\b/i;
// Condition vocabulary from catalogs/pages is messy ("Used", "Exzellent",
// "Zustand: Gut", "open-box", "like new") — every used-family value is
// refurbished, never "new". A bare grade only counts with condition
// context, so a new product praised as "excellent" stays new.
function isRefurbConditionText(text: string | null | undefined): boolean {
  const t = (text ?? "").trim().toLowerCase();
  if (!t) return false;
  if (/^(new|neu|brand[-\s]?new|newware|neuware)$/.test(t)) return false;
  if (/refurb|renewed|used|second|pre[-\s]?owned|open[-\s]?box|like[-\s]?new|gebraucht|generalüberholt|b[-\s]?ware|neuwertig|damaged|for[_\s-]?parts|ex[_\s-]?display|customer[_\s-]?return|b[_\s-]?stock|reacondicionado|reconditionné|ricondizionato|gebruikt|używany|yenilenmiş/.test(t)) return true;
  if (/^(exzellent|excellent|sehr gut|very good|gut|good|akzeptabel|acceptable|fair|wie neu)$/.test(t)) return true;
  if (/(zustand|condition|grade|état|estado|condizione|stan)\s*[:\-]?\s*(exzellent|excellent|sehr gut|very good|gut|good|akzeptabel|acceptable|fair|wie neu)/.test(t)) return true;
  return false;
}
function isRefurbOffer(o: Offer): boolean {
  if (isRefurbConditionText(o.condition)) return true;
  if (REFURB_RETAILER_RE.test(o.retailer)) return true;
  return REFURB_TEXT_RE.test(`${o.title ?? ""} ${o.url ?? ""} ${o.note ?? ""}`) || isRefurbConditionText(o.title) || isRefurbConditionText(o.note);
}
function headlineEligible(o: Offer, allowRefurb: boolean): boolean {
  if (o.stock === "out") return false;
  // Used cars are the normal market, not refurbished electronics:
  // a "Gebrauchtwagen" title must not strip the cheapest car of its
  // best-price headline (summary/card mismatch).
  const isCar = o.carYear != null || o.carKm != null || o.carFuel != null || o.carSellerKind != null || o.carAuction;
  if (!allowRefurb && !isCar && isRefurbOffer(o)) return false;
  return true;
}
// The ONE best offer of a report: the cheapest headline-eligible
// offer by true total (price + known delivery), ties broken by the
// lower item price. Returns -1 when nothing shown is eligible (all
// out of stock / all unasked refurbished) — then the report honestly
// has NO best price and NO cheapest badge anywhere.
function bestOfferIndex(offers: Offer[], query: string): number {
  const allowRefurb = wantsRefurbished(query);
  let best = -1;
  for (let i = 0; i < offers.length; i++) {
    const o = offers[i]!;
    if (!headlineEligible(o, allowRefurb)) continue;
    if (best < 0) { best = i; continue; }
    const b = offers[best]!;
    const ot = o.totalCents || o.priceCents;
    const bt = b.totalCents || b.priceCents;
    if (ot < bt || (ot === bt && o.priceCents < b.priceCents)) best = i;
  }
  return best;
}
// Stamp the flag on exactly the best offer (clearing it everywhere
// else) so clients render the badge from this one decision.
function markBestOffer(offers: Offer[], query: string): Offer[] {
  const idx = bestOfferIndex(offers, query);
  return offers.map((o, i) => (i === idx ? { ...o, isBestPrice: true } : { ...o, isBestPrice: false }));
}
// The best price OF a bare offer list (the flagged offer's item
// price, or null when nothing is headline-eligible) — every place
// that persists or reports a best price goes through this.
function bestPriceOfOffers(offers: Offer[], query: string): number | null {
  const idx = bestOfferIndex(offers, query);
  // TOTAL (price + known delivery): ranking, budget maths, Buy and
  // protection all use total — the headline figure must agree.
  return idx >= 0 ? (offers[idx]!.totalCents || offers[idx]!.priceCents) : null;
}

// The ONE derivation of a deal report's best price: parse the stored
// offers, apply the same link/title hygiene and price sanity as the
// report read path, and take the price of the ONE best offer (see
// bestOfferIndex — out-of-stock and unasked-refurbished offers never
// set the figure). getDashboard's saved total uses this too — the
// stored bestPriceCents column is a cache written at search time and
// could disagree with the offers the report actually shows (the
// "saved figure keeps changing" complaint); deriving from the offers
// everywhere makes every surface quote the same figure.
function derivedBestPriceCents(row: typeof schema.dealRequests.$inferSelect): number | null {
  let offers: Offer[] = [];
  try {
    const parsed = JSON.parse(row.offersJson) as unknown;
    const checked = z.array(offerSchema).safeParse(parsed);
    if (checked.success) offers = checked.data;
  } catch {
    offers = [];
  }
  if (offers.length === 0) return row.bestPriceCents;
  offers = offers.map((o) => sanitizeOfferLink(o, row.query));
  offers = offers.map((o) => (o.title ? { ...o, title: cleanOfferTitle(o.title, o.url) } : o));
  // Stored category/search/filter shells + junk scrape titles are
  // dropped on read, never re-shown as offers (live AirPods failure).
  offers = offers.filter((o) => o.urlKind === "product" && o.url && isStructurallyValidOfferUrl(o.url) && !isJunkScrapeTitle(o.title));
  // Wrong sibling model saved before the filter existed (XM4 inside
  // an XM5 report) is dropped on read — explicit sibling only, a
  // title silent on the model is not punished here.
  offers = offers.filter((o) => !hasWrongSiblingModel(o.title ?? "", o.url, row.query));
  offers = sanitizePriceOffers(row.query, offers).offers;
  // The headline figure is the flagged best offer's item price — the
  // same offer that wears the cheapest badge. Offers exist but none
  // is eligible (all out of stock / unasked refurbished) → no best
  // price at all, never the cheapest unpayable number.
  return bestPriceOfOffers(offers, row.query);
}

function rebuildVerdict(row: typeof schema.dealRequests.$inferSelect, offers: Offer[]): string {
  // Found N must equal cards shown and cheapest must be the true
  // total: the stored verdict was written before read-path hygiene
  // dropped offers, so rebuild it from the shown offers every read.
  if (offers.length === 0) return row.verdict;
  const lang: UiLang = /gefunden|günstigste|Angebote/i.test(row.verdict) ? "de" : /ofertas|más barata/i.test(row.verdict) ? "es" : /offres|moins chère/i.test(row.verdict) ? "fr" : /offerte|economica/i.test(row.verdict) ? "it" : /aanbiedingen|goedkoopste/i.test(row.verdict) ? "nl" : /ofert|najtańsza/i.test(row.verdict) ? "pl" : /teklif|ucuzu/i.test(row.verdict) ? "tr" : "en";
  const T = VERDICT_T[lang];
  const best = offers[bestOfferIndex(offers, row.query)] ?? offers[0]!;
  const bestTotal = best.totalCents || best.priceCents;
  const parts = [T.found(row.query, offers.length, fmtEur(bestTotal, lang), best.retailer)];
  if (row.budgetCents != null) {
    if (bestTotal <= row.budgetCents) parts.push(T.under(fmtEur(row.budgetCents - bestTotal, lang), fmtEur(row.budgetCents, lang)));
    else parts.push(T.over(fmtEur(bestTotal - row.budgetCents, lang), fmtEur(row.budgetCents, lang)));
  } else parts.push(T.noBudget);
  const xn = excludedCheaperNote(offers, row.query, lang);
  if (xn) parts.push(xn);
  parts.push(T.checkedAt(fmtTime(row.createdAt, lang)));
  return parts.join(" ");
}
function toDeal(row: typeof schema.dealRequests.$inferSelect) {
  let offers: Offer[] = [];
  try {
    const parsed = JSON.parse(row.offersJson) as unknown;
    const checked = z.array(offerSchema).safeParse(parsed);
    if (checked.success) offers = checked.data;
  } catch {
    offers = [];
  }
  // Link hygiene on read: reports saved before URL validation existed
  // can carry category/search/home pages as "product" links (the links
  // Omar reported as not working). Downgrade those to the retailer's
  // labelled search page for the exact product, or drop the link —
  // never show a dead or wrong-page link as a product link.
  offers = offers.map((o) => sanitizeOfferLink(o, row.query));
  // Title hygiene on read: comparison-site SEO titles saved before
  // the cleanup existed are cut back to the product name here too
  // (display-level only — stored rows are not rewritten).
  offers = offers.map((o) => (o.title ? { ...o, title: cleanOfferTitle(o.title, o.url) } : o));
  // Image hygiene on read: a retailer-logo / og-default / placeholder
  // image saved before the junk-image gate existed is not a product
  // photo — drop it so the row renders its honest imageless state
  // instead of the shop's logo dressed up as the product.
  offers = offers.map((o) => (o.imageUrl ? { ...o, imageUrl: isJunkProductImage(o.imageUrl) ? null : decodeHtmlEntities(o.imageUrl) } : o));
  offers = offers.filter((o) => o.urlKind === "product" && o.url && isStructurallyValidOfferUrl(o.url) && !isJunkScrapeTitle(o.title));
  // Wrong sibling model saved before the filter existed (XM4 inside
  // an XM5 report) is dropped on read — explicit sibling only, a
  // title silent on the model is not punished here.
  offers = offers.filter((o) => !hasWrongSiblingModel(o.title ?? "", o.url, row.query));
  // Price sanity on read: reports saved before the sanity gate existed
  // can carry misprices (XM5 at €18, PS5 at €35, an espresso machine
  // at €2,808). Those offers are purged here so they never render —
  // including in the swipe deck, which reads deal reports through
  // this function. purgeImplausiblePrices rewrites the stored rows.
  const sanity = sanitizePriceOffers(row.query, offers);
  offers = sanity.offers;
  // A scanned/pasted link leads its report on every read too (the
  // price sort above would otherwise bury the exact page the user
  // pointed at under a cheaper comparison offer).
  if (row.inputUrl) {
    const idx = offers.findIndex((o) => o.url === row.inputUrl);
    if (idx > 0) {
      const [lead] = offers.splice(idx, 1);
      if (lead) offers.unshift(lead);
    }
  }
  // ONE cheapest flag for every surface, stamped here on read (the
  // flag travels with its offer, so the scanned-link lead reorder
  // above cannot detach the badge from the best offer).
  offers = offers.map((o) => ({
    ...o,
    retailer: GENERIC_RETAILER_RE.test(o.retailer.trim()) ? retailerFromUrl(o.url) : o.retailer,
    condition: isRefurbOffer(o) ? "refurbished" : o.condition,
  }));
  offers = markBestOffer(offers, row.query);
  return {
    id: row.id,
    query: row.query,
    inputUrl: row.inputUrl,
    budgetCents: row.budgetCents,
    status: row.status,
    offers,
    verdict: rebuildVerdict(row, offers),
    negotiationDraft: row.negotiationDraft,
    // "Best price" is ALWAYS the cheapest price among the offers the
    // report actually shows — never the first offer's price (a
    // scanned link leads its report, so offers[0] can be the €242.86
    // page the user scanned while a €159.99 offer sits below it) and
    // never a price written later by a buy action (the selected
    // offer's total used to overwrite this field, so the header
    // "Best price" changed into whatever the user picked). Derived
    // here, on read, from the shown offers only — through the ONE
    // shared derivation (derivedBestPriceCents) the dashboard's
    // saved total also uses, so the figures can never disagree.
    bestPriceCents: derivedBestPriceCents(row),
    createdAt: row.createdAt.toISOString(),
    // Header date = last re-check: a repeat search updates the SAME
    // row, so createdAt goes stale while prices/verdict are fresh.
    lastCheckedAt: row.lastCheckedAt ?? null,
  };
}

const extractionSchema = z.object({
  offers: z.array(
    z.object({
      retailer: z.string(),
      priceEur: z.number(),
      url: z.string().nullable(),
      note: z.string(),
    }),
  ),
  verdict: z.string(),
});


// =====================================================================
// Localisation + deal-search engine helpers
// =====================================================================
type UiLang = "en" | "de" | "es" | "fr" | "it" | "nl" | "pl" | "tr";
function normLang(v?: string | null): UiLang {
  const x = (v ?? "").toLowerCase();
  if (x.startsWith("de")) return "de";
  if (x.startsWith("es")) return "es";
  if (x.startsWith("fr")) return "fr";
  if (x.startsWith("it")) return "it";
  if (x.startsWith("nl")) return "nl";
  if (x.startsWith("pl")) return "pl";
  if (x.startsWith("tr")) return "tr";
  return "en";
}
const LANG_LOCALE: Record<UiLang, string> = { en: "en-GB", de: "de-DE", es: "es-ES", fr: "fr-FR", it: "it-IT", nl: "nl-NL", pl: "pl-PL", tr: "tr-TR" };
const LANG_NAME: Record<UiLang, string> = { en: "English", de: "German (Deutsch)", es: "Spanish (Español)", fr: "French (Français)", it: "Italian (Italiano)", nl: "Dutch (Nederlands)", pl: "Polish (Polski)", tr: "Turkish (Türkçe)" };


async function profilePayMode(ctx: Ctx, profileKey: string | null = "profile_json"): Promise<{ mode: "cash" | "installments"; term: number | null }> {
  const raw = profileKey ? await getSettingValue(ctx, profileKey) : null;
  if (!raw) return { mode: "cash", term: null };
  try { const pr = JSON.parse(raw) as Record<string, unknown>; return { mode: pr.payMode === "installments" ? "installments" : "cash", term: typeof pr.payTermMonths === "number" ? pr.payTermMonths : null }; } catch { return { mode: "cash", term: null }; }
}
// profileKey MUST be the caller's scoped key (scope.profileKey):
// reading the unscoped "profile_json" here gave every signed-in
// non-owner the owner/guest language, country, currency and pay mode.
// null = no profile may be read (hard-auth anonymous) -> defaults.
async function profileLocale(ctx: Ctx, profileKey: string | null = "profile_json"): Promise<{ lang: UiLang; country: string; currency: string }> {
  const raw = profileKey ? await getSettingValue(ctx, profileKey) : null;
  let lang: UiLang = "en";
  let country = "Germany";
  let currency = "EUR";
  if (raw) {
    try {
      const pr = JSON.parse(raw) as Record<string, unknown>;
      if (typeof pr.language === "string" && pr.language) lang = normLang(pr.language);
      if (typeof pr.country === "string" && pr.country.trim()) country = pr.country.trim();
      if (typeof pr.currency === "string" && pr.currency.trim()) currency = pr.currency.trim().toUpperCase();
    } catch { /* keep defaults */ }
  }
  return { lang, country, currency };
}

// For actions that carry only a session token (no resolved scope):
// the caller's own profile key, or null under hard-auth anonymous so
// the owner profile is never read for a signed-out caller.
async function profileKeyForToken(ctx: Ctx, token?: string | null): Promise<string | null> {
  const scope = await resolveScope(ctx, token, { allowAnonymous: true });
  if (!scope.user) return null;
  return scope.profileKey;
}
function fmtEur(cents: number, lang: UiLang): string {
  try {
    return new Intl.NumberFormat(LANG_LOCALE[lang], { style: "currency", currency: "EUR" }).format(cents / 100);
  } catch {
    return `€${(cents / 100).toFixed(2)}`;
  }
}
function fmtTime(d: Date, lang: UiLang): string {
  try {
    return new Intl.DateTimeFormat(LANG_LOCALE[lang], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d);
  } catch {
    return d.toISOString();
  }
}

// ---- Server-generated user-facing strings, localised by profile ----
// Reminders, voice fallback notes, AI connection test results and
// receipt-scan messages are produced here, so they follow the same
// language the user picked in the UI. English is the fallback.
const SRV: Record<UiLang, Record<string, string>> = {
  en: {
    "rem.priceDrop": "Price drop on {name} — now {price} at {retailer}", "rem.refundBack": "You paid {paid} — potential refund {diff}", "rem.warrantyEnds": "Warranty ends: {name}", "rem.boughtFrom": "Bought from {retailer}", "rem.renews": "{name} renews", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "week", "cycle.monthly": "month", "cycle.yearly": "year", "rem.targetHit": "{name} hit your target price", "rem.nowAt": "Now {price} at {retailer}", "rem.aRetailer": "a retailer",
    "push.dropTitle": "Price drop — {name}", "push.dropBody": "Now {price} at {retailer}. Tap to open Owlget.", "push.protectTitle": "Refund chance — {name}", "push.protectBody": "Now {price} at {retailer} — you paid {paid}. Tap to claim the difference.", "push.testTitle": "Owlget push alerts work", "push.testBody": "This device will now get price-drop alerts from Owlget.",
    "tr.noKey": "No Groq key connected — using browser voice typing.", "tr.cap": "This month's voice-typing soft cap is reached — using browser voice typing.", "tr.fail": "Groq voice typing didn't work — using browser voice typing.",
    "neg.sendEbayManual": "Approved and logged. Your eBay account is connected, but eBay's public API doesn't let apps send buyer-to-seller order messages (that's partner-only) — so paste this message in eBay's own message box; Owlget tracks the reply here in Messages.",
    "neg.sendEbayConnect": "Approved and logged. Connect your eBay account in Sell → Connected accounts to keep everything in one place — for now, paste this message in eBay's own message box; Owlget tracks the reply here in Messages.",
    "neg.sendManual": "Approved and logged. This seller isn't reachable through a connected API, so paste the message in the seller's own chat — Owlget tracks the reply and counters here in Messages.",
    "receipt.notFound": "No product with a price could be found in that text — paste the full order confirmation or receipt and try again.",
    "receipt.filed": "Filed in your library with price protection on — the passport fills in as Owlget learns more.",
    "test.noKey": "No key saved yet — add your free key first, then test.", "test.geminiOk": "Connected — Gemini answered. Chat, scanning, summaries and Owlget's natural voice will use this one free key — no billing account needed.", "test.geminiBad": "Google rejected this key. Check you copied the whole key from Google AI Studio. No billing is needed for the Gemini free tier — skip any billing prompt.", "test.geminiErr": "Gemini didn't answer just now (error {status}). Your key is saved — try the test again in a minute.", "test.chirpOk": "Connected — this Google Cloud key works. Note: Chirp is NOT part of Owlget's voice — spoken replies use only the locked chain Cartesia → ElevenLabs → Gemini, so this key is never used for speech.", "test.chirpBad": "Google rejected this Chirp key. This upgrade needs billing enabled and the Cloud Text-to-Speech API enabled, with the key restricted to that API only. You can skip Chirp entirely — Owlget's voice already works free through Gemini.", "test.chirpErr": "Google Text-to-Speech didn't answer just now (error {status}). Your key is saved — try again in a minute, or just use the free Gemini voice.", "test.groqOk": "Connected — Groq answered. Voice typing will use Whisper, and Groq backs up the chat brain.", "test.groqBad": "Groq rejected this key. Check you copied the whole key from the Groq console (it starts with gsk_).", "test.groqErr": "Groq didn't answer just now (error {status}). Your key is saved — try again in a minute.", "test.tavilyOk": "Connected — Tavily answered. Deal searches and price checks will use live Tavily results.", "test.tavilyKeyless": "Good news: deal searches keep working in Tavily's keyless mode meanwhile — save a valid key for full results.", "test.tavilyBad": "Tavily rejected this key. Check you copied the whole key from your Tavily dashboard.", "test.tavilyErr": "Tavily didn't answer just now (error {status}). Your key is saved — try again in a minute.", "test.network": "Couldn't reach the provider at all — this looks like a network problem, not your key. Try again in a minute.",
    "scan.notPhoto": "That file isn't a photo Owlget can read — please use a JPG or PNG image.", "scan.noGemini": "Photo scanning needs the free Gemini connection. Add your free Gemini key in Profile → AI connections, then scan again — or just type the details in.", "scan.noGeminiNote": "Gemini is not connected yet.", "scan.unclear": "Gemini couldn't read that photo clearly. Try a closer, well-lit photo, or type the details in.", "scan.failed": "Gemini couldn't read that photo just now. Please try again in a moment, or type the details in.",
  },
  de: {
    "rem.priceDrop": "Preissenkung bei {name} — jetzt {price} bei {retailer}", "rem.refundBack": "Sie zahlten {paid} — mögliche Rückerstattung {diff}", "rem.warrantyEnds": "Garantie endet: {name}", "rem.boughtFrom": "Gekauft bei {retailer}", "rem.renews": "{name} verlängert sich", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "Woche", "cycle.monthly": "Monat", "cycle.yearly": "Jahr", "rem.targetHit": "{name} hat deinen Zielpreis erreicht", "rem.nowAt": "Jetzt {price} bei {retailer}", "rem.aRetailer": "einem Händler",
    "push.dropTitle": "Preissenkung — {name}", "push.dropBody": "Jetzt {price} bei {retailer}. Tippen, um Owlget zu öffnen.", "push.protectTitle": "Rückerstattungs-Chance — {name}", "push.protectBody": "Jetzt {price} bei {retailer} — Sie zahlten {paid}. Tippen, um die Differenz zu fordern.", "push.testTitle": "Owlget Push-Alarme funktionieren", "push.testBody": "Dieses Gerät erhält jetzt Preissenkungs-Alarme von Owlget.",
    "tr.noKey": "Kein Groq-Schlüssel verbunden — Spracheingabe des Browsers wird verwendet.", "tr.cap": "Das monatliche Sprach-Tipp-Limit ist erreicht — Spracheingabe des Browsers wird verwendet.", "tr.fail": "Die Groq-Spracheingabe hat nicht funktioniert — Spracheingabe des Browsers wird verwendet.",
    "neg.sendEbayManual": "Genehmigt und protokolliert. Ihr eBay-Konto ist verbunden, aber eBays öffentliche API erlaubt Apps keine Käufer-zu-Verkäufer-Nachrichten zu Bestellungen (nur für Partner) — fügen Sie diese Nachricht daher in eBays eigenem Nachrichtenfeld ein; Owlget verfolgt die Antwort hier in Nachrichten.",
    "neg.sendEbayConnect": "Genehmigt und protokolliert. Verbinden Sie Ihr eBay-Konto unter Verkaufen → Verbundene Konten, damit alles an einem Ort bleibt — fügen Sie diese Nachricht vorerst in eBays eigenem Nachrichtenfeld ein; Owlget verfolgt die Antwort hier in Nachrichten.",
    "neg.sendManual": "Genehmigt und protokolliert. Dieser Verkäufer ist über keine verbundene API erreichbar — fügen Sie die Nachricht daher in den eigenen Chat des Verkäufers ein; Owlget verfolgt Antwort und Gegenangebote hier in Nachrichten.",
    "receipt.notFound": "In diesem Text wurde kein Produkt mit Preis gefunden — fügen Sie die vollständige Bestellbestätigung oder den Beleg ein und versuchen Sie es erneut.",
    "receipt.filed": "In Ihrer Bibliothek abgelegt, Preisschutz ist an — der Pass füllt sich, sobald Owlget mehr erfährt.",
    "test.noKey": "Noch kein Schlüssel gespeichert — füge zuerst deinen kostenlosen Schlüssel hinzu und teste dann.", "test.geminiOk": "Verbunden — Gemini hat geantwortet. Chat, Scannen, Zusammenfassungen und Owlgets natürliche Stimme nutzen diesen einen kostenlosen Schlüssel — kein Abrechnungskonto nötig.", "test.geminiBad": "Google hat diesen Schlüssel abgelehnt. Prüfe, ob du den ganzen Schlüssel aus Google AI Studio kopiert hast. Für die kostenlose Gemini-Stufe ist keine Abrechnung nötig — überspringe jede Abrechnungsaufforderung.", "test.geminiErr": "Gemini hat gerade nicht geantwortet (Fehler {status}). Dein Schlüssel ist gespeichert — versuche den Test in einer Minute erneut.", "test.chirpOk": "Verbunden — dieser Google-Cloud-Schlüssel funktioniert. Hinweis: Chirp ist NICHT Teil von Owlgets Stimme — gesprochene Antworten nutzen nur die gesperrte Kette Cartesia → ElevenLabs → Gemini, dieser Schlüssel wird nie für Sprache verwendet.", "test.chirpBad": "Google hat diesen Chirp-Schlüssel abgelehnt. Dieses Upgrade braucht aktivierte Abrechnung und die aktivierte Cloud Text-to-Speech API, mit dem Schlüssel nur auf diese API beschränkt. Du kannst Chirp ganz überspringen — Owlgets Stimme funktioniert bereits kostenlos über Gemini.", "test.chirpErr": "Google Text-to-Speech hat gerade nicht geantwortet (Fehler {status}). Dein Schlüssel ist gespeichert — versuche es in einer Minute erneut oder nutze einfach die kostenlose Gemini-Stimme.", "test.groqOk": "Verbunden — Groq hat geantwortet. Die Spracheingabe nutzt Whisper, und Groq sichert das Chat-Gehirn ab.", "test.groqBad": "Groq hat diesen Schlüssel abgelehnt. Prüfe, ob du den ganzen Schlüssel aus der Groq-Konsole kopiert hast (er beginnt mit gsk_).", "test.groqErr": "Groq hat gerade nicht geantwortet (Fehler {status}). Dein Schlüssel ist gespeichert — versuche es in einer Minute erneut.", "test.tavilyOk": "Verbunden — Tavily hat geantwortet. Angebotssuchen und Preisprüfungen nutzen Live-Ergebnisse von Tavily.", "test.tavilyKeyless": "Gute Nachricht: Angebotssuchen laufen derweil in Tavilys Keyless-Modus weiter — speichern Sie einen gültigen Schlüssel für volle Ergebnisse.", "test.tavilyBad": "Tavily hat diesen Schlüssel abgelehnt. Prüfe, ob du den ganzen Schlüssel aus deinem Tavily-Dashboard kopiert hast.", "test.tavilyErr": "Tavily hat gerade nicht geantwortet (Fehler {status}). Dein Schlüssel ist gespeichert — versuche es in einer Minute erneut.", "test.network": "Der Anbieter war gar nicht erreichbar — das sieht nach einem Netzwerkproblem aus, nicht nach deinem Schlüssel. Versuche es in einer Minute erneut.",
    "scan.notPhoto": "Diese Datei ist kein Foto, das Owlget lesen kann — bitte verwende ein JPG- oder PNG-Bild.", "scan.noGemini": "Das Foto-Scannen braucht die kostenlose Gemini-Verbindung. Füge deinen kostenlosen Gemini-Schlüssel unter Profil → KI-Verbindungen hinzu und scanne erneut — oder tippe die Details einfach ein.", "scan.noGeminiNote": "Gemini ist noch nicht verbunden.", "scan.unclear": "Gemini konnte dieses Foto nicht klar lesen. Versuche ein näheres, gut beleuchtetes Foto oder tippe die Details ein.", "scan.failed": "Gemini konnte dieses Foto gerade nicht lesen. Bitte versuche es gleich erneut oder tippe die Details ein.",
  },
  es: {
    "rem.priceDrop": "Bajada de precio en {name}: ahora {price} en {retailer}", "rem.refundBack": "Pagaste {paid} — reembolso potencial {diff}", "rem.warrantyEnds": "La garantía termina: {name}", "rem.boughtFrom": "Comprado en {retailer}", "rem.renews": "{name} se renueva", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "semana", "cycle.monthly": "mes", "cycle.yearly": "año", "rem.targetHit": "{name} alcanzó tu precio objetivo", "rem.nowAt": "Ahora {price} en {retailer}", "rem.aRetailer": "una tienda",
    "tr.noKey": "No hay clave de Groq conectada — se usa la escritura por voz del navegador.", "tr.cap": "Se alcanzó el límite suave mensual de escritura por voz — se usa la escritura por voz del navegador.", "tr.fail": "La escritura por voz de Groq no funcionó — se usa la escritura por voz del navegador.",
    "test.noKey": "Aún no hay clave guardada — añade primero tu clave gratuita y luego prueba.", "test.geminiOk": "Conectado — Gemini respondió. El chat, el escaneo, los resúmenes y la voz natural de Owlget usarán esta única clave gratuita — no hace falta cuenta de facturación.", "test.geminiBad": "Google rechazó esta clave. Comprueba que copiaste la clave completa de Google AI Studio. No se necesita facturación para el nivel gratuito de Gemini — omite cualquier aviso de facturación.", "test.geminiErr": "Gemini no respondió ahora (error {status}). Tu clave está guardada — inténtalo de nuevo en un minuto.", "test.chirpOk": "Conectado — la mejora opcional de Chirp está activada. Las respuestas habladas preferirán Chirp 3 HD por su mayor cuota.", "test.chirpBad": "Google rechazó esta clave de Chirp. Esta mejora necesita facturación activada y la API Cloud Text-to-Speech activada, con la clave restringida solo a esa API. Puedes omitir Chirp por completo — la voz de Owlget ya funciona gratis a través de Gemini.", "test.chirpErr": "Google Text-to-Speech no respondió ahora (error {status}). Tu clave está guardada — inténtalo de nuevo en un minuto o usa la voz gratuita de Gemini.", "test.groqOk": "Conectado — Groq respondió. La escritura por voz usará Whisper y Groq respalda el cerebro del chat.", "test.groqBad": "Groq rechazó esta clave. Comprueba que copiaste la clave completa de la consola de Groq (empieza por gsk_).", "test.groqErr": "Groq no respondió ahora (error {status}). Tu clave está guardada — inténtalo de nuevo en un minuto.", "test.tavilyOk": "Conectado — Tavily respondió. Las búsquedas de ofertas y las comprobaciones de precios usarán resultados en vivo de Tavily.", "test.tavilyBad": "Tavily rechazó esta clave. Comprueba que copiaste la clave completa de tu panel de Tavily.", "test.tavilyErr": "Tavily no respondió ahora (error {status}). Tu clave está guardada — inténtalo de nuevo en un minuto.", "test.network": "No se pudo contactar con el proveedor en absoluto — parece un problema de red, no tu clave. Inténtalo de nuevo en un minuto.",
    "scan.notPhoto": "Ese archivo no es una foto que Owlget pueda leer — usa una imagen JPG o PNG.", "scan.noGemini": "El escaneo de fotos necesita la conexión gratuita de Gemini. Añade tu clave gratuita de Gemini en Perfil → Conexiones de IA y escanea de nuevo — o escribe los detalles.", "scan.noGeminiNote": "Gemini aún no está conectado.", "scan.unclear": "Gemini no pudo leer esa foto con claridad. Prueba una foto más cercana y bien iluminada, o escribe los detalles.", "scan.failed": "Gemini no pudo leer esa foto ahora. Inténtalo de nuevo en un momento o escribe los detalles.",
  },
  fr: {
    "rem.priceDrop": "Baisse de prix sur {name} — maintenant {price} chez {retailer}", "rem.refundBack": "Vous avez payé {paid} — remboursement potentiel {diff}", "rem.warrantyEnds": "Fin de garantie : {name}", "rem.boughtFrom": "Acheté chez {retailer}", "rem.renews": "{name} se renouvelle", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "semaine", "cycle.monthly": "mois", "cycle.yearly": "an", "rem.targetHit": "{name} a atteint votre prix cible", "rem.nowAt": "Maintenant {price} chez {retailer}", "rem.aRetailer": "une boutique",
    "tr.noKey": "Aucune clé Groq connectée — dictée vocale du navigateur utilisée.", "tr.cap": "Le plafond souple mensuel de dictée vocale est atteint — dictée vocale du navigateur utilisée.", "tr.fail": "La dictée vocale Groq n'a pas fonctionné — dictée vocale du navigateur utilisée.",
    "test.noKey": "Aucune clé enregistrée pour l'instant — ajoutez d'abord votre clé gratuite, puis testez.", "test.geminiOk": "Connecté — Gemini a répondu. Le chat, le scan, les résumés et la voix naturelle de Owlget utiliseront cette unique clé gratuite — aucun compte de facturation requis.", "test.geminiBad": "Google a rejeté cette clé. Vérifiez que vous avez copié la clé entière depuis Google AI Studio. Aucune facturation n'est requise pour le niveau gratuit de Gemini — ignorez toute invite de facturation.", "test.geminiErr": "Gemini n'a pas répondu à l'instant (erreur {status}). Votre clé est enregistrée — réessayez le test dans une minute.", "test.chirpOk": "Connecté — l'amélioration Chirp optionnelle est active. Les réponses parlées préféreront Chirp 3 HD pour son quota plus large.", "test.chirpBad": "Google a rejeté cette clé Chirp. Cette amélioration nécessite la facturation activée et l'API Cloud Text-to-Speech activée, avec la clé limitée à cette API uniquement. Vous pouvez ignorer Chirp entièrement — la voix de Owlget fonctionne déjà gratuitement via Gemini.", "test.chirpErr": "Google Text-to-Speech n'a pas répondu à l'instant (erreur {status}). Votre clé est enregistrée — réessayez dans une minute, ou utilisez simplement la voix Gemini gratuite.", "test.groqOk": "Connecté — Groq a répondu. La dictée vocale utilisera Whisper, et Groq soutient le cerveau du chat.", "test.groqBad": "Groq a rejeté cette clé. Vérifiez que vous avez copié la clé entière depuis la console Groq (elle commence par gsk_).", "test.groqErr": "Groq n'a pas répondu à l'instant (erreur {status}). Votre clé est enregistrée — réessayez dans une minute.", "test.tavilyOk": "Connecté — Tavily a répondu. Les recherches d'offres et les vérifications de prix utiliseront les résultats Tavily en direct.", "test.tavilyBad": "Tavily a rejeté cette clé. Vérifiez que vous avez copié la clé entière depuis votre tableau de bord Tavily.", "test.tavilyErr": "Tavily n'a pas répondu à l'instant (erreur {status}). Votre clé est enregistrée — réessayez dans une minute.", "test.network": "Impossible de joindre le fournisseur du tout — cela ressemble à un problème de réseau, pas à votre clé. Réessayez dans une minute.",
    "scan.notPhoto": "Ce fichier n'est pas une photo que Owlget peut lire — utilisez une image JPG ou PNG.", "scan.noGemini": "Le scan de photos a besoin de la connexion Gemini gratuite. Ajoutez votre clé Gemini gratuite dans Profil → Connexions IA, puis scannez à nouveau — ou saisissez les détails.", "scan.noGeminiNote": "Gemini n'est pas encore connecté.", "scan.unclear": "Gemini n'a pas pu lire cette photo clairement. Essayez une photo plus proche et bien éclairée, ou saisissez les détails.", "scan.failed": "Gemini n'a pas pu lire cette photo à l'instant. Réessayez dans un moment, ou saisissez les détails.",
  },
  it: {
    "rem.priceDrop": "Prezzo sceso per {name} — ora {price} da {retailer}", "rem.refundBack": "Hai pagato {paid} — rimborso potenziale {diff}", "rem.warrantyEnds": "La garanzia termina: {name}", "rem.boughtFrom": "Acquistato da {retailer}", "rem.renews": "{name} si rinnova", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "settimana", "cycle.monthly": "mese", "cycle.yearly": "anno", "rem.targetHit": "{name} ha raggiunto il tuo prezzo obiettivo", "rem.nowAt": "Ora {price} da {retailer}", "rem.aRetailer": "un negozio",
    "tr.noKey": "Nessuna chiave Groq collegata — viene usata la digitazione vocale del browser.", "tr.cap": "Il limite morbido mensile di digitazione vocale è raggiunto — viene usata la digitazione vocale del browser.", "tr.fail": "La digitazione vocale Groq non ha funzionato — viene usata la digitazione vocale del browser.",
    "test.noKey": "Nessuna chiave salvata ancora — aggiungi prima la tua chiave gratuita, poi prova.", "test.geminiOk": "Collegato — Gemini ha risposto. Chat, scansione, riassunti e la voce naturale di Owlget useranno questa unica chiave gratuita — nessun account di fatturazione necessario.", "test.geminiBad": "Google ha rifiutato questa chiave. Controlla di aver copiato l'intera chiave da Google AI Studio. Per il livello gratuito di Gemini non serve fatturazione — salta qualsiasi richiesta di fatturazione.", "test.geminiErr": "Gemini non ha risposto ora (errore {status}). La tua chiave è salvata — riprova il test tra un minuto.", "test.chirpOk": "Collegato — l'aggiornamento opzionale Chirp è attivo. Le risposte parlate preferiranno Chirp 3 HD per la sua quota maggiore.", "test.chirpBad": "Google ha rifiutato questa chiave Chirp. Questo aggiornamento richiede la fatturazione attiva e l'API Cloud Text-to-Speech attiva, con la chiave limitata solo a quell'API. Puoi saltare Chirp del tutto — la voce di Owlget funziona già gratis tramite Gemini.", "test.chirpErr": "Google Text-to-Speech non ha risposto ora (errore {status}). La tua chiave è salvata — riprova tra un minuto, o usa semplicemente la voce gratuita di Gemini.", "test.groqOk": "Collegato — Groq ha risposto. La digitazione vocale userà Whisper e Groq supporta il cervello della chat.", "test.groqBad": "Groq ha rifiutato questa chiave. Controlla di aver copiato l'intera chiave dalla console Groq (inizia con gsk_).", "test.groqErr": "Groq non ha risposto ora (errore {status}). La tua chiave è salvata — riprova tra un minuto.", "test.tavilyOk": "Collegato — Tavily ha risposto. Le ricerche di offerte e i controlli prezzo useranno i risultati Tavily in tempo reale.", "test.tavilyBad": "Tavily ha rifiutato questa chiave. Controlla di aver copiato l'intera chiave dalla tua dashboard Tavily.", "test.tavilyErr": "Tavily non ha risposto ora (errore {status}). La tua chiave è salvata — riprova tra un minuto.", "test.network": "Impossibile raggiungere il fornitore — sembra un problema di rete, non la tua chiave. Riprova tra un minuto.",
    "scan.notPhoto": "Quel file non è una foto che Owlget può leggere — usa un'immagine JPG o PNG.", "scan.noGemini": "La scansione foto ha bisogno della connessione Gemini gratuita. Aggiungi la tua chiave Gemini gratuita in Profilo → Connessioni AI, poi scansiona di nuovo — o digita i dettagli.", "scan.noGeminiNote": "Gemini non è ancora collegato.", "scan.unclear": "Gemini non ha potuto leggere chiaramente quella foto. Prova una foto più ravvicinata e ben illuminata, o digita i dettagli.", "scan.failed": "Gemini non ha potuto leggere quella foto ora. Riprova tra un momento, o digita i dettagli.",
  },
  nl: {
    "rem.priceDrop": "Prijsdaling voor {name} — nu {price} bij {retailer}", "rem.refundBack": "Je betaalde {paid} — mogelijke terugbetaling {diff}", "rem.warrantyEnds": "Garantie eindigt: {name}", "rem.boughtFrom": "Gekocht bij {retailer}", "rem.renews": "{name} verlengt", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "week", "cycle.monthly": "maand", "cycle.yearly": "jaar", "rem.targetHit": "{name} heeft je streefprijs bereikt", "rem.nowAt": "Nu {price} bij {retailer}", "rem.aRetailer": "een winkel",
    "tr.noKey": "Geen Groq-sleutel verbonden — spraaktypen van de browser wordt gebruikt.", "tr.cap": "De maandelijkse zachte limiet voor spraaktypen is bereikt — spraaktypen van de browser wordt gebruikt.", "tr.fail": "Groq-spraaktypen werkte niet — spraaktypen van de browser wordt gebruikt.",
    "test.noKey": "Nog geen sleutel opgeslagen — voeg eerst je gratis sleutel toe en test dan.", "test.geminiOk": "Verbonden — Gemini antwoordde. Chat, scannen, samenvattingen en Owlget's natuurlijke stem gebruiken deze ene gratis sleutel — geen factureringsaccount nodig.", "test.geminiBad": "Google heeft deze sleutel afgewezen. Controleer of je de hele sleutel uit Google AI Studio hebt gekopieerd. Voor de gratis Gemini-laag is geen facturering nodig — sla elke factureringsmelding over.", "test.geminiErr": "Gemini antwoordde zojuist niet (fout {status}). Je sleutel is opgeslagen — probeer de test over een minuut opnieuw.", "test.chirpOk": "Verbonden — de optionele Chirp-upgrade is aan. Gesproken antwoorden geven de voorkeur aan Chirp 3 HD vanwege het grotere tegoed.", "test.chirpBad": "Google heeft deze Chirp-sleutel afgewezen. Deze upgrade vereist ingeschakelde facturering en de ingeschakelde Cloud Text-to-Speech API, met de sleutel beperkt tot alleen die API. Je kunt Chirp helemaal overslaan — Owlget's stem werkt al gratis via Gemini.", "test.chirpErr": "Google Text-to-Speech antwoordde zojuist niet (fout {status}). Je sleutel is opgeslagen — probeer het over een minuut opnieuw, of gebruik gewoon de gratis Gemini-stem.", "test.groqOk": "Verbonden — Groq antwoordde. Spraaktypen gebruikt Whisper en Groq ondersteunt het chatbrein.", "test.groqBad": "Groq heeft deze sleutel afgewezen. Controleer of je de hele sleutel uit de Groq-console hebt gekopieerd (hij begint met gsk_).", "test.groqErr": "Groq antwoordde zojuist niet (fout {status}). Je sleutel is opgeslagen — probeer het over een minuut opnieuw.", "test.tavilyOk": "Verbonden — Tavily antwoordde. Dealzoekopdrachten en prijscontroles gebruiken live Tavily-resultaten.", "test.tavilyBad": "Tavily heeft deze sleutel afgewezen. Controleer of je de hele sleutel uit je Tavily-dashboard hebt gekopieerd.", "test.tavilyErr": "Tavily antwoordde zojuist niet (fout {status}). Je sleutel is opgeslagen — probeer het over een minuut opnieuw.", "test.network": "De provider was helemaal niet bereikbaar — dit lijkt een netwerkprobleem, geen probleem met je sleutel. Probeer het over een minuut opnieuw.",
    "scan.notPhoto": "Dat bestand is geen foto die Owlget kan lezen — gebruik een JPG- of PNG-afbeelding.", "scan.noGemini": "Foto's scannen heeft de gratis Gemini-verbinding nodig. Voeg je gratis Gemini-sleutel toe in Profiel → AI-verbindingen en scan opnieuw — of typ de details in.", "scan.noGeminiNote": "Gemini is nog niet verbonden.", "scan.unclear": "Gemini kon die foto niet duidelijk lezen. Probeer een foto van dichterbij met goed licht, of typ de details in.", "scan.failed": "Gemini kon die foto zojuist niet lezen. Probeer het zo opnieuw, of typ de details in.",
  },
  pl: {
    "rem.priceDrop": "Spadek ceny: {name} — teraz {price} w {retailer}", "rem.refundBack": "Zapłaciłeś {paid} — możliwy zwrot {diff}", "rem.warrantyEnds": "Gwarancja kończy się: {name}", "rem.boughtFrom": "Kupiono w {retailer}", "rem.renews": "{name} odnawia się", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "tydzień", "cycle.monthly": "miesiąc", "cycle.yearly": "rok", "rem.targetHit": "{name} osiągnął Twoją cenę docelową", "rem.nowAt": "Teraz {price} w {retailer}", "rem.aRetailer": "sklep",
    "tr.noKey": "Brak połączonego klucza Groq — używane jest pisanie głosowe przeglądarki.", "tr.cap": "Miesięczny miękki limit pisania głosowego został osiągnięty — używane jest pisanie głosowe przeglądarki.", "tr.fail": "Pisanie głosowe Groq nie zadziałało — używane jest pisanie głosowe przeglądarki.",
    "test.noKey": "Nie zapisano jeszcze klucza — najpierw dodaj swój darmowy klucz, potem testuj.", "test.geminiOk": "Połączono — Gemini odpowiedział. Czat, skanowanie, podsumowania i naturalny głos Owlget będą używać tego jednego darmowego klucza — konto rozliczeniowe nie jest potrzebne.", "test.geminiBad": "Google odrzucił ten klucz. Sprawdź, czy skopiowałeś cały klucz z Google AI Studio. Dla darmowej warstwy Gemini rozliczenia nie są potrzebne — pomiń każdy monit o rozliczenie.", "test.geminiErr": "Gemini nie odpowiedział teraz (błąd {status}). Twój klucz jest zapisany — spróbuj testu ponownie za minutę.", "test.chirpOk": "Połączono — opcjonalne ulepszenie Chirp jest włączone. Odpowiedzi głosowe będą preferować Chirp 3 HD ze względu na większy limit.", "test.chirpBad": "Google odrzucił ten klucz Chirp. To ulepszenie wymaga włączonych rozliczeń i włączonego interfejsu Cloud Text-to-Speech API, z kluczem ograniczonym tylko do tego API. Możesz całkowicie pominąć Chirp — głos Owlget działa już za darmo przez Gemini.", "test.chirpErr": "Google Text-to-Speech nie odpowiedział teraz (błąd {status}). Twój klucz jest zapisany — spróbuj ponownie za minutę lub po prostu użyj darmowego głosu Gemini.", "test.groqOk": "Połączono — Groq odpowiedział. Pisanie głosowe będzie używać Whisper, a Groq wspiera mózg czatu.", "test.groqBad": "Groq odrzucił ten klucz. Sprawdź, czy skopiowałeś cały klucz z konsoli Groq (zaczyna się od gsk_).", "test.groqErr": "Groq nie odpowiedział teraz (błąd {status}). Twój klucz jest zapisany — spróbuj ponownie za minutę.", "test.tavilyOk": "Połączono — Tavily odpowiedział. Wyszukiwania okazji i sprawdzanie cen będą używać wyników Tavily na żywo.", "test.tavilyBad": "Tavily odrzucił ten klucz. Sprawdź, czy skopiowałeś cały klucz z pulpitu Tavily.", "test.tavilyErr": "Tavily nie odpowiedział teraz (błąd {status}). Twój klucz jest zapisany — spróbuj ponownie za minutę.", "test.network": "Nie udało się w ogóle połączyć z dostawcą — wygląda to na problem z siecią, a nie z Twoim kluczem. Spróbuj ponownie za minutę.",
    "scan.notPhoto": "Ten plik nie jest zdjęciem, które Owlget może odczytać — użyj obrazu JPG lub PNG.", "scan.noGemini": "Skanowanie zdjęć wymaga darmowego połączenia Gemini. Dodaj swój darmowy klucz Gemini w Profil → Połączenia AI, a potem zeskanuj ponownie — albo wpisz szczegóły.", "scan.noGeminiNote": "Gemini nie jest jeszcze połączony.", "scan.unclear": "Gemini nie mógł wyraźnie odczytać tego zdjęcia. Spróbuj bliższego, dobrze oświetlonego zdjęcia albo wpisz szczegóły.", "scan.failed": "Gemini nie mógł teraz odczytać tego zdjęcia. Spróbuj ponownie za chwilę albo wpisz szczegóły.",
  },
  tr: {
    "rem.priceDrop": "{name} için fiyat düştü — şimdi {retailer} üzerinde {price}", "rem.refundBack": "{paid} ödediniz — olası iade {diff}", "rem.warrantyEnds": "Garanti bitiyor: {name}", "rem.boughtFrom": "{retailer} üzerinden satın alındı", "rem.renews": "{name} yenileniyor", "rem.cyclePer": "{amount} / {cycle}", "cycle.weekly": "hafta", "cycle.monthly": "ay", "cycle.yearly": "yıl", "rem.targetHit": "{name} hedef fiyatınıza ulaştı", "rem.nowAt": "Şimdi {retailer} üzerinde {price}", "rem.aRetailer": "bir satıcı",
    "tr.noKey": "Groq anahtarı bağlı değil — tarayıcı sesle yazma kullanılıyor.", "tr.cap": "Bu ayın sesle yazma yumuşak sınırına ulaşıldı — tarayıcı sesle yazma kullanılıyor.", "tr.fail": "Groq sesle yazma çalışmadı — tarayıcı sesle yazma kullanılıyor.",
    "test.noKey": "Henüz anahtar kaydedilmedi — önce ücretsiz anahtarınızı ekleyin, sonra test edin.", "test.geminiOk": "Bağlandı — Gemini yanıt verdi. Sohbet, tarama, özetler ve Owlget'nun doğal sesi bu tek ücretsiz anahtarı kullanacak — faturalandırma hesabı gerekmez.", "test.geminiBad": "Google bu anahtarı reddetti. Google AI Studio'dan anahtarın tamamını kopyaladığınızı kontrol edin. Gemini ücretsiz katmanı için faturalandırma gerekmez — herhangi bir faturalandırma istemini atlayın.", "test.geminiErr": "Gemini şu anda yanıt vermedi (hata {status}). Anahtarınız kaydedildi — testi bir dakika sonra tekrar deneyin.", "test.chirpOk": "Bağlandı — isteğe bağlı Chirp yükseltmesi açık. Konuşulan yanıtlar, daha büyük hakkı için Chirp 3 HD'yi tercih edecek.", "test.chirpBad": "Google bu Chirp anahtarını reddetti. Bu yükseltme, faturalandırmanın etkin olmasını ve Cloud Text-to-Speech API'nin etkin olmasını, anahtarın yalnızca o API ile kısıtlanmasını gerektirir. Chirp'i tamamen atlayabilirsiniz — Owlget'nun sesi zaten Gemini üzerinden ücretsiz çalışıyor.", "test.chirpErr": "Google Text-to-Speech şu anda yanıt vermedi (hata {status}). Anahtarınız kaydedildi — bir dakika sonra tekrar deneyin veya ücretsiz Gemini sesini kullanın.", "test.groqOk": "Bağlandı — Groq yanıt verdi. Sesle yazma Whisper kullanacak ve Groq sohbet beynini destekleyecek.", "test.groqBad": "Groq bu anahtarı reddetti. Groq konsolundan anahtarın tamamını kopyaladığınızı kontrol edin (gsk_ ile başlar).", "test.groqErr": "Groq şu anda yanıt vermedi (hata {status}). Anahtarınız kaydedildi — bir dakika sonra tekrar deneyin.", "test.tavilyOk": "Bağlandı — Tavily yanıt verdi. Fırsat aramaları ve fiyat kontrolleri canlı Tavily sonuçlarını kullanacak.", "test.tavilyBad": "Tavily bu anahtarı reddetti. Tavily panonuzdan anahtarın tamamını kopyaladığınızı kontrol edin.", "test.tavilyErr": "Tavily şu anda yanıt vermedi (hata {status}). Anahtarınız kaydedildi — bir dakika sonra tekrar deneyin.", "test.network": "Sağlayıcıya hiç ulaşılamadı — bu, anahtarınız değil, bir ağ sorunu gibi görünüyor. Bir dakika sonra tekrar deneyin.",
    "scan.notPhoto": "Bu dosya Owlget'nun okuyabileceği bir fotoğraf değil — lütfen bir JPG veya PNG görseli kullanın.", "scan.noGemini": "Fotoğraf tarama ücretsiz Gemini bağlantısını gerektirir. Ücretsiz Gemini anahtarınızı Profil → AI bağlantıları bölümüne ekleyin, sonra tekrar tarayın — veya ayrıntıları yazın.", "scan.noGeminiNote": "Gemini henüz bağlı değil.", "scan.unclear": "Gemini bu fotoğrafı net okuyamadı. Daha yakından, iyi aydınlatılmış bir fotoğraf deneyin veya ayrıntıları yazın.", "scan.failed": "Gemini bu fotoğrafı şu anda okuyamadı. Lütfen bir dakika sonra tekrar deneyin veya ayrıntıları yazın.",
  },
};

function srv(lang: UiLang, key: string, vars?: Record<string, string>): string {
  const raw = SRV[lang][key] ?? SRV.en[key] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`) : raw;
}

// ---- Deterministic euro price parsing (fallback + validator for LLM) ----
function toCentsFromParts(num: string): number | null {
  let t = num.replace(/\s/g, "");
  if (!t) return null;
  if (t.includes(".") && t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (t.includes(",")) t = t.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  if (!Number.isFinite(n) || n < 5 || n > 20000) return null;
  return Math.round(n * 100);
}
function parseEuroPrices(text: string): number[] {
  const out = new Set<number>();
  const patterns: RegExp[] = [
    /(?<![\d.,A-Za-z])(\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d+[.,]\d{2}|\d+)\s*(?:€|EUR\b)/gi,
    /(?:€|EUR)\s*(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d+)/gi,
    /(\d{2,4})\s*,\s*[–—](?!\d)/g,
    // Structured-data prices carry no currency symbol: JSON-LD
    // `"price": 212.00` / `"price": "1.299,00"` on a product page.
    /["']price["']\s*:\s*["']?(\d{1,3}(?:\.\d{3})+(?:,\d{2})|\d{2,5}[.,]\d{2}|\d{3,5})["']?/gi,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const c = m[1] ? toCentsFromParts(m[1]) : null;
      if (c != null) out.add(c);
    }
  }
  return [...out];
}

// Prices with their surrounding context, so discount amounts ("100€
// sparen"), strikethrough RRPs ("statt 379€") and voucher values are
// never mistaken for the product price.
const BAD_PRICE_CTX = /sparen|rabatt|discount|\boff\b|gutschein|coupon|cashback|bonus|statt|uvp|rrp|vorher|reduziert\s+um|save\s|économis|remise|ahorr|risparmi|korting|indirim|خصم|توفير|trade-?in|eintausch|geschenkkarte|gift\s?card/i;
function parseEuroPricesCtx(text: string): { cents: number; bad: boolean }[] {
  const out: { cents: number; bad: boolean }[] = [];
  const patterns: RegExp[] = [
    /(?<![\d.,A-Za-z])(\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d+[.,]\d{2}|\d+)\s*(?:€|EUR\b)/gi,
    /(?:€|EUR)\s*(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d+)/gi,
    /(\d{2,4})\s*,\s*[–—](?!\d)/g,
    /["']price["']\s*:\s*["']?(\d{1,3}(?:\.\d{3})+(?:,\d{2})|\d{2,5}[.,]\d{2}|\d{3,5})["']?/gi,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (!m[1]) continue;
      const c = toCentsFromParts(m[1]);
      if (c == null) continue;
      const ctx = text.slice(Math.max(0, m.index - 46), m.index + m[0].length + 30);
      const bad = BAD_PRICE_CTX.test(ctx) || /[-−–]\s*$/.test(text.slice(Math.max(0, m.index - 3), m.index)) || /\d\s*%\s*(?:rabatt|off|discount)/i.test(ctx);
      out.push({ cents: c, bad });
    }
  }
  return out;
}
// Trust tiers: real shops + price-comparison product pages first; news
// and content pages only corroborate, they never set the headline price.
const TIER1_HOST = /amazon\.|mediamarkt\.|saturn\.|otto\.|idealo\.|geizhals\.|galaxus\.|kaufland\.|alternate\.|cyberport\.|sony\.|coolblue\.|expert\.|euronics\.|notebooksbilliger\.|conrad\.|check24\.|billiger\.|zalando\./i;
function domainTier(url: string | null, generic = false): number {
  if (!url) return 3;
  if (isCategoryOrSearchUrl(url)) return 3; // category/search/home pages never headline
  try {
    const host = new URL(url).hostname.toLowerCase();
    const full = url.toLowerCase();
    if (TIER1_HOST.test(host)) {
      if (host.includes("idealo.") && full.includes("/liste/")) return 2;
      // Category/list pages aggregate many products — for a generic
      // query their stray prices are not a headline offer.
      if (generic && /productcategory|\/liste\//i.test(full)) return 3;
      return 1;
    }
    if (host.includes("ebay.")) return full.includes("/itm/") ? 2 : 3;
    return 3;
  } catch {
    return 3;
  }
}

function parseDeliveryCents(text: string): number | null {
  if (/kostenlos(?:er)?\s+versand|free\s+(?:delivery|shipping)|gratis\s+verzending|livraison\s+gratuite|env[ií]o\s+gratis|spedizione\s+gratuita|darmowa\s+dostawa|ücretsiz\s+kargo|توصيل\s+مجاني/i.test(text)) return 0;
  const m = /(?:versand(?:kosten)?|delivery|shipping|lieferung|verzending|livraison|env[ií]o|spedizione|dostawa|kargo)[^0-9€]{0,24}(?:€\s*)?(\d{1,3}[.,]\d{2})/i.exec(text)
    ?? /(\d{1,3}[.,]\d{2})\s*€[^.]{0,16}(?:versand|delivery|shipping)/i.exec(text)
    ?? /(\d{1,3}[.,]\d{2})\s*(?:versand|delivery|shipping|lieferung)/i.exec(text);
  if (!m || !m[1]) return null;
  return toCentsFromParts(m[1]);
}

const RETAILER_DOMAINS: [string, string][] = [
  ["amazon.", "Amazon"], ["mediamarkt.", "MediaMarkt"], ["saturn.", "Saturn"], ["otto.", "OTTO"],
  ["idealo.", "idealo"], ["geizhals.", "Geizhals"], ["galaxus.", "Galaxus"], ["kaufland.", "Kaufland"],
  ["alternate.", "Alternate"], ["cyberport.", "Cyberport"], ["sony.", "Sony Store"], ["ebay.", "eBay"],
  ["zalando.", "Zalando"], ["coolblue.", "Coolblue"], ["notebooksbilliger.", "notebooksbilliger.de"],
  ["expert.", "expert"], ["euronics.", "EURONICS"], ["check24.", "CHECK24"], ["billiger.", "billiger.de"],
  ["conrad.", "Conrad"], ["reichelt.", "reichelt"], ["mindfactory.", "Mindfactory"], ["caseking.", "Caseking"],
  ["alibaba.", "Alibaba"], ["aliexpress.", "AliExpress"],
  // The per-country shops from COUNTRY_DOMAINS below: every site the
  // deal search deliberately queries gets a proper display name here
  // (never a bare hostname), and the client maps each name to that
  // shop's exact brand logo — a comparison price is never text-only.
  ["digitec.", "digitec"], ["brack.", "brack.ch"], ["microspot.", "microspot.ch"],
  ["bol.", "bol.com"], ["wehkamp.", "wehkamp"], ["fnac.", "Fnac"], ["darty.", "Darty"],
  ["cdiscount.", "Cdiscount"], ["boulanger.", "Boulanger"], ["ldlc.", "LDLC"],
  ["pccomponentes.", "PcComponentes"], ["elcorteingles.", "El Corte Inglés"],
  ["mediaworld.", "MediaWorld"], ["unieuro.", "Unieuro"], ["monclick.", "Monclick"],
  ["allegro.", "Allegro"], ["mediaexpert.", "Media Expert"], ["x-kom.", "x-kom"],
  ["euro.com.pl", "RTV Euro AGD"], ["currys.", "Currys"], ["argos.", "Argos"],
  ["johnlewis.", "John Lewis"], ["harveynorman.", "Harvey Norman"], ["bestbuy.", "Best Buy"],
  ["walmart.", "Walmart"], ["target.", "Target"], ["hepsiburada.", "Hepsiburada"],
  ["trendyol.", "Trendyol"], ["teknosa.", "Teknosa"], ["noon.", "noon"],
  ["sharafdg.", "Sharaf DG"], ["carrefour", "Carrefour"], ["extra.", "eXtra"],
  ["jarir.", "Jarir"], ["jumia.", "Jumia"], ["shpock.", "Shpock"],
  ["backmarket.", "Back Market"], ["refurbed.", "refurbed"],
  // Car marketplaces + auctions worldwide (Motors): the display name
  // the car search labels its live listings with. Longest fragment
  // wins, so "autoscout24." beats nothing shorter inside these hosts.
  ["mobile.de", "mobile.de"], ["autoscout24.", "AutoScout24"],
  ["copart.", "Copart"], ["iaai.", "IAAI"], ["manheim.", "Manheim"],
  ["autotrader.", "AutoTrader"], ["cars.com", "Cars.com"], ["cargurus.", "CarGurus"],
  ["gumtree.", "Gumtree"], ["leboncoin.", "Leboncoin"], ["subito.", "Subito"],
  ["olx.", "OLX"], ["dubizzle.", "Dubizzle"], ["cars24.", "Cars24"],
  ["otomoto.", "Otomoto"], ["coches.net", "Coches.net"], ["lacentrale.", "La Centrale"],
  ["carsales.", "carsales"], ["tutti.", "tutti.ch"], ["dubicars.", "DubiCars"],
  ["milanuncios.", "Milanuncios"], ["gaspedaal.", "Gaspedaal"],
];
// Marketplaces whose sellers can actually chat and haggle — the
// only places a negotiation pack or draft may target. Removed:
// Back Market and refurbed (fixed-price refurb shops, no seller
// chat), momox and rebuy (fixed buyback quotes, no chat) and
// Kaufland Marketplace (checkout marketplace, no haggle chat).
const SELLER_CHAT_MARKETPLACE_RE =
  /ebay|kleinanzeigen|alibaba|aliexpress|vinted|facebook|depop|wallapop|marktplaats|willhaben|shpock|leboncoin|gumtree|olx|subito/i;

const GENERIC_RETAILER_RE = /^(my store|shopify store|online shop|store|shop|my shop|default store|unknown|retailer|seller)$/i;
function retailerFromUrl(url: string | null): string {
  if (!url) return "Online shop";
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    // Longest fragment wins: "mediaexpert.pl" must resolve to Media
    // Expert, not to the shorter "expert." fragment it also contains
    // (and "boulanger." must beat nothing shorter inside it).
    let best: string | null = null;
    let bestLen = 0;
    for (const [frag, name] of RETAILER_DOMAINS) {
      if (host.includes(frag) && frag.length > bestLen) { best = name; bestLen = frag.length; }
    }
    return best ?? host;
  } catch {
    return "Online shop";
  }
}

// =====================================================================
// Offer-link validation. A link is only ever shown as a PRODUCT link
// when it is an absolute https URL to a concrete product page on the
// retailer's own domain. Category, list, search, home, content and
// refurbished-outlet pages are NOT product pages — presenting them as
// offers (with a stray price parsed off the page) is exactly the
// "links that weren't working" failure Omar reported. Unverifiable
// product links are downgraded to the retailer's own search page for
// the exact product, labelled urlKind "search", or dropped entirely.
// =====================================================================
const NON_PRODUCT_URL =
  /\/(content|themen|themen-specials|magazin|ratgeber|blogs?|news|category|kategorie|categorie|marken|brands?)\/|\/liste\/|\/list\/|listing\.xhtml|\/listing(\/|\.|$)|productcategory|\/producttype\/|\/toplist\/|\/top-liste\/|bestseller|[?&]_nkw=|[?&]q=|[?&]query=|[?&]search=|[?&]filter|[?&]sort=|\/suche\/|\/suche\?|\/search\?|\/search\/|\/sch\/|\/filter(\/|\.|$)|refurbished|secondhand|second-hand|b-ware|\/reviews?\/|\/guides?\/|\/kaufberatung|\/how-to\/|\/tests?\/|\/vergleich\/|\/bestenliste|\/top-\d+|\/blog[.\-_]/i;

// Scrape chrome, never a product title: filter/sort/loading/consent
// widgets a category page renders before its products ("Filter
// werden geladen" was filed as an AirPods offer title live), bot
// walls and placeholders. A title like this means the page scraped
// was a category/search/filter shell — reject the whole offer.
const JUNK_SCRAPE_TITLE =
  /^(product page|result|results|search results?|suchergebnisse?|filter|sortierung|sort by|loading|please wait|just a moment|access denied|attention required|cookie|consent|enable javascript|are you a robot|captcha)\b|filter werden geladen|filter wird geladen|wird geladen|werden geladen|bitte warten|einen moment|zugriff verweigert|cookies? (akzeptieren|einstellungen)|javascript (aktivieren|enable)/i;
function isJunkScrapeTitle(title: string | null | undefined): boolean {
  const t = (title ?? "").trim();
  return t.length < 4 || JUNK_SCRAPE_TITLE.test(t);
}
// Retailer chrome is not a product photo: the shop's generic
// social-share picture (og-default), its brand logo or a placeholder
// were rendered as the product's photo in the live test. A URL whose
// file name or /logo(s)/brand path marks it as such chrome is
// rejected at every point an offer image is accepted (page fetch,
// evidence merge, exact-product gate, buy gate, read hygiene).
const JUNK_IMAGE_NAME =
  /(og[-_]?default|default[-_]?og|og[-_]?image|ogimage|placeholder|no[-_]?image|image[-_]?missing|share[-_]?image|social[-_]?share|default[-_]?image|logo)/i;
function isJunkProductImage(url: string | null | undefined): boolean {
  if (!url || !/^https:\/\//i.test(url)) return true;
  try {
    const u = new URL(url);
    const file = u.pathname.split("/").filter(Boolean).pop() ?? "";
    if (JUNK_IMAGE_NAME.test(file)) return true;
    if (/\/(logos?|brand|branding)\//i.test(u.pathname)) return true;
    return false;
  } catch {
    return true;
  }
}
function isExactProductOffer(o: Offer): boolean {
  return (
    o.urlKind === "product" &&
    !!o.url &&
    isStructurallyValidOfferUrl(o.url) &&
    !isJunkScrapeTitle(o.title) &&
    !isJunkProductImage(o.imageUrl)
  );
}

// Pure content hosts: review/guide/news/video/forum outlets whose
// pages merely TALK about a product (and print prices while doing
// so). A price quoted in a review or a buying guide is not an offer
// — the reader cannot buy the product there — so these hosts are
// non-product whatever the path looks like. Matched on the hostname
// (or a blog.* subdomain) inside isCategoryOrSearchUrl so every
// gate (pass 1, pass 2 citable set, link validation, read hygiene)
// rejects them the same way.
const CONTENT_HOST =
  /(^|\.)(youtube\.com|youtu\.be|reddit\.com|wikipedia\.org|medium\.com|chip\.de|computerbild\.de|test\.de|giga\.de|netzwelt\.de|whathifi\.com|techradar\.com|rtings\.com|trustedreviews\.com|soundguys\.com|kopfhoerer\.de|hifi\.de)$|(^|\.)blog\./i;

// Titles that mark an article, not a listing: a search result whose
// own headline calls itself a review, test, buying guide or best-of
// list is content even on a shop's domain (retailers run magazines
// too). Product listings never headline themselves this way.
const GUIDE_TITLE =
  /\b(review|reviews|im test|testbericht|test\s*:|kaufberatung|ratgeber|bestenliste|die besten|top\s?\d+\s+(besten|beste|kopfh|headphones|produkte)|buying guide|hands-on|hands on|vergleich\s*:|check\s*:)/i;
function isGuideTitle(title: string): boolean {
  return GUIDE_TITLE.test(title);
}

// Comparison-site page titles are SEO strings, not product names
// ("Apple AirPods Pro 2 ab 176,99 € (Dezember 2026) | Vergleiche 12
// Angebote auf idealo.de", "… ab € 310,31 (2027) | Preisvergleich
// Geizhals"). An offer's title is what Buy shows and what the
// passport is filed under, so for aggregator hosts the title is cut
// back to the product name itself: everything from the "ab <price>"
// marker or the "|" separator onward is the site's chrome, dropped.
function cleanOfferTitle(title: string, url: string | null): string {
  let t = title.replace(/\s+/g, " ").trim();
  let host = "";
  try { host = url ? new URL(url).hostname.toLowerCase() : ""; } catch { host = ""; }
  if (/(idealo|geizhals|billiger|check24|preisvergleich)/.test(host)) {
    t = t
      .replace(/\s+ab\s+(?:€|EUR)?\s*[\d.,]+.*$/i, "")
      .replace(/\s*\|\s*.*$/, "")
      .trim();
  }
  return t.slice(0, 200);
}

function isCategoryOrSearchUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return true;
  }
  if (NON_PRODUCT_URL.test(raw)) return true;
  // Filter/sort/search query params mark a listing shell, not a
  // product page (Alternate /listing.xhtml?q=…&filter=…).
  for (const k of u.searchParams.keys()) {
    if (/^(q|query|search|searchtext|keyword|filter|filters|sort|sorting|facet|facets|_nkw)$/i.test(k)) return true;
  }
  const path = u.pathname;
  if (path === "/" || path === "") return true; // retailer homepage
  const host = u.hostname.toLowerCase();
  if (CONTENT_HOST.test(host)) return true; // review/guide/video/forum outlet — content, never an offer
  const segs = path.split("/").filter(Boolean);
  const last = (segs[segs.length - 1] ?? "").toLowerCase();
  // Zalando-style category pages are a single short slug segment
  // ("/headphones", "/kopfhoerer-damen"); real product pages carry a
  // long product slug ending in an article code with digits.
  if (host.includes("zalando.") && segs.length === 1 && !/\d{3,}/.test(last)) return true;
  // A lone short word segment with no digits and no file suffix is a
  // category/landing slug, not a product ("…/headphones").
  if (segs.length === 1 && !/\d/.test(last) && !last.includes(".") && last.length < 24 && !last.includes("-")) return true;
  // Alternate: real products live under …/product/<id>; brand/category
  // landing paths without /product/ are listings, not offers.
  if (host.includes("alternate.") && !/\/product\//i.test(path)) return true;
  // Category modifier slugs ("kopfhoerer-damen", "headphones-women")
  // with no article number anywhere in the path.
  if (!/\d/.test(path) && /(damen|herren|women|men|kinder|kids|sale|neuheiten)/i.test(last) && /(kopfhoerer|headphones|kopfhörer)/i.test(last)) return true;
  return false;
}

function isStructurallyValidOfferUrl(raw: string | null): raw is string {
  if (!raw) return false;
  if (!/^https:\/\//i.test(raw)) return false; // blocks javascript:, data:, http:, relative, "#"
  if (/\s/.test(raw)) return false; // truncated / broken encoding
  try {
    const u = new URL(raw);
    if (!u.hostname.includes(".")) return false;
  } catch {
    return false;
  }
  // Known car-listing shapes are concrete listings even when the
  // path contains /search/ (AutoBidMaster /en/search/lot/<id>/) or
  // a resultSetId query (CarGurus /details/<id>) — the generic
  // product-link rules must not purge them on read.
  if (/cargurus\.[^/]+\/details\/\d+|autobidmaster\.[^/]+(?:\/[a-z]{2})?\/search\/lot\/\d+|copart\.[^/]+\/lot\/\d+|cars\.com\/vehicledetail\//i.test(raw)) return true;
  return !isCategoryOrSearchUrl(raw);
}

// The retailer's OWN search page for the exact product — the only
// fallback link Owlget ever shows, and always labelled as a search.
// Patterns are the retailers' real search endpoints; unknown shops
// get no guessed link at all.
function retailerSearchUrl(retailer: string, product: string): string | null {
  const q = encodeURIComponent(product.trim());
  if (!q) return null;
  const r = retailer.toLowerCase();
  if (r.includes("amazon")) return `https://www.amazon.de/s?k=${q}`;
  if (r.includes("mediamarkt")) return `https://www.mediamarkt.de/de/search.html?query=${q}`;
  if (r.includes("saturn")) return `https://www.saturn.de/de/search.html?query=${q}`;
  if (r === "otto" || r.includes("otto.")) return `https://www.otto.de/suche/${q}/`;
  if (r.includes("ebay")) return `https://www.ebay.de/sch/i.html?_nkw=${q}`;
  if (r.includes("galaxus")) return `https://www.galaxus.de/de/search?q=${q}`;
  if (r.includes("kaufland")) return `https://www.kaufland.de/suche/?search_value=${q}`;
  if (r.includes("alternate")) return `https://www.alternate.de/listing.xhtml?q=${q}`;
  if (r.includes("cyberport")) return `https://www.cyberport.de/search?q=${q}`;
  if (r.includes("conrad")) return `https://www.conrad.de/de/search.html?search=${q}`;
  if (r.includes("notebooksbilliger")) return `https://www.notebooksbilliger.de/produkte/${q}`;
  if (r.includes("idealo")) return `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${q}`;
  if (r.includes("geizhals")) return `https://geizhals.de/?fs=${q}`;
  if (r.includes("zalando")) return `https://www.zalando.de/katalog/?q=${q}`;
  if (r.includes("coolblue")) return `https://www.coolblue.de/suche?q=${q}`;
  if (r.includes("euronics")) return `https://www.euronics.de/suche/?q=${q}`;
  if (r.includes("mindfactory")) return `https://www.mindfactory.de/search_result.php?search_query=${q}`;
  if (r.includes("billiger")) return `https://www.billiger.de/search?searchstring=${q}`;
  if (r.includes("expert")) return `https://www.expert.de/search?q=${q}`;
  if (r.includes("sony")) return `https://www.sony.de/search?query=${q}`;
  return null;
}

function downgradeOfferLink(o: Offer, product: string): Offer {
  const search = retailerSearchUrl(o.retailer, product);
  return search
    ? { ...o, url: search, urlKind: "search" as const }
    : { ...o, url: null, urlKind: "product" as const };
}

// Structural link hygiene (no network): a stored/fresh offer keeps a
// "product" link only when the URL is a clean https product page;
// anything else becomes the labelled search fallback or no link.
function sanitizeOfferLink(o: Offer, product: string): Offer {
  if (o.urlKind === "search") {
    // Search fallbacks are only trusted when they are the retailer's
    // own search URL we would generate ourselves.
    const expected = retailerSearchUrl(o.retailer, product);
    return expected ? { ...o, url: expected } : { ...o, url: null, urlKind: "product" as const };
  }
  if (o.url == null) return o;
  return isStructurallyValidOfferUrl(o.url) ? o : downgradeOfferLink(o, product);
}

// Live link check, cached for 10 minutes per URL. A link is only
// downgraded on POSITIVE evidence it is dead or wrong: HTTP 404/410,
// or a redirect landing on a homepage/category/search page. Bot
// blocks (403), rate limits, 5xx and network errors keep the link —
// retailers routinely refuse bots while the page works fine for a
// person tapping it on their phone. A redirect onto a BOT WALL
// (eBay's /splashui/ page, a captcha/challenge/consent/sign-in wall)
// is a bot block wearing a redirect's clothes, NOT evidence the
// product page is dead: marketplaces splash bots constantly while
// the item page works fine for a person. Treating the splash as
// "dead" downgraded live eBay /itm/ links to search pages, which
// silently removed the cheapest offer from the Buy pick (the live
// €159.99 eBay vs €242.86 Conrad failure).
const BOT_WALL_URL = /splash|captcha|challenge|botwall|robot|consent|cookie|sign[-_]?in|login|verify|authwall|blocked/i;
const linkCheckCache = new Map<string, { at: number; dead: boolean }>();
async function checkOfferLinkLive(url: string, product?: string | null): Promise<boolean> {
  if (!isPublicHttpsUrl(url)) return false;
  const hit = linkCheckCache.get(url);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return !hit.dead;
  let dead = false;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const res = await safeFetch(url, {
        method: "GET",
        signal: ctrl.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (res.status === 404 || res.status === 410) dead = true;
      else if (res.url && res.url !== url && !BOT_WALL_URL.test(res.url)) {
        if (isCategoryOrSearchUrl(res.url)) dead = true;
        else if (product) {
          // Redirect verification: the landing page must still be
          // THIS product. Aggregator redirectors (the live Geizhals
          // case) can bounce an AirPods link onto a RAM kit — a
          // different product whose price is not this product's
          // price. A cross-host redirect, or any redirect for a
          // model-coded product, is verified against the landing
          // page's own title; a title that names another product
          // marks the link dead. An unreadable landing page keeps
          // the link (a bot-thinned response is not proof).
          let crossHost = false;
          try { crossHost = new URL(res.url).hostname.toLowerCase() !== new URL(url).hostname.toLowerCase(); } catch { crossHost = true; }
          if (crossHost || modelCodes(product).length > 0) {
            try {
              const html = (await res.text()).slice(0, 200_000);
              const rawT =
                /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1] ??
                /property=["']og:title["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1] ??
                "";
              const landTitle = decodeHtmlEntities(rawT).trim();
              if (landTitle && !titleMatchesProduct(landTitle, product)) dead = true;
            } catch { /* keep the link */ }
          }
        }
      }
      try { await res.body?.cancel(); } catch { /* ignore */ }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    dead = false; // unreachable from the server ≠ dead for the user
  }
  if (linkCheckCache.size > 200) linkCheckCache.clear();
  linkCheckCache.set(url, { at: Date.now(), dead });
  return !dead;
}

async function validateOfferLinks(offers: Offer[], product: string): Promise<Offer[]> {
  const out: Offer[] = [];
  await Promise.all(
    offers.map(async (o) => {
      let fixed = sanitizeOfferLink(o, product);
      if (fixed.urlKind === "search" && fixed.url) {
        // Search fallbacks are validated live too (cached per URL):
        // a fallback template that turns out dead (404/410) loses its
        // link rather than sending the user to a dead results page.
        if (!(await checkOfferLinkLive(fixed.url, product))) {
          fixed = { ...fixed, url: null, urlKind: "product" as const };
        }
        out.push(fixed);
        return;
      }
      if (fixed.urlKind === "product" && fixed.url) {
        // The link's domain must belong to the retailer it is labelled
        // with; a mismatched domain means the extraction paired the
        // wrong URL with this shop.
        const named = retailerFromUrl(fixed.url);
        const labelHost = fixed.retailer.toLowerCase().replace(/[^a-z0-9]/g, "");
        const urlHost = named.toLowerCase().replace(/[^a-z0-9]/g, "");
        const isAggregatorLabel = /^(idealo|geizhals|billigerde|check24)$/.test(labelHost);
        if (!isAggregatorLabel && labelHost.length >= 4 && !urlHost.includes(labelHost) && !labelHost.includes(urlHost)) {
          fixed = downgradeOfferLink(fixed, product);
        } else if (!(await checkOfferLinkLive(fixed.url, product))) {
          fixed = downgradeOfferLink(fixed, product);
        }
      }
      out.push(fixed);
    }),
  );
  // Preserve the price order established before validation.
  return out.sort((a, b) => (a.totalCents || a.priceCents) - (b.totalCents || b.priceCents));
}

function modelCodes(product: string): string[] {
  const raw = product.toUpperCase().match(/[A-Z]{1,5}-?\d{2,}[A-Z0-9-]*/g) ?? [];
  const extra = product.toUpperCase().match(/\b[A-Z]+\d+[A-Z]*\b/g) ?? [];
  return [...new Set([...raw, ...extra].map((c) => c.replace(/[^A-Z0-9]/g, "")))].filter((c) => c.length >= 4);
}
// Model variants incl. the short trailing form: WH1000XM5 is also
// sold/titled as just "XM5", and its sibling is titled "XM4" — the
// full code alone never matched the sibling, so XM4 offers leaked
// into XM5 reports (live FAIL 2026-12-12).
function modelVariants(product: string): string[] {
  const out = new Set<string>();
  for (const c of modelCodes(product)) {
    out.add(c);
    const tail = /([A-Z]{2,}\d+)$/.exec(c);
    if (tail?.[1] && tail[1] !== c) out.add(tail[1]);
  }
  return [...out];
}
// Explicit wrong sibling in title/URL: same model family, different
// trailing number (WH1000XM4 / XM4 when XM5 was asked).
function hasWrongSiblingModel(title: string, url: string | null, product: string): boolean {
  const hay = `${title} ${url ?? ""}`.toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (const v of modelVariants(product)) {
    const m = /^(.*[A-Z])(\d+)$/.exec(v);
    if (!m) continue;
    const re = new RegExp(`${m[1]}(\\d+)`, "g");
    for (const hit of hay.matchAll(re)) if (hit[1] !== m[2]) return true;
  }
  return false;
}
const ACCESSORY_RE = /ear\s?pads?|earpads|ohrpolster|ersatzpolster|ear\s?cushion|coussinets|almohadillas|cuscinetti|oorkussens|nakładki|kulak\s?pedi|وسائد|case\b|hülle|etui|cover\b|schutzhülle|tasche\b|carrying case|strap|gurt|kabel\b|cable\b|adapter|halterung|mount|ständer|skin\b|folie|screen protector|replacement|ersatzteil|spare part/i;
function offerRelevant(title: string, url: string | null, text: string, product: string): boolean {
  const hayTitle = `${title} ${url ?? ""}`;
  const codes = modelCodes(product);
  if (codes.length > 0) {
    // Wrong sibling model (e.g. XM4/XM6 when XM5 was asked) is rejected.
    if (hasWrongSiblingModel(title, url, product)) return false;
    const variants = modelVariants(product);
    const normHay = hayTitle.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const hasWanted = variants.some((v) => normHay.includes(v));
    if (!hasWanted) {
      // Title/URL silent on the model: accept only if the body names it early.
      const body = text.slice(0, 400).toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!variants.some((v) => body.includes(v))) return false;
    }
    if (ACCESSORY_RE.test(title) && !/kopfhörer|headphones|casque|auriculares|cuffie|koptelefoon|słuchawki|kulaklık|سماعات/i.test(title.replace(/case|hülle|etui/gi, ""))) {
      // Accessory listings whose title is dominated by accessory words.
      if (/pads?|polster|cushion|case|hülle|etui|cover|tasche|strap|kabel|cable|adapter/i.test(title)) return false;
    }
    return true;
  }
  if (ACCESSORY_RE.test(title)) return false;
  return true;
}
// Does a page title still name the product that was asked for? Used
// to verify REDIRECTS: an aggregator redirector (the live Geizhals
// case) can land on a wholly different product — a RAM kit instead
// of AirPods — whose price and image must never be filed under the
// searched product. At least half of the product's distinctive
// tokens (brand / model words, digits included) must appear in the
// landing page's title.
function titleMatchesProduct(title: string, product: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, " ");
  const tokens = norm(product).split(/\s+/).filter((w) => w.length >= 3 || /\d/.test(w));
  if (tokens.length === 0) return true;
  const hay = norm(title);
  const hits = tokens.filter((w) => hay.includes(w)).length;
  return hits >= Math.max(1, Math.ceil(tokens.length / 2));
}
const NICHE_RE = /sleep|schlaf|sleeping|tv headphones|fernseh|television|baby|kleinkind|kids|kinder|children|junior|toddler|gecko|pogs|swim|schwimm/i;
function isNiche(title: string, product: string): boolean {
  if (modelCodes(product).length > 0) return false;
  return NICHE_RE.test(title);
}

// Localised verdict templates — deterministic, always available.
const VERDICT_T: Record<UiLang, { found: (p: string, n: number, best: string, r: string) => string; under: (d: string, b: string) => string; over: (d: string, b: string) => string; noBudget: string; none: (p: string, checked: string) => string; checkedAt: (t: string) => string; deliveryFree: string; delivery: (d: string) => string; retry: string; excludedRefurb: (price: string, r: string) => string; excludedOut: (price: string, r: string) => string }> = {
  en: { found: (p, n, best, r) => `Found ${n} real offer${n === 1 ? "" : "s"} for ${p}. The cheapest is ${best} at ${r}.`, under: (d, b) => `That is ${d} under your ${b} budget.`, over: (d, b) => `That is ${d} over your ${b} budget — it is still the cheapest real price found.`, noBudget: "No budget was set.", none: (p, c) => `No concrete euro price for ${p} was found after checking ${c}. Nothing was invented — try the retry, check the spelling/model, or track it on your wishlist and I will keep watching.`, checkedAt: (t) => `Prices checked ${t}.`, deliveryFree: "Free delivery", delivery: (d) => `Delivery ${d}`, retry: "Retry search", excludedRefurb: (price, r) => `A refurbished/used offer at ${r} (${price} total) is cheaper below, but it is not counted as the best new price.`, excludedOut: (price, r) => `An out-of-stock offer at ${r} (${price} total) is cheaper below, but it cannot be bought, so it is not the best price.` },
  de: { found: (p, n, best, r) => `${n} echte Angebote für ${p} gefunden. Das günstigste ist ${best} bei ${r}.`, under: (d, b) => `Das sind ${d} unter Ihrem Budget von ${b}.`, over: (d, b) => `Das sind ${d} über Ihrem Budget von ${b} — trotzdem der günstigste echte Preis.`, noBudget: "Es wurde kein Budget festgelegt.", none: (p, c) => `Nach Prüfung von ${c} wurde kein konkreter Euro-Preis für ${p} gefunden. Es wurde nichts erfunden — versuchen Sie es erneut, prüfen Sie Modell/Schreibweise oder setzen Sie das Produkt auf die Wunschliste.`, checkedAt: (t) => `Preise geprüft: ${t}.`, deliveryFree: "Kostenloser Versand", delivery: (d) => `Versand ${d}`, retry: "Suche wiederholen", excludedRefurb: (price, r) => `Ein generalüberholtes/gebrauchtes Angebot bei ${r} (${price} gesamt) ist unten günstiger, zählt aber nicht als bester Neupreis.`, excludedOut: (price, r) => `Ein ausverkauftes Angebot bei ${r} (${price} gesamt) ist unten günstiger, kann aber nicht gekauft werden und ist daher nicht der beste Preis.` },
  es: { found: (p, n, best, r) => `Se encontraron ${n} ofertas reales para ${p}. La más barata es ${best} en ${r}.`, under: (d, b) => `Son ${d} por debajo de tu presupuesto de ${b}.`, over: (d, b) => `Son ${d} por encima de tu presupuesto de ${b}, pero es el precio real más barato encontrado.`, noBudget: "No se fijó presupuesto.", none: (p, c) => `Tras comprobar ${c}, no se encontró ningún precio concreto en euros para ${p}. No se inventó nada: reinténtalo, revisa el modelo o añádelo a tu lista de deseos.`, checkedAt: (t) => `Precios comprobados: ${t}.`, deliveryFree: "Envío gratis", delivery: (d) => `Envío ${d}`, retry: "Reintentar", excludedRefurb: (price, r) => `Una oferta reacondicionada/usada en ${r} (${price} total) es más barata abajo, pero no cuenta como mejor precio nuevo.`, excludedOut: (price, r) => `Una oferta sin stock en ${r} (${price} total) es más barata abajo, pero no se puede comprar, así que no es el mejor precio.` },
  fr: { found: (p, n, best, r) => `${n} offres réelles trouvées pour ${p}. La moins chère est à ${best} chez ${r}.`, under: (d, b) => `C'est ${d} sous votre budget de ${b}.`, over: (d, b) => `C'est ${d} au-dessus de votre budget de ${b} — reste le prix réel le moins cher trouvé.`, noBudget: "Aucun budget défini.", none: (p, c) => `Après vérification de ${c}, aucun prix concret en euros n'a été trouvé pour ${p}. Rien n'a été inventé : réessayez, vérifiez le modèle ou ajoutez-le à votre liste de souhaits.`, checkedAt: (t) => `Prix vérifiés : ${t}.`, deliveryFree: "Livraison gratuite", delivery: (d) => `Livraison ${d}`, retry: "Réessayer", excludedRefurb: (price, r) => `Une offre reconditionnée/d'occasion chez ${r} (${price} au total) est moins chère ci-dessous, mais ne compte pas comme meilleur prix neuf.`, excludedOut: (price, r) => `Une offre en rupture de stock chez ${r} (${price} au total) est moins chère ci-dessous, mais elle ne peut pas être achetée, ce n\u0027est donc pas le meilleur prix.` },
  it: { found: (p, n, best, r) => `Trovate ${n} offerte reali per ${p}. La più economica è ${best} da ${r}.`, under: (d, b) => `Sono ${d} sotto il tuo budget di ${b}.`, over: (d, b) => `Sono ${d} sopra il tuo budget di ${b}, ma è comunque il prezzo reale più basso trovato.`, noBudget: "Nessun budget impostato.", none: (p, c) => `Dopo aver controllato ${c}, non è stato trovato alcun prezzo concreto in euro per ${p}. Non è stato inventato nulla: riprova, controlla il modello o aggiungilo alla lista dei desideri.`, checkedAt: (t) => `Prezzi controllati: ${t}.`, deliveryFree: "Spedizione gratuita", delivery: (d) => `Spedizione ${d}`, retry: "Riprova", excludedRefurb: (price, r) => `Un\u0027offerta ricondizionata/usata da ${r} (${price} totale) è più economica sotto, ma non conta come miglior prezzo nuovo.`, excludedOut: (price, r) => `Un\u0027offerta esaurita da ${r} (${price} totale) è più economica sotto, ma non può essere acquistata, quindi non è il miglior prezzo.` },
  nl: { found: (p, n, best, r) => `${n} echte aanbiedingen gevonden voor ${p}. De goedkoopste is ${best} bij ${r}.`, under: (d, b) => `Dat is ${d} onder je budget van ${b}.`, over: (d, b) => `Dat is ${d} boven je budget van ${b} — toch de goedkoopste echte prijs die is gevonden.`, noBudget: "Er is geen budget ingesteld.", none: (p, c) => `Na controle van ${c} is er geen concrete europrijs gevonden voor ${p}. Er is niets verzonnen — probeer opnieuw, controleer het model of zet het op je verlanglijst.`, checkedAt: (t) => `Prijzen gecontroleerd: ${t}.`, deliveryFree: "Gratis verzending", delivery: (d) => `Verzending ${d}`, retry: "Opnieuw zoeken", excludedRefurb: (price, r) => `Een refurbished/gebruikt aanbod bij ${r} (${price} totaal) is hieronder goedkoper, maar telt niet als beste nieuwe prijs.`, excludedOut: (price, r) => `Een uitverkocht aanbod bij ${r} (${price} totaal) is hieronder goedkoper, maar kan niet worden gekocht en is dus niet de beste prijs.` },
  pl: { found: (p, n, best, r) => `Znaleziono ${n} prawdziwych ofert dla: ${p}. Najtańsza to ${best} w ${r}.`, under: (d, b) => `To ${d} poniżej Twojego budżetu ${b}.`, over: (d, b) => `To ${d} powyżej Twojego budżetu ${b} — to nadal najniższa znaleziona prawdziwa cena.`, noBudget: "Nie ustawiono budżetu.", none: (p, c) => `Po sprawdzeniu ${c} nie znaleziono konkretnej ceny w euro dla: ${p}. Nic nie zostało wymyślone — spróbuj ponownie, sprawdź model lub dodaj do listy życzeń.`, checkedAt: (t) => `Ceny sprawdzono: ${t}.`, deliveryFree: "Darmowa dostawa", delivery: (d) => `Dostawa ${d}`, retry: "Ponów wyszukiwanie", excludedRefurb: (price, r) => `Oferta odnowiona/używana w ${r} (${price} łącznie) jest poniżej tańsza, ale nie liczy się jako najlepsza cena nowego produktu.`, excludedOut: (price, r) => `Oferta niedostępna w ${r} (${price} łącznie) jest poniżej tańsza, ale nie można jej kupić, więc nie jest najlepszą ceną.` },
  tr: { found: (p, n, best, r) => `${p} için ${n} gerçek teklif bulundu. En ucuzu ${r} üzerinde ${best}.`, under: (d, b) => `Bu, ${b} bütçenizin ${d} altında.`, over: (d, b) => `Bu, ${b} bütçenizin ${d} üzerinde — yine de bulunan en ucuz gerçek fiyat.`, noBudget: "Bütçe belirlenmedi.", none: (p, c) => `${c} kontrol edildikten sonra ${p} için somut bir euro fiyatı bulunamadı. Hiçbir fiyat uydurulmadı — tekrar deneyin, modeli kontrol edin veya istek listenize ekleyin.`, checkedAt: (t) => `Fiyatların kontrol zamanı: ${t}.`, deliveryFree: "Ücretsiz kargo", delivery: (d) => `Kargo ${d}`, retry: "Aramayı tekrarla", excludedRefurb: (price, r) => `${r} üzerindeki yenilenmiş/kullanılmış teklif (toplam ${price}) aşağıda daha ucuzdur, ancak en iyi sıfır ürün fiyatı sayılmaz.`, excludedOut: (price, r) => `${r} üzerindeki stokta olmayan teklif (toplam ${price}) aşağıda daha ucuzdur, ancak satın alınamaz, bu yüzden en iyi fiyat değildir.` },
};


// When a refurbished/out-of-stock offer below the headline has a
// LOWER total than the best eligible offer, the verdict must say so
// plainly — otherwise "cheapest" above a cheaper refurbished row
// reads as a contradiction (the AirPods confusion). Returns null
// when nothing excluded undercuts the headline.
function excludedCheaperNote(offers: Offer[], product: string, lang: UiLang): string | null {
  const bestIdx = bestOfferIndex(offers, product);
  if (bestIdx < 0) return null;
  const best = offers[bestIdx]!;
  const bestTotal = best.totalCents || best.priceCents;
  const allowRefurb = wantsRefurbished(product);
  let cheap: Offer | null = null;
  for (const o of offers) {
    if (headlineEligible(o, allowRefurb)) continue;
    const tot = o.totalCents || o.priceCents;
    if (tot < bestTotal && (!cheap || tot < (cheap.totalCents || cheap.priceCents))) cheap = o;
  }
  if (!cheap) return null;
  const T = VERDICT_T[lang];
  const price = fmtEur(cheap.totalCents || cheap.priceCents, lang);
  return cheap.stock === "out" && !isRefurbOffer(cheap)
    ? T.excludedOut(price, cheap.retailer)
    : T.excludedRefurb(price, cheap.retailer);
}

// =====================================================================
// AI connections layer — free-tier providers, keys added by the user.
//
// Keys live ONLY on the server, in the settings table under
// `ai_key_<provider>` (this platform has no separate secret store, so
// the database is the storage — the UI says so plainly). Actions never
// return a full key to the client: only a mask (last 4 characters).
// Every provider call is optional: with no key, or on any provider
// error/quota hit, callers fall back to the built-in behaviour.
// =====================================================================

type AiProviderId = "gemini" | "google_tts" | "groq" | "tavily" | "cartesia" | "elevenlabs" | "cloudflare" | "openrouter";
const AI_PROVIDER_IDS: AiProviderId[] = ["cartesia", "elevenlabs", "gemini", "google_tts", "groq", "tavily", "cloudflare", "openrouter"];

// Soft monthly caps, set at (or below) each free allowance so Owlget
// stops and falls back instead of drifting into paid usage.
const AI_LIMITS = {
  chatRequests: 45_000, // Gemini Flash free: ~1,500 requests/day
  searches: 1_000, // Tavily free: 1,000 credits/month
  voiceChars: 1_000_000, // Chirp (optional upgrade) free: 1M characters/month
  voiceGenerations: 900, // Gemini TTS free: monthly soft cap on generations
  transcriptionMinutes: 600, // conservative soft cap for Groq free ASR
} as const;

type AiUsage = {
  month: string;
  chatRequests: number;
  searches: number;
  voiceChars: number;
  voiceGenerations: number;
  cartesiaChars: number;
  elevenChars: number;
  transcriptionSeconds: number;
  day: string;
  dayChatRequests: number;
  daySearches: number;
  dayVoiceGenerations: number;
};

// Per-day soft caps so one busy day can't burn the whole free month.
// Gemini TTS free limits are per-project in AI Studio and much tighter
// than Chirp's character allowance, so voice generations get a small
// daily cap: Owlget speaks only a concise version, caches phrases, and
// stays silent with an honest note when the cap is hit — Owlget never
// substitutes the device voice.
const AI_DAILY_CAPS = { chatRequests: 1400, searches: 100, voiceGenerations: 40 } as const;

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function currentDay(): string {
  return new Date().toISOString().slice(0, 10);
}

// Secret settings (AI keys, retailer credentials/tokens, VAPID private
// key) are encrypted at rest with AES-GCM when a server secret is
// configured (OWLGET_SETTINGS_KEY, else AUTH_SECRET; >=16 chars).
// Stored form: `enc:v1:<base64(iv||ciphertext)>`. Legacy plaintext rows
// stay readable and are re-encrypted on next save, so enabling the env
// secret never locks the owner out; with no env secret configured the
// previous plaintext behaviour is kept (guest/private deployment) —
// set AUTH_SECRET on any public deployment. Rotating/removing that
// secret makes saved secrets unreadable (treated as not configured;
// re-enter them), it never returns ciphertext to callers.
const SECRET_SETTING_KEY = /^(ai_key_|mp_cred_|mp_token_)|^vapid_json$/;
const ENC_PREFIX = "enc:v1:";
async function settingsCryptoKey(ctx: Ctx): Promise<Awaited<ReturnType<typeof crypto.subtle.importKey>> | null> {
  const secret = (await envValue(ctx, "OWLGET_SETTINGS_KEY")) ?? (await envValue(ctx, "AUTH_SECRET"));
  if (!secret || secret.length < 16) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptSetting(ctx: Ctx, key: string, value: string): Promise<string> {
  if (!SECRET_SETTING_KEY.test(key) || value.startsWith(ENC_PREFIX)) return value;
  const ck = await settingsCryptoKey(ctx);
  if (!ck) return value;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv.buffer as ArrayBuffer }, ck, new TextEncoder().encode(value)));
  const packed = new Uint8Array(iv.length + ct.length);
  packed.set(iv); packed.set(ct, iv.length);
  return ENC_PREFIX + bytesToB64(packed);
}
async function decryptSetting(ctx: Ctx, key: string, value: string): Promise<string | null> {
  if (!value.startsWith(ENC_PREFIX)) return value; // legacy plaintext
  const ck = await settingsCryptoKey(ctx);
  if (!ck) return null;
  try {
    const packed = b64ToBytes(value.slice(ENC_PREFIX.length));
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.slice(0, 12).buffer as ArrayBuffer }, ck, packed.slice(12).buffer as ArrayBuffer);
    return new TextDecoder().decode(pt);
  } catch { return null; }
}
// Last-4 mask that never reveals a short value whole (<=8 chars: no
// suffix at all — last 4 would be half or more of the secret).
function maskSecret(v: string | null | undefined): string | null {
  if (!v) return null;
  return v.length > 8 ? `••••${v.slice(-4)}` : "••••";
}

async function getSettingValue(ctx: Ctx, key: string): Promise<string | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key));
  const raw = rows[0]?.value ?? null;
  return raw == null ? null : decryptSetting(ctx, key, raw);
}

async function setSettingValue(ctx: Ctx, key: string, value: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  const stored = await encryptSetting(ctx, key, value);
  await db
    .insert(schema.settings)
    .values({ key, value: stored })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value: stored } });
}

async function deleteSettingValue(ctx: Ctx, key: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db.delete(schema.settings).where(eq(schema.settings.key, key));
}

// =====================================================================
// Accounts (email/password + social sign-in)
// Passwords are stored ONLY as PBKDF2-SHA256 hashes (100k iterations,
// per-user random salt). Session tokens are random; only their SHA-256
// hash is stored. Nothing here ever logs or returns a password or token
// hash.
// =====================================================================
function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}
function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations: 100_000, hash: "SHA-256" }, key, 256);
  return `pbkdf2$100000$${bytesToB64(salt)}$${bytesToB64(new Uint8Array(bits))}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;
  try {
    const salt = b64ToBytes(parts[2] ?? "");
    const expected = b64ToBytes(parts[3] ?? "");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations, hash: "SHA-256" }, key, expected.length * 8);
    const actual = new Uint8Array(bits);
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
    return diff === 0;
  } catch {
    return false;
  }
}
type AccountUser = { id: number; name: string; email: string; provider: string };
const accountUserSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  provider: z.string(),
});
const authResultSchema = z.object({
  ok: z.boolean(),
  error: z.string().nullable(),
  token: z.string().nullable(),
  user: accountUserSchema.nullable(),
});
type AuthResult = z.infer<typeof authResultSchema>;
const authFail = (error: string): AuthResult => ({ ok: false, error, token: null, user: null });
function toAccountUser(row: typeof schema.users.$inferSelect): AccountUser {
  // Facebook public_profile sign-ins may have no email: the stored
  // value is an internal identity key, never shown as an address.
  const email = row.email.startsWith("facebook:") ? "" : row.email;
  return { id: row.id, name: row.name, email, provider: row.provider };
}
async function createSession(ctx: Ctx, userId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = bytesToB64(crypto.getRandomValues(new Uint8Array(32))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const tokenHash = await sha256Hex(token);
  await db.insert(schema.authSessions).values({
    userId,
    tokenHash,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
  return token;
}
async function userForToken(ctx: Ctx, token: string): Promise<AccountUser | null> {
  if (!token || token.length < 20) return null;
  const db = ctx.db<typeof schema>();
  const tokenHash = await sha256Hex(token);
  const rows = await db.select().from(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
  const session = rows[0];
  if (!session || session.expiresAt < Date.now()) return null;
  const userRows = await db.select().from(schema.users).where(eq(schema.users.id, session.userId));
  return userRows[0] ? toAccountUser(userRows[0]) : null;
}
// =====================================================================
// Production hardening (GitHub + Vercel release)
//
// Per-user isolation: every user-owned table carries user_id (migration
// 0009; 0 = the legacy owner data created before accounts existed).
// Actions accept an optional sessionToken (the client attaches the
// signed-in session automatically). Scope rules:
//   • no/invalid token → the legacy owner scope [0, ownerId]: inside
//     Muse this artifact is private to its owner, so anonymous calls
//     are the owner. A public deployment must require a session (see
//     the Vercel package README) — the scope logic is identical there.
//   • the owner account (first registered user) → [0, ownerId], so
//     Omar's existing rows stay his whether he is signed in or not.
//   • any other signed-in account → [ownId] only: it can never read,
//     update or delete another account's rows.
// Per-user settings documents (profile, budget, household) use the
// legacy keys for the owner scope and `u:<id>:<key>` for other users;
// server-global settings (AI keys, OAuth client IDs, FX cache, usage)
// stay global and are owner-managed.
// =====================================================================
const optSessionToken = z.string().max(300).optional();

type Scope = {
  user: AccountUser | null;
  isOwner: boolean;
  visible: number[];
  writeId: number;
  profileKey: string;
  budgetKey: string;
  householdKey: string;
  referralKey: string;
};

async function firstUserId(ctx: Ctx): Promise<number | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.users).orderBy(asc(schema.users.id)).limit(1);
  return rows[0]?.id ?? null;
}

// Env-gated hard auth: OWLGET_REQUIRE_AUTH=1 (Vercel env) makes
// anonymous != owner — every scoped action then needs a valid session
// (register/sign-in/OAuth/legal/waitlist-count actions stay open; the
// first registered account is the owner). Default off preserves the
// live guest/private-artifact behaviour exactly, so flipping it is an
// explicit deployment decision, never a surprise lockout. Only
// getAccessInfo/getAlertSetup pass allowAnonymous, and they then see
// an empty scope (signedIn/isOwner false, zero subscriptions).
async function requireAuthEnabled(ctx: Ctx): Promise<boolean> {
  return (await envValue(ctx, "OWLGET_REQUIRE_AUTH")) === "1";
}
async function resolveScope(ctx: Ctx, token?: string | null, opts?: { allowAnonymous?: boolean }): Promise<Scope> {
  const ownerId = await firstUserId(ctx);
  const user = token ? await userForToken(ctx, token) : null;
  const hardAuth = await requireAuthEnabled(ctx);
  if (hardAuth && !user && !opts?.allowAnonymous) {
    throw new Error("Please sign in to use Owlget on this deployment.");
  }
  // Signed-out is NEVER the owner (2026-12-20 A-Z: seeded/test data
  // showed to every signed-out visitor because anonymous mapped to
  // the legacy owner scope). Anonymous sees an empty scope and a
  // guest profile key that is never written with owner data; writes
  // that need an account fail in requireSignedIn below. The owner
  // account (first registered) keeps [0, ownerId] so legacy rows
  // stay theirs once signed in.
  const isOwner = user != null && (ownerId == null || user.id === ownerId);
  const visible = !user ? [] : isOwner ? [...new Set([0, ...(ownerId != null ? [ownerId] : [])])] : [user.id];
  const own = user != null && !isOwner;
  return {
    user,
    isOwner,
    visible,
    writeId: user ? user.id : 0,
    profileKey: !user ? "guest:profile_json" : own ? `u:${user.id}:profile_json` : "profile_json",
    budgetKey: !user ? "guest:monthly_budget_cents" : own ? `u:${user.id}:monthly_budget_cents` : "monthly_budget_cents",
    householdKey: !user ? "guest:household_json" : own ? `u:${user.id}:household_json` : "household_json",
    referralKey: !user ? "guest:referral_code" : own ? `u:${user.id}:referral_code` : "referral_code",
  };
}

// Owner gate for destructive / key-management / export / roadmap
// actions: a signed-in NON-owner account is rejected. Anonymous calls
// are the artifact owner in this private deployment (see header note).
async function requireOwner(ctx: Ctx, token?: string | null): Promise<Scope> {
  const scope = await resolveScope(ctx, token);
  if (!scope.user || !scope.isOwner) {
    throw new Error("Owner only — this is restricted to the Owlget owner account. Sign in with the owner account to manage API keys, OAuth setup, exports and the roadmap.");
  }
  return scope;
}

// ---- Server environment keys (Vercel Environment Variables) ----
// Names only — values are read at runtime and never stored in code or
// returned in full. An env key wins over a key saved in the app, so a
// production deployment can run entirely on env vars.
// Env values are read on the host by the privileged readEnv function
// (server/src/privileged.ts) and cached for the life of this worker —
// env vars do not change at runtime. Any failure (including a runtime
// without privileged support) degrades to "no env keys", and callers
// fall back to keys saved in the app.
const ALL_ENV_NAMES = [
  "GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_TTS_API_KEY", "GOOGLE_CLOUD_API_KEY",
  "GROQ_API_KEY", "TAVILY_API_KEY", "CARTESIA_API_KEY", "ELEVENLABS_API_KEY",
  "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "OPENROUTER_API_KEY", "DATABASE_URL", "AUTH_SECRET",
  "GOOGLE_OAUTH_CLIENT_ID", "FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET", "APPLE_CLIENT_ID",
  "STRIPE_SECRET_KEY", "STRIPE_PUBLISHABLE_KEY", "STRIPE_PRICE_ID",
  "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "RESEND_API_KEY", "RESEND_FROM", "APP_URL",
  "AWIN_PUBLISHER_ID", "AWIN_FEED_API_KEY",
  "EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET", "EBAY_RUNAME", "EBAY_CAMPAIGN_ID",
  "OWLGET_REQUIRE_AUTH", "OWLGET_SETTINGS_KEY",
];
let envCache: Record<string, string | null> | null = null;
// Test-only: env is static in production; tests flip OWLGET_REQUIRE_AUTH.
export function __resetEnvCacheForTests(): void { envCache = null; }
async function loadEnv(ctx: Ctx): Promise<Record<string, string | null>> {
  if (envCache) return envCache;
  try {
    const res = await ctx.executePrivileged(privileged.readEnv, { names: ALL_ENV_NAMES });
    envCache = res.values;
  } catch {
    envCache = {};
  }
  return envCache;
}
async function envValue(ctx: Ctx, name: string): Promise<string | null> {
  const env = await loadEnv(ctx);
  return env[name] ?? null;
}
const ENV_KEY_NAMES: Record<AiProviderId, string[]> = {
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  google_tts: ["GOOGLE_TTS_API_KEY", "GOOGLE_CLOUD_API_KEY"],
  groq: ["GROQ_API_KEY"],
  tavily: ["TAVILY_API_KEY"],
  cartesia: ["CARTESIA_API_KEY"],
  elevenlabs: ["ELEVENLABS_API_KEY"],
  cloudflare: ["CLOUDFLARE_API_TOKEN"],
  openrouter: ["OPENROUTER_API_KEY"],
};
async function envAiKey(ctx: Ctx, provider: AiProviderId): Promise<string | null> {
  for (const name of ENV_KEY_NAMES[provider]) {
    const v = await envValue(ctx, name);
    if (v && v.length >= 8) return v;
  }
  return null;
}

// ---- Rate limits (free-tier protection) ----
// Simple in-memory sliding windows per action bucket. On a public
// deployment these complement the monthly AI usage caps below.
const rateBuckets = new Map<string, number[]>();
function rateLimit(bucket: string, max: number, windowMs: number, caller = "anon"): void {
  // Per-caller window plus a generous global ceiling: one caller can
  // no longer lock every other user out of sign-in/search/chat.
  const now = Date.now();
  for (const [key, cap] of [[`${bucket}:${caller}`, max], [`${bucket}:*`, max * 20]] as const) {
    const arr = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (arr.length >= cap) {
      rateBuckets.set(key, arr);
      throw new Error("Too many requests in a short time — Owlget's free-tier protection paused this for a moment. Please wait a minute and try again.");
    }
    arr.push(now);
    rateBuckets.set(key, arr);
  }
}

// ---- Price sanity ----
// Saved reports and live results must never show a misprice: a price
// far outside its product category's plausible band (a €18 Sony XM5, a
// €35 PlayStation 5, a €2,808 home espresso machine) is a parsing
// error or a wrong-product page, not a deal. Bands are deliberately
// wide; the median rule then drops outliers versus the other verified
// offers for the same product. The swipe deck reads through toDeal(),
// so purged prices never reach it either.
type PriceBand = { floorCents: number; ceilCents: number };
const PRICE_BANDS: { re: RegExp; floorCents: number; ceilCents: number }[] = [
  // Cars first: a car report's query (and a tracked car's wishlist
  // name) names the make, and real car prices run from a few hundred
  // euros to well past €100k — the generic €20,000 ceiling would
  // purge legitimate listings. Deliberately wide, like every band.
  { re: /\b(volkswagen|vw|bmw|mercedes(?:-benz)?|audi|opel|ford|toyota|honda|nissan|renault|peugeot|citro[eë]n|fiat|skoda|škoda|seat|cupra|hyundai|kia|mazda|volvo|tesla|porsche|ferrari|lamborghini|maserati|bentley|rolls-royce|land rover|range rover|jaguar|mini|smart|dacia|suzuki|mitsubishi|subaru|lexus|alfa romeo|jeep|chrysler|chevrolet|dodge|ram|cadillac|gmc|rivian|lucid|polestar|mg|byd|nio|xpeng|gebrauchtwagen|used car)\b/i, floorCents: 30000, ceilCents: 50000000 },
  { re: /playstation\s*5|ps5|playstation5/, floorCents: 28000, ceilCents: 130000 },
  { re: /xbox series x/, floorCents: 28000, ceilCents: 120000 },
  { re: /nintendo switch 2/, floorCents: 25000, ceilCents: 90000 },
  { re: /iphone/, floorCents: 28000, ceilCents: 220000 },
  { re: /macbook/, floorCents: 50000, ceilCents: 450000 },
  { re: /galaxy s\d|pixel \d/, floorCents: 20000, ceilCents: 180000 },
  { re: /wh-?1000xm\d|wf-?1000xm\d|quietcomfort|airpods max|momentum 4|px7|px8/, floorCents: 11000, ceilCents: 90000 },
  { re: /magnifica|espresso|siebträger|delonghi|de'longhi|jura|saeco|sage|breville/, floorCents: 6000, ceilCents: 250000 },
  { re: /dyson/, floorCents: 12000, ceilCents: 120000 },
  { re: /laptop|notebook|ultrabook/, floorCents: 18000, ceilCents: 400000 },
  { re: /headphones|kopfhörer|earbuds|in-ear|airpods/, floorCents: 1500, ceilCents: 90000 },
  { re: /\btv\b|fernseher|oled|qled|smart tv/, floorCents: 12000, ceilCents: 400000 },
  { re: /camera|kamera|mirrorless|gopro/, floorCents: 6000, ceilCents: 400000 },
  { re: /console|konsole/, floorCents: 12000, ceilCents: 130000 },
  { re: /sneaker|shoes|schuhe|trainer/, floorCents: 2000, ceilCents: 60000 },
  { re: /watch|uhr|smartwatch/, floorCents: 2500, ceilCents: 150000 },
  { re: /lego/, floorCents: 400, ceilCents: 120000 },
];
function priceBandFor(product: string): PriceBand {
  const q = product.toLowerCase();
  for (const b of PRICE_BANDS) if (b.re.test(q)) return { floorCents: b.floorCents, ceilCents: b.ceilCents };
  return { floorCents: 500, ceilCents: 2_000_000 };
}
function isPlausiblePrice(product: string, cents: number): boolean {
  const band = priceBandFor(product);
  return cents >= band.floorCents && cents <= band.ceilCents;
}
function sanitizePriceOffers(product: string, offers: Offer[]): { offers: Offer[]; removed: number } {
  const band = priceBandFor(product);
  let kept = offers.filter((o) => o.priceCents >= band.floorCents && o.priceCents <= band.ceilCents);
  let removed = offers.length - kept.length;
  // Car reports legitimately span two orders of magnitude (a 2012
  // runabout and a 2023 example of the same model are both real
  // listings), so the median-outlier rule — built for one product at
  // one price — must not purge the cheap end of a car report.
  const isCarReport = kept.some((o) => o.carYear != null || o.carKm != null || o.carFuel != null);
  if (!isCarReport && kept.length >= 3) {
    const sorted = [...kept].map((o) => o.priceCents).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)]!;
    const inBand = kept.filter((o) => o.priceCents >= median * 0.45 && o.priceCents <= median * 2.6);
    if (inBand.length >= 2) {
      removed += kept.length - inBand.length;
      kept = inBand;
    }
  }
  kept = [...kept].sort((a, b) => (a.totalCents || a.priceCents) - (b.totalCents || b.priceCents));
  return { offers: kept, removed };
}

// Automatic misprice cleanup: rewrites the caller's saved deal reports
// in place, permanently removing implausible offers, and clears
// implausible stored wishlist prices. Runs automatically whenever
// deals or the wishlist are listed (so no manual "clean up" tap is
// ever needed) and from the owner-facing purge action, which reports
// the counts. Idempotent: a clean dataset is a no-op.
async function purgeImplausiblePricesForScope(
  ctx: Ctx,
  scope: Scope,
): Promise<{ reportsScanned: number; reportsFixed: number; offersRemoved: number; wishlistCleared: number }> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible));
  let reportsFixed = 0;
  let offersRemoved = 0;
  for (const row of rows) {
    let offers: Offer[] = [];
    try {
      const parsed = JSON.parse(row.offersJson) as unknown;
      const checked = z.array(offerSchema).safeParse(parsed);
      if (checked.success) offers = checked.data;
    } catch { offers = []; }
    if (offers.length === 0) continue;
    const sanity = sanitizePriceOffers(row.query, offers);
    if (sanity.removed > 0) {
      offersRemoved += sanity.removed;
      reportsFixed += 1;
      await db
        .update(schema.dealRequests)
        .set({
          offersJson: JSON.stringify(sanity.offers),
          bestPriceCents: bestPriceOfOffers(sanity.offers, row.query),
          ...(sanity.offers.length === 0
            ? {
                verdict: "The prices saved with this report were removed as implausible misprices (they were far outside this product's real price range). Search again for current, verified prices.",
                negotiationDraft: null,
              }
            : {}),
        })
        .where(and(eq(schema.dealRequests.id, row.id), inArray(schema.dealRequests.userId, scope.visible)));
    }
  }
  const wish = await db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible));
  let wishlistCleared = 0;
  for (const w of wish) {
    if (w.currentPriceCents != null && !isPlausiblePrice(w.name, w.currentPriceCents)) {
      wishlistCleared += 1;
      await db
        .update(schema.wishlistItems)
        .set({ currentPriceCents: null })
        .where(and(eq(schema.wishlistItems.id, w.id), inArray(schema.wishlistItems.userId, scope.visible)));
    }
  }
  if (reportsFixed > 0 || wishlistCleared > 0) ctx.invalidateQueries();
  return { reportsScanned: rows.length, reportsFixed, offersRemoved, wishlistCleared };
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const b64 = part.replaceAll("-", "+").replaceAll("_", "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function getAiKey(ctx: Ctx, provider: AiProviderId): Promise<string | null> {
  // Production deployments provide keys as server environment
  // variables (GEMINI_API_KEY, TAVILY_API_KEY, GROQ_API_KEY,
  // CARTESIA_API_KEY, ELEVENLABS_API_KEY — see .env.example in the
  // Vercel package); an env key wins over one saved in the app.
  const fromEnv = await envAiKey(ctx, provider);
  if (fromEnv) return fromEnv;
  const v = await getSettingValue(ctx, `ai_key_${provider}`);
  return v && v.trim().length >= 8 ? v.trim() : null;
}

async function getAiUsage(ctx: Ctx): Promise<AiUsage> {
  const empty: AiUsage = {
    month: currentMonth(),
    chatRequests: 0,
    searches: 0,
    voiceChars: 0,
    voiceGenerations: 0,
    cartesiaChars: 0,
    elevenChars: 0,
    transcriptionSeconds: 0,
    day: currentDay(),
    dayChatRequests: 0,
    daySearches: 0,
    dayVoiceGenerations: 0,
  };
  const raw = await getSettingValue(ctx, "ai_usage_json");
  if (!raw) return empty;
  try {
    const p = JSON.parse(raw) as Partial<AiUsage>;
    if (p.month !== currentMonth()) return empty;
    const sameDay = p.day === currentDay();
    return {
      month: currentMonth(),
      chatRequests: typeof p.chatRequests === "number" ? p.chatRequests : 0,
      searches: typeof p.searches === "number" ? p.searches : 0,
      voiceChars: typeof p.voiceChars === "number" ? p.voiceChars : 0,
      voiceGenerations: typeof p.voiceGenerations === "number" ? p.voiceGenerations : 0,
      cartesiaChars: typeof (p as Record<string, unknown>).cartesiaChars === "number" ? (p as { cartesiaChars: number }).cartesiaChars : 0,
      elevenChars: typeof (p as Record<string, unknown>).elevenChars === "number" ? (p as { elevenChars: number }).elevenChars : 0,
      transcriptionSeconds:
        typeof p.transcriptionSeconds === "number" ? p.transcriptionSeconds : 0,
      day: currentDay(),
      dayChatRequests: sameDay && typeof p.dayChatRequests === "number" ? p.dayChatRequests : 0,
      daySearches: sameDay && typeof p.daySearches === "number" ? p.daySearches : 0,
      dayVoiceGenerations:
        sameDay && typeof p.dayVoiceGenerations === "number" ? p.dayVoiceGenerations : 0,
    };
  } catch {
    return empty;
  }
}

let bumpAiUsageChain: Promise<unknown> = Promise.resolve();
function bumpAiUsage(ctx: Ctx, patch: Partial<Omit<AiUsage, "month" | "day">>): Promise<AiUsage> {
  // Serialised: parallel Tavily/LLM calls each bump usage with a
  // read-modify-write; unserialised they lose increments.
  const run = bumpAiUsageChain.then(() => bumpAiUsageInner(ctx, patch));
  bumpAiUsageChain = run.catch(() => undefined);
  return run;
}
async function bumpAiUsageInner(
  ctx: Ctx,
  patch: Partial<Omit<AiUsage, "month" | "day">>,
): Promise<AiUsage> {
  const u = await getAiUsage(ctx);
  const next: AiUsage = {
    ...u,
    chatRequests: u.chatRequests + (patch.chatRequests ?? 0),
    searches: u.searches + (patch.searches ?? 0),
    voiceChars: u.voiceChars + (patch.voiceChars ?? 0),
    voiceGenerations: u.voiceGenerations + (patch.voiceGenerations ?? 0),
    cartesiaChars: u.cartesiaChars + ((patch as Record<string, number>).cartesiaChars ?? 0),
    elevenChars: u.elevenChars + ((patch as Record<string, number>).elevenChars ?? 0),
    transcriptionSeconds: u.transcriptionSeconds + (patch.transcriptionSeconds ?? 0),
    dayChatRequests: u.dayChatRequests + (patch.chatRequests ?? 0),
    daySearches: u.daySearches + (patch.searches ?? 0),
    // The daily voice cap belongs to the free Gemini voice ONLY.
    // Cartesia/ElevenLabs generations have their own allowances and
    // must never eat the Gemini budget — otherwise a day of premium
    // speech silently blocks the free fallback voice too.
    dayVoiceGenerations: u.dayVoiceGenerations + (patch.voiceGenerations ?? 0),
  };
  await setSettingValue(ctx, "ai_usage_json", JSON.stringify(next));
  return next;
}

function parseJsonLoose(text: string): unknown {
  const cleaned = text
    .replace(/```(?:json)?/gi, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

// One Gemini Flash call. Returns the model's text, or throws on any
// provider error so the caller can fall back.
async function geminiText(
  ctx: Ctx,
  apiKey: string,
  prompt: string,
  image?: { dataBase64: string; mimeType: string },
): Promise<string> {
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  if (image) {
    parts.push({
      inline_data: { mime_type: image.mimeType, data: image.dataBase64 },
    });
  }
  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({ contents: [{ parts }] }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!res.ok) throw new Error(`Gemini request failed (${res.status}).`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty reply.");
  await bumpAiUsage(ctx, { chatRequests: 1 });
  return text;
}

// One Groq chat call (fallback brain). Throws on provider errors.
async function groqText(ctx: Ctx, apiKey: string, prompt: string): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Groq request failed (${res.status}).`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Groq returned an empty reply.");
  await bumpAiUsage(ctx, { chatRequests: 1 });
  return text;
}

// ---- OpenRouter (third brain): one key, many free models ----
// The free model list is read LIVE from OpenRouter's models API and
// filtered to the `:free` variants — model IDs are never hardcoded,
// so a retired free model can never break the chain: the list is
// re-read (cached 30 min per worker) and the first answering model
// serves. Throws on provider errors so the chain can fall through.
let openRouterFreeModels: { at: number; ids: string[] } | null = null;
async function openRouterFreeModelIds(apiKey: string): Promise<string[]> {
  if (openRouterFreeModels && Date.now() - openRouterFreeModels.at < 30 * 60_000) {
    return openRouterFreeModels.ids;
  }
  const res = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) throw new Error(`OpenRouter model list failed (${res.status}).`);
  const data = (await res.json()) as {
    data?: { id?: string; pricing?: { prompt?: string; completion?: string } }[];
  };
  const ids = (data.data ?? [])
    .filter((m) => typeof m.id === "string" && (m.id.endsWith(":free") || (m.pricing?.prompt === "0" && m.pricing?.completion === "0")))
    .map((m) => m.id as string);
  if (ids.length === 0) throw new Error("OpenRouter currently lists no free models.");
  openRouterFreeModels = { at: Date.now(), ids };
  return ids;
}

async function openRouterText(ctx: Ctx, apiKey: string, prompt: string): Promise<string> {
  const ids = await openRouterFreeModelIds(apiKey);
  let lastError: unknown = null;
  // Try the first few free models in the live list order — one busy
  // or rate-limited free model must not stall the chain.
  for (const model of ids.slice(0, 3)) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`OpenRouter request failed (${res.status}).`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error("OpenRouter returned an empty reply.");
      await bumpAiUsage(ctx, { chatRequests: 1 });
      return text;
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("OpenRouter request failed.");
}

// ---- Cloudflare Workers AI (fourth brain / backup) ----
// Credentials: env CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN, or
// one saved key pasted as "accountId:apiToken" (the format the
// connections page has always used). Returns null when not set up.
async function cloudflareCreds(ctx: Ctx): Promise<{ accountId: string; token: string } | null> {
  const envToken = await envValue(ctx, "CLOUDFLARE_API_TOKEN");
  const envAccount = await envValue(ctx, "CLOUDFLARE_ACCOUNT_ID");
  if (envToken && envAccount) return { accountId: envAccount, token: envToken };
  const saved = await getAiKey(ctx, "cloudflare");
  if (saved) {
    const idx = saved.indexOf(":");
    if (idx > 0) return { accountId: saved.slice(0, idx).trim(), token: saved.slice(idx + 1).trim() };
  }
  return null;
}

async function cloudflareText(ctx: Ctx, creds: { accountId: string; token: string }, prompt: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${creds.accountId}/ai/run/@cf/meta/llama-3.1-8b-instruct`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${creds.token}` },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
        signal: ctrl.signal,
      },
    );
    if (!res.ok) throw new Error(`Cloudflare Workers AI request failed (${res.status}).`);
    const data = (await res.json()) as { result?: { response?: string } };
    const text = data.result?.response?.trim();
    if (!text) throw new Error("Cloudflare Workers AI returned an empty reply.");
    await bumpAiUsage(ctx, { chatRequests: 1 });
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// ---- The AI router: ONE fallback chain for every brain call ----
// Order: Gemini (primary) → Groq (fast) → OpenRouter :free →
// Cloudflare Workers AI (backup) → null, and the caller then uses
// the built-in inference path. A provider is attempted only when it
// is connected; a failure falls through to the next one, never
// sideways. `simulateFail` exists for the owner's router test: named
// providers throw a mock failure instead of making a real call, so
// the exact production chain logic is exercised end to end.
type AiBrainId = "gemini" | "groq" | "openrouter" | "cloudflare";
const AI_CHAIN_ORDER: AiBrainId[] = ["gemini", "groq", "openrouter", "cloudflare"];
type AiChainStep = { provider: AiBrainId; state: "served" | "failed" | "simulated_failure" | "simulated_served" | "not_connected" };
async function aiChainText(
  ctx: Ctx,
  prompt: string,
  opts?: { simulateFail?: AiBrainId[]; simulateOk?: AiBrainId[]; trace?: AiChainStep[] },
): Promise<{ text: string; provider: AiBrainId } | null> {
  const usage = await getAiUsage(ctx);
  if (usage.chatRequests >= AI_LIMITS.chatRequests || usage.dayChatRequests >= AI_DAILY_CAPS.chatRequests) return null;
  const failSet = new Set(opts?.simulateFail ?? []);
  const okSet = new Set(opts?.simulateOk ?? []);
  // A provider is attempted only when connected (key/credentials
  // present) — a disconnected provider can neither fail nor serve,
  // in tests exactly as in production. `simulateOk` (router test
  // only) makes a CONNECTED provider answer with a mock reply, so
  // the chain order can be proven deterministically even where real
  // provider calls are unavailable (e.g. this sandbox).
  const call = async (id: AiBrainId): Promise<{ text: string; mocked: boolean } | null> => {
    if (id === "gemini") {
      const key = await getAiKey(ctx, "gemini");
      if (!key) return null;
      if (failSet.has(id)) throw new Error("Simulated Gemini failure (router test).");
      if (okSet.has(id)) return { text: "router-ok", mocked: true };
      return { text: await geminiText(ctx, key, prompt), mocked: false };
    }
    if (id === "groq") {
      const key = await getAiKey(ctx, "groq");
      if (!key) return null;
      if (failSet.has(id)) throw new Error("Simulated Groq failure (router test).");
      if (okSet.has(id)) return { text: "router-ok", mocked: true };
      return { text: await groqText(ctx, key, prompt), mocked: false };
    }
    if (id === "openrouter") {
      const key = await getAiKey(ctx, "openrouter");
      if (!key) return null;
      if (failSet.has(id)) throw new Error("Simulated OpenRouter failure (router test).");
      if (okSet.has(id)) return { text: "router-ok", mocked: true };
      return { text: await openRouterText(ctx, key, prompt), mocked: false };
    }
    const creds = await cloudflareCreds(ctx);
    if (!creds) return null;
    if (failSet.has(id)) throw new Error("Simulated Cloudflare failure (router test).");
    if (okSet.has(id)) return { text: "router-ok", mocked: true };
    return { text: await cloudflareText(ctx, creds, prompt), mocked: false };
  };
  for (const id of AI_CHAIN_ORDER) {
    let out: { text: string; mocked: boolean } | null;
    try {
      out = await call(id);
    } catch {
      opts?.trace?.push({ provider: id, state: failSet.has(id) ? "simulated_failure" : "failed" });
      continue;
    }
    if (out == null) {
      opts?.trace?.push({ provider: id, state: "not_connected" });
      continue;
    }
    opts?.trace?.push({ provider: id, state: out.mocked ? "simulated_served" : "served" });
    return { text: out.text, provider: id };
  }
  return null;
}

// Structured JSON from the best connected brain, via the router
// chain. Returns null when no provider is connected or all fail, so
// the caller uses the built-in inference path. Only the task prompt
// is sent — never payment details or profile data.
async function providerJson(ctx: Ctx, prompt: string): Promise<unknown> {
  const out = await aiChainText(ctx, prompt);
  return out ? parseJsonLoose(out.text) : null;
}

// Plain text from the best connected brain (negotiation drafts etc.).
async function providerText(ctx: Ctx, prompt: string): Promise<string | null> {
  const out = await aiChainText(ctx, prompt);
  return out?.text ?? null;
}

// Race a best-effort enrichment call against a deadline: the caller
// already has a deterministic result, so a slow provider must never
// hold the whole search hostage.
export function withDeadline<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    p.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

// In-memory cache of synthesised speech for repeated phrases (per
// server process; the client caches too). Keyed by provider +
// text + language + speed so a cached phrase is reused instead of
// spending another free generation.
const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
function ttsCacheKey(provider: string, text: string, lang: string, rate: number): string {
  let h = 0;
  const s = `${provider}|${lang}|${rate.toFixed(2)}|${text}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${provider}:${lang}:${rate.toFixed(2)}:${h}:${s.length}`;
}

// Gemini TTS returns raw PCM (16-bit, mono, 24 kHz). Browsers can't
// play raw PCM from a data URL, so wrap it in a WAV header.
function pcmBase64ToWavBase64(pcmBase64: string, sampleRate = 24000): string {
  const pcm = Buffer.from(pcmBase64, "base64");
  // Already a WAV file (newer models return one) — pass through.
  if (pcm.length > 12 && pcm.toString("ascii", 0, 4) === "RIFF") return pcmBase64;
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * 2;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]).toString("base64");
}

// Voice-failure notes. Omar's rule: Owlget's voice is its ONE AI voice —
// if it cannot speak, it stays silent and says so honestly with a
// retry, and NEVER substitutes the device/system voice. These notes
// are the only failure copy the voice path returns.
const VOICE_FAIL_NOTE: Record<UiLang, (kind: "noKey" | "limit" | "busy" | "rejected" | "failed", limit?: string) => string> = {
  en: (k, limit) =>
    k === "noKey"
      ? "Owlget's voice needs your free Gemini key — connect it under AI connections. Nothing was spoken."
      : k === "limit"
        ? `Today's free voice limit is reached${limit ? ` (${limit} spoken replies)` : ""} — Owlget stayed silent rather than use a different voice. It resets tomorrow.`
        : k === "busy"
          ? "Owlget's voice is busy on the free tier right now — nothing was spoken. Tap retry in a moment."
          : k === "rejected"
            ? "Owlget's voice was rejected — check your Gemini key under AI connections. Nothing was spoken."
            : "Owlget's voice didn't answer — nothing was spoken. Tap retry.",
  de: (k, limit) =>
    k === "noKey"
      ? "Owlgets Stimme braucht Ihren kostenlosen Gemini-Schlüssel — verbinden Sie ihn unter KI-Verbindungen. Es wurde nichts gesprochen."
      : k === "limit"
        ? `Das kostenlose Stimm-Limit für heute ist erreicht${limit ? ` (${limit} gesprochene Antworten)` : ""} — Owlget blieb stumm, statt eine andere Stimme zu nutzen. Morgen wird es zurückgesetzt.`
        : k === "busy"
          ? "Owlgets Stimme ist im kostenlosen Tarif gerade ausgelastet — es wurde nichts gesprochen. Tippen Sie gleich auf Wiederholen."
          : k === "rejected"
            ? "Owlgets Stimme wurde abgelehnt — prüfen Sie Ihren Gemini-Schlüssel unter KI-Verbindungen. Es wurde nichts gesprochen."
            : "Owlgets Stimme hat nicht geantwortet — es wurde nichts gesprochen. Tippen Sie auf Wiederholen.",
  es: (k, limit) =>
    k === "noKey"
      ? "La voz de Owlget necesita tu clave gratuita de Gemini — conéctala en Conexiones de IA. No se habló nada."
      : k === "limit"
        ? `Se alcanzó el límite gratuito de voz de hoy${limit ? ` (${limit} respuestas habladas)` : ""} — Owlget guardó silencio en lugar de usar otra voz. Se restablece mañana.`
        : k === "busy"
          ? "La voz de Owlget está ocupada en el nivel gratuito — no se habló nada. Toca reintentar en un momento."
          : k === "rejected"
            ? "La voz de Owlget fue rechazada — revisa tu clave de Gemini en Conexiones de IA. No se habló nada."
            : "La voz de Owlget no respondió — no se habló nada. Toca reintentar.",
  fr: (k, limit) =>
    k === "noKey"
      ? "La voix de Owlget a besoin de votre clé Gemini gratuite — connectez-la dans Connexions IA. Rien n'a été lu."
      : k === "limit"
        ? `La limite vocale gratuite du jour est atteinte${limit ? ` (${limit} réponses lues)` : ""} — Owlget est resté silencieux plutôt que d'utiliser une autre voix. Réinitialisation demain.`
        : k === "busy"
          ? "La voix de Owlget est occupée sur le niveau gratuit — rien n'a été lu. Touchez Réessayer dans un instant."
          : k === "rejected"
            ? "La voix de Owlget a été rejetée — vérifiez votre clé Gemini dans Connexions IA. Rien n'a été lu."
            : "La voix de Owlget n'a pas répondu — rien n'a été lu. Touchez Réessayer.",
  it: (k, limit) =>
    k === "noKey"
      ? "La voce di Owlget ha bisogno della tua chiave Gemini gratuita — collegala in Connessioni IA. Non è stato letto nulla."
      : k === "limit"
        ? `Limite vocale gratuito di oggi raggiunto${limit ? ` (${limit} risposte lette)` : ""} — Owlget è rimasto in silenzio invece di usare un'altra voce. Si resetta domani.`
        : k === "busy"
          ? "La voce di Owlget è occupata nel piano gratuito — non è stato letto nulla. Tocca Riprova tra poco."
          : k === "rejected"
            ? "La voce di Owlget è stata rifiutata — controlla la chiave Gemini in Connessioni IA. Non è stato letto nulla."
            : "La voce di Owlget non ha risposto — non è stato letto nulla. Tocca Riprova.",
  nl: (k, limit) =>
    k === "noKey"
      ? "Owlget's stem heeft je gratis Gemini-sleutel nodig — verbind hem bij AI-verbindingen. Er is niets uitgesproken."
      : k === "limit"
        ? `De gratis stemlimiet van vandaag is bereikt${limit ? ` (${limit} gesproken antwoorden)` : ""} — Owlget bleef stil in plaats van een andere stem te gebruiken. Morgen wordt hij gereset.`
        : k === "busy"
          ? "Owlget's stem is nu druk op de gratis laag — er is niets uitgesproken. Tik zo op Opnieuw."
          : k === "rejected"
            ? "Owlget's stem is geweigerd — controleer je Gemini-sleutel bij AI-verbindingen. Er is niets uitgesproken."
            : "Owlget's stem antwoordde niet — er is niets uitgesproken. Tik op Opnieuw.",
  pl: (k, limit) =>
    k === "noKey"
      ? "Głos Owlget potrzebuje Twojego darmowego klucza Gemini — połącz go w Połączeniach IA. Nic nie zostało wypowiedziane."
      : k === "limit"
        ? `Dzisiejszy darmowy limit głosu został osiągnięty${limit ? ` (${limit} odpowiedzi głosowych)` : ""} — Owlget milczał, zamiast użyć innego głosu. Reset jutro.`
        : k === "busy"
          ? "Głos Owlget jest teraz zajęty w darmowej warstwie — nic nie zostało wypowiedziane. Dotknij Ponów za chwilę."
          : k === "rejected"
            ? "Głos Owlget został odrzucony — sprawdź klucz Gemini w Połączeniach IA. Nic nie zostało wypowiedziane."
            : "Głos Owlget nie odpowiedział — nic nie zostało wypowiedziane. Dotknij Ponów.",
  tr: (k, limit) =>
    k === "noKey"
      ? "Owlget'nun sesi ücretsiz Gemini anahtarınızı gerektiriyor — AI bağlantılarından bağlayın. Hiçbir şey konuşulmadı."
      : k === "limit"
        ? `Bugünkü ücretsiz ses sınırına ulaşıldı${limit ? ` (${limit} sesli yanıt)` : ""} — Owlget başka bir ses kullanmak yerine sessiz kaldı. Yarın sıfırlanır.`
        : k === "busy"
          ? "Owlget'nun sesi ücretsiz katmanda şu an meşgul — hiçbir şey konuşulmadı. Birazdan tekrar deneyin."
          : k === "rejected"
            ? "Owlget'nun sesi reddedildi — Gemini anahtarınızı AI bağlantılarından kontrol edin. Hiçbir şey konuşulmadı."
            : "Owlget'nun sesi yanıt vermedi — hiçbir şey konuşulmadı. Tekrar deneye dokunun.",
};

// One Gemini Flash TTS generation on the Gemini API free tier — the
// SAME key as the chat brain, no Google Cloud billing account. One
// warm voice (Sulafat = Warm) with a plain-language style direction.
// Throws on any provider error so the caller can fall back.
//
// SPEED: the model that answered last time is tried first (module
// memory), every attempt has a hard 6s timeout, and a failed first
// model falls through to the second one — so one bad model can never
// stall speech for long, and the common path is a single request.

// ---- Owlget's ONE voice: locked voice IDs, one persona ----
// The "voice changed to a different woman mid-conversation" bug: the
// old chain silently fell through to the NEXT provider whenever the
// primary hiccuped, and every provider has a different persona — so
// one reply could start as Cartesia's Katie and continue as
// ElevenLabs' Rachel or Gemini's Sulafat. The fix is a hard lock:
// the voice chain has EXACTLY three providers, in this priority —
// Cartesia (locked) → ElevenLabs (locked) → Gemini (locked) — each
// with exactly ONE fixed voice ID (below, never rotated, never
// per-language). Google Chirp is NOT part of the voice chain at all
// (it was a fourth persona hiding behind an "optional upgrade" key).
// `synthesizeSpeech` pins every session DETERMINISTICALLY to the
// highest-priority connected provider BEFORE the first attempt —
// never to whoever happens to answer first — and persists that pin
// server-side (settings), so the pin survives worker restarts and a
// flaky primary can never hand the conversation to a different
// persona. ONLY that provider+voice may ever speak for the session:
// a failure (timeout, abort, 402, any error) retries the SAME
// provider + SAME voice ID once, then Owlget stays silent — it
// never switches provider or persona mid-session for any reason and
// never falls back to the device voice. The pin and EVERY attempt
// are written to the voice log (provider + voice ID) for Admin, so
// the lock is provable from the log alone.
const LOCKED_VOICE_IDS = {
  cartesia: "a0e99841-438c-4a64-b679-ae501e7d6091", // Katie — friendly female
  elevenlabs: "21m00Tcm4TlvDq8ikWAM", // Rachel — warm conversational
  gemini: "Sulafat", // Sulafat — warm
} as const;
type VoiceProviderId = keyof typeof LOCKED_VOICE_IDS;
// Session pins: voiceSession id → the provider + voice ID chosen
// before the session's first attempt. Kept in worker memory as a
// fast cache AND persisted in settings (`voice_session_pins`), so a
// pin is identical on every worker and auditable after the fact.
const voiceSessionLocks = new Map<string, { provider: VoiceProviderId; voiceId: string; at: number; heard?: boolean }>();
function lockVoiceSession(session: string, provider: VoiceProviderId, voiceId: string): void {
  if (voiceSessionLocks.size > 200) {
    const oldest = voiceSessionLocks.keys().next().value;
    if (oldest) voiceSessionLocks.delete(oldest);
  }
  voiceSessionLocks.set(session, { provider, voiceId, at: Date.now() });
}
type VoicePin = { provider: VoiceProviderId; voiceId: string; at: number; heard?: boolean };
async function loadVoicePins(ctx: Ctx): Promise<Record<string, VoicePin>> {
  try {
    const raw = await getSettingValue(ctx, "voice_session_pins");
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, VoicePin> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const p = v as Partial<VoicePin> | null;
      if (p && (p.provider === "cartesia" || p.provider === "elevenlabs" || p.provider === "gemini") && typeof p.voiceId === "string") {
        out[k] = { provider: p.provider, voiceId: p.voiceId, at: typeof p.at === "number" ? p.at : 0, heard: p.heard === true };
      }
    }
    return out;
  } catch {
    return {};
  }
}
async function getVoicePin(ctx: Ctx, session: string): Promise<VoicePin | null> {
  const mem = voiceSessionLocks.get(session);
  if (mem) return mem;
  const pins = await loadVoicePins(ctx);
  const pin = pins[session];
  if (pin) {
    voiceSessionLocks.set(session, pin);
    return pin;
  }
  return null;
}
// Persist the pin BEFORE the session's first attempt. Capped at the
// 100 most recent pins so the settings row cannot grow without bound.
async function pinVoiceSession(ctx: Ctx, session: string, provider: VoiceProviderId, voiceId: string, heard = false): Promise<void> {
  lockVoiceSession(session, provider, voiceId);
  const mem = voiceSessionLocks.get(session); if (mem) mem.heard = heard;
  try {
    const pins = await loadVoicePins(ctx);
    pins[session] = { provider, voiceId, at: Date.now(), heard };
    const entries = Object.entries(pins).sort((a, b) => b[1].at - a[1].at).slice(0, 100);
    await setSettingValue(ctx, "voice_session_pins", JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // The in-memory pin still holds for this worker; persistence is
    // best-effort and must never break speech.
  }
}

// Voice error log (Admin → Voice log): the last 50 voice failures
// with provider + locked voice ID + the provider's own error text, so
// a silent reply is always explainable. Stored in settings; never
// contains key material (TTS error bodies carry none).
type VoiceLogEntry = { at: string; provider: string; voiceId: string; error: string; session: string | null };
async function logVoiceError(ctx: Ctx, entry: Omit<VoiceLogEntry, "at">): Promise<void> {
  try {
    const raw = await getSettingValue(ctx, "voice_error_log");
    let list: VoiceLogEntry[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) list = parsed as VoiceLogEntry[];
      } catch { list = []; }
    }
    list.unshift({ at: new Date().toISOString(), ...entry });
    await setSettingValue(ctx, "voice_error_log", JSON.stringify(list.slice(0, 50)));
  } catch {
    // Logging must never break speech.
  }
}

// Cartesia Sonic — top-ranked real-time voice (sub-90ms TTFA). REST
// bytes endpoint returns raw audio in one fast call; the client plays
// tiny chunks so start feels instant. Voice: the ONE locked Cartesia
// voice id (Katie) with language-matched calls.
async function cartesiaTts(apiKey: string, text: string, lang: UiLang): Promise<{ audioBase64: string; mimeType: string }> {
  const langCode = (LANG_LOCALE[lang] ?? "en-GB").slice(0, 2);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch("https://api.cartesia.ai/tts/bytes", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey, "Cartesia-Version": "2025-04-16" },
      body: JSON.stringify({
        // "sonic-2" was sunsetted by Cartesia (their API says so
        // verbatim: "Use sonic-latest instead") — pinning the dead
        // model made every spoken reply fail with HTTP 400.
        model_id: "sonic-latest",
        transcript: text,
        voice: { mode: "id", id: LOCKED_VOICE_IDS.cartesia },
        output_format: { container: "mp3", bit_rate: 64000, sample_rate: 22050 },
        language: langCode,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      // Surface the provider's own reason (truncated, no key material
      // is ever in a TTS error body) — a bare status made a wrong
      // voice/model indistinguishable from a permissions problem.
      const body = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 180);
      throw new Error(`Cartesia voice failed (${res.status})${body ? `: ${body}` : ""}.`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) throw new Error("Cartesia returned no audio.");
    return { audioBase64: buf.toString("base64"), mimeType: "audio/mpeg" };
  } finally { clearTimeout(timer); }
}
async function elevenLabsTts(apiKey: string, text: string): Promise<{ audioBase64: string; mimeType: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    // Rachel — the ONE locked ElevenLabs voice id.
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${LOCKED_VOICE_IDS.elevenlabs}?output_format=mp3_22050_32`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": apiKey, Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const body = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 180);
      throw new Error(`ElevenLabs voice failed (${res.status})${body ? `: ${body}` : ""}.`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) throw new Error("ElevenLabs returned no audio.");
    return { audioBase64: buf.toString("base64"), mimeType: "audio/mpeg" };
  } finally { clearTimeout(timer); }
}
let ttsModelPref: string | null = null;
async function geminiTts(
  apiKey: string,
  text: string,
  lang: UiLang,
): Promise<{ audioBase64: string; mimeType: string }> {
  // One consistent AI voice, ChatGPT-like in feel: warm, human and
  // conversational — the same prebuilt voice (Sulafat, "Warm") and the
  // same natural style direction for every language and every reply.
  // Owlget never substitutes the device/system voice for this voice.
  const styled = `Say this in a warm, friendly, natural and conversational tone, like a helpful human assistant chatting — clear, relaxed and human, never robotic, in ${LANG_NAME[lang]}: ${text}`;
  const all = ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"];
  const models = ttsModelPref ? [ttsModelPref, ...all.filter((m) => m !== ttsModelPref)] : all;
  let lastStatus = 0;
  let lastError: unknown = null;
  for (const model of models) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: styled }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: LOCKED_VOICE_IDS.gemini } },
              },
            },
          }),
          signal: ctrl.signal,
        },
      );
      lastStatus = res.status;
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: {
          content?: {
            parts?: { inlineData?: { data?: string; mimeType?: string } }[];
          };
        }[];
      };
      const part = data.candidates?.[0]?.content?.parts?.find((pt) => pt.inlineData?.data);
      const raw = part?.inlineData?.data;
      if (!raw) continue;
      ttsModelPref = model;
      const mime = part?.inlineData?.mimeType ?? "";
      if (mime.includes("wav")) return { audioBase64: raw, mimeType: "audio/wav" };
      const rateMatch = /rate=(\d+)/.exec(mime);
      const rate = rateMatch ? Number(rateMatch[1]) : 24000;
      return { audioBase64: pcmBase64ToWavBase64(raw, rate), mimeType: "audio/wav" };
    } catch (e) {
      lastError = e;
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  if (lastError) throw lastError instanceof Error ? lastError : new Error("Gemini voice failed.");
  throw new Error(`Gemini voice failed (${lastStatus}).`);
}

type EvidenceItem = { title: string; source: string; url: string | null; text: string; imageUrl?: string | null };
const evidenceCache = new Map<string, { at: number; items: EvidenceItem[]; sources: string[] }>();

// ---------------------------------------------------------------------
// Tavily transport — Bearer auth, keyless fallback, honest errors.
//
// ROOT CAUSE of the live "No concrete euro price" failure: every
// Tavily call sent the key as `api_key` in the JSON body. Tavily
// rejects that form now — the key must travel in the
// `Authorization: Bearer` header — so EVERY call failed, every caller
// swallowed the error, evidence came back empty, and the verdict fell
// back to the default source list. Now:
//   • the key goes in the Bearer header, never the body;
//   • when the keyed call fails on auth/quota (401/403/429) — or no
//     key is saved at all — the same call retries in Tavily's keyless
//     mode (`X-Tavily-Access-Mode: keyless`), so a dead key or a
//     burned internal usage counter can never silently zero a search;
//   • failures are RECORDED (settings `search_provider_status`,
//     surfaced by getAiConnections in Admin) instead of swallowed.
// ---------------------------------------------------------------------
let tavilyKeyRejected = false;

let searchProviderErrorRecorded = false;
async function recordSearchProviderError(ctx: Ctx, message: string | null): Promise<void> {
  // Every successful Tavily call used to write a DB clear (6 writes
  // per search). Only clear when this process recorded an error.
  if (message == null && !searchProviderErrorRecorded) return;
  searchProviderErrorRecorded = message != null;
  try {
    await setSettingValue(
      ctx,
      "search_provider_status",
      message ? JSON.stringify({ at: new Date().toISOString(), message: message.slice(0, 300) }) : "",
    );
  } catch { /* status recording is best-effort */ }
}

async function readSearchProviderNote(ctx: Ctx): Promise<string | null> {
  try {
    const raw = await getSettingValue(ctx, "search_provider_status");
    if (!raw) return null;
    const p = JSON.parse(raw) as { message?: unknown };
    return typeof p.message === "string" && p.message ? p.message : null;
  } catch {
    return null;
  }
}

async function tavilyPost(
  ctx: Ctx,
  key: string | null,
  path: "/search" | "/extract",
  body: Record<string, unknown>,
  timeoutMs = path === "/search" ? 8000 : 10000,
): Promise<Record<string, unknown>> {
  const attempt = async (mode: "keyed" | "keyless"): Promise<{ status: number; data: Record<string, unknown> | null }> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    // Keyless mode is a reduced tier: advanced search depth is a
    // keyed-plan feature, so the keyless retry asks for basic depth.
    const sendBody = mode === "keyless" && path === "/search" ? { ...body, search_depth: "basic" } : body;
    try {
      const res = await fetch(`https://api.tavily.com${path}`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          ...(mode === "keyed" && key
            ? { Authorization: `Bearer ${key}` }
            : { "X-Tavily-Access-Mode": "keyless" }),
        },
        body: JSON.stringify(sendBody),
      });
      if (!res.ok) return { status: res.status, data: null };
      return { status: res.status, data: (await res.json()) as Record<string, unknown> };
    } finally {
      clearTimeout(timer);
    }
  };
  if (key && !tavilyKeyRejected) {
    const r = await attempt("keyed");
    if (r.data) {
      await bumpAiUsage(ctx, { searches: 1 });
      await recordSearchProviderError(ctx, null);
      return r.data;
    }
    // 401/403 = bad key, 429 = rate limit, 432 = Tavily's plan-quota
    // error ("usage limit exceeded"). All four mean the KEY cannot
    // serve this call — remember it for this process, record it for
    // Admin, and fall through to keyless instead of failing.
    if (r.status === 401 || r.status === 403 || r.status === 429 || r.status === 432) {
      tavilyKeyRejected = true;
      await recordSearchProviderError(
        ctx,
        `Tavily rejected the saved key (HTTP ${r.status}) — searches are running in Tavily keyless mode until a valid key is saved.`,
      );
    } else {
      await recordSearchProviderError(ctx, `Tavily request failed (HTTP ${r.status}).`);
      throw new Error(`Tavily request failed (${r.status}).`);
    }
  }
  const k = await attempt("keyless");
  if (k.data) {
    await bumpAiUsage(ctx, { searches: 1 });
    if (!tavilyKeyRejected) await recordSearchProviderError(ctx, null);
    return k.data;
  }
  await recordSearchProviderError(
    ctx,
    `Tavily is unreachable right now (HTTP ${k.status})${key ? " and the saved key was rejected too" : ""} — deal searches are running on direct retailer-page checks only.`,
  );
  throw new Error(`Tavily request failed (${k.status}).`);
}

function imageFromMarkdown(text: string): string | null {
  const m = /!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/.exec(text) ?? /(https:\/\/[^\s"')]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"')]*)?)/i.exec(text);
  const u = m?.[1] ?? null;
  return u && !/logo|icon|sprite|favicon|placeholder/i.test(u) ? u : null;
}
async function tavilySearchOnce(ctx: Ctx, key: string | null, query: string, maxResults: number, domains?: string[]): Promise<EvidenceItem[]> {
  const data = await tavilyPost(ctx, key, "/search", {
    query,
    search_depth: "basic",
    max_results: maxResults,
    include_answer: false,
    include_images: true,
    ...(domains && domains.length > 0 ? { include_domains: domains } : {}),
  });
  const results = (data.results as { title?: string; url?: string; content?: string; images?: string[] }[] | undefined) ?? [];
  return results.map((r) => ({
    title: r.title ?? "Result",
    source: r.url ? retailerFromUrl(r.url) : "tavily",
    url: r.url ?? null,
    text: (r.content ?? "").slice(0, 1600),
    imageUrl: (r.images ?? []).find((u) => /^https:\/\//i.test(u)) ?? imageFromMarkdown(r.content ?? ""),
  }));
}

async function tavilyExtract(ctx: Ctx, key: string | null, urls: string[]): Promise<EvidenceItem[]> {
  if (urls.length === 0) return [];
  try {
    const data = await tavilyPost(ctx, key, "/extract", { urls, extract_depth: "basic", format: "text" });
    const results = (data.results as { url?: string; raw_content?: string }[] | undefined) ?? [];
    return results.filter((r) => r.raw_content).map((r) => {
      // Tavily's text format usually opens with the page's own
      // heading; use its first substantial line as the title instead
      // of a placeholder (the merge in gatherEvidence also protects
      // real search titles for the same URL).
      const firstLine = (r.raw_content ?? "")
        .split("\n")
        .map((l) => l.replace(/^#+\s*/, "").trim())
        .find((l) => l.length >= 10 && l.length <= 200 && /[A-Za-zÄÖÜäöü]/.test(l) && !isJunkScrapeTitle(l));
      return {
        title: firstLine ?? "Product page",
        source: retailerFromUrl(r.url ?? null),
        url: r.url ?? null,
        text: (r.raw_content ?? "").slice(0, 5000),
        imageUrl: imageFromMarkdown(r.raw_content ?? ""),
      };
    });
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------
// Direct retailer-page fetch — the fallback that needs no search
// provider at all. Parses the page's own structured data (JSON-LD
// Product offers, og:price meta) plus its rendered text, so an exact
// product link (Scan link) or a price-less search result still yields
// that retailer's real price and delivery when the page carries them.
// Nothing is invented: a page without a parseable price yields text
// only, and the normal price gates downstream decide.
// ---------------------------------------------------------------------
const BROWSER_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function jsonLdProduct(html: string): { name: string | null; priceCents: number | null; model: string | null; mpn: string | null; ean: string | null; image: string | null; availability: string | null } {
  let name: string | null = null;
  let priceCents: number | null = null;
  let model: string | null = null;
  let mpn: string | null = null;
  let ean: string | null = null;
  let image: string | null = null;
  let availability: string | null = null;
  const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : typeof v === "number" ? String(v) : null);
  const blocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  const walk = (v: unknown): void => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) { v.forEach(walk); return; }
    const o = v as Record<string, unknown>;
    const t = typeof o["@type"] === "string" ? (o["@type"] as string) : "";
    if (/product/i.test(t)) {
      if (typeof o.name === "string" && !name) name = o.name;
      // Identifiers exactly as the retailer/manufacturer published
      // them: model, mpn, gtin13/gtin (the EAN) — sku is a retailer
      // article number, used only as the model fallback.
      if (!model) model = str(o.model);
      if (!mpn) mpn = str(o.mpn);
      if (!ean) ean = str(o.gtin13) ?? str(o.gtin) ?? str(o.gtin14) ?? str(o.ean);
      if (!model) model = str(o.sku);
      if (!image) {
        const im = o.image as unknown;
        const first = Array.isArray(im) ? im[0] : im;
        image = typeof first === "string" ? first : first && typeof first === "object" ? str((first as Record<string, unknown>).url) : null;
      }
      const offers = o.offers as Record<string, unknown> | Record<string, unknown>[] | undefined;
      const off = Array.isArray(offers) ? offers[0] : offers;
      if (!availability && typeof off?.availability === "string") availability = off.availability;
      const p = off?.price ?? off?.lowPrice;
      if (priceCents == null && (typeof p === "number" || typeof p === "string")) {
        const n = Number(String(p).replace(/\s/g, "").replace(",", "."));
        if (Number.isFinite(n) && n >= 5 && n <= 20000) priceCents = Math.round(n * 100);
      }
    }
    for (const val of Object.values(o)) walk(val);
  };
  for (const b of blocks) {
    const inner = b.replace(/<script[^>]*>/i, "").replace(/<\/script>/i, "");
    try { walk(JSON.parse(inner)); } catch { /* malformed JSON-LD */ }
    if (name && priceCents != null) break;
  }
  return { name, priceCents, model, mpn, ean, image, availability };
}

// Product identifiers printed on a product page (structured data or
// spec tables): EAN/GTIN is a 13-digit code, MPN and model are the
// manufacturer's own codes. Parsed deterministically; absent stays
// null — identifiers are never guessed from the product name.
function parseIdentifiers(text: string): { modelNumber: string | null; ean: string | null; mpn: string | null } {
  const t = text ?? "";
  // An unlabelled 13-digit run is only accepted as an EAN when it
  // passes the EAN-13 checksum — a random article/phone number must
  // never be filed as the product's EAN.
  const eanChecksumOk = (digits: string): boolean => {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
    return (10 - (sum % 10)) % 10 === Number(digits[12]);
  };
  let eanFallback: string | null = null;
  for (const m of t.matchAll(/\b(\d{13})\b/g)) {
    if (m[1] && eanChecksumOk(m[1])) { eanFallback = m[1]; break; }
  }
  const ean = /(?:ean|gtin(?:13|14)?)\s*[:#]?\s*(\d{13})\b/i.exec(t)?.[1] ?? eanFallback;
  const mpnM = /(?:mpn|hersteller-?(?:artikel)?nummer|manufacturer\s*(?:part|no\.?|number))\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-_/ ]{2,40})/i.exec(t);
  const modelM = /(?:modell(?:nummer)?|model\s*(?:no\.?|number)?)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-_/ ]{2,40})/i.exec(t);
  const clean = (s: string | undefined): string | null => {
    const v = (s ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
    return v.length >= 3 ? v : null;
  };
  return {
    modelNumber: clean(modelM?.[1]),
    ean,
    mpn: clean(mpnM?.[1]),
  };
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&euro;/g, "€");
}

async function fetchRetailerPage(url: string, timeoutMs = 10000, product?: string | null): Promise<{ title: string; text: string; imageUrl: string | null } | null> {
  if (!isPublicHttpsUrl(url)) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await safeFetch(url, {
        signal: ctrl.signal,
        headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "de-DE,de;q=0.9,en;q=0.8" },
      });
      if (!res.ok) return null;
      // Redirected onto a category/search/filter shell = not a product.
      if (res.url && res.url !== url && isCategoryOrSearchUrl(res.url)) return null;
      const html = (await res.text()).slice(0, 900_000);
      const meta = (prop: string): string | null => {
        const m =
          new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i").exec(html) ??
          new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${prop}["']`, "i").exec(html);
        return m?.[1] ? decodeHtmlEntities(m[1]) : null;
      };
      const ld = jsonLdProduct(html);
      const ogPriceRaw = meta("product:price:amount") ?? meta("og:price:amount");
      const priceCents = ld.priceCents ?? (ogPriceRaw ? toCentsFromParts(ogPriceRaw) : null);
      const docTitle = /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1];
      const rawTitle = ld.name ?? meta("og:title") ?? docTitle ?? "Product page";
      if (isJunkScrapeTitle(rawTitle) && !ld.name) return null;
      const title = decodeHtmlEntities(rawTitle)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 200);
      const text = decodeHtmlEntities(
        html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " "),
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 6000);
      // Redirect verification: following a redirect is only trusted
      // when the page it lands on is still THIS product. Aggregator
      // redirectors (the live Geizhals case) can land on a wholly
      // different product — a RAM kit instead of AirPods — whose
      // price and image would otherwise be filed under the searched
      // product. A cross-host redirect, or any redirect when the
      // product names a model code, must title-match the product;
      // a mismatch rejects the fetch outright.
      if (product && res.url && res.url !== url) {
        let crossHost = false;
        try { crossHost = new URL(res.url).hostname.toLowerCase() !== new URL(url).hostname.toLowerCase(); } catch { crossHost = true; }
        if ((crossHost || modelCodes(product).length > 0) && !titleMatchesProduct(title, product)) return null;
      }
      // The structured price is appended as an explicit line so the
      // deterministic parser sees it even when the rendered text hides
      // the price behind scripts: "Price: 212.00 EUR". The page's own
      // identifiers ride along the same way ("Model: …", "MPN: …",
      // "EAN: …") so parseIdentifiers can file them on the passport.
      const priceLine = priceCents != null ? `\nPrice: ${(priceCents / 100).toFixed(2)} EUR` : "";
      const idLines = [
        ld.model ? `\nModel: ${ld.model}` : "",
        ld.mpn ? `\nMPN: ${ld.mpn}` : "",
        ld.ean ? `\nEAN: ${ld.ean}` : "",
      ].join("");
      // kleinanzeigen & co. often omit og:image and carry the listing
      // photo only in embedded JSON (img.kleinanzeigen.de/api/v1/
      // prod-ads/images/…) with escaped slashes — scan for it before
      // giving up and showing the placeholder icon.
      const embeddedImage = (): string | null => {
        const flat = html.replace(/\\\//g, "/").replace(/&amp;/g, "&");
        const hits = [...flat.matchAll(/https:\/\/[^"'\s<>\\]+/g)].map((x) => x[0].replace(/[),.;]+$/, ""));
        const ranked = hits.filter((u) => /prod-ads\/images|\/images\//i.test(u) && !isJunkProductImage(u));
        return ranked.find((u) => /kleinanzeigen/i.test(u)) ?? ranked[0] ?? null;
      };
      const twitterName = /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1];
      const imageRaw = ld.image ?? meta("og:image") ?? meta("twitter:image") ?? (twitterName ? decodeHtmlEntities(twitterName) : null) ?? embeddedImage();
      let imageUrl: string | null = null;
      if (imageRaw) { try { imageUrl = new URL(imageRaw, url).toString(); } catch { imageUrl = null; } }
      if (imageUrl && !isPublicHttpsUrl(imageUrl)) imageUrl = null;
      // The shop's generic og-default / logo / placeholder picture
      // is not the product's photo — never hand it out as one.
      if (imageUrl && isJunkProductImage(imageUrl)) imageUrl = null;
      const availLine = ld.availability ? `\nAvailability: ${ld.availability}` : "";
      return { title: title || "Product page", text: `${text}${priceLine}${idLines}${availLine}`, imageUrl };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

// Last-resort evidence when the search provider is down entirely:
// fetch two price-comparison search pages directly and keep only
// anchors that are exact product pages with a price printed next to
// them. Category/search links and price-less anchors are dropped —
// this never invents an offer.
async function fetchSearchPageEvidence(product: string): Promise<EvidenceItem[]> {
  const pages = [
    `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${encodeURIComponent(product)}`,
    `https://geizhals.de/?fs=${encodeURIComponent(product)}`,
  ];
  const perPage = await Promise.all(pages.map(async (pageUrl): Promise<EvidenceItem[]> => {
    const out: EvidenceItem[] = [];
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      let html = "";
      try {
        const res = await fetch(pageUrl, {
          redirect: "follow",
          signal: ctrl.signal,
          headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml" },
        });
        if (!res.ok) return out;
        html = (await res.text()).slice(0, 900_000);
      } finally {
        clearTimeout(timer);
      }
      const anchorRe = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{0,240}?)<\/a>/gi;
      let m: RegExpExecArray | null;
      let perPage = 0;
      while ((m = anchorRe.exec(html)) !== null && perPage < 6) {
        const href = m[1];
        if (!href) continue;
        let abs: string;
        try { abs = new URL(href, pageUrl).toString(); } catch { continue; }
        if (!/^https:\/\//i.test(abs) || isCategoryOrSearchUrl(abs)) continue;
        const after = decodeHtmlEntities(html.slice(m.index, m.index + 1600).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
        const prices = parseEuroPrices(after).filter((c) => c >= 1500);
        if (prices.length === 0) continue;
        const anchorText = decodeHtmlEntities((m[2] ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
        out.push({
          title: anchorText.slice(0, 160) || product,
          source: retailerFromUrl(abs),
          url: abs,
          text: after.slice(0, 1200),
        });
        perPage++;
      }
    } catch { /* next source */ }
    return out;
  }));
  return perPage.flat().slice(0, 8);
}

function dealQueries(product: string, lang: UiLang): string[] {
  const de = [
    `${product} kaufen Preis`,
    `${product} Preisvergleich idealo Geizhals`,
    `${product} MediaMarkt Saturn Amazon.de OTTO Angebot`,
    `${product} günstig kaufen Deutschland Euro`,
  ];
  const en = [
    `${product} buy price EUR Germany`,
    `${product} price comparison idealo geizhals`,
    `${product} MediaMarkt Saturn Amazon.de deal`,
    `${product} kaufen Preis`,
  ];
  const local: Partial<Record<UiLang, string[]>> = {
    es: [`${product} comprar precio euros`, `${product} kaufen Preis`, `${product} idealo precio`],
    fr: [`${product} acheter prix euros`, `${product} kaufen Preis`, `${product} idealo prix`],
    it: [`${product} comprare prezzo euro`, `${product} kaufen Preis`, `${product} idealo prezzo`],
    nl: [`${product} kopen prijs euro`, `${product} kaufen Preis`, `${product} idealo prijs`],
    pl: [`${product} kupić cena euro`, `${product} kaufen Preis`, `${product} idealo cena`],
    tr: [`${product} satın al fiyat euro`, `${product} kaufen Preis`, `${product} idealo Preis`],
  };
  if (lang === "de") return de;
  if (lang === "en") return en;
  return local[lang] ?? en;
}


// Country (profile stores an ISO code like "DE", legacy rows may hold
// a name like "Germany") -> the shop domains Owlget searches first, so
// results come from the user's own market where possible.
const COUNTRY_DOMAINS: Record<string, string[]> = {
  DE: ["amazon.de", "mediamarkt.de", "saturn.de", "otto.de", "ebay.de", "galaxus.de", "kaufland.de", "alternate.de", "conrad.de"],
  AT: ["amazon.de", "mediamarkt.at", "saturn.at", "otto.at", "ebay.at", "galaxus.at"],
  CH: ["galaxus.ch", "digitec.ch", "brack.ch", "mediamarkt.ch", "amazon.de", "microspot.ch"],
  NL: ["bol.com", "coolblue.nl", "mediamarkt.nl", "amazon.nl", "wehkamp.nl", "artandcraft.nl"],
  BE: ["bol.com", "coolblue.be", "mediamarkt.be", "amazon.com.be", "fnac.be"],
  FR: ["amazon.fr", "fnac.com", "darty.com", "cdiscount.com", "boulanger.com", "ldlc.com"],
  ES: ["amazon.es", "pccomponentes.com", "mediamarkt.es", "elcorteingles.es", "fnac.es"],
  IT: ["amazon.it", "mediaworld.it", "unieuro.it", "euronics.it", "monclick.it"],
  PL: ["allegro.pl", "mediaexpert.pl", "amazon.pl", "x-kom.pl", "euro.com.pl"],
  GB: ["amazon.co.uk", "currys.co.uk", "argos.co.uk", "johnlewis.com", "ebay.co.uk"],
  IE: ["amazon.co.uk", "currys.ie", "harveynorman.ie", "amazon.ie"],
  US: ["amazon.com", "bestbuy.com", "walmart.com", "target.com", "ebay.com"],
  TR: ["hepsiburada.com", "trendyol.com", "amazon.com.tr", "mediamarkt.com.tr", "teknosa.com"],
  AE: ["amazon.ae", "noon.com", "sharafdg.com", "carrefouruae.com"],
  SA: ["amazon.sa", "extra.com", "jarir.com", "noon.com"],
  EG: ["amazon.eg", "jumia.com.eg", "carrefouregypt.com"],
};
// Shops Owlget actually recognises: the mapped retailer names plus
// every shop domain it deliberately searches per country. Anything
// else the open web returns is an UNVERIFIED shop for trust scoring.
const KNOWN_RETAILER_NAMES = new Set(RETAILER_DOMAINS.map(([, name]) => name));
const KNOWN_SHOP_HOSTS = new Set(Object.values(COUNTRY_DOMAINS).flat());
function countryDomains(country: string): string[] | null {
  const c = country.trim().toUpperCase();
  if (COUNTRY_DOMAINS[c]) return COUNTRY_DOMAINS[c]!;
  const byName: Record<string, string> = { GERMANY: "DE", AUSTRIA: "AT", SWITZERLAND: "CH", NETHERLANDS: "NL", FRANCE: "FR", SPAIN: "ES", ITALY: "IT", POLAND: "PL", "UNITED KINGDOM": "GB", UK: "GB", "UNITED STATES": "US", USA: "US", TURKEY: "TR", "TÜRKIYE": "TR", UAE: "AE", "SAUDI ARABIA": "SA", EGYPT: "EG" };
  const code = byName[c];
  return code ? COUNTRY_DOMAINS[code]! : null;
}
async function gatherEvidence(
  ctx: Ctx,
  product: string,
  lang: UiLang,
  opts?: { forceFresh?: boolean; scannedUrl?: string | null; profileKey?: string | null; country?: string },
): Promise<{ items: EvidenceItem[]; sources: string[]; providerNote: string | null }> {
  const scannedUrl = opts?.scannedUrl && /^https:\/\//i.test(opts.scannedUrl) ? opts.scannedUrl : null;
  const cacheKey = `${lang}|${(opts?.country ?? "").toUpperCase()}|${product.trim().toLowerCase()}${scannedUrl ? `|${scannedUrl}` : ""}`;
  // "Search again" passes forceFresh and always re-runs live; a
  // scanned exact link is never served from cache either.
  if (!opts?.forceFresh && !scannedUrl) {
    const hit = evidenceCache.get(cacheKey);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return { items: hit.items, sources: hit.sources, providerNote: null };
  }
  const byUrl = new Map<string, EvidenceItem>();
  const sources = new Set<string>();
  const add = (items: EvidenceItem[]) => {
    for (const it of items) {
      const k = it.url ?? `${it.title}|${it.text.slice(0, 60)}`;
      const prev = byUrl.get(k);
      if (!prev || it.text.length > prev.text.length) {
        // Extracted pages carry the longest text but a placeholder
        // title ("Product page"); never let the placeholder erase a
        // real title the search result already had for this URL —
        // offer titles (and passport names) come from these titles.
        const placeholder = /^(product page|result)$/i.test(it.title.trim());
        const keepTitle = placeholder && prev && !/^(product page|result)$/i.test(prev.title.trim());
        // A retailer-logo / og-default / placeholder image is not a
        // product photo: it never enters the evidence pool, and it
        // never displaces a real product image already held.
        const img = !isJunkProductImage(it.imageUrl) ? it.imageUrl! : !isJunkProductImage(prev?.imageUrl) ? prev?.imageUrl ?? null : null;
        byUrl.set(k, { ...(keepTitle ? { ...it, title: prev.title } : it), imageUrl: img });
      }
      sources.add(it.source);
    }
  };
  const queries = dealQueries(product, lang);
  const generic = modelCodes(product).length === 0 && product.trim().split(/\s+/).length <= 3;
  if (generic) queries.push(`${product} Wireless Noise Cancelling kaufen Preisvergleich`, `${product} Bestseller kaufen Angebot`);
  const tavilyKey = await getAiKey(ctx, "tavily");
  // The internal usage counter protects the KEYED free quota only.
  // When it is exhausted the search continues in Tavily keyless mode
  // (callKey = null) instead of stopping dead — the counter must
  // never be the reason a search returns nothing.
  const usage = await getAiUsage(ctx);
  const keyedBudgetLeft = usage.searches < AI_LIMITS.searches && usage.daySearches < AI_DAILY_CAPS.searches;
  const callKey = keyedBudgetLeft ? tavilyKey : null;
  let providerFailed = false;

  // 0. The exact product link the user pasted/scanned comes FIRST:
  // extract it (Tavily extract, then a direct fetch with JSON-LD /
  // og:price parsing) so that retailer's own offer — exact title,
  // price and delivery from its own page — leads the evidence, and
  // comparison offers are gathered around it below.
  if (scannedUrl && isPublicHttpsUrl(scannedUrl)) {
    // Extract + direct page fetch in parallel (was sequential).
    const [ext, page] = await Promise.all([
      tavilyExtract(ctx, callKey, [scannedUrl]),
      fetchRetailerPage(scannedUrl, 7000, product),
    ]);
    let scanned: EvidenceItem | null = ext[0] ? { ...ext[0], source: retailerFromUrl(scannedUrl) } : null;
    if (page && (!scanned || parseEuroPrices(scanned.text).length === 0 || page.text.length > scanned.text.length)) {
      scanned = { title: page.title, source: retailerFromUrl(scannedUrl), url: scannedUrl, text: page.text, imageUrl: page.imageUrl };
    }
    if (scanned) add([scanned]);
  }

  // Retailer-targeted searches: one Tavily query per retailer group,
  // restricted to those shops' own domains. This is what guarantees
  // offers from many different websites — open web queries alone
  // drown in price-comparison aggregators (Geizhals/idealo), whose
  // pages then crowd out every real shop. The domain list is DEDUPED
  // (the user's country shops lead, the default market fills the
  // rest — the old code unshifted the country list on top of the
  // defaults and searched the same shops twice, burning ~8 Tavily
  // calls per search against the daily cap).
  const domainList: string[] = [];
  try {
    const prof = await profileLocale(ctx, opts?.profileKey ?? "profile_json");
    const local = countryDomains(prof.country);
    if (local) for (const d of local) if (!domainList.includes(d)) domainList.push(d);
  } catch { /* keep default market */ }
  for (const d of ["amazon.de", "mediamarkt.de", "saturn.de", "otto.de", "ebay.de", "galaxus.de", "kaufland.de", "zalando.de", "alternate.de", "cyberport.de", "notebooksbilliger.de", "conrad.de", "expert.de", "euronics.de", "mindfactory.de"]) {
    if (!domainList.includes(d)) domainList.push(d);
  }
  const groups: string[][] = [];
  for (let i = 0; i < domainList.length && groups.length < 3; i += 6) groups.push(domainList.slice(i, i + 6));
  // Retailer groups run in PARALLEL (was 3 sequential Tavily calls —
  // the single biggest slice of search time). First two groups
  // always; the third only when evidence is still thin, so quota
  // use stays close to the old early-break behaviour. Results are
  // merged in group order, so ranking/dedupe is unchanged.
  // All five searches (3 retailer groups + 2 open queries) in one
  // parallel wave. The old sequential early-breaks almost never
  // fired (16 unique URLs after two 8-result groups, 18 after
  // three), so quota use is unchanged in practice — only the
  // wall-clock collapses from sum to max.
  {
    const jobs = [
      ...groups.map((domains) => tavilySearchOnce(ctx, callKey, `${product} kaufen Preis`, 8, domains)),
      ...queries.slice(0, 2).map((q) => tavilySearchOnce(ctx, callKey, q, 6)),
    ];
    const settled = await Promise.allSettled(jobs);
    for (const r of settled) {
      if (r.status === "fulfilled") add(r.value);
      else providerFailed = true;
    }
  }
  // Extract the most promising product pages — at most ONE per
  // retailer, up to five, so the verified prices span many shops
  // instead of three pages from the same aggregator.
  {
    const seenRetailers = new Set<string>();
    const candidates: string[] = [];
    const sorted = [...byUrl.values()]
      .filter((it) => it.url && /^https:\/\//.test(it.url) && !isCategoryOrSearchUrl(it.url) && !isJunkScrapeTitle(it.title))
      .sort((a, b) => {
        const am = offerRelevant(a.title, a.url, a.text, product) ? 0 : 1;
        const bm = offerRelevant(b.title, b.url, b.text, product) ? 0 : 1;
        if (am !== bm) return am - bm;
        return domainTier(a.url, generic) - domainTier(b.url, generic);
      });
    for (const it of sorted) {
      if (candidates.length >= 5) break;
      const r = retailerFromUrl(it.url);
      if (seenRetailers.has(r)) continue;
      seenRetailers.add(r);
      candidates.push(it.url!);
    }
    if (candidates.length > 0) add(await tavilyExtract(ctx, callKey, candidates));
  }
  if (byUrl.size < 8) {
    for (const q of queries.slice(0, 2)) {
      try {
        const res = await ctx.tool.web_search(q, { count: 8 } as never);
        const results = res.content.results ?? [];
        add(results.map((r) => ({ title: r.title, source: r.source ?? retailerFromUrl(r.url ?? null), url: r.url ?? null, text: r.snippet ?? "" })));
      } catch { /* built-in search unavailable */ }
      if (byUrl.size >= 14) break;
    }
  }
  // Direct product-page fetch fallback: evidence links exist but NO
  // snippet carries a parseable price (the "found pages, no prices"
  // failure). Fetch up to four product pages directly and parse
  // their JSON-LD / og:price / rendered price + delivery.
  const hasUsablePrice = () =>
    [...byUrl.values()].some((it) => parseEuroPrices(it.text).some((c) => c >= 1500));
  if (!hasUsablePrice()) {
    const urls = [...byUrl.values()]
      .filter((it) => it.url && /^https:\/\//.test(it.url) && !isCategoryOrSearchUrl(it.url))
      .slice(0, 4)
      .map((it) => it.url!);
    const pages = await Promise.all(urls.map((u) => fetchRetailerPage(u, 6000, product)));
    pages.forEach((page, i) => {
      const u = urls[i]!;
      if (page) add([{ title: page.title, source: retailerFromUrl(u), url: u, text: page.text, imageUrl: page.imageUrl }]);
    });
  }
  // Last resort: the provider produced nothing at all — fetch two
  // price-comparison search pages directly (exact product links with
  // printed prices only; see fetchSearchPageEvidence).
  if (byUrl.size === 0) {
    add(await fetchSearchPageEvidence(product));
  }
  const providerNote = providerFailed ? await readSearchProviderNote(ctx) : null;
  const items = [...byUrl.values()].slice(0, 24);
  const out = { items, sources: [...sources] };
  // NEVER cache empty or price-less evidence: caching it for 10
  // minutes is exactly why "Search again" used to show no change.
  // Only evidence carrying at least one usable price is cached.
  if (hasUsablePrice()) {
    if (evidenceCache.size > 30) evidenceCache.clear();
    evidenceCache.set(cacheKey, { at: Date.now(), items, sources: out.sources });
  }
  return { ...out, providerNote };
}

// =====================================================================
// Retailer APIs — official price feeds (eBay Browse, Amazon PA-API).
//
// When the owner connects a retailer's own API, deal searches query it
// DIRECTLY: prices, delivery costs and (on eBay) seller ratings come
// from the retailer's systems, never from scraping or parsing. API
// offers join the same dedupe / sanity / trust pipeline as web offers
// and are badged with `apiSource`. Credentials live server-side in
// settings (eBay reuses the developer app stored for the seller OAuth
// flow, `mp_cred_ebay`; Amazon uses `mp_cred_amazon_paapi`) and are
// never returned to the client. OTTO and MediaMarkt/Saturn publish no
// public price API (partner-gated), so they stay on web search — the
// connections UI says so plainly. Every failure here is silent: web
// evidence still applies, nothing is invented.
// =====================================================================
type ApiOffer = {
  retailer: string;
  title: string;
  priceCents: number;
  url: string | null;
  deliveryCents: number | null;
  apiSource: string;
  sellerName: string | null;
  sellerRatingPct: number | null;
  sellerReviews: number | null;
  imageUrl: string | null;
};

type EbayCreds = { clientId: string; clientSecret: string; ruName: string; campaignId?: string | null };
async function ebayCreds(ctx: Ctx): Promise<EbayCreds | null> {
  const raw = await getSettingValue(ctx, "mp_cred_ebay");
  if (raw) {
    try {
      const c = JSON.parse(raw) as Partial<EbayCreds>;
      if (c.clientId && c.clientSecret && c.ruName) {
        return { clientId: c.clientId, clientSecret: c.clientSecret, ruName: c.ruName, campaignId: c.campaignId ?? (await envValue(ctx, "EBAY_CAMPAIGN_ID")) };
      }
    } catch { /* malformed — fall through to env */ }
  }
  // Deployment env vars work too (Vercel): the same free developer app,
  // configured without opening Admin. Saved credentials win.
  const clientId = await envValue(ctx, "EBAY_CLIENT_ID");
  const clientSecret = await envValue(ctx, "EBAY_CLIENT_SECRET");
  const ruName = await envValue(ctx, "EBAY_RUNAME");
  if (clientId && clientSecret && ruName) {
    return { clientId, clientSecret, ruName, campaignId: await envValue(ctx, "EBAY_CAMPAIGN_ID") };
  }
  return null;
}

// Application (client-credentials) token for the Buy APIs — the Browse
// price search needs no user consent, just the developer app itself.
// Cached in memory until shortly before expiry.
// Cache is keyed by App ID: rotating/replacing the saved keyset must
// never keep serving a token minted for the old (possibly revoked) app.
let ebayAppTokenCache: { clientId: string; token: string; expiresAt: number } | null = null;
type EbayTokenResult = { token: string } | { error: "no_creds" } | { error: "rejected"; status: number } | { error: "network" };
async function ebayAppToken(ctx: Ctx, force = false): Promise<EbayTokenResult> {
  const creds = await ebayCreds(ctx);
  if (!creds) return { error: "no_creds" };
  if (!force && ebayAppTokenCache && ebayAppTokenCache.clientId === creds.clientId && ebayAppTokenCache.expiresAt > Date.now() + 60_000) return { token: ebayAppTokenCache.token };
  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
  let lastStatus = 0;
  for (const scope of ["https://api.ebay.com/oauth/api_scope/buy.browse", "https://api.ebay.com/oauth/api_scope"]) {
    try {
      const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basic}` },
        body: new URLSearchParams({ grant_type: "client_credentials", scope }).toString(),
      });
      lastStatus = res.status;
      if (!res.ok) continue;
      const data = (await res.json()) as { access_token?: string; expires_in?: number };
      if (!data.access_token) continue;
      ebayAppTokenCache = { clientId: creds.clientId, token: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 7200) * 1000 };
      return { token: data.access_token };
    } catch {
      return { error: "network" };
    }
  }
  return { error: "rejected", status: lastStatus };
}

const EBAY_MARKETPLACES: Record<string, { id: string; lang: string }> = {
  DE: { id: "EBAY_DE", lang: "de-DE" },
  AT: { id: "EBAY_AT", lang: "de-AT" },
  CH: { id: "EBAY_CH", lang: "de-CH" },
  GB: { id: "EBAY_GB", lang: "en-GB" },
  IE: { id: "EBAY_GB", lang: "en-IE" },
  US: { id: "EBAY_US", lang: "en-US" },
  FR: { id: "EBAY_FR", lang: "fr-FR" },
  ES: { id: "EBAY_ES", lang: "es-ES" },
  IT: { id: "EBAY_IT", lang: "it-IT" },
  NL: { id: "EBAY_NL", lang: "nl-NL" },
  PL: { id: "EBAY_PL", lang: "pl-PL" },
  BE: { id: "EBAY_BE", lang: "nl-BE" },
};

type EbayItemSummary = {
  title?: string;
  itemWebUrl?: string;
  itemAffiliateWebUrl?: string;
  condition?: string;
  price?: { value?: string; currency?: string };
  shippingOptions?: { shippingCost?: { value?: string; currency?: string } }[];
  seller?: { username?: string; feedbackPercentage?: string; feedbackScore?: number };
  image?: { imageUrl?: string };
};
type EbayBrowseResult = { items: ApiOffer[] } | { error: "no_token" | "http" | "network"; status?: number };
async function ebayBrowseSearchRaw(ctx: Ctx, product: string, country: string): Promise<EbayBrowseResult> {
  const tok = await ebayAppToken(ctx);
  if ("error" in tok) return { error: "no_token" };
  const mkt = EBAY_MARKETPLACES[country.trim().toUpperCase()] ?? EBAY_MARKETPLACES.DE!;
  const params = new URLSearchParams({ q: product, limit: "8", filter: "buyingOptions:{FIXED_PRICE}" });
  // eBay Partner Network: when the owner saved their (free) EPN
  // campaign id, Browse returns tracked affiliate URLs for the same
  // listings — the price the buyer pays is identical either way.
  const creds = await ebayCreds(ctx);
  const headers: Record<string, string> = { Authorization: `Bearer ${tok.token}`, "X-EBAY-C-MARKETPLACE-ID": mkt.id, "Accept-Language": mkt.lang, Accept: "application/json" };
  if (creds?.campaignId) headers["X-EBAY-C-ENDUSERCTX"] = `affiliateCampaignId=${creds.campaignId}`;
  let res: Response;
  try {
    res = await fetch(`https://api.ebay.com/buy/browse/v1/item_summary/search?${params.toString()}`, { headers });
  } catch {
    return { error: "network" };
  }
  if (!res.ok) return { error: "http", status: res.status };
  const data = (await res.json()) as { itemSummaries?: EbayItemSummary[] };
  const out: ApiOffer[] = [];
  for (const it of data.itemSummaries ?? []) {
    if (!it.price || it.price.currency !== "EUR" || it.price.value == null) continue;
    const cents = Math.round(Number(it.price.value) * 100);
    if (!Number.isFinite(cents) || cents < 1500) continue;
    const title = (it.title ?? "").trim();
    const url = it.itemAffiliateWebUrl ?? it.itemWebUrl ?? null;
    if (!title || !url) continue;
    // New items only: used/refurbished stock is never dressed up as a
    // normal offer (same honesty rule as the web pipeline).
    if (it.condition && !/^new/i.test(it.condition)) continue;
    if (!offerRelevant(title, url, "", product)) continue;
    let delivery: number | null = null;
    for (const so of it.shippingOptions ?? []) {
      const c = so.shippingCost;
      if (c && c.currency === "EUR" && c.value != null) {
        const v = Math.round(Number(c.value) * 100);
        if (Number.isFinite(v) && v >= 0) delivery = delivery == null ? v : Math.min(delivery, v);
      }
    }
    const pct = it.seller?.feedbackPercentage ? Number(it.seller.feedbackPercentage) : NaN;
    out.push({
      retailer: "eBay",
      title,
      priceCents: cents,
      url,
      deliveryCents: delivery,
      apiSource: "eBay API",
      sellerName: it.seller?.username ?? null,
      sellerRatingPct: Number.isFinite(pct) ? pct : null,
      sellerReviews: typeof it.seller?.feedbackScore === "number" ? it.seller.feedbackScore : null,
      imageUrl: it.image?.imageUrl ?? null,
    });
  }
  return { items: out.slice(0, 4) };
}

async function ebayBrowseOffers(ctx: Ctx, product: string, country: string): Promise<ApiOffer[]> {
  const r = await ebayBrowseSearchRaw(ctx, product, country);
  return "items" in r ? r.items : [];
}

// ---- Amazon Product Advertising API 5.0 (SigV4-signed) ----
type AmazonPaapiCreds = { accessKey: string; secretKey: string; partnerTag: string; marketplace: string };
const AMAZON_PAAPI_MARKETS: Record<string, { host: string; region: string }> = {
  "www.amazon.de": { host: "webservices.amazon.de", region: "eu-west-1" },
  "www.amazon.co.uk": { host: "webservices.amazon.co.uk", region: "eu-west-1" },
  "www.amazon.com": { host: "webservices.amazon.com", region: "us-east-1" },
  "www.amazon.fr": { host: "webservices.amazon.fr", region: "eu-west-1" },
  "www.amazon.es": { host: "webservices.amazon.es", region: "eu-west-1" },
  "www.amazon.it": { host: "webservices.amazon.it", region: "eu-west-1" },
  "www.amazon.nl": { host: "webservices.amazon.nl", region: "eu-west-1" },
  "www.amazon.pl": { host: "webservices.amazon.pl", region: "eu-west-1" },
};
async function amazonPaapiCreds(ctx: Ctx): Promise<AmazonPaapiCreds | null> {
  const raw = await getSettingValue(ctx, "mp_cred_amazon_paapi");
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Partial<AmazonPaapiCreds>;
    if (c.accessKey && c.secretKey && c.partnerTag && c.marketplace && AMAZON_PAAPI_MARKETS[c.marketplace]) {
      return { accessKey: c.accessKey, secretKey: c.secretKey, partnerTag: c.partnerTag, marketplace: c.marketplace };
    }
  } catch { /* malformed */ }
  return null;
}

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmacSha256Bytes(key: Uint8Array, text: string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key.buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text));
  return new Uint8Array(sig);
}

type PaapiItem = { title: string; url: string | null; priceCents: number; freeShipping: boolean; imageUrl: string | null };
type PaapiResult = { items: PaapiItem[] } | { error: string };
async function amazonPaapiSearch(creds: AmazonPaapiCreds, keywords: string, count: number): Promise<PaapiResult> {
  const market = AMAZON_PAAPI_MARKETS[creds.marketplace];
  if (!market) return { error: "Unknown Amazon marketplace." };
  const payload = JSON.stringify({
    Keywords: keywords,
    SearchIndex: "All",
    ItemCount: count,
    PartnerTag: creds.partnerTag,
    PartnerType: "Associates",
    Marketplace: creds.marketplace,
    Condition: "New",
    Resources: ["ItemInfo.Title", "Offers.Listings.Price", "Offers.Listings.DeliveryInfo.IsFreeShippingEligible", "Images.Primary.Large"],
  });
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const target = "com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems";
  const signHeaders: Record<string, string> = {
    "content-encoding": "amz-1.0",
    "content-type": "application/json; charset=utf-8",
    host: market.host,
    "x-amz-date": amzDate,
    "x-amz-target": target,
  };
  const signedNames = Object.keys(signHeaders).sort();
  const canonicalHeaders = signedNames.map((k) => `${k}:${signHeaders[k]!.trim()}\n`).join("");
  const canonicalRequest = ["POST", "/paapi5/searchitems", "", canonicalHeaders, signedNames.join(";"), await sha256Hex(payload)].join("\n");
  const scope = `${dateStamp}/${market.region}/ProductAdvertisingAPI/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonicalRequest)].join("\n");
  const kDate = await hmacSha256Bytes(new TextEncoder().encode(`AWS4${creds.secretKey}`), dateStamp);
  const kRegion = await hmacSha256Bytes(kDate, market.region);
  const kService = await hmacSha256Bytes(kRegion, "ProductAdvertisingAPI");
  const kSigning = await hmacSha256Bytes(kService, "aws4_request");
  const signature = bytesToHex(await hmacSha256Bytes(kSigning, stringToSign));
  let res: Response;
  try {
    res = await fetch(`https://${market.host}/paapi5/searchitems`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Encoding": "amz-1.0",
        "X-Amz-Date": amzDate,
        "X-Amz-Target": target,
        Authorization: `AWS4-HMAC-SHA256 Credential=${creds.accessKey}/${scope}, SignedHeaders=${signedNames.join(";")}, Signature=${signature}`,
      },
      body: payload,
    });
  } catch {
    return { error: "Could not reach Amazon — check the connection and try again." };
  }
  const rawBody = await res.text().catch(() => "");
  type PaapiResponse = {
    SearchResult?: { Items?: { DetailPageURL?: string; ItemInfo?: { Title?: { DisplayValue?: string } }; Images?: { Primary?: { Large?: { URL?: string } } }; Offers?: { Listings?: { Price?: { Amount?: number; Currency?: string }; DeliveryInfo?: { IsFreeShippingEligible?: boolean } }[] } }[] };
    Errors?: { Code?: string; Message?: string }[];
  };
  let data: PaapiResponse | null = null;
  try { data = JSON.parse(rawBody) as PaapiResponse; } catch { data = null; }
  if (!res.ok || !data || (data.Errors && data.Errors.length > 0)) {
    const e = data?.Errors?.[0];
    if (e?.Code || e?.Message) return { error: `Amazon answered: ${e.Code ?? "Error"}${e.Message ? ` — ${e.Message}` : ""}`.slice(0, 300) };
    // Amazon's edge serves a generic HTML "temporarily unavailable"
    // page (503) to some networks instead of a JSON API error — say
    // exactly that rather than blaming the credentials.
    if (res.status === 503) return { error: "Amazon's API endpoint returned its “temporarily unavailable” page (HTTP 503). That is on Amazon's side, not your keys — your credentials are saved; try the test again in a while." };
    return { error: `Amazon's Product Advertising API did not answer as expected (HTTP ${res.status}).` };
  }
  const items: PaapiItem[] = [];
  for (const it of data.SearchResult?.Items ?? []) {
    const listing = it.Offers?.Listings?.[0];
    const price = listing?.Price;
    if (!price || price.Currency !== "EUR" || typeof price.Amount !== "number") continue;
    const cents = Math.round(price.Amount * 100);
    if (!Number.isFinite(cents) || cents < 1500) continue;
    const title = (it.ItemInfo?.Title?.DisplayValue ?? "").trim();
    if (!title) continue;
    items.push({ title, url: it.DetailPageURL ?? null, priceCents: cents, freeShipping: listing?.DeliveryInfo?.IsFreeShippingEligible === true, imageUrl: it.Images?.Primary?.Large?.URL ?? null });
  }
  return { items };
}

async function amazonPaapiOffers(ctx: Ctx, product: string): Promise<ApiOffer[]> {
  const creds = await amazonPaapiCreds(ctx);
  if (!creds) return [];
  const r = await amazonPaapiSearch(creds, product, 5);
  if ("error" in r) return [];
  return r.items
    .filter((it) => offerRelevant(it.title, it.url, "", product))
    .slice(0, 3)
    .map((it) => ({
      retailer: "Amazon",
      title: it.title,
      priceCents: it.priceCents,
      url: it.url,
      deliveryCents: it.freeShipping ? 0 : null,
      apiSource: "Amazon API",
      sellerName: null,
      sellerRatingPct: null,
      sellerReviews: null,
      imageUrl: it.imageUrl,
    }));
}

// =====================================================================
// Awin product feeds — the free EU affiliate network.
//
// Awin is how OTTO / Conrad / MediaMarkt-Saturn-network retailers are
// reached without a paid API: the owner joins Awin as a publisher
// (free), joins retailer programmes, and Awin's Create-a-Feed gives a
// data-feed key. With publisher id + feed key saved (Admin → Retailer
// APIs, or AWIN_PUBLISHER_ID / AWIN_FEED_API_KEY env vars), deal
// searches check the joined advertisers' own product feeds directly:
// real prices, tracked aw_deep_link URLs (commission on a sale, same
// price for the buyer), badged "Awin feed". Until the owner joins,
// this whole section is inert and the card says exactly that — no
// feed is ever faked.
// Feed list:  https://ui.awin.com/productdata-darwin-download/publisher/{publisherId}/{key}/1/feedList
// Feed file:  https://productdata.awin.com/datafeed/download/apikey/{key}/fid/{feedId}/columns/…/format/csv/delimiter/%2C/compression/gzip/
// =====================================================================
type AwinCreds = { publisherId: string; feedApiKey: string };
async function awinCreds(ctx: Ctx): Promise<AwinCreds | null> {
  const envPublisher = await envValue(ctx, "AWIN_PUBLISHER_ID");
  const envKey = await envValue(ctx, "AWIN_FEED_API_KEY");
  if (envPublisher && envKey) return { publisherId: envPublisher, feedApiKey: envKey };
  const raw = await getSettingValue(ctx, "mp_cred_awin");
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Partial<AwinCreds>;
    if (c.publisherId && c.feedApiKey) return { publisherId: c.publisherId, feedApiKey: c.feedApiKey };
  } catch { /* malformed */ }
  return null;
}

/** Minimal RFC 4180 CSV parser (quoted fields, embedded commas/newlines). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

type AwinFeed = { advertiserId: string; advertiserName: string; feedId: string; products: number | null };
let awinFeedCache: { key: string; at: number; feeds: AwinFeed[] } | null = null;

type AwinListResult = { feeds: AwinFeed[] } | { error: string };
async function awinFeedList(ctx: Ctx, force = false): Promise<AwinListResult> {
  const creds = await awinCreds(ctx);
  if (!creds) return { error: "Add your Awin publisher ID and data-feed key first." };
  if (!force && awinFeedCache && awinFeedCache.key === creds.publisherId && Date.now() - awinFeedCache.at < 6 * 3600 * 1000) {
    return { feeds: awinFeedCache.feeds };
  }
  let res: Response;
  try {
    // Current official feed-list endpoint (Awin help, updated Nov 2026):
    // it carries the publisher ID, so a mismatched ID/key pair fails
    // instead of silently passing on the key alone.
    res = await fetch(`https://ui.awin.com/productdata-darwin-download/publisher/${encodeURIComponent(creds.publisherId)}/${encodeURIComponent(creds.feedApiKey)}/1/feedList`, {
      headers: { Accept: "text/csv" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return { error: "Could not reach Awin's feed service — check the connection and try again." };
  }
  if (!res.ok) {
    return { error: `Awin refused the feed list (HTTP ${res.status}). Check the data-feed key — it is the code after apikey/ in a Create-a-Feed download link, not the Publisher API token.` };
  }
  const text = await res.text().catch(() => "");
  const rows = parseCsv(text);
  if (rows.length < 2) {
    return { error: "Awin answered, but the feed list is empty — join at least one retailer programme in Awin, then test again." };
  }
  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  const col = (re: RegExp, fallback: number) => {
    const i = header.findIndex((h) => re.test(h));
    return i >= 0 ? i : fallback;
  };
  const iAdvId = col(/advertiser.*id|merchant.*id/, 0);
  const iAdvName = col(/advertiser.*name|merchant.*name|^advertiser$|^merchant$/, 1);
  const iFeedId = col(/feed.*id/, 5);
  const iProducts = col(/product.*count|no\.? of products|number of products/, -1);
  // The list also contains advertisers the publisher has NOT joined
  // (promotable-before-joining). Only joined/active programmes earn
  // commission, so when the status column exists, unjoined feeds are
  // excluded — readiness must not claim them as connected retailers.
  const iMembership = header.findIndex((h) => /membership.*status/.test(h));
  const feeds: AwinFeed[] = [];
  let sawUnjoined = false;
  for (const r of rows.slice(1)) {
    const feedId = (r[iFeedId] ?? "").trim();
    const advertiserName = (r[iAdvName] ?? "").trim();
    if (!feedId || !advertiserName) continue;
    if (iMembership >= 0 && !/^(active|joined|approved)$/i.test((r[iMembership] ?? "").trim())) { sawUnjoined = true; continue; }
    const productsRaw = iProducts >= 0 ? Number((r[iProducts] ?? "").replace(/[^\d]/g, "")) : NaN;
    feeds.push({
      advertiserId: (r[iAdvId] ?? "").trim(),
      advertiserName,
      feedId,
      products: Number.isFinite(productsRaw) && productsRaw > 0 ? productsRaw : null,
    });
  }
  if (feeds.length === 0) return { error: sawUnjoined ? "Awin lists feeds, but none from a programme you have joined yet — join at least one retailer programme in Awin (and wait for approval), then test again." : "Awin's feed list could not be read — join a retailer programme with a product feed, then test again." };
  awinFeedCache = { key: creds.publisherId, at: Date.now(), feeds };
  return { feeds };
}

const AWIN_COLUMNS = "aw_deep_link,product_name,search_price,merchant_name,merchant_image_url,aw_image_url,delivery_cost,currency,last_updated";
/** Download one feed CSV with a hard byte/time cap — feeds can be huge. */
async function awinFeedRows(creds: AwinCreds, feed: AwinFeed): Promise<string[][]> {
  const url = `https://productdata.awin.com/datafeed/download/apikey/${encodeURIComponent(creds.feedApiKey)}/fid/${encodeURIComponent(feed.feedId)}/columns/${AWIN_COLUMNS}/format/csv/delimiter/%2C/compression/gzip/`;
  const res = await fetch(url, { headers: { Accept: "text/csv" }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok || !res.body) return [];
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  const CAP = 6_000_000;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > CAP) { await reader.cancel().catch(() => undefined); break; }
  }
  text += decoder.decode();
  // A capped download can end mid-row: drop the partial last line.
  if (text.length > CAP) text = text.slice(0, text.lastIndexOf("\n"));
  return parseCsv(text);
}

function awinPriceCents(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw.trim().replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

async function awinOffers(ctx: Ctx, product: string): Promise<ApiOffer[]> {
  const creds = await awinCreds(ctx);
  if (!creds) return [];
  const list = await awinFeedList(ctx);
  if ("error" in list) return [];
  // Check the joined feeds most likely to stock the product first:
  // known electronics/general retailers by name, else the smallest
  // feeds (fastest to scan). At most 3 feeds per search, byte-capped.
  const RETAILER_HINT = /media|saturn|otto|conrad|alternate|cyberport|expert|euronics|notebooks|galaxus|digitec|coolblue|bol\.|fnac|darty|boulanger|carrefour|zalando|kaufland|caseking|mindfactory|reichelt|voelkner|pollin|pearl|medimax|computeruniverse|el corte|pccomponentes|ldlc|materiel|back ?market|refurbed/i;
  const hinted = list.feeds.filter((f) => RETAILER_HINT.test(f.advertiserName));
  const chosen = (hinted.length > 0 ? hinted : [...list.feeds].sort((a, b) => (a.products ?? 1e9) - (b.products ?? 1e9))).slice(0, 3);
  const out: ApiOffer[] = [];
  for (const feed of chosen) {
    let rows: string[][];
    try { rows = await awinFeedRows(creds, feed); } catch { continue; }
    if (rows.length < 2) continue;
    const header = rows[0]!.map((h) => h.trim().toLowerCase());
    const at = (name: string) => header.indexOf(name);
    const iLink = at("aw_deep_link"), iName = at("product_name"), iPrice = at("search_price");
    const iMerchant = at("merchant_name"), iImg = at("merchant_image_url"), iAwImg = at("aw_image_url");
    const iDelivery = at("delivery_cost"), iCurrency = at("currency");
    if (iLink < 0 || iName < 0 || iPrice < 0) continue;
    let bestForFeed: ApiOffer | null = null;
    for (const r of rows.slice(1)) {
      const title = (r[iName] ?? "").trim();
      const url = (r[iLink] ?? "").trim();
      if (!title || !/^https:\/\//i.test(url)) continue;
      const currency = iCurrency >= 0 ? (r[iCurrency] ?? "").trim().toUpperCase() : "EUR";
      if (currency && currency !== "EUR") continue;
      const cents = awinPriceCents(r[iPrice]);
      if (cents == null || cents < 1500) continue;
      if (!offerRelevant(title, url, "", product)) continue;
      if (ACCESSORY_RE.test(title) && !ACCESSORY_RE.test(product)) continue;
      const delivery = iDelivery >= 0 ? awinPriceCents(r[iDelivery]) : null;
      const offer: ApiOffer = {
        retailer: (iMerchant >= 0 && (r[iMerchant] ?? "").trim()) || feed.advertiserName,
        title,
        priceCents: cents,
        url,
        deliveryCents: delivery,
        apiSource: "Awin feed",
        sellerName: null,
        sellerRatingPct: null,
        sellerReviews: null,
        imageUrl: (iImg >= 0 && (r[iImg] ?? "").trim()) || (iAwImg >= 0 && (r[iAwImg] ?? "").trim()) || null,
      };
      if (!bestForFeed || offer.priceCents < bestForFeed.priceCents) bestForFeed = offer;
    }
    if (bestForFeed) out.push(bestForFeed);
  }
  return out.slice(0, 3);
}

// =====================================================================
// Web Push alerts (VAPID) — free standard push, no vendor.
// Key resolution: VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY env vars win;
// otherwise the pair the owner generated/saved in Admin
// (`vapid_json` setting). The private key never leaves the server.
// =====================================================================
async function vapidKeys(ctx: Ctx): Promise<(VapidKeys & { source: "env" | "saved" }) | null> {
  const envPublic = await envValue(ctx, "VAPID_PUBLIC_KEY");
  const envPrivate = await envValue(ctx, "VAPID_PRIVATE_KEY");
  const envSubject = await envValue(ctx, "VAPID_SUBJECT");
  if (envPublic && envPrivate && isValidVapidPublicKey(envPublic) && isValidVapidPrivateKey(envPrivate)) {
    return { publicKey: envPublic, privateKey: envPrivate, subject: envSubject ?? "https://owlget.vercel.app", source: "env" };
  }
  const raw = await getSettingValue(ctx, "vapid_json");
  if (raw) {
    try {
      const c = JSON.parse(raw) as Partial<VapidKeys>;
      if (c.publicKey && c.privateKey && isValidVapidPublicKey(c.publicKey) && isValidVapidPrivateKey(c.privateKey)) {
        return { publicKey: c.publicKey, privateKey: c.privateKey, subject: envSubject ?? c.subject ?? "https://owlget.vercel.app", source: "saved" };
      }
    } catch { /* malformed */ }
  }
  return null;
}

/**
 * Send one alert to every device the caller subscribed. Expired
 * subscriptions (push service 404/410) are pruned. Returns honest
 * counts; with no VAPID keys or no subscriptions it sends nothing
 * and says so in the counts (sent 0) — never a fake success.
 */
async function sendPushToScope(
  ctx: Ctx,
  scope: Scope,
  payload: PushPayload,
): Promise<{ sent: number; failed: number; removed: number; configured: boolean }> {
  const keys = await vapidKeys(ctx);
  if (!keys) return { sent: 0, failed: 0, removed: 0, configured: false };
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, scope.visible));
  let sent = 0, failed = 0, removed = 0;
  for (const row of rows) {
    const r = await sendWebPush(keys, { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth }, payload);
    if (r.ok) sent++;
    else if (r.expired) {
      await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.id, row.id));
      removed++;
    } else failed++;
  }
  return { sent, failed, removed, configured: true };
}

// =====================================================================
// Free one-prompt agent rails — Shop MCP, UCP discovery, browser-agent
// handoff. Everything here is free and keyless by design (Omar's rule:
// no paid checkout APIs — no Zinc, no Rye, no CartAI):
//
//  1. Shop MCP (https://mcp.shop.com/) — Shopify's hosted, free MCP
//     server. Anonymous tool calls over plain HTTP POST search the
//     Shopify catalog (search_catalog / lookup_catalog), build carts
//     and create REAL checkouts (create_checkout) at Shopify stores.
//     Paying still happens on the store's own checkout page (Shop
//     Pay / card / wallet as the store offers); complete_checkout
//     needs the shopper's own Shop sign-in, which a web app cannot
//     hold for them, so Owlget prepares the checkout and hands over
//     its continue_url. Verified live at build time (search → cart →
//     checkout, anonymous, no key, no cost).
//  2. UCP discovery — stores that publish a Universal Commerce
//     Protocol profile at /.well-known/ucp declare their agent
//     checkout themselves. Owlget reads that profile and, when the
//     store's own UCP/MCP endpoint answers, can open the checkout
//     there too. Most non-Shopify retailers do not publish one yet
//     (checked live: MediaMarkt 404s) — those fall to route 3.
//  3. Browser-agent handoff — for every other retailer, Owlget
//     prepares a ready-to-run task package for the free open-source
//     browser agents (Stagehand / browser-use) powered by the user's
//     own free Gemini/Groq key, running on the USER's machine. The
//     package's stop rules are absolute: the agent never enters
//     payment details, passwords or codes, and stops at sign-in,
//     CAPTCHA or the payment step — the user confirms those, and
//     only those, themselves.
// =====================================================================
const SHOP_MCP_ENDPOINT = "https://mcp.shop.com/";
const MCP_PROTOCOL_VERSION = "2026-07-28";
// getAgentStatus probe cache (10 min): opening the agent panel
// must not hammer the catalog with a live call every time.
let shopProbeCache: { at: number; live: boolean } | null = null;

type JsonRec = Record<string, unknown>;
function asRec(v: unknown): JsonRec | null {
  return v != null && typeof v === "object" && !Array.isArray(v) ? (v as JsonRec) : null;
}
function asStr(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}
function asNum(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// One MCP tool call as a single HTTP POST (the 2026-07-28 MCP
// revision Shop MCP speaks: protocol metadata travels in headers +
// the params _meta block; there is no session to open first).
// Returns the tool's UCP document, or null on ANY failure — callers
// always have an honest fallback, never a fake success.
async function mcpToolCall(endpoint: string, tool: string, args: JsonRec, timeoutMs = 20000): Promise<JsonRec | null> {
  if (!isPublicHttpsUrl(endpoint)) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await safeFetch(endpoint, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
          "Mcp-Method": "tools/call",
          "Mcp-Name": tool,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: tool,
            arguments: args,
            _meta: {
              "io.modelcontextprotocol/protocolVersion": MCP_PROTOCOL_VERSION,
              "io.modelcontextprotocol/clientCapabilities": {},
              "io.modelcontextprotocol/clientInfo": { name: "owlget", version: "1.0" },
            },
          },
        }),
      });
      if (!res.ok) return null;
      const raw = await res.text();
      // Streamable HTTP answers either plain JSON or an SSE stream.
      let payload: unknown = null;
      try {
        payload = JSON.parse(raw);
      } catch {
        for (const line of raw.split("\n")) {
          const t = line.trim();
          if (t.startsWith("data:")) {
            try { payload = JSON.parse(t.slice(5)); } catch { /* keep scanning */ }
          }
        }
      }
      const root = asRec(payload);
      if (!root || root.error) return null;
      const result = asRec(root.result);
      if (!result || result.isError === true) return null;
      const structured = asRec(result.structuredContent);
      if (structured) return structured;
      const content = Array.isArray(result.content) ? result.content : [];
      for (const part of content) {
        const p = asRec(part);
        const text = p ? asStr(p.text) : null;
        if (text) {
          try {
            const doc = asRec(JSON.parse(text));
            if (doc) return doc;
          } catch { /* not a JSON document part */ }
        }
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

// The profile stores a country NAME ("Germany"); Shop's context
// wants an ISO code. Unknown names fall back to DE (the user's home
// market) rather than guessing a delivery country silently — the
// catalog search only ranks/filters by it; prices stay the stores'.
const COUNTRY_ISO: Record<string, string> = {
  germany: "DE", deutschland: "DE", austria: "AT", österreich: "AT", oesterreich: "AT",
  switzerland: "CH", schweiz: "CH", france: "FR", spain: "ES", españa: "ES", espana: "ES",
  italy: "IT", italia: "IT", netherlands: "NL", nederland: "NL", poland: "PL", polska: "PL",
  turkey: "TR", türkiye: "TR", turkiye: "TR", "united kingdom": "GB", uk: "GB",
  "united states": "US", usa: "US", belgium: "BE", belgië: "BE", denmark: "DK", sweden: "SE",
  norway: "NO", finland: "FI", portugal: "PT", greece: "GR", ireland: "IE",
  "czech republic": "CZ", hungary: "HU", romania: "RO", croatia: "HR", slovakia: "SK", slovenia: "SI",
};
function countryIso(country: string): string {
  const c = country.trim();
  if (/^[A-Za-z]{2}$/.test(c)) return c.toUpperCase();
  return COUNTRY_ISO[c.toLowerCase()] ?? "DE";
}

// One catalog product, reduced to the variant Owlget would buy: the
// cheapest in-currency variant, with everything the offer + the
// agent checkout need. Prices in the catalog are minor units of the
// variant's own currency; Owlget only ever quotes EUR, so non-EUR
// variants are skipped, never converted at an invented rate.
type ShopHit = {
  title: string;
  imageUrl: string | null;
  variantId: string;
  shopDomain: string;
  sellerName: string;
  priceCents: number;
  deliveryCents: number | null;
  available: boolean;
  condition: string | null;
  productUrl: string;
  checkoutUrl: string | null;
};
function parseShopHits(doc: JsonRec): ShopHit[] {
  const hits: ShopHit[] = [];
  const products = Array.isArray(doc.products) ? doc.products : [];
  for (const rawP of products) {
    const p = asRec(rawP);
    if (!p) continue;
    const pTitle = asStr(p.title) ?? "";
    const pMedia = Array.isArray(p.media) ? p.media : [];
    const pImage = pMedia.length > 0 ? asStr(asRec(pMedia[0])?.url) : null;
    const variants = Array.isArray(p.variants) ? p.variants : [];
    // One hit per condition class (new / refurbished): a store
    // selling the same product new AND used contributes both rows,
    // each gated by its own class — never just the cheaper one.
    const byClass = new Map<string, ShopHit>();
    for (const rawV of variants) {
      const v = asRec(rawV);
      if (!v) continue;
      const price = asRec(v.price);
      const amount = price ? asNum(price.amount) : null;
      const currency = price ? asStr(price.currency) : null;
      if (amount == null || currency !== "EUR") continue;
      const variantId = asStr(v.id);
      const productUrl = asStr(v.url);
      if (!variantId || !productUrl) continue;
      const seller = asRec(v.seller);
      const rawSellerName = seller ? asStr(seller.name) : null;
      const sellerName = rawSellerName && !GENERIC_RETAILER_RE.test(rawSellerName.trim()) ? rawSellerName : "";
      let shopDomain = seller ? asStr(seller.domain) : null;
      if (!shopDomain && seller) {
        try { shopDomain = new URL(asStr(seller.url) ?? "").hostname; } catch { shopDomain = null; }
      }
      if (!shopDomain) continue;
      const displaySellerName = sellerName || retailerFromUrl(`https://${shopDomain}/`);
      const avail = asRec(v.availability);
      const available = avail ? avail.available === true : false;
      // Delivery: the cheapest shipping option the catalog itself
      // states for this variant (EUR only) — null when it states
      // none, so the total stays honestly "price + delivery at
      // checkout" instead of inventing a shipping figure.
      let deliveryCents: number | null = null;
      const fulfillment = asRec(v.fulfillment);
      const methods = fulfillment && Array.isArray(fulfillment.methods) ? fulfillment.methods : [];
      for (const rawM of methods) {
        const m = asRec(rawM);
        if (!m || m.type !== "shipping") continue;
        const options = Array.isArray(m.options) ? m.options : [];
        for (const rawO of options) {
          const o = asRec(rawO);
          const total = o ? asRec(o.total) : null;
          const tAmount = total ? asNum(total.amount) : null;
          const tCurrency = total ? asStr(total.currency) : null;
          if (tAmount != null && tCurrency === "EUR" && (deliveryCents == null || tAmount < deliveryCents)) deliveryCents = tAmount;
        }
      }
      const vMedia = Array.isArray(v.media) ? v.media : [];
      const imageUrl = (vMedia.length > 0 ? asStr(asRec(vMedia[0])?.url) : null) ?? pImage;
      const condArr = Array.isArray(v.condition) ? v.condition.map((c) => String(c).toLowerCase()) : [];
      // Owlget's condition vocabulary is exactly "new" | "refurbished"
      // (the headline rule keys on it): every used-family catalog
      // value (secondhand, used, pre-owned, renewed, open-box…)
      // normalizes to "refurbished", so used stock can never
      // headline as if it were new — the AirPods rule, applied to
      // the catalog too.
      // Used-family wins over a stray "new" tag on the same variant.
      let condition: string | null = condArr.some((c) => /second|used|pre.?owned|renewed|refurb|open.?box|like.?new|gebraucht|exzellent|excellent/.test(c))
        ? "refurbished"
        : condArr.includes("new") ? "new" : (condArr[0] ?? null);
      if (condition == null) {
        // Some used-goods stores grade stock through an option
        // (Zustand/Condition) instead of the condition field.
        const opts = Array.isArray(v.options) ? v.options : [];
        for (const rawO of opts) {
          const o = asRec(rawO);
          if (o && /zustand|condition|grade|état|estado/i.test(asStr(o.name) ?? "")) {
            const label = asStr(o.label) ?? "";
            if (/exzellent|excellent|sehr gut|very good|gut|good|akzeptabel|acceptable|refurb|erneuert|gebraucht/i.test(label)) condition = "refurbished";
          }
        }
      }
      const hit: ShopHit = {
        title: asStr(v.title) ?? pTitle,
        imageUrl,
        variantId,
        shopDomain,
        sellerName: displaySellerName,
        priceCents: amount,
        deliveryCents,
        available,
        condition,
        productUrl,
        checkoutUrl: asStr(v.checkout_url),
      };
      // Within one class, prefer an available variant; among
      // equals, the cheapest.
      const cls = hit.condition ?? "new";
      const prev = byClass.get(cls);
      if (!prev || (hit.available && !prev.available) || (hit.available === prev.available && hit.priceCents < prev.priceCents)) byClass.set(cls, hit);
    }
    for (const h of byClass.values()) hits.push(h);
  }
  return hits;
}

// Does a catalog hit actually name the product that was asked for?
// Same exactness bar as the web pipeline: a stated model code must
// appear in the title; otherwise at least half the distinctive
// tokens must.
function shopHitMatches(hit: ShopHit, product: string): boolean {
  if (hasWrongSiblingModel(hit.title, hit.productUrl, product)) return false;
  const codes = modelCodes(product);
  if (codes.length > 0) {
    const hay = hit.title.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (codes.some((c) => c.length >= 3 && hay.includes(c.toUpperCase().replace(/[^A-Z0-9]/g, "")))) return true;
    // A catalog title silent on the model code can still be the
    // product (merchants title loosely) — fall through to tokens.
  }
  return titleMatchesProduct(hit.title, product);
}

function shopHitToOffer(h: ShopHit): Offer {
  return {
    retailer: h.sellerName,
    priceCents: h.priceCents,
    url: h.productUrl,
    urlKind: "product",
    note: "Shop catalog (Shopify) · price, stock and photo from the store's own catalog entry",
    totalCents: h.priceCents + (h.deliveryCents ?? 0),
    deliveryCents: h.deliveryCents,
    score: 0,
    sellerType: "retailer",
    verifiedFromSource: true,
    stock: h.available ? "in" : "out",
    condition: h.condition ?? undefined,
    title: h.title,
    imageUrl: h.imageUrl,
    apiSource: "Shop catalog",
    shopVariantId: h.variantId,
    shopDomain: h.shopDomain,
    shopCheckoutUrl: h.checkoutUrl,
  };
}

// Live catalog search on the free Shop MCP. Never throws: any
// failure (network, protocol change, no results) returns [] and the
// web pipeline carries on alone — the merge simply does not happen.
async function shopSearchOffers(product: string, country: string): Promise<Offer[]> {
  try {
    const doc = await mcpToolCall(SHOP_MCP_ENDPOINT, "search_catalog", {
      catalog: {
        query: product,
        context: { address_country: countryIso(country), currency: "EUR" },
        pagination: { limit: 10 },
      },
    });
    if (!doc) return [];
    const seen = new Set<string>();
    return parseShopHits(doc)
      .filter((h) => shopHitMatches(h, product) && !isJunkScrapeTitle(h.title) && !isJunkProductImage(h.imageUrl))
      .filter((h) => (seen.has(h.variantId) ? false : (seen.add(h.variantId), true)))
      .map(shopHitToOffer)
      .sort((a, b) => a.totalCents - b.totalCents)
      .slice(0, 6);
  } catch {
    return [];
  }
}

// Resolve a product page found on the open web to its catalog
// variant — the bridge that lets a web offer from a Shopify store
// still get a real agent checkout.
async function shopLookupHits(productUrl: string, country: string): Promise<ShopHit[]> {
  try {
    const doc = await mcpToolCall(SHOP_MCP_ENDPOINT, "lookup_catalog", {
      catalog: { ids: [productUrl], context: { address_country: countryIso(country), currency: "EUR" } },
    });
    if (!doc) return [];
    return parseShopHits(doc);
  } catch {
    return [];
  }
}

type ShopCheckout = {
  continueUrl: string;
  totalCents: number | null;
  currency: string | null;
  status: string | null;
  ucpVersion: string | null;
  paymentHandlers: string[];
};
// Create a REAL checkout for one variant. With `shop` null the call
// goes to a store's own UCP endpoint (which serves its own store);
// otherwise it goes through the hosted Shop MCP. The checkout is
// only PREPARED — paying happens on the store's checkout page the
// continue_url opens (or, for a Shop-signed-in shopper, in Shop).
async function shopCreateCheckout(endpoint: string, shop: string | null, variantId: string, quantity = 1): Promise<ShopCheckout | null> {
  const args: JsonRec = { checkout: { line_items: [{ item: { id: variantId }, quantity }] } };
  if (shop) args.shop = shop;
  const doc = await mcpToolCall(endpoint, "create_checkout", args, 25000);
  if (!doc) return null;
  const continueUrl = asStr(doc.continue_url);
  if (!continueUrl || !isPublicHttpsUrl(continueUrl)) return null;
  let totalCents: number | null = null;
  const totals = Array.isArray(doc.totals) ? doc.totals : [];
  for (const rawT of totals) {
    const t = asRec(rawT);
    if (t && t.type === "total") totalCents = asNum(t.amount);
  }
  const ucp = asRec(doc.ucp);
  const handlers = ucp ? asRec(ucp.payment_handlers) : null;
  return {
    continueUrl,
    totalCents,
    currency: asStr(doc.currency),
    status: asStr(doc.status),
    ucpVersion: ucp ? asStr(ucp.version) : null,
    paymentHandlers: handlers ? Object.keys(handlers) : [],
  };
}

// ---- UCP discovery: the store's own agent-commerce profile ----
type UcpProfile = {
  host: string;
  supported: boolean;
  version: string | null;
  capabilities: string[];
  paymentHandlers: string[];
  mcpEndpoint: string | null;
};
const ucpProfileCache = new Map<string, { at: number; profile: UcpProfile }>();
async function discoverUcp(rawHost: string): Promise<UcpProfile> {
  const host = rawHost.replace(/^https?:\/\//i, "").split("/")[0]!.toLowerCase();
  const cached = ucpProfileCache.get(host);
  if (cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.profile;
  const profile: UcpProfile = { host, supported: false, version: null, capabilities: [], paymentHandlers: [], mcpEndpoint: null };
  if (!isPublicHttpsUrl(`https://${host}/`)) { ucpProfileCache.set(host, { at: Date.now(), profile }); return profile; }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await safeFetch(`https://${host}/.well-known/ucp`, {
        signal: ctrl.signal,
        headers: { Accept: "application/json", "User-Agent": "Owlget/1.0 (UCP discovery)" },
      });
      if (res.ok) {
        const doc = asRec(await res.json().catch(() => null));
        const ucp = doc ? asRec(doc.ucp) : null;
        if (ucp) {
          profile.supported = true;
          profile.version = asStr(ucp.version);
          const caps = asRec(ucp.capabilities);
          if (caps) profile.capabilities = Object.keys(caps);
          const handlers = asRec(ucp.payment_handlers);
          if (handlers) profile.paymentHandlers = Object.keys(handlers);
          const services = asRec(ucp.services);
          const shopping = services && Array.isArray(services["dev.ucp.shopping"]) ? (services["dev.ucp.shopping"] as unknown[]) : [];
          for (const rawS of shopping) {
            const s = asRec(rawS);
            if (s && s.transport === "mcp") {
              profile.mcpEndpoint = isPublicHttpsUrl(asStr(s.endpoint)) ? asStr(s.endpoint) : null;
              if (profile.mcpEndpoint) break;
            }
          }
        }
      }
      try { await res.body?.cancel(); } catch { /* ignore */ }
    } finally {
      clearTimeout(timer);
    }
  } catch { /* no profile — the store simply does not publish one */ }
  ucpProfileCache.set(host, { at: Date.now(), profile });
  return profile;
}

// When a store publishes UCP but the product is not in the hosted
// Shop catalog, try the store's OWN UCP/MCP endpoint directly: same
// tools, served by the store itself. Best-effort — any failure just
// means the handoff stays the product page.
async function ucpStoreCheckout(profile: UcpProfile, productTitle: string, quantity = 1): Promise<ShopCheckout | null> {
  if (!profile.mcpEndpoint) return null;
  try {
    const doc = await mcpToolCall(profile.mcpEndpoint, "search_catalog", {
      catalog: { query: productTitle, pagination: { limit: 5 } },
    }, 15000);
    if (!doc) return null;
    const hits = parseShopHits(doc);
    const hit = hits.find((h) => h.available && shopHitMatches(h, productTitle)) ?? null;
    if (!hit) return null;
    return await shopCreateCheckout(profile.mcpEndpoint, null, hit.variantId, quantity);
  } catch {
    return null;
  }
}

// ---- Browser-agent handoff package (Stagehand / browser-use) ----
// For retailers with no agent checkout at all, this is the honest
// free route: a ready-to-run task for the open-source browser agents
// on the USER's own machine, driven by their own free Gemini/Groq
// key. The stop rules are the product: the agent fills the basket
// and walks to the checkout door — sign-in, CAPTCHA and payment are
// the user's, always.
function browserAgentHandoff(offer: Offer, totalCents: number, deliveryAtCheckout: boolean, quantity = 1) {
  const startUrl = checkoutDeepLink(offer, quantity);
  const title = offer.title?.trim() ? offer.title.trim() : offer.retailer;
  const totalText = deliveryAtCheckout
    ? `The item price is €${(offer.priceCents / 100).toFixed(2)} each${quantity > 1 ? ` for ${quantity}` : ""}; delivery is added at checkout.`
    : `The expected total is €${(totalCents / 100).toFixed(2)} including delivery${quantity > 1 ? ` for ${quantity} items` : ""}.`;
  const task = [
    `Open ${startUrl} — the exact product page for "${title}" at ${offer.retailer}.`,
    `Add exactly this item to the basket (quantity ${quantity}), open the basket and proceed to the checkout.`,
    totalText,
    "If the basket total for this item differs from that figure, stop and report the difference instead of continuing.",
    "STOP and hand control back to the user as soon as the site asks for any of: sign-in or account creation, a CAPTCHA or bot check, a delivery-address form, or payment details.",
    "Never type payment details, passwords, card numbers or one-time codes. The user finishes sign-in and payment themselves.",
  ].join(" ");
  const stopRules = [
    "Stop at sign-in or account creation — the user signs in themselves.",
    "Stop at any CAPTCHA or bot check — never solve one for the user.",
    "Stop before payment details — never type a card number, password or one-time code.",
    "Stop if the item or total differs from this package — report it instead of improvising.",
  ];
  // Approve-once worker job: the free everywhere route. The worker
  // (worker/run.mjs in the Owlget package) runs on the user's machine
  // with a persistent per-retailer profile, fills basket + checkout
  // deterministically (Stagehand v4 AI only as fallback), verifies the
  // visible total against this approved cap, and stops at payment.
  const workerJob = JSON.stringify({
    version: 1, retailer: offer.retailer, productTitle: title, startUrl,
    priceCents: offer.priceCents, deliveryCents: deliveryAtCheckout ? null : offer.deliveryCents,
    quantity, maxDeliveryCents: 1500, approvedAt: new Date().toISOString(), stopAt: "payment",
  }, null, 2);
  const workerCommand = "cd worker && npm install && node run.mjs job.json  # save the job JSON above as job.json first";
  const stagehandTs = [
    "// Owlget checkout worker — free & open source, runs on YOUR computer.",
    "// Preferred: save the worker job JSON and run:  cd worker && npm install && node run.mjs job.json",
    "// Stagehand v4 (github.com/browserbase/stagehand):  npm install @browserbasehq/stagehand@4.5.0 'zod@~4.4.3'",
    "// One free key in your shell first:  export GEMINI_API_KEY=<your free key>",
    'import { localBrowser, Stagehand } from "@browserbasehq/stagehand";',
    "",
    'const browser = await localBrowser.launch({ userDataDir: "./owlget-profile" });',
    "const stagehand = await Stagehand.create({",
    "  browser,",
    '  model: { modelName: "google/gemini-2.5-flash", apiKey: process.env.GEMINI_API_KEY },',
    "});",
    "const [page] = await browser.context.pages();",
    `await page.goto(${JSON.stringify(startUrl)});`,
    `await stagehand.act(${JSON.stringify(task)});`,
    "// STOP RULE: never payment details, passwords, codes or CAPTCHA.",
    "// Finish sign-in / CAPTCHA / payment yourself in this browser window.",
  ].join("\n");
  const browserUsePy = [
    "# Owlget checkout worker — free & open source, runs on YOUR computer.",
    "# Preferred: save the worker job JSON and run the Node worker (see README).",
    "# browser-use (github.com/browser-use/browser-use):  pip install 'browser-use==1.0.2'",
    "# One free key in your shell first:  export GOOGLE_API_KEY=<your free key>",
    "from browser_use import Agent, Browser, ChatGoogle",
    "",
    `agent = Agent(task=${JSON.stringify(task)}, llm=ChatGoogle(model="gemini-2.5-flash"), browser=Browser("chromium", user_data_dir="./owlget-profile"))`,
    "agent.run_sync()",
    "# STOP RULE: never payment details, passwords, codes or CAPTCHA.",
    "# Finish sign-in / CAPTCHA / payment yourself in the browser window it opens.",
  ].join("\n");
  return { startUrl, task, stopRules, stagehandTs, browserUsePy, workerJob, workerCommand };
}

// Final-result cache (10 min, per process): the evidence cache alone
// still re-ran LLM extraction, retailer APIs, image/link checks and
// Shop merge on every repeat search (~1.3s live for an identical
// repeat). A repeat of the same ask now returns the validated
// report directly; "Search again" (forceFresh) and scanned links
// always re-run live. Only priced results are cached.
const searchResultCache = new Map<string, { at: number; result: { offers: Offer[]; verdict: string; checkedAt: string; sources: string[] } }>();
export function __clearSearchCachesForTests(): void { searchResultCache.clear(); evidenceCache.clear(); linkCheckCache.clear(); }

async function searchOffers(
  ctx: Ctx,
  product: string,
  budgetCents: number | null,
  langOpt?: UiLang,
  payMode: "cash" | "installments" = "cash",
  termMonthsPref: number | null = null,
  opts?: { forceFresh?: boolean; scannedUrl?: string | null; profileKey?: string | null },
): Promise<{ offers: Offer[]; verdict: string; checkedAt: string; sources: string[] }> {
  const prof = await profileLocale(ctx, opts?.profileKey ?? "profile_json");
  const lang = langOpt ?? prof.lang;
  const resultCacheKey = [lang, prof.country.toUpperCase(), payMode, termMonthsPref ?? "", budgetCents ?? "", product.trim().toLowerCase()].join("|");
  if (!opts?.forceFresh && !opts?.scannedUrl) {
    const hit = searchResultCache.get(resultCacheKey);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return JSON.parse(JSON.stringify(hit.result)) as typeof hit.result;
  }
  const searchStartedAt = Date.now();
  const T = VERDICT_T[lang];
  // The free Shop catalog search runs in parallel with the web
  // evidence pipeline and merges at the end (see below) — it never
  // blocks or breaks the web search: any failure resolves to [].
  const barcode = /^\d{8,14}$/.test(product.trim()) ? product.trim() : null;
  const searchProduct = barcode ? `EAN ${barcode}` : product;
  const shopPromise = shopSearchOffers(searchProduct, prof.country);
  // Refurbished stock may headline ONLY when the user's own words
  // asked for it — the one headline rule (headlineEligible).
  const allowRefurb = wantsRefurbished(product);
  const checkedAt = new Date();
  const scannedUrl = opts?.scannedUrl && /^https:\/\//i.test(opts.scannedUrl) ? opts.scannedUrl : null;
  const { items: evidenceItems, sources, providerNote } = await gatherEvidence(ctx, searchProduct, lang, { ...opts, country: prof.country });

  // ---- Pass 1: deterministic price parsing over all evidence ----
  // Per item, keep only prices in a clean context (not discounts, RRPs
  // or vouchers). Then find the consensus band: the price range where
  // independent shops agree. Outliers (a €100 discount banner on a €230
  // product page) fall outside the band and are dropped.
  type ItemPrices = { it: EvidenceItem; good: number[]; tier: number };
  const itemPrices: ItemPrices[] = [];
  for (const it of evidenceItems) {
    // The user's own scanned/pasted product link is authoritative:
    // it IS the exact product page they pointed at, so the relevance
    // and category heuristics below (built for open-web results) do
    // not apply to it — only its own parsed price matters.
    const isScanned = scannedUrl != null && it.url === scannedUrl;
    if (!isScanned && !(barcode && `${it.title} ${it.url ?? ""} ${it.text}`.includes(barcode)) && !offerRelevant(it.title, it.url, it.text, product)) continue;
    // Only concrete product pages count as offers — for EVERY search,
    // not just exact-model ones: never content pages, shop search
    // pages, homepages or list/category pages. Category pages carry
    // other products' prices and their links land on a wall of
    // products, not the offer — the broken-links failure.
    if (!isScanned && it.url && isCategoryOrSearchUrl(it.url)) continue;
    // A result whose own headline calls itself a review / test /
    // buying guide / best-of list is an article, not an offer — its
    // printed prices are editorial, and its link lands on content.
    if (!isScanned && isGuideTitle(it.title)) continue;
    if (isJunkScrapeTitle(it.title)) continue;
    if (it.url && !/^https:\/\//i.test(it.url)) continue;
    // Never present used/refurbished stock as a normal offer: reject
    // pages whose URL marks them as refurbished/second-hand outlets.
    if (it.url && /refurbished|secondhand|second-hand|b-ware/i.test(it.url)) continue;
    if (/\b(b[-\u2010-\u2015]ware|refurbished)\b/i.test(it.title)) continue;
    // Category/landing pages carry other products' prices: a real
    // product URL for a model-coded product contains a digit (model
    // code, article number or item id) in its path.
    if (!isScanned && modelCodes(product).length > 0 && it.url) {
      try {
        if (!/\d/.test(new URL(it.url).pathname)) continue;
      } catch { /* keep unparsable URLs */ }
    }
    const good = [...new Set(parseEuroPricesCtx(`${it.title}\n${it.text}`).filter((x) => !x.bad && x.cents >= 1500).map((x) => x.cents))];
    if (good.length > 0) itemPrices.push({ it, good, tier: domainTier(it.url, modelCodes(product).length === 0) });
  }
  const tier12 = itemPrices.filter((x) => x.tier <= 2);
  const pool = (tier12.length > 0 ? tier12 : itemPrices).flatMap((x) => x.good);
  let bandLow = 0;
  let bandHigh = Number.POSITIVE_INFINITY;
  if (pool.length > 0) {
    const sorted = [...pool].sort((a, b) => a - b);
    let bestC = sorted[0]!;
    let bestN = -1;
    for (const c of sorted) {
      const n = sorted.filter((x) => Math.abs(x - c) <= c * 0.12).length;
      if (n > bestN || (n === bestN && c < bestC)) { bestN = n; bestC = c; }
    }
    bandLow = Math.round(bestC * 0.78);
    bandHigh = Math.round(bestC * 1.4);
  }
  type Cand = Offer & { total: number; niche: boolean; title: string };
  const cands = new Map<string, Cand>();
  const pushCand = (o: Offer, niche: boolean) => {
    const key = `${o.retailer.toLowerCase()}|${o.priceCents}|${o.url ?? ""}`;
    if (!cands.has(key)) cands.set(key, { ...o, total: o.priceCents, niche, title: "" });
  };
  for (const { it, good, tier } of itemPrices) {
    if (tier === 3 && tier12.length > 0) continue;
    const inBand = good.filter((c) => c >= bandLow && c <= bandHigh);
    if (inBand.length === 0) continue;
    const price = Math.min(...inBand);
    const delivery = parseDeliveryCents(it.text);
    const retailer = retailerFromUrl(it.url);
    const ids = parseIdentifiers(it.text);
    const noteParts: string[] = [];
    if (delivery === 0) noteParts.push(T.deliveryFree);
    else if (delivery != null) noteParts.push(T.delivery(fmtEur(delivery, lang)));
    noteParts.push(T.checkedAt(fmtTime(checkedAt, lang)));
    pushCand(
      { retailer, priceCents: price, url: it.url, urlKind: "product" as const, note: noteParts.join(" · "), totalCents: price, deliveryCents: delivery, score: 0, sellerType: "retailer", modelNumber: ids.modelNumber, ean: ids.ean, mpn: ids.mpn, imageUrl: it.imageUrl ?? null },
      isNiche(it.title, product),
    );
    const justAdded = cands.get(`${retailer.toLowerCase()}|${price}|${it.url ?? ""}`);
    if (justAdded) justAdded.title = it.title;
    const cand = cands.get(`${retailer.toLowerCase()}|${price}|${it.url ?? ""}`);
    if (cand && delivery != null) cand.total = price + delivery;
  }

  // ---- Pass 2: LLM extraction, validated against parsed prices ----
  // Only product pages are citable: category / list / blog evidence
  // is excluded here too, so the model can never dress a list page
  // (or a blog post that merely mentions a price) up as an offer.
  // The user's own scanned link stays citable — it is authoritative.
  const citable = evidenceItems.filter(
    (it) => !isJunkScrapeTitle(it.title) && ((scannedUrl != null && it.url === scannedUrl) || (!isGuideTitle(it.title) && (!it.url || !isCategoryOrSearchUrl(it.url)))),
  );
  const allowedUrls = new Set(citable.map((r) => r.url).filter((u): u is string => typeof u === "string"));
  const allParsed = new Set<number>();
  for (const it of citable) for (const c of parseEuroPrices(`${it.title}\n${it.text}`)) allParsed.add(c);
  const evidence = citable
    .map((r, i) => `[${i + 1}] ${r.title}\nSource: ${r.source}\nURL: ${r.url ?? "none"}\n${r.text.slice(0, 900)}`)
    .join("\n\n")
    .slice(0, 14000);
  const budgetLine = budgetCents != null
    ? `The buyer's maximum budget is €${(budgetCents / 100).toFixed(2)}.`
    : "The buyer has not set a budget.";
  const extractionPrompt = `You are Owlget, a shopping agent. Below are web search results for a product the user wants to buy: "${product}". ${budgetLine}\n\nExtract every concrete purchase offer for EXACTLY this product (same brand and model — exclude other models, earbuds when over-ear headphones are wanted, cases, ear pads and accessories): a named retailer or seller AND a specific price in euros that actually appears in the result text. Never invent or estimate a price. Convert prices like "EUR212,–" to 212. For each offer give the retailer name, the price in euros, the result URL it came from, and a one-line note (delivery, condition, or a caveat) only if the text supports it. Then write a short verdict (2-3 sentences) in ${LANG_NAME[lang]}: the cheapest real option, how it compares with the budget if one was set, and any trade-off worth knowing. If no result contains a concrete price, return an empty offers list and say so in the verdict.`;
  let extracted: z.infer<typeof extractionSchema> | null = null;
  // The LLM pass only re-names offers the deterministic pass already
  // priced (its verdict text is discarded). With 5+ deterministic
  // candidates it added seconds for no new prices — skip it. When
  // evidence is thin it still runs, but on a 7s deadline.
  if (cands.size < 5) {
    const fromProvider = await withDeadline(providerJson(
      ctx,
      `${extractionPrompt}\n\nRespond with JSON only, in exactly this shape: {"offers":[{"retailer":"...","priceEur":123.45,"url":"..." or null,"note":"..."}],"verdict":"..."}\n\nSEARCH RESULTS:\n${evidence}`,
    ), 7000, null);
    const checkedProvider = extractionSchema.safeParse(fromProvider);
    if (checkedProvider.success) extracted = checkedProvider.data;
  }
  if (!extracted && cands.size === 0) {
    try {
      extracted = await ctx.inference.complete(`${extractionPrompt}\n\nSEARCH RESULTS:\n${evidence}`, { schema: extractionSchema, timeout_secs: 60 });
    } catch { extracted = null; }
  }
  if (extracted) {
    for (const o of extracted.offers) {
      if (o.priceEur <= 0) continue;
      const cents = Math.round(o.priceEur * 100);
      const priceOk = [...allParsed].some((c) => Math.abs(c - cents) <= 150) && cents >= bandLow && cents <= bandHigh;
      if (!priceOk) continue;
      const url = o.url && allowedUrls.has(o.url) ? o.url : null;
      // Hallucinated or mismatched URLs never survive: the URL must be
      // one search actually returned (allowedUrls, above) AND a real
      // product page — category/search/home links are dropped here too.
      if (url && isCategoryOrSearchUrl(url)) continue;
      if (url && !/^https:\/\//i.test(url)) continue;
      // Same honesty guards as pass 1: no refurbished/B-ware/used stock
      // presented as a normal new offer, and no category-page prices.
      if (url && /refurbished|secondhand|second-hand|b-ware/i.test(url)) continue;
      if (/\b(b[-\u2010-\u2015]ware|refurbished|gebraucht|secondhand|second hand|pre-owned|near-new|neuwertig)\b/i.test(o.note ?? "")) continue;
      if (modelCodes(product).length > 0 && url) {
        try {
          if (!/\d/.test(new URL(url).pathname)) continue;
        } catch { /* keep */ }
      }
      if (!offerRelevant(o.retailer, url, "", product) && modelCodes(product).length > 0 && !o.retailer.toUpperCase().replace(/[^A-Z0-9]/g, "").includes(modelCodes(product)[0]!)) {
        // LLM offers carry no title; relevance is enforced via the URL page
        // in pass 1 — accept LLM offers only when their URL page was relevant.
        const page = evidenceItems.find((e) => e.url === url);
        if (page && !offerRelevant(page.title, page.url, page.text, product)) continue;
        if (!page && url) continue;
      }
      pushCand(
        { retailer: o.retailer, priceCents: cents, url, urlKind: "product" as const, note: o.note || T.checkedAt(fmtTime(checkedAt, lang)), totalCents: cents, deliveryCents: null, score: 0, sellerType: "retailer" },
        false,
      );
      // Carry the source page's exact product title onto the offer —
      // the buy flow shows and files THIS title, never the bare
      // search query, and refuses offers with no exact title at all.
      if (url) {
        const cand = cands.get(`${o.retailer.toLowerCase()}|${cents}|${url}`);
        const page = evidenceItems.find((e) => e.url === url);
        if (cand && page?.title) { cand.title = page.title; cand.imageUrl = page.imageUrl ?? cand.imageUrl ?? null; }
      }
    }
  }

  // ---- Pass 3: official retailer APIs (eBay Browse, Amazon PA-API) ----
  // Prices straight from the retailer's own systems — no scraping, no
  // parsing. They join the same dedupe/scoring pipeline below; when web
  // evidence produced a consensus band, a light sanity window around it
  // still drops wild API outliers (wrong-variant listings).
  const apiSettled = await Promise.allSettled([
    ebayBrowseOffers(ctx, product, prof.country),
    amazonPaapiOffers(ctx, product),
    awinOffers(ctx, product),
  ]);
  const apiOffers: ApiOffer[] = apiSettled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  for (const a of apiOffers) {
    if (pool.length > 0 && (a.priceCents < bandLow * 0.7 || a.priceCents > bandHigh * 1.3)) continue;
    const noteParts: string[] = [];
    if (a.deliveryCents === 0) noteParts.push(T.deliveryFree);
    else if (a.deliveryCents != null) noteParts.push(T.delivery(fmtEur(a.deliveryCents, lang)));
    noteParts.push(T.checkedAt(fmtTime(checkedAt, lang)));
    pushCand(
      {
        retailer: a.retailer, priceCents: a.priceCents, url: a.url, urlKind: "product" as const, note: noteParts.join(" · "),
        totalCents: a.priceCents, deliveryCents: a.deliveryCents, score: 0,
        sellerType: a.retailer === "eBay" ? "marketplace" : "retailer",
        apiSource: a.apiSource, sellerName: a.sellerName, sellerRatingPct: a.sellerRatingPct, sellerReviews: a.sellerReviews,
        verifiedFromSource: true, imageUrl: a.imageUrl,
      },
      false,
    );
    const cand = cands.get(`${a.retailer.toLowerCase()}|${a.priceCents}|${a.url ?? ""}`);
    if (cand) {
      cand.title = a.title;
      if (a.deliveryCents != null) cand.total = a.priceCents + a.deliveryCents;
    }
  }
  const allSources = [...sources];
  if (apiOffers.some((a) => a.retailer === "eBay")) allSources.push("eBay API");
  if (apiOffers.some((a) => a.retailer === "Amazon")) allSources.push("Amazon API");
  if (apiOffers.some((a) => a.apiSource === "Awin feed")) allSources.push("Awin feed");

  let candList = [...cands.values()];
  // If any non-niche offers exist, niche results never headline.
  const nonNiche = candList.filter((c) => !c.niche);
  if (nonNiche.length > 0) candList = nonNiche;
  // ONE offer per retailer website: the same shop never appears twice
  // (geizhals.de/.eu/.at are one brand and collapse into one Geizhals
  // offer). Each retailer keeps its cheapest total price. Price
  // comparisons (aggregators, not shops) are capped at a single slot
  // once at least four real shops have verified offers.
  const AGGREGATORS = new Set(["idealo", "Geizhals", "billiger.de", "CHECK24"]);
  const byRetailer = new Map<string, Cand>();
  for (const c of candList) {
    const key = c.retailer.trim().toLowerCase();
    const prev = byRetailer.get(key);
    if (!prev || c.total < prev.total) byRetailer.set(key, c);
  }
  candList = [...byRetailer.values()];
  const directOffers = candList.filter((c) => !AGGREGATORS.has(c.retailer));
  if (directOffers.length >= 4) {
    const cheapestAgg = candList
      .filter((c) => AGGREGATORS.has(c.retailer))
      .sort((a, b) => a.total - b.total)
      .slice(0, 1);
    candList = [...directOffers, ...cheapestAgg];
  }
  // Generic query: recognised mainstream brands lead the report;
  // obscure/niche brands only fill remaining slots.
  let offers: Offer[] | null = null;
  if (modelCodes(product).length === 0) {
    const BRANDS = /sony|jbl|sennheiser|bose|beats|anker|soundcore|apple|airpods|samsung|philips|jabra|logitech|hyperx|steelseries|razer|audio-technica|beyerdynamic|marshall|bang & olufsen|bowers|edifier|skullcandy|pioneer|denon|shure|huawei|xiaomi|nothing|teufel|sonos|dyson|creative|plantronics|poly|jlab|urbanista|fresh 'n rebel|hama/i;
    const branded = candList.filter((c) => BRANDS.test(`${c.title} ${c.retailer}`));
    if (branded.length >= 3) {
      offers = branded
        .sort((a, b) => a.total - b.total || a.priceCents - b.priceCents)
        .slice(0, 8)
        .map(({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title, modelNumber, ean, mpn, imageUrl }) => ({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title: title ? cleanOfferTitle(title, url) : null, modelNumber: modelNumber ?? null, ean: ean ?? null, mpn: mpn ?? null, imageUrl: imageUrl ?? null }));
    } else if (branded.length > 0) {
      const rest = candList.filter((c) => !branded.includes(c));
      offers = [
        ...branded.sort((a, b) => a.total - b.total),
        ...rest.sort((a, b) => a.total - b.total),
      ].slice(0, 8).map(({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title, modelNumber, ean, mpn, imageUrl }) => ({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title: title ? cleanOfferTitle(title, url) : null, modelNumber: modelNumber ?? null, ean: ean ?? null, mpn: mpn ?? null, imageUrl: imageUrl ?? null }));
    }
  }
  if (!offers) {
    offers = candList
      .sort((a, b) => a.total - b.total || a.priceCents - b.priceCents)
      .slice(0, 8)
      .map(({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title, modelNumber, ean, mpn, imageUrl }) => ({ retailer, priceCents, url, urlKind, note, totalCents, deliveryCents, score, sellerType, title: title ? cleanOfferTitle(title, url) : null, modelNumber: modelNumber ?? null, ean: ean ?? null, mpn: mpn ?? null, imageUrl: imageUrl ?? null }));
  }

  // API-sourced offers carry facts the web pipeline cannot see (the
  // retailer's own seller rating, the API source badge); the slimming
  // maps above keep only display fields, so re-attach them here by key.
  {
    const byKey = new Map(candList.map((c) => [`${c.retailer.toLowerCase()}|${c.priceCents}|${c.url ?? ""}`, c]));
    offers = offers.map((o) => {
      const c = byKey.get(`${o.retailer.toLowerCase()}|${o.priceCents}|${o.url ?? ""}`);
      if (!c || (c.apiSource == null && c.sellerName == null)) return o;
      return {
        ...o,
        apiSource: c.apiSource ?? null,
        sellerName: c.sellerName ?? null,
        sellerRatingPct: c.sellerRatingPct ?? null,
        sellerReviews: c.sellerReviews ?? null,
      };
    });
  }

  // ---- True-cost enrichment: total incl. delivery (parsed from the
  // retailer's own page text), retailer type, and a transparent score
  // built ONLY from verified facts — delivery, retailer identity and
  // price position. No invented specs, returns or warranty claims.
  {
    const AGG = new Set(["idealo", "Geizhals", "billiger.de", "CHECK24"]);
    const sortedPrices = offers.map((o) => o.priceCents).sort((a, b) => a - b);
    const medianPrice = sortedPrices.length ? sortedPrices[Math.floor(sortedPrices.length / 2)]! : 0;
    // Map each offer URL to its full source-page text (Tavily Extract
    // pages are the long ones) so payment/seller/stock facts come from
    // the retailer's OWN page, not from a search snippet.
    const pageTextByUrl = new Map<string, string>();
    const imageByUrl = new Map<string, string>();
    for (const it of evidenceItems) { if (it.url) { const prev = pageTextByUrl.get(it.url) ?? ""; if (it.text.length > prev.length) pageTextByUrl.set(it.url, `${it.title}\n${it.text}`); if (it.imageUrl && !imageByUrl.has(it.url)) imageByUrl.set(it.url, it.imageUrl); } }
    offers = offers
      .map((o) => {
        // ONE delivery figure per offer, everywhere: the cost parsed
        // from the retailer's full page text (or returned by its API)
        // when the candidate was built. Re-parsing the short display
        // note here produced a SECOND, different figure for the same
        // offer (Conrad €4.99 in one place, €138.65 in another;
        // Amazon free here, €4.99 there) — the note is only a
        // fallback for offers that never got a page-level parse.
        const delivery = o.deliveryCents ?? parseDeliveryCents(o.note);
        const sellerType = AGG.has(o.retailer) ? "aggregator" : SELLER_CHAT_MARKETPLACE_RE.test(o.retailer) ? "marketplace" : "retailer";
        const totalCents = o.priceCents + (delivery ?? 0);
        let score = 70;
        if (delivery === 0) score += 10;
        else if (delivery != null) score -= Math.min(10, Math.round((delivery / Math.max(1, o.priceCents)) * 100));
        if (sellerType === "retailer") score += 10;
        if (sellerType === "aggregator") score -= 8;
        if (medianPrice > 0) score += Math.max(-12, Math.min(12, Math.round(((medianPrice - o.priceCents) / medianPrice) * 60)));
        score = Math.max(5, Math.min(99, score));
        const pageText = (o.url ? pageTextByUrl.get(o.url) : undefined) ?? o.note ?? "";
        const verifiedFromSource = pageText.length > 300 || o.apiSource != null;
        const inst = parseInstallment(pageText, o.priceCents);
        const parsedSeller = parseSellerInfo(pageText, o.retailer, o.url);
        // API offers have no page text to parse: keep the seller facts
        // the retailer's own API returned (eBay seller rating) instead
        // of overwriting them with "not verified".
        const seller = parsedSeller.name == null && parsedSeller.ratingPct == null && o.sellerName != null
          ? { name: o.sellerName, ratingPct: o.sellerRatingPct ?? null, reviews: o.sellerReviews ?? null, verified: o.sellerVerified ?? false, topRated: o.sellerTopRated ?? false, location: o.sellerLocation ?? null, returnsPolicy: o.returnsPolicy ?? null }
          : parsedSeller;
        const sc = parseStockCondition(pageText);
        const revM = /(\d[.,]\d)\s*(?:von\s*5|out of\s*5|\/\s*5|sterne|stars)/i.exec(pageText) ?? /(?:rating|bewertung)[^0-9]{0,16}(\d[.,]\d)/i.exec(pageText);
        const revC = /([\d.,\s]{2,12})\s*(?:bewertungen|reviews|ratings)/i.exec(pageText);
        const reviewRating = revM?.[1] ? Number(revM[1].replace(",", ".")) : null;
        const reviewCount = revC?.[1] ? (() => { const n = Number(revC[1].replace(/[.\s]/g, "")); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; })() : null;
        const trust = computeTrust({ retailer: o.retailer, sellerType, priceCents: o.priceCents, medianCents: medianPrice, seller, hasReturns: seller.returnsPolicy != null, knownRetailer: KNOWN_RETAILER_NAMES.has(o.retailer) || KNOWN_SHOP_HOSTS.has(o.retailer) || o.apiSource != null });
        // Blend the transparent trust score into the deal score for
        // marketplace offers so trusted sellers rank above risky ones
        // even when slightly pricier.
        const blended = sellerType === "marketplace" ? Math.round(score * 0.45 + trust.score * 0.55) : score;
        const hasInst = inst.monthlyCents != null;
        return {
          ...o, totalCents, deliveryCents: delivery, score: blended, sellerType,
          verifiedFromSource, stock: sc.stock, condition: sc.condition, deliveryTime: sc.deliveryTime,
          paymentType: (hasInst ? "both" : "cash") as "cash" | "both",
          monthlyCents: inst.monthlyCents,
          // Never invent a term/total from the user's preference:
          // only the source page's own term makes maths.
          termMonths: inst.termMonths,
          totalPayableCents: inst.totalPayableCents,
          depositCents: inst.depositCents, aprPercent: inst.aprPercent, financeProvider: inst.provider,
          reviewRating: reviewRating != null && reviewRating >= 1 && reviewRating <= 5 ? reviewRating : null, reviewCount,
          sellerName: seller.name, sellerRatingPct: seller.ratingPct, sellerReviews: seller.reviews,
          imageUrl: o.imageUrl ?? (o.url ? imageByUrl.get(o.url) ?? null : null),
          sellerVerified: seller.verified, sellerTopRated: seller.topRated, sellerLocation: seller.location,
          returnsPolicy: seller.returnsPolicy, trustScore: trust.score, trustLabel: trust.label, trustReasons: trust.reasons, isRisky: trust.risky,
        };
      })
      .sort((a, b) => {
        // Risky sellers never headline: they sink below trusted offers.
        const ar = a.isRisky ? 1 : 0; const br = b.isRisky ? 1 : 0;
        if (ar !== br) return ar - br;
        // Headline eligibility next: an out-of-stock offer, or an
        // unasked refurbished one, sinks below every buyable new
        // offer — it stays listed and labelled, but it never leads
        // the report while a buyable offer exists.
        const ae = headlineEligible(a, allowRefurb) ? 0 : 1; const be = headlineEligible(b, allowRefurb) ? 0 : 1;
        if (ae !== be) return ae - be;
        if (payMode === "installments") {
          const at = a.totalPayableCents ?? Number.MAX_SAFE_INTEGER; const bt = b.totalPayableCents ?? Number.MAX_SAFE_INTEGER;
          if (at !== bt) return at - bt;
          const am = a.monthlyCents ?? Number.MAX_SAFE_INTEGER; const bm = b.monthlyCents ?? Number.MAX_SAFE_INTEGER;
          if (am !== bm) return am - bm;
        }
        return a.totalCents - b.totalCents || b.score - a.score;
      });
  }

  let verdict: string;
  if (offers.length > 0) {
    // The verdict's "cheapest" is the ONE best offer (headline rule):
    // never an out-of-stock or unasked-refurbished row, even when
    // its number is the lowest on the page.
    const bestIdx = bestOfferIndex(offers, product); const best = offers[bestIdx >= 0 ? bestIdx : 0]!; const bestEligible = bestIdx >= 0;
    const parts = [T.found(product, offers.length, fmtEur(best.totalCents || best.priceCents, lang), best.retailer) + (bestEligible ? "" : ` (${best.stock === "out" ? T.excludedOut(fmtEur(best.totalCents || best.priceCents, lang), best.retailer) : T.excludedRefurb(fmtEur(best.totalCents || best.priceCents, lang), best.retailer)})`)];
    if (budgetCents != null) {
      const bestTotal = best.totalCents || best.priceCents;
      if (bestTotal <= budgetCents) parts.push(T.under(fmtEur(budgetCents - bestTotal, lang), fmtEur(budgetCents, lang)));
      else parts.push(T.over(fmtEur(bestTotal - budgetCents, lang), fmtEur(budgetCents, lang)));
    } else parts.push(T.noBudget);
    { const xn = excludedCheaperNote(offers, product, lang); if (xn) parts.push(xn); }
    parts.push(T.checkedAt(fmtTime(checkedAt, lang)));
    verdict = parts.join(" ");
    if (extracted?.verdict && cands.size > 0 && extracted.offers.length > 0) {
      // Keep the model's colour only when it agrees a priced offer exists;
      // the deterministic budget verdict above stays authoritative.
      verdict = `${verdict}`;
    }
  } else {
    const checkedList = allSources.length > 0 ? allSources.slice(0, 8).join(", ") : "Tavily, idealo, Geizhals, MediaMarkt, Saturn, Amazon.de";
    verdict = `${T.none(product, checkedList)} ${T.checkedAt(fmtTime(checkedAt, lang))}`;
    // Never swallow a provider failure silently: when the search
    // provider itself failed, the verdict says so plainly (the same
    // note is recorded for Admin via getAiConnections).
    if (providerNote) verdict = `${verdict} Search status: ${providerNote}`;
  }
  // Price-sanity gate: an offer outside its category's plausible band
  // (or a wild outlier versus the median of the other verified offers)
  // is a misprice — a parsing error or a wrong-product page — and is
  // dropped before anything is saved, shown or swiped on.
  if (offers.length > 0) {
    offers = sanitizePriceOffers(product, offers).offers;
  }
  // Final gate: every link that leaves this function has been checked
  // structurally AND live (see validateOfferLinks). Dead/wrong links
  // are replaced by the retailer's labelled search page or dropped —
  // a deal report never ships a link that does not work.
  if (offers.length > 0) {
    // Exact-product gate: every offer must carry the exact product
    // URL, a real (non-junk) title and the product image. Missing
    // image/title facts are fetched once from the product page
    // itself (og:image / JSON-LD); anything still missing — or a
    // category/search/filter shell — is dropped, never shown.
    offers = await Promise.all(offers.map(async (o) => {
      if (o.url && (!o.imageUrl || isJunkScrapeTitle(o.title))) {
        const page = await fetchRetailerPage(o.url, 3500, product);
        if (page) {
          const sc2 = parseStockCondition(page.text);
          return {
            ...o,
            title: isJunkScrapeTitle(o.title) ? page.title : o.title,
            imageUrl: o.imageUrl ?? page.imageUrl,
            stock: sc2.stock !== "unknown" ? sc2.stock : o.stock,
          };
        }
      }
      return o;
    }));
    offers = offers.filter(isExactProductOffer);
  }
  if (offers.length > 0) {
    offers = await validateOfferLinks(offers, product);
    // Link validation may downgrade a dead link to a search page —
    // a search page is not an offer, so those rows leave the report.
    offers = offers.filter(isExactProductOffer);
    // A pasted/scanned product link LEADS the report: the user
    // pointed at that exact page, so its own retailer's offer for
    // that product is the headline offer and comparison offers
    // follow — a cheaper comparison-site result must never silently
    // substitute for the page the user actually scanned.
    if (scannedUrl) {
      const idx = offers.findIndex((o) => o.url === scannedUrl);
      if (idx > 0) {
        const [lead] = offers.splice(idx, 1);
        if (lead) offers.unshift(lead);
      }
    }
    // Rebuild the verdict's headline from the validated best offer so
    // the text can never name a shop whose link was downgraded away
    // — the best offer by the ONE headline rule, not merely the
    // first row (a scanned link may lead, and out-of-stock /
    // unasked-refurbished rows never headline).
    if (offers.length > 0) {
      const bestIdx = bestOfferIndex(offers, product); const best = offers[bestIdx >= 0 ? bestIdx : 0]!; const bestEligible = bestIdx >= 0;
      const parts = [T.found(product, offers.length, fmtEur(best.totalCents || best.priceCents, lang), best.retailer) + (bestEligible ? "" : ` (${best.stock === "out" ? T.excludedOut(fmtEur(best.totalCents || best.priceCents, lang), best.retailer) : T.excludedRefurb(fmtEur(best.totalCents || best.priceCents, lang), best.retailer)})`)];
      if (budgetCents != null) {
        const bestTotal = best.totalCents || best.priceCents;
        if (bestTotal <= budgetCents) parts.push(T.under(fmtEur(budgetCents - bestTotal, lang), fmtEur(budgetCents, lang)));
        else parts.push(T.over(fmtEur(bestTotal - budgetCents, lang), fmtEur(budgetCents, lang)));
      } else parts.push(T.noBudget);
      { const xn = excludedCheaperNote(offers, product, lang); if (xn) parts.push(xn); }
      parts.push(T.checkedAt(fmtTime(checkedAt, lang)));
      verdict = parts.join(" ");
    }
  }
  // ---- Shop catalog merge (free Shop MCP, mcp.shop.com) ----
  // Shopify's catalog is a second, independent source: merchant-
  // published prices with a real agent checkout behind them. Its
  // offers arrive source-verified by the catalog itself (exact
  // title, photo, stock and price from the store's own entry), so
  // they join here — after the web gates — and then pass through
  // the same dedupe, headline rule and verdict as every other
  // offer. A web offer for the SAME product page is replaced by
  // the catalog row (the catalog row carries the variant and the
  // checkout), never shown twice.
  const shopOffers = await withDeadline(shopPromise, Math.max(0, 9000 - (Date.now() - searchStartedAt)), [] as Offer[]);
  if (shopOffers.length > 0) {
    const pageKey = (u: string | null) => {
      try {
        const x = new URL(u ?? "");
        return `${x.hostname.toLowerCase()}${x.pathname}`;
      } catch {
        return "";
      }
    };
    const shopKeys = new Set(shopOffers.map((o) => pageKey(o.url)).filter(Boolean));
    offers = offers.filter((o) => !shopKeys.has(pageKey(o.url)));
    const seenVariants = new Set(offers.map((o) => o.shopVariantId).filter(Boolean));
    for (const so of shopOffers) {
      if (so.shopVariantId && seenVariants.has(so.shopVariantId)) continue;
      // Insert in headline-then-price order, keeping the web
      // offers' relative order untouched.
      const keyOf = (o: Offer) => `${headlineEligible(o, allowRefurb) ? 0 : 1}:${String(o.totalCents || o.priceCents).padStart(12, "0")}`;
      let idx = offers.findIndex((o) => keyOf(o) > keyOf(so));
      if (idx === -1) idx = offers.length;
      offers.splice(idx, 0, so);
    }
    // A scanned/pasted link still leads its merged report.
    if (scannedUrl) {
      const idx = offers.findIndex((o) => o.url === scannedUrl);
      if (idx > 0) {
        const [lead] = offers.splice(idx, 1);
        if (lead) offers.unshift(lead);
      }
    }
    // The verdict is rebuilt from the merged list with the same
    // template, so its "cheapest" can be a catalog offer too.
    if (offers.length > 0) {
      const bestIdx = bestOfferIndex(offers, product); const best = offers[bestIdx >= 0 ? bestIdx : 0]!; const bestEligible = bestIdx >= 0;
      const parts = [T.found(product, offers.length, fmtEur(best.totalCents || best.priceCents, lang), best.retailer) + (bestEligible ? "" : ` (${best.stock === "out" ? T.excludedOut(fmtEur(best.totalCents || best.priceCents, lang), best.retailer) : T.excludedRefurb(fmtEur(best.totalCents || best.priceCents, lang), best.retailer)})`)];
      if (budgetCents != null) {
        const bestTotal = best.totalCents || best.priceCents;
        if (bestTotal <= budgetCents) parts.push(T.under(fmtEur(budgetCents - bestTotal, lang), fmtEur(budgetCents, lang)));
        else parts.push(T.over(fmtEur(bestTotal - budgetCents, lang), fmtEur(budgetCents, lang)));
      } else parts.push(T.noBudget);
      { const xn = excludedCheaperNote(offers, product, lang); if (xn) parts.push(xn); }
      parts.push(T.checkedAt(fmtTime(checkedAt, lang)));
      verdict = parts.join(" ");
    }
    if (!allSources.includes("Shop catalog (Shopify)")) allSources.push("Shop catalog (Shopify)");
  }
  if (offers.length === 0 && !verdict.includes("No concrete") && !/kein konkreter|ningún precio|aucun prix|nessun prezzo|geen concrete|nie znaleziono|somut bir/.test(verdict)) {
    const checkedList = allSources.length > 0 ? allSources.slice(0, 8).join(", ") : "Tavily, idealo, Geizhals, MediaMarkt, Saturn, Amazon.de";
    verdict = `${T.none(product, checkedList)} ${T.checkedAt(fmtTime(checkedAt, lang))}`;
  }
  // Stamp the ONE cheapest flag last, on the final validated list,
  // so a fresh report and a re-read report carry the identical
  // badge decision (toDeal re-stamps the same way on read).
  // Final gate = the SAME filter toDeal applies on read. Without it
  // the verdict counted offers the read path then dropped ("Found 8"
  // above 6 cards — the count mismatch). Filter first, then rebuild
  // the verdict from the survivors so N always equals cards shown.
  {
    const before = offers.length;
    offers = offers.map((o) => sanitizeOfferLink(o, product));
    offers = offers.filter((o) => o.urlKind === "product" && o.url && isStructurallyValidOfferUrl(o.url) && !isJunkScrapeTitle(o.title));
    offers = offers.filter((o) => !hasWrongSiblingModel(o.title ?? "", o.url, product));
    offers = sanitizePriceOffers(product, offers).offers;
    if (offers.length !== before && offers.length > 0) {
      const bestIdx = bestOfferIndex(offers, product); const best = offers[bestIdx >= 0 ? bestIdx : 0]!; const bestEligible = bestIdx >= 0;
      const parts = [T.found(product, offers.length, fmtEur(best.totalCents || best.priceCents, lang), best.retailer) + (bestEligible ? "" : ` (${best.stock === "out" ? T.excludedOut(fmtEur(best.totalCents || best.priceCents, lang), best.retailer) : T.excludedRefurb(fmtEur(best.totalCents || best.priceCents, lang), best.retailer)})`)];
      if (budgetCents != null) {
        const bestTotal = best.totalCents || best.priceCents;
        if (bestTotal <= budgetCents) parts.push(T.under(fmtEur(budgetCents - bestTotal, lang), fmtEur(budgetCents, lang)));
        else parts.push(T.over(fmtEur(bestTotal - budgetCents, lang), fmtEur(budgetCents, lang)));
      } else parts.push(T.noBudget);
      { const xn = excludedCheaperNote(offers, product, lang); if (xn) parts.push(xn); }
      parts.push(T.checkedAt(fmtTime(checkedAt, lang)));
      verdict = parts.join(" ");
    }
  }
  offers = markBestOffer(offers, product);
  const result = { offers, verdict, checkedAt: checkedAt.toISOString(), sources: allSources };
  if (offers.length > 0 && !scannedUrl) {
    if (searchResultCache.size > 30) searchResultCache.clear();
    searchResultCache.set(resultCacheKey, { at: Date.now(), result: JSON.parse(JSON.stringify(result)) as typeof result });
  }
  return result;
}


// =====================================================================
// A-to-Z upgrade: exact-source payment + seller-trust extraction.
// Everything below is DETERMINISTIC parsing of the retailer's own
// product-page text (Tavily Extract) or search evidence text. Nothing
// is invented: when a fact is not in the source text it stays null and
// the UI says "not verified" instead of guessing.
// CRITICAL RULE: a monthly installment figure is NEVER the cash price.
// parseEuroPricesCtx already keeps prices separate; the installment
// parser only ever fills monthlyCents/totalPayable — never priceCents.
// =====================================================================
type InstallmentInfo = { monthlyCents: number | null; termMonths: number | null; totalPayableCents: number | null; depositCents: number | null; aprPercent: number | null; provider: string | null };
function parseInstallment(text: string, cashCents: number): InstallmentInfo {
  const empty: InstallmentInfo = { monthlyCents: null, termMonths: null, totalPayableCents: null, depositCents: null, aprPercent: null, provider: null };
  if (!text) return empty;
  const t = text.slice(0, 6000);
  // Monthly amount: "12,34 € / Monat", "€12.34/mo", "ab 9,99 € mtl.", "Rate 19,99 €"
  const mMon = /(?:rate|raten|monatlich|monthly|per month|mtl\.?|finanzierung)[^0-9€]{0,30}(?:€\s*)?(\d{1,4}[.,]\d{2})\s*(?:€|EUR)?/i.exec(t)
    ?? /(\d{1,4}[.,]\d{2})\s*€\s*(?:\/|pro|per|im)\s*(?:monat|month|mo\b)/i.exec(t)
    ?? /(?:€\s*)?(\d{1,4}[.,]\d{2})\s*(?:€)?\s*(?:x\s*\d{1,2}\s*(?:monate|months|raten)|\d{1,2}\s*(?:monate|months)\s*(?:laufzeit|term))/i.exec(t);
  const mTerm = /(?:laufzeit|term|über|over|x)\s*:?\s*(\d{1,2})\s*(?:monate|months|raten|mo\b)/i.exec(t) ?? /(\d{1,2})\s*(?:monatliche\s+raten|monthly\s+payments|raten\b)/i.exec(t);
  const mApr = /(?:effektiver?\s*jahreszins|effective\s*apr|apr|jahreszins|interest\s*rate)[^0-9]{0,20}(\d{1,2}[.,]\d{1,2})\s*%/i.exec(t) ?? /(\d{1,2}[.,]\d{1,2})\s*%\s*(?:eff\.?\s*jahreszins|apr)/i.exec(t);
  const mDep = /(?:anzahlung|down\s*payment|deposit|einmalzahlung)[^0-9€]{0,24}(?:€\s*)?(\d{1,5}[.,]\d{2})/i.exec(t);
  let provider: string | null = null;
  if (/klarna/i.test(t)) provider = "Klarna";
  else if (/paypal/i.test(t)) provider = "PayPal";
  else if (/consors|targobank|santander|barclays/i.test(t)) provider = (/(consors|targobank|santander|barclays)/i.exec(t)?.[1] ?? null);
  else if (/finanzierung|raten(kauf|zahlung)|installment|pay\s*in\s*\d/i.test(t)) provider = "Retailer financing";
  const monthly = mMon?.[1] ? toCentsFromParts(mMon[1]) : null;
  const term = mTerm?.[1] ? Number(mTerm[1]) : null;
  // Sanity: a monthly figure must be clearly smaller than the cash price,
  // otherwise it is not an installment (guards against mis-parsing).
  if (monthly == null || monthly >= cashCents || monthly < 100) {
    return provider ? { ...empty, provider, aprPercent: mApr?.[1] ? Number(mApr[1].replace(",", ".")) : null } : empty;
  }
  let total = monthly != null && term != null && term >= 2 && term <= 60 ? monthly * term + (mDep?.[1] ? (toCentsFromParts(mDep[1]) ?? 0) : 0) : null;
  // Plausibility band: a plan whose total is far from the cash price
  // is a teaser/misparse (e.g. €539 claimed as €10.90 x 12) — drop
  // the invented-looking maths, keep monthly only if itself sane.
  if (total != null && cashCents > 0 && (total < cashCents * 0.7 || total > cashCents * 1.8)) total = null;
  return {
    monthlyCents: monthly,
    termMonths: term != null && term >= 2 && term <= 60 ? term : null,
    totalPayableCents: total,
    depositCents: mDep?.[1] ? toCentsFromParts(mDep[1]) : null,
    aprPercent: mApr?.[1] ? Number(mApr[1].replace(",", ".")) : (/0\s*%\s*(?:finanzierung|zinsen|apr)/i.test(t) ? 0 : null),
    provider,
  };
}
type SellerInfo = { name: string | null; ratingPct: number | null; reviews: number | null; verified: boolean; topRated: boolean; location: string | null; returnsPolicy: string | null };
function parseSellerInfo(text: string, retailer: string, url: string | null): SellerInfo {
  const t = (text ?? "").slice(0, 6000);
  const isMarketplace = /ebay|kaufland|amazon|otto/i.test(retailer) || /ebay\.|marketplace/i.test(url ?? "");
  const mPct = /(\d{2,3}(?:[.,]\d)?)\s*%\s*(?:positive|positiv|positive\s*bewertungen|seller\s*rating)/i.exec(t) ?? /(?:seller|verkäufer)[^%]{0,40}?(\d{2,3}(?:[.,]\d)?)\s*%/i.exec(t);
  const mRev = /([\d.,\s]{2,12})\s*(?:bewertungen|reviews|ratings|verkäufe|sales)/i.exec(t);
  let reviews: number | null = null;
  if (mRev?.[1]) { const n = Number(mRev[1].replace(/[.\s]/g, "").replace(",", ".")); if (Number.isFinite(n) && n > 0 && n < 10_000_000) reviews = Math.round(n); }
  const verified = /top\s*rated|powerseller|geprüfter\s*händler|verified\s*seller|verkäufer\s*mit\s*top-bewertung|platinum|gewerblicher\s*verkäufer/i.test(t);
  const topRated = /top\s*rated|powerseller|top-bewertung/i.test(t);
  const mLoc = /(?:standort|location|ships\s*from|versand\s*aus|item\s*location)[^A-Za-zÄÖÜäöü]{0,12}([A-ZÄÖÜ][a-zäöüß]+(?:,\s*[A-ZÄÖÜ][a-zäöüß]+)?)/i.exec(t);
  let returnsPolicy: string | null = null;
  if (/keine\s*rückgabe|no\s*returns|rücknahme\s*ausgeschlossen/i.test(t)) returnsPolicy = "No returns stated";
  else if (/(\d{2,3})\s*(?:tage|days|jours|giorni|dagen|dni|gün|يوم)[^.\n]{0,30}(?:rückgabe|widerruf|returns?|retour|reso|teruggave|zwrot|iade)/i.test(t)) returnsPolicy = "Returns window stated on page";
  else if (/rückgabe|widerrufsrecht|returns?\s*accepted/i.test(t)) returnsPolicy = "Returns available";
  const mName = /(?:verkäufer|seller|händler|anbieter)\s*:?\s*([A-Za-z0-9_.\- ]{3,40})/i.exec(t);
  return {
    name: isMarketplace ? (mName?.[1]?.trim().slice(0, 40) || null) : null,
    ratingPct: mPct?.[1] ? Number(mPct[1].replace(",", ".")) : null,
    reviews, verified, topRated,
    location: mLoc?.[1]?.trim().slice(0, 60) ?? null,
    returnsPolicy,
  };
}
function computeTrust(o: { retailer: string; sellerType: string; priceCents: number; medianCents: number; seller: SellerInfo; hasReturns: boolean; knownRetailer: boolean }): { score: number; label: string; reasons: string[]; risky: boolean } {
  const reasons: string[] = [];
  let score = 72;
  const isAgg = o.sellerType === "aggregator";
  const isMkt = o.sellerType === "marketplace" || /ebay/i.test(o.retailer);
  if (isAgg) { score = 55; reasons.push("Price-comparison listing — check the actual shop before buying"); }
  else if (!isMkt && o.knownRetailer) { score = 84; reasons.push("Direct retailer"); if (o.hasReturns) reasons.push("Returns policy found on the product page"); }
  else if (!isMkt) {
    // Any domain the search happened to find used to inherit the
    // full "Direct retailer" trust (84, label "good") — including
    // unknown classifieds/listing sites selling far below the real
    // price. An unrecognised shop starts at "check", never "good".
    score = 62;
    reasons.push("Shop Owlget doesn't recognise — verify the seller, the item's condition and returns before buying");
    if (o.hasReturns) reasons.push("Returns policy found on the product page");
  }
  const r = o.seller.ratingPct;
  if (isMkt) {
    if (r == null) { score -= 18; reasons.push("Seller rating not verified — could not be read from the source page"); }
    else if (r >= 99) { score += 14; reasons.push(`Seller rating ${r}% positive`); }
    else if (r >= 97) { score += 8; reasons.push(`Seller rating ${r}% positive`); }
    else if (r >= 95) { score += 0; reasons.push(`Seller rating ${r}% positive`); }
    else { score -= 28; reasons.push(`Low seller rating ${r}% positive`); }
    if (o.seller.reviews != null) {
      if (o.seller.reviews >= 1000) { score += 6; reasons.push(`${o.seller.reviews.toLocaleString("en-GB")} seller reviews/sales`); }
      else if (o.seller.reviews < 20) { score -= 14; reasons.push("Very few seller reviews"); }
    } else if (r != null) reasons.push("Review count not verified");
    if (o.seller.topRated) { score += 8; reasons.push("Top Rated / PowerSeller seller"); }
    else if (o.seller.verified) { score += 5; reasons.push("Verified / commercial seller"); }
    if (o.seller.returnsPolicy && /no returns/i.test(o.seller.returnsPolicy)) { score -= 16; reasons.push("No returns stated"); }
  }
  if (o.medianCents > 0 && o.priceCents < o.medianCents * 0.72) { score -= 15; reasons.push("Price is far below other shops — double-check the seller"); }
  score = Math.max(5, Math.min(99, Math.round(score)));
  const label = score >= 85 ? "excellent" : score >= 70 ? "good" : score >= 50 ? "check" : "avoid";
  return { score, label, reasons: reasons.slice(0, 4), risky: label === "avoid" || (isMkt && r != null && r < 95) };
}
function parseStockCondition(text: string): { stock: string; condition: string; deliveryTime: string | null } {
  const t = (text ?? "").slice(0, 12000);
  let stock = "unknown";
  // Out-of-stock phrases FIRST (a page can say "nicht lagernd" and
  // still contain "verfügbar" elsewhere — the negative wins; the
  // live Alternate offer was mislabelled in stock exactly this way).
  if (/nicht\s*(?:lagernd|verfügbar|lieferbar|auf\s*lager)|out\s*of\s*stock|ausverkauft|currently\s*unavailable|derzeit\s*nicht|momentan\s*nicht|nicht\s*mehr\s*(?:verfügbar|lieferbar)|vergriffen|outofstock|schema\.org\/outofstock/i.test(t)) stock = "out";
  else if (/nur\s*noch\s*\d+\s*(?:stück|auf\s*lager)|low\s*stock|wenige\s*verfügbar/i.test(t)) stock = "low";
  else if (/auf\s*lager|in\s*stock|sofort\s*lieferbar|lieferbar|verfügbar|instock|schema\.org\/instock/i.test(t)) stock = "in_stock";
  let condition = "new";
  // Condition needs a STRONG signal: a bare "used" ("can be used
  // with …", "used by professionals") on a NEW product's page must
  // not brand it refurbished — that false positive would silently
  // exile a genuine new offer from the best price. Explicit
  // refurbished/used-stock wording (or "used" tied to the item's
  // condition) is what counts.
  if (
    /\b(b[-\u2010-\u2015]ware|refurbished|generalüberholt|gebraucht|pre-owned|second[-\s]?hand|refurb|open[-\s]?box|like[-\s]?new|neuwertig)\b/i.test(t) ||
    /(zustand|condition|grade|état|estado)\s*[:\-]?\s*(exzellent|excellent|sehr gut|very good|gut|good|akzeptabel|acceptable|fair|wie neu)/i.test(t) ||
    /\bused\b[^.]{0,24}\b(like new|condition|item|product|gerät|artikel)\b/i.test(t)
  ) condition = "refurbished";
  const mDel = /(?:lieferzeit|delivery\s*time|lieferung)[^.\n]{0,40}?(\d{1,2}\s*(?:-\s*\d{1,2}\s*)?(?:werktage|arbeitstage|business\s*days|tage|days))/i.exec(t);
  return { stock, condition, deliveryTime: mDel?.[1]?.trim() ?? null };
}

// One price-protection check for an owned item: live multi-retailer
// search for the exact product, compare the best verified total with
// what the user paid, persist the result on the item. When a drop is
// found it also prepares a ready-to-send price-match claim draft.
// Used by the manual check, Autopilot-on-open and chat.
async function runProtectionCheck(
  ctx: Ctx,
  item: typeof schema.ownedItems.$inferSelect,
  profileKey: string | null = "profile_json",
): Promise<{
  status: string;
  bestPriceCents: number | null;
  retailer: string | null;
  url: string | null;
  refundCents: number | null;
  claimDraft: string | null;
  checkedAt: string;
}> {
  const { lang } = await profileLocale(ctx, profileKey);
  const { offers } = await searchOffers(ctx, exactProductName(item.name), null, lang, "cash", null, { profileKey });
  // A price drop only counts against a price the user could actually
  // pay: an out-of-stock offer is not a buyable price, and neither is
  // refurbished stock standing in for the new item the user bought —
  // the check compares against the ONE best offer by the headline
  // rule (and finds no drop when nothing eligible exists).
  const bestIdx = bestOfferIndex(offers, item.name);
  const best = bestIdx >= 0 ? offers[bestIdx]! : null;
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  let status: string = item.protectionStatus === "none" ? "watching" : item.protectionStatus;
  if (item.protectionUntil && item.protectionUntil < today && status !== "claimed" && status !== "refund_received") {
    status = "expired";
  }
  let claimDraft: string | null = null;
  let refundCents: number | null = null;
  if (best && status !== "expired" && status !== "refund_received" && best.totalCents < item.pricePaidCents) {
    refundCents = item.pricePaidCents - best.totalCents;
    if (status !== "claimed") status = "drop_found";
    const prompt = `Write a short, polite price-protection claim message in ${LANG_NAME[lang]} from a buyer to ${item.retailer ?? "the retailer where I bought this"}. Product: "${item.name}". I bought it on ${item.purchaseDate} for €${(item.pricePaidCents / 100).toFixed(2)}. It is now offered at €${(best.totalCents / 100).toFixed(2)} (${best.retailer}). Ask for a refund of the €${(refundCents / 100).toFixed(2)} difference under their price-protection / price-match policy, with a friendly tone. Under 90 words, plain text only, no subject line.`;
    try {
      claimDraft = (await providerText(ctx, prompt)) ?? (await ctx.inference.complete(prompt, { schema: z.string(), timeout_secs: 30 }));
    } catch { claimDraft = null; }
  } else if (best && status === "drop_found" && best.totalCents >= item.pricePaidCents) {
    status = "watching";
  }
  const db = ctx.db<typeof schema>();
  await db
    .update(schema.ownedItems)
    .set({
      protectionStatus: status,
      protectionBestCents: best ? best.totalCents : item.protectionBestCents,
      protectionRetailer: best ? best.retailer : item.protectionRetailer,
      protectionUrl: best ? best.url : item.protectionUrl,
      protectionCheckedAt: now,
    })
    .where(eq(schema.ownedItems.id, item.id));
  return {
    status,
    bestPriceCents: best ? best.totalCents : null,
    retailer: best ? best.retailer : null,
    url: best ? best.url : null,
    refundCents,
    claimDraft,
    checkedAt: now.toISOString(),
  };
}

const wishlistRow = z.object({
  id: z.number(),
  name: z.string(),
  category: z.string(),
  productUrl: z.string().nullable(),
  retailer: z.string().nullable(),
  targetPriceCents: z.number().nullable(),
  currentPriceCents: z.number().nullable(),
  lastCheckedAt: z.string().nullable(),
  note: z.string().nullable(),
  createdAt: z.string(),
});

const ownedRow = z.object({
  id: z.number(),
  name: z.string(),
  category: z.string(),
  retailer: z.string().nullable(),
  purchaseDate: z.string(),
  pricePaidCents: z.number(),
  warrantyEndDate: z.string().nullable(),
  manualUrl: z.string().nullable(),
  repairGuide: z.string().nullable(),
  spareParts: z.string().nullable(),
  serialNumber: z.string().nullable(),
  modelNumber: z.string().nullable(),
  ean: z.string().nullable(),
  mpn: z.string().nullable(),
  notes: z.string().nullable(),
  protectionStatus: z.string(),
  protectionUntil: z.string().nullable(),
  protectionBestCents: z.number().nullable(),
  protectionRetailer: z.string().nullable(),
  protectionUrl: z.string().nullable(),
  protectionCheckedAt: z.string().nullable(),
  resaleStatus: z.string(),
  resalePriceCents: z.number().nullable(),
  orderStatus: z.string(),
  trackingNumber: z.string().nullable(),
  trackingUrl: z.string().nullable(),
  deliveryEta: z.string().nullable(),
  returnBy: z.string().nullable(),
  // Car passport (Motors): VIN, plate, mileage, fuel/gearbox, first
  // registration, TÜV / insurance / service dates, stored documents.
  vin: z.string().nullable(),
  licensePlate: z.string().nullable(),
  mileageKm: z.number().nullable(),
  fuelType: z.string().nullable(),
  gearbox: z.string().nullable(),
  firstRegistration: z.string().nullable(),
  tuvUntil: z.string().nullable(),
  insuranceUntil: z.string().nullable(),
  serviceUntil: z.string().nullable(),
  documents: z.array(z.string()),
  createdAt: z.string(),
});

const subscriptionRow = z.object({
  id: z.number(),
  name: z.string(),
  amountCents: z.number(),
  cycle: z.string(),
  nextRenewalDate: z.string(),
  category: z.string(),
  active: z.boolean(),
});

const expenseRow = z.object({
  id: z.number(),
  label: z.string(),
  amountCents: z.number(),
  category: z.string(),
  date: z.string(),
});

const okResponse = z.object({ ok: z.literal(true) });
// ---- Deterministic chat parsing: the product identity can never be
// lost to a generic category word, whatever the model returns. ----
function extractBudgetCents(message: string): number | null {
  const m =
    /(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d{2,6})\s*(?:€|eur(?:os?)?\b)/i.exec(message) ??
    /(?:€|eur)\s*(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d{2,6})/i.exec(message) ??
    /(?:under|below|max(?:imum)?|budget|unter|bis zu|moins de|menos de|meno di|onder|poniżej|altında|أقل من|بحد أقصى)\s*(?:€|eur)?\s*(\d{2,6})/i.exec(message);
  if (!m || !m[1]) return null;
  const c = toCentsFromParts(m[1]);
  return c != null && c >= 500 ? c : null;
}
function productFromMessage(message: string): string | null {
  let t = ` ${message.trim()} `;
  t = t.replace(/\b(and\s+)?(show|find|get|search|buy)\b[^.]*$/i, (m0) => (/^(and\s+)?show/i.test(m0.trim()) ? "" : m0));
  t = t
    // Intent phrases that name an Owlget flow, not a product: strip
    // them so "check price protection for my headphones" yields
    // "headphones", not the whole sentence (which then matched no
    // owned item / deal and silently fell back to the first row).
    .replace(/\b(?:check|checking|prüfen?|prüfe)\s+(?:the\s+)?(?:price\s*protection|preisgarantie|price\s*drop)\s*(?:for|für)?\s*(?:my\s+|meine[rn]?\s+)?/gi, " ")
    .replace(/\bprice\s*protection\s*(?:for|für)\s*(?:my\s+|meine[rn]?\s+)?/gi, " ")
    .replace(/\s+(?:with\s+)?(?:the\s+|dem\s+|der\s+)?seller\b.*$/i, " ")
    .replace(/\bfor\s+a\s+(?:lower|better|cheaper)\s+price\b/gi, " ")
    .replace(/^\s*(?:please\s+)?sell\s+(?:my\s+|meine[rn]?\s+)?/i, " ")
    .replace(/(?:^|\s)(?:please\s+)?(?:find|search(?:\s+for)?|buy|get|look\s+for|show\s+me|negotiat\w*|verhandel\w*|finde|suche|such|kaufe?|zeig(?:e)?\s+mir|busca|encuentra|comprar?|cherche|trouve|acheter|cerca|trova|compra|zoek|vind|koop|szukaj|znajdź|kup|ara|bul|satın\s+al|ابحث|ابحث\s+عن|اشتري|جد\s+لي)\s+/i, " ")
    .replace(/\b(?:and\s+)?show\s+me\s+(?:the\s+)?(?:best\s+)?(?:real\s+)?offers?\b.*$/i, "")
    .replace(/\b(?:with\s+)?(?:the\s+)?best\s+(?:real\s+)?offers?\b.*$/i, "")
    .replace(/(?:under|below|for\s+less(?:\s+than)?|unter|für\s+unter|moins\s+de|por\s+menos\s+de|per\s+meno\s+di|onder|poniżej|altında|لأقل\s+من|بأقل\s+من)\s*(?:€|eur)?\s*\d[\d.,\s]*(?:€|eur(?:os?)?)?\b/gi, " ")
    .replace(/\b\d[\d.,]*\s*(?:€|euros?|eur)\b/gi, " ")
    .replace(/€\s*\d[\d.,]*/g, " ")
    .replace(/\bfor\s+less\b/gi, " ")
    .replace(/\b(?:please|bitte|por\s+favor|s'il\s+vous\s+plaît|per\s+favore|alsjeblieft|proszę|lütfen|من\s+فضلك)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.\-–—:;!؟?]+|[\s,.\-–—:;!؟?]+$/g, "")
    .trim();
  if (t.length < 3) return null;
  return t.slice(0, 200);
}
const CAR_INTENT_RE =
  /\b(volkswagen|vw|bmw|mercedes(?:-benz)?|audi|opel|ford|toyota|honda|nissan|renault|peugeot|citro[eë]n|fiat|skoda|škoda|cupra|hyundai|kia|mazda|volvo|tesla|porsche|ferrari|lamborghini|land rover|range rover|jaguar|dacia|suzuki|mitsubishi|subaru|lexus|alfa romeo|jeep|chevrolet|dodge|cadillac|polestar|gebrauchtwagen|used car|car|auto)\b/i;
function fixChatPlan(
  message: string,
  out: { intent: "deal_search" | "car_search" | "wishlist_add" | "negotiate" | "protect" | "sell" | "data_question" | "general"; product: string | null; budgetEur: number | null; topic: "warranties" | "money" | "reminders" | "owned" | "wishlist" | "savings" | null; reply: string },
): typeof out {
  const budget = extractBudgetCents(message);
  if (budget != null && out.budgetEur == null) out = { ...out, budgetEur: budget / 100 };
  // Price-protection and resale intents are recognised deterministically
  // so they work even when the model classifies loosely.
  if (/\b(protect|protection|refund|price\s?drop|cheaper now|preisgarantie|erstatt|proteg|rembours|rimborso|bescherm|zwrot|iade|حماية|استرداد)/i.test(message) && out.intent !== "deal_search") {
    out = { ...out, intent: "protect", product: out.product ?? productFromMessage(message) };
  } else if (
    // Resale ONLY when the user is the seller: the word must be the
    // standalone verb ("sell my…"), never the noun "seller" — a
    // "negotiate with the seller" message was being hijacked into a
    // resale flow because the old pattern matched the "sell" prefix
    // of "seller" and overrode the negotiate intent.
    out.intent !== "deal_search" && out.intent !== "wishlist_add" && out.intent !== "negotiate"
    && !/\b(negotiat|haggl|verhandel|aushandel)/i.test(message)
    && /\b(sell|resell|verkaufen|verkauf|verkopen|vender|vendre|vendere|sprzedaż|sprzedam|satmak|satış)\b/i.test(message)
  ) {
    out = { ...out, intent: "sell", product: out.product ?? productFromMessage(message) };
  }
  const derived = productFromMessage(message);
  const msgCodes = modelCodes(message);
  const prodCodes = out.product ? modelCodes(out.product) : [];
  const dealish = /\b(find|buy|price|cheap|deal|offer|kaufen|preis|günstig|comprar|precio|acheter|prix|comprare|prezzo|kopen|prijs|kup|fiyat|شراء|سعر)\b/i.test(message) || budget != null || msgCodes.length > 0;
  if (derived && (out.intent === "deal_search" || out.intent === "wishlist_add" || (out.intent === "general" && dealish))) {
    const llmProd = (out.product ?? "").trim();
    const llmGeneric = !llmProd || (msgCodes.length > 0 && prodCodes.length === 0) || (llmProd.length < derived.length && derived.toLowerCase().includes(llmProd.toLowerCase()));
    if (llmGeneric) out = { ...out, product: derived };
    if (out.intent === "general" && dealish && out.product) out = { ...out, intent: "deal_search" };
  }
  if (out.intent === "deal_search" && !out.product && derived) out = { ...out, product: derived };
  // Cars route to the car search (live marketplace listings with km /
  // year / fuel / seller), never to the retail product pipeline: a
  // deal_search whose product or message names a car make — or the
  // word car/auto itself — is a car_search.
  if (out.intent === "deal_search" && !/\b(car seat|child seat|kindersitz|smart ?watch|mini fridge|seat cushion)\b/i.test(message) && (CAR_INTENT_RE.test(message) || (out.product && CAR_INTENT_RE.test(out.product)))) {
    out = { ...out, intent: "car_search" };
  }
  return out;
}
// Retailer-only taps from the homepage logo marquee: the message is
// exactly the translated "Compare prices at {name}" prompt for ONE
// marquee retailer (Amazon, MediaMarkt, Saturn, OTTO, eBay, Zalando,
// IKEA) with no product named. It must NEVER become a deal search —
// and never for a default product such as wireless headphones: the
// user picked a shop, not a product, so Owlget asks what to look for
// at that shop. Deterministic, so it holds even if the model
// classifies the prompt as a search for the retailer name itself.
const MARQUEE_RETAILERS = ["Amazon", "MediaMarkt", "Saturn", "OTTO", "eBay", "Zalando", "IKEA"];
const RETAILER_ONLY_PATTERNS: RegExp[] = [
  /^compare prices at\s+(.+)$/i,
  /^preise bei\s+(.+?)\s+vergleichen$/i,
  /^comparar precios en\s+(.+)$/i,
  /^comparer les prix chez\s+(.+)$/i,
  /^confronta i prezzi da\s+(.+)$/i,
  /^prijzen vergelijken bij\s+(.+)$/i,
  /^porównaj ceny w\s+(.+)$/i,
  /^(.+?)\s+fiyatlarını karşılaştır$/i,
];
function retailerOnlyFromMessage(message: string): string | null {
  const msg = message.trim().replace(/\s+/g, " ");
  for (const re of RETAILER_ONLY_PATTERNS) {
    const m = re.exec(msg);
    const captured = m?.[1]?.trim().replace(/[.!?]+$/, "");
    if (!captured) continue;
    const hit = MARQUEE_RETAILERS.find((r) => r.toLowerCase() === captured.toLowerCase());
    if (hit) return hit;
  }
  return null;
}
const RETAILER_ONLY_REPLY: Record<UiLang, (name: string) => string> = {
  en: (name) => `You picked ${name}. Tell me what product you want to look for at ${name}, and I will compare its price there against the other shops — I will not assume a product for you.`,
  de: (name) => `Sie haben ${name} gewählt. Sagen Sie mir, welches Produkt Sie bei ${name} suchen, und ich vergleiche den Preis dort mit den anderen Shops — ich lege kein Produkt für Sie fest.`,
  es: (name) => `Elegiste ${name}. Dime qué producto quieres buscar en ${name} y compararé su precio allí con las demás tiendas; no supondré ningún producto por ti.`,
  fr: (name) => `Vous avez choisi ${name}. Dites-moi quel produit vous cherchez chez ${name} et je comparerai son prix là-bas avec les autres boutiques — je ne supposerai aucun produit à votre place.`,
  it: (name) => `Hai scelto ${name}. Dimmi quale prodotto vuoi cercare da ${name} e confronterò il suo prezzo lì con gli altri negozi — non darò per scontato nessun prodotto.`,
  nl: (name) => `Je koos ${name}. Vertel me welk product je bij ${name} zoekt, dan vergelijk ik de prijs daar met de andere winkels — ik vul geen product voor je in.`,
  pl: (name) => `Wybrałeś ${name}. Powiedz, jakiego produktu szukasz w ${name}, a porównam jego cenę tam z innymi sklepami — nie założę za Ciebie żadnego produktu.`,
  tr: (name) => `${name} seçtiniz. Bana ${name} üzerinde aradığınız ürünü söyleyin, fiyatını diğer mağazalarla karşılaştırayım — sizin yerinize bir ürün varsaymayacağım.`,
};
// The "Find a product" chip (and anyone typing the same words) names
// NO product: the phrase is a request to START a search, not a search
// for a thing literally called "a product". The live test tapped the
// chip and Owlget searched for "a product". These guards make that
// impossible from every entry point (chip, typed, spoken): a message
// that is only a generic find request — or a classified plan whose
// extracted "product" is itself generic — becomes a plain question:
// which product? Deterministic, like the retailer-only guard above,
// so it holds whatever the model classifies.
const GENERIC_FIND_PATTERNS: RegExp[] = [
  /^(please\s+)?(find|search|buy|get|look\s+for|show\s+me)\s+(a\s+|an\s+|the\s+)?(product|item|thing|something)(\s+for\s+me)?$/,
  /^(finde|such(e|en)?|kauf(e|en)?)\s+(mir\s+)?(ein|eine|einen)\s+produkt$/,
  /^ein\s+produkt\s+finden$/,
  /^busca(r)?\s+un\s+producto$/,
  /^trouver\s+un\s+produit$/,
  /^trova\s+un\s+prodotto$/,
  /^vind\s+een\s+product$/,
  /^znajdź\s+produkt$/,
  /^bir\s+ürün\s+bul$/,
];
const GENERIC_PRODUCT_NAME =
  /^(a\s+|an\s+|the\s+|ein\s+|eine\s+|einen\s+|un\s+|una\s+|een\s+|bir\s+)?(product|produkt|producto|produit|prodotto|ürün|item|thing|something|zeug|sache)$/i;
function isGenericProductAsk(message: string, product: string | null): boolean {
  const msg = message.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (GENERIC_FIND_PATTERNS.some((re) => re.test(msg))) return true;
  return product != null && GENERIC_PRODUCT_NAME.test(product.trim());
}
const GENERIC_PRODUCT_REPLY: Record<UiLang, string> = {
  en: "Of course — which product are you looking for? Tell me the brand and model if you know it, and your budget if you have one, and I will search real shops for the best price.",
  de: "Sehr gern — welches Produkt suchen Sie? Nennen Sie mir Marke und Modell, wenn Sie sie kennen, und gern Ihr Budget, dann durchsuche ich echte Shops nach dem besten Preis.",
  es: "Claro — ¿qué producto buscas? Dime la marca y el modelo si los conoces, y tu presupuesto si tienes uno, y buscaré el mejor precio en tiendas reales.",
  fr: "Bien sûr — quel produit cherchez-vous ? Dites-moi la marque et le modèle si vous les connaissez, et votre budget si vous en avez un, et je chercherai le meilleur prix dans de vraies boutiques.",
  it: "Certo — quale prodotto stai cercando? Dimmi marca e modello se li conosci, e il tuo budget se ne hai uno, e cercherò il prezzo migliore in negozi reali.",
  nl: "Natuurlijk — welk product zoek je? Vertel me het merk en model als je die weet, en je budget als je dat hebt, dan zoek ik de beste prijs in echte winkels.",
  pl: "Jasne — jakiego produktu szukasz? Podaj markę i model, jeśli je znasz, oraz budżet, jeśli go masz, a ja znajdę najlepszą cenę w prawdziwych sklepach.",
  tr: "Tabii — hangi ürünü arıyorsunuz? Marka ve modeli biliyorsanız söyleyin, bütçeniz varsa onu da ekleyin; gerçek mağazalarda en iyi fiyatı arayayım.",
};
// The hero car pill (and anyone typing the same words) names NO make
// or model: "Find a car" / "Auto finden" is a request to START a car
// search, not a search for a make literally called "car". Without
// this guard the classifier returned car_search with product "car"
// (or null) and the client either dead-ended on "Searching for cars
// now…" or ran the full marketplace pipeline for make="car", which
// ground past 60s with nothing to show (live retest 2026-12-18).
// Deterministic, like the generic-product guard above: a generic car
// ask becomes a plain question — which make and model, what budget?
const GENERIC_CAR_PATTERNS: RegExp[] = [
  /^(please\s+)?(find|search|buy|get|look\s+for|show\s+me)\s+(a\s+|an\s+|the\s+)?(used\s+)?(car|auto)(\s+for\s+me)?$/,
  /^(a\s+|the\s+)?(used\s+)?(car|auto)$/,
  /^(finde|such(e|en)?|kauf(e|en)?)\s+(mir\s+)?(ein|eine|einen)\s+(auto|gebrauchtwagen)$/,
  /^(ein\s+)?(auto|gebrauchtwagen)\s+finden$/,
  /^(auto|gebrauchtwagen)$/,
  /^busca(r)?\s+un\s+(coche|auto)$/,
  /^trouver\s+une\s+voiture$/,
  /^trova\s+un['’]auto$/,
  /^vind\s+een\s+auto$/,
  /^znajdź\s+(samochód|auto)$/,
  /^bir\s+(araba|otomobil)\s+bul$/,
];
const GENERIC_CAR_NAME =
  /^(a\s+|an\s+|the\s+|ein\s+|eine\s+|einen\s+|un\s+|una\s+|une\s+|een\s+|bir\s+)?(used\s+)?(car|cars|auto|autos|gebrauchtwagen|coche|voiture|samochód|araba|otomobil)$/i;
function isGenericCarAsk(message: string, product: string | null): boolean {
  const msg = message.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (GENERIC_CAR_PATTERNS.some((re) => re.test(msg))) return true;
  return product != null && GENERIC_CAR_NAME.test(product.trim());
}
const GENERIC_CAR_REPLY: Record<UiLang, string> = {
  en: "Of course — which car are you looking for? Tell me the make and model (for example VW Golf or BMW 320d), and your budget if you have one, and I will search live car listings for the best price.",
  de: "Sehr gern — welches Auto suchen Sie? Nennen Sie mir Marke und Modell (zum Beispiel VW Golf oder BMW 320d) und gern Ihr Budget, dann durchsuche ich Live-Auto-Inserate nach dem besten Preis.",
  es: "Claro — ¿qué coche buscas? Dime la marca y el modelo (por ejemplo VW Golf o BMW 320d) y tu presupuesto si tienes uno, y buscaré el mejor precio en anuncios reales.",
  fr: "Bien sûr — quelle voiture cherchez-vous ? Dites-moi la marque et le modèle (par exemple VW Golf ou BMW 320d) et votre budget si vous en avez un, et je chercherai le meilleur prix dans les annonces réelles.",
  it: "Certo — quale auto stai cercando? Dimmi marca e modello (ad esempio VW Golf o BMW 320d) e il tuo budget se ne hai uno, e cercherò il prezzo migliore negli annunci reali.",
  nl: "Natuurlijk — welke auto zoek je? Vertel me het merk en model (bijvoorbeeld VW Golf of BMW 320d) en je budget als je dat hebt, dan zoek ik de beste prijs in echte advertenties.",
  pl: "Jasne — jakiego samochodu szukasz? Podaj markę i model (na przykład VW Golf lub BMW 320d) oraz budżet, jeśli go masz, a znajdę najlepszą cenę w prawdziwych ogłoszeniach.",
  tr: "Tabii — hangi arabayı arıyorsunuz? Marka ve modeli söyleyin (örneğin VW Golf veya BMW 320d), bütçeniz varsa onu da ekleyin; gerçek ilanlarda en iyi fiyatı arayayım.",
};
const CHAT_FALLBACK_REPLY: Record<UiLang, string> = {
  en: "I can find products cheaper, track prices, draft negotiations, and answer questions about your library, warranties, money and reminders.",
  de: "Ich kann Produkte günstiger finden, Preise verfolgen, Verhandlungen entwerfen und Fragen zu Ihrer Bibliothek, Garantien, Geld und Erinnerungen beantworten.",
  es: "Puedo encontrar productos más baratos, seguir precios, redactar negociaciones y responder sobre tu biblioteca, garantías, dinero y recordatorios.",
  fr: "Je peux trouver des produits moins chers, suivre les prix, rédiger des négociations et répondre sur votre bibliothèque, vos garanties, votre argent et vos rappels.",
  it: "Posso trovare prodotti a meno, monitorare i prezzi, scrivere trattative e rispondere su biblioteca, garanzie, denaro e promemoria.",
  nl: "Ik kan producten goedkoper vinden, prijzen volgen, onderhandelingen opstellen en vragen beantwoorden over je bibliotheek, garanties, geld en herinneringen.",
  pl: "Mogę znajdować tańsze produkty, śledzić ceny, pisać negocjacje i odpowiadać na pytania o bibliotekę, gwarancje, pieniądze i przypomnienia.",
  tr: "Ürünleri daha ucuza bulabilir, fiyatları takip edebilir, pazarlık metinleri hazırlayabilir ve kitaplığınız, garantileriniz, paranız ve hatırlatıcılarınız hakkında soruları yanıtlayabilirim.",
};


const negotiationRow = z.object({
  id: z.number(),
  productName: z.string(),
  retailer: z.string(),
  dealRequestId: z.number().nullable(),
  groupBuyId: z.number().nullable(),
  targetPriceCents: z.number().nullable(),
  bestVerifiedCents: z.number().nullable(),
  openingCents: z.number().nullable(),
  walkawayCents: z.number().nullable(),
  landingLowCents: z.number().nullable(),
  landingHighCents: z.number().nullable(),
  status: z.string(),
  sellerOfferCents: z.number().nullable(),
  agreedPriceCents: z.number().nullable(),
  productUrl: z.string().nullable(),
  log: z.array(z.object({
    at: z.string(),
    who: z.string(),
    kind: z.string(),
    text: z.string(),
    priceCents: z.number().nullable(),
  })),
  createdAt: z.string(),
});

type NegotiationLogEntry = z.infer<typeof negotiationRow>["log"][number];

function toNegotiation(row: typeof schema.negotiations.$inferSelect) {
  let log: NegotiationLogEntry[] = [];
  try {
    const parsed = JSON.parse(row.logJson) as unknown;
    const checked = negotiationRow.shape.log.safeParse(parsed);
    if (checked.success) log = checked.data;
  } catch { log = []; }
  { const seen = new Set<string>(); log = log.filter((l) => { const k = `${l.kind}|${l.text.trim().toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; }); }
  // Landing-zone hygiene on read (display-only): packs written by
  // the old formula can carry an INVERTED zone (low above high —
  // e.g. €198.90 – €194.08) whenever the walkaway had been clamped
  // to the opening. Recompute from opening/walkaway through the one
  // landingZone() rule so every pack shows a zone that makes sense.
  const zone = row.openingCents != null && row.walkawayCents != null
    ? landingZone(row.openingCents, row.walkawayCents)
    : null;
  return {
    id: row.id,
    // Same display hygiene: a pack started from a raw chat sentence
    // shows the exact brand/model name, not the sentence.
    productName: exactProductName(row.productName),
    retailer: row.retailer,
    dealRequestId: row.dealRequestId,
    groupBuyId: row.groupBuyId,
    targetPriceCents: row.targetPriceCents,
    bestVerifiedCents: row.bestVerifiedCents,
    openingCents: row.openingCents,
    walkawayCents: row.walkawayCents,
    landingLowCents: zone ? zone.low : row.landingLowCents,
    landingHighCents: zone ? zone.high : row.landingHighCents,
    status: row.status,
    sellerOfferCents: row.sellerOfferCents,
    agreedPriceCents: row.agreedPriceCents,
    productUrl: row.productUrl,
    log,
    createdAt: row.createdAt.toISOString(),
  };
}

const groupBuyRow = z.object({
  id: z.number(),
  productName: z.string(),
  code: z.string(),
  targetPriceCents: z.number().nullable(),
  status: z.string(),
  agreedPriceCents: z.number().nullable(),
  agreedUrl: z.string().nullable(),
  memberCount: z.number(),
  members: z.array(z.string()),
  createdAt: z.string(),
});

// One negotiation message draft in the user's language, written by the
// connected brain (Gemini/Groq) or the built-in model. Never sent
// anywhere by the server — the user sends it with one tap.
// Models occasionally stitch two alternative drafts into one reply
// ("…Thank you! \n\nHi again, …"). A negotiation draft must be ONE
// clean message citing only the figures it was given, so cut any
// second greeting block and strip "Message 2 —" style labels.
function cleanDraft(text: string): string {
  let s = text.trim().replace(/^(message|nachricht|mensaje|messaggio|bericht|wiadomość|mesaj)\s*\d+\s*[—:-]\s*/i, "");
  const paras = s.split(/\n\s*\n/);
  if (paras.length > 1) {
    const greet = /^(hi|hello|hey|hallo|guten tag|hola|bonjour|ciao|buongiorno|cześć|merhaba|مرحب|السلام)/i;
    const cut = paras.findIndex((p, i) => i > 0 && greet.test(p.trim()));
    if (cut > 0) s = paras.slice(0, cut).join("\n\n").trim();
  }
  return s;
}

async function draftNegotiationMessage(ctx: Ctx, prompt: string): Promise<string | null> {
  try {
    const raw = (await providerText(ctx, prompt)) ?? (await ctx.inference.complete(prompt, { schema: z.string(), timeout_secs: 30 }));
    return raw ? cleanDraft(raw) : null;
  } catch {
    return null;
  }
}

// Autopilot: after every deal search, prepare negotiation packs
// (strategy from the verified offers + a ready opener draft) for the
// top three sellers, so negotiating is zero extra steps. Skips
// sellers that already have an open thread for this report.
async function autoPrepareNegotiationPacks(
  ctx: Ctx,
  dealId: number,
  productName: string,
  offers: Offer[],
  targetCents: number | null,
  ownerUserId = 0,
  profileKey = "profile_json",
): Promise<void> {
  try {
    const raw = await getSettingValue(ctx, profileKey);
    if (raw) {
      const p = JSON.parse(raw) as Record<string, unknown>;
      if (p.autopilot === false || p.autoNegotiation === false) return;
    }
    if (offers.length === 0) return;
    const { lang } = await profileLocale(ctx, profileKey);
    const db = ctx.db<typeof schema>();
    const existing = await db.select().from(schema.negotiations).where(eq(schema.negotiations.dealRequestId, dealId));
    const haveRetailers = new Set(existing.map((n) => n.retailer.trim().toLowerCase())); // rejected/bought included: never resurrect
    const eligibleTotals = offers.filter((o) => headlineEligible(o, wantsRefurbished(productName))).map((o) => o.totalCents || o.priceCents);
    const bestVerified = eligibleTotals.length ? Math.min(...eligibleTotals) : Math.min(...offers.map((o) => o.totalCents || o.priceCents));
    const seenRetailers = new Set<string>();
    const top = offers.filter((o) => SELLER_CHAT_MARKETPLACE_RE.test(o.retailer) && headlineEligible(o, wantsRefurbished(productName)) && !haveRetailers.has(o.retailer.trim().toLowerCase()))
      .sort((a, b) => (a.totalCents || a.priceCents) - (b.totalCents || b.priceCents))
      .filter((o) => { const k = o.retailer.trim().toLowerCase(); if (seenRetailers.has(k)) return false; seenRetailers.add(k); return true; })
      .slice(0, 3);
    for (const offer of top) {
      haveRetailers.add(offer.retailer.trim().toLowerCase());
      const sellerPrice = offer.totalCents || offer.priceCents;
      const opening = Math.min(bestVerified, targetCents != null ? Math.min(targetCents, Math.round(sellerPrice * 0.92)) : Math.round(sellerPrice * 0.88));
      const walkaway = Math.max(opening, Math.min(sellerPrice, Math.round(bestVerified * 1.02)));
      const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
      const opener = await draftNegotiationMessage(ctx, `Write a short, polite negotiation opener in ${LANG_NAME[lang]} from a buyer to ${offer.retailer} about "${productName}". Their verified price is ${eur(sellerPrice)}; the best verified price anywhere is ${eur(bestVerified)}. The buyer offers ${eur(opening)}, is ready to buy today, and asks if they can meet that price or include delivery. Friendly, specific, under 80 words, plain text only, no subject line.`);
      const log: NegotiationLogEntry[] = opener ? [{ at: new Date().toISOString(), who: "modo", kind: "draft_opener", text: opener, priceCents: opening }] : [];
      await db.insert(schema.negotiations).values({
        userId: ownerUserId,
        productName,
        retailer: offer.retailer,
        dealRequestId: dealId,
        targetPriceCents: targetCents,
        bestVerifiedCents: bestVerified,
        openingCents: opening,
        walkawayCents: walkaway,
        landingLowCents: landingZone(opening, walkaway).low,
        landingHighCents: landingZone(opening, walkaway).high,
        productUrl: offer.url,
        logJson: JSON.stringify(log),
      });
    }
  } catch { /* packs are a bonus — never fail the search */ }
}

// ------------------------------------------------------------- Coupons
// Auto coupon finder: searches the live web for a retailer's coupon
// codes and extracts ONLY codes that literally appear in the search
// evidence, next to an explicit "code" cue (Code / Gutscheincode /
// Rabattcode / "use code …"). A code is never invented: no cue in the
// evidence, no coupon. The discount (percent or fixed euros) is read
// from the same snippet, and every result carries its source page so
// the user can check it at the retailer's checkout — Owlget cannot
// redeem or guarantee codes, and the UI says so.
type FoundCoupon = {
  code: string;
  pctOff: number | null;
  fixedOffCents: number | null;
  sourceUrl: string | null;
  sourceName: string;
};

const COUPON_STOPWORDS = new Set([
  "GUTSCHEIN", "GUTSCHEINE", "RABATT", "RABATTE", "CODE", "COUPON", "COUPONS",
  "VOUCHER", "VERSAND", "KOSTENLOS", "GRATIS", "ANGEBOT", "ANGEBOTE", "AKTION",
  "SPAREN", "SALE", "DEAL", "DEALS", "ONLINE", "SHOP", "SHOPPING", "BESTELLUNG",
  "NEWSLETTER", "JETZT", "SICHERN", "GUELTIG", "GÜLTIG", "CODEW", "PROMO",
]);

function extractCouponsFromEvidence(items: EvidenceItem[], retailer = ""): FoundCoupon[] {
  const found = new Map<string, FoundCoupon>();
  const retailerNorm = retailer.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const cuePatterns = [
    /(?:gutscheincode|rabattcode|aktionscode|gutschein|coupon\s*code|voucher\s*code|promo\s*code|code)\s*(?:[:\-–]|lautet|is)?\s*["„“”]?([A-Za-z0-9][A-Za-z0-9\-_]{3,19})["„“”]?/gi,
    /\bmit\s+(?:dem\s+)?(?:code|gutscheincode|rabattcode)\s+["„“”]?([A-Za-z0-9][A-Za-z0-9\-_]{3,19})["„“”]?/gi,
    /\buse\s+(?:the\s+)?code\s+["„“”]?([A-Za-z0-9][A-Za-z0-9\-_]{3,19})["„“”]?/gi,
    /\benter\s+(?:the\s+)?code\s+["„“”]?([A-Za-z0-9][A-Za-z0-9\-_]{3,19})["„“”]?/gi,
    // Coupon pages also present codes quoted, without a cue word:
    // 'Mit "SPAR10" sparst du 10%'. The digit + nearby-discount
    // gates below still apply to every match from this pattern.
    /["„“]([A-Za-z0-9][A-Za-z0-9\-_]{4,19})["“]/g,
  ];
  for (const it of items) {
    const text = `${it.title}\n${it.text}`;
    for (const re of cuePatterns) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        const raw = (m[1] ?? "").toUpperCase();
        if (raw.length < 4 || raw.length > 20) continue;
        // Precision over recall: genuine codes virtually always
        // contain a digit. This one rule kills the prose fragments
        // coupon pages are full of ("Code: DETAILS", cookie-banner
        // words like NOTWENDIG, verb fragments like SPARST) — a code
        // Owlget shows must be one a checkout would plausibly accept.
        if (!/[0-9]/.test(raw)) continue;
        if (COUPON_STOPWORDS.has(raw)) continue;
        if (retailerNorm && (raw === retailerNorm || raw.startsWith(retailerNorm))) continue;
        if (!/^[A-Z0-9][A-Z0-9\-_]*$/.test(raw)) continue;
        if (found.has(raw)) continue;
        // Discount evidence near the code (±120 chars): a percent or
        // a fixed euro amount explicitly tied to saving.
        const around = text.slice(Math.max(0, m.index - 120), m.index + 160);
        let pctOff: number | null = null;
        let fixedOffCents: number | null = null;
        const pct = /(\d{1,2})\s*%\s*(?:rabatt|off|discount|gutschein|auf|extra|sparen|code)?/i.exec(around);
        if (pct && pct[1]) { const v = Number(pct[1]); if (v >= 2 && v <= 70) pctOff = v; }
        if (pctOff == null) {
          const fix = /(\d{1,3})\s*€\s*(?:rabatt|gutschein|off|discount|sparen|extra)/i.exec(around)
            ?? /(?:rabatt|gutschein|off|discount|sparen)\s*(?:von\s*)?(\d{1,3})\s*€/i.exec(around);
          if (fix && fix[1]) { const v = Number(fix[1]); if (v >= 2 && v <= 500) fixedOffCents = v * 100; }
        }
        if (pctOff == null && fixedOffCents == null) continue;
        // Source must actually be about THIS retailer: name in the
        // title/url or near the code, else a code for another shop
        // was shown under this retailer's heading.
        if (retailerNorm) {
          const hay = `${it.title} ${it.url ?? ""} ${text.slice(Math.max(0, m.index - 300), m.index + 300)}`.toUpperCase().replace(/[^A-Z0-9]/g, "");
          if (!hay.includes(retailerNorm)) continue;
        }
        found.set(raw, { code: raw, pctOff, fixedOffCents, sourceUrl: it.url, sourceName: it.source });
        if (found.size >= 4) break;
      }
      if (found.size >= 4) break;
    }
    if (found.size >= 4) break;
  }
  return [...found.values()].sort((a, b) => (b.pctOff ?? 0) - (a.pctOff ?? 0) || (b.fixedOffCents ?? 0) - (a.fixedOffCents ?? 0));
}

async function gatherCouponEvidence(ctx: Ctx, retailer: string): Promise<EvidenceItem[]> {
  const items: EvidenceItem[] = [];
  const queries = [
    `${retailer} Gutschein Rabattcode`,
    `${retailer} Gutscheincode aktuell`,
    `${retailer} coupon code voucher`,
  ];
  const tavilyKey = await getAiKey(ctx, "tavily");
  {
    for (const q of queries.slice(0, 2)) {
      try { items.push(...(await tavilySearchOnce(ctx, tavilyKey, q, 6))); } catch { /* next */ }
    }
    // Coupon aggregators hide codes behind click-to-reveal in their
    // snippets, but some print them in the page body — extract the
    // two most coupon-like result pages in full so genuinely printed
    // codes can be found (and still pass every gate downstream).
    const couponUrls = items
      .map((it) => it.url)
      .filter((u): u is string => typeof u === "string" && /gutschein|coupon|voucher|rabatt/i.test(u))
      .slice(0, 2);
    if (couponUrls.length > 0) {
      try { items.push(...(await tavilyExtract(ctx, tavilyKey, couponUrls))); } catch { /* snippets only */ }
    }
  }
  if (items.length < 5) {
    for (const q of queries) {
      try {
        const res = await ctx.tool.web_search(q, { count: 6 } as never);
        const results = res.content.results ?? [];
        items.push(...results.map((r) => ({ title: r.title, source: r.source ?? retailerFromUrl(r.url ?? null), url: r.url ?? null, text: r.snippet ?? "" })));
      } catch { /* built-in search unavailable */ }
      if (items.length >= 10) break;
    }
  }
  return items.slice(0, 14);
}

// =====================================================================
// Buy it for me — ONE pick, ONE total, an honest state machine
// =====================================================================
// Omar's live failure: chat's Buy card used an Alternate offer whose
// link was a generic CATEGORY page (not the product), named no model,
// claimed a total while delivery was "shown at checkout", and filed
// the order + passport + protection the moment he approved — before
// any payment existed. The state machine now is:
//   prepareBuy      → the server (never the client) picks the ONE
//                     buyable offer — the cheapest eligible by total,
//                     risk flags shown but never a silent override —
//                     and quotes the exact total.
//   buyDealForMe    → the user's single approval. Marks the deal
//                     "approved" = PENDING PAYMENT and returns the
//                     checkout handoff. Files NOTHING in the library.
//   confirmDealBought → only after the user confirms they paid on the
//                     retailer's page: files the tracked order, the
//                     passport shell and 30-day price protection.
// An offer is buyable when it has a verified PRODUCT page (urlKind
// "product" with a real http(s) URL — category and search links are
// rejected, never dressed up as checkout) AND the exact product
// title. Delivery may be KNOWN (free delivery = 0 counts) or UNKNOWN:
// unknown delivery no longer dead-ends the buy (that was the live
// "Approve does nothing" failure) — the buy proceeds and the card
// labels the total honestly as the item price with delivery added at
// the retailer's checkout; a fake all-in total is never quoted. The
// total is always priceCents + (deliveryCents ?? 0) computed HERE, so
// chat, Find deals and the library can never disagree (the old
// €4.99-vs-€138.65 split came from two different delivery parses;
// the search pipeline now keeps one delivery figure per offer — see
// the enrichment step).
type BuySkipReason = "no_verified_product" | "wrong_product" | "comparison_site" | "out_of_stock" | "refurbished";
type BuyPick = {
  offer: Offer;
  totalCents: number;
  deliveryAtCheckout: boolean;
  // The other eligible offers the user can switch to (cheapest
  // first), and the cheapest offer that LOOKED cheaper than the pick
  // but was truly ineligible — with the reason it was skipped. A
  // cheaper offer is only ever skipped for ineligibility, never for
  // a trust flag: risk is shown, not silently routed around.
  alternatives: Offer[];
  skippedCheaper: { retailer: string; totalCents: number; reason: BuySkipReason } | null;
};
// A URL is a verified PRODUCT page only when its shape says so —
// the stored urlKind flag alone is not proof (Omar's €617 dead-end
// was an eBay /b/ BROWSE page a report had labelled "product", and
// the Alternate link was a category page). Browse / category /
// search shapes are rejected whatever the flag claims, eBay must be
// an /itm/ item page, Amazon a /dp/ (or /gp/product/) page, OTTO a
// /p/ page — and the offer must carry the exact product title from
// its source page or API, so the buy card names the real model,
// never the bare search query.
function isVerifiedProductUrl(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const path = u.pathname.toLowerCase();
  const host = u.hostname.toLowerCase();
  if (/(^|\/)(b|sch|str|browse|katalog|catalog|catalogue|category|kategorie)(\/|$)/.test(path)) return false;
  if (/(^|\/)search(\.|\/|$)/.test(path) || /(^|\/)suche(\.|\/|$)/.test(path)) return false;
  if (u.searchParams.has("q") || u.searchParams.has("query") || u.searchParams.has("keyword") || u.searchParams.has("searchtext")) return false;
  if (host.includes("ebay.")) return path.includes("/itm/");
  if (host.includes("amazon.")) return path.includes("/dp/") || path.includes("/gp/product/");
  if (host.includes("otto.")) return path.includes("/p/");
  if (host.includes("alternate.")) return path.includes("/product/");
  return !isCategoryOrSearchUrl(raw);
}
function isBuyableOffer(o: Offer): boolean {
  return (
    o.urlKind === "product" &&
    !!o.url &&
    isVerifiedProductUrl(o.url) &&
    !isJunkScrapeTitle(o.title) &&
    !isJunkProductImage(o.imageUrl)
  );
}
function pickBuyOffer(offers: Offer[], query?: string, offerUrl?: string): BuyPick | null {
  // Out of stock is TRUE ineligibility: an offer the source page
  // itself marks unavailable can never be the Buy default (the live
  // A–Z test: the cheapest offer was out of stock, yet Buy picked
  // it). It is excluded from the pick and the alternatives alike and
  // reported in skippedCheaper with the out_of_stock reason, so the
  // card can say exactly why the cheapest price is not the buy.
  // Refurbished stock is the same kind of ineligibility when the
  // user did not ask for it (the live AirPods failure: an
  // out-of-stock REFURBISHED offer headlined as cheapest) — excluded
  // here by the same headline rule, reported as "refurbished".
  const allowRefurb = wantsRefurbished(query ?? "");
  const eligible = offers.filter((o) => isBuyableOffer(o) && o.stock !== "out" && (allowRefurb || !isRefurbOffer(o)));
  if (eligible.length === 0) return null;
  // Wrong-generation guard: when the search names a generation /
  // version number ("AirPods Pro 2", "Series 9"), an offer whose
  // title carries a DIFFERENT generation is a different product —
  // never the buy pick while an exact-generation offer exists.
  const genTokens = (query ?? "").match(/\b\d{1,2}\b/g) ?? [];
  const genMatch = (o: Offer): boolean =>
    genTokens.every((g) => new RegExp(`(^|[^0-9])${g}([^0-9]|$)`).test(o.title ?? ""));
  const exactGen = genTokens.length > 0 ? eligible.filter(genMatch) : [];
  const genPool = exactGen.length > 0 ? exactGen : eligible;
  // A price-comparison page (idealo/Geizhals) is not a checkout: you
  // cannot pay there. When any DIRECT retailer's exact product page
  // is buyable, Buy ranks only those; comparison offers are the
  // fallback when they are all the deal has.
  const direct = genPool.filter((o) => o.sellerType !== "aggregator");
  const directPool = direct.length > 0 ? direct : genPool;
  const totalOf = (o: Offer) => o.priceCents + (o.deliveryCents ?? 0);
  // THE DEFAULT IS THE CHEAPEST ELIGIBLE OFFER — full stop. A trust /
  // risk flag NEVER silently overrides the pick (the live retest:
  // eBay €159.99 was shown cheapest, yet Buy defaulted to Conrad
  // €242.86 because the eBay seller was risk-flagged). Risk is
  // surfaced on the card as a clear warning with the flagged
  // reasons, and the trusted offers ride along as explicit
  // alternatives the user can switch to — the choice is theirs.
  // An explicit user selection (offerUrl, from the alternatives
  // list) wins over the default when it names an eligible offer.
  const selected = offerUrl ? directPool.find((o) => o.url === offerUrl) : undefined;
  // STRICT selection: an explicit/approved offerUrl that no longer
  // matches an eligible offer must never silently fall back to the
  // cheapest — that would open (or, in confirmDealBought, file) a
  // purchase at a retailer/total the user never approved.
  if (offerUrl && !selected) return null;
  // Rank by the honest total (price + delivery when delivery is
  // known, price alone when it is not); on a tie an offer with KNOWN
  // delivery wins, because its total is the complete one.
  const best = selected ?? directPool.reduce((a, b) => {
    const at = totalOf(a);
    const bt = totalOf(b);
    if (at !== bt) return at < bt ? a : b;
    return (a.deliveryCents != null ? a : b);
  });
  const bestTotal = totalOf(best);
  // Why was anything cheaper skipped? Only TRUE ineligibility skips
  // an offer: no verified product page (category / search / guide
  // link), a different product (wrong generation), or a comparison
  // page nobody can pay on. The cheapest such offer is reported so
  // the card can say so instead of silently quoting a higher price.
  let skippedCheaper: BuyPick["skippedCheaper"] = null;
  for (const o of offers) {
    if (o === best || directPool.includes(o)) continue;
    const t = totalOf(o);
    if (t >= bestTotal) continue;
    if (skippedCheaper && t >= skippedCheaper.totalCents) continue;
    const reason: BuySkipReason = o.stock === "out" && isBuyableOffer(o)
      ? "out_of_stock"
      : !allowRefurb && isRefurbOffer(o) && isBuyableOffer(o)
        ? "refurbished"
        : o.sellerType === "aggregator" && direct.length > 0
          ? "comparison_site"
          : !isBuyableOffer(o)
            ? (genTokens.length > 0 && !genMatch(o) ? "wrong_product" : "no_verified_product")
            : "wrong_product";
    skippedCheaper = { retailer: o.retailer, totalCents: t, reason };
  }
  const alternatives = directPool
    .filter((o) => o !== best)
    .sort((a, b) => totalOf(a) - totalOf(b))
    .slice(0, 3);
  return {
    offer: best,
    totalCents: bestTotal,
    deliveryAtCheckout: best.deliveryCents == null,
    alternatives,
    skippedCheaper,
  };
}
function buyBlockReason(offers: Offer[], query?: string): "no_offers" | "no_verified_product" | "out_of_stock" | "refurbished_only" {
  if (offers.length === 0) return "no_offers";
  // Every verified product page is out of stock: say that, not the
  // generic "no verified product" — the product pages exist, the
  // stock does not.
  const buyable = offers.filter(isBuyableOffer);
  if (buyable.length > 0 && buyable.every((o) => o.stock === "out")) return "out_of_stock";
  // Verified, in-stock pages exist but every one of them is
  // refurbished stock the user never asked for: say exactly that.
  const inStock = buyable.filter((o) => o.stock !== "out");
  if (inStock.length > 0 && !wantsRefurbished(query ?? "") && inStock.every((o) => isRefurbOffer(o))) return "refurbished_only";
  return "no_verified_product";
}
const BUY_BLOCK_MESSAGES: Record<ReturnType<typeof buyBlockReason>, string> = {
  no_offers: "This deal has no offers to buy yet — run the search first.",
  no_verified_product:
    "Buy it for me needs a verified product page. This deal only links to a category or search page, so there is no exact product to buy — open the deal and choose a verified offer instead.",
  out_of_stock:
    "Every verified offer for this product is marked out of stock right now, so there is nothing to buy yet — track it on your wishlist and Owlget will watch for it coming back.",
  refurbished_only:
    "Every in-stock verified offer for this product is refurbished or used stock, and you did not ask for refurbished — Owlget will not buy it as if it were new. Search again asking for refurbished if that is what you want.",
};
// The deepest honest handoff a link can make: where the retailer
// supports a prefilled basket (Amazon, when the product URL carries
// an ASIN), approval lands on a basket already holding the exact
// item. Everywhere else the handoff is the exact product page
// itself — a web app cannot drive a third-party shop's checkout
// across origins, past its login or CAPTCHA, and Owlget never
// pretends otherwise; the user confirms payment there, with their
// own saved card or wallet, and nowhere else.
function checkoutDeepLink(offer: Offer, quantity = 1): string {
  const url = offer.url ?? "";
  if (/amazon\./i.test(offer.retailer) || /amazon\./i.test(url)) {
    const asin = /\/dp\/([A-Z0-9]{10})/i.exec(url)?.[1] ?? /\/gp\/product\/([A-Z0-9]{10})/i.exec(url)?.[1];
    if (asin) {
      try {
        const u = new URL(url);
        return `${u.origin}/gp/aws/cart/add.html?ASIN.1=${asin}&Quantity.1=${quantity}`;
      } catch { /* fall through to the product page */ }
    }
  }
  return url;
}
async function loadDealForBuy(
  ctx: Ctx,
  sessionToken: string | undefined,
  dealId: number,
): Promise<{ deal: typeof schema.dealRequests.$inferSelect; offers: Offer[]; writeId: number; visible: number[] }> {
  const scope = await resolveScope(ctx, sessionToken);
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.dealRequests)
    .where(and(eq(schema.dealRequests.id, dealId), inArray(schema.dealRequests.userId, scope.visible)));
  const deal = rows[0];
  if (!deal) throw new Error("Deal not found.");
  let offers: Offer[] = [];
  try {
    const parsed = z.array(offerSchema).safeParse(JSON.parse(deal.offersJson));
    if (parsed.success) offers = parsed.data;
  } catch { offers = []; }
  // The buy path applies the same hygiene as the read path: links
  // saved before URL validation existed are downgraded/dropped by
  // sanitizeOfferLink (a stored list/category page must never become
  // a checkout handoff), and aggregator titles are cleaned.
  offers = offers
    .map((o) => sanitizeOfferLink(o, deal.query))
    .filter((o) => o.urlKind === "product" && o.url && isStructurallyValidOfferUrl(o.url) && !isJunkScrapeTitle(o.title))
    .map((o) => (o.title ? { ...o, title: cleanOfferTitle(o.title, o.url) } : o));
  return { deal, offers, writeId: scope.writeId, visible: scope.visible };
}

// ---------------------------------------------------------------------
// Price-history maths, shared by getPriceHistory and dealInsights so
// the two advice cards on a report can never disagree. Recorded rows
// are grouped into CHECKS (one search ≈ one minute bucket); a check's
// price is its MINIMUM — the best price that check found. "Latest" is
// the newest check's minimum, never the last row that happened to be
// inserted (rows are written in offer order, so the old code compared
// the report's MOST EXPENSIVE offer against the average and called
// the current price "high" while a far cheaper offer sat on the same
// card). The "recorded average" both cards quote is the mean of the
// EARLIER checks' minimums — the baseline a current best price is
// judged against — computed identically in both actions.
// ---------------------------------------------------------------------
type PriceCheckPoint = { bucket: string; at: Date; minCents: number };
function checkMinSeries(rows: { createdAt: Date; priceCents: number }[]): PriceCheckPoint[] {
  const byCheck = new Map<string, PriceCheckPoint>();
  for (const r of rows) {
    const bucket = r.createdAt.toISOString().slice(0, 16);
    const cur = byCheck.get(bucket);
    if (!cur || r.priceCents < cur.minCents) byCheck.set(bucket, { bucket, at: r.createdAt, minCents: r.priceCents });
  }
  return [...byCheck.values()].sort((a, b) => a.at.getTime() - b.at.getTime());
}

// =====================================================================
// Cars (Motors) — live listings from car marketplaces + auctions
// worldwide. Same honesty contract as the product pipeline: a listing
// is shown ONLY when its own page was actually fetched and its price
// (and every spec shown) appears in that page's text. Nothing is
// invented — no price, no km, no year. When nothing verifies, the
// report is honestly empty. Prices are stored in EUR cents; a listing
// priced in another currency is converted at the ECB daily reference
// rate (fetched live, cached, with labelled fallback constants) and
// the original price + rate ride along in carPriceNote.
// =====================================================================
const CAR_MARKETS: Record<string, { domains: string[]; auctions: string[] }> = {
  DE: { domains: ["mobile.de", "autoscout24.de", "kleinanzeigen.de", "ebay.de"], auctions: ["copart.de"] },
  AT: { domains: ["autoscout24.at", "willhaben.at", "ebay.at"], auctions: ["copart.com"] },
  CH: { domains: ["autoscout24.ch", "tutti.ch"], auctions: ["copart.com"] },
  GB: { domains: ["autotrader.co.uk", "gumtree.com", "ebay.co.uk", "cargurus.co.uk"], auctions: ["copart.co.uk"] },
  US: { domains: ["cars.com", "cargurus.com", "autotrader.com", "ebay.com"], auctions: ["copart.com", "iaai.com", "manheim.com"] },
  FR: { domains: ["leboncoin.fr", "autoscout24.fr", "lacentrale.fr"], auctions: ["copart.fr"] },
  IT: { domains: ["subito.it", "autoscout24.it", "ebay.it"], auctions: ["copart.it"] },
  ES: { domains: ["coches.net", "autoscout24.es", "milanuncios.com"], auctions: ["copart.es"] },
  NL: { domains: ["autoscout24.nl", "marktplaats.nl", "gaspedaal.nl"], auctions: ["copart.com"] },
  PL: { domains: ["otomoto.pl", "olx.pl", "allegro.pl"], auctions: ["copart.pl"] },
  AE: { domains: ["dubizzle.com", "dubicars.com"], auctions: ["copart.com"] },
  IN: { domains: ["cars24.com", "olx.in"], auctions: [] },
  AU: { domains: ["carsales.com.au", "gumtree.com.au", "ebay.com.au"], auctions: ["manheim.com.au", "copart.com.au"] },
};
const CAR_AUCTION_HOSTS = /copart\.|iaai\.|manheim\./i;
// Per-host listing-page shapes. A URL that matches none of these (and
// fails the generic digit rule) is a search/category shell, never a
// listing — the car version of the category-page ban.
const CAR_LISTING_PATTERNS: { host: RegExp; path: RegExp }[] = [
  { host: /mobile\.de/i, path: /\/fahrzeuge\/details\.html|\/auto-inserat\//i },
  { host: /autoscout24\./i, path: /\/angebote\/|\/expose\/|\/annunci\/|\/ofertas?\//i },
  { host: /kleinanzeigen\./i, path: /\/s-anzeige\//i },
  { host: /ebay\./i, path: /\/itm\//i },
  { host: /copart\./i, path: /\/lot\//i },
  { host: /iaai\./i, path: /\/vehicle/i },
  { host: /autotrader\.co\.uk/i, path: /\/car-details\//i },
  { host: /autotrader\.com/i, path: /vehicledetails/i },
  { host: /cars\.com/i, path: /\/vehicledetail\//i },
  { host: /cargurus\./i, path: /\/details\/\d+|#listing=\d+|\/Cars\/link\//i },
  { host: /autobidmaster\./i, path: /\/search\/lot\/\d+/i },
  { host: /leboncoin\./i, path: /\/ad\//i },
  { host: /subito\./i, path: /\.htm(\?|$)/i },
  { host: /olx\./i, path: /\/d\/oferta\/|\/item\/|\.html/i },
  { host: /otomoto\./i, path: /\/oferta\//i },
  { host: /lacentrale\./i, path: /\/annonce/i },
  { host: /carsales\./i, path: /\/cars\/details\//i },
  { host: /willhaben\./i, path: /\/iad\//i },
  { host: /gumtree\./i, path: /\/p\//i },
];
const CAR_NON_LISTING_URL =
  /\/lst\/|\/suchergebnisse|\/search(\.html|\/|\?)|\/srp\/|\/shopping\/results|\/annunci-[a-z]+\/|\/voitures\?|\/cars-for-sale\/?($|\?)/i;
function isCarListingUrl(raw: string): boolean {
  if (!/^https:\/\//i.test(raw) || /\s/.test(raw)) return false;
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  const host = u.hostname.toLowerCase();
  for (const p of CAR_LISTING_PATTERNS) {
    if (p.host.test(host)) return p.path.test(raw);
  }
  if (CAR_NON_LISTING_URL.test(raw)) return false;
  if (NON_PRODUCT_URL.test(raw) && !/\/itm\//.test(u.pathname)) return false;
  // Unknown host: a listing page carries a long numeric id in its
  // path; a search/category shell does not.
  return /\d{5,}/.test(u.pathname);
}

// Fallback EUR values per unit, used ONLY when the ECB reference
// rates cannot be fetched — the conversion note always names the
// rate actually used, so a fallback never passes as a live rate.
const FX_FALLBACK: Record<string, number> = { USD: 0.92, GBP: 1.17, CHF: 1.05, PLN: 0.23, AED: 0.25, INR: 0.011, AUD: 0.61 };
let fxCache: { at: number; rates: Record<string, number>; live: boolean } | null = null;
async function eurRates(): Promise<{ rates: Record<string, number>; live: boolean }> {
  if (fxCache && Date.now() - fxCache.at < 6 * 3600 * 1000) return fxCache;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml", { signal: ctrl.signal });
      if (res.ok) {
        const xml = await res.text();
        const rates: Record<string, number> = { EUR: 1 };
        for (const m of xml.matchAll(/currency='([A-Z]{3})' rate='([\d.]+)'/g)) {
          const per = Number(m[2]);
          if (m[1] && Number.isFinite(per) && per > 0) rates[m[1]] = 1 / per;
        }
        if (rates.USD && rates.GBP) {
          fxCache = { at: Date.now(), rates, live: true };
          return fxCache;
        }
      }
    } finally { clearTimeout(timer); }
  } catch { /* fall through to labelled constants */ }
  fxCache = { at: Date.now(), rates: { EUR: 1, ...FX_FALLBACK }, live: false };
  return fxCache;
}

// Prices as printed on car pages, in the page's own currency:
// € / EUR, $, £, CHF, zł (PLN), AED, ₹ (INR), A$ (AUD).
// Mileage trap: marketplace DOM order often puts the currency-symbol
// element before the spec list, so stripped text reads
// "€ 56.133 km 24.900 €" or "$ 45,210 miles $18,995" — a naive
// currency regex then reads the odometer as the price (live bug:
// Golf at €56,133, Camry at $45,210). Any candidate whose number is
// immediately followed by a mileage unit, or immediately preceded by
// a mileage label, is the odometer — never a price.
function isMileageContext(text: string, start: number, end: number): boolean {
  if (/^\s*(?:km|miles?|mi)\b/i.test(text.slice(end, end + 18))) return true;
  const before = text.slice(Math.max(0, start - 64), start);
  const label = /(?:kilometerstand|laufleistung|mileage|odometer|km[-\s]?stand|kilometrage|kilométrage|kilometraje|chilometraggio|przebieg)\W{0,14}$/i.exec(before);
  if (!label) return false;
  // Trailing-label layout ("56.133 km Kilometerstand 24.900 €"): the
  // label belongs to the odometer value before it, and the amount
  // after it is the real price — do not exclude that.
  const prefix = before.slice(0, label.index);
  if (/\d{1,3}(?:[.,\s]\d{3})+\s?(?:km|miles?|mi)\b\W{0,24}$/i.test(prefix)) return false;
  return true;
}
// Raw odometer values printed on the page (km or miles as printed),
// for the equality guard in the offer passes below.
function carMileageValues(text: string): Set<number> {
  const out = new Set<number>();
  for (const m of text.matchAll(/(\d{1,3}(?:[.,\s]\d{3})+|\d{4,7})\s?(?:km|miles?|mi)\b/gi)) {
    const raw = Number(m[1]!.replace(/[.,\s]/g, ""));
    if (Number.isFinite(raw) && raw > 0) out.add(raw);
  }
  return out;
}
function parseCarPrices(text: string): { amount: number; currency: string }[] {
  const out = new Map<string, { amount: number; currency: string }>();
  const add = (raw: string, currency: string, start: number, end: number) => {
    if (isMileageContext(text, start, end)) return;
    if (/^\d{4}$/.test(raw) && Number(raw) >= 1960 && Number(raw) <= new Date().getFullYear() + 1
      && /^\s*[·|•,-]/.test(text.slice(end, end + 4))) return; // year, not price
    let t = raw.replace(/\s/g, "");
    if (t.includes(".") && t.includes(",")) {
      // Both separators: the LAST one is the decimal separator.
      // "499,980.00" (US) → 499980 · "1.234,56" (EU) → 1234.56.
      // Reading the US form the European way turned $499,980 into
      // $499.98 — a 1000× error on real eBay listings.
      if (t.lastIndexOf(".") > t.lastIndexOf(",")) t = t.replace(/,/g, "");
      else t = t.replace(/\./g, "").replace(",", ".");
    }
    else if (t.includes(",")) t = /,\d{2}$/.test(t) ? t.replace(",", ".") : t.replace(/,/g, "");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    const n = Number(t);
    if (Number.isFinite(n) && n >= 300 && n <= 2_000_000) out.set(`${currency}:${n}`, { amount: n, currency });
  };
  // Generic euro shapes (incl. structured-data "price": …), parsed
  // here with match positions so the mileage-context guard applies —
  // parseEuroPrices alone cannot tell "€ 56.133 km" from a price.
  for (const re of [
    /(?<![\d.,A-Za-z])(\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d+[.,]\d{2}|\d+)\s*(?:€|EUR\b)/gi,
    /(?:€|EUR)\s*(\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d+)/gi,
    /(\d{2,4})\s*,\s*[–—](?!\d)/g,
    /["']price["']\s*:\s*["']?(\d{1,3}(?:\.\d{3})+(?:,\d{2})|\d{2,5}[.,]\d{2}|\d{3,5})["']?/gi,
  ]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (!m[1] || isMileageContext(text, m.index, m.index + m[0].length)) continue;
      // "500 € 2003 · 325.000 km": the €-prefix pattern reads the
      // registration year as a €2,003 price. A bare year followed by
      // a spec separator is the year, never the price.
      const bareYear = /^\d{4}$/.test(m[1]) && Number(m[1]) >= 1960 && Number(m[1]) <= new Date().getFullYear() + 1
        && /^\s*[·|•,-]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 4));
      if (bareYear) continue;
      const c = toCentsFromParts(m[1]);
      if (c != null) out.set(`EUR:${c / 100}`, { amount: c / 100, currency: "EUR" });
    }
  }
  // Car-scale euro prices: the generic product parser caps at
  // €20,000, which erased most German car listings (24.900 €).
  // German thousands format + plain amounts, parsed here directly.
  for (const re of [/(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d{4,7}(?:,\d{2})?)\s*(?:€|EUR\b)/g, /(?:€|EUR)\s*(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d{4,7}(?:,\d{2})?)/g]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) if (m[1]) add(m[1], "EUR", m.index, m.index + m[0].length);
  }
  // English-formatted euro prices ("€15,790", "15,790 €") use the
  // comma as the THOUSANDS separator — the German-oriented parser
  // above reads them as €15.79, so car pages (mobile.de's English
  // pages print prices this way) need these two patterns first.
  for (const re of [/(?:€|EUR)\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?)/g, /(\d{1,3}(?:,\d{3})+(?:\.\d{2})?)\s?(?:€|EUR\b)/g]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (!m[1] || isMileageContext(text, m.index, m.index + m[0].length)) continue;
      const n = Number(m[1].replace(/,/g, ""));
      if (Number.isFinite(n) && n >= 300 && n <= 2_000_000) out.set(`EUR:${n}`, { amount: n, currency: "EUR" });
    }
  }
  const pats: { re: RegExp; currency: string }[] = [
    { re: /\$\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{3,7}(?:\.\d{2})?)/g, currency: "USD" },
    { re: /(?:USD|US)\s?\$?\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{4,7}(?:\.\d{2})?)/g, currency: "USD" },
    { re: /£\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{3,7}(?:\.\d{2})?)/g, currency: "GBP" },
    { re: /CHF\s?(\d{1,3}(?:[.'\s]\d{3})+(?:[.,]\d{2})?|\d{3,7})/g, currency: "CHF" },
    { re: /(\d{1,3}(?:\s\d{3})+(?:,\d{2})?|\d{3,7})\s?zł/g, currency: "PLN" },
    { re: /AED\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{3,7})/g, currency: "AED" },
    { re: /₹\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{3,8})/g, currency: "INR" },
    { re: /A\$\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{3,7})/g, currency: "AUD" },
  ];
  for (const { re, currency } of pats) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) if (m[1]) add(m[1], currency, m.index, m.index + m[0].length);
  }
  return [...out.values()];
}

const CAR_NONE_T: Record<UiLang, (spec: string, checked: string) => string> = {
  en: (s, c) => `No verified live listing for ${s} was found after checking ${c}. Nothing was invented — widen the year or budget range, or pick a market and try again.`,
  de: (s, c) => `Nach Prüfung von ${c} wurde kein geprüftes Live-Inserat für ${s} gefunden. Es wurde nichts erfunden — erweitern Sie Baujahr- oder Budgetbereich oder wählen Sie einen Markt und versuchen Sie es erneut.`,
  es: (s, c) => `Tras comprobar ${c}, no se encontró ningún anuncio verificado para ${s}. No se inventó nada: amplía el rango de año o presupuesto, o elige un mercado y reinténtalo.`,
  fr: (s, c) => `Après vérification de ${c}, aucune annonce vérifiée n'a été trouvée pour ${s}. Rien n'a été inventé — élargissez l'année ou le budget, ou choisissez un marché et réessayez.`,
  it: (s, c) => `Dopo aver controllato ${c}, non è stato trovato alcun annuncio verificato per ${s}. Non è stato inventato nulla: allarga l'intervallo di anno o budget, oppure scegli un mercato e riprova.`,
  nl: (s, c) => `Na controle van ${c} is er geen geverifieerde advertentie gevonden voor ${s}. Er is niets verzonnen — verruim het jaar- of budgetbereik, of kies een markt en probeer opnieuw.`,
  pl: (s, c) => `Po sprawdzeniu ${c} nie znaleziono zweryfikowanego ogłoszenia dla: ${s}. Nic nie zostało wymyślone — poszerz zakres lat lub budżetu albo wybierz rynek i spróbuj ponownie.`,
  tr: (s, c) => `${c} kontrol edildikten sonra ${s} için doğrulanmış bir ilan bulunamadı. Hiçbir şey uydurulmadı — yıl veya bütçe aralığını genişletin ya da bir pazar seçip tekrar deneyin.`,
};
const CAR_FLAG_T: Record<UiLang, { tooCheap: (pct: number) => string; salvage: string; thin: string; auction: string }> = {
  en: { tooCheap: (p) => `Priced ${p}% below the median of the other verified listings — classic scam pattern, verify the seller and never pay in advance`, salvage: "Salvage / accident title — expect repair costs and harder insurance; check the history before bidding", thin: "Listing states almost no details (no mileage or year) — ask the seller before travelling", auction: "Auction lot — the price is a current bid or estimate, buyer fees and transport come on top" },
  de: { tooCheap: (p) => `${p} % unter dem Median der anderen geprüften Inserate — klassisches Betrugsmuster, Verkäufer prüfen und nie im Voraus zahlen`, salvage: "Unfall-/Salvage-Titel — Reparaturkosten und schwierigere Versicherung einplanen; Historie vor dem Bieten prüfen", thin: "Inserat nennt kaum Details (keine Laufleistung oder kein Baujahr) — vor der Fahrt beim Verkäufer nachfragen", auction: "Auktionslos — der Preis ist ein aktuelles Gebot oder eine Schätzung, Käufergebühren und Transport kommen hinzu" },
  es: { tooCheap: (p) => `${p}% por debajo de la mediana de los demás anuncios verificados: patrón clásico de estafa, verifica al vendedor y nunca pagues por adelantado`, salvage: "Título salvage / de accidente: prevé costes de reparación y un seguro más difícil; revisa el historial antes de pujar", thin: "El anuncio apenas da detalles (sin kilometraje ni año): pregunta al vendedor antes de desplazarte", auction: "Lote de subasta: el precio es una puja actual o una estimación; se añaden comisiones y transporte" },
  fr: { tooCheap: (p) => `${p} % sous la médiane des autres annonces vérifiées — schéma d'arnaque classique, vérifiez le vendeur et ne payez jamais d'avance`, salvage: "Titre salvage / accidenté — prévoyez des réparations et une assurance plus difficile ; vérifiez l'historique avant d'enchérir", thin: "Annonce presque sans détails (ni kilométrage ni année) — interrogez le vendeur avant de vous déplacer", auction: "Lot d'enchères — le prix est une enchère actuelle ou une estimation, frais d'acheteur et transport en sus" },
  it: { tooCheap: (p) => `${p}% sotto la mediana degli altri annunci verificati — classico schema di truffa, verifica il venditore e non pagare mai in anticipo`, salvage: "Titolo salvage / incidentato — prevedi costi di riparazione e un'assicurazione più difficile; controlla la storia prima di offrire", thin: "L'annuncio indica pochissimi dettagli (né chilometraggio né anno) — chiedi al venditore prima di partire", auction: "Lotto d'asta — il prezzo è un'offerta attuale o una stima, commissioni e trasporto esclusi" },
  nl: { tooCheap: (p) => `${p}% onder de mediaan van de andere geverifieerde advertenties — klassiek oplichtingspatroon, controleer de verkoper en betaal nooit vooruit`, salvage: "Salvage-/schadetitel — reken op reparatiekosten en lastigere verzekering; controleer de historie vóór het bieden", thin: "Advertentie vermeldt bijna geen details (geen kilometerstand of bouwjaar) — vraag de verkoper vóór je vertrekt", auction: "Veilingkavel — de prijs is een huidig bod of schatting, koperskosten en transport komen erbij" },
  pl: { tooCheap: (p) => `${p}% poniżej mediany pozostałych zweryfikowanych ogłoszeń — klasyczny schemat oszustwa, zweryfikuj sprzedawcę i nigdy nie płać z góry`, salvage: "Tytuł salvage / powypadkowy — licz się z kosztami naprawy i trudniejszym ubezpieczeniem; sprawdź historię przed licytacją", thin: "Ogłoszenie podaje prawie żadnych szczegółów (brak przebiegu i rocznika) — zapytaj sprzedawcę przed wyjazdem", auction: "Partia aukcyjna — cena to aktualna oferta lub szacunek, opłaty kupującego i transport doliczane są osobno" },
  tr: { tooCheap: (p) => `Diğer doğrulanmış ilanların medyanının %${p} altında — klasik dolandırıcılık örüntüsü, satıcıyı doğrulayın ve asla önceden ödeme yapmayın`, salvage: "Salvage / hasarlı unvan — onarım maliyetleri ve daha zor sigorta bekleyin; teklif vermeden önce geçmişi kontrol edin", thin: "İlan neredeyse hiç ayrıntı vermiyor (kilometre veya yıl yok) — yola çıkmadan önce satıcıya sorun", auction: "Açık artırma lotu — fiyat güncel bir teklif veya tahmindir, alıcı ücretleri ve nakliye eklenir" },
};

type CarSpec = {
  make: string; model: string; yearFrom: number | null; yearTo: number | null;
  fuel: string | null; gearbox: string | null; maxKm: number | null;
  budgetCents: number | null; location: string | null; market: string; includeAuctions: boolean;
  purpose?: "buy" | "value";
};
// Canonical fuel/gearbox: model speaks English ("Petrol"), German pages
// print "Benzin" — comparing raw strings nulled the fuel ("Not stated")
// and let wrong-fuel cars through the filter. Hybrid first so a
// "Benzin-Hybrid" never reads as plain Petrol.
const CAR_FUEL_RE: [string, RegExp][] = [
  ["Hybrid", /hybrid/i], ["Petrol", /benzin|petrol|gasoline|\botto\b/i],
  ["Diesel", /diesel/i], ["Electric", /elektr|electric|\bbev\b/i],
  ["LPG", /\blpg\b|erdgas|\bcng\b/i],
];
function canonCarFuel(v: string | null | undefined): string | null {
  if (!v) return null;
  return CAR_FUEL_RE.find(([, re]) => re.test(v))?.[0] ?? null;
}
const CAR_GEAR_RE: [string, RegExp][] = [
  ["Automatic", /automatik|automatic|\bdsg\b|tiptronic|\bcvt\b|halbautomatik/i],
  ["Manual", /schaltgetriebe|handschaltung|manual|schaltwagen/i],
];
function canonCarGear(v: string | null | undefined): string | null {
  if (!v) return null;
  return CAR_GEAR_RE.find(([, re]) => re.test(v))?.[0] ?? null;
}
function labelledCarFuel(text: string): string | null {
  const m = /(?:kraftstoff|fuel|antrieb|kraftstoffart)\W{0,24}(diesel|benzin|petrol|gasoline|elektro|electric|hybrid|lpg|erdgas|cng)/i.exec(text);
  return canonCarFuel(m?.[1]);
}
// Registration year as listings actually print it: labelled
// (Erstzulassung/EZ/Baujahr/Bj.), MM/YYYY, or the spec line
// ("2019 · 120.000 km · Benzin"). Never a bare year elsewhere
// (©/TÜV/warranty years are not the car's year).
function parseCarYear(text: string, title: string): number | null {
  const ok = (y: number) => (y >= 1960 && y <= new Date().getFullYear() ? y : null);
  const labelled = /(?:erstzulassung|first registration|baujahr|model year|\bEZ\b|\bBj\.?\b)[^0-9]{0,40}?(?:\d{1,2}\s*\/\s*)?((?:19|20)\d{2})\b/i.exec(text);
  if (labelled?.[1]) { const y = ok(Number(labelled[1])); if (y) return y; }
  const ty = /\b((?:19|20)\d{2})\b/.exec(title)?.[1];
  if (ty) { const y = ok(Number(ty)); if (y) return y; }
  const head = text.slice(0, 1600);
  const spec = /\b((?:19|20)\d{2})\b[^.]{0,40}?\d[\d.,\s]*\s?(?:km|miles|mi)\b/i.exec(head)
    ?? /\d[\d.,\s]*\s?(?:km|miles|mi)\b[^.]{0,40}?\b((?:19|20)\d{2})\b/i.exec(head)
    ?? /\b((?:19|20)\d{2})\b\s*[·|•,-]\s*[^.]{0,30}?(?:benzin|petrol|diesel|elektro|electric|hybrid|schaltgetriebe|automatik|manual|automatic)/i.exec(head);
  if (spec?.[1]) { const y = ok(Number(spec[1])); if (y) return y; }
  for (const m of head.matchAll(/\b\d{1,2}\s*\/\s*((?:19|20)\d{2})\b/g)) {
    const before = head.slice(Math.max(0, m.index - 24), m.index);
    if (/tüv|tuv|\bhu\b|\bau\b|inspection|gültig|valid/i.test(before)) continue;
    const y = ok(Number(m[1])); if (y) return y;
  }
  return null;
}
// Seller as the page names it: labelled seller, a dealer company
// (Autohaus … GmbH), or an honest private/dealer kind when the page
// states the kind but no name. Never invented.
function parseCarSeller(text: string): { name: string | null; kind: "dealer" | "private" | "auction" | null } {
  const clean = (v: string) => v.replace(/\s+/g, " ").replace(/[·|]+$/, "").trim().slice(0, 120);
  const labelled = /(?:verkäufer|anbieter|seller|dealer|händler)\s*[:\-]\s*([^·|€$£\n]{2,80})/i.exec(text);
  if (labelled?.[1]) {
    const name = clean(labelled[1].split(/\s{2,}|\b(?:in|aus)\s+\d{5}\b/)[0]!);
    if (name.length >= 2 && !/^(privat|private|gewerblich|dealer)$/i.test(name)) {
      return { name, kind: /gmbh|autohaus|händler|dealer|e\.k\.|kg\b|ohg/i.test(name) ? "dealer" : null };
    }
  }
  const company = /\b((?:Autohaus|Autoforum|Autozentrum|Automobile|Auto)\s+[A-ZÄÖÜ][\wäöüß&.-]+(?:\s+[A-ZÄÖÜ][\wäöüß&.-]+){0,3}(?:\s+(?:GmbH|e\.K\.|KG|OHG))?)/.exec(text)
    ?? /\b([A-ZÄÖÜ][\wäöüß&.-]+(?:\s+[A-ZÄÖÜ][\wäöüß&.-]+){0,3}\s+(?:GmbH|e\.K\.))\b/.exec(text);
  if (company?.[1]) return { name: clean(company[1]), kind: "dealer" };
  // kleinanzeigen listing page seller box prints initials + name +
  // "Privater Nutzer" / "Gewerblicher Nutzer" — no label colon and
  // never the word Privatanbieter (that is the search-results shape).
  const vip = /([A-ZÄÖÜ][\wäöüß'.-]*(?:\s+[A-ZÄÖÜ][\wäöüß'.-]*){0,3})\s+(Privater|Gewerblicher)\s+Nutzer\b/.exec(text);
  if (vip?.[1]) {
    const parts = vip[1].split(/\s+/);
    if (/^(anbieter|verkäufer)$/i.test(parts[0]!)) parts.shift(); // "Anbieter OI <Name> Privater Nutzer"
    if (parts.length > 2 && /^[A-ZÄÖÜ]{2}$/.test(parts[0]!)) parts.shift(); // initials badge
    const name = clean(parts.join(" "));
    return { name: name.length >= 2 ? name : null, kind: vip[2] === "Privater" ? "private" : "dealer" };
  }
  if (/privatanbieter|privater anbieter|privater nutzer|privatverkäufer|private seller|privat\b/i.test(text)) return { name: null, kind: "private" };
  if (/gewerblicher anbieter|gewerblicher verkäufer|gewerblicher nutzer|händler|dealer/i.test(text)) return { name: null, kind: "dealer" };
  return { name: null, kind: null };
}
// Seller location as printed: "06628 Naumburg Deutschland" (kleinanzeigen)
// or a labelled Standort/Location line. Never guessed from the title.
function parseCarLocation(text: string): string | null {
  const plz = /\b(\d{5})\s+([A-ZÄÖÜ][\wäöüß-]+(?:[\s-][A-ZÄÖÜ][\wäöüß-]+)?)\s+(?:Deutschland|Germany)\b/.exec(text)
    // Listing/search pages print bare "92366 Hohenfels" (date/specs
    // follow, no country) — that is the seller location as printed.
    ?? /\b(\d{5})\s+([A-ZÄÖÜ][\wäöüß-]{2,})(?=\s+(?:\d{2}\.\d{2}\.\d{4}|Deutschland|Germany|·|$))/.exec(text);
  if (plz) return `${plz[1]} ${plz[2]}`;
  const labelled = /(?:standort|location|ort)\s*[:\-]\s*([^·|€$£\n]{2,60})/i.exec(text);
  return labelled?.[1]?.replace(/\s+/g, " ").trim().slice(0, 80) || null;
}
function carSpecLabel(s: CarSpec): string {
  const parts = [`${s.make} ${s.model}`.trim()];
  if (s.yearFrom || s.yearTo) parts.push(`${s.yearFrom ?? "…"}–${s.yearTo ?? "…"}`);
  if (s.fuel) parts.push(s.fuel);
  if (s.gearbox) parts.push(s.gearbox);
  if (s.maxKm) parts.push(`≤ ${s.maxKm.toLocaleString("de-DE")} km`);
  if (s.location) parts.push(s.location);
  return parts.join(" · ");
}

const carExtractionSchema = z.object({
  listings: z.array(z.object({
    title: z.string(),
    price: z.number(),
    currency: z.string(),
    km: z.number().int().nullable(),
    year: z.number().int().nullable(),
    fuel: z.string().nullable(),
    gearbox: z.string().nullable(),
    location: z.string().nullable(),
    sellerName: z.string().nullable(),
    sellerKind: z.enum(["dealer", "private", "auction"]).nullable(),
    titleStatus: z.enum(["clean", "salvage", "unknown"]),
    url: z.string(),
  })).max(16),
  verdict: z.string(),
});

// Direct marketplace search-page fetch: when Tavily is quota-dead or
// thin, the marketplaces' own search pages still carry concrete
// listing links with price/spec snippets. Each anchor that points at
// a real listing URL becomes evidence (title + the text chunk that
// follows it on the page); the deterministic pass below then only
// shows prices/specs printed in that chunk. Bot-blocked pages simply
// yield nothing — honest empty, never invented.
function carSearchPageUrl(domain: string, q: string): string | null {
  const e = encodeURIComponent(q);
  if (domain === "mobile.de") return `https://suchen.mobile.de/fahrzeuge/search.html?q=${e}`;
  if (domain.startsWith("autoscout24.")) return `https://www.${domain}/lst?atype=C&q=${e}`;
  if (domain === "cars.com") return `https://www.cars.com/shopping/results/?keyword=${e}`;
  if (domain.startsWith("cargurus.")) return `https://www.${domain}/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action?sourceContext=carGurusHomePageModel&search=${e}`;
  if (domain.startsWith("copart.")) return `https://www.${domain}/lotSearchResults/?free=true&query=${e}`;
  if (domain === "autobidmaster.com") return `https://www.autobidmaster.com/en/search/?query=${e}`;
  if (domain.startsWith("ebay.")) return `https://www.${domain}/sch/i.html?_nkw=${e}`;
  if (domain === "kleinanzeigen.de") return `https://www.kleinanzeigen.de/s-autos/${e}/k0c216`;
  return null;
}
function stripHtmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&euro;/g, "€")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();
}
async function fetchCarSearchEvidence(domain: string, q: string): Promise<EvidenceItem[]> {
  const url = carSearchPageUrl(domain, q);
  if (!url) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    let html = "";
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", Accept: "text/html" } });
      if (!res.ok) return [];
      html = (await res.text()).slice(0, 900000);
    } finally { clearTimeout(timer); }
    const out: EvidenceItem[] = [];
    const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    const anchors: { href: string; abs: string; inner: string; title: string; end: number; start: number }[] = [];
    let m: RegExpExecArray | null;
    while ((m = anchorRe.exec(html)) !== null) {
      let absHref = "";
      try { absHref = new URL(m[1]!.replace(/&amp;/g, "&"), url).toString(); } catch { /* keep empty */ }
      anchors.push({ href: m[1]!, abs: absHref, inner: m[2]!, title: stripHtmlText(m[2]!), start: m.index, end: anchorRe.lastIndex });
    }
    for (let i = 0; i < anchors.length && out.length < 8; i++) {
      const a = anchors[i]!;
      let abs = "";
      try { abs = new URL(a.href, url).toString(); } catch { continue; }
      if (!isCarListingUrl(abs) || a.title.length < 8) continue;
      // Specs/seller sit after the title, past same-listing links
      // (image anchor, watchlist) — chunk until the NEXT listing.
      let chunkEnd = Math.min(html.length, a.end + 3000);
      for (let j = i + 1; j < anchors.length; j++) {
        if (anchors[j]!.abs && anchors[j]!.abs !== abs && isCarListingUrl(anchors[j]!.abs)) { chunkEnd = Math.min(chunkEnd, anchors[j]!.start); break; }
      }
      const chunk = stripHtmlText(html.slice(a.end, chunkEnd));
      const text = `${a.title} ${chunk}`.slice(0, 2000);
      if (!/\d/.test(text)) continue;
      // The listing's own photo sits in/near its anchor — capture
      // srcset/data-srcset (largest candidate) as well as lazy src,
      // choosing the image tag closest to this anchor so a neighbour
      // listing's photo is not filed under this car. Placeholder /
      // data-URI lazy stubs are skipped, never shown as the photo.
      // kleinanzeigen puts the photo in a SEPARATE image anchor with
      // the same href, often >1600 chars of markup before the title
      // anchor — search same-href anchors first, then a wider window.
      const sameHref = anchors.filter((x) => x.abs === abs).map((x) => x.inner).join(" ");
      const winStart = Math.max(0, a.start - 6000);
      const win = sameHref + " " + html.slice(winStart, chunkEnd);
      let imageUrl: string | null = null;
      let bestDist = Infinity;
      for (const tag of win.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
        const attrs = tag[0];
        const pick = (re: RegExp) => { const v = re.exec(attrs)?.[1]; return v ? decodeHtmlEntities(v) : null; };
        let cand = pick(/\b(?:data-srcset|srcset)=["']([^"']+)["']/i);
        if (cand) {
          cand = cand.split(",").map((part) => {
            const bits = part.trim().split(/\s+/);
            const w = Number((bits[1] ?? "").replace(/[^\d.]/g, "")) || 0;
            return { u: bits[0] ?? "", w };
          }).filter((c) => c.u).sort((x, y) => y.w - x.w)[0]?.u ?? null;
        }
        cand ??= pick(/\b(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i);
        if (!cand || /^data:/i.test(cand) || /placeholder|blank|spacer|1x1|loading/i.test(cand)) continue;
        let absImg: string | null = null;
        try { absImg = new URL(cand, url).toString(); } catch { continue; }
        if (isJunkProductImage(absImg)) continue;
        const dist = (tag.index ?? 0) < sameHref.length ? 0 : Math.abs(winStart + ((tag.index ?? 0) - sameHref.length - 1) - a.start);
        if (dist < bestDist) { bestDist = dist; imageUrl = absImg; }
      }
      if (!imageUrl) {
        const bgRaw = /background-image\s*:\s*url\(["']?([^"')]+)["']?\)/i.exec(win)?.[1]; const bg = bgRaw ? decodeHtmlEntities(bgRaw) : undefined;
        if (bg && !/^data:/i.test(bg)) { try { const u = new URL(bg, url).toString(); if (!isJunkProductImage(u)) imageUrl = u; } catch { /* no photo */ } }
      }
      out.push({ title: a.title.slice(0, 200), source: retailerFromUrl(abs), url: abs, text, imageUrl: !isJunkProductImage(imageUrl) ? imageUrl : null });
    }
    return out;
  } catch { return []; }
}
// A labelled auction price ("Current Bid: $23,200", "Buy It Now
// $9,900") is the lot's price — never the estimated retail value or
// MSRP printed beside it.
function labelledCarPrice(text: string): { amount: number; currency: string } | null {
  const m = /(current bid|buy it now|sofortkauf(?:spreis)?|startgebot|highest bid)\b[^0-9€$£]{0,24}/i.exec(text);
  if (!m) return null;
  const prices = parseCarPrices(text.slice(m.index, m.index + 120));
  return prices[0] ?? null;
}

async function searchCars(
  ctx: Ctx,
  spec: CarSpec,
  lang: UiLang,
): Promise<{ offers: Offer[]; verdict: string; checkedNames: string }> {
  const market = CAR_MARKETS[spec.market] ?? CAR_MARKETS.DE!;
  const specLabel = carSpecLabel(spec);
  const tavilyKey = await getAiKey(ctx, "tavily");
  const usage = await getAiUsage(ctx);
  const keyedBudgetLeft = usage.searches < AI_LIMITS.searches && usage.daySearches < AI_DAILY_CAPS.searches;
  const callKey = keyedBudgetLeft ? tavilyKey : null;

  const deMarket = ["DE", "AT", "CH"].includes(spec.market);
  const fuelQ = deMarket ? ({ Petrol: "Benzin", Electric: "Elektro", LPG: "LPG" } as Record<string, string>)[spec.fuel ?? ""] ?? spec.fuel ?? "" : spec.fuel ?? "";
  const gearQ = deMarket ? ({ Manual: "Schaltgetriebe", Automatic: "Automatik" } as Record<string, string>)[spec.gearbox ?? ""] ?? spec.gearbox ?? "" : spec.gearbox ?? "";
  // Valuation centres on the car's own year; "ab <yearFrom>" searched
  // newer cars that the ±window post-filter then killed (no listings).
  const yearQ = spec.purpose === "value" && spec.yearFrom && spec.yearTo
    ? String(Math.round((spec.yearFrom + spec.yearTo) / 2))
    : spec.yearFrom ? `ab ${spec.yearFrom}` : "";
  const queryBits = [spec.make, spec.model, yearQ, fuelQ, gearQ, spec.location ?? ""].filter(Boolean).join(" ");
  const byUrl = new Map<string, EvidenceItem>();
  const add = (items: EvidenceItem[]) => {
    for (const it of items) {
      if (!it.url || !isCarListingUrl(it.url)) continue;
      const prev = byUrl.get(it.url);
      if (!prev || it.text.length > prev.text.length) {
        const placeholder = /^(product page|result)$/i.test(it.title.trim());
        byUrl.set(it.url, { ...(placeholder && prev ? { ...it, title: prev.title } : it), imageUrl: !isJunkProductImage(it.imageUrl) ? it.imageUrl : prev?.imageUrl ?? null });
      } else if (prev && !prev.imageUrl && !isJunkProductImage(it.imageUrl)) {
        // A longer text chunk must not discard a real photo.
        byUrl.set(it.url, { ...prev, imageUrl: it.imageUrl });
      }
    }
  };
  const domains = [...market.domains, ...(spec.includeAuctions ? market.auctions : [])];
  // Direct marketplace search pages first (free, no quota): listing
  // links + printed price/spec snippets straight from the source.
  {
    const directDomains = [...domains, ...(spec.includeAuctions && !domains.includes("autobidmaster.com") ? ["autobidmaster.com"] : [])];
    const pages = await Promise.all(directDomains.slice(0, 8).map((d) => fetchCarSearchEvidence(d, queryBits)));
    for (const items of pages) add(items);
  }
  try {
    add(await tavilySearchOnce(ctx, callKey, `${queryBits} kaufen Preis`, 10, domains));
  } catch { /* web search fallback below */ }
  if (byUrl.size < 4) {
    try {
      add(await tavilySearchOnce(ctx, callKey, `${queryBits} buy price`, 8, domains));
    } catch { /* web search fallback below */ }
  }
  if (byUrl.size < 4) {
    for (const d of domains.slice(0, 4)) {
      try {
        const res = await ctx.tool.web_search(`${queryBits} site:${d}`, { count: 6 } as never);
        const results = res.content.results ?? [];
        add(results.map((r) => ({ title: r.title, source: r.source ?? retailerFromUrl(r.url ?? null), url: r.url ?? null, text: r.snippet ?? "" })));
      } catch { /* built-in search unavailable */ }
      if (byUrl.size >= 8) break;
    }
  }
  // Extract the most promising listing pages (max two per
  // marketplace, up to six) — the specs and the real price usually
  // only exist in the page body, not the search snippet.
  {
    const perHost = new Map<string, number>();
    const candidates: string[] = [];
    for (const it of byUrl.values()) {
      if (candidates.length >= 6) break;
      let host = "";
      try { host = new URL(it.url!).hostname; } catch { continue; }
      const n = perHost.get(host) ?? 0;
      if (n >= 2) continue;
      perHost.set(host, n + 1);
      candidates.push(it.url!);
    }
    if (candidates.length > 0) {
      try { add(await tavilyExtract(ctx, callKey, candidates)); } catch { /* snippets only */ }
    }
  }
  const evidenceItems = [...byUrl.values()].slice(0, 14);
  // Availability probe for eBay listings: the plain page extract
  // strips the "This listing ended" banner as boilerplate (a dead
  // $499,980 classic sailed through as a live offer), so ask the
  // extractor for the availability-relevant chunks explicitly and
  // append them — the ended checks below then see the marker.
  {
    const ebayUrls = evidenceItems.filter((it) => /ebay\./i.test(it.url ?? "")).map((it) => it.url!).slice(0, 6);
    if (ebayUrls.length > 0) {
      try {
        const data = await tavilyPost(ctx, callKey, "/extract", { urls: ebayUrls, extract_depth: "advanced", format: "text", query: "This listing ended — Buy It Now, time left, availability" });
        const results = (data.results as { url?: string; raw_content?: string }[] | undefined) ?? [];
        for (const r of results) {
          const item = evidenceItems.find((it) => it.url === r.url);
          if (item && r.raw_content) item.text = `${item.text}\n${r.raw_content.slice(0, 3000)}`;
        }
      } catch { /* probe is best-effort */ }
    }
  }
  const checkedNames = [...new Set(evidenceItems.map((it) => retailerFromUrl(it.url)))].join(", ");
  if (evidenceItems.length === 0) {
    return { offers: [], verdict: CAR_NONE_T[lang](specLabel, domains.map((d) => d.replace(/^www\./, "")).join(", ")), checkedNames };
  }
  const allowedUrls = new Set(evidenceItems.map((it) => it.url!));
  const evidence = evidenceItems
    .map((r, i) => `[${i + 1}] ${r.title}\nSource: ${r.source}\nURL: ${r.url}\n${r.text.slice(0, 1100)}`)
    .join("\n\n")
    .slice(0, 15000);
  const budgetLine = spec.budgetCents != null ? `The buyer's maximum budget is €${(spec.budgetCents / 100).toFixed(0)}.` : "The buyer has not set a budget.";
  const extractionPrompt = `You are Owlget's car researcher. Below are live listing pages from car marketplaces for: "${specLabel}". ${budgetLine}\n\nExtract every concrete car listing: the exact title as the page names it, the price AS PRINTED with its currency code (EUR, USD, GBP, CHF, PLN, AED, INR, AUD), mileage in km (if the page states miles, convert: 1 mile = 1.609 km and round), first-registration year, fuel, gearbox, location, seller name if the page names one, sellerKind (dealer / private / auction), and titleStatus: "salvage" ONLY when the page itself says salvage, rebuilt, accident-damaged or total loss — otherwise "unknown" (never guess "clean"). Give the listing's own URL exactly as shown. NEVER invent or estimate any value: if a field is not stated on the page, return null for it. Ignore prices that are not the car's own price (shipping, deposits, financing examples, parts, other cars in "similar items"). On auction pages use the Buy It Now price when printed, otherwise the current bid. Then write a short verdict (2-3 sentences) in ${LANG_NAME[lang]} about ONLY the listings you extracted: the cheapest one, how the prices spread, and any caution (auction fees, salvage, a suspiciously cheap listing). If no page contains a concrete price, return an empty listings list and say so in the verdict.`;
  let extracted: z.infer<typeof carExtractionSchema> | null = null;
  {
    // Car extraction IS the listing parser, so it gets a longer
    // deadline — but not an unbounded one.
    const fromProvider = await withDeadline(providerJson(
      ctx,
      `${extractionPrompt}\n\nRespond with JSON only, in exactly this shape: {"listings":[{"title":"...","price":12345,"currency":"EUR","km":50000 or null,"year":2021 or null,"fuel":"..." or null,"gearbox":"..." or null,"location":"..." or null,"sellerName":"..." or null,"sellerKind":"dealer"|"private"|"auction" or null,"titleStatus":"salvage"|"unknown","url":"..."}],"verdict":"..."}\n\nLISTING PAGES:\n${evidence}`,
    ), 12000, null);
    const checkedProvider = carExtractionSchema.safeParse(fromProvider);
    if (checkedProvider.success) extracted = checkedProvider.data;
  }
  if (!extracted) {
    try {
      extracted = await ctx.inference.complete(`${extractionPrompt}\n\nLISTING PAGES:\n${evidence}`, { schema: carExtractionSchema, timeout_secs: 60 });
    } catch { extracted = null; }
  }
  const { rates, live: fxLive } = await eurRates();
  const evidenceByUrl = new Map(evidenceItems.map((it) => [it.url!, it]));
  const normMake = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-\s]+/g, " ").trim();
  const makeKey = normMake(spec.make);
  const makeAliases = [makeKey, ...(makeKey === "vw" ? ["volkswagen"] : []), ...(makeKey === "volkswagen" ? ["vw"] : []), ...(makeKey.startsWith("mercedes") ? ["mercedes"] : [])];
  const titleHasMake = (title: string) => makeAliases.some((a) => normMake(title).includes(a));
  const offers: Offer[] = [];
  const seen = new Set<string>();
  for (const l of extracted?.listings ?? []) {
    if (!l.url || !allowedUrls.has(l.url) || !isCarListingUrl(l.url)) continue;
    if (seen.has(l.url)) continue;
    const ev = evidenceByUrl.get(l.url);
    if (!ev) continue;
    // An ended / sold-out listing is not a live offer (eBay prints
    // "This listing ended on …" and JSON-LD OutOfStock on the page;
    // its extract head also carries a bare "Ended" marker).
    if (/this listing (has|was )?ended|listing (has )?ended|ended by the seller|has ended|outofstock|no longer available|bereits verkauft/i.test(ev.text)) continue;
    if (/ebay\./i.test(l.url) && /\bended\b/i.test(ev.text.slice(0, 2000))) continue;
    const title = (l.title ?? "").replace(/\s+/g, " ").trim();
    if (isJunkScrapeTitle(title)) continue;
    if (!titleHasMake(title)) continue;
    // The price must be printed on that very page, in that currency.
    const currency = (l.currency || "EUR").toUpperCase();
    const pagePrices = parseCarPrices(`${ev.title}\n${ev.text}`).filter((p) => p.currency === currency);
    const printed = pagePrices.find((p) => Math.abs(p.amount - l.price) <= Math.max(150, l.price * 0.02));
    if (!printed) continue;
    // Mileage-as-price guard: a "price" equal to the page's odometer
    // (or to the model's own km) is a swapped field, not a price.
    // Skip the model listing — the deterministic pass below can still
    // recover the real printed price from the same evidence.
    if (carMileageValues(`${ev.title}\n${ev.text}`).has(printed.amount)) continue;
    if (l.km != null && l.km > 0 && Math.abs(l.price - l.km) < 1) continue;
    const labelled = labelledCarPrice(`${ev.title}\n${ev.text}`);
    if (labelled && Math.abs(labelled.amount - printed.amount) > Math.max(150, printed.amount * 0.02)) continue;
    // Auction/marketplace pages print many prices (bids, deposits,
    // financing examples, other cars): a tiny "price" on a page whose
    // headline car costs far more is a stray figure, not the car's
    // price — drop the offer rather than show a wrong price.
    if (printed.amount < 2000 && pagePrices.some((p) => p.amount >= 15000)) continue;
    const rate = rates[currency] ?? null;
    if (rate == null) continue;
    const priceCents = Math.round(printed.amount * rate * 100);
    if (priceCents < 30000 || priceCents > 50000000) continue;
    const textDigits = `${ev.title}\n${ev.text}`;
    // Specs survive only when the page itself states them.
    let km = l.km != null && l.km > 0 && l.km < 2_000_000 ? l.km : null;
    if (km != null) {
      const kmRe = new RegExp(String(km).replace(/\B(?=(\d{3})+(?!\d))/g, "[.,\\s]?"));
      if (!kmRe.test(textDigits)) km = null;
    }
    // No future years (2027 in Dec 2026) and no bare digit matches:
    // ©/TÜV/warranty years on the page are not the registration year.
    let year = l.year != null && l.year >= 1960 && l.year <= new Date().getFullYear() ? l.year : null;
    if (year != null && parseCarYear(textDigits, title) !== year) year = null;
    if (year == null) year = parseCarYear(textDigits, title);
    let fuel = canonCarFuel(l.fuel);
    if (fuel && !CAR_FUEL_RE.find(([k]) => k === fuel)![1].test(textDigits)) fuel = null;
    if (!fuel) fuel = labelledCarFuel(textDigits);
    let gearbox = canonCarGear(l.gearbox);
    if (gearbox && !CAR_GEAR_RE.find(([k]) => k === gearbox)![1].test(textDigits)) gearbox = null;
    const location = (l.location && textDigits.toLowerCase().includes(l.location.toLowerCase().split(/[\s,]/)[0]!) ? l.location.slice(0, 80) : null) ?? parseCarLocation(textDigits);
    const parsedSeller = parseCarSeller(textDigits);
    const sellerName = (l.sellerName && textDigits.toLowerCase().includes(l.sellerName.toLowerCase().split(/\s/)[0]!) ? l.sellerName.slice(0, 120) : null) ?? parsedSeller.name;
    let host = "";
    try { host = new URL(l.url).hostname.toLowerCase(); } catch { host = ""; }
    const isAuction = CAR_AUCTION_HOSTS.test(host);
    let titleStatus: "clean" | "salvage" | "unknown" = "unknown";
    if (/salvage|rebuilt title|unfallfahrzeug|accident damage|total loss|wrecked|flood damage/i.test(textDigits)) titleStatus = "salvage";
    else if (l.titleStatus === "salvage") titleStatus = "unknown"; // model claimed it, page doesn't prove it
    const carPriceNote = currency !== "EUR"
      ? `Listed at ${currency} ${printed.amount.toLocaleString("en-US")} · ≈ converted at ${currency} 1 = €${rate.toFixed(3)}${fxLive ? " (ECB reference rate)" : " (approximate rate — check the live rate)"}`
      : null;
    seen.add(l.url);
    offers.push({
      retailer: retailerFromUrl(l.url),
      priceCents,
      url: l.url,
      urlKind: "product",
      note: [carPriceNote, VERDICT_T[lang].checkedAt(fmtTime(new Date(), lang))].filter(Boolean).join(" · "),
      totalCents: priceCents,
      deliveryCents: null,
      score: 0,
      sellerType: isAuction ? "auction" : l.sellerKind === "dealer" ? "dealer" : "private",
      title,
      imageUrl: !isJunkProductImage(ev.imageUrl) ? ev.imageUrl ?? null : null,
      sellerName,
      sellerLocation: location,
      carKm: km,
      carYear: year,
      carFuel: fuel,
      carGearbox: gearbox,
      carSellerKind: isAuction ? "auction" : l.sellerKind ?? parsedSeller.kind,
      carTitleStatus: titleStatus,
      carAuction: isAuction || undefined,
      carPriceNote,
    });
  }
  // Deterministic pass: any fetched listing page the model pass did
  // not cover still becomes an offer when its own title names the
  // make and its own text prints a price — specs parsed only from
  // explicit patterns on that page, never guessed.
  for (const ev of evidenceItems) {
    if (seen.has(ev.url!)) continue;
    if (/this listing (has|was )?ended|listing (has )?ended|ended by the seller|has ended|outofstock|no longer available|bereits verkauft/i.test(ev.text)) continue;
    if (/ebay\./i.test(ev.url!) && /\bended\b/i.test(ev.text.slice(0, 2000))) continue;
    const title = ev.title.replace(/\s+/g, " ").replace(/\s*\|\s*[^|]{2,40}$/, "").trim();
    if (isJunkScrapeTitle(title)) continue;
    if (!titleHasMake(title)) continue;
    const text = `${ev.title}\n${ev.text}`;
    const rawPrices = parseCarPrices(text);
    if (rawPrices.length === 0) continue;
    // Mileage-as-price guard: never let an odometer value into the
    // price pool, even when a stray currency symbol made it parse as
    // one. If it was the only candidate, the listing is dropped
    // rather than shown at its mileage.
    const mileageValues = carMileageValues(text);
    const converted = rawPrices
      .filter((p) => !mileageValues.has(p.amount))
      .map((p) => ({ ...p, cents: rates[p.currency] != null ? Math.round(p.amount * rates[p.currency]! * 100) : -1 }))
      .filter((p) => p.cents >= 30000 && p.cents <= 50000000);
    if (converted.length === 0) continue;
    const titlePrices = parseCarPrices(ev.title).map((p) => `${p.currency}:${p.amount}`);
    // The listing's own price sits at the TOP of its page; part,
    // finance and similar-item prices sit deep inside. Prefer a price
    // printed in the title, then the largest price in the page head,
    // then the median — and never a tiny price on a page that also
    // prints a real car price (the same guard as the model pass).
    const headPrices = parseCarPrices(text.slice(0, 2000))
      .filter((p) => !mileageValues.has(p.amount))
      .map((p) => ({ ...p, cents: rates[p.currency] != null ? Math.round(p.amount * rates[p.currency]! * 100) : -1 }))
      .filter((p) => p.cents >= 30000 && p.cents <= 50000000);
    const labelled = labelledCarPrice(text);
    const pick =
      (labelled ? converted.find((p) => p.currency === labelled.currency && Math.abs(p.amount - labelled.amount) <= Math.max(150, labelled.amount * 0.02)) : undefined) ??
      converted.find((p) => titlePrices.includes(`${p.currency}:${p.amount}`)) ??
      (headPrices.length > 0 ? headPrices.sort((a, b) => b.cents - a.cents)[0]! : undefined) ??
      converted.sort((a, b) => a.cents - b.cents)[Math.floor(converted.length / 2)]!;
    if (pick.amount < 2000 && converted.some((p) => p.currency === pick.currency && p.amount >= 15000)) continue;
    let km: number | null = null;
    const kmM = /(\d{1,3}(?:[.,\s]\d{3})+|\d{4,7})\s?km\b/i.exec(text) ?? /(\d{1,3}(?:,\d{3})+|\d{4,7})\s?(?:miles|mi)\b/i.exec(text);
    if (kmM?.[1]) {
      const rawKm = Number(kmM[1].replace(/[.,\s]/g, ""));
      const asKm = /km\b/i.test(kmM[0]) ? rawKm : Math.round(rawKm * 1.609);
      if (asKm > 0 && asKm < 2_000_000) km = asKm;
    }
    const year = parseCarYear(text, title);
    // Labelled fuel only, else title/head — never the first fuel word
    // anywhere (filter menus / similar cars print other fuels).
    const fuelHit = labelledCarFuel(text) ?? canonCarFuel(/(Diesel|Benzin|Petrol|Gasoline|Elektro|Electric|Hybrid|LPG|Erdgas|CNG)/i.exec(text.slice(0, 1200))?.[1]);
    const gearHit = canonCarGear(/(Automatik|Automatic|DSG|Schaltgetriebe|Handschaltung|Manual|Tiptronic|CVT|Halbautomatik)/i.exec(text.slice(0, 1200))?.[1]);
    const locHit = parseCarLocation(text) ?? /\bin\s+([A-ZÄÖÜ][\wäöüß-]+(?:-[\wäöüß-]+)?)\s+for\s/i.exec(title)?.[1] ?? null;
    let host = "";
    try { host = new URL(ev.url!).hostname.toLowerCase(); } catch { host = ""; }
    const isAuction = CAR_AUCTION_HOSTS.test(host);
    const parsedSeller = parseCarSeller(text);
    const sellerKind: "dealer" | "private" | "auction" | null = isAuction ? "auction" : parsedSeller.kind;
    const carPriceNote = pick.currency !== "EUR"
      ? `Listed at ${pick.currency} ${pick.amount.toLocaleString("en-US")} · ≈ converted at ${pick.currency} 1 = €${rates[pick.currency]!.toFixed(3)}${fxLive ? " (ECB reference rate)" : " (approximate rate — check the live rate)"}`
      : null;
    seen.add(ev.url!);
    offers.push({
      retailer: retailerFromUrl(ev.url),
      priceCents: pick.cents,
      url: ev.url,
      urlKind: "product",
      note: [carPriceNote, VERDICT_T[lang].checkedAt(fmtTime(new Date(), lang))].filter(Boolean).join(" · "),
      totalCents: pick.cents,
      deliveryCents: null,
      score: 0,
      sellerType: isAuction ? "auction" : sellerKind === "dealer" ? "dealer" : "private",
      title,
      imageUrl: !isJunkProductImage(ev.imageUrl) ? ev.imageUrl ?? null : null,
      sellerName: parsedSeller.name,
      sellerLocation: locHit,
      carKm: km,
      carYear: year,
      carFuel: fuelHit,
      carGearbox: gearHit,
      carSellerKind: sellerKind,
      carTitleStatus: /salvage|rebuilt title|unfallfahrzeug|accident damage|total loss|wrecked|flood damage/i.test(text) ? "salvage" : "unknown",
      carAuction: isAuction || undefined,
      carPriceNote,
    });
  }
  // Scam / risk flags from the report's own verified numbers only.
  if (offers.length > 0) {
    const sortedPrices = offers.map((o) => o.priceCents).sort((a, b) => a - b);
    // Trimmed median: one extreme outlier (a €460k show car among
    // €15–35k classics) must not drag the "suspiciously cheap"
    // baseline so high that ordinary listings get flagged.
    const trim = sortedPrices.length >= 8 ? Math.floor(sortedPrices.length * 0.15) : 0;
    const trimmed = sortedPrices.slice(trim, sortedPrices.length - trim);
    const median = trimmed[Math.floor(trimmed.length / 2)]!;
    for (const o of offers) {
      const reasons: string[] = [];
      let score = 100;
      if (offers.length >= 3 && o.priceCents < median * 0.6) {
        reasons.push(CAR_FLAG_T[lang].tooCheap(Math.round((1 - o.priceCents / median) * 100)));
        score -= 50;
      }
      if (o.carTitleStatus === "salvage") { reasons.push(CAR_FLAG_T[lang].salvage); score -= 30; }
      if (o.carKm == null && o.carYear == null) { reasons.push(CAR_FLAG_T[lang].thin); score -= 15; }
      if (o.carAuction) reasons.push(CAR_FLAG_T[lang].auction);
      o.trustScore = Math.max(5, Math.min(100, score));
      o.trustLabel = score < 45 ? "avoid" : score < 75 ? "check" : "good";
      o.trustReasons = reasons;
      o.isRisky = score < 45;
    }
  }
  offers.sort((a, b) => a.priceCents - b.priceCents);
  // Search snippets often carry no photo/year/seller — the listing's
  // own page does (og:image + spec/seller lines). Enrich only the
  // missing fields, in parallel, from that page; a bot-blocked page
  // simply leaves the honest placeholder/"Not stated".
  await Promise.all(offers.slice(0, 8).filter((o) => o.url && (!o.imageUrl || o.carYear == null || !o.sellerName || !o.carSellerKind || !o.sellerLocation)).map(async (o) => {
    const page = await fetchRetailerPage(o.url!, 7000);
    if (!page) return;
    if (o.imageUrl) o.imageUrl = decodeHtmlEntities(o.imageUrl);
    if ((!o.imageUrl || /&#/.test(o.imageUrl)) && page.imageUrl) o.imageUrl = page.imageUrl;
    if (o.carYear == null) o.carYear = parseCarYear(page.text, o.title ?? page.title);
    if (!o.sellerName || !o.carSellerKind) {
      const ps = parseCarSeller(page.text);
      if (!o.sellerName) o.sellerName = ps.name;
      if (!o.carSellerKind && ps.kind) o.carSellerKind = ps.kind;
    }
    if (!o.sellerLocation) o.sellerLocation = parseCarLocation(page.text);
  }));
  const shown = offers.slice(0, 12);
  // The model's verdict narrates every listing it extracted — when
  // validation dropped some of them, that narration would describe
  // cars the report does not contain, so fall back to the factual
  // found-line built from the surviving offers only.
  // Deterministic verdict from the surviving cards ONLY. The model's
  // free-form narration quoted prices/listings that did not match the
  // cards shown (chat summary mismatch), so it is never used.
  const sortedShown = [...shown].sort((a, b) => a.priceCents - b.priceCents);
  const verdict = sortedShown.length > 0
    ? VERDICT_T[lang].found(specLabel, sortedShown.length, fmtEur(sortedShown[0]!.priceCents, lang), sortedShown[0]!.retailer)
    : CAR_NONE_T[lang](specLabel, checkedNames || domains.join(", "));
  return { offers: sortedShown, verdict, checkedNames };
}

// The deal-search pipeline as a callable unit: the Find deals form
// (runDealSearch) and the one-prompt agent (runOnePromptAgent) run
// the identical search → compare → draft → save flow, so a report
// the agent produces is a normal deal report the Buy flow, the chat
// and the library already understand.
async function executeDealSearch(
  ctx: Ctx,
  sessionToken: string | undefined,
  args: { query: string; inputUrl?: string; budgetCents?: number; language?: string; paymentMode?: "cash" | "installments"; termMonths?: number; forceFresh?: boolean },
): Promise<{ deal: z.infer<typeof dealRow> }> {
  const scope = await resolveScope(ctx, sessionToken);
  rateLimit("dealSearch", 12, 60_000, scope.profileKey);
  const prof = await profileLocale(ctx, scope.profileKey);
  const payPref = await profilePayMode(ctx, scope.profileKey);
  const lang = args.language ? normLang(args.language) : prof.lang;
  const payMode = args.paymentMode ?? payPref.mode;
  const termMonths = args.termMonths ?? payPref.term;
  const db = ctx.db<typeof schema>();
  // Durable instant repeat: the in-memory result cache dies with the
  // Vercel instance, so a repeat landing on a cold instance re-ran
  // the full 6-9s pipeline. The saved report IS the cache — same
  // exact ask (lang/country/pay/term/budget/query) checked within
  // 10 minutes returns as-is: no providers, no history writes, no
  // draft, no packs. Only "Search again" (forceFresh) and scanned
  // links bypass it.
  const searchCacheKey = [lang, prof.country.toUpperCase(), payMode, termMonths ?? "", args.budgetCents ?? "", args.query.trim().toLowerCase().replace(/\s+/g, " ")].join("|");
  if (!args.forceFresh && !args.inputUrl) {
    const hit = (await db.select().from(schema.dealRequests)
      .where(and(inArray(schema.dealRequests.userId, scope.visible), eq(schema.dealRequests.searchCacheKey, searchCacheKey)))
      .orderBy(desc(schema.dealRequests.id)).limit(1))[0];
    if (hit && hit.status !== "bought" && hit.status !== "dismissed" && hit.lastCheckedAt
      && Date.now() - Date.parse(hit.lastCheckedAt) < 10 * 60 * 1000) {
      const deal = toDeal(hit);
      if (deal.offers.length > 0) return { deal };
    }
  }
  const { offers, verdict } = await searchOffers(
    ctx,
    args.query,
    args.budgetCents ?? null,
    lang,
    payMode,
    termMonths,
    { forceFresh: args.forceFresh ?? false, scannedUrl: args.inputUrl ?? null, profileKey: scope.profileKey },
  );
  // Price history: every verified check is recorded so Shop can
  // chart how this product's best price moves over time.
  if (offers.length > 0) {
    try {
      const key = args.query.trim().toLowerCase().replace(/\s+/g, " ");
      await Promise.all(offers.slice(0, 8).map((o) =>
        db.insert(schema.priceHistory).values({ userId: scope.writeId, productKey: key, productName: args.query, retailer: o.retailer, priceCents: o.totalCents || o.priceCents }),
      ));
    } catch { /* history is best-effort */ }
  }
  // Dedupe: an identical recent prompt reuses its report instead of
  // piling up duplicate (often empty) rows.
  const normQ = args.query.trim().toLowerCase().replace(/\s+/g, " ");
  const existing = (await db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible)).orderBy(desc(schema.dealRequests.id)).limit(40))
    .find((d) => d.query.trim().toLowerCase().replace(/\s+/g, " ") === normQ && (d.budgetCents ?? null) === (args.budgetCents ?? null) && d.status !== "bought");
  // Auto-draft a negotiation for the best offer so the report is
  // complete in one tap (editable, never sent automatically).
  let negotiationDraft: string | null = existing?.negotiationDraft ?? null;
  if (offers.length > 0 && existing && existing.bestPriceCents !== bestPriceOfOffers(offers, args.query)) negotiationDraft = null;
  const draftTarget = offers.filter((o) => SELLER_CHAT_MARKETPLACE_RE.test(o.retailer) && headlineEligible(o, wantsRefurbished(args.query))).sort((a, b) => (a.totalCents || a.priceCents) - (b.totalCents || b.priceCents))[0];
  if (draftTarget && !negotiationDraft) {
    const best = draftTarget;
    const target = args.budgetCents != null && args.budgetCents < (best.totalCents || best.priceCents) ? args.budgetCents : Math.round((best.totalCents || best.priceCents) * 0.9);
    const prompt = `Write a short, polite negotiation message in ${LANG_NAME[lang]} from a buyer to ${best.retailer} about "${args.query}". The listed price is €${((best.totalCents || best.priceCents) / 100).toFixed(2)}. The buyer offers €${(target / 100).toFixed(2)}, is ready to buy today, and asks whether the seller can meet that price or include delivery. Friendly, specific, under 90 words. Plain text only, no subject line.`;
    // Draft is best-effort colour on a finished report: 1.5s deadline,
    // then an honest template instead of holding the search open.
    negotiationDraft = await withDeadline(providerText(ctx, prompt), 1500, null)
      ?? `Hi, I'm interested in the ${args.query} listed at €${((best.totalCents || best.priceCents) / 100).toFixed(2)}. Would you accept €${(target / 100).toFixed(2)}? I'm ready to buy today — happy to proceed straight away if you can meet that price or include delivery. Thanks!`;
  }
  if (existing) {
    const keepOffers = offers.length > 0 ? offers : (() => { try { const old = JSON.parse(existing.offersJson) as unknown; return Array.isArray(old) ? (old as Offer[]) : []; } catch { return []; } })();
    // A fresh retry that found nothing new must not overwrite a
    // good report's verdict with the "no price found" text while
    // its offers are still on the card.
    const finalVerdict = offers.length > 0 ? verdict : keepOffers.length > 0 ? existing.verdict : verdict;
    await db.update(schema.dealRequests).set({
      offersJson: JSON.stringify(keepOffers),
      verdict: finalVerdict,
      // A scan/paste on a re-run records the link it came from —
      // the row must show the exact page the user pointed at.
      inputUrl: args.inputUrl ?? existing.inputUrl,
      bestPriceCents: bestPriceOfOffers(keepOffers, args.query),
      ...(offers.length > 0 && !args.inputUrl ? { searchCacheKey, lastCheckedAt: new Date().toISOString() } : {}),
      negotiationDraft: negotiationDraft ?? existing.negotiationDraft,
      status: existing.status === "dismissed" ? "report" : existing.status,
    }).where(and(eq(schema.dealRequests.id, existing.id), inArray(schema.dealRequests.userId, scope.visible)));
    const rows = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, existing.id), inArray(schema.dealRequests.userId, scope.visible)));
    const row = rows[0];
    if (!row) throw new Error("Deal search could not be saved.");
    if (offers.length > 0) await autoPrepareNegotiationPacks(ctx, row.id, args.query, offers, args.budgetCents ?? null, scope.writeId, scope.profileKey);
    ctx.invalidateQueries();
    return { deal: toDeal(row) };
  }
  if (offers.length === 0) {
    // Never save a fresh empty report: return a transient report so
    // the UI can show what was checked + retry / track actions
    // without polluting the saved list with duplicates.
    ctx.invalidateQueries();
    return {
      deal: {
        id: -1,
        query: args.query,
        inputUrl: args.inputUrl ?? null,
        budgetCents: args.budgetCents ?? null,
        status: "report",
        offers: [],
        verdict,
        negotiationDraft: null,
        bestPriceCents: null,
        createdAt: new Date().toISOString(),
        lastCheckedAt: new Date().toISOString(),
      },
    };
  }
  const inserted = await db
    .insert(schema.dealRequests).values({ userId: scope.writeId,
      query: args.query,
      inputUrl: args.inputUrl ?? null,
      budgetCents: args.budgetCents ?? null,
      status: "report",
      offersJson: JSON.stringify(offers),
      verdict,
      negotiationDraft,
      bestPriceCents: bestPriceOfOffers(offers, args.query),
      ...(args.inputUrl ? {} : { searchCacheKey, lastCheckedAt: new Date().toISOString() }),
    })
    .returning();
  const row = inserted[0];
  if (!row) throw new Error("Deal search could not be saved.");
  await autoPrepareNegotiationPacks(ctx, row.id, args.query, offers, args.budgetCents ?? null, scope.writeId, scope.profileKey);
  ctx.invalidateQueries();
  return { deal: toDeal(row) };
}

export const Actions = {
  // ---------- Dashboard ----------
  getDashboard: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns Owlget dashboard totals: deal requests, wishlist alerts, owned value, monthly spend vs budget, subscription cost, and upcoming reminders.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      dealCount: z.number(),
      openDealCount: z.number(),
      boughtDealCount: z.number(),
      totalSavedCents: z.number(),
      wishlistCount: z.number(),
      wishlistAtTarget: z.number(),
      ownedCount: z.number(),
      ownedValueCents: z.number(),
      monthSpendCents: z.number(),
      monthlyBudgetCents: z.number().nullable(),
      subscriptionMonthlyCents: z.number(),
      activeSubscriptions: z.number(),
      openLists: z.number(),
      openListItems: z.number(),
      protectionPendingCents: z.number(),
      protectionReceivedCents: z.number(),
      resaleReceivedCents: z.number(),
      negotiatedSavingsCents: z.number(),
      activeNegotiations: z.number(),
      activeGroupBuys: z.number(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const [deals, wish, owned, subs, exps, lists, listItems, budgetRow, negs, groups] =
        await Promise.all([
          db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible)),
          db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible)),
          db.select().from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible)),
          db.select().from(schema.subscriptions).where(inArray(schema.subscriptions.userId, scope.visible)),
          db.select().from(schema.expenses).where(inArray(schema.expenses.userId, scope.visible)),
          db.select().from(schema.sharedLists).where(inArray(schema.sharedLists.userId, scope.visible)),
          db.select().from(schema.sharedListItems).where(inArray(schema.sharedListItems.userId, scope.visible)),
          db
            .select()
            .from(schema.settings)
            .where(eq(schema.settings.key, scope.budgetKey)),
          db.select().from(schema.negotiations).where(inArray(schema.negotiations.userId, scope.visible)),
          db.select().from(schema.groupBuys).where(inArray(schema.groupBuys.userId, scope.visible)),
        ]);
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const purchaseMonth = owned
        .filter((o) => o.purchaseDate.startsWith(monthKey))
        .reduce((s, o) => s + o.pricePaidCents, 0);
      const expenseMonth = exps
        .filter((e) => e.date.startsWith(monthKey))
        .reduce((s, e) => s + e.amountCents, 0);
      const subMonthly = subs
        .filter((s) => s.active === 1)
        .reduce((sum, s) => {
          if (s.cycle === "monthly") return sum + s.amountCents;
          if (s.cycle === "yearly") return sum + Math.round(s.amountCents / 12);
          return sum + Math.round((s.amountCents * 52) / 12);
        }, 0);
      // Clamped per item like every other savings term: a bad refund
      // value must never drag the user's "saved" total below zero
      // (full-site test, 9 Dec 2026: profile briefly showed a large
      // negative saved figure).
      const protectionReceived = owned.reduce((s, o) => s + (o.protectionStatus === "refund_received" ? Math.max(0, o.protectionRefundCents ?? 0) : 0), 0);
      const protectionPending = owned.reduce((s, o) => s + ((o.protectionStatus === "drop_found" || o.protectionStatus === "claimed") && o.protectionBestCents != null ? Math.max(0, o.pricePaidCents - o.protectionBestCents) : 0), 0);
      const resaleReceived = owned.reduce((s, o) => s + (o.resaleStatus === "sold" ? (o.resalePriceCents ?? 0) : 0), 0);
      const negotiatedSavings = negs
        .filter((n) => n.status === "bought" && n.agreedPriceCents != null)
        .reduce((s, n) => s + Math.max(0, (n.bestVerifiedCents ?? n.agreedPriceCents!) - n.agreedPriceCents!), 0);
      // ONE source for the saved figure: each bought deal's best
      // price is derived from the offers its report actually shows
      // (derivedBestPriceCents — the same derivation the deal cards
      // use), never the stored cache column, which could disagree
      // with the shown offers and made the saved total differ
      // between surfaces.
      const saved = deals
        .filter((d) => d.status === "bought")
        .reduce((sum, d) => {
          const best = derivedBestPriceCents(d);
          if (d.budgetCents != null && best != null) {
            return sum + Math.max(0, d.budgetCents - best);
          }
          return sum;
        }, 0) + protectionReceived + negotiatedSavings;
      const budgetVal = budgetRow[0]?.value;
      return {
        dealCount: deals.length,
        openDealCount: deals.filter((d) => d.status === "report").length,
        boughtDealCount: deals.filter((d) => d.status === "bought").length,
        totalSavedCents: saved,
        wishlistCount: wish.length,
        wishlistAtTarget: wish.filter(
          (w) =>
            w.targetPriceCents != null &&
            w.currentPriceCents != null &&
            w.currentPriceCents <= w.targetPriceCents,
        ).length,
        ownedCount: owned.length,
        ownedValueCents: owned.reduce((s, o) => s + o.pricePaidCents, 0),
        monthSpendCents: purchaseMonth + expenseMonth,
        monthlyBudgetCents: budgetVal ? Number(budgetVal) : null,
        subscriptionMonthlyCents: subMonthly,
        activeSubscriptions: subs.filter((s) => s.active === 1).length,
        openLists: lists.length,
        openListItems: listItems.filter((i) => i.bought === 0).length,
        protectionPendingCents: protectionPending,
        protectionReceivedCents: protectionReceived,
        resaleReceivedCents: resaleReceived,
        negotiatedSavingsCents: negotiatedSavings,
        activeNegotiations: negs.filter((n) => ["draft", "sent", "replied", "countered"].includes(n.status)).length,
        activeGroupBuys: groups.filter((g) => g.status === "gathering" || g.status === "negotiating").length,
      };
    },
  }),

  // ---------- Deal Agent ----------
  runDealSearch: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Runs the Owlget deal agent for a product: live-searches retailers, extracts real priced offers, writes a verdict, and saves the deal report.",
    request: z.object({ sessionToken: optSessionToken,
      query: z.string().trim().min(2).max(300),
      inputUrl: z.string().trim().max(1000).optional(),
      budgetCents: z.number().int().positive().max(100_000_000).optional(),
      language: z.string().trim().max(10).optional(),
      paymentMode: z.enum(["cash", "installments"]).optional(),
      termMonths: z.number().int().min(3).max(36).optional(),
      // "Search again" sets this: the evidence cache is bypassed and
      // the search genuinely re-runs live.
      forceFresh: z.boolean().optional(),
    }),
    response: z.object({ deal: dealRow }),
    async handler(ctx, args) {
      return executeDealSearch(ctx, (args as { sessionToken?: string }).sessionToken, args);
    },
  }),

  runCarSearch: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Searches live car listings (mobile.de, AutoScout24, Kleinanzeigen, eBay Motors and, per market, AutoTrader, Cars.com, CarGurus, Leboncoin, Subito, OLX, Dubizzle, Cars24 plus Copart/IAAI/Manheim auctions): only listings whose own page was fetched and whose price and specs appear on that page are returned, saved as a Motors deal report. purpose \"value\" returns the same live evidence without saving (sell/trade-in valuation).",
    request: z.object({ sessionToken: optSessionToken,
      make: z.string().trim().min(1).max(60),
      model: z.string().trim().max(80).default(""),
      yearFrom: z.number().int().min(1960).max(2030).optional(),
      yearTo: z.number().int().min(1960).max(2030).optional(),
      fuel: z.string().trim().max(30).optional(),
      gearbox: z.string().trim().max(30).optional(),
      maxKm: z.number().int().positive().max(2_000_000).optional(),
      budgetCents: z.number().int().positive().max(100_000_000).optional(),
      location: z.string().trim().max(80).optional(),
      market: z.string().trim().max(4).optional(),
      includeAuctions: z.boolean().optional(),
      purpose: z.enum(["buy", "value"]).optional(),
      language: z.string().trim().max(10).optional(),
    }),
    response: z.object({ deal: dealRow }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      rateLimit("carSearch", 8, 60_000, scope.profileKey);
      const lang = args.language ? normLang(args.language) : (await profileLocale(ctx, scope.profileKey)).lang;
      const prof = await profileLocale(ctx, scope.profileKey);
      const spec: CarSpec = {
        make: args.make,
        model: args.model ?? "",
        yearFrom: args.yearFrom ?? null,
        yearTo: args.yearTo ?? null,
        fuel: args.fuel ?? null,
        gearbox: args.gearbox ?? null,
        maxKm: args.maxKm ?? null,
        budgetCents: args.budgetCents ?? null,
        location: args.location ?? null,
        market: (args.market ?? prof.country ?? "DE").toUpperCase(),
        includeAuctions: args.includeAuctions ?? false,
        purpose: args.purpose ?? "buy",
      };
      if (!CAR_MARKETS[spec.market]) spec.market = "DE";
      // Durable instant repeat for cars too (no cache existed at
      // all): identical spec checked within 10 minutes returns the
      // saved report, no marketplace re-fetch.
      const carCacheKey = `car|${lang}|${JSON.stringify(spec)}`;
      {
        const db0 = ctx.db<typeof schema>();
        const hit = (await db0.select().from(schema.dealRequests)
          .where(and(inArray(schema.dealRequests.userId, scope.visible), eq(schema.dealRequests.searchCacheKey, carCacheKey)))
          .orderBy(desc(schema.dealRequests.id)).limit(1))[0];
        if (hit && hit.status !== "bought" && hit.status !== "dismissed" && hit.lastCheckedAt
          && Date.now() - Date.parse(hit.lastCheckedAt) < 10 * 60 * 1000) {
          const deal = toDeal(hit);
          if (deal.offers.length > 0) {
            return { deal: spec.purpose === "value" ? { ...deal, id: -1 } : deal };
          }
        }
      }
      // Hard overall deadline: never leave chat/form spinning past ~35s.
      const searched = await withDeadline(searchCars(ctx, spec, lang), 35_000, {
        offers: [] as Offer[],
        verdict: CAR_NONE_T[lang](carSpecLabel(spec), "the car marketplaces (the search took too long this time — please try again)"),
        checkedNames: "",
      });
      // Enforce the stated filters on known specs: a listing whose
      // own page states a year/km/price outside the ask never shows.
      // Fuel/gearbox are strict when asked: unknown or wrong fuel
      // never passes a Petrol filter (was: "Not stated" rows shown).
      let offers = searched.offers.filter((o) =>
        (spec.yearFrom == null || o.carYear == null || o.carYear >= spec.yearFrom) &&
        (spec.yearTo == null || o.carYear == null || o.carYear <= spec.yearTo) &&
        (spec.maxKm == null || o.carKm == null || o.carKm <= spec.maxKm) &&
        (spec.fuel == null || canonCarFuel(o.carFuel) === spec.fuel) &&
        (spec.gearbox == null || canonCarGear(o.carGearbox) === spec.gearbox) &&
        (spec.budgetCents == null || o.priceCents <= spec.budgetCents));
      // Summary must describe the cards actually shown: when the
      // post-filter drops listings, the pre-filter verdict ("5
      // offers, cheapest €1,350") above 1 surviving €3,999 card is
      // a mismatch — regenerate the found-line from survivors.
      offers = [...offers].sort((a, b) => a.priceCents - b.priceCents);
      let verdict = offers.length === searched.offers.length ? searched.verdict
        : offers.length === 0 ? `No verified live listing matched your filters (${searched.offers.length} found outside them). Widen the year, mileage or budget and search again.`
        : VERDICT_T[lang].found(carSpecLabel(spec), offers.length, fmtEur(offers[0]!.priceCents, lang), offers[0]!.retailer);
      if (spec.purpose === "value" && offers.length === 0 && searched.offers.length > 0) {
        // Valuation comparables: nearest years instead of empty.
        const mid = spec.yearFrom != null && spec.yearTo != null ? (spec.yearFrom + spec.yearTo) / 2 : null;
        offers = [...searched.offers].sort((a, b) =>
          Math.abs((a.carYear ?? mid ?? 0) - (mid ?? 0)) - Math.abs((b.carYear ?? mid ?? 0) - (mid ?? 0))).slice(0, 8);
        const years = [...new Set(offers.map((o) => o.carYear).filter((y) => y != null))].sort();
        verdict = `No exact-year comparables verified — valued from ${offers.length} nearest live listings${years.length ? ` (${years.join(", ")})` : ""}.`;
      }
      const label = carSpecLabel(spec);
      const query = spec.includeAuctions ? `${label} · auctions` : label;
      if ((args.purpose ?? "buy") === "value" || offers.length === 0) {
        // Valuation evidence and empty results are never saved as
        // reports: the caller gets the live listings (or the honest
        // empty verdict) as a transient report.
        return {
          deal: {
            id: -1,
            query,
            inputUrl: null,
            budgetCents: args.budgetCents ?? null,
            status: "report",
            offers,
            verdict,
            negotiationDraft: null,
            bestPriceCents: bestPriceOfOffers(offers, query),
            createdAt: new Date().toISOString(),
            lastCheckedAt: new Date().toISOString(),
          },
        };
      }
      const db = ctx.db<typeof schema>();
      try {
        const key = query.trim().toLowerCase().replace(/\s+/g, " ");
        for (const o of offers.slice(0, 8)) {
          await db.insert(schema.priceHistory).values({ userId: scope.writeId, productKey: key, productName: query, retailer: o.retailer, priceCents: o.priceCents });
        }
      } catch { /* history is best-effort */ }
      const normQ = query.trim().toLowerCase().replace(/\s+/g, " ");
      const existing = (await db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible)).orderBy(desc(schema.dealRequests.id)).limit(40))
        .find((d) => d.query.trim().toLowerCase().replace(/\s+/g, " ") === normQ && (d.budgetCents ?? null) === (args.budgetCents ?? null) && d.status !== "bought");
      if (existing) {
        await db.update(schema.dealRequests).set({
          offersJson: JSON.stringify(offers),
          verdict,
          searchCacheKey: carCacheKey,
          lastCheckedAt: new Date().toISOString(),
          bestPriceCents: bestPriceOfOffers(offers, query),
          status: existing.status === "dismissed" ? "report" : existing.status,
        }).where(and(eq(schema.dealRequests.id, existing.id), inArray(schema.dealRequests.userId, scope.visible)));
        const rows = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, existing.id), inArray(schema.dealRequests.userId, scope.visible)));
        const row = rows[0];
        if (!row) throw new Error("Car search could not be saved.");
        ctx.invalidateQueries();
        return { deal: toDeal(row) };
      }
      const inserted = await db
        .insert(schema.dealRequests).values({ userId: scope.writeId,
          query,
          budgetCents: args.budgetCents ?? null,
          status: "report",
          offersJson: JSON.stringify(offers),
          verdict,
          negotiationDraft: null,
          searchCacheKey: carCacheKey,
          lastCheckedAt: new Date().toISOString(),
          bestPriceCents: bestPriceOfOffers(offers, query),
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Car search could not be saved.");
      ctx.invalidateQueries();
      return { deal: toDeal(row) };
    },
  }),

  listDealRequests: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists saved deal reports, newest first.",
    request: z.object({ sessionToken: optSessionToken, limit: z.number().int().positive().max(50).default(20) }),
    response: z.object({ deals: z.array(dealRow) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      // Automatic misprice cleanup: stored reports are rewritten in
      // place on read, so implausible prices disappear for good
      // without anyone tapping a "clean up" button.
      await purgeImplausiblePricesForScope(ctx, scope);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible))
        .orderBy(desc(schema.dealRequests.id))
        .limit(args.limit);
      return { deals: rows.map(toDeal) };
    },
  }),

  draftNegotiation: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Drafts a polite, editable negotiation message to the cheapest marketplace seller in a deal report (eBay, Kleinanzeigen, Alibaba, AliExpress, Vinted, …) and saves it on the report. Shops and comparison sites don't haggle, so a report without a marketplace offer gets an honest error instead of a fake draft.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive(), language: z.string().trim().max(10).optional() }),
    response: z.object({ message: z.string() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.dealRequests)
        .where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      const deal = rows[0];
      if (!deal) throw new Error("Deal report not found.");
      const parsed = toDeal(deal);
      // Offers are price-sorted: the first marketplace offer is the
      // cheapest seller who can actually chat back.
      const best = parsed.offers.filter((o) => SELLER_CHAT_MARKETPLACE_RE.test(o.retailer) && headlineEligible(o, wantsRefurbished(parsed.query))).sort((a, b) => (a.totalCents || a.priceCents) - (b.totalCents || b.priceCents))[0];
      if (!best) {
        throw new Error(
          parsed.offers.length === 0
            ? "This report has no priced offer to negotiate on yet."
            : "Negotiating needs a seller you can chat with — this report only lists shops and comparison sites, which don't haggle. Find the same product on eBay, Kleinanzeigen, Alibaba or AliExpress and Owlget will draft the message there.",
        );
      }
      const target =
        parsed.budgetCents != null && parsed.budgetCents < (best.totalCents || best.priceCents)
          ? parsed.budgetCents
          : Math.round((best.totalCents || best.priceCents) * 0.9);
      const negLang = args.language ? normLang(args.language) : (await profileLocale(ctx, scope.profileKey)).lang;
      const negotiationPrompt = `Write a short, polite negotiation message in ${LANG_NAME[negLang]} from a buyer to ${best.retailer} about "${parsed.query}". The listed price is €${((best.totalCents || best.priceCents) / 100).toFixed(2)}. The buyer offers €${(target / 100).toFixed(2)}, is ready to buy today, and asks whether the seller can meet that price or include delivery. Keep it friendly, specific and under 90 words. Plain text only, no subject line.`;
      const fromProvider = await providerText(ctx, negotiationPrompt);
      const message =
        fromProvider ??
        (await ctx.inference.complete(negotiationPrompt, {
          schema: z.string(),
          timeout_secs: 45,
        }));
      await db
        .update(schema.dealRequests)
        .set({ negotiationDraft: message })
        .where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      ctx.invalidateQueries();
      return { message };
    },
  }),

  approveDealPurchase: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Marks a deal as bought at a chosen offer and adds the product to the owned library with its digital passport dates.",
    request: z.object({ sessionToken: optSessionToken,
      dealId: z.number().int().positive(),
      retailer: z.string().trim().min(1).max(120),
      priceCents: z.number().int().positive().max(100_000_000),
      name: z.string().trim().min(1).max(200),
      category: z.string().trim().min(1).max(60),
      purchaseDate: isoDate,
      warrantyEndDate: isoDate
        .optional(),
    }),
    response: z.object({ ownedId: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      // The passport's identifiers come from the deal's own offer —
      // the retailer's structured data — never from the chat text:
      // match the offer the user picked (same retailer, closest
      // price) and copy its model/EAN/MPN.
      let offerIds: { modelNumber: string | null; ean: string | null; mpn: string | null } = { modelNumber: null, ean: null, mpn: null };
      const dealRows = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      const dealRow0 = dealRows[0];
      if (!dealRow0) throw new Error("That deal no longer exists.");
      // Idempotent retry: already filed -> same passport, never a second.
      if (dealRow0.status === "bought") {
        const existing = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.dealRequestId, args.dealId), inArray(schema.ownedItems.userId, scope.visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id };
        throw new Error("This purchase is already filed in your products.");
      }
      try {
        if (dealRow0) {
          const parsed = z.array(offerSchema).safeParse(JSON.parse(dealRow0.offersJson));
          if (parsed.success) {
            const match = parsed.data
              .filter((o) => o.retailer === args.retailer)
              .sort((a, b) => Math.abs(a.priceCents - args.priceCents) - Math.abs(b.priceCents - args.priceCents))[0];
            if (match) offerIds = { modelNumber: match.modelNumber ?? null, ean: match.ean ?? null, mpn: match.mpn ?? null };
          }
        }
      } catch { /* identifiers stay empty — the passport says so honestly */ }
      // Every purchase starts price protection automatically (30-day
      // window from the purchase date).
      const protectionUntil = addDaysIso(args.purchaseDate, 30);
      // Atomic claim BEFORE inserting: concurrent/double-tap calls
      // race on this conditional update; only the winner files.
      const claimed = await db.update(schema.dealRequests).set({ status: "bought" })
        .where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible), ne(schema.dealRequests.status, "bought")))
        .returning({ id: schema.dealRequests.id });
      if (!claimed[0]) {
        const existing = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.dealRequestId, args.dealId), inArray(schema.ownedItems.userId, scope.visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id };
        throw new Error("This purchase is already being filed — check My products in a moment.");
      }
      let inserted;
      try {
        inserted = await db
        .insert(schema.ownedItems).values({ userId: scope.writeId,
          name: args.name,
          category: args.category,
          retailer: args.retailer,
          purchaseDate: args.purchaseDate,
          pricePaidCents: args.priceCents,
          warrantyEndDate: args.warrantyEndDate ?? null,
          modelNumber: offerIds.modelNumber,
          ean: offerIds.ean,
          mpn: offerIds.mpn,
          dealRequestId: args.dealId,
          protectionStatus: "watching",
          protectionUntil,
        })
        .returning({ id: schema.ownedItems.id });
      } catch (e) {
        // Filing failed after the claim: release it so a retry can file.
        await db.update(schema.dealRequests).set({ status: dealRow0.status })
          .where(and(eq(schema.dealRequests.id, args.dealId), eq(schema.dealRequests.status, "bought")));
        throw e;
      }
      const row = inserted[0];
      if (!row) throw new Error("Could not add the purchase to your library.");
      ctx.invalidateQueries();
      return { ownedId: row.id };
    },
  }),

  setDealStatus: defineAction({
    privileged: [privileged.readEnv],
    description: "Approves or dismisses a deal report.",
    request: z.object({ sessionToken: optSessionToken,
      dealId: z.number().int().positive(),
      status: z.enum(["approved", "dismissed", "report"]),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.dealRequests)
        .set({ status: args.status })
        .where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteDealRequest: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a deal report.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.dealRequests)
        .where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Wishlist & price tracking ----------
  listWishlist: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists wishlist items, newest first.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ items: z.array(wishlistRow) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      rateLimit("wishlistCheck", 20, 60_000);
      // Automatic misprice cleanup (see listDealRequests).
      await purgeImplausiblePricesForScope(ctx, scope);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible))
        .orderBy(desc(schema.wishlistItems.id));
      return {
        items: rows.map((r) => ({
          id: r.id,
          // Display-level name hygiene (stored rows are never
          // rewritten on read): a product filed from a raw chat
          // sentence shows its exact brand/model name here — the
          // same treatment deal titles get in toDeal. A blanket
          // "Other" category likewise shows the category the
          // product's own name implies.
          name: exactProductName(r.name),
          category: r.category === "Other" ? inferCategory(exactProductName(r.name)) : r.category,
          productUrl: r.productUrl,
          retailer: r.retailer,
          targetPriceCents: r.targetPriceCents,
          // Price sanity on read: a stored "current price" outside the
          // product's plausible band is a misprice, not a deal — hide it
          // (purgeImplausiblePrices clears it from storage for good).
          currentPriceCents: r.currentPriceCents != null && isPlausiblePrice(r.name, r.currentPriceCents) ? r.currentPriceCents : null,
          lastCheckedAt: r.lastCheckedAt?.toISOString() ?? null,
          note: r.note,
          createdAt: r.createdAt.toISOString(),
        })),
      };
    },
  }),

  addWishlistItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds a product to the wishlist with an optional target price.",
    request: z.object({ sessionToken: optSessionToken,
      name: z.string().trim().min(1).max(200),
      category: z.string().trim().min(1).max(60),
      productUrl: z.string().trim().max(1000).optional(),
      targetPriceCents: z.number().int().positive().max(100_000_000).optional(),
      note: z.string().trim().max(500).optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to track prices in your wishlist.");
      const db = ctx.db<typeof schema>();
      const existingWish = await db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible));
      const dupeWish = existingWish.find((w) => w.name.trim().toLowerCase() === args.name.trim().toLowerCase() && (w.productUrl ?? "") === (args.productUrl ?? ""));
      if (dupeWish) return { id: dupeWish.id };
      const inserted = await db
        .insert(schema.wishlistItems).values({ userId: scope.writeId,
          name: args.name,
          category: args.category,
          productUrl: args.productUrl ?? null,
          targetPriceCents: args.targetPriceCents ?? null,
          note: args.note ?? null,
        })
        .returning({ id: schema.wishlistItems.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not add the wishlist item.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateWishlistItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Edits a wishlist item's name, category, link, target price or note.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(200),
      category: z.string().trim().min(1).max(60),
      productUrl: z.string().trim().max(1000).nullable(),
      targetPriceCents: z.number().int().positive().max(100_000_000).nullable(),
      note: z.string().trim().max(500).nullable(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const updated = await db
        .update(schema.wishlistItems)
        .set({
          name: args.name,
          category: args.category,
          productUrl: args.productUrl,
          targetPriceCents: args.targetPriceCents,
          note: args.note,
        })
        .where(and(eq(schema.wishlistItems.id, args.id), inArray(schema.wishlistItems.userId, scope.visible)))
        .returning({ id: schema.wishlistItems.id });
      if (!updated[0]) throw new Error("Wishlist item not found.");
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteWishlistItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes a wishlist item.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.wishlistItems)
        .where(and(eq(schema.wishlistItems.id, args.id), inArray(schema.wishlistItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  checkWishlistPrice: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Live-searches the web for a wishlist item's current cheapest price and updates the tracked price.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: z.object({
      found: z.boolean(),
      currentPriceCents: z.number().nullable(),
      retailer: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.wishlistItems)
        .where(and(eq(schema.wishlistItems.id, args.id), inArray(schema.wishlistItems.userId, scope.visible)));
      const item = rows[0];
      if (!item) throw new Error("Wishlist item not found.");
      // Deduplicate price checks: a check from the last 30 minutes is
      // reused instead of spending another search.
      if (
        item.lastCheckedAt &&
        item.currentPriceCents != null &&
        Date.now() - item.lastCheckedAt.getTime() < 30 * 60 * 1000
      ) {
        return {
          found: true,
          currentPriceCents: item.currentPriceCents,
          retailer: item.retailer,
        };
      }
      const { offers } = await searchOffers(ctx, item.name, item.targetPriceCents, undefined, "cash", null, { profileKey: scope.profileKey, scannedUrl: item.productUrl ?? null, forceFresh: true });
      // The tracked price is the ONE best offer by the headline rule
      // — never an out-of-stock or unasked-refurbished headline.
      const bestIdx = bestOfferIndex(offers, item.name);
      const best = bestIdx >= 0 ? offers[bestIdx] : undefined;
      await db
        .update(schema.wishlistItems)
        .set({
          currentPriceCents: best ? (best.totalCents || best.priceCents) : item.currentPriceCents,
          retailer: best?.retailer ?? item.retailer,
          // Preserve the user's own link; only fill when empty.
          productUrl: item.productUrl ?? best?.url ?? null,
          lastCheckedAt: new Date(),
        })
        .where(and(eq(schema.wishlistItems.id, args.id), inArray(schema.wishlistItems.userId, scope.visible)));
      // Push alert only on the crossing into target territory, so a
      // price that stays low never spams the device on every check.
      if (best && item.targetPriceCents != null && (best.totalCents || best.priceCents) <= item.targetPriceCents
        && (item.currentPriceCents == null || item.currentPriceCents > item.targetPriceCents)) {
        const { lang } = await profileLocale(ctx, scope.profileKey);
        await sendPushToScope(ctx, scope, {
          title: srv(lang, "push.dropTitle", { name: exactProductName(item.name) }),
          body: srv(lang, "push.dropBody", { price: fmtEur(best.totalCents || best.priceCents, lang), retailer: best.retailer }),
          url: "/",
          tag: `owlget-wish-${item.id}`,
        }).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return {
        found: best != null,
        currentPriceCents: best?.priceCents ?? null,
        retailer: best?.retailer ?? null,
      };
    },
  }),

  findCoupons: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Searches the live web for a retailer's coupon codes and returns only codes literally found in the search evidence next to an explicit code cue, each with its parsed discount and source page. Never invents codes; an empty list means none were found.",
    request: z.object({
      retailer: z.string().trim().min(2).max(80),
    }),
    response: z.object({
      retailer: z.string(),
      checkedAt: z.string(),
      coupons: z.array(z.object({
        code: z.string(),
        pctOff: z.number().nullable(),
        fixedOffCents: z.number().nullable(),
        sourceUrl: z.string().nullable(),
        sourceName: z.string(),
      })),
    }),
    async handler(ctx, args) {
      const items = await gatherCouponEvidence(ctx, args.retailer);
      const coupons = extractCouponsFromEvidence(items, args.retailer);
      return { retailer: args.retailer, checkedAt: new Date().toISOString(), coupons };
    },
  }),

  // ---------- Owned library & product passports ----------
  listOwned: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists owned products with their digital passport fields, newest first.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ items: z.array(ownedRow) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible))
        .orderBy(desc(schema.ownedItems.id));
      return {
        items: rows.map((r) => ({
          id: r.id,
          // Display-level name hygiene (stored rows are never
          // rewritten on read): a product filed from a raw chat
          // sentence shows its exact brand/model name here — the
          // same treatment deal titles get in toDeal. A blanket
          // "Other" category likewise shows the category the
          // product's own name implies.
          name: exactProductName(r.name),
          category: r.category === "Other" ? inferCategory(exactProductName(r.name)) : r.category,
          retailer: r.retailer,
          purchaseDate: r.purchaseDate,
          pricePaidCents: r.pricePaidCents,
          warrantyEndDate: r.warrantyEndDate,
          manualUrl: r.manualUrl,
          repairGuide: r.repairGuide,
          spareParts: r.spareParts,
          serialNumber: r.serialNumber,
          modelNumber: r.modelNumber,
          ean: r.ean,
          mpn: r.mpn,
          notes: [r.notes, unreleasedModelNote(exactProductName(r.name))].filter(Boolean).join(" · ") || null,
          protectionStatus: r.protectionStatus,
          protectionUntil: r.protectionUntil,
          protectionBestCents: r.protectionBestCents,
          protectionRetailer: r.protectionRetailer,
          protectionUrl: r.protectionUrl,
          protectionCheckedAt: r.protectionCheckedAt ? r.protectionCheckedAt.toISOString() : null,
          resaleStatus: r.resaleStatus,
          resalePriceCents: r.resalePriceCents,
          orderStatus: r.orderStatus,
          trackingNumber: r.trackingNumber,
          trackingUrl: r.trackingUrl,
          deliveryEta: r.deliveryEta,
          returnBy: r.returnBy,
          vin: r.vin,
          licensePlate: r.licensePlate,
          mileageKm: r.mileageKm,
          fuelType: r.fuelType,
          gearbox: r.gearbox,
          firstRegistration: r.firstRegistration,
          tuvUntil: r.tuvUntil,
          insuranceUntil: r.insuranceUntil,
          serviceUntil: r.serviceUntil,
          documents: (() => { try { const p = JSON.parse(r.documentsJson) as unknown; return Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : []; } catch { return []; } })(),
          createdAt: r.createdAt.toISOString(),
        })),
      };
    },
  }),

  addOwnedItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds a product the user owns, with passport details like warranty end, manual link and spare parts.",
    request: z.object({ sessionToken: optSessionToken,
      name: z.string().trim().min(1).max(200),
      category: z.string().trim().min(1).max(60),
      retailer: z.string().trim().max(120).optional(),
      purchaseDate: isoDate,
      pricePaidCents: z.number().int().min(0).max(100_000_000),
      warrantyEndDate: isoDate.optional(),
      manualUrl: z.string().trim().max(1000).optional(),
      repairGuide: z.string().trim().max(2000).optional(),
      spareParts: z.string().trim().max(1000).optional(),
      serialNumber: z.string().trim().max(120).optional(),
      modelNumber: z.string().trim().max(120).optional(),
      ean: z.string().trim().max(20).optional(),
      mpn: z.string().trim().max(120).optional(),
      notes: z.string().trim().max(1000).optional(),
      // Car passport fields (category Motors), all optional.
      vin: z.string().trim().max(30).optional(),
      licensePlate: z.string().trim().max(20).optional(),
      mileageKm: z.number().int().min(0).max(2_000_000).optional(),
      fuelType: z.string().trim().max(30).optional(),
      gearbox: z.string().trim().max(30).optional(),
      firstRegistration: isoDate.optional(),
      tuvUntil: isoDate.optional(),
      insuranceUntil: isoDate.optional(),
      serviceUntil: isoDate.optional(),
      documents: z.array(z.string().trim().max(40)).max(12).optional(),
      // When set, price protection starts immediately for this many
      // days from the purchase date (receipt auto-filing uses 30).
      protectionDays: z.number().int().min(1).max(365).optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      let protectionStatus = "none";
      let protectionUntil: string | null = null;
      if (args.protectionDays) {
        protectionUntil = addDaysIso(args.purchaseDate, args.protectionDays);
        protectionStatus = protectionUntil && protectionUntil >= new Date().toISOString().slice(0, 10) ? "watching" : "expired";
      }
      const inserted = await db
        .insert(schema.ownedItems).values({ userId: scope.writeId,
          name: args.name,
          category: args.category,
          retailer: args.retailer ?? null,
          purchaseDate: args.purchaseDate,
          pricePaidCents: args.pricePaidCents,
          warrantyEndDate: args.warrantyEndDate ?? null,
          manualUrl: args.manualUrl ?? null,
          repairGuide: args.repairGuide ?? null,
          spareParts: args.spareParts ?? null,
          serialNumber: args.serialNumber ?? null,
          modelNumber: args.modelNumber ?? null,
          ean: args.ean ?? null,
          mpn: args.mpn ?? null,
          notes: args.notes ?? null,
          vin: args.vin ?? null,
          licensePlate: args.licensePlate ?? null,
          mileageKm: args.mileageKm ?? null,
          fuelType: args.fuelType ?? null,
          gearbox: args.gearbox ?? null,
          firstRegistration: args.firstRegistration ?? null,
          tuvUntil: args.tuvUntil ?? null,
          insuranceUntil: args.insuranceUntil ?? null,
          serviceUntil: args.serviceUntil ?? null,
          documentsJson: JSON.stringify(args.documents ?? []),
          protectionStatus,
          protectionUntil,
        })
        .returning({ id: schema.ownedItems.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not add the product.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateOwnedItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Edits an owned product and its digital passport fields.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(200),
      category: z.string().trim().min(1).max(60),
      retailer: z.string().trim().max(120).nullable(),
      purchaseDate: isoDate,
      pricePaidCents: z.number().int().min(0).max(100_000_000),
      warrantyEndDate: isoDate.nullable(),
      manualUrl: z.string().trim().max(1000).nullable(),
      repairGuide: z.string().trim().max(2000).nullable(),
      spareParts: z.string().trim().max(1000).nullable(),
      serialNumber: z.string().trim().max(120).nullable(),
      modelNumber: z.string().trim().max(120).nullable(),
      ean: z.string().trim().max(20).nullable(),
      mpn: z.string().trim().max(120).nullable(),
      notes: z.string().trim().max(1000).nullable(),
      // Car passport fields (category Motors) — optional so callers
      // that predate the car passport keep working unchanged.
      vin: z.string().trim().max(30).nullable().optional(),
      licensePlate: z.string().trim().max(20).nullable().optional(),
      mileageKm: z.number().int().min(0).max(2_000_000).nullable().optional(),
      fuelType: z.string().trim().max(30).nullable().optional(),
      gearbox: z.string().trim().max(30).nullable().optional(),
      firstRegistration: isoDate.nullable().optional(),
      tuvUntil: isoDate.nullable().optional(),
      insuranceUntil: isoDate.nullable().optional(),
      serviceUntil: isoDate.nullable().optional(),
      documents: z.array(z.string().trim().max(40)).max(12).nullable().optional(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const { id, sessionToken: _sessionToken, documents, ...rest } = args;
      await db
        .update(schema.ownedItems)
        .set({ ...rest, ...(documents !== undefined ? { documentsJson: JSON.stringify(documents ?? []) } : {}) })
        .where(and(eq(schema.ownedItems.id, id), inArray(schema.ownedItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  setOrderTracking: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Updates an owned item's delivery & returns tracking: order status, tracking number/link, delivery ETA and the return-by date. Only the fields provided are changed; null clears a field.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      orderStatus: z.enum(["ordered", "shipped", "out_for_delivery", "delivered", "returned"]).optional(),
      trackingNumber: z.string().trim().max(120).nullable().optional(),
      trackingUrl: z.string().trim().max(1000).nullable().optional(),
      deliveryEta: isoDate.nullable().optional(),
      returnBy: isoDate.nullable().optional(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const { id, ...rest } = args;
      const patch: Record<string, string | null> = {};
      if (rest.orderStatus !== undefined) patch.orderStatus = rest.orderStatus;
      if (rest.trackingNumber !== undefined) patch.trackingNumber = rest.trackingNumber;
      if (rest.trackingUrl !== undefined) patch.trackingUrl = rest.trackingUrl;
      if (rest.deliveryEta !== undefined) patch.deliveryEta = rest.deliveryEta;
      if (rest.returnBy !== undefined) patch.returnBy = rest.returnBy;
      if (Object.keys(patch).length > 0) {
        await db.update(schema.ownedItems).set(patch).where(and(eq(schema.ownedItems.id, id), inArray(schema.ownedItems.userId, scope.visible)));
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteOwnedItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes an owned product from the library.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.ownedItems)
        .where(and(eq(schema.ownedItems.id, args.id), inArray(schema.ownedItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Money: subscriptions, expenses, budget ----------
  listMoney: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Lists subscriptions and recent expenses plus the monthly budget setting.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      subscriptions: z.array(subscriptionRow),
      expenses: z.array(expenseRow),
      monthlyBudgetCents: z.number().nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const [subs, exps, budgetRow] = await Promise.all([
        db
          .select()
          .from(schema.subscriptions).where(inArray(schema.subscriptions.userId, scope.visible))
          .orderBy(asc(schema.subscriptions.nextRenewalDate)),
        db
          .select()
          .from(schema.expenses).where(inArray(schema.expenses.userId, scope.visible))
          .orderBy(desc(schema.expenses.date), desc(schema.expenses.id))
          .limit(60),
        db
          .select()
          .from(schema.settings)
          .where(eq(schema.settings.key, scope.budgetKey)),
      ]);
      return {
        subscriptions: subs.map((s) => ({
          id: s.id,
          name: s.name,
          amountCents: s.amountCents,
          cycle: s.cycle,
          nextRenewalDate: s.nextRenewalDate,
          category: s.category,
          active: s.active === 1,
        })),
        expenses: exps.map((e) => ({
          id: e.id,
          label: e.label,
          amountCents: e.amountCents,
          category: e.category,
          date: e.date,
        })),
        monthlyBudgetCents: budgetRow[0]?.value
          ? Number(budgetRow[0].value)
          : null,
      };
    },
  }),

  addSubscription: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds a subscription with amount, billing cycle and next renewal date.",
    request: z.object({ sessionToken: optSessionToken,
      name: z.string().trim().min(1).max(120),
      amountCents: z.number().int().positive().max(10_000_000),
      cycle: z.enum(["weekly", "monthly", "yearly"]),
      nextRenewalDate: isoDate,
      category: z.string().trim().min(1).max(60),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.subscriptions).values({ userId: scope.writeId, name: args.name, amountCents: args.amountCents, cycle: args.cycle, nextRenewalDate: args.nextRenewalDate, category: args.category, active: 1 })
        .returning({ id: schema.subscriptions.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not add the subscription.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateSubscription: defineAction({
    privileged: [privileged.readEnv],
    description: "Edits a subscription or pauses/reactivates it.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(120),
      amountCents: z.number().int().positive().max(10_000_000),
      cycle: z.enum(["weekly", "monthly", "yearly"]),
      nextRenewalDate: isoDate,
      category: z.string().trim().min(1).max(60),
      active: z.boolean(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const { id, active, sessionToken: _sessionToken, ...rest } = args;
      await db
        .update(schema.subscriptions)
        .set({ ...rest, active: active ? 1 : 0 })
        .where(and(eq(schema.subscriptions.id, id), inArray(schema.subscriptions.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteSubscription: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes a subscription.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.subscriptions)
        .where(and(eq(schema.subscriptions.id, args.id), inArray(schema.subscriptions.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  addExpense: defineAction({
    privileged: [privileged.readEnv],
    description: "Logs a one-off expense against the monthly budget.",
    request: z.object({ sessionToken: optSessionToken,
      label: z.string().trim().min(1).max(200),
      amountCents: z.number().int().positive().max(100_000_000),
      category: z.string().trim().min(1).max(60),
      date: isoDate,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.expenses)
        .values({ userId: scope.writeId, label: args.label, amountCents: args.amountCents, category: args.category, date: args.date })
        .returning({ id: schema.expenses.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not log the expense.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteExpense: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a logged expense.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.expenses).where(and(eq(schema.expenses.id, args.id), inArray(schema.expenses.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  setMonthlyBudget: defineAction({
    privileged: [privileged.readEnv],
    description: "Sets (or clears) the monthly spending budget in cents.",
    request: z.object({ sessionToken: optSessionToken,
      budgetCents: z.number().int().positive().max(1_000_000_000).nullable(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      if (args.budgetCents == null) {
        await db
          .delete(schema.settings)
          .where(eq(schema.settings.key, scope.budgetKey));
      } else {
        await db
          .insert(schema.settings)
          .values({
            key: scope.budgetKey,
            value: String(args.budgetCents),
          })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: String(args.budgetCents) },
          });
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Shared lists ----------
  listSharedLists: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists shared shopping lists with their items.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      lists: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          shareCode: z.string().nullable(),
          members: z.array(z.string()),
          items: z.array(
            z.object({
              id: z.number(),
              name: z.string(),
              quantity: z.string().nullable(),
              addedBy: z.string().nullable(),
              claimedBy: z.string().nullable(),
              bought: z.boolean(),
              priceCents: z.number().nullable(),
            }),
          ),
        }),
      ),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const memberRows = scope.visible.length ? await db.select().from(schema.sharedListMembers).where(inArray(schema.sharedListMembers.userId, scope.visible)) : [];
      const memberListIds = [...new Set(memberRows.map((m) => m.listId))];
      const allLists = await db.select().from(schema.sharedLists).orderBy(desc(schema.sharedLists.id));
      const lists = allLists.filter((l) => scope.visible.includes(l.userId) || memberListIds.includes(l.id));
      const listIds = lists.map((l) => l.id);
      const items = listIds.length ? await db.select().from(schema.sharedListItems).where(inArray(schema.sharedListItems.listId, listIds)).orderBy(asc(schema.sharedListItems.id)) : [];
      const allMembers = listIds.length ? await db.select().from(schema.sharedListMembers).where(inArray(schema.sharedListMembers.listId, listIds)) : [];
      // Backfill share codes for lists created before sharing existed.
      for (const l of lists) {
        if (!l.shareCode && scope.visible.includes(l.userId)) {
          l.shareCode = Math.random().toString(36).slice(2, 8).toUpperCase();
          await db.update(schema.sharedLists).set({ shareCode: l.shareCode }).where(eq(schema.sharedLists.id, l.id));
        }
      }
      return {
        lists: lists.map((l) => ({
          id: l.id,
          name: l.name,
          shareCode: l.shareCode ?? null,
          members: allMembers.filter((m) => m.listId === l.id).map((m) => m.name).filter(Boolean),
          items: items
            .filter((i) => i.listId === l.id)
            .map((i) => ({
              id: i.id,
              name: i.name,
              quantity: i.quantity,
              addedBy: i.addedBy,
              claimedBy: i.claimedBy,
              bought: i.bought === 1,
              priceCents: i.priceCents,
            })),
        })),
      };
    },
  }),

  createSharedList: defineAction({
    privileged: [privileged.readEnv],
    description: "Creates a shared shopping list.",
    request: z.object({ sessionToken: optSessionToken, name: z.string().trim().min(1).max(120) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.sharedLists).values({ userId: scope.writeId, name: args.name, shareCode: Math.random().toString(36).slice(2, 8).toUpperCase() })
        .returning({ id: schema.sharedLists.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not create the list.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  joinSharedList: defineAction({
    privileged: [privileged.readEnv],
    description: "Joins a shared shopping list by its share code, so the list and its items appear in your Shop together section.",
    request: z.object({ sessionToken: optSessionToken, code: z.string().trim().min(4).max(12), name: z.string().trim().max(60).optional() }),
    response: z.object({ ok: z.boolean(), listId: z.number().nullable() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to join a shared list.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.sharedLists).where(eq(schema.sharedLists.shareCode, args.code.trim().toUpperCase()));
      const list = rows[0];
      if (!list) return { ok: false, listId: null };
      if (!scope.visible.includes(list.userId)) {
        const mine = await db.select().from(schema.sharedListMembers).where(and(eq(schema.sharedListMembers.listId, list.id), inArray(schema.sharedListMembers.userId, scope.visible)));
        if (mine.length === 0) await db.insert(schema.sharedListMembers).values({ userId: scope.writeId, listId: list.id, name: args.name?.trim() || scope.user.name || "" });
      }
      ctx.invalidateQueries();
      return { ok: true, listId: list.id };
    },
  }),

  deleteSharedList: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a shared shopping list and its items.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.sharedListItems)
        .where(and(eq(schema.sharedListItems.listId, args.id), inArray(schema.sharedListItems.userId, scope.visible)));
      await db
        .delete(schema.sharedLists)
        .where(and(eq(schema.sharedLists.id, args.id), inArray(schema.sharedLists.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  addSharedListItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds an item to a shared shopping list.",
    request: z.object({ sessionToken: optSessionToken,
      listId: z.number().int().positive(),
      name: z.string().trim().min(1).max(200),
      quantity: z.string().trim().max(60).optional(),
      addedBy: z.string().trim().max(60).optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to add to a shared list.");
      const db = ctx.db<typeof schema>();
      const listRows = await db.select().from(schema.sharedLists).where(eq(schema.sharedLists.id, args.listId));
      const mem = listRows[0] && !scope.visible.includes(listRows[0].userId) ? await db.select().from(schema.sharedListMembers).where(and(eq(schema.sharedListMembers.listId, args.listId), inArray(schema.sharedListMembers.userId, scope.visible))) : [];
      if (!listRows[0] || (!scope.visible.includes(listRows[0].userId) && mem.length === 0)) throw new Error("That shared list was not found in your account.");
      const inserted = await db
        .insert(schema.sharedListItems).values({ userId: scope.writeId,
          listId: args.listId,
          name: args.name,
          quantity: args.quantity ?? null,
          addedBy: args.addedBy ?? null,
        })
        .returning({ id: schema.sharedListItems.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not add the item.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateSharedListItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Claims an item for a person, marks it bought, or sets its price on a shared list.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      claimedBy: z.string().trim().max(60).nullable(),
      bought: z.boolean(),
      priceCents: z.number().int().min(0).max(100_000_000).nullable(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to update a shared list.");
      const db = ctx.db<typeof schema>();
      const itemRows = await db.select().from(schema.sharedListItems).where(eq(schema.sharedListItems.id, args.id));
      const listRows2 = itemRows[0] ? await db.select().from(schema.sharedLists).where(eq(schema.sharedLists.id, itemRows[0].listId)) : [];
      const mem2 = listRows2[0] && !scope.visible.includes(listRows2[0].userId) ? await db.select().from(schema.sharedListMembers).where(and(eq(schema.sharedListMembers.listId, listRows2[0].id), inArray(schema.sharedListMembers.userId, scope.visible))) : [];
      if (!itemRows[0] || !listRows2[0] || (!scope.visible.includes(listRows2[0].userId) && mem2.length === 0)) throw new Error("That shared list item was not found in your account.");
      await db
        .update(schema.sharedListItems)
        .set({
          claimedBy: args.claimedBy,
          bought: args.bought ? 1 : 0,
          priceCents: args.priceCents,
        })
        .where(eq(schema.sharedListItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteSharedListItem: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes an item from a shared list.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.sharedListItems)
        .where(and(eq(schema.sharedListItems.id, args.id), inArray(schema.sharedListItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Reminders ----------
  listReminders: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Lists reminders: manual ones plus automatic warranty-expiry, subscription-renewal and wishlist-target alerts derived from the user's data.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      reminders: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          dueDate: z.string(),
          note: z.string().nullable(),
          kind: z.string(),
          done: z.boolean(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const { lang } = await profileLocale(ctx, scope.profileKey);
      const [manual, owned, subs, wish] = await Promise.all([
        db
          .select()
          .from(schema.reminders).where(inArray(schema.reminders.userId, scope.visible))
          .orderBy(asc(schema.reminders.dueDate)),
        db.select().from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible)),
        db.select().from(schema.subscriptions).where(inArray(schema.subscriptions.userId, scope.visible)),
        db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible)),
      ]);
      const out: {
        id: string;
        title: string;
        dueDate: string;
        note: string | null;
        kind: string;
        done: boolean;
      }[] = manual.map((r) => ({
        id: `manual-${r.id}`,
        title: r.title,
        dueDate: r.dueDate,
        note: r.note,
        kind: "custom",
        done: r.done === 1,
      }));
      for (const o of owned) {
        if (o.warrantyEndDate) {
          out.push({
            id: `warranty-${o.id}`,
            title: srv(lang, "rem.warrantyEnds", { name: o.name }),
            dueDate: o.warrantyEndDate,
            note: o.retailer ? srv(lang, "rem.boughtFrom", { retailer: o.retailer }) : null,
            kind: "warranty",
            done: false,
          });
        }
      }
      for (const o of owned) {
        if ((o.protectionStatus === "drop_found" || o.protectionStatus === "claimed") && o.protectionBestCents != null) {
          out.push({
            id: `protection-${o.id}`,
            title: srv(lang, "rem.priceDrop", { name: exactProductName(o.name), price: fmtEur(o.protectionBestCents, lang), retailer: o.protectionRetailer ?? srv(lang, "rem.aRetailer") }),
            dueDate: new Date().toISOString().slice(0, 10),
            note: srv(lang, "rem.refundBack", { paid: fmtEur(o.pricePaidCents, lang), diff: fmtEur(Math.max(0, o.pricePaidCents - o.protectionBestCents), lang) }),
            kind: "protection",
            done: false,
          });
        }
      }
      for (const s of subs) {
        if (s.active === 1) {
          out.push({
            id: `renewal-${s.id}`,
            title: srv(lang, "rem.renews", { name: s.name }),
            dueDate: s.nextRenewalDate,
            note: srv(lang, "rem.cyclePer", { amount: fmtEur(s.amountCents, lang), cycle: srv(lang, `cycle.${s.cycle}`) }),
            kind: "renewal",
            done: false,
          });
        }
      }
      const today = new Date().toISOString().slice(0, 10);
      for (const w of wish) {
        if (
          w.targetPriceCents != null &&
          w.currentPriceCents != null &&
          w.currentPriceCents <= w.targetPriceCents
        ) {
          out.push({
            id: `target-${w.id}`,
            title: srv(lang, "rem.targetHit", { name: w.name }),
            dueDate: today,
            note: srv(lang, "rem.nowAt", { price: fmtEur(w.currentPriceCents, lang), retailer: w.retailer ?? srv(lang, "rem.aRetailer") }),
            kind: "target",
            done: false,
          });
        }
      }
      out.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return { reminders: out };
    },
  }),

  addReminder: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds a manual reminder with a due date.",
    request: z.object({ sessionToken: optSessionToken,
      title: z.string().trim().min(1).max(200),
      dueDate: isoDate,
      note: z.string().trim().max(500).optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.reminders).values({ userId: scope.writeId,
          title: args.title,
          dueDate: args.dueDate,
          note: args.note ?? null,
        })
        .returning({ id: schema.reminders.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not add the reminder.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  setReminderDone: defineAction({
    privileged: [privileged.readEnv],
    description: "Marks a manual reminder done or reopens it.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      done: z.boolean(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.reminders)
        .set({ done: args.done ? 1 : 0 })
        .where(and(eq(schema.reminders.id, args.id), inArray(schema.reminders.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteReminder: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a manual reminder.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.reminders)
        .where(and(eq(schema.reminders.id, args.id), inArray(schema.reminders.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Price protection ----------
  checkPriceProtection: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Runs a live multi-retailer price check for one owned product, compares the best verified total with the price paid, updates its price-protection state, and returns a ready-to-send refund claim draft when the price has dropped.",
    request: z.object({ sessionToken: optSessionToken, ownedId: z.number().int().positive() }),
    response: z.object({
      status: z.string(),
      bestPriceCents: z.number().nullable(),
      retailer: z.string().nullable(),
      url: z.string().nullable(),
      refundCents: z.number().nullable(),
      claimDraft: z.string().nullable(),
      checkedAt: z.string(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.id, args.ownedId), inArray(schema.ownedItems.userId, scope.visible)));
      const item = rows[0];
      if (!item) throw new Error("That product is no longer in your library.");
      const out = await runProtectionCheck(ctx, item, scope.profileKey);
      if (out.status === "drop_found" && item.protectionStatus !== "drop_found" && out.bestPriceCents != null) {
        const { lang } = await profileLocale(ctx, scope.profileKey);
        await sendPushToScope(ctx, scope, {
          title: srv(lang, "push.protectTitle", { name: exactProductName(item.name) }),
          body: srv(lang, "push.protectBody", { price: fmtEur(out.bestPriceCents, lang), retailer: out.retailer ?? srv(lang, "rem.aRetailer"), paid: fmtEur(item.pricePaidCents, lang) }),
          url: "/",
          tag: `owlget-protect-${item.id}`,
        }).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return out;
    },
  }),

  setProtectionState: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Moves one owned product's price protection to a new state (watching, claimed, refund_received, expired, none). Marking refund_received records the refund (paid minus best verified price) into the savings totals.",
    request: z.object({ sessionToken: optSessionToken,
      ownedId: z.number().int().positive(),
      state: z.enum(["watching", "claimed", "refund_received", "expired", "none"]),
      windowDays: z.number().int().min(1).max(365).optional(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.id, args.ownedId), inArray(schema.ownedItems.userId, scope.visible)));
      const item = rows[0];
      if (!item) throw new Error("That product is no longer in your library.");
      const patch: Partial<typeof schema.ownedItems.$inferInsert> = { protectionStatus: args.state };
      if (args.state === "refund_received") {
        patch.protectionRefundCents = item.protectionBestCents != null
          ? Math.max(0, item.pricePaidCents - item.protectionBestCents)
          : item.protectionRefundCents;
      }
      if (args.state === "watching" && args.windowDays) {
        // Legacy impossible purchase dates get no invented end date.
        patch.protectionUntil = addDaysIso(item.purchaseDate, args.windowDays);
      }
      await db.update(schema.ownedItems).set(patch).where(and(eq(schema.ownedItems.id, args.ownedId), inArray(schema.ownedItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Resale ----------
  resaleListing: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Builds a ready-to-use resale listing for one owned product: title and description from its passport data, plus a suggested price range based on the current verified new price (live search) adjusted for age and condition — clearly an estimate with its basis.",
    request: z.object({ sessionToken: optSessionToken,
      ownedId: z.number().int().positive(),
      condition: z.enum(["like_new", "good", "fair"]),
    }),
    response: z.object({
      title: z.string(),
      description: z.string(),
      lowCents: z.number(),
      highCents: z.number(),
      basisNewCents: z.number().nullable(),
      basis: z.string(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.id, args.ownedId), inArray(schema.ownedItems.userId, scope.visible)));
      const item = rows[0];
      if (!item) throw new Error("That product is no longer in your library.");
      const { lang } = await profileLocale(ctx, scope.profileKey);
      const { offers } = await searchOffers(ctx, exactProductName(item.name), null, lang, "cash", null, { profileKey: scope.profileKey });
      const eligibleNew = offers.filter((o) => headlineEligible(o, false) && (o.totalCents || o.priceCents) > 0);
      const newBest = eligibleNew.length > 0 ? Math.min(...eligibleNew.map((o) => o.totalCents || o.priceCents)) : null;
      const basisCents = newBest ?? item.pricePaidCents;
      const ageMonths = isValidIsoDate(item.purchaseDate)
        ? Math.max(0, Math.round((Date.now() - new Date(`${item.purchaseDate}T00:00:00Z`).getTime()) / (30.44 * 24 * 3600 * 1000)))
        : 0;
      const ageFactor = Math.max(0.35, 1 - ageMonths * 0.012);
      const cond = args.condition === "like_new" ? { lo: 0.55, hi: 0.68 } : args.condition === "good" ? { lo: 0.42, hi: 0.55 } : { lo: 0.28, hi: 0.4 };
      // A used asking range must never reach the best NEW price.
      const capCents = newBest != null ? Math.floor(newBest * 0.85) : Number.MAX_SAFE_INTEGER;
      const highCents = Math.min(Math.round(basisCents * cond.hi * ageFactor), capCents);
      const lowCents = Math.min(Math.round(basisCents * cond.lo * ageFactor), Math.floor(highCents * 0.85));
      const condLabel = args.condition === "like_new" ? "like new" : args.condition;
      const title = `${exactProductName(item.name)} — ${condLabel}`;
      const fallbackDesc = [
        `${exactProductName(item.name)} for sale in ${condLabel} condition.`,
        item.retailer ? `Originally bought at ${item.retailer} on ${item.purchaseDate} for €${(item.pricePaidCents / 100).toFixed(2)}.` : `Bought on ${item.purchaseDate} for €${(item.pricePaidCents / 100).toFixed(2)}.`,
        item.warrantyEndDate ? `Warranty runs until ${item.warrantyEndDate}.` : "",
        item.serialNumber ? `Serial number available on request.` : "",
        "Fully working, from a smoke-free home. Message me with any questions!",
      ].filter(Boolean).join(" ");
      const prompt = `Write a friendly resale listing in ${LANG_NAME[lang]} for: "${item.name}". Condition: ${condLabel}. Bought ${item.purchaseDate}${item.retailer ? ` at ${item.retailer}` : ""} for €${(item.pricePaidCents / 100).toFixed(2)}.${item.warrantyEndDate ? ` Warranty until ${item.warrantyEndDate}.` : ""} Title line, then a short honest description (60-90 words), no invented features or accessories. Plain text only.`;
      const generated = await draftNegotiationMessage(ctx, prompt);
      let description = fallbackDesc;
      let outTitle = title;
      if (generated) {
        const lines = generated.split("\n").map((s) => s.trim()).filter(Boolean);
        if (lines.length >= 2) { outTitle = lines[0]!; description = lines.slice(1).join(" "); }
        else if (lines.length === 1) description = lines[0]!;
      }
      return {
        title: outTitle,
        description,
        lowCents,
        highCents,
        basisNewCents: newBest,
        basis: newBest != null ? "verified_new_price" : "price_paid",
      };
    },
  }),

  setResaleStatus: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Sets one owned product's resale state (listed, sold with the sale price, cancelled, none). A recorded sale counts into the dashboard's resale total.",
    request: z.object({ sessionToken: optSessionToken,
      ownedId: z.number().int().positive(),
      status: z.enum(["listed", "sold", "cancelled", "none"]),
      priceCents: z.number().int().min(0).max(100_000_000).optional(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.ownedItems)
        .set({
          resaleStatus: args.status,
          resalePriceCents: args.status === "sold" ? (args.priceCents ?? null) : null,
        })
        .where(and(eq(schema.ownedItems.id, args.ownedId), inArray(schema.ownedItems.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Group buying ----------
  createGroupBuy: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Creates a group buy for a product with a shareable join code; the creator is the first member. An optional target price and source deal report can be attached.",
    request: z.object({ sessionToken: optSessionToken,
      productName: z.string().trim().min(2).max(200),
      targetPriceCents: z.number().int().positive().max(100_000_000).optional(),
      dealRequestId: z.number().int().positive().optional(),
      creatorName: z.string().trim().min(1).max(80),
    }),
    response: z.object({ group: groupBuyRow }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      let code = "";
      for (let tries = 0; tries < 8; tries++) {
        code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
        const clash = await db.select().from(schema.groupBuys).where(eq(schema.groupBuys.code, code));
        if (clash.length === 0) break;
      }
      const inserted = await db
        .insert(schema.groupBuys).values({ userId: scope.writeId,
          productName: args.productName,
          code,
          targetPriceCents: args.targetPriceCents ?? null,
          dealRequestId: args.dealRequestId ?? null,
        })
        .returning({ id: schema.groupBuys.id });
      const id = inserted[0]!.id;
      await db.insert(schema.groupBuyMembers).values({ userId: scope.writeId, groupBuyId: id, name: args.creatorName });
      const rows = await db.select().from(schema.groupBuys).where(and(eq(schema.groupBuys.id, id), inArray(schema.groupBuys.userId, scope.visible)));
      const g = rows[0]!;
      ctx.invalidateQueries();
      return {
        group: {
          id: g.id, productName: g.productName, code: g.code, targetPriceCents: g.targetPriceCents,
          status: g.status, agreedPriceCents: g.agreedPriceCents, agreedUrl: g.agreedUrl,
          memberCount: 1, members: [args.creatorName], createdAt: g.createdAt.toISOString(),
        },
      };
    },
  }),

  joinGroupBuy: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Joins a group buy by its share code with a display name. When the second member joins, the group moves from gathering to negotiating.",
    request: z.object({ sessionToken: optSessionToken,
      code: z.string().trim().min(4).max(12),
      name: z.string().trim().min(1).max(80),
    }),
    response: z.object({ group: groupBuyRow.nullable() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.groupBuys).where(eq(schema.groupBuys.code, args.code.trim().toUpperCase()));
      const g = rows[0];
      if (!g) return { group: null };
      if (g.status === "closed" || g.status === "secured") return { group: null };
      const members = await db.select().from(schema.groupBuyMembers).where(eq(schema.groupBuyMembers.groupBuyId, g.id));
      // One seat per account (guests share writeId 0, so fall back to
      // the display name there); a different account that happens to
      // share a name still gets its own seat.
      const alreadyMember = members.some((m) => scope.writeId !== 0
        ? m.userId === scope.writeId
        : m.userId === 0 && m.name.trim().toLowerCase() === args.name.trim().toLowerCase());
      if (!alreadyMember) {
        await db.insert(schema.groupBuyMembers).values({ userId: scope.writeId, groupBuyId: g.id, name: args.name });
        members.push({ id: 0, userId: scope.writeId, groupBuyId: g.id, name: args.name, createdAt: new Date() });
      }
      let status = g.status;
      if (status === "gathering" && members.length >= 2) {
        status = "negotiating";
        // The join code is the authorisation; the group row belongs
        // to the creator, so scoping this update to the joiner would
        // silently no-op and the transition would never persist.
        await db.update(schema.groupBuys).set({ status: "negotiating" }).where(and(eq(schema.groupBuys.id, g.id), eq(schema.groupBuys.status, "gathering")));
      }
      ctx.invalidateQueries();
      return {
        group: {
          id: g.id, productName: g.productName, code: g.code, targetPriceCents: g.targetPriceCents,
          status, agreedPriceCents: g.agreedPriceCents, agreedUrl: g.agreedUrl,
          memberCount: members.length, members: members.map((m) => m.name), createdAt: g.createdAt.toISOString(),
        },
      };
    },
  }),

  listGroupBuys: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists all group buys with member counts and member names, newest first.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ groups: z.array(groupBuyRow) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      // A group is visible to its creator AND to every account that
      // joined it by code; member names/counts cover the whole group,
      // not just the caller's own member row.
      const myMemberships = await db.select().from(schema.groupBuyMembers).where(inArray(schema.groupBuyMembers.userId, scope.visible));
      const joinedIds = [...new Set(myMemberships.map((m) => m.groupBuyId))];
      const [owned, joined] = await Promise.all([
        db.select().from(schema.groupBuys).where(inArray(schema.groupBuys.userId, scope.visible)),
        joinedIds.length ? db.select().from(schema.groupBuys).where(inArray(schema.groupBuys.id, joinedIds)) : Promise.resolve([]),
      ]);
      const byId = new Map([...owned, ...joined].map((g) => [g.id, g]));
      const groups = [...byId.values()].sort((a, b) => b.id - a.id);
      const members = groups.length
        ? await db.select().from(schema.groupBuyMembers).where(inArray(schema.groupBuyMembers.groupBuyId, groups.map((g) => g.id)))
        : [];
      return {
        groups: groups.map((g) => {
          const ms = members.filter((m) => m.groupBuyId === g.id);
          return {
            id: g.id, productName: g.productName, code: g.code, targetPriceCents: g.targetPriceCents,
            status: g.status, agreedPriceCents: g.agreedPriceCents, agreedUrl: g.agreedUrl,
            memberCount: ms.length, members: ms.map((m) => m.name), createdAt: g.createdAt.toISOString(),
          };
        }),
      };
    },
  }),

  setGroupBuyStatus: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Updates a group buy's state; when a deal is secured, the agreed price and retailer link the user negotiated are recorded.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      status: z.enum(["gathering", "negotiating", "secured", "closed"]),
      agreedPriceCents: z.number().int().positive().max(100_000_000).optional(),
      agreedUrl: z.string().trim().max(1000).optional(),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.groupBuys)
        .set({
          status: args.status,
          // Omitted fields keep their recorded values (closing a
          // secured group must not erase the agreed deal).
          ...(args.agreedPriceCents !== undefined ? { agreedPriceCents: args.agreedPriceCents } : {}),
          ...(args.agreedUrl !== undefined ? { agreedUrl: args.agreedUrl } : {}),
        })
        .where(and(eq(schema.groupBuys.id, args.id), inArray(schema.groupBuys.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // ---------- Negotiations ----------
  // Negotiating only works where a real seller can chat back:
  // marketplace sellers on eBay, Kleinanzeigen, Alibaba, AliExpress,
  // Vinted, Facebook Marketplace, Depop, Wallapop, Marktplaats,
  // willhaben, the refurb marketplaces and Kaufland Marketplace.
  // Corporate shops (Amazon, MediaMarkt, OTTO, …) don't haggle —
  // for them the price-match ask is the tool, never a fake haggle.
  createNegotiation: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Prepares a full negotiation pack for one seller: strategy numbers computed only from verified offers (the source deal report, or a fresh live search), plus ready-to-send opener, price-match and bundle-ask drafts in the user's language. Nothing is sent — the user sends with one tap.",
    request: z.object({ sessionToken: optSessionToken,
      // Long marketplace/car listing titles are truncated, never a
      // raw validation crash on the Negotiate tap.
      productName: z.string().trim().min(2).max(600).transform((v) => v.slice(0, 200)),
      retailer: z.string().trim().min(1).max(120),
      targetPriceCents: z.number().int().positive().max(100_000_000).optional(),
      dealRequestId: z.number().int().positive().optional(),
      groupBuyId: z.number().int().positive().optional(),
      // The exact listing the user tapped (price + URL from its card).
      // This is the anchor: a car listing must never trigger a fresh
      // generic product search for its title, and a retailer-name
      // mismatch must never lose the seller's real price.
      sellerPriceCents: z.number().int().positive().max(100_000_000).optional(),
      productUrl: z.string().trim().max(2000).optional(),
    }),
    response: z.object({ negotiation: negotiationRow }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const { lang } = await profileLocale(ctx, scope.profileKey);
      // Seller-chat marketplaces only (group buys are exempt: a group
      // negotiates a bulk discount with a shop as one buyer). A haggle
      // pack for a corporate retailer would promise a conversation
      // that cannot happen.
      if (args.groupBuyId) {
        const gb = await db.select().from(schema.groupBuys).where(eq(schema.groupBuys.id, args.groupBuyId));
        const gbMembers = gb[0] ? await db.select().from(schema.groupBuyMembers).where(eq(schema.groupBuyMembers.groupBuyId, gb[0].id)) : [];
        const gbVisible = gb[0] && (scope.visible.includes(gb[0].userId) || gbMembers.some((m) => scope.visible.includes(m.userId)));
        if (!gbVisible) throw new Error("That group buy was not found in your account.");
      }
      // Dedupe: same open pack (product+retailer+deal/group) returns
      // the existing thread — taps/retries never pile duplicates.
      {
        const norm = (x: string) => x.trim().toLowerCase().replace(/\s+/g, " ");
        const existingPacks = await db.select().from(schema.negotiations).where(inArray(schema.negotiations.userId, scope.visible)).orderBy(desc(schema.negotiations.id));
        const dup = existingPacks.find((n) => norm(n.productName) === norm(args.productName) && norm(n.retailer) === norm(args.retailer)
          && (n.dealRequestId ?? null) === (args.dealRequestId ?? null) && (n.groupBuyId ?? null) === (args.groupBuyId ?? null)
          && n.status !== "rejected" && n.status !== "bought");
        if (dup) return { negotiation: toNegotiation(dup) };
      }
      if (!args.groupBuyId && !SELLER_CHAT_MARKETPLACE_RE.test(args.retailer)) {
        throw new Error(
          "Negotiating only works with a marketplace seller you can chat with — eBay, Kleinanzeigen, Alibaba, AliExpress, Vinted, Facebook Marketplace, Depop, Wallapop, Marktplaats, willhaben or Shpock. Shops like Amazon or MediaMarkt don't haggle; for them, use the price-match ask instead.",
        );
      }
      // Leverage: verified offers only — from the deal report when one
      // is attached, otherwise a fresh live search.
      let offers: Offer[] = [];
      if (args.dealRequestId) {
        const deals = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, args.dealRequestId), inArray(schema.dealRequests.userId, scope.visible)));
        if (deals[0]) {
          try {
            const parsed = z.array(offerSchema).safeParse(JSON.parse(deals[0].offersJson));
            if (parsed.success) offers = parsed.data;
          } catch { offers = []; }
        }
      }
      // Idempotent tap: an open pack for the same listing is returned
      // as-is instead of stacking duplicates (double-tap / retry).
      if (!args.groupBuyId) {
        const mine = await db.select().from(schema.negotiations)
          .where(and(inArray(schema.negotiations.userId, scope.visible), eq(schema.negotiations.retailer, args.retailer)))
          .orderBy(desc(schema.negotiations.id)).limit(20);
        const dupe = mine.find((n) => n.status !== "bought" && n.status !== "rejected" &&
          ((args.productUrl && n.productUrl === args.productUrl) ||
           (args.dealRequestId != null && n.dealRequestId === args.dealRequestId) ||
           n.productName.trim().toLowerCase() === args.productName.trim().toLowerCase()));
        if (dupe) return { negotiation: toNegotiation(dupe) };
      }
      if (offers.length === 0 && args.sellerPriceCents == null) {
        try {
          const res = await searchOffers(ctx, args.productName, args.targetPriceCents ?? null, lang, "cash", null, { profileKey: scope.profileKey });
          offers = res.offers;
        } catch { offers = []; }
      }
      const eligibleOffers = offers.filter((o) => headlineEligible(o, wantsRefurbished(args.productName)));
      const totals = eligibleOffers.map((o) => o.totalCents || o.priceCents).filter((v) => Number.isFinite(v) && v > 0);
      const bestVerified = totals.length ? Math.min(...totals) : (args.sellerPriceCents ?? null);
      const sellerOffer =
        (args.productUrl ? offers.find((o) => o.url === args.productUrl) : undefined) ??
        offers.find((o) => o.retailer.trim().toLowerCase() === args.retailer.trim().toLowerCase() &&
          (args.sellerPriceCents == null || Math.abs((o.totalCents || o.priceCents) - args.sellerPriceCents) <= 1)) ??
        offers.find((o) => o.retailer.trim().toLowerCase() === args.retailer.trim().toLowerCase());
      const sellerPrice = args.sellerPriceCents ?? (sellerOffer ? (sellerOffer.totalCents || sellerOffer.priceCents) : bestVerified);
      let memberCount = 0;
      if (args.groupBuyId) {
        const ms = await db.select().from(schema.groupBuyMembers).where(eq(schema.groupBuyMembers.groupBuyId, args.groupBuyId));
        memberCount = ms.length;
      }
      const anchor = sellerPrice ?? bestVerified ?? args.targetPriceCents ?? 0;
      if (!Number.isFinite(anchor) || anchor <= 0) {
        throw new Error("I couldn't verify this listing's price, so I didn't start a negotiation with made-up numbers. Open the listing to check its price, then tap Negotiate again.");
      }
      let opening = args.targetPriceCents != null ? Math.min(args.targetPriceCents, Math.round(anchor * 0.92)) : Math.round(anchor * 0.88);
      opening = Math.max(1, Math.min(anchor, opening));
      if (memberCount >= 5) opening = Math.round(opening * 0.93);
      else if (memberCount >= 2) opening = Math.round(opening * 0.96);
      const walkaway = Math.max(opening, Math.min(anchor, Math.round((bestVerified ?? anchor) * 1.02)));
      const { low: landingLow, high: landingHigh } = landingZone(opening, walkaway);
      const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
      const leverageLine = bestVerified != null
        ? `The best verified price anywhere is ${eur(bestVerified)}${sellerOffer && sellerPrice !== bestVerified ? ` (this seller lists ${eur(sellerPrice!)})` : ""}. Verified offers: ${offers.slice(0, 5).map((o) => `${o.retailer} ${eur(o.totalCents || o.priceCents)}`).join(", ")}.`
        : "No verified competitor price is available — do not invent one; argue with readiness to buy today.";
      const groupLine = memberCount >= 2 ? ` This is a group buy: ${memberCount} buyers are purchasing together (combined value about ${eur(anchor * memberCount)}), which is the main leverage.` : "";
      const base = `Product: "${args.productName}". Seller: ${args.retailer}. The buyer opens at ${eur(opening)}, realistically lands between ${eur(landingLow)} and ${eur(landingHigh)}, and walks away above ${eur(walkaway)}. ${leverageLine}${groupLine} Write in ${LANG_NAME[lang]}, friendly and specific, under 80 words each, plain text only, no subject line.`;
      const bestOffer = eligibleOffers.length ? eligibleOffers.reduce((a, b) => ((a.totalCents || a.priceCents) <= (b.totalCents || b.priceCents) ? a : b)) : null;
      const [opener, priceMatch, bundle] = await Promise.all([
        draftNegotiationMessage(ctx, `${base} Write ONE polite opener message only: introduce the buyer, name the opening offer, ready to buy today, ask if they can meet it.`),
        draftNegotiationMessage(ctx, `${base} Write ONE price-match request only: cite ONLY this one verified price — ${bestOffer ? `${eur(bestOffer.totalCents || bestOffer.priceCents)} at ${bestOffer.retailer}` : "the best verified price"} — and ask ${args.retailer} to match it. Do not mention any other price figure.`),
        draftNegotiationMessage(ctx, `${base} Write ONE bundle-ask message only: if the price cannot move, ask for free delivery, an extended warranty or a useful accessory included instead.`),
      ]);
      const nowIso = new Date().toISOString();
      const log: NegotiationLogEntry[] = [];
      if (opener) log.push({ at: nowIso, who: "modo", kind: "draft_opener", text: opener, priceCents: opening });
      if (priceMatch) log.push({ at: nowIso, who: "modo", kind: "draft_pricematch", text: priceMatch, priceCents: bestVerified });
      if (bundle) log.push({ at: nowIso, who: "modo", kind: "draft_bundle", text: bundle, priceCents: null });
      const inserted = await db
        .insert(schema.negotiations).values({ userId: scope.writeId,
          productName: args.productName,
          retailer: args.retailer,
          dealRequestId: args.dealRequestId ?? null,
          groupBuyId: args.groupBuyId ?? null,
          targetPriceCents: args.targetPriceCents ?? null,
          bestVerifiedCents: bestVerified,
          openingCents: opening,
          walkawayCents: walkaway,
          landingLowCents: landingLow,
          landingHighCents: landingHigh,
          productUrl: args.productUrl ?? sellerOffer?.url ?? offers[0]?.url ?? null,
          logJson: JSON.stringify(log),
        })
        .returning({ id: schema.negotiations.id });
      const rows = await db.select().from(schema.negotiations).where(and(eq(schema.negotiations.id, inserted[0]!.id), inArray(schema.negotiations.userId, scope.visible)));
      ctx.invalidateQueries();
      return { negotiation: toNegotiation(rows[0]!) };
    },
  }),

  listNegotiations: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists all negotiation threads with strategy numbers and message logs, newest first.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ negotiations: z.array(negotiationRow) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.negotiations).where(inArray(schema.negotiations.userId, scope.visible)).orderBy(desc(schema.negotiations.id));
      return { negotiations: rows.map(toNegotiation) };
    },
  }),

  logSellerReply: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Logs a seller's reply into a negotiation thread: extracts the offered price and terms with the connected brain, appends the reply, and prepares Owlget's suggested counter-offer draft automatically.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      text: z.string().trim().min(2).max(4000),
    }),
    response: z.object({
      sellerPriceCents: z.number().nullable(),
      suggestedCounterCents: z.number().nullable(),
      draft: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.negotiations).where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible)));
      const n = rows[0];
      if (!n) throw new Error("That negotiation no longer exists.");
      const { lang } = await profileLocale(ctx, scope.profileKey);
      const extractSchema = z.object({
        priceEur: z.number().nullable(),
        terms: z.string(),
      });
      let extracted: z.infer<typeof extractSchema> | null = null;
      try {
        const fromProvider = await providerJson(ctx, `A seller replied to a price negotiation. Extract their offered price in euros (number, or null if they named no price) and a one-line summary of any terms (delivery, warranty, validity). Reply text: "${args.text}"\n\nRespond with JSON only: {"priceEur": 123.45 or null, "terms": "..."}`);
        const checked = extractSchema.safeParse(fromProvider);
        if (checked.success) extracted = checked.data;
      } catch { /* fall through */ }
      if (!extracted) {
        try {
          extracted = await ctx.inference.complete(`Extract the offered price in euros (or null) and terms from this seller reply: "${args.text}"`, { schema: extractSchema, timeout_secs: 30 });
        } catch { extracted = null; }
      }
      // Fallback: a plain euro amount in the reply text.
      let sellerPrice = extracted?.priceEur != null ? Math.round(extracted.priceEur * 100) : null;
      if (sellerPrice == null) {
        const parsed = parseEuroPrices(args.text).filter((c) => c >= 500);
        if (parsed.length > 0) sellerPrice = Math.min(...parsed);
      }
      const log = toNegotiation(n).log;
      log.push({ at: new Date().toISOString(), who: "seller", kind: "reply", text: args.text, priceCents: sellerPrice });
      let suggested: number | null = null;
      let draft: string | null = null;
      if (sellerPrice != null && n.walkawayCents != null) {
        // Accept outright only when the seller meets the buyer's own
        // target. Otherwise counter BELOW the seller's price: midway
        // between the buyer's anchor (target, else opening) and the
        // seller's offer, never above the walk-away.
        const anchorCents = n.targetPriceCents ?? n.openingCents ?? null;
        const meetsTarget = anchorCents != null ? sellerPrice <= anchorCents : sellerPrice <= n.walkawayCents;
        if (meetsTarget) {
          suggested = sellerPrice;
        } else if (anchorCents != null) {
          suggested = Math.max(anchorCents, Math.min(n.walkawayCents, sellerPrice - 100, Math.round((sellerPrice + anchorCents) / 2)));
        } else {
          suggested = Math.min(n.walkawayCents, Math.round((sellerPrice + n.walkawayCents) / 2));
        }
        const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
        const prompt = meetsTarget
          ? `Write ONE short, warm acceptance message in ${LANG_NAME[lang]} from a buyer to ${n.retailer} about "${n.productName}": accept their offer of ${eur(sellerPrice)}, confirm readiness to buy now, and ask for the final total incl. delivery and how to proceed. Under 60 words, plain text only.`
          : `Write ONE short, polite counter-offer message in ${LANG_NAME[lang]} from a buyer to ${n.retailer} about "${n.productName}". They offered ${eur(sellerPrice)}; counter at ${eur(suggested)} as the buyer's firm-but-friendly price, ready to buy immediately at that price. Under 70 words, plain text only.`;
        draft = await draftNegotiationMessage(ctx, prompt);
        if (draft) log.push({ at: new Date().toISOString(), who: "modo", kind: meetsTarget ? "draft_accept" : "draft_counter", text: draft, priceCents: suggested });
      }
      await db
        .update(schema.negotiations)
        .set({
          logJson: JSON.stringify(log),
          sellerOfferCents: sellerPrice ?? n.sellerOfferCents,
          status: n.status === "draft" || n.status === "sent" ? "replied" : n.status,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible)));
      ctx.invalidateQueries();
      return { sellerPriceCents: sellerPrice, suggestedCounterCents: suggested, draft };
    },
  }),

  setNegotiationStatus: defineAction({
    privileged: [privileged.readEnv],
    description: "Sets a negotiation thread's state (draft, sent, replied, countered, accepted, rejected, bought).",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      status: z.enum(["draft", "sent", "replied", "countered", "accepted", "rejected", "bought"]),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      if (args.status === "accepted" || args.status === "bought") {
        const rows = await db.select().from(schema.negotiations).where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible)));
        if (!rows[0] || rows[0].sellerOfferCents == null) throw new Error("No seller offer yet — there is nothing to accept.");
      }
      await db.update(schema.negotiations).set({ status: args.status, updatedAt: new Date() }).where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  acceptNegotiation: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Accepts a negotiation at the agreed price and files the purchase automatically: creates the Library item with a 30-day price-protection window (it counts into Money's monthly spend like any purchase) and marks the thread bought.",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive(),
      agreedPriceCents: z.number().int().positive().max(100_000_000).optional(),
    }),
    response: z.object({ ownedId: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.negotiations).where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible)));
      const n = rows[0];
      if (!n) throw new Error("That negotiation no longer exists.");
      // Idempotent retry: already bought -> same passport.
      if (n.status === "bought") {
        const existing = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.negotiationId, args.id), inArray(schema.ownedItems.userId, scope.visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id };
        throw new Error("This negotiation is already bought and filed in your products.");
      }
      if (n.sellerOfferCents == null) throw new Error("No seller offer yet — log the seller's reply with their price before accepting.");
      const price = args.agreedPriceCents ?? n.sellerOfferCents;
      if (price == null) throw new Error("No agreed price yet — log the seller's offer first.");
      const today = new Date().toISOString().slice(0, 10);
      const until = new Date(`${today}T00:00:00`);
      until.setDate(until.getDate() + 30);
      // The filed product carries the EXACT brand/model name — the
      // linked deal report's offer title from the retailer's own
      // page when there is one (plus its model/EAN/MPN identifiers),
      // never the raw chat sentence the negotiation was started
      // from; the category is inferred from that exact name instead
      // of a blanket "Other".
      let filedName = exactProductName(n.productName);
      let filedIds: { modelNumber: string | null; ean: string | null; mpn: string | null } = { modelNumber: null, ean: null, mpn: null };
      if (n.dealRequestId) {
        try {
          const dealRows = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, n.dealRequestId), inArray(schema.dealRequests.userId, scope.visible)));
          const dealRow = dealRows[0];
          if (dealRow) {
            const parsed = z.array(offerSchema).safeParse(JSON.parse(dealRow.offersJson));
            if (parsed.success && parsed.data.length > 0) {
              const match = parsed.data.find((o) => o.retailer.trim().toLowerCase() === n.retailer.trim().toLowerCase() && o.title?.trim()) ?? parsed.data.find((o) => o.title?.trim());
              if (match?.title?.trim()) {
                filedName = match.title.trim();
                filedIds = { modelNumber: match.modelNumber ?? null, ean: match.ean ?? null, mpn: match.mpn ?? null };
              } else {
                // No offer titles (older reports): the exact model
                // can still come from the retailer's own offer URL
                // slug ("…PlayStation-5…") — the source's naming,
                // not a guess from the chat text.
                const anyMatch = parsed.data.find((o) => o.retailer.trim().toLowerCase() === n.retailer.trim().toLowerCase()) ?? parsed.data[0];
                const fromUrl = nameFromOfferUrl(anyMatch?.url) ?? nameFromOfferUrl(n.productUrl);
                if (fromUrl) filedName = fromUrl;
                if (anyMatch) filedIds = { modelNumber: anyMatch.modelNumber ?? null, ean: anyMatch.ean ?? null, mpn: anyMatch.mpn ?? null };
              }
            }
          }
        } catch { /* fall back to the cleaned negotiation name */ }
      }
      // Atomic claim BEFORE inserting (see approveDealPurchase).
      const claimed = await db.update(schema.negotiations)
        .set({ status: "bought", agreedPriceCents: price, updatedAt: new Date() })
        .where(and(eq(schema.negotiations.id, args.id), inArray(schema.negotiations.userId, scope.visible), ne(schema.negotiations.status, "bought")))
        .returning({ id: schema.negotiations.id });
      if (!claimed[0]) {
        const existing = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.negotiationId, args.id), inArray(schema.ownedItems.userId, scope.visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id };
        throw new Error("This purchase is already being filed — check My products in a moment.");
      }
      let inserted;
      try {
        inserted = await db
        .insert(schema.ownedItems).values({ userId: scope.writeId,
          name: filedName,
          category: inferCategory(filedName),
          retailer: n.retailer,
          purchaseDate: today,
          pricePaidCents: price,
          modelNumber: filedIds.modelNumber,
          ean: filedIds.ean,
          mpn: filedIds.mpn,
          protectionStatus: "watching",
          protectionUntil: until.toISOString().slice(0, 10),
          dealRequestId: n.dealRequestId,
          negotiationId: n.id,
        })
        .returning({ id: schema.ownedItems.id });
      } catch (e) {
        await db.update(schema.negotiations).set({ status: n.status, updatedAt: new Date() })
          .where(and(eq(schema.negotiations.id, args.id), eq(schema.negotiations.status, "bought")));
        throw e;
      }
      ctx.invalidateQueries();
      return { ownedId: inserted[0]!.id };
    },
  }),

  // ---------- Premium ----------
  joinPremiumWaitlist: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Adds an email to the Owlget Premium waitlist (stored in the app only — no payment is taken; Premium is not on sale yet).",
    request: z.object({ email: z.string().trim().email().max(160) }),
    response: z.object({ ok: z.literal(true), count: z.number() }),
    handler: async (ctx, args): Promise<{ ok: true; count: number }> => {
      const raw = await getSettingValue(ctx, "premium_waitlist");
      let list: string[] = [];
      try { const p = JSON.parse(raw ?? "[]") as unknown; if (Array.isArray(p)) list = p.filter((x): x is string => typeof x === "string"); } catch { list = []; }
      const email = args.email.trim().toLowerCase();
      if (!list.includes(email)) list.push(email);
      await setSettingValue(ctx, "premium_waitlist", JSON.stringify(list));
      ctx.invalidateQueries();
      return { ok: true as const, count: list.length };
    },
  }),

  getPremiumWaitlist: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns how many people are on the Owlget Premium waitlist.",
    request: z.object({}),
    response: z.object({ count: z.number() }),
    async handler(ctx) {
      const raw = await getSettingValue(ctx, "premium_waitlist");
      try {
        const p = JSON.parse(raw ?? "[]") as unknown;
        return { count: Array.isArray(p) ? p.length : 0 };
      } catch {
        return { count: 0 };
      }
    },
  }),

  // ---------- Receipt inbox ----------
  parseReceiptText: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Extracts purchase fields (product, retailer, price, date, order number, serial, category, confidence) from pasted receipt or order-confirmation text using the connected brain, with a deterministic fallback parser when no key is connected.",
    request: z.object({ text: z.string().trim().min(4).max(8000) }),
    response: z.object({
      name: z.string().nullable(),
      retailer: z.string().nullable(),
      priceCents: z.number().nullable(),
      date: z.string().nullable(),
      orderNumber: z.string().nullable(),
      serialNumber: z.string().nullable(),
      trackingNumber: z.string().nullable(),
      category: z.string().nullable(),
      confidence: z.number(),
    }),
    async handler(ctx, args) {
      const receiptSchema = z.object({
        name: z.string().nullable(),
        retailer: z.string().nullable(),
        priceEur: z.number().nullable(),
        date: z.string().nullable(),
        orderNumber: z.string().nullable(),
        serialNumber: z.string().nullable(),
        trackingNumber: z.string().nullable(),
        category: z.string().nullable(),
        confidence: z.number(),
      });
      let out: z.infer<typeof receiptSchema> | null = null;
      try {
        const fromProvider = await providerJson(ctx, `Extract the purchase from this receipt / order confirmation. Fields: product name (the main item bought), retailer/shop, total price paid in euros, purchase date as YYYY-MM-DD, order number, serial number, parcel tracking number (Sendungsnummer / tracking number, if the text has one), product category (one short word), and your confidence 0..1 that the extraction is complete and correct. Use null for anything not present. Never invent values.\n\nTEXT:\n${args.text}\n\nRespond with JSON only: {"name": ..., "retailer": ..., "priceEur": ..., "date": ..., "orderNumber": ..., "serialNumber": ..., "trackingNumber": ..., "category": ..., "confidence": ...}`);
        const checked = receiptSchema.safeParse(fromProvider);
        if (checked.success) out = checked.data;
      } catch { /* fallback below */ }
      if (!out) {
        try {
          out = await ctx.inference.complete(`Extract the purchase (product name, retailer, price in euros, date YYYY-MM-DD, order number, serial, parcel tracking number if present, category, confidence 0..1) from this receipt text. Null for missing values; never invent.\n\n${args.text}`, { schema: receiptSchema, timeout_secs: 30 });
        } catch { out = null; }
      }
      if (out) {
        return {
          name: out.name, retailer: out.retailer,
          priceCents: out.priceEur != null ? Math.round(out.priceEur * 100) : null,
          date: out.date && /^\d{4}-\d{2}-\d{2}$/.test(out.date) ? out.date : null,
          orderNumber: out.orderNumber, serialNumber: out.serialNumber,
          trackingNumber: out.trackingNumber,
          category: out.category, confidence: Math.max(0, Math.min(1, out.confidence)),
        };
      }
      // Deterministic fallback: biggest euro amount = price, first
      // date-like string = date, first non-empty line = product name.
      const prices = parseEuroPrices(args.text).filter((c) => c >= 100);
      const dateMatch = /(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/.exec(args.text);
      let date: string | null = null;
      if (dateMatch) {
        if (dateMatch[1]) date = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
        else if (dateMatch[6]) date = `${dateMatch[6]}-${(dateMatch[5] ?? "01").padStart(2, "0")}-${(dateMatch[4] ?? "01").padStart(2, "0")}`;
      }
      const firstLine = args.text.split("\n").map((s) => s.trim()).find((s) => s.length >= 3) ?? null;
      const trackMatch = /(?:sendungsnummer|tracking(?:\s*(?:no\.?|number|id))?|paketnummer|shipment\s*id)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\- ]{7,32})/i.exec(args.text);
      const trackingNumber = trackMatch && trackMatch[1] ? trackMatch[1].replace(/\s+/g, "").slice(0, 40) : null;
      return {
        name: firstLine ? firstLine.slice(0, 120) : null,
        retailer: null,
        priceCents: prices.length ? Math.max(...prices) : null,
        date,
        orderNumber: null,
        serialNumber: null,
        trackingNumber,
        category: null,
        confidence: 0.3,
      };
    },
  }),

  findPassportLinks: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Finds real web links for a product's manual, repair guide and spare parts via live search, for its digital passport. Returns only URLs that search actually returned.",
    request: z.object({ name: z.string().trim().min(2).max(200) }),
    response: z.object({
      manualUrl: z.string().nullable(),
      repairGuide: z.string().nullable(),
      spareParts: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const pick = async (q: string): Promise<string | null> => {
        try {
          const res = await ctx.tool.web_search(q, { count: 3 } as never);
          const results = res.content.results ?? [];
          // Only clean https links search actually returned — never a
          // search/category page or a non-https placeholder.
          return (
            results.find(
              (r) => typeof r.url === "string" && r.url.startsWith("https://") && !isCategoryOrSearchUrl(r.url),
            )?.url ?? null
          );
        } catch {
          return null;
        }
      };
      const [manualUrl, repairGuide, spareParts] = await Promise.all([
        pick(`${args.name} user manual pdf`),
        pick(`${args.name} repair guide`),
        pick(`${args.name} spare parts buy`),
      ]);
      return { manualUrl, repairGuide, spareParts };
    },
  }),

  // ---------- Autopilot ----------
  autopilotRefresh: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Autopilot on app open / sign-in: when enabled in the profile, refreshes stale wishlist prices (max 2), runs price-protection checks on watched items that are due (max 2), and reports what changed. Quota-safe: uses the cached multi-retailer search and hard per-run limits.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      ran: z.boolean(),
      wishlistChecked: z.number(),
      wishlistAtTarget: z.number(),
      protectionChecked: z.number(),
      dropsFound: z.number(),
      checkedAt: z.string(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      rateLimit("autopilot", 6, 60_000, scope.profileKey);
      const none = { ran: false, wishlistChecked: 0, wishlistAtTarget: 0, protectionChecked: 0, dropsFound: 0, checkedAt: new Date().toISOString() };
      const db = ctx.db<typeof schema>();
      const raw = await getSettingValue(ctx, scope.profileKey);
      let autopilot = true;
      let autoPriceChecks = true;
      let autoProtection = true;
      if (raw) {
        try {
          const p = JSON.parse(raw) as Record<string, unknown>;
          autopilot = p.autopilot !== false;
          autoPriceChecks = p.autoPriceChecks !== false;
          autoProtection = p.autoProtection !== false;
        } catch { /* defaults on */ }
      }
      if (!autopilot) return none;
      const { lang } = await profileLocale(ctx, scope.profileKey);
      let wishlistChecked = 0;
      let wishlistAtTarget = 0;
      if (autoPriceChecks) {
        const wish = await db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible));
        const stale = wish
          .filter((w) => !w.lastCheckedAt || Date.now() - w.lastCheckedAt.getTime() > 6 * 3600 * 1000)
          .slice(0, 2);
        for (const w of stale) {
          try {
            const { offers } = await searchOffers(ctx, w.name, w.targetPriceCents, lang, "cash", null, { profileKey: scope.profileKey });
            const bestIdx = bestOfferIndex(offers, w.name);
            const best = bestIdx >= 0 ? offers[bestIdx]! : null;
            await db
              .update(schema.wishlistItems)
              .set({
                // Item price, exactly as the manual check stores it —
                // this field previously flipped between price and
                // total-incl-delivery depending on which path ran.
                currentPriceCents: best ? (best.totalCents || best.priceCents) : w.currentPriceCents,
                retailer: best ? best.retailer : w.retailer,
                lastCheckedAt: new Date(),
              })
              .where(and(eq(schema.wishlistItems.id, w.id), inArray(schema.wishlistItems.userId, scope.visible)));
            wishlistChecked += 1;
            if (best && w.targetPriceCents != null && (best.totalCents || best.priceCents) <= w.targetPriceCents) {
              wishlistAtTarget += 1;
              if (w.currentPriceCents == null || w.currentPriceCents > w.targetPriceCents) {
                await sendPushToScope(ctx, scope, {
                  title: srv(lang, "push.dropTitle", { name: exactProductName(w.name) }),
                  body: srv(lang, "push.dropBody", { price: fmtEur(best.totalCents || best.priceCents, lang), retailer: best.retailer }),
                  url: "/",
                  tag: `owlget-wish-${w.id}`,
                }).catch(() => undefined);
              }
            }
          } catch { /* leave for next open */ }
        }
      }
      let protectionChecked = 0;
      let dropsFound = 0;
      if (autoProtection) {
        const owned = await db.select().from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible));
        const due = owned
          .filter((o) => (o.protectionStatus === "watching" || o.protectionStatus === "drop_found")
            && (!o.protectionCheckedAt || Date.now() - o.protectionCheckedAt.getTime() > 12 * 3600 * 1000))
          .slice(0, 2);
        for (const item of due) {
          try {
            const out = await runProtectionCheck(ctx, item, scope.profileKey);
            protectionChecked += 1;
            if (out.status === "drop_found") {
              dropsFound += 1;
              if (item.protectionStatus !== "drop_found" && out.bestPriceCents != null) {
                await sendPushToScope(ctx, scope, {
                  title: srv(lang, "push.protectTitle", { name: exactProductName(item.name) }),
                  body: srv(lang, "push.protectBody", { price: fmtEur(out.bestPriceCents, lang), retailer: out.retailer ?? srv(lang, "rem.aRetailer"), paid: fmtEur(item.pricePaidCents, lang) }),
                  url: "/",
                  tag: `owlget-protect-${item.id}`,
                }).catch(() => undefined);
              }
            }
          } catch { /* leave for next open */ }
        }
      }
      if (wishlistChecked + protectionChecked > 0) ctx.invalidateQueries();
      return {
        ran: true,
        wishlistChecked,
        wishlistAtTarget,
        protectionChecked,
        dropsFound,
        checkedAt: new Date().toISOString(),
      };
    },
  }),

  // ---------- Profile ----------
  getProfile: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the saved Owlget profile (name, email, preferences, theme and voice settings) or null when no profile has been saved yet. There is no account sign-in; the profile is stored on this device's Owlget data.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      profile: z
        .object({
          name: z.string(),
          email: z.string(),
          avatar: z.string(),
          avatarColor: z.string(),
          country: z.string(),
          currency: z.string(),
          language: z.string(),
          monthlyBudgetCents: z.number().nullable(),
          notifyPriceDrops: z.boolean(),
          notifyWarranty: z.boolean(),
          notifyRenewals: z.boolean(),
          theme: z.enum(["dark", "light"]),
          voiceOn: z.boolean(),
          voiceName: z.string(),
          voiceRate: z.number(),
          autopilot: z.boolean(),
          autoPriceChecks: z.boolean(),
          autoNegotiation: z.boolean(),
          autoProtection: z.boolean(),
          autoReceipts: z.boolean(),
          autoReminders: z.boolean(),
          autoDealRefresh: z.boolean(),
          payMode: z.enum(["cash", "installments"]),
          payTermMonths: z.number().nullable(),
          homeWidgets: z.string(),
        })
        .nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.key, scope.profileKey));
      const raw = rows[0]?.value;
      if (!raw) return { profile: null };
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        return {
          profile: {
            name: typeof parsed.name === "string" ? parsed.name : "",
            email: typeof parsed.email === "string" ? parsed.email : "",
            avatar: typeof parsed.avatar === "string" ? parsed.avatar : "",
            avatarColor: typeof parsed.avatarColor === "string" ? parsed.avatarColor : "#ff9d87",
            country: typeof parsed.country === "string" ? parsed.country : "",
            currency: typeof parsed.currency === "string" ? parsed.currency : "EUR",
            language: typeof parsed.language === "string" ? parsed.language : "en-GB",
            monthlyBudgetCents: typeof parsed.monthlyBudgetCents === "number" ? parsed.monthlyBudgetCents : null,
            notifyPriceDrops: parsed.notifyPriceDrops !== false,
            notifyWarranty: parsed.notifyWarranty !== false,
            notifyRenewals: parsed.notifyRenewals !== false,
            theme: parsed.theme === "light" ? ("light" as const) : ("dark" as const),
            voiceOn: parsed.voiceOn === true,
            voiceName: typeof parsed.voiceName === "string" ? parsed.voiceName : "",
            voiceRate: typeof parsed.voiceRate === "number" ? parsed.voiceRate : 1,
            autopilot: parsed.autopilot !== false,
            autoPriceChecks: parsed.autoPriceChecks !== false,
            autoNegotiation: parsed.autoNegotiation !== false,
            autoProtection: parsed.autoProtection !== false,
            autoReceipts: parsed.autoReceipts !== false,
            autoReminders: parsed.autoReminders !== false,
            autoDealRefresh: parsed.autoDealRefresh !== false,
            payMode: parsed.payMode === "installments" ? ("installments" as const) : ("cash" as const),
            payTermMonths: typeof parsed.payTermMonths === "number" ? parsed.payTermMonths : null,
            homeWidgets: typeof parsed.homeWidgets === "string" ? parsed.homeWidgets : "",
          },
        };
      } catch {
        return { profile: null };
      }
    },
  }),

  updateProfile: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Saves the Owlget profile: name, email, avatar colour, country, currency, language, monthly budget goal, notification preferences, theme and voice settings.",
    request: z.object({ sessionToken: optSessionToken,
      name: z.string().trim().max(80),
      email: z.string().trim().max(160),
      avatar: z.string().trim().max(40),
      avatarColor: z.string().trim().max(30),
      country: z.string().trim().max(80),
      currency: z.string().trim().min(3).max(3),
      language: z.string().trim().max(20),
      monthlyBudgetCents: z.number().int().positive().max(1_000_000_000).nullable(),
      notifyPriceDrops: z.boolean(),
      notifyWarranty: z.boolean(),
      notifyRenewals: z.boolean(),
      theme: z.enum(["dark", "light"]),
      voiceOn: z.boolean(),
      voiceName: z.string().trim().max(120),
      voiceRate: z.number().min(0.7).max(1.4),
      autopilot: z.boolean(),
      autoPriceChecks: z.boolean(),
      autoNegotiation: z.boolean(),
      autoProtection: z.boolean(),
      autoReceipts: z.boolean(),
      autoReminders: z.boolean(),
      autoDealRefresh: z.boolean(),
      payMode: z.enum(["cash", "installments"]).default("cash"),
      payTermMonths: z.number().int().min(3).max(36).nullable().default(null),
      homeWidgets: z.string().max(6000).default(""),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      // The session token is a credential — it is never persisted into
      // the stored profile document.
      const { sessionToken: _sessionToken, ...profileDoc } = args;
      await db
        .insert(schema.settings)
        .values({ key: scope.profileKey, value: JSON.stringify(profileDoc) })
        .onConflictDoUpdate({
          target: schema.settings.key,
          set: { value: JSON.stringify(profileDoc) },
        });
      if (args.monthlyBudgetCents != null) {
        await db
          .insert(schema.settings)
          .values({ key: scope.budgetKey, value: String(args.monthlyBudgetCents) })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: String(args.monthlyBudgetCents) },
          });
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  resetAllData: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Deletes ALL of the user's Owlget data — deals, wishlist, library, subscriptions, expenses, lists, reminders, seller listings, push subscriptions, budget and profile — so the app starts completely empty.",
    request: z.object({ confirm: z.literal(true), sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const db = ctx.db<typeof schema>();
      // Owner gate: a signed-in NON-owner account can only ever wipe
      // its OWN data (+ its own account) — never the owner's or
      // anyone else's. The owner (or the legacy anonymous owner
      // session) keeps the original full-reset behaviour.
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (scope.user && !scope.isOwner) {
        const uid = scope.user.id;
        await db.delete(schema.sharedListItems).where(eq(schema.sharedListItems.userId, uid));
        await db.delete(schema.sharedLists).where(eq(schema.sharedLists.userId, uid));
        await db.delete(schema.dealRequests).where(eq(schema.dealRequests.userId, uid));
        await db.delete(schema.wishlistItems).where(eq(schema.wishlistItems.userId, uid));
        await db.delete(schema.ownedItems).where(eq(schema.ownedItems.userId, uid));
        await db.delete(schema.subscriptions).where(eq(schema.subscriptions.userId, uid));
        await db.delete(schema.expenses).where(eq(schema.expenses.userId, uid));
        await db.delete(schema.reminders).where(eq(schema.reminders.userId, uid));
        await db.delete(schema.loyaltyAccounts).where(eq(schema.loyaltyAccounts.userId, uid));
        await db.delete(schema.giftCards).where(eq(schema.giftCards.userId, uid));
        await db.delete(schema.coupons).where(eq(schema.coupons.userId, uid));
        await db.delete(schema.priceHistory).where(eq(schema.priceHistory.userId, uid));
        await db.delete(schema.installmentPlans).where(eq(schema.installmentPlans.userId, uid));
        await db.delete(schema.contracts).where(eq(schema.contracts.userId, uid));
        await db.delete(schema.savingsGoals).where(eq(schema.savingsGoals.userId, uid));
        await db.delete(schema.giftPlans).where(eq(schema.giftPlans.userId, uid));
        await db.delete(schema.threadMessages).where(eq(schema.threadMessages.userId, uid));
        await db.delete(schema.threads).where(eq(schema.threads.userId, uid));
        await db.delete(schema.negotiations).where(eq(schema.negotiations.userId, uid));
        await db.delete(schema.groupBuyMembers).where(eq(schema.groupBuyMembers.userId, uid));
        await db.delete(schema.groupBuys).where(eq(schema.groupBuys.userId, uid));
        await db.delete(schema.listingChannels).where(eq(schema.listingChannels.userId, uid));
        await db.delete(schema.listings).where(eq(schema.listings.userId, uid));
        await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, uid));
        await db.delete(schema.settings).where(eq(schema.settings.key, scope.profileKey));
        await db.delete(schema.settings).where(eq(schema.settings.key, scope.budgetKey));
        await db.delete(schema.settings).where(eq(schema.settings.key, scope.householdKey));
        await db.delete(schema.settings).where(eq(schema.settings.key, scope.referralKey));
        await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, uid));
        await db.delete(schema.users).where(eq(schema.users.id, uid));
        ctx.invalidateQueries();
        return { ok: true as const };
      }
      await db.delete(schema.sharedListItems);
      await db.delete(schema.sharedLists);
      await db.delete(schema.dealRequests);
      await db.delete(schema.wishlistItems);
      await db.delete(schema.ownedItems);
      await db.delete(schema.subscriptions);
      await db.delete(schema.expenses);
      await db.delete(schema.reminders);
      await db.delete(schema.loyaltyAccounts);
      await db.delete(schema.giftCards);
      await db.delete(schema.coupons);
      await db.delete(schema.priceHistory);
      await db.delete(schema.installmentPlans);
      await db.delete(schema.contracts);
      await db.delete(schema.savingsGoals);
      await db.delete(schema.giftPlans);
      await db.delete(schema.threadMessages);
      await db.delete(schema.threads);
      await db.delete(schema.negotiations);
      await db.delete(schema.groupBuyMembers);
      await db.delete(schema.groupBuys);
      await db.delete(schema.listingChannels);
      await db.delete(schema.listings);
      await db.delete(schema.pushSubscriptions);
      await db.delete(schema.settings);
      await db.delete(schema.authSessions);
      await db.delete(schema.users);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  exportMyData: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Exports everything Owlget stores about the user as one JSON document (GDPR data portability): profile, household, budget, deals, wishlist, library, money, lists, loyalty, negotiations, seller listings and push-subscription metadata (host/device/date only), and the account's email/name. Never includes password hashes, session tokens, API keys, OAuth secrets or push encryption keys.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ json: z.string() }),
    handler: async (ctx, args): Promise<{ json: string }> => {
      // Scoped export: a signed-in user exports ONLY their own rows
      // and their own account record — never other accounts' data.
      // (The owner scope exports the owner's data, as before.)
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const [
        deals, wish, owned, subs, exps, lists, listItems, reminders,
        loyalty, giftCards, coupons, priceHistory, plans, contracts,
        goals, gifts, negs, groups, members, threads, threadMsgs,
        listings, listingChannels, pushSubs,
        profileRow, householdRow, budgetRow, accountRows,
      ] = await Promise.all([
        db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible)),
        db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible)),
        db.select().from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible)),
        db.select().from(schema.subscriptions).where(inArray(schema.subscriptions.userId, scope.visible)),
        db.select().from(schema.expenses).where(inArray(schema.expenses.userId, scope.visible)),
        db.select().from(schema.sharedLists).where(inArray(schema.sharedLists.userId, scope.visible)),
        db.select().from(schema.sharedListItems).where(inArray(schema.sharedListItems.userId, scope.visible)),
        db.select().from(schema.reminders).where(inArray(schema.reminders.userId, scope.visible)),
        db.select().from(schema.loyaltyAccounts).where(inArray(schema.loyaltyAccounts.userId, scope.visible)),
        db.select().from(schema.giftCards).where(inArray(schema.giftCards.userId, scope.visible)),
        db.select().from(schema.coupons).where(inArray(schema.coupons.userId, scope.visible)),
        db.select().from(schema.priceHistory).where(inArray(schema.priceHistory.userId, scope.visible)),
        db.select().from(schema.installmentPlans).where(inArray(schema.installmentPlans.userId, scope.visible)),
        db.select().from(schema.contracts).where(inArray(schema.contracts.userId, scope.visible)),
        db.select().from(schema.savingsGoals).where(inArray(schema.savingsGoals.userId, scope.visible)),
        db.select().from(schema.giftPlans).where(inArray(schema.giftPlans.userId, scope.visible)),
        db.select().from(schema.negotiations).where(inArray(schema.negotiations.userId, scope.visible)),
        db.select().from(schema.groupBuys).where(inArray(schema.groupBuys.userId, scope.visible)),
        db.select().from(schema.groupBuyMembers).where(inArray(schema.groupBuyMembers.userId, scope.visible)),
        db.select().from(schema.threads).where(inArray(schema.threads.userId, scope.visible)),
        db.select().from(schema.threadMessages).where(inArray(schema.threadMessages.userId, scope.visible)),
        db.select().from(schema.listings).where(inArray(schema.listings.userId, scope.visible)),
        db.select().from(schema.listingChannels).where(inArray(schema.listingChannels.userId, scope.visible)),
        // Push subscriptions export as metadata only: the endpoint's
        // host, device label and date. The endpoint path itself is a
        // capability URL and p256dh/auth are encryption keys — none
        // of those are ever selected, let alone exported.
        db.select({
          endpoint: schema.pushSubscriptions.endpoint,
          userAgent: schema.pushSubscriptions.userAgent,
          createdAt: schema.pushSubscriptions.createdAt,
        }).from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, scope.visible)),
        db.select().from(schema.settings).where(eq(schema.settings.key, scope.profileKey)),
        db.select().from(schema.settings).where(eq(schema.settings.key, scope.householdKey)),
        db.select().from(schema.settings).where(eq(schema.settings.key, scope.budgetKey)),
        scope.user ? db.select().from(schema.users).where(eq(schema.users.id, scope.user.id)) : db.select().from(schema.users).where(eq(schema.users.id, -1)),
      ]);
      let profile: unknown = null;
      try { profile = profileRow[0]?.value ? JSON.parse(profileRow[0].value) : null; } catch { profile = null; }
      let household: unknown = null;
      try { household = householdRow[0]?.value ? JSON.parse(householdRow[0].value) : null; } catch { household = null; }
      const budgetParsed = budgetRow[0]?.value != null ? Number(budgetRow[0].value) : NaN;
      const monthlyBudgetCents = Number.isFinite(budgetParsed) ? budgetParsed : null;
      const pushSubscriptions = pushSubs.map((p) => {
        let endpointHost: string | null = null;
        try { endpointHost = new URL(p.endpoint).hostname; } catch { endpointHost = null; }
        return { endpointHost, userAgent: p.userAgent, createdAt: p.createdAt };
      });
      const data = {
        exportedAt: new Date().toISOString(),
        app: "Owlget",
        note: "This export contains your Owlget data. API keys, password hashes and session tokens are never exported.",
        account: accountRows.map((u) => ({ email: u.email, name: u.name, provider: u.provider, createdAt: u.createdAt })),
        profile,
        household,
        monthlyBudgetCents,
        dealRequests: deals,
        wishlistItems: wish,
        ownedItems: owned,
        subscriptions: subs,
        expenses: exps,
        sharedLists: lists,
        sharedListItems: listItems,
        reminders,
        loyaltyAccounts: loyalty,
        giftCards,
        coupons,
        priceHistory,
        installmentPlans: plans,
        contracts,
        savingsGoals: goals,
        giftPlans: gifts,
        negotiations: negs,
        groupBuys: groups,
        groupBuyMembers: members,
        threads,
        threadMessages: threadMsgs,
        listings,
        listingChannels,
        pushSubscriptions,
      };
      return { json: JSON.stringify(data, null, 2) };
    },
  }),

  getReferralCode: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the user's personal Owlget invite code, creating and storing one on first use. Referral rewards only start when Premium billing launches; the code itself carries no reward today.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ code: z.string() }),
    handler: async (ctx, args): Promise<{ code: string }> => {
      // Personal per account, like profile/budget/household: the
      // owner (and the legacy anonymous guest) keep the original
      // "referral_code" key, every other signed-in account gets its
      // own code under u:<id>:referral_code — never the owner's.
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const existing = await getSettingValue(ctx, scope.referralKey);
      if (existing) {
        // Pre-rename codes keep their suffix; only the brand prefix moves.
        if (existing.startsWith("MODO-")) {
          const migrated = `OWLGET-${existing.slice(5)}`;
          await setSettingValue(ctx, scope.referralKey, migrated);
          return { code: migrated };
        }
        return { code: existing };
      }
      const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      const db = ctx.db<typeof schema>();
      for (let attempt = 0; attempt < 20; attempt++) {
        const bytes = crypto.getRandomValues(new Uint8Array(6));
        let suffix = "";
        for (const b of bytes) suffix += alphabet[b % alphabet.length];
        const code = `OWLGET-${suffix}`;
        const clash = await db.select().from(schema.settings).where(eq(schema.settings.value, code));
        if (clash.length > 0) continue;
        await setSettingValue(ctx, scope.referralKey, code);
        return { code };
      }
      throw new Error("Could not allocate a unique referral code — please try again.");
    },
  }),


  // ---------- Chat ----------
  modoChat: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Understands one chat message to Owlget and returns a structured intent (deal search, wishlist add, negotiation, a question about the user's saved data, or a plain reply) so the client can run the real action.",
    request: z.object({ sessionToken: optSessionToken,
      language: z.string().trim().max(10).optional(),
      message: z.string().trim().min(1).max(1000),
      history: z
        .array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string().max(2000),
          }),
        )
        .max(12)
        .default([]),
    }),
    response: z.object({
      intent: z.enum([
        "deal_search",
        "car_search",
        "wishlist_add",
        "negotiate",
        "protect",
        "sell",
        "data_question",
        "general",
      ]),
      product: z.string().nullable(),
      budgetCents: z.number().int().nullable(),
      paymentMode: z.enum(["cash", "installments"]).nullable(),
      topic: z
        .enum(["warranties", "money", "reminders", "owned", "wishlist", "savings"])
        .nullable(),
      reply: z.string(),
    }),
    async handler(ctx, args) {
      rateLimit("chat", 20, 60_000, ((args as { sessionToken?: string }).sessionToken ?? "anon").slice(-12));
      const schemaOut = z.object({
        intent: z.enum([
          "deal_search",
          "car_search",
          "wishlist_add",
          "negotiate",
          "protect",
          "sell",
          "data_question",
          "general",
        ]),
        product: z.string().nullable(),
        budgetEur: z.number().nullable(),
        topic: z
          .enum(["warranties", "money", "reminders", "owned", "wishlist", "savings"])
          .nullable(),
        reply: z.string(),
      });
      const historyText = args.history
        .map((m) => `${m.role === "user" ? "User" : "Owlget"}: ${m.content}`)
        .join("\n");
      const chatPrompt = `You are Owlget, a friendly shopping assistant inside an app that finds cheaper prices, tracks wishlists, stores owned products with warranties, tracks budgets/subscriptions and reminders. Classify the user's newest message and extract details.\n\nRules:\n- intent "deal_search": user wants to find/buy/compare a product. Extract the product name EXACTLY as specified — brand + full model + product type (e.g. "Sony WH-1000XM5 headphones"). NEVER shorten a specific product to a generic category: "Sony WH-1000XM5 headphones" must stay "Sony WH-1000XM5 headphones", never just "headphones". Extract budgetEur if they state a max price (e.g. "under €250" -> 250), else null.\n- intent "car_search": user wants to find/buy a CAR (any car make or model — VW Golf, BMW 320d, Tesla Model 3 — or the words car/Auto/Gebrauchtwagen). Extract product as "Make Model" exactly as specified (e.g. "VW Golf GTI"), and budgetEur the same way. Cars are searched on car marketplaces, not shops.\n- intent "wishlist_add": user asks to track/save/watch a product for later. Extract product.\n- intent "negotiate": user asks to negotiate / haggle / ask a seller for a lower price. product may be null. Negotiation targets ONLY marketplace sellers the user can chat with (eBay, Kleinanzeigen, Alibaba, AliExpress, Vinted, Facebook Marketplace, Depop, Wallapop, Marktplaats, Willhaben, Shpock) — corporate retailers and comparison sites don't haggle, so for them Owlget prepares a price-match ask instead; never promise a retailer will negotiate.
- intent "protect": user asks about price protection — whether something they already bought got cheaper, or a refund/price-drop claim. Extract the owned product name if they name one, else null. NEVER classify "negotiate with the seller" as protect or sell.
- intent "sell": user wants to sell or resell something THEY own (they are the seller). Extract the product. A message about talking TO a seller is "negotiate", never "sell".\n- intent "data_question": user asks about their own saved things. topic: warranties (warranty expiry), money (spending/budget/subscriptions), reminders (what's due/reminders), owned (what they own / their library), wishlist (their wishlist), savings (how much saved).\n- intent "general": anything else — greetings, how Owlget works, advice. Write a helpful, short reply (max 3 sentences, plain language). For the other intents, reply is one short friendly sentence saying what you are doing, e.g. "Searching for headphones under €250 now…".
- NEVER quote, repeat or read back the user's own message in "reply" — replies may be spoken aloud, and hearing their own words read back annoys users. Refer to the product by a short natural name only when needed; never copy the user's sentence.\n- ALWAYS write "reply" in the user's selected language (see below), even when the user wrote in a different language — but keep brand and model names exactly as written.\n- Never promise to buy anything: Owlget only searches and the user always approves before buying.\n\nConversation so far:\n${historyText || "(new conversation)"}\n\nNewest user message: "${args.message}"`;
      // Connected brain first (Gemini, then Groq); built-in inference
      // is the fallback so chat works with no keys at all. Only the
      // conversation text is sent — no profile or payment data.
      const uiLang = args.language ? normLang(args.language) : (await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken))).lang;
      const langPrompt = `${chatPrompt}\n\nUser's selected language: ${LANG_NAME[uiLang]} (${LANG_LOCALE[uiLang]}). Write "reply" in that language.`;
      let out: z.infer<typeof schemaOut> | null = null;
      try {
        const fromProvider = await providerJson(
          ctx,
          `${langPrompt}\n\nRespond with JSON only, in exactly this shape: {"intent":"deal_search"|"car_search"|"wishlist_add"|"negotiate"|"protect"|"sell"|"data_question"|"general","product":"..." or null,"budgetEur":123 or null,"topic":"warranties"|"money"|"reminders"|"owned"|"wishlist"|"savings" or null,"reply":"..."}`,
        );
        const checkedProvider = schemaOut.safeParse(fromProvider);
        if (checkedProvider.success) out = checkedProvider.data;
      } catch { out = null; }
      if (!out) {
        try {
          out = await ctx.inference.complete(langPrompt, {
            schema: schemaOut,
            timeout_secs: 45,
          });
        } catch { out = null; }
      }
      if (!out) {
        // Deterministic fallback so chat never dies with the providers.
        const derived = productFromMessage(args.message);
        const budget = extractBudgetCents(args.message);
        out = {
          intent: derived ? ("deal_search" as const) : ("general" as const),
          product: derived,
          budgetEur: budget != null ? budget / 100 : null,
          topic: null,
          reply: derived ? "" : CHAT_FALLBACK_REPLY[uiLang],
        };
      }
      out = fixChatPlan(args.message, out);
      // Retailer-only marquee tap: a shop was picked, no product was
      // named — ask what to look for at THAT retailer instead of
      // running any deal search (and never a default product search).
      const retailerOnly = retailerOnlyFromMessage(args.message);
      if (retailerOnly) {
        out = { intent: "general", product: null, budgetEur: null, topic: null, reply: RETAILER_ONLY_REPLY[uiLang](retailerOnly) };
      }
      // "Find a product" names no product: never let it become a
      // search (or a wishlist row) for a thing called "a product" —
      // ask which product instead. Covers the suggestion chip, the
      // same words typed or spoken, and a classifier that extracted
      // the generic phrase as the product.
      if (
        (out.intent === "deal_search" || out.intent === "wishlist_add" || out.intent === "general") &&
        isGenericProductAsk(args.message, out.product)
      ) {
        out = { intent: "general", product: null, budgetEur: null, topic: null, reply: GENERIC_PRODUCT_REPLY[uiLang] };
      }
      // "Find a car" names no make/model: never let it become a car
      // search for make="car" (the stuck-searching live failure) —
      // ask which car instead. Covers the hero car pill, the same
      // words typed or spoken, and a classifier that extracted the
      // generic word as the product.
      if (
        (out.intent === "car_search" || out.intent === "deal_search" || out.intent === "general") &&
        isGenericCarAsk(args.message, out.product)
      ) {
        out = { intent: "general", product: null, budgetEur: null, topic: null, reply: GENERIC_CAR_REPLY[uiLang] };
      }
      const paymentMode = /\b(installments?|instalments?|monthly|raten|monatlich|finanzierung|pay\s*monthly|in\s*raten)\b/i.test(args.message)
        ? ("installments" as const)
        : /\b(cash\s*only|pay\s*in\s*full|one[- ]?time|einmalzahlung|bar\s*zahlen|sofort\s*zahlen)\b/i.test(args.message)
          ? ("cash" as const)
          : null;
      return {
        intent: out.intent,
        product: out.product,
        budgetCents: out.budgetEur != null && out.budgetEur > 0 ? Math.round(out.budgetEur * 100) : null,
        paymentMode,
        topic: out.topic,
        reply: out.reply,
      };
    },
  }),



  // ---------- Loyalty, gift cards, coupons, Owlget Card waitlist ----------
  listLoyalty: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists the user's loyalty/miles/points accounts (manual or statement-based; no airline auto-sync), gift cards and coupons, with totals.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      accounts: z.array(z.object({ id: z.number(), program: z.string(), kind: z.string(), memberMasked: z.string().nullable(), points: z.number(), valueCents: z.number().nullable(), expiryDate: z.string().nullable(), note: z.string().nullable() })),
      giftCards: z.array(z.object({ id: z.number(), store: z.string(), balanceCents: z.number(), codeHint: z.string().nullable(), expiryDate: z.string().nullable() })),
      coupons: z.array(z.object({ id: z.number(), title: z.string(), store: z.string().nullable(), code: z.string().nullable(), discountText: z.string().nullable(), expiryDate: z.string().nullable(), used: z.boolean() })),
      totalPointsValueCents: z.number(),
      giftTotalCents: z.number(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const [accs, gifts, coups] = await Promise.all([
        db.select().from(schema.loyaltyAccounts).where(inArray(schema.loyaltyAccounts.userId, scope.visible)).orderBy(desc(schema.loyaltyAccounts.id)),
        db.select().from(schema.giftCards).where(inArray(schema.giftCards.userId, scope.visible)).orderBy(desc(schema.giftCards.id)),
        db.select().from(schema.coupons).where(inArray(schema.coupons.userId, scope.visible)).orderBy(desc(schema.coupons.id)),
      ]);
      const mask = (v: string | null) => (v ? (v.length > 4 ? `••••${v.slice(-4)}` : "••••") : null);
      return {
        accounts: accs.map((a) => ({ id: a.id, program: a.program, kind: a.kind, memberMasked: mask(a.memberNumber), points: a.points, valueCents: a.valueCents, expiryDate: a.expiryDate, note: a.note })),
        giftCards: gifts.map((g) => ({ id: g.id, store: g.store, balanceCents: g.balanceCents, codeHint: g.codeHint, expiryDate: g.expiryDate })),
        coupons: coups.map((c) => ({ id: c.id, title: c.title, store: c.store, code: c.code, discountText: c.discountText, expiryDate: c.expiryDate, used: c.used === 1 })),
        totalPointsValueCents: accs.reduce((sum, a) => sum + (a.valueCents ?? 0), 0),
        giftTotalCents: gifts.reduce((sum, g) => sum + g.balanceCents, 0),
      };
    },
  }),

  saveLoyaltyAccount: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits one loyalty/miles/points account (program, kind, member number, points balance, estimated cash value, expiry).",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive().optional(),
      program: z.string().trim().min(1).max(80),
      kind: z.enum(["airline", "hotel", "retail", "cashback", "other"]),
      memberNumber: z.string().trim().max(60).optional(),
      points: z.number().int().min(0).max(100_000_000),
      valueCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
      expiryDate: isoDate.nullable().optional(),
      note: z.string().trim().max(300).optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { program: args.program, kind: args.kind, memberNumber: args.memberNumber ?? null, points: args.points, valueCents: args.valueCents ?? null, expiryDate: args.expiryDate ?? null, note: args.note ?? null };
      if (args.id) {
        await db.update(schema.loyaltyAccounts).set(vals).where(and(eq(schema.loyaltyAccounts.id, args.id), inArray(schema.loyaltyAccounts.userId, scope.visible)));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const ins = await db.insert(schema.loyaltyAccounts).values({ ...vals, userId: scope.writeId }).returning({ id: schema.loyaltyAccounts.id });
      ctx.invalidateQueries();
      return { id: ins[0]!.id };
    },
  }),

  deleteLoyaltyAccount: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes one loyalty account.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.loyaltyAccounts).where(and(eq(schema.loyaltyAccounts.id, args.id), inArray(schema.loyaltyAccounts.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  extractLoyaltyFromText: defineAction({
    privileged: [privileged.readEnv],
    description: "Extracts a loyalty balance (program, points, value, expiry) from pasted statement/account text using the connected AI brain; returns null fields when nothing is found. Never invents a balance.",
    request: z.object({ text: z.string().trim().min(10).max(4000) }),
    response: z.object({ program: z.string().nullable(), points: z.number().nullable(), valueCents: z.number().nullable(), expiryDate: z.string().nullable(), found: z.boolean() }),
    async handler(ctx, args) {
      const prompt = `From this loyalty/miles/points statement text, extract: the program name, the points/miles balance (integer), its estimated cash value in euros if stated (else null), and the expiry date YYYY-MM-DD if stated (else null). Respond with JSON only: {"program":"..." or null,"points":123 or null,"valueEur":12.34 or null,"expiryDate":"YYYY-MM-DD" or null}. Text: """${args.text.slice(0, 3000)}"""`;
      let out: unknown = null;
      try { out = await providerJson(ctx, prompt); } catch { out = null; }
      if (!out) {
        try { out = await ctx.inference.complete(prompt, { schema: z.object({ program: z.string().nullable(), points: z.number().nullable(), valueEur: z.number().nullable(), expiryDate: z.string().nullable() }), timeout_secs: 30 }); } catch { out = null; }
      }
      const o = (out ?? {}) as { program?: unknown; points?: unknown; valueEur?: unknown; expiryDate?: unknown };
      const program = typeof o.program === "string" && o.program ? o.program.slice(0, 80) : null;
      const points = typeof o.points === "number" && o.points >= 0 ? Math.round(o.points) : null;
      return {
        program, points,
        valueCents: typeof o.valueEur === "number" && o.valueEur >= 0 ? Math.round(o.valueEur * 100) : null,
        expiryDate: typeof o.expiryDate === "string" && isValidIsoDate(o.expiryDate) ? o.expiryDate : null,
        found: program != null || points != null,
      };
    },
  }),

  saveGiftCard: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits a gift card (store, balance, code hint, expiry).",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive().optional(),
      store: z.string().trim().min(1).max(80),
      balanceCents: z.number().int().min(0).max(100_000_000),
      codeHint: z.string().trim().max(40).optional(),
      expiryDate: isoDate.nullable().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { store: args.store, balanceCents: args.balanceCents, codeHint: args.codeHint ?? null, expiryDate: args.expiryDate ?? null };
      if (args.id) { await db.update(schema.giftCards).set(vals).where(and(eq(schema.giftCards.id, args.id), inArray(schema.giftCards.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.giftCards).values({ ...vals, userId: scope.writeId }).returning({ id: schema.giftCards.id });
      ctx.invalidateQueries();
      return { id: ins[0]!.id };
    },
  }),

  deleteGiftCard: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a gift card.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.giftCards).where(and(eq(schema.giftCards.id, args.id), inArray(schema.giftCards.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveCoupon: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits a coupon/voucher (title, store, code, discount text, expiry, used flag).",
    request: z.object({ sessionToken: optSessionToken,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(1).max(120),
      store: z.string().trim().max(80).optional(),
      code: z.string().trim().max(60).optional(),
      discountText: z.string().trim().max(120).optional(),
      expiryDate: isoDate.nullable().optional(),
      used: z.boolean().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { title: args.title, store: args.store ?? null, code: args.code ?? null, discountText: args.discountText ?? null, expiryDate: args.expiryDate ?? null, used: args.used ? 1 : 0 };
      if (args.id) { await db.update(schema.coupons).set(vals).where(and(eq(schema.coupons.id, args.id), inArray(schema.coupons.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.coupons).values({ ...vals, userId: scope.writeId }).returning({ id: schema.coupons.id });
      ctx.invalidateQueries();
      return { id: ins[0]!.id };
    },
  }),

  deleteCoupon: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a coupon.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.coupons).where(and(eq(schema.coupons.id, args.id), inArray(schema.coupons.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  joinCardWaitlist: defineAction({
    privileged: [privileged.readEnv],
    description: "Joins the Owlget Card concept waitlist (email stored in settings, deduplicated). The card does not exist yet — it launches only with a licensed banking partner; no card numbers or payments are involved.",
    request: z.object({ email: z.string().trim().email().max(160) }),
    response: z.object({ joined: z.boolean(), count: z.number() }),
    async handler(ctx, args) {
      const raw = await getSettingValue(ctx, "card_waitlist");
      let list: string[] = [];
      if (raw) { try { const parsed = JSON.parse(raw) as unknown; if (Array.isArray(parsed)) list = parsed.filter((x): x is string => typeof x === "string"); } catch { list = []; } }
      const email = args.email.toLowerCase();
      if (!list.includes(email)) { list.push(email); await setSettingValue(ctx, "card_waitlist", JSON.stringify(list)); }
      ctx.invalidateQueries();
      return { joined: true, count: list.length };
    },
  }),

  getCardWaitlist: defineAction({
    privileged: [privileged.readEnv],
    description: "Reports whether an email is on the Owlget Card waitlist and how many people are waiting.",
    request: z.object({ email: z.string().trim().max(160).optional() }),
    response: z.object({ joined: z.boolean(), count: z.number() }),
    async handler(ctx, args) {
      const raw = await getSettingValue(ctx, "card_waitlist");
      let list: string[] = [];
      if (raw) { try { const parsed = JSON.parse(raw) as unknown; if (Array.isArray(parsed)) list = parsed.filter((x): x is string => typeof x === "string"); } catch { list = []; } }
      return { joined: args.email ? list.includes(args.email.toLowerCase()) : false, count: list.length };
    },
  }),


  // ---------- Price history, Money extras, Together extras, Negotiate Hub ----------
  getPriceHistory: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns recorded verified price points for a product (from the user's own deal checks) with a good-price verdict versus the recorded average.",
    request: z.object({ sessionToken: optSessionToken, query: z.string().trim().min(2).max(300) }),
    response: z.object({
      points: z.array(z.object({ at: z.string(), retailer: z.string(), priceCents: z.number() })),
      averageCents: z.number().nullable(), bestCents: z.number().nullable(), latestCents: z.number().nullable(),
      verdict: z.enum(["great", "good", "fair", "high", "unknown"]),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const key = args.query.trim().toLowerCase().replace(/\s+/g, " ");
      const rows = await db.select().from(schema.priceHistory).where(and(eq(schema.priceHistory.productKey, key), inArray(schema.priceHistory.userId, scope.visible))).orderBy(asc(schema.priceHistory.id));
      const points = rows.slice(-60).map((r) => ({ at: r.createdAt.toISOString(), retailer: r.retailer, priceCents: r.priceCents }));
      if (points.length === 0) return { points, averageCents: null, bestCents: null, latestCents: null, verdict: "unknown" as const };
      // Same maths as dealInsights (checkMinSeries): "latest" is the
      // newest check's best price and the recorded average is the
      // mean of the EARLIER checks' best prices — the baseline the
      // current price is judged against (identical definition in
      // both actions, so the two advice cards on a report always
      // quote the same average). With a single check there is no
      // baseline yet — the verdict stays "unknown" instead of
      // comparing the check against itself.
      const checks = checkMinSeries(rows);
      const latest = checks[checks.length - 1]!.minCents;
      const best = Math.min(...checks.map((c) => c.minCents));
      if (checks.length < 2) return { points, averageCents: null, bestCents: best, latestCents: latest, verdict: "unknown" as const };
      const earlier = checks.slice(0, -1);
      const avg = Math.round(earlier.reduce((sum, c) => sum + c.minCents, 0) / earlier.length);
      const verdict = latest <= avg * 0.92 ? "great" as const : latest <= avg * 0.99 ? "good" as const : latest <= avg * 1.05 ? "fair" as const : "high" as const;
      return { points, averageCents: avg, bestCents: best, latestCents: latest, verdict };
    },
  }),

  dealInsights: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Deterministic wait-or-buy verdict for a deal report plus a fake-sale check. Uses ONLY the user's recorded price history for the product (grouped into per-check minimums), the report's best price, and fixed European sale-season windows. The history baseline EXCLUDES the check that produced this report, so a first-ever search has no baseline and advises 'either' at low confidence instead of comparing the price against itself. Confidence scales with how much earlier history exists. The fake-sale check compares the largest 'was/RRP' price claimed in an offer note against the highest price ever recorded for the product.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive() }),
    response: z.object({
      verdict: z.enum(["buy", "wait", "either"]),
      confidence: z.enum(["low", "medium", "high"]),
      bestCents: z.number().nullable(),
      historyCount: z.number(),
      historyMinCents: z.number().nullable(),
      historyAvgCents: z.number().nullable(),
      historyFirstDate: z.string().nullable(),
      vsAvgPct: z.number().nullable(),
      saleKey: z.string().nullable(),
      saleDaysAway: z.number().nullable(),
      saleNow: z.boolean(),
      reasons: z.array(z.string()),
      fakeSale: z.object({
        retailer: z.string(),
        claimedWasCents: z.number(),
        priceCents: z.number(),
        historyMaxCents: z.number().nullable(),
        flagged: z.boolean().nullable(),
      }).nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const dealRows = await db.select().from(schema.dealRequests).where(and(eq(schema.dealRequests.id, args.dealId), inArray(schema.dealRequests.userId, scope.visible)));
      const dealRow = dealRows[0];
      if (!dealRow) throw new Error("Deal report not found.");
      const deal = toDeal(dealRow);
      const key = dealRow.query.trim().toLowerCase().replace(/\s+/g, " ");
      const rows = await db.select().from(schema.priceHistory).where(and(eq(schema.priceHistory.productKey, key), inArray(schema.priceHistory.userId, scope.visible))).orderBy(asc(schema.priceHistory.id));
      // Group recorded rows into checks (one search ≈ one minute
      // bucket) and keep each check's minimum — that is the honest
      // "best price at that check" series (checkMinSeries, shared
      // with getPriceHistory so both advice cards agree).
      const allChecks = checkMinSeries(rows);
      // The baseline EXCLUDES this deal's own check: the search that
      // produced this report recorded its own offers seconds before
      // the report was saved, so including that bucket compared the
      // best price against an "average" (and a "lowest ever") that
      // contained itself — the first search for anything scored
      // "below the lowest recorded" and advised Buy on no evidence.
      // With no earlier check there is no baseline: the verdict says
      // so (noHistory) instead of inventing confidence.
      const dealBucket = dealRow.createdAt.toISOString().slice(0, 16);
      const baseline = allChecks.filter((c) => c.bucket !== dealBucket);
      const checkMins = baseline.map((c) => c.minCents);
      const historyCount = checkMins.length;
      const historyMin = historyCount ? Math.min(...checkMins) : null;
      const historyAvg = historyCount ? Math.round(checkMins.reduce((a, b) => a + b, 0) / historyCount) : null;
      const historyMaxAll = rows.length ? Math.max(...rows.map((r) => r.priceCents)) : null;
      const firstAt = baseline[0]?.at ?? null;
      const lastAt = baseline[baseline.length - 1]?.at ?? null;
      const spanDays = firstAt && lastAt ? Math.max(0, Math.round((lastAt.getTime() - firstAt.getTime()) / 86400000)) : 0;
      const best = deal.bestPriceCents;

      // Sale-season windows (Europe): January sales, Prime Day
      // (mid-July), back-to-school, Black Friday week.
      const now = new Date();
      const y = now.getFullYear();
      const mk = (yy: number, m: number, d: number) => new Date(yy, m - 1, d);
      const nov1 = new Date(y, 10, 1);
      const blackFridayDay = 1 + ((5 - nov1.getDay() + 7) % 7) + 21;
      const windows: { key: string; start: Date; end: Date }[] = [
        { key: "januarySales", start: mk(y, 1, 2), end: mk(y, 2, 1) },
        { key: "primeDay", start: mk(y, 7, 10), end: mk(y, 7, 20) },
        { key: "backToSchool", start: mk(y, 8, 20), end: mk(y, 9, 10) },
        { key: "blackFriday", start: mk(y, 11, blackFridayDay - 4), end: mk(y, 12, 2) },
        { key: "januarySales", start: mk(y + 1, 1, 2), end: mk(y + 1, 2, 1) },
        { key: "primeDay", start: mk(y + 1, 7, 10), end: mk(y + 1, 7, 20) },
      ];
      let saleNow = false;
      let saleKey: string | null = null;
      let saleDaysAway: number | null = null;
      for (const w of windows) {
        if (now >= w.start && now <= w.end) { saleNow = true; saleKey = w.key; saleDaysAway = 0; break; }
        if (w.start > now) {
          const days = Math.ceil((w.start.getTime() - now.getTime()) / 86400000);
          if (days <= 60) { saleKey = w.key; saleDaysAway = days; }
          break;
        }
      }

      const reasons: string[] = [];
      let score = 0;
      if (historyCount === 0) {
        reasons.push("noHistory");
      } else if (best != null && historyMin != null && best <= historyMin * 1.01) {
        score += 2; reasons.push("belowLowest");
      } else if (best != null && historyAvg != null && best <= historyAvg * 0.97) {
        score += 1; reasons.push("belowAverage");
      } else if (best != null && historyAvg != null && best >= historyAvg * 1.08) {
        score -= 2; reasons.push("aboveAverage");
      } else {
        reasons.push("steady");
      }
      if (saleNow) { score += 1; reasons.push("saleNow"); }
      else if (saleDaysAway != null && saleDaysAway <= 45) { score -= 1; reasons.push("saleSoon"); }

      const verdict = score >= 1 ? "buy" as const : score <= -1 ? "wait" as const : "either" as const;
      const confidence = historyCount >= 6 && spanDays >= 30 ? "high" as const : historyCount >= 2 ? "medium" as const : "low" as const;
      const vsAvgPct = best != null && historyAvg != null && historyAvg > 0 ? Math.round((best / historyAvg - 1) * 100) : null;

      // Fake-sale check: the largest was/RRP price claimed in any
      // offer note vs the highest price ever recorded here.
      let fakeSale: { retailer: string; claimedWasCents: number; priceCents: number; historyMaxCents: number | null; flagged: boolean | null } | null = null;
      for (const o of deal.offers) {
        const m = /(?:statt|was|rrp|uvp|instead of|originally|list price|vergleichspreis)\s*:?\s*(€\s*\d[\d.,]*|\d[\d.,]*\s*€)/i.exec(o.note ?? "");
        if (!m || !m[1]) continue;
        const parsed = parseEuroPrices(m[1]).filter((c) => c >= 100);
        const was = parsed[0];
        if (was == null || was <= o.priceCents) continue;
        if (!fakeSale || was > fakeSale.claimedWasCents) {
          fakeSale = {
            retailer: o.retailer,
            claimedWasCents: was,
            priceCents: o.priceCents,
            historyMaxCents: historyMaxAll,
            flagged: historyMaxAll == null ? null : was > historyMaxAll * 1.05,
          };
        }
      }

      return {
        verdict, confidence,
        bestCents: best,
        historyCount,
        historyMinCents: historyMin,
        historyAvgCents: historyAvg,
        historyFirstDate: firstAt ? firstAt.toISOString().slice(0, 10) : null,
        vsAvgPct, saleKey, saleDaysAway, saleNow, reasons, fakeSale,
      };
    },
  }),

  listMoneyExtras: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists installment plans (with monthly total and payoff dates), contracts (renewal/cancel-by dates) and savings goals for the Money section.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      plans: z.array(z.object({ id: z.number(), name: z.string(), retailer: z.string().nullable(), monthlyCents: z.number(), termMonths: z.number(), paidMonths: z.number(), totalCents: z.number().nullable(), startDate: z.string(), payoffDate: z.string(), remainingCents: z.number() })),
      monthlyTotalCents: z.number(),
      contracts: z.array(z.object({ id: z.number(), name: z.string(), kind: z.string(), provider: z.string().nullable(), monthlyCents: z.number().nullable(), renewalDate: z.string().nullable(), cancelByDate: z.string().nullable(), note: z.string().nullable() })),
      goals: z.array(z.object({ id: z.number(), name: z.string(), targetCents: z.number(), savedCents: z.number() })),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const [plans, cons, goals] = await Promise.all([db.select().from(schema.installmentPlans).where(inArray(schema.installmentPlans.userId, scope.visible)).orderBy(desc(schema.installmentPlans.id)), db.select().from(schema.contracts).where(inArray(schema.contracts.userId, scope.visible)).orderBy(desc(schema.contracts.id)), db.select().from(schema.savingsGoals).where(inArray(schema.savingsGoals.userId, scope.visible)).orderBy(desc(schema.savingsGoals.id))]);
      const mapped = plans.map((pl) => {
        const payoff = isValidIsoDate(pl.startDate) ? new Date(`${pl.startDate}T00:00:00Z`) : null;
        if (payoff) payoff.setUTCMonth(payoff.getUTCMonth() + pl.termMonths);
        const total = pl.totalCents ?? pl.monthlyCents * pl.termMonths;
        return { id: pl.id, name: pl.name, retailer: pl.retailer, monthlyCents: pl.monthlyCents, termMonths: pl.termMonths, paidMonths: pl.paidMonths, totalCents: pl.totalCents, startDate: pl.startDate, payoffDate: payoff ? payoff.toISOString().slice(0, 10) : pl.startDate, remainingCents: Math.max(0, total - pl.monthlyCents * pl.paidMonths) };
      });
      return {
        plans: mapped,
        monthlyTotalCents: mapped.filter((pl) => pl.paidMonths < pl.termMonths).reduce((sum, pl) => sum + pl.monthlyCents, 0),
        contracts: cons.map((c) => ({ id: c.id, name: c.name, kind: c.kind, provider: c.provider, monthlyCents: c.monthlyCents, renewalDate: c.renewalDate, cancelByDate: c.cancelByDate, note: c.note })),
        goals: goals.map((g) => ({ id: g.id, name: g.name, targetCents: g.targetCents, savedCents: g.savedCents })),
      };
    },
  }),

  saveInstallmentPlan: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits an installment plan in the Money tracker.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive().optional(), name: z.string().trim().min(1).max(120), retailer: z.string().trim().max(80).optional(), monthlyCents: z.number().int().positive().max(100_000_000), termMonths: z.number().int().min(1).max(60), paidMonths: z.number().int().min(0).max(60).default(0), startDate: isoDate }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { name: args.name, retailer: args.retailer ?? null, monthlyCents: args.monthlyCents, termMonths: args.termMonths, paidMonths: Math.min(args.paidMonths, args.termMonths), totalCents: args.monthlyCents * args.termMonths, startDate: args.startDate };
      if (args.id) { await db.update(schema.installmentPlans).set(vals).where(and(eq(schema.installmentPlans.id, args.id), inArray(schema.installmentPlans.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.installmentPlans).values({ ...vals, userId: scope.writeId }).returning({ id: schema.installmentPlans.id });
      ctx.invalidateQueries(); return { id: ins[0]!.id };
    },
  }),

  deleteInstallmentPlan: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes an installment plan.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature."); const db = ctx.db<typeof schema>(); await db.delete(schema.installmentPlans).where(and(eq(schema.installmentPlans.id, args.id), inArray(schema.installmentPlans.userId, scope.visible))); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  saveContract: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits a contract (phone/internet/energy/insurance) with renewal and cancel-by dates for renegotiation reminders.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive().optional(), name: z.string().trim().min(1).max(120), kind: z.enum(["phone", "internet", "energy", "insurance", "other"]).default("other"), provider: z.string().trim().max(80).optional(), monthlyCents: z.number().int().min(0).max(100_000_000).nullable().optional(), renewalDate: isoDate.nullable().optional(), cancelByDate: isoDate.nullable().optional(), note: z.string().trim().max(300).optional() }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { name: args.name, kind: args.kind, provider: args.provider ?? null, monthlyCents: args.monthlyCents ?? null, renewalDate: args.renewalDate ?? null, cancelByDate: args.cancelByDate ?? null, note: args.note ?? null };
      if (args.id) { await db.update(schema.contracts).set(vals).where(and(eq(schema.contracts.id, args.id), inArray(schema.contracts.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.contracts).values({ ...vals, userId: scope.writeId }).returning({ id: schema.contracts.id });
      ctx.invalidateQueries(); return { id: ins[0]!.id };
    },
  }),

  deleteContract: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a contract.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature."); const db = ctx.db<typeof schema>(); await db.delete(schema.contracts).where(and(eq(schema.contracts.id, args.id), inArray(schema.contracts.userId, scope.visible))); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  draftContractNegotiation: defineAction({
    privileged: [privileged.readEnv],
    description: "Drafts a renegotiation/cancellation-retention message for a contract using the connected AI brain. Never sent automatically.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: z.object({ message: z.string() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.contracts).where(and(eq(schema.contracts.id, args.id), inArray(schema.contracts.userId, scope.visible)));
      const c = rows[0]; if (!c) throw new Error("Contract not found.");
      const { lang } = await profileLocale(ctx, scope.profileKey);
      const prompt = `Write a short, polite renegotiation message in ${LANG_NAME[lang]} from a customer to ${c.provider ?? "my provider"} about my "${c.name}" contract${c.monthlyCents != null ? ` (currently €${(c.monthlyCents / 100).toFixed(2)}/month)` : ""}${c.renewalDate ? `, renewing on ${c.renewalDate}` : ""}. Ask for a better monthly price or improved terms as a loyal customer, mention I am comparing alternatives, and ask what they can offer before the renewal. Firm but friendly, under 90 words, plain text only.`;
      const msg = await draftNegotiationMessage(ctx, prompt);
      if (!msg) throw new Error("Could not draft a message right now — try again in a moment.");
      return { message: msg };
    },
  }),

  saveSavingsGoal: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits a savings goal (name, target, saved so far).",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive().optional(), name: z.string().trim().min(1).max(120), targetCents: z.number().int().positive().max(100_000_000), savedCents: z.number().int().min(0).max(100_000_000).default(0) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { name: args.name, targetCents: args.targetCents, savedCents: args.savedCents };
      if (args.id) { await db.update(schema.savingsGoals).set(vals).where(and(eq(schema.savingsGoals.id, args.id), inArray(schema.savingsGoals.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.savingsGoals).values({ ...vals, userId: scope.writeId }).returning({ id: schema.savingsGoals.id });
      ctx.invalidateQueries(); return { id: ins[0]!.id };
    },
  }),

  deleteSavingsGoal: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a savings goal.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature."); const db = ctx.db<typeof schema>(); await db.delete(schema.savingsGoals).where(and(eq(schema.savingsGoals.id, args.id), inArray(schema.savingsGoals.userId, scope.visible))); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  listGiftPlans: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists gift-planner entries (person, occasion, date, budget, idea) for the Together section.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ plans: z.array(z.object({ id: z.number(), person: z.string(), occasion: z.string(), date: z.string(), budgetCents: z.number().nullable(), idea: z.string().nullable() })) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.giftPlans).where(inArray(schema.giftPlans.userId, scope.visible)).orderBy(asc(schema.giftPlans.date));
      return { plans: rows.map((g) => ({ id: g.id, person: g.person, occasion: g.occasion, date: g.date, budgetCents: g.budgetCents, idea: g.idea })) };
    },
  }),

  saveGiftPlan: defineAction({
    privileged: [privileged.readEnv],
    description: "Adds or edits a gift-planner entry.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive().optional(), person: z.string().trim().min(1).max(80), occasion: z.string().trim().min(1).max(80), date: isoDate, budgetCents: z.number().int().min(0).max(100_000_000).nullable().optional(), idea: z.string().trim().max(300).optional() }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const vals = { person: args.person, occasion: args.occasion, date: args.date, budgetCents: args.budgetCents ?? null, idea: args.idea ?? null };
      if (args.id) { await db.update(schema.giftPlans).set(vals).where(and(eq(schema.giftPlans.id, args.id), inArray(schema.giftPlans.userId, scope.visible))); ctx.invalidateQueries(); return { id: args.id }; }
      const ins = await db.insert(schema.giftPlans).values({ ...vals, userId: scope.writeId }).returning({ id: schema.giftPlans.id });
      ctx.invalidateQueries(); return { id: ins[0]!.id };
    },
  }),

  deleteGiftPlan: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a gift-planner entry.",
    request: z.object({ sessionToken: optSessionToken, id: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature."); const db = ctx.db<typeof schema>(); await db.delete(schema.giftPlans).where(and(eq(schema.giftPlans.id, args.id), inArray(schema.giftPlans.userId, scope.visible))); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  getHousehold: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns household members (names + roles) for the Together section. Stored as a settings document; sharing is by name inside this Owlget only.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ members: z.array(z.object({ name: z.string(), role: z.string() })) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const raw = await getSettingValue(ctx, scope.householdKey);
      if (!raw) return { members: [] };
      try { const parsed = JSON.parse(raw) as { members?: unknown }; const arr = Array.isArray(parsed.members) ? parsed.members : []; return { members: arr.filter((m): m is { name: string; role: string } => !!m && typeof m === "object" && typeof (m as { name?: unknown }).name === "string").map((m) => ({ name: m.name.slice(0, 60), role: typeof m.role === "string" ? m.role.slice(0, 30) : "member" })) }; } catch { return { members: [] }; }
    },
  }),

  saveHousehold: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves household members (names + roles) for shared lists/library in the Together section.",
    request: z.object({ sessionToken: optSessionToken, members: z.array(z.object({ name: z.string().trim().min(1).max(60), role: z.string().trim().max(30) })).max(12) }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature."); await setSettingValue(ctx, scope.householdKey, JSON.stringify({ members: args.members })); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  // ----- Negotiate Hub: real Owlget-to-Owlget threads + rooms -----
  listThreads: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists Negotiate Hub threads (buyer/group/household/community rooms created in Owlget) with last message and unread counts. External seller threads live in Negotiations and are merged by the client.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ threads: z.array(z.object({ id: z.number(), kind: z.string(), title: z.string(), productName: z.string().nullable(), groupBuyId: z.number().nullable(), listingId: z.number().nullable(), unreadCount: z.number(), blocked: z.boolean(), lastText: z.string().nullable(), lastAt: z.string().nullable() })) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.threads).where(inArray(schema.threads.userId, scope.visible)).orderBy(desc(schema.threads.id));
      const out = [];
      for (const th of rows) {
        const msgs = await db.select().from(schema.threadMessages).where(eq(schema.threadMessages.threadId, th.id)).orderBy(desc(schema.threadMessages.id)).limit(1);
        out.push({ id: th.id, kind: th.kind, title: th.title, productName: th.productName, groupBuyId: th.groupBuyId, listingId: th.listingId ?? null, unreadCount: th.unreadCount, blocked: th.blocked === 1, lastText: msgs[0]?.text ?? null, lastAt: msgs[0]?.createdAt.toISOString() ?? null });
      }
      return { threads: out };
    },
  }),

  createThread: defineAction({
    privileged: [privileged.readEnv],
    description: "Creates a Messages thread/channel (buyer, group, household, community, dm, or a seller-inbox thread linked to a listing) and optionally seeds it from a group buy.",
    request: z.object({ sessionToken: optSessionToken, kind: z.enum(["buyer", "group", "household", "community", "dm", "seller"]), title: z.string().trim().min(1).max(120), productName: z.string().trim().max(200).optional(), groupBuyId: z.number().int().positive().optional(), listingId: z.number().int().positive().optional() }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const ins = await db.insert(schema.threads).values({ userId: scope.writeId, kind: args.kind, title: args.title, productName: args.productName ?? null, groupBuyId: args.groupBuyId ?? null, listingId: args.listingId ?? null }).returning({ id: schema.threads.id });
      ctx.invalidateQueries();
      return { id: ins[0]!.id };
    },
  }),

  listThreadMessages: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists messages in one Negotiate Hub thread (oldest first) and marks it read.",
    request: z.object({ sessionToken: optSessionToken, threadId: z.number().int().positive() }),
    response: z.object({ messages: z.array(z.object({ id: z.number(), who: z.string(), text: z.string(), offerCents: z.number().nullable(), offerKind: z.string().nullable(), reactions: z.array(z.object({ emoji: z.string(), count: z.number(), mine: z.boolean() })), at: z.string() })) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const threadRows = await db.select().from(schema.threads).where(and(eq(schema.threads.id, args.threadId), inArray(schema.threads.userId, scope.visible)));
      if (!threadRows[0]) return { messages: [] };
      const rows = await db.select().from(schema.threadMessages).where(eq(schema.threadMessages.threadId, args.threadId)).orderBy(asc(schema.threadMessages.id));
      await db.update(schema.threads).set({ unreadCount: 0 }).where(and(eq(schema.threads.id, args.threadId), inArray(schema.threads.userId, scope.visible)));
      const parseReactions = (raw: string): { emoji: string; count: number; mine: boolean }[] => {
        try {
          const p = JSON.parse(raw) as unknown;
          if (!Array.isArray(p)) return [];
          return p.filter((r): r is { emoji: string; count: number; mine: boolean } => !!r && typeof r === "object" && typeof (r as { emoji?: unknown }).emoji === "string").map((r) => ({ emoji: r.emoji, count: typeof r.count === "number" ? r.count : 0, mine: r.mine === true }));
        } catch { return []; }
      };
      return { messages: rows.map((m) => ({ id: m.id, who: m.who, text: m.text, offerCents: m.offerCents, offerKind: m.offerKind, reactions: parseReactions(m.reactionsJson ?? "[]"), at: m.createdAt.toISOString() })) };
    },
  }),

  sendThreadMessage: defineAction({
    privileged: [privileged.readEnv],
    description: "Sends a message (optionally a structured offer/counter/accept/decline) in a Owlget-to-Owlget Negotiate Hub thread. Blocked threads reject sends. External sellers are never messaged by this action.",
    request: z.object({ sessionToken: optSessionToken, threadId: z.number().int().positive(), text: z.string().trim().min(1).max(2000), offerCents: z.number().int().positive().max(100_000_000).optional(), offerKind: z.enum(["offer", "counter", "accept", "decline"]).optional(), asWho: z.enum(["me", "them"]).default("me") }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.threads).where(and(eq(schema.threads.id, args.threadId), inArray(schema.threads.userId, scope.visible)));
      const th = rows[0]; if (!th) throw new Error("Thread not found.");
      if (th.blocked === 1) throw new Error("This thread is blocked.");
      const ins = await db.insert(schema.threadMessages).values({ userId: scope.writeId, threadId: args.threadId, who: args.asWho, text: args.text, offerCents: args.offerCents ?? null, offerKind: args.offerKind ?? null }).returning({ id: schema.threadMessages.id });
      ctx.invalidateQueries();
      return { id: ins[0]!.id };
    },
  }),

  setThreadFlags: defineAction({
    privileged: [privileged.readEnv],
    description: "Blocks/unblocks or reports a Negotiate Hub thread (safety controls).",
    request: z.object({ sessionToken: optSessionToken, threadId: z.number().int().positive(), blocked: z.boolean().optional(), reported: z.boolean().optional() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const patch: { blocked?: number; reported?: number } = {};
      if (args.blocked != null) patch.blocked = args.blocked ? 1 : 0;
      if (args.reported != null) patch.reported = args.reported ? 1 : 0;
      if (Object.keys(patch).length > 0) await db.update(schema.threads).set(patch).where(and(eq(schema.threads.id, args.threadId), inArray(schema.threads.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  suggestThreadCounter: defineAction({
    privileged: [privileged.readEnv],
    description: "Owlget AI assistant for a negotiation thread: given the product, the other side's last price and the best verified market price, suggests the next counter and a ready message. Suggestion only — nothing is sent.",
    request: z.object({ sessionToken: optSessionToken, productName: z.string().trim().min(1).max(200), theirPriceCents: z.number().int().positive().max(100_000_000), bestVerifiedCents: z.number().int().positive().max(100_000_000).optional() }),
    response: z.object({ suggestedCents: z.number(), message: z.string(), leverageCents: z.number().nullable() }),
    async handler(ctx, args) {
      const { lang } = await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken));
      const anchor = args.bestVerifiedCents ?? args.theirPriceCents;
      const suggested = Math.max(100, Math.min(args.theirPriceCents - 100, Math.round((args.theirPriceCents + Math.min(anchor, args.theirPriceCents)) / 2)));
      const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
      const draft = await draftNegotiationMessage(ctx, `Write ONE short, friendly counter-offer message in ${LANG_NAME[lang]} about "${args.productName}". They asked ${eur(args.theirPriceCents)}; counter at ${eur(suggested)}, ready to agree today. ${args.bestVerifiedCents ? `The best verified price elsewhere is ${eur(args.bestVerifiedCents)}.` : ""} Under 60 words, plain text only.`);
      return { suggestedCents: suggested, message: draft ?? `Thanks for your reply — I could do ${eur(suggested)} and we'd have a deal today.`, leverageCents: args.bestVerifiedCents ?? null };
    },
  }),

  toggleThreadReaction: defineAction({
    privileged: [privileged.readEnv],
    description: "Toggles the user's own emoji reaction on one Messages thread message; reactions are stored on the message and shown as chips.",
    request: z.object({ sessionToken: optSessionToken, messageId: z.number().int().positive(), emoji: z.string().trim().min(1).max(8) }),
    response: z.object({ reactions: z.array(z.object({ emoji: z.string(), count: z.number(), mine: z.boolean() })) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.threadMessages).where(and(eq(schema.threadMessages.id, args.messageId), inArray(schema.threadMessages.userId, scope.visible)));
      const msg = rows[0];
      if (!msg) return { reactions: [] };
      let list: { emoji: string; count: number; mine: boolean }[] = [];
      try {
        const p = JSON.parse(msg.reactionsJson ?? "[]") as unknown;
        if (Array.isArray(p)) list = p.filter((r): r is { emoji: string; count: number; mine: boolean } => !!r && typeof r === "object" && typeof (r as { emoji?: unknown }).emoji === "string").map((r) => ({ emoji: r.emoji, count: typeof r.count === "number" ? r.count : 0, mine: r.mine === true }));
      } catch { list = []; }
      const idx = list.findIndex((r) => r.emoji === args.emoji);
      if (idx >= 0 && list[idx]!.mine) {
        const cur = list[idx]!;
        const next = { ...cur, count: Math.max(0, cur.count - 1), mine: false };
        if (next.count <= 0) list.splice(idx, 1); else list[idx] = next;
      } else if (idx >= 0) {
        list[idx] = { ...list[idx]!, count: list[idx]!.count + 1, mine: true };
      } else {
        list.push({ emoji: args.emoji, count: 1, mine: true });
      }
      await db.update(schema.threadMessages).set({ reactionsJson: JSON.stringify(list.slice(0, 12)) }).where(eq(schema.threadMessages.id, args.messageId));
      ctx.invalidateQueries();
      return { reactions: list };
    },
  }),

  // ---------------------------------------------------------- Sell everywhere
  // Seller platform: listings across marketplaces with per-channel
  // stats. No marketplace seller API is connected, so channels start
  // as "not connected": the user lists on the platform itself, pastes
  // the listing link, and enters/imports the numbers (views, watchers,
  // inquiries) by hand. Nothing here invents views, sales or revenue.
  listListings: defineAction({
    privileged: [privileged.readEnv],
    description: "Lists the user's seller listings with their per-marketplace channels and the all-platform totals (views, watchers, messages, sales, revenue, conversion).",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      listings: z.array(z.object({
        id: z.number(), ownedItemId: z.number().nullable(), title: z.string(), askingPriceCents: z.number(),
        status: z.string(), soldPriceCents: z.number().nullable(), soldPlatform: z.string().nullable(), createdAt: z.string(),
        description: z.string().nullable(), condition: z.string().nullable(), shipping: z.string().nullable(), photoUrl: z.string().nullable(),
        channels: z.array(z.object({ id: z.number(), platform: z.string(), url: z.string().nullable(), status: z.string(), views: z.number(), watchers: z.number(), inquiries: z.number() })),
      })),
      totals: z.object({ views: z.number(), watchers: z.number(), messages: z.number(), sales: z.number(), revenueCents: z.number(), activeListings: z.number(), conversionPct: z.number().nullable() }),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.listings).where(inArray(schema.listings.userId, scope.visible)).orderBy(desc(schema.listings.id));
      const chans = rows.length > 0
        ? await db.select().from(schema.listingChannels).where(inArray(schema.listingChannels.listingId, rows.map((r) => r.id))).orderBy(asc(schema.listingChannels.id))
        : [];
      // Buyer messages logged in seller-inbox threads count as messages too.
      const sellerThreads = await db.select().from(schema.threads).where(and(inArray(schema.threads.userId, scope.visible), eq(schema.threads.kind, "seller")));
      let threadMessages = 0;
      if (sellerThreads.length > 0) {
        const msgs = await db.select({ id: schema.threadMessages.id }).from(schema.threadMessages).where(inArray(schema.threadMessages.threadId, sellerThreads.map((th) => th.id)));
        threadMessages = msgs.length;
      }
      const listings = await Promise.all(rows.map(async (l) => ({
        id: l.id, ownedItemId: l.ownedItemId ?? null, title: l.title, askingPriceCents: l.askingPriceCents,
        status: l.status, soldPriceCents: l.soldPriceCents ?? null, soldPlatform: l.soldPlatform ?? null,
        createdAt: l.createdAt.toISOString(),
        description: l.description ?? null, condition: l.condition ?? null, shipping: l.shipping ?? null,
        photoUrl: l.photoBlobKey ? await ctx.blobs.getUrl(l.photoBlobKey).catch(() => null) : null,
        channels: chans.filter((c) => c.listingId === l.id).map((c) => ({ id: c.id, platform: c.platform, url: c.url ?? null, status: c.status, views: c.views, watchers: c.watchers, inquiries: c.inquiries })),
      })));
      const views = chans.reduce((s, c) => s + c.views, 0);
      const watchers = chans.reduce((s, c) => s + c.watchers, 0);
      const inquiries = chans.reduce((s, c) => s + c.inquiries, 0);
      const sold = rows.filter((l) => l.status === "sold");
      const revenueCents = sold.reduce((s, l) => s + (l.soldPriceCents ?? 0), 0);
      return {
        listings,
        totals: {
          views, watchers,
          messages: inquiries + threadMessages,
          sales: sold.length,
          revenueCents,
          activeListings: rows.filter((l) => l.status === "live").length,
          conversionPct: views > 0 ? Math.round((sold.length / views) * 1000) / 10 : null,
        },
      };
    },
  }),

  createListing: defineAction({
    privileged: [privileged.readEnv],
    description: "Creates a seller listing (optionally from an owned library item) with one channel row per chosen marketplace or shop channel.",
    // Eight verified channels (see getConnectedAccounts for the
    // honest status of each): eBay is live by API; Kleinanzeigen
    // (via the clasify partner route + a PRO package), Vinted Pro
    // Integrations (allowlisted Pro only), Facebook Marketplace
    // (Partner Program only) and Amazon Seller (SP-API, approved
    // developer + Professional account) are partner-ready; Etsy
    // (Open API v3), Shopify (Admin API) and WooCommerce (REST API)
    // connect a seller's OWN shop/store with its own credentials.
    // Channels without a completed connection are tracked manually
    // (link + stats entered by the user) — never faked as synced.
    request: z.object({ sessionToken: optSessionToken, title: z.string().trim().min(1).max(200), askingPriceCents: z.number().int().positive().max(100_000_000), ownedItemId: z.number().int().positive().optional(), platforms: z.array(z.enum(["ebay", "kleinanzeigen", "vinted", "facebook", "etsy", "shopify", "woocommerce", "amazon", "mobilede", "autoscout24", "ebaymotors"])).max(8).default([]), description: z.string().trim().max(2000).optional(), condition: z.string().trim().max(60).optional(), shipping: z.string().trim().max(200).optional(), photo: z.object({ dataBase64: z.string().max(8_000_000), mimeType: z.string().max(60) }).optional() }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      if (!scope.user) throw new Error("Please sign in to create a listing.");
      let photoBlobKey: string | null = null;
      if (args.photo && /^image\/(jpeg|png|webp)$/.test(args.photo.mimeType)) {
        const bytes = Uint8Array.from(atob(args.photo.dataBase64), (c) => c.charCodeAt(0));
        photoBlobKey = `listing-photo-${scope.writeId}-${Date.now()}`;
        await ctx.blobs.put(photoBlobKey, bytes, { contentType: args.photo.mimeType });
      }
      const ins = await db.insert(schema.listings).values({ userId: scope.writeId, title: args.title, askingPriceCents: args.askingPriceCents, ownedItemId: args.ownedItemId ?? null, status: "draft", description: args.description ?? null, condition: args.condition ?? null, shipping: args.shipping ?? null, photoBlobKey }).returning({ id: schema.listings.id });
      const listingId = ins[0]!.id;
      for (const platform of [...new Set(args.platforms)]) {
        await db.insert(schema.listingChannels).values({ userId: scope.writeId, listingId, platform, status: "not_listed" });
      }
      ctx.invalidateQueries();
      return { id: listingId };
    },
  }),

  updateListingChannel: defineAction({
    privileged: [privileged.readEnv],
    description: "Updates one listing channel: its marketplace link, listed state, and the manually entered/imported stats (views, watchers, inquiries).",
    request: z.object({ sessionToken: optSessionToken, channelId: z.number().int().positive(), url: z.string().trim().max(500).nullable().optional(), status: z.enum(["not_listed", "listed", "sold"]).optional(), views: z.number().int().min(0).max(100_000_000).optional(), watchers: z.number().int().min(0).max(100_000_000).optional(), inquiries: z.number().int().min(0).max(1_000_000).optional() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const patch: { url?: string | null; status?: "not_listed" | "listed" | "sold"; views?: number; watchers?: number; inquiries?: number; updatedAt: Date } = { updatedAt: new Date() };
      if (args.url !== undefined) patch.url = args.url && args.url.length > 0 ? args.url : null;
      if (args.status !== undefined) patch.status = args.status;
      if (args.views !== undefined) patch.views = args.views;
      if (args.watchers !== undefined) patch.watchers = args.watchers;
      if (args.inquiries !== undefined) patch.inquiries = args.inquiries;
      await db.update(schema.listingChannels).set(patch).where(and(eq(schema.listingChannels.id, args.channelId), inArray(schema.listingChannels.userId, scope.visible)));
      // A listing with at least one live channel is itself live (unless sold/ended).
      if (args.status === "listed") {
        const ch = await db.select().from(schema.listingChannels).where(eq(schema.listingChannels.id, args.channelId));
        if (ch[0]) {
          await db.update(schema.listings).set({ status: "live" }).where(and(eq(schema.listings.id, ch[0].listingId), inArray(schema.listings.userId, scope.visible), eq(schema.listings.status, "draft")));
        }
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  setListingStatus: defineAction({
    privileged: [privileged.readEnv],
    description: "Moves a listing between draft/live/ended, or records it sold (price + platform). Selling a linked library item also updates that item's resale state.",
    request: z.object({ sessionToken: optSessionToken, listingId: z.number().int().positive(), status: z.enum(["draft", "live", "sold", "ended"]), soldPriceCents: z.number().int().positive().max(100_000_000).optional(), soldPlatform: z.string().trim().max(40).optional() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.listings).where(and(eq(schema.listings.id, args.listingId), inArray(schema.listings.userId, scope.visible)));
      const listing = rows[0];
      if (!listing) throw new Error("Listing not found.");
      await db.update(schema.listings).set({
        status: args.status,
        soldPriceCents: args.status === "sold" ? (args.soldPriceCents ?? listing.soldPriceCents ?? listing.askingPriceCents) : listing.soldPriceCents,
        soldPlatform: args.status === "sold" ? (args.soldPlatform ?? listing.soldPlatform ?? null) : listing.soldPlatform,
      }).where(eq(schema.listings.id, args.listingId));
      if (args.status === "sold" && listing.ownedItemId != null) {
        await db.update(schema.ownedItems).set({ resaleStatus: "sold", resalePriceCents: args.soldPriceCents ?? listing.soldPriceCents ?? listing.askingPriceCents }).where(and(eq(schema.ownedItems.id, listing.ownedItemId), inArray(schema.ownedItems.userId, scope.visible)));
      }
      if (args.status === "live" && listing.ownedItemId != null) {
        await db.update(schema.ownedItems).set({ resaleStatus: "listed" }).where(and(eq(schema.ownedItems.id, listing.ownedItemId), inArray(schema.ownedItems.userId, scope.visible), eq(schema.ownedItems.resaleStatus, "none")));
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteListing: defineAction({
    privileged: [privileged.readEnv],
    description: "Deletes a seller listing and its channel rows.",
    request: z.object({ sessionToken: optSessionToken, listingId: z.number().int().positive() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!scope.user) throw new Error("Please sign in to use this Owlget feature.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.listingChannels).where(and(eq(schema.listingChannels.listingId, args.listingId), inArray(schema.listingChannels.userId, scope.visible)));
      await db.delete(schema.listings).where(and(eq(schema.listings.id, args.listingId), inArray(schema.listings.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // --------------------------------------------- Connected marketplace accounts
  // Honest connection states only, one row per verified sell channel:
  // - eBay: the one marketplace with a public OAuth flow a user can
  //   complete with their OWN free eBay developer app: credentials +
  //   tokens live server-side in settings (never returned, client id
  //   shown masked to last 4) — state is connected/ready/not_configured.
  // - partner_gated: a real programme exists and approval/contact is
  //   the missing step — Kleinanzeigen via clasify Business (a
  //   Kleinanzeigen-coordinated partner; needs a Kleinanzeigen PRO
  //   package + clasify Pro), Vinted Pro Integrations (official API,
  //   allowlisted Pro businesses only), Facebook Marketplace Partner
  //   Program (approved classifieds partners publish via Meta's
  //   Product Item / Seller APIs; no personal-seller API), Amazon
  //   Seller via SP-API (Amazon-approved developer profile + roles,
  //   Professional seller account).
  // - api_available: a public API exists for the seller's OWN
  //   shop/store and the seller brings its credentials — Etsy Open
  //   API v3 (own app key + shop OAuth), Shopify Admin API (own
  //   store app token), WooCommerce REST API v3 (own store consumer
  //   key/secret). Owlget does not store those credentials yet, so
  //   the state stays api_available until a real connect flow lands;
  //   nothing here fakes a connection.
  getConnectedAccounts: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns the honest connection state of each verified sell channel: eBay OAuth with the user's own developer app (connected/ready/not configured), Kleinanzeigen via clasify, Vinted Pro, Facebook Marketplace and Amazon Seller as partner-gated (apply/contact), and Etsy, Shopify and WooCommerce as API-available for the seller's own shop/store. Secrets are never returned.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      accounts: z.array(z.object({ platform: z.string(), state: z.enum(["connected", "ready", "not_configured", "partner_gated", "api_available", "no_api"]), clientIdMasked: z.string().nullable() })),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const credsRaw = await getSettingValue(ctx, "mp_cred_ebay");
      const tokenRaw = await getSettingValue(ctx, "mp_token_ebay");
      let clientIdMasked: string | null = null;
      if (credsRaw) {
        try {
          const c = JSON.parse(credsRaw) as { clientId?: string };
          if (c.clientId && scope.isOwner) clientIdMasked = maskSecret(c.clientId);
        } catch { /* ignore */ }
      }
      const ebayState = tokenRaw ? "connected" as const : credsRaw ? "ready" as const : "not_configured" as const;
      return {
        accounts: [
          { platform: "ebay", state: ebayState, clientIdMasked },
          { platform: "kleinanzeigen", state: "partner_gated" as const, clientIdMasked: null },
          { platform: "vinted", state: "partner_gated" as const, clientIdMasked: null },
          { platform: "facebook", state: "partner_gated" as const, clientIdMasked: null },
          { platform: "etsy", state: "api_available" as const, clientIdMasked: null },
          { platform: "shopify", state: "api_available" as const, clientIdMasked: null },
          { platform: "woocommerce", state: "api_available" as const, clientIdMasked: null },
          { platform: "amazon", state: "partner_gated" as const, clientIdMasked: null },
        ],
      };
    },
  }),

  saveEbayCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves the owner's own eBay developer app credentials (client id, client secret, RuName) server-side so the eBay OAuth connect flow can run. Owner-gated; secrets are never returned.",
    request: z.object({ sessionToken: optSessionToken, clientId: z.string().trim().min(4).max(200), clientSecret: z.string().trim().min(4).max(300), ruName: z.string().trim().min(2).max(200), campaignId: z.string().trim().max(40).optional() }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await setSettingValue(ctx, "mp_cred_ebay", JSON.stringify({ clientId: args.clientId, clientSecret: args.clientSecret, ruName: args.ruName, campaignId: args.campaignId?.trim() ? args.campaignId.trim() : null }));
      await deleteSettingValue(ctx, "retailer_test_ebay");
      ebayAppTokenCache = null;
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeEbayCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes the stored eBay developer credentials and any eBay OAuth tokens (disconnects eBay completely). Owner-gated.",
    request: z.object({ sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await deleteSettingValue(ctx, "mp_cred_ebay");
      await deleteSettingValue(ctx, "mp_token_ebay");
      await deleteSettingValue(ctx, "retailer_test_ebay");
      ebayAppTokenCache = null;
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  getEbayAuthorizeUrl: defineAction({
    privileged: [privileged.readEnv],
    description: "Builds the real eBay OAuth consent URL from the owner's stored developer app credentials, so the user can approve access in eBay itself and paste back the returned code.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ url: z.string().nullable(), note: z.string().nullable() }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const credsRaw = await getSettingValue(ctx, "mp_cred_ebay");
      if (!credsRaw) return { url: null, note: "Add your eBay developer app credentials first." };
      try {
        const c = JSON.parse(credsRaw) as { clientId: string; ruName: string };
        const scope = encodeURIComponent("https://api.ebay.com/oauth/api_scope");
        const url = `https://auth.ebay.com/oauth2/authorize?client_id=${encodeURIComponent(c.clientId)}&response_type=code&redirect_uri=${encodeURIComponent(c.ruName)}&scope=${scope}`;
        return { url, note: null };
      } catch {
        return { url: null, note: "Stored eBay credentials could not be read — save them again." };
      }
    },
  }),

  connectEbayWithCode: defineAction({
    privileged: [privileged.readEnv],
    description: "Exchanges the OAuth code the user pasted from eBay's redirect for access/refresh tokens at eBay's real token endpoint and stores them server-side. Returns an honest error when eBay rejects the code.",
    request: z.object({ sessionToken: optSessionToken, code: z.string().trim().min(4).max(2000) }),
    response: z.object({ ok: z.boolean(), note: z.string().nullable() }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const credsRaw = await getSettingValue(ctx, "mp_cred_ebay");
      if (!credsRaw) return { ok: false, note: "Add your eBay developer app credentials first." };
      let creds: { clientId: string; clientSecret: string; ruName: string };
      try { creds = JSON.parse(credsRaw) as { clientId: string; clientSecret: string; ruName: string }; }
      catch { return { ok: false, note: "Stored eBay credentials could not be read — save them again." }; }
      try {
        const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
        const body = new URLSearchParams({ grant_type: "authorization_code", code: args.code, redirect_uri: creds.ruName });
        const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basic}` },
          body: body.toString(),
        });
        if (!res.ok) return { ok: false, note: `eBay rejected the code (${res.status}). Codes expire in minutes — approve again on eBay and paste the fresh code.` };
        const data = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
        if (!data.access_token) return { ok: false, note: "eBay returned no access token — try the approval again." };
        await setSettingValue(ctx, "mp_token_ebay", JSON.stringify({ accessToken: data.access_token, refreshToken: data.refresh_token ?? null, expiresAt: Date.now() + (data.expires_in ?? 7200) * 1000 }));
        ctx.invalidateQueries();
        return { ok: true, note: null };
      } catch {
        return { ok: false, note: "Could not reach eBay to exchange the code — check the connection and try again." };
      }
    },
  }),

  // --------------------------------------------- Retailer price APIs
  // The official price feeds behind the Connections page's Retailer
  // APIs section. eBay Browse runs on the same developer app as the
  // seller OAuth above (credentials in `mp_cred_ebay`); Amazon's
  // Product Advertising API has its own credential set
  // (`mp_cred_amazon_paapi`). Secrets are stored server-side only and
  // never returned — status shows masks and the partner tag (which is
  // a public tracking id, not a secret). Tests make one tiny real call
  // and store their outcome under `retailer_test_<id>`.
  getRetailerApiConnections: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns the status of Owlget's official retailer price APIs (eBay Browse on the stored developer app; Amazon Product Advertising API): whether credentials are saved (secrets masked, never returned), the Amazon partner tag/marketplace, and each API's last connection-test result.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      ebay: z.object({ configured: z.boolean(), oauthConnected: z.boolean(), clientIdMasked: z.string().nullable(), campaignSet: z.boolean(), lastTestOk: z.boolean().nullable(), lastTestMessage: z.string().nullable() }),
      amazon: z.object({ configured: z.boolean(), partnerTag: z.string().nullable(), marketplace: z.string().nullable(), accessKeyMasked: z.string().nullable(), lastTestOk: z.boolean().nullable(), lastTestMessage: z.string().nullable() }),
      awin: z.object({ configured: z.boolean(), publisherId: z.string().nullable(), advertisers: z.array(z.string()), lastTestOk: z.boolean().nullable(), lastTestMessage: z.string().nullable() }),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const readTest = async (id: string): Promise<{ ok: boolean | null; message: string | null }> => {
        const raw = await getSettingValue(ctx, `retailer_test_${id}`);
        if (!raw) return { ok: null, message: null };
        try {
          const t = JSON.parse(raw) as { ok?: unknown; message?: unknown };
          return { ok: typeof t.ok === "boolean" ? t.ok : null, message: typeof t.message === "string" ? t.message : null };
        } catch {
          return { ok: null, message: null };
        }
      };
      const ebay = await ebayCreds(ctx);
      const ebayTest = await readTest("ebay");
      const amazon = await amazonPaapiCreds(ctx);
      const amazonTest = await readTest("amazon");
      const awin = await awinCreds(ctx);
      const awinTest = await readTest("awin");
      let awinAdvertisers: string[] = [];
      const awinTestRaw = await getSettingValue(ctx, "retailer_test_awin");
      if (awinTestRaw) {
        try {
          const t = JSON.parse(awinTestRaw) as { advertisers?: unknown };
          if (Array.isArray(t.advertisers)) awinAdvertisers = t.advertisers.filter((x): x is string => typeof x === "string").slice(0, 12);
        } catch { /* ignore */ }
      }
      return {
        // Non-owner accounts see configured/not only: no masks, tags,
        // publisher id, advertiser list or test messages (owner data).
        ebay: {
          configured: ebay != null,
          oauthConnected: scope.isOwner && (await getSettingValue(ctx, "mp_token_ebay")) != null,
          clientIdMasked: scope.isOwner && ebay ? maskSecret(ebay.clientId) : null,
          campaignSet: scope.isOwner && Boolean(ebay?.campaignId),
          lastTestOk: scope.isOwner ? ebayTest.ok : null,
          lastTestMessage: scope.isOwner ? ebayTest.message : null,
        },
        amazon: {
          configured: amazon != null,
          partnerTag: scope.isOwner ? amazon?.partnerTag ?? null : null,
          marketplace: amazon?.marketplace ?? null,
          accessKeyMasked: scope.isOwner && amazon ? maskSecret(amazon.accessKey) : null,
          lastTestOk: scope.isOwner ? amazonTest.ok : null,
          lastTestMessage: scope.isOwner ? amazonTest.message : null,
        },
        awin: {
          configured: awin != null,
          publisherId: scope.isOwner ? awin?.publisherId ?? null : null,
          advertisers: scope.isOwner ? awinAdvertisers : [],
          lastTestOk: scope.isOwner ? awinTest.ok : null,
          lastTestMessage: scope.isOwner ? awinTest.message : null,
        },
      };
    },
  }),

  saveAmazonPaapiCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves the owner's Amazon Product Advertising API credentials (access key, secret key, partner tag, marketplace) server-side so deal searches can query Amazon directly. Owner-gated; secrets are never returned.",
    request: z.object({
      sessionToken: optSessionToken,
      accessKey: z.string().trim().min(8).max(100),
      secretKey: z.string().trim().min(8).max(200),
      partnerTag: z.string().trim().min(2).max(100),
      marketplace: z.enum(["www.amazon.de", "www.amazon.co.uk", "www.amazon.com", "www.amazon.fr", "www.amazon.es", "www.amazon.it", "www.amazon.nl", "www.amazon.pl"]),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await setSettingValue(ctx, "mp_cred_amazon_paapi", JSON.stringify({ accessKey: args.accessKey, secretKey: args.secretKey, partnerTag: args.partnerTag, marketplace: args.marketplace }));
      await deleteSettingValue(ctx, "retailer_test_amazon");
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeAmazonPaapiCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes the stored Amazon Product Advertising API credentials; Amazon prices fall back to live web search. Owner-gated.",
    request: z.object({ sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await deleteSettingValue(ctx, "mp_cred_amazon_paapi");
      await deleteSettingValue(ctx, "retailer_test_amazon");
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveAwinCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves the owner's Awin publisher ID and Create-a-Feed data-feed key server-side so deal searches can check joined Awin retailer feeds (OTTO, Conrad, MediaMarkt/Saturn network and more) directly. Owner-gated; the feed key is never returned.",
    request: z.object({
      sessionToken: optSessionToken,
      publisherId: z.string().trim().regex(/^\d{3,12}$/, "Awin publisher ID is the number in your Awin account."),
      feedApiKey: z.string().trim().min(8).max(200),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await setSettingValue(ctx, "mp_cred_awin", JSON.stringify({ publisherId: args.publisherId, feedApiKey: args.feedApiKey }));
      await deleteSettingValue(ctx, "retailer_test_awin");
      awinFeedCache = null;
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeAwinCredentials: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes the stored Awin publisher credentials; Awin retailer prices fall back to live web search. Owner-gated.",
    request: z.object({ sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await deleteSettingValue(ctx, "mp_cred_awin");
      await deleteSettingValue(ctx, "retailer_test_awin");
      awinFeedCache = null;
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  testRetailerApi: defineAction({
    privileged: [privileged.readEnv],
    description: "Tests one connected retailer price API with a tiny real call (eBay: app token + one Browse search; Amazon: one signed Product Advertising search) and reports plain-language success or the retailer's own error. Owner-gated; never returns or logs secrets.",
    request: z.object({ sessionToken: optSessionToken, retailer: z.enum(["ebay", "amazon", "awin"]) }),
    response: z.object({ ok: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      const ownerScope = await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const finish = async (ok: boolean, message: string) => {
        await setSettingValue(ctx, `retailer_test_${args.retailer}`, JSON.stringify({ ok, message, at: new Date().toISOString() }));
        ctx.invalidateQueries();
        return { ok, message };
      };
      if (args.retailer === "ebay") {
        const creds = await ebayCreds(ctx);
        if (!creds) return finish(false, "Add your eBay developer app credentials first — they power both the seller connection and the Browse price API.");
        const tok = await ebayAppToken(ctx, true);
        if ("error" in tok) {
          if (tok.error === "rejected") return finish(false, `eBay rejected the app credentials (HTTP ${tok.status}). Check the App ID (Client ID) and Cert ID (Client Secret) of your production keyset in the eBay developer portal.`);
          if (tok.error === "network") return finish(false, "Could not reach eBay — check the connection and try again.");
          return finish(false, "Add your eBay developer app credentials first.");
        }
        const prof = await profileLocale(ctx, ownerScope.profileKey);
        const r = await ebayBrowseSearchRaw(ctx, "headphones", prof.country);
        if ("error" in r) {
          if (r.error === "http") return finish(false, `eBay accepted the app but the Browse search failed (HTTP ${r.status ?? "?"}). Your keyset may not have Buy API access yet — check it in the eBay developer portal.`);
          return finish(false, "Could not reach eBay's Browse API — try again in a minute.");
        }
        // Answered-but-empty is NOT a pass: every listing was filtered
        // out (currency/condition/relevance) or the keyset has no usable
        // Browse access — readiness must not flip to live on zero proof.
        if (r.items.length === 0) return finish(false, "eBay accepted the app, but the test search returned no usable live listings (new, EUR-priced) — Browse access is not proven yet. Check the keyset is the Production one, account-deletion compliance is done, and Buy API production access is approved in the eBay developer portal, then test again.");
        return finish(true, `Connected — eBay's Browse API answered with ${r.items.length} live listing${r.items.length === 1 ? "" : "s"} for a test search. Deal searches now check eBay directly.`);
      }
      if (args.retailer === "awin") {
        const awin = await awinCreds(ctx);
        if (!awin) return finish(false, "Add your Awin publisher ID and data-feed key first — both are free in your Awin account (Toolbox → Create-a-Feed).");
        const list = await awinFeedList(ctx, true);
        if ("error" in list) return finish(false, list.error);
        // Listing feeds is not proof offers will flow: download at
        // least one joined feed and require the columns deal search
        // reads, with at least one product row.
        let feedReadable = false;
        for (const feed of list.feeds.slice(0, 3)) {
          try {
            const rows = await awinFeedRows(awin, feed);
            if (rows.length < 2) continue;
            const header = rows[0]!.map((h) => h.trim().toLowerCase());
            if (header.includes("aw_deep_link") && header.includes("product_name") && header.includes("search_price")) { feedReadable = true; break; }
          } catch { /* try the next feed */ }
        }
        if (!feedReadable) return finish(false, "Awin listed your joined feeds, but none of them could be downloaded/read as a product feed — check the data-feed key (the code after apikey/ in a Create-a-Feed link, not the Publisher API token) and that a joined programme has an active Awin-format feed, then test again.");
        const names = [...new Set(list.feeds.map((f) => f.advertiserName))];
        const message = `Connected — Awin lists ${list.feeds.length} product feed${list.feeds.length === 1 ? "" : "s"} from ${names.length} advertiser${names.length === 1 ? "" : "s"} (${names.slice(0, 5).join(", ")}${names.length > 5 ? ", …" : ""}). Deal searches now check those retailers' own feeds directly.`;
        await setSettingValue(ctx, "retailer_test_awin", JSON.stringify({ ok: true, message, at: new Date().toISOString(), advertisers: names.slice(0, 12) }));
        ctx.invalidateQueries();
        return { ok: true, message };
      }
      const creds = await amazonPaapiCreds(ctx);
      if (!creds) return finish(false, "Add your Amazon Product Advertising API credentials first.");
      const r = await amazonPaapiSearch(creds, "headphones", 1);
      if ("error" in r) return finish(false, r.error);
      return finish(true, "Connected — Amazon's Product Advertising API answered. Deal searches now check Amazon directly, with your partner tag on the links.");
    },
  }),

  sendNegotiationMessage: defineAction({
    privileged: [privileged.readEnv],
    description: "Approval-gated send for a negotiation opener: the user approves the exact draft first. Sends through a connected marketplace API only where that API genuinely permits it; otherwise records the approval and returns the message as ready-to-paste with an honest note. Never sends anything binding without this explicit approval call.",
    request: z.object({ sessionToken: optSessionToken, negotiationId: z.number().int().positive(), message: z.string().trim().min(1).max(2000) }),
    response: z.object({ delivered: z.enum(["api", "manual"]), note: z.string() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.negotiations).where(and(eq(schema.negotiations.id, args.negotiationId), inArray(schema.negotiations.userId, scope.visible)));
      const neg = rows[0];
      if (!neg) throw new Error("Negotiation not found.");
      const { lang } = await profileLocale(ctx, scope.profileKey);
      // eBay is the only connected channel; its public APIs do not let
      // third-party apps send buyer-to-seller order messages (member
      // messaging is partner-restricted), so even a connected eBay
      // account delivers manually today. The approval + message are
      // logged either way, and the hub tracks the reply from here.
      const ebayConnected = (await getSettingValue(ctx, "mp_token_ebay")) != null;
      const isEbay = /ebay/i.test(neg.retailer);
      let log: NegotiationLogEntry[] = [];
      try { log = JSON.parse(neg.logJson) as NegotiationLogEntry[]; } catch { log = []; }
      log.push({ at: new Date().toISOString(), who: "user", kind: "approved_send", text: args.message, priceCents: neg.openingCents ?? null });
      await db.update(schema.negotiations).set({ logJson: JSON.stringify(log), status: "sent", updatedAt: new Date() }).where(eq(schema.negotiations.id, neg.id));
      ctx.invalidateQueries();
      if (isEbay && ebayConnected) {
        return { delivered: "manual" as const, note: srv(lang, "neg.sendEbayManual") };
      }
      if (isEbay) {
        return { delivered: "manual" as const, note: srv(lang, "neg.sendEbayConnect") };
      }
      return { delivered: "manual" as const, note: srv(lang, "neg.sendManual") };
    },
  }),

  // ---------------------------------------------------------- Buy it for me
  // The chat buy flow's one approval: the user approves the exact
  // total/seller/delivery card, then this runs. Owlget cannot take
  // payment on a retailer's behalf (no connected checkout exists for
  // retail shops), so checkout is an honest handoff — the approval
  // files the order in the library as "ordered", switches 30-day
  // price protection on, starts order/delivery tracking, creates the
  // product passport shell, and returns the retailer's own product
  // page so the user finishes payment there in one tap.
  prepareBuy: defineAction({
    privileged: [privileged.readEnv],
    description: "Quotes the one buyable offer for a deal: exact product title, retailer, price, delivery when the source states it and the single total (price + delivery; when delivery is unknown the total is the price alone and deliveryAtCheckout flags that delivery is added at the retailer's checkout — the buy still proceeds), or an honest reason no buy is possible (no offers, no verified product page, or every verified offer out of stock). The default pick is the CHEAPEST eligible offer by total — eligible means a verified product page that is NOT marked out of stock and NOT refurbished/used stock (unless the user's own words asked for refurbished); a risk/trust flag never silently overrides it; the pick carries its risk flag + reasons so the card can warn clearly, the other eligible offers come back as switchable alternatives, and a cheaper-but-ineligible offer (including an out-of-stock one) is reported in skippedCheaper with the reason it was skipped. An explicit offerUrl selection (one of the deal's eligible offers) is honoured instead of the default. Picks server-side so chat and Find deals always show the identical figure.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive(), offerUrl: z.string().max(2000).optional() }),
    response: z.object({
      eligible: z.boolean(),
      reason: z.enum(["no_offers", "no_verified_product", "delivery_unknown", "out_of_stock", "refurbished_only"]).nullable(),
      productTitle: z.string(),
      imageUrl: z.string().nullable(),
      retailer: z.string().nullable(),
      priceCents: z.number().nullable(),
      deliveryCents: z.number().nullable(),
      totalCents: z.number().nullable(),
      // True when delivery is not known yet: totalCents is then the
      // item price alone and the card must label it "price + delivery
      // at checkout" — never as a complete total.
      deliveryAtCheckout: z.boolean(),
      deliveryTime: z.string().nullable(),
      checkoutUrl: z.string().nullable(),
      status: z.string(),
      // Risk is SHOWN, never silently routed around: when the pick
      // is a trust-flagged seller, isRisky + trustReasons tell the
      // card exactly what to warn about.
      isRisky: z.boolean(),
      trustLabel: z.string().nullable(),
      trustReasons: z.array(z.string()),
      offerUrl: z.string().nullable(),
      // The other eligible offers (cheapest first) the user can
      // switch the pick to — e.g. the trusted alternative.
      alternatives: z.array(z.object({
        retailer: z.string(),
        productTitle: z.string(),
        priceCents: z.number(),
        deliveryCents: z.number().nullable(),
        totalCents: z.number(),
        deliveryAtCheckout: z.boolean(),
        checkoutUrl: z.string(),
        offerUrl: z.string(),
        isRisky: z.boolean(),
      })),
      // A cheaper offer that was skipped ONLY because it is truly
      // ineligible (no verified product page, wrong product, or a
      // comparison page) — null when nothing cheaper was skipped.
      skippedCheaper: z.object({
        retailer: z.string(),
        totalCents: z.number(),
        reason: z.enum(["no_verified_product", "wrong_product", "comparison_site", "out_of_stock", "refurbished"]),
      }).nullable(),
    }),
    async handler(ctx, args) {
      const { deal, offers } = await loadDealForBuy(ctx, (args as { sessionToken?: string }).sessionToken, args.dealId);
      const pick = pickBuyOffer(offers, deal.query, args.offerUrl);
      if (!pick) {
        return {
          eligible: false,
          reason: buyBlockReason(offers, deal.query),
          productTitle: cleanDealTitle(deal.query),
          imageUrl: null,
          retailer: null, priceCents: null, deliveryCents: null, totalCents: null,
          deliveryAtCheckout: false,
          deliveryTime: null, checkoutUrl: null, status: deal.status,
          isRisky: false, trustLabel: null, trustReasons: [], offerUrl: null,
          alternatives: [], skippedCheaper: null,
        };
      }
      const o = pick.offer;
      return {
        eligible: true,
        reason: null,
        productTitle: o.title?.trim() ? o.title.trim() : (nameFromOfferUrl(o.url) ?? cleanDealTitle(deal.query)),
        imageUrl: o.imageUrl ?? null,
        retailer: o.retailer,
        priceCents: o.priceCents,
        deliveryCents: o.deliveryCents,
        totalCents: pick.totalCents,
        deliveryAtCheckout: pick.deliveryAtCheckout,
        deliveryTime: o.deliveryTime ?? null,
        checkoutUrl: checkoutDeepLink(o),
        status: deal.status,
        isRisky: o.isRisky ?? false,
        trustLabel: o.trustLabel ?? null,
        trustReasons: o.trustReasons ?? [],
        offerUrl: o.url ?? null,
        alternatives: pick.alternatives.map((a) => ({
          retailer: a.retailer,
          productTitle: a.title?.trim() ? a.title.trim() : (nameFromOfferUrl(a.url) ?? cleanDealTitle(deal.query)),
          priceCents: a.priceCents,
          deliveryCents: a.deliveryCents,
          totalCents: a.priceCents + (a.deliveryCents ?? 0),
          deliveryAtCheckout: a.deliveryCents == null,
          checkoutUrl: checkoutDeepLink(a),
          offerUrl: a.url ?? "",
          isRisky: a.isRisky ?? false,
        })),
        skippedCheaper: pick.skippedCheaper,
      };
    },
  }),

  buyDealForMe: defineAction({
    privileged: [privileged.readEnv],
    description: "The user's single buy approval: re-picks the verified offer server-side (the cheapest eligible offer by default, or the user's explicit offerUrl selection from prepareBuy's alternatives), marks the deal Pending payment (status approved) and returns the checkout handoff (prefilled Amazon basket link where the product URL carries an ASIN, otherwise the exact product page). Files NOTHING in the library and charges NOTHING — the order, passport and price protection are only created by confirmDealBought after the user confirms payment on the retailer's page.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive(), offerUrl: z.string().max(2000).optional() }),
    response: z.object({
      retailer: z.string(), totalCents: z.number(), productTitle: z.string(),
      deliveryAtCheckout: z.boolean(),
      checkoutUrl: z.string(), status: z.literal("pending_payment"),
    }),
    async handler(ctx, args) {
      const { deal, offers } = await loadDealForBuy(ctx, (args as { sessionToken?: string }).sessionToken, args.dealId);
      if (deal.status === "bought") throw new Error("This deal is already bought and filed in your products.");
      const pick = pickBuyOffer(offers, deal.query, args.offerUrl);
      if (!pick) throw new Error(args.offerUrl ? "That offer is no longer available to buy — refresh the deal and approve a current offer. Owlget will not switch you to a different seller." : BUY_BLOCK_MESSAGES[buyBlockReason(offers, deal.query)]);
      const db = ctx.db<typeof schema>();
      // Status only — bestPriceCents is the search's best price and
      // must never be rewritten with the picked offer's total (the
      // header "Best price" changed to the selected offer after
      // approval in the live test).
      await db.update(schema.dealRequests).set({ status: "approved", approvedOfferUrl: pick.offer.url ?? null }).where(eq(schema.dealRequests.id, deal.id));
      ctx.invalidateQueries();
      const o = pick.offer;
      return {
        retailer: o.retailer,
        totalCents: pick.totalCents,
        productTitle: o.title?.trim() ? o.title.trim() : (nameFromOfferUrl(o.url) ?? cleanDealTitle(deal.query)),
        deliveryAtCheckout: pick.deliveryAtCheckout,
        checkoutUrl: checkoutDeepLink(o),
        status: "pending_payment" as const,
      };
    },
  }),

  confirmDealBought: defineAction({
    privileged: [privileged.readEnv],
    description: "Files the purchase AFTER the user confirms they paid on the retailer's page: creates the tracked order in the library with the passport shell and 30-day price protection at the approved total, and marks the deal bought. Refuses unless the deal is in Pending payment (approved) state, so nothing is ever filed before payment. Honours the same offerUrl selection the user approved, so the filed order is the offer they actually paid on.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive(), offerUrl: z.string().max(2000).optional(), quantity: z.number().int().min(1).max(10).optional() }),
    response: z.object({
      ownedId: z.number(), retailer: z.string(), totalCents: z.number(), protectionUntil: z.string(),
    }),
    async handler(ctx, args) {
      const { deal, offers, writeId, visible } = await loadDealForBuy(ctx, (args as { sessionToken?: string }).sessionToken, args.dealId);
      const db0 = ctx.db<typeof schema>();
      // Idempotent retry: already filed -> same passport + figures.
      if (deal.status === "bought") {
        const existing = await db0.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.dealRequestId, deal.id), inArray(schema.ownedItems.userId, visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id, retailer: existing[0].retailer ?? "", totalCents: existing[0].pricePaidCents, protectionUntil: existing[0].protectionUntil ?? "" };
        throw new Error("This purchase is already filed in your products.");
      }
      if (deal.status !== "approved") throw new Error("Approve the buy first — Owlget files your passport only after you confirm payment on the retailer's page.");
      if (deal.approvedOfferUrl && args.offerUrl && deal.approvedOfferUrl !== args.offerUrl) throw new Error("That is not the offer you approved — approve the buy again for this offer.");
      const pick = pickBuyOffer(offers, deal.query, deal.approvedOfferUrl ?? args.offerUrl);
      if (!pick) throw new Error("The offer you approved is no longer available, so nothing was filed — approve a current offer first. Owlget will not file a different seller or total.");
      const o = pick.offer;
      const totalCents = quantityTotalCents(o.priceCents, o.deliveryCents, args.quantity ?? 1);
      const today = new Date();
      const dayStr = (d: Date) => d.toISOString().slice(0, 10);
      const protectionUntil = dayStr(new Date(today.getTime() + 30 * 86400000));
      const db = ctx.db<typeof schema>();
      const filedName = o.title?.trim() ? o.title.trim() : (nameFromOfferUrl(o.url) ?? cleanDealTitle(deal.query));
      // Atomic claim BEFORE inserting: only one concurrent confirm
      // wins approved->bought; losers return/await that passport.
      const claimed = await db.update(schema.dealRequests).set({ status: "bought" })
        .where(and(eq(schema.dealRequests.id, deal.id), eq(schema.dealRequests.status, "approved")))
        .returning({ id: schema.dealRequests.id });
      if (!claimed[0]) {
        const existing = await db.select().from(schema.ownedItems).where(and(eq(schema.ownedItems.dealRequestId, deal.id), inArray(schema.ownedItems.userId, visible))).orderBy(asc(schema.ownedItems.id));
        if (existing[0]) return { ownedId: existing[0].id, retailer: existing[0].retailer ?? "", totalCents: existing[0].pricePaidCents, protectionUntil: existing[0].protectionUntil ?? "" };
        throw new Error("This purchase is already being filed — check My products in a moment.");
      }
      let ins;
      try {
        ins = await db.insert(schema.ownedItems).values({
        userId: writeId,
        dealRequestId: deal.id,
        name: filedName,
        category: inferCategory(filedName),
        retailer: o.retailer,
        purchaseDate: dayStr(today),
        pricePaidCents: totalCents,
        modelNumber: o.modelNumber ?? null,
        ean: o.ean ?? null,
        mpn: o.mpn ?? null,
        protectionStatus: "watching",
        protectionUntil,
        orderStatus: "ordered",
        notes: "Payment confirmed by you on the retailer's page after Owlget's approval handoff; the receipt scan completes this passport.",
      }).returning({ id: schema.ownedItems.id });
      } catch (e) {
        await db.update(schema.dealRequests).set({ status: "approved" })
          .where(and(eq(schema.dealRequests.id, deal.id), eq(schema.dealRequests.status, "bought")));
        throw e;
      }
      ctx.invalidateQueries();
      return { ownedId: ins[0]!.id, retailer: o.retailer, totalCents, protectionUntil };
    },
  }),

  // ---------------------------------------------------------- One-prompt agent
  // The free agent rails: one prompt runs the whole pipeline
  // (understand → search web + Shop catalog → compare → negotiation
  // draft → buy prepared), the user approves ONCE, and
  // prepareAgentCheckout opens the deepest free checkout that
  // exists for the picked offer — a real Shop MCP checkout, the
  // store's own UCP checkout, or a browser-agent handoff package.
  // Payment itself is always the user's, on the store's page.
  getAgentStatus: defineAction({
    privileged: [privileged.readEnv],
    description: "Reports the live status of Owlget's free agent rails: whether Shopify's free Shop MCP answers right now, and whether the user's free Gemini/Groq brains are connected (booleans only, never keys).",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      shopMcpLive: z.boolean(),
      geminiConnected: z.boolean(),
      groqConnected: z.boolean(),
    }),
    async handler(ctx) {
      // The Shop MCP probe is a real (tiny) catalog call, cached
      // for 10 minutes so opening the panel never hammers it.
      let live = false;
      const cached = shopProbeCache;
      if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
        live = cached.live;
      } else {
        const doc = await mcpToolCall(SHOP_MCP_ENDPOINT, "search_catalog", {
          catalog: { query: "headphones", context: { address_country: "DE", currency: "EUR" }, pagination: { limit: 1 } },
        }, 12000);
        live = doc != null;
        shopProbeCache = { at: Date.now(), live };
      }
      const gemini = (await getAiKey(ctx, "gemini")) != null;
      const groq = (await getAiKey(ctx, "groq")) != null;
      return { shopMcpLive: live, geminiConnected: gemini, groqConnected: groq };
    },
  }),

  checkUcpSupport: defineAction({
    privileged: [privileged.readEnv],
    description: "Checks whether a store publishes a Universal Commerce Protocol (UCP) profile at /.well-known/ucp — the open standard that lets agents check out — and returns its version, capabilities, payment handlers and agent endpoint when it does.",
    request: z.object({ sessionToken: optSessionToken, url: z.string().trim().min(4).max(1000) }),
    response: z.object({
      host: z.string(),
      supported: z.boolean(),
      version: z.string().nullable(),
      capabilities: z.array(z.string()),
      paymentHandlers: z.array(z.string()),
      mcpEndpoint: z.string().nullable(),
    }),
    async handler(_ctx, args) {
      let host = "";
      try {
        host = new URL(args.url.includes("://") ? args.url : `https://${args.url}`).hostname;
      } catch {
        throw new Error("That doesn't look like a store address — paste the store's homepage or a product link.");
      }
      if (!host.includes(".")) throw new Error("That doesn't look like a store address — paste the store's homepage or a product link.");
      const p = await discoverUcp(host);
      return { host: p.host, supported: p.supported, version: p.version, capabilities: p.capabilities, paymentHandlers: p.paymentHandlers, mcpEndpoint: p.mcpEndpoint };
    },
  }),

  runOnePromptAgent: defineAction({
    privileged: [privileged.readEnv],
    description: "The one-prompt agent: takes a single plain-language buying request and runs the full pipeline — understand the request, live-search the web AND Shopify's free Shop catalog, compare every offer, draft a negotiation for the best one, and prepare the single buy (cheapest eligible offer + its checkout route: Shop checkout, UCP store, or browser-agent handoff). Nothing is bought: the user approves once afterwards via prepareAgentCheckout.",
    request: z.object({ sessionToken: optSessionToken,
      prompt: z.string().trim().min(3).max(600),
      language: z.string().trim().max(10).optional(),
    }),
    response: z.object({
      parsed: z.object({ product: z.string(), budgetCents: z.number().nullable(), quantity: z.number() }),
      deal: dealRow,
      steps: z.array(z.object({ key: z.string(), state: z.enum(["done", "skipped"]), detail: z.string() })),
      quote: z.object({
        eligible: z.boolean(),
        productTitle: z.string(),
        retailer: z.string().nullable(),
        priceCents: z.number().nullable(),
        deliveryCents: z.number().nullable(),
        totalCents: z.number().nullable(),
        deliveryAtCheckout: z.boolean(),
        checkoutUrl: z.string().nullable(),
        offerUrl: z.string().nullable(),
        isRisky: z.boolean(),
      }),
      route: z.object({
        kind: z.enum(["shop_mcp", "ucp", "browser_agent", "none"]),
        detail: z.string(),
        ucpVersion: z.string().nullable(),
        paymentHandlers: z.array(z.string()),
      }),
      limits: z.array(z.string()),
    }),
    async handler(ctx, args) {
      rateLimit("onePromptAgent", 6, 60_000, ((args as { sessionToken?: string }).sessionToken ?? "anon").slice(-12));
      const lang = args.language ? normLang(args.language) : (await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken))).lang;
      // ---- Understand: connected brain (Gemini → Groq) first,
      // built-in inference next, deterministic extraction last —
      // the same chain the chat uses, so the agent works with or
      // without the user's free keys.
      const parseSchema = z.object({
        product: z.string().nullable(),
        budgetEur: z.number().nullable(),
        quantity: z.number().int().min(1).max(10).nullable(),
      });
      const parsePrompt = `Extract the shopping intent from this buying request. Return the product EXACTLY as specified — brand + full model + product type (e.g. "Sony WH-1000XM5 headphones") — never shortened to a generic category. budgetEur is the max budget in euros when one is stated (e.g. "under €250" -> 250), else null. quantity is how many they want (default 1). Request: "${args.prompt}"`;
      let parsed: z.infer<typeof parseSchema> | null = null;
      try {
        const fromProvider = await providerJson(ctx, `${parsePrompt}\n\nRespond with JSON only, in exactly this shape: {"product":"..." or null,"budgetEur":123 or null,"quantity":1 or null}`);
        const checked = parseSchema.safeParse(fromProvider);
        if (checked.success) parsed = checked.data;
      } catch { parsed = null; }
      if (!parsed) {
        try {
          parsed = await ctx.inference.complete(parsePrompt, { schema: parseSchema, timeout_secs: 30 });
        } catch { parsed = null; }
      }
      let product = parsed?.product?.trim() ? parsed.product.trim() : (productFromMessage(args.prompt) ?? cleanDealTitle(args.prompt));
      let budgetCents = parsed?.budgetEur != null && parsed.budgetEur > 0 ? Math.round(parsed.budgetEur * 100) : extractBudgetCents(args.prompt);
      const quantity = parsed?.quantity ?? extractQuantity(args.prompt);
      if (!product || product.length < 2 || isGenericProductAsk(args.prompt, product)) {
        throw new Error("Tell me what to buy — name the product (brand + model works best), e.g. “Buy me Sony WH-1000XM5 headphones under €250”.");
      }
      if (budgetCents != null && (budgetCents <= 0 || budgetCents > 100_000_000)) budgetCents = null;
      // ---- Search + compare + draft + save: the identical
      // pipeline Find deals runs (web evidence + Shop catalog
      // merged inside searchOffers).
      const { deal } = await executeDealSearch(ctx, (args as { sessionToken?: string }).sessionToken, {
        query: product,
        ...(budgetCents != null ? { budgetCents } : {}),
        language: LANG_LOCALE[lang],
        forceFresh: true,
      });
      const webCount = deal.offers.filter((o) => !o.shopVariantId).length;
      const shopCount = deal.offers.length - webCount;
      // ---- Buy preparation: the server's one pick + its route.
      let quote: { eligible: boolean; productTitle: string; retailer: string | null; priceCents: number | null; deliveryCents: number | null; totalCents: number | null; deliveryAtCheckout: boolean; checkoutUrl: string | null; offerUrl: string | null; isRisky: boolean } = {
        eligible: false, productTitle: cleanDealTitle(deal.query), retailer: null, priceCents: null,
        deliveryCents: null, totalCents: null, deliveryAtCheckout: false, checkoutUrl: null, offerUrl: null, isRisky: false,
      };
      let route: { kind: "shop_mcp" | "ucp" | "browser_agent" | "none"; detail: string; ucpVersion: string | null; paymentHandlers: string[] } = { kind: "none", detail: "No buyable offer was found, so there is nothing to approve yet — track it on the wishlist and Owlget keeps watching.", ucpVersion: null, paymentHandlers: [] };
      if (deal.id > 0 && deal.offers.length > 0) {
        try {
          const { offers } = await loadDealForBuy(ctx, (args as { sessionToken?: string }).sessionToken, deal.id);
          const pick = pickBuyOffer(offers, deal.query);
          if (pick) {
            const o = pick.offer;
            const title = o.title?.trim() ? o.title.trim() : (nameFromOfferUrl(o.url) ?? cleanDealTitle(deal.query));
            quote = {
              eligible: true,
              productTitle: title,
              retailer: o.retailer,
              priceCents: o.priceCents,
              deliveryCents: o.deliveryCents,
              totalCents: quantityTotalCents(o.priceCents, o.deliveryCents, quantity),
              deliveryAtCheckout: pick.deliveryAtCheckout,
              checkoutUrl: checkoutDeepLink(o, quantity),
              offerUrl: o.url ?? null,
              isRisky: o.isRisky ?? false,
            };
            if (o.shopVariantId && o.shopDomain) {
              route = { kind: "shop_mcp", detail: `${o.retailer} sells through Shopify — approving creates a real checkout for this exact item through Shopify's free Shop connection. You pay on the store's own checkout page (Shop Pay, card or wallet); Shop Pay sign-in happens on that page, in your own Shop account — Owlget never signs in as you.`, ucpVersion: "2026-08-25", paymentHandlers: [] };
            } else if (o.url) {
              let host = "";
              try { host = new URL(o.url).hostname; } catch { host = ""; }
              const profile = host ? await discoverUcp(host) : null;
              if (profile?.supported) {
                route = { kind: "ucp", detail: `${o.retailer} publishes a UCP agent profile (version ${profile.version ?? "unknown"}) — approving tries the store's own agent checkout first, with the product page as the fallback. You pay on the store's page.`, ucpVersion: profile.version, paymentHandlers: profile.paymentHandlers };
              } else {
                route = { kind: "browser_agent", detail: `${o.retailer} has no agent checkout — approving prepares a free browser-agent package (Stagehand / browser-use, your own free AI key) that fills the basket and stops at sign-in, CAPTCHA and payment, plus the product page to finish by hand.`, ucpVersion: null, paymentHandlers: [] };
              }
            }
          }
        } catch { /* quote stays ineligible — the report itself still shows */ }
      }
      const steps = [
        { key: "understand", state: "done" as const, detail: `${quantity > 1 ? `${quantity} × ` : ""}${product}${budgetCents != null ? ` · budget ${fmtEur(budgetCents, lang)}` : ""}` },
        { key: "search_web", state: webCount > 0 ? ("done" as const) : ("skipped" as const), detail: webCount > 0 ? `${webCount} offer${webCount === 1 ? "" : "s"} from retailer pages` : "No priced retailer offers this time" },
        { key: "search_shop", state: shopCount > 0 ? ("done" as const) : ("skipped" as const), detail: shopCount > 0 ? `${shopCount} offer${shopCount === 1 ? "" : "s"} from Shopify stores (free Shop catalog)` : "No matching Shopify-store offers" },
        { key: "compare", state: deal.offers.length > 0 ? ("done" as const) : ("skipped" as const), detail: deal.offers.length > 0 ? `${deal.offers.length} offers compared by true total (price + delivery)` : "Nothing to compare yet" },
        { key: "negotiate", state: deal.negotiationDraft ? ("done" as const) : ("skipped" as const), detail: deal.negotiationDraft ? "Negotiation draft written for the best offer — editable, never sent without you" : "No draft (no priced offer to negotiate on)" },
        { key: "prepare", state: quote.eligible ? ("done" as const) : ("skipped" as const), detail: quote.eligible ? `Buy prepared: ${quantity > 1 ? `${quantity} × ` : ""}${quote.productTitle} at ${quote.retailer ?? ""}` : "No buyable offer to prepare" },
      ];
      return {
        parsed: { product, budgetCents, quantity },
        deal,
        steps,
        quote,
        route,
        limits: [
          "Owlget never takes payment itself — you always confirm and pay on the store's own checkout page.",
          "One-tap Shop Pay needs your own Shop sign-in inside the checkout; Owlget cannot sign in as you.",
          "Stores without an agent checkout get the browser-agent package: it stops at sign-in, CAPTCHA and payment — you confirm only those.",
          "Totals are the stores' live figures at search time; the checkout shows the store's final total before you pay.",
        ],
      };
    },
  }),

  prepareAgentCheckout: defineAction({
    privileged: [privileged.readEnv],
    description: "The one approval of the one-prompt agent: re-picks the verified offer server-side, marks the deal Pending payment, and prepares the deepest FREE checkout that exists for it — a real checkout via Shopify's Shop MCP (or the store's own UCP endpoint), a UCP-profile handoff, or a Stagehand/browser-use handoff package for the user's own machine. Charges NOTHING and files NOTHING: confirmDealBought files the purchase only after the user confirms they paid on the store's page.",
    request: z.object({ sessionToken: optSessionToken, dealId: z.number().int().positive(), offerUrl: z.string().max(2000).optional(), quantity: z.number().int().min(1).max(10).optional() }),
    response: z.object({
      route: z.enum(["shop_mcp", "ucp", "browser_agent"]),
      quantity: z.number(),
      retailer: z.string(),
      productTitle: z.string(),
      totalCents: z.number(),
      deliveryAtCheckout: z.boolean(),
      checkoutUrl: z.string(),
      checkoutTotalCents: z.number().nullable(),
      checkoutCurrency: z.string().nullable(),
      status: z.literal("pending_payment"),
      note: z.string(),
      ucp: z.object({
        supported: z.boolean(),
        version: z.string().nullable(),
        capabilities: z.array(z.string()),
        paymentHandlers: z.array(z.string()),
        mcpEndpoint: z.string().nullable(),
      }).nullable(),
      handoff: z.object({
        startUrl: z.string(),
        task: z.string(),
        stopRules: z.array(z.string()),
        stagehandTs: z.string(),
        browserUsePy: z.string(),
        workerJob: z.string(),
        workerCommand: z.string(),
      }).nullable(),
    }),
    async handler(ctx, args) {
      const { deal, offers } = await loadDealForBuy(ctx, (args as { sessionToken?: string }).sessionToken, args.dealId);
      if (deal.status === "bought") throw new Error("This deal is already bought and filed in your products.");
      const pick = pickBuyOffer(offers, deal.query, args.offerUrl);
      if (!pick) throw new Error(args.offerUrl ? "That offer is no longer available to buy — refresh the deal and approve a current offer. Owlget will not switch you to a different seller." : BUY_BLOCK_MESSAGES[buyBlockReason(offers, deal.query)]);
      const o = pick.offer;
      const quantity = args.quantity ?? 1;
      const totalCents = quantityTotalCents(o.priceCents, o.deliveryCents, quantity);
      const title = o.title?.trim() ? o.title.trim() : (nameFromOfferUrl(o.url) ?? cleanDealTitle(deal.query));
      // Repeat-reuse: a double-tap / retry / concurrent call for the
      // same deal+offer+quantity+total must NOT create a second
      // Shop/UCP checkout. The prepared response is stored on the
      // deal and reused for 2 hours (checkout links can expire);
      // an atomic compare-and-swap claim means only one concurrent
      // caller creates, the rest poll for and return that checkout.
      const checkoutKey = `${o.url ?? o.retailer}|${quantity}|${totalCents}`;
      const db0 = ctx.db<typeof schema>();
      const readPrepared = async () => (await db0.select().from(schema.dealRequests).where(eq(schema.dealRequests.id, deal.id)))[0] ?? null;
      const freshReady = (row: typeof deal | null) => {
        if (!row || row.preparedCheckoutState !== "ready" || row.preparedCheckoutKey !== checkoutKey || !row.preparedCheckoutJson || !row.preparedCheckoutAt) return null;
        if (Date.now() - Date.parse(row.preparedCheckoutAt) > 2 * 3600 * 1000) return null;
        try {
          const parsed = JSON.parse(row.preparedCheckoutJson) as { response?: Record<string, unknown> };
          const r = parsed.response;
          if (r && typeof r.checkoutUrl === "string" && isPublicHttpsUrl(r.checkoutUrl)) return r;
        } catch { /* corrupt stored checkout: recreate below */ }
        return null;
      };
      let claimedCheckout = false;
      for (let attempt = 0; attempt < 3 && !claimedCheckout; attempt++) {
        const row = await readPrepared();
        const ready = freshReady(row);
        if (ready) {
          await db0.update(schema.dealRequests).set({ status: "approved", approvedOfferUrl: pick.offer.url ?? null }).where(eq(schema.dealRequests.id, deal.id));
          ctx.invalidateQueries();
          return ready as never;
        }
        const pendingFresh = row?.preparedCheckoutState === "pending" && row.preparedCheckoutKey === checkoutKey
          && row.preparedCheckoutAt != null && Date.now() - Date.parse(row.preparedCheckoutAt) < 3 * 60 * 1000;
        if (pendingFresh) {
          for (let i = 0; i < 40; i++) {
            await new Promise((r) => setTimeout(r, 500));
            const polled = freshReady(await readPrepared());
            if (polled) return polled as never;
          }
          throw new Error("Your checkout is already being prepared — tap again in a moment and Owlget will open that same checkout.");
        }
        const casWhere = row?.preparedCheckoutJson == null
          ? and(eq(schema.dealRequests.id, deal.id), isNull(schema.dealRequests.preparedCheckoutJson))
          : and(eq(schema.dealRequests.id, deal.id), eq(schema.dealRequests.preparedCheckoutJson, row.preparedCheckoutJson));
        const claimed = await db0.update(schema.dealRequests).set({
          preparedCheckoutKey: checkoutKey, preparedCheckoutState: "pending",
          preparedCheckoutJson: JSON.stringify({ key: checkoutKey, pending: true }),
          preparedCheckoutAt: new Date().toISOString(),
        }).where(casWhere).returning({ id: schema.dealRequests.id });
        claimedCheckout = claimed.length > 0;
      }
      if (!claimedCheckout) throw new Error("Your checkout is already being prepared — tap again in a moment and Owlget will open that same checkout.");
      let preparedResult: Record<string, unknown>;
      try {
        preparedResult = await (async (): Promise<Record<string, unknown>> => {
      const prof = await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken));
      // 1) A real agent checkout: the pick's own catalog variant,
      // or the same product page resolved through the catalog.
      let variantId = o.shopVariantId ?? null;
      let shopDomain = o.shopDomain ?? null;
      if (!variantId && o.url) {
        const hits = await shopLookupHits(o.url, prof.country);
        const hit = hits.find((h) => h.available && shopHitMatches(h, title));
        if (hit) {
          variantId = hit.variantId;
          shopDomain = hit.shopDomain;
        }
      }
      let checkout: ShopCheckout | null = null;
      let viaStoreUcp = false;
      if (variantId && shopDomain) {
        checkout = await shopCreateCheckout(SHOP_MCP_ENDPOINT, shopDomain, variantId, quantity);
      }
      // 2) The store's own UCP endpoint, when it publishes one.
      let profile: UcpProfile | null = null;
      if (!checkout && o.url) {
        let host = "";
        try { host = new URL(o.url).hostname; } catch { host = ""; }
        if (host) {
          profile = await discoverUcp(host);
          if (profile.supported && profile.mcpEndpoint) {
            checkout = await ucpStoreCheckout(profile, title, quantity);
            viaStoreUcp = checkout != null;
          }
        }
      }
      // The approval lands exactly like buyDealForMe: Pending
      // payment, nothing filed, nothing charged.
      const db = ctx.db<typeof schema>();
      await db.update(schema.dealRequests).set({ status: "approved", approvedOfferUrl: pick.offer.url ?? null }).where(eq(schema.dealRequests.id, deal.id));
      ctx.invalidateQueries();
      const ucpOut = profile
        ? { supported: profile.supported, version: profile.version, capabilities: profile.capabilities, paymentHandlers: profile.paymentHandlers, mcpEndpoint: profile.mcpEndpoint }
        : checkout
          ? { supported: true, version: checkout.ucpVersion, capabilities: ["dev.ucp.shopping.checkout"], paymentHandlers: checkout.paymentHandlers, mcpEndpoint: null }
          : null;
      if (checkout) {
        return {
          // Label the route that actually created the checkout: a
          // store-UCP checkout is not a Shopify checkout.
          route: viaStoreUcp ? ("ucp" as const) : ("shop_mcp" as const),
          retailer: o.retailer,
          productTitle: title,
          quantity,
          totalCents,
          deliveryAtCheckout: pick.deliveryAtCheckout,
          checkoutUrl: checkout.continueUrl,
          checkoutTotalCents: checkout.totalCents,
          checkoutCurrency: checkout.currency,
          status: "pending_payment" as const,
          note: viaStoreUcp
            ? "Checkout created on the store's own UCP agent endpoint — the open protocol this store publishes. You pay on the store's checkout page it opens; Owlget never sees your card details."
            : "Checkout created through Shopify's free Shop connection (mcp.shop.com) — no key, no cost. You pay on the store's own checkout page it opens (Shop Pay, card or wallet as the store offers — Shop Pay sign-in happens on that page, in your own Shop account; Owlget cannot sign in as you and never sees your card details).",
          ucp: ucpOut,
          handoff: null,
        };
      }
      if (profile?.supported) {
        return {
          route: "ucp" as const,
          retailer: o.retailer,
          productTitle: title,
          quantity,
          totalCents,
          deliveryAtCheckout: pick.deliveryAtCheckout,
          checkoutUrl: checkoutDeepLink(o, quantity),
          checkoutTotalCents: null,
          checkoutCurrency: null,
          status: "pending_payment" as const,
          note: `${o.retailer} publishes a UCP agent profile, but Owlget couldn't open an agent checkout for this exact item automatically — so the handoff is the exact product page. You pay on the store's page; nothing is charged here.`,
          ucp: ucpOut,
          handoff: null,
        };
      }
      // 3) No agent checkout exists for this store: the free
      // browser-agent package for the user's own machine, plus the
      // exact product page as the manual path.
      return {
        route: "browser_agent" as const,
        retailer: o.retailer,
        productTitle: title,
        quantity,
          totalCents,
        deliveryAtCheckout: pick.deliveryAtCheckout,
        checkoutUrl: checkoutDeepLink(o, quantity),
        checkoutTotalCents: null,
        checkoutCurrency: null,
        status: "pending_payment" as const,
        note: `${o.retailer} offers no agent checkout, so Owlget prepared the free browser-agent package below: run it on your computer (Stagehand or browser-use + your own free Gemini/Groq key) and it fills the basket and stops at sign-in, CAPTCHA and payment — you confirm only those. Or simply open the product page and check out as usual.`,
        ucp: ucpOut,
        handoff: browserAgentHandoff(o, totalCents, pick.deliveryAtCheckout, quantity),
      };
        })();
      } catch (e) {
        // Release the claim so a genuine retry can prepare anew.
        await db0.update(schema.dealRequests).set({ preparedCheckoutKey: null, preparedCheckoutState: null, preparedCheckoutJson: null, preparedCheckoutAt: null })
          .where(and(eq(schema.dealRequests.id, deal.id), eq(schema.dealRequests.preparedCheckoutKey, checkoutKey), eq(schema.dealRequests.preparedCheckoutState, "pending")));
        throw e;
      }
      await db0.update(schema.dealRequests).set({
        preparedCheckoutState: "ready",
        preparedCheckoutJson: JSON.stringify({ key: checkoutKey, response: preparedResult }),
        preparedCheckoutAt: new Date().toISOString(),
      }).where(and(eq(schema.dealRequests.id, deal.id), eq(schema.dealRequests.preparedCheckoutKey, checkoutKey), eq(schema.dealRequests.preparedCheckoutState, "pending")));
      return preparedResult as never;
    },
  }),

  // ---------------------------------------------------------- Autopilot feed
  // The autopilot status feed: what Owlget has been doing on its own
  // (searches compared, negotiations moving, price-protection drops,
  // sales recorded, warranties coming up) plus the live alert counts
  // (wishlist price alerts at target, protection drops waiting).
  // Everything is derived from the user's real rows — nothing staged.
  getAutopilotFeed: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns the autopilot status feed: recent automatic activity (deal searches, negotiations, price-protection drops, sales, upcoming warranties) and alert counts, all derived from the user's real data.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      autopilotOn: z.boolean(),
      events: z.array(z.object({ kind: z.string(), name: z.string(), amountCents: z.number().nullable(), status: z.string().nullable(), at: z.string() })),
      alerts: z.object({ priceAlerts: z.number(), protectionDrops: z.number(), activeListings: z.number(), watching: z.number() }),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      const profileRaw = await getSettingValue(ctx, scope.profileKey);
      let autopilotOn = true;
      if (profileRaw) {
        try {
          const p = JSON.parse(profileRaw) as { autopilot?: boolean };
          if (p.autopilot === false) autopilotOn = false;
        } catch { /* default on */ }
      }
      const events: { kind: string; name: string; amountCents: number | null; status: string | null; at: string }[] = [];
      const deals = await db.select().from(schema.dealRequests).where(inArray(schema.dealRequests.userId, scope.visible)).orderBy(desc(schema.dealRequests.id)).limit(5);
      for (const d of deals) events.push({ kind: "deal", name: cleanDealTitle(d.query), amountCents: d.bestPriceCents ?? null, status: d.status, at: d.createdAt.toISOString() });
      const negs = await db.select().from(schema.negotiations).where(inArray(schema.negotiations.userId, scope.visible)).orderBy(desc(schema.negotiations.id)).limit(4);
      for (const n of negs) events.push({ kind: "negotiation", name: `${n.retailer} · ${cleanDealTitle(n.productName)}`, amountCents: n.sellerOfferCents ?? n.openingCents ?? null, status: n.status, at: n.updatedAt.toISOString() });
      const owned = await db.select().from(schema.ownedItems).where(inArray(schema.ownedItems.userId, scope.visible)).orderBy(desc(schema.ownedItems.id)).limit(30);
      let protectionDrops = 0;
      let watching = 0;
      const soon = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
      const todayS = new Date().toISOString().slice(0, 10);
      for (const o of owned) {
        if (o.protectionStatus === "watching") watching++;
        if (o.protectionStatus === "drop_found") {
          protectionDrops++;
          events.push({ kind: "protection_drop", name: exactProductName(o.name), amountCents: o.protectionBestCents != null ? Math.max(0, o.pricePaidCents - o.protectionBestCents) : null, status: "drop_found", at: (o.protectionCheckedAt ?? o.createdAt).toISOString() });
        }
        if (o.warrantyEndDate && o.warrantyEndDate >= todayS && o.warrantyEndDate <= soon) {
          events.push({ kind: "warranty", name: exactProductName(o.name), amountCents: null, status: o.warrantyEndDate, at: o.createdAt.toISOString() });
        }
      }
      const soldListings = await db.select().from(schema.listings).where(and(inArray(schema.listings.userId, scope.visible), eq(schema.listings.status, "sold"))).orderBy(desc(schema.listings.id)).limit(3);
      for (const l of soldListings) events.push({ kind: "sold", name: l.title, amountCents: l.soldPriceCents ?? null, status: l.soldPlatform ?? null, at: l.createdAt.toISOString() });
      const wish = await db.select().from(schema.wishlistItems).where(inArray(schema.wishlistItems.userId, scope.visible));
      const priceAlerts = wish.filter((w) => w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents).length;
      const activeListingsRows = await db.select({ id: schema.listings.id }).from(schema.listings).where(and(inArray(schema.listings.userId, scope.visible), eq(schema.listings.status, "live")));
      events.sort((a, b) => b.at.localeCompare(a.at));
      // Never double-report the same thing: two draft negotiations for
      // the same product at the same seller (e.g. the user asked
      // twice) collapse into the newest one, and identical lines from
      // any source dedupe by kind+name+status.
      const seenEv = new Set<string>();
      const deduped = events.filter((e) => {
        const k = `${e.kind}|${e.name}|${e.status ?? ""}`;
        if (seenEv.has(k)) return false;
        seenEv.add(k);
        return true;
      });
      return {
        autopilotOn,
        events: deduped.slice(0, 8),
        alerts: { priceAlerts, protectionDrops, activeListings: activeListingsRows.length, watching },
      };
    },
  }),


  getRoadmapState: defineAction({
    privileged: [privileged.readEnv],
    description: "Returns Omar's private business roadmap checklist state (ticked item ids), stored in settings. Private owner tool, not public marketing. Owner-gated: a signed-in non-owner account gets an empty state.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ checked: z.array(z.string()) }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      if (scope.user && !scope.isOwner) return { checked: [] };
      const raw = await getSettingValue(ctx, "roadmap_json");
      if (!raw) return { checked: [] };
      try { const parsed = JSON.parse(raw) as { checked?: unknown }; return { checked: Array.isArray(parsed.checked) ? parsed.checked.filter((x): x is string => typeof x === "string") : [] }; } catch { return { checked: [] }; }
    },
  }),

  saveRoadmapState: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves the roadmap checklist state (ticked item ids). Owner-gated: only the Owlget owner account can change it.",
    request: z.object({ checked: z.array(z.string().max(80)).max(200), sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => { await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken); await setSettingValue(ctx, "roadmap_json", JSON.stringify({ checked: args.checked })); ctx.invalidateQueries(); return { ok: true as const }; },
  }),

  getFxRates: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns daily exchange rates (EUR base) from the free frankfurter.app service (ECB reference rates), cached on the server for 24h, so the client can display every price in the user's chosen currency while keeping the original EUR source price visible.",
    request: z.object({}),
    response: z.object({
      base: z.string(),
      date: z.string().nullable(),
      rates: z.record(z.string(), z.number()),
    }),
    async handler(ctx) {
      const cachedRaw = await getSettingValue(ctx, "fx_cache_json");
      let cached: { date: string; rates: Record<string, number>; fetchedAt: number } | null = null;
      if (cachedRaw) { try { cached = JSON.parse(cachedRaw) as { date: string; rates: Record<string, number>; fetchedAt: number }; } catch { cached = null; } }
      if (cached && Date.now() - cached.fetchedAt < 24 * 3600 * 1000) {
        return { base: "EUR", date: cached.date, rates: cached.rates };
      }
      try {
        const res = await fetch("https://api.frankfurter.app/latest?from=EUR&to=CHF,PLN,GBP,USD,TRY,AED,SAR,EGP,SEK,DKK,CZK,HUF,RON");
        if (!res.ok) throw new Error("fx fetch failed");
        const data = (await res.json()) as { date?: string; rates?: Record<string, number> };
        const rates: Record<string, number> = { EUR: 1, ...(data.rates ?? {}) };
        // ECB/frankfurter does not publish AED, SAR or EGP — fill those
        // from the free open.er-api.com mirror so every selectable
        // currency converts honestly instead of silently using 1.0.
        if (rates.AED == null || rates.SAR == null || rates.EGP == null) {
          try {
            const alt = await fetch("https://open.er-api.com/v6/latest/EUR");
            if (alt.ok) {
              const altData = (await alt.json()) as { rates?: Record<string, number> };
              for (const code of ["AED", "SAR", "EGP", "USD", "GBP", "CHF", "PLN", "TRY"]) {
                if (rates[code] == null && altData.rates?.[code] != null) rates[code] = altData.rates[code]!;
              }
            }
          } catch { /* keep ECB-only rates */ }
        }
        const date = data.date ?? new Date().toISOString().slice(0, 10);
        await setSettingValue(ctx, "fx_cache_json", JSON.stringify({ date, rates, fetchedAt: Date.now() }));
        return { base: "EUR", date, rates };
      } catch {
        if (cached) return { base: "EUR", date: cached.date, rates: cached.rates };
        return { base: "EUR", date: null, rates: { EUR: 1 } };
      }
    },
  }),

  // ---------- AI connections ----------
  getAiConnections: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the status of Owlget's free AI provider connections (Cartesia + ElevenLabs + Gemini — the locked voice chain; Gemini also brain + scanning; Groq; Tavily; OpenRouter; Cloudflare): whether a key is saved (masked, never the full key), the last connection-test result, and local usage counters (including daily Gemini voice generations) against the free allowances. Masks/usage/test detail are owner-only; other accounts see connected/not only.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      providers: z.array(
        z.object({
          id: z.string(),
          connected: z.boolean(),
          source: z.string(),
          masked: z.string().nullable(),
          lastTestOk: z.boolean().nullable(),
          lastTestMessage: z.string().nullable(),
        }),
      ),
      usage: z.object({
        chatRequests: z.number(),
        searches: z.number(),
        voiceChars: z.number(),
        voiceGenerations: z.number(),
        cartesiaChars: z.number(),
        elevenChars: z.number(),
        transcriptionMinutes: z.number(),
        dayChatRequests: z.number(),
        daySearches: z.number(),
        dayVoiceGenerations: z.number(),
      }),
      limits: z.object({
        chatRequests: z.number(),
        searches: z.number(),
        voiceChars: z.number(),
        voiceGenerations: z.number(),
        voiceGenerationsDaily: z.number(),
        cartesiaChars: z.number(),
        elevenChars: z.number(),
        transcriptionMinutes: z.number(),
      }),
      // The last recorded search-provider failure (Tavily auth/quota/
      // outage), or null when searches are healthy. Provider failures
      // are never swallowed silently — they land here for Admin.
      searchProviderNote: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const usage = scope.isOwner ? await getAiUsage(ctx) : { chatRequests: 0, searches: 0, voiceChars: 0, voiceGenerations: 0, cartesiaChars: 0, elevenChars: 0, transcriptionSeconds: 0, dayChatRequests: 0, daySearches: 0, dayVoiceGenerations: 0 };
      const providers = [];
      for (const id of AI_PROVIDER_IDS) {
        const key = await getAiKey(ctx, id);
        let lastTestOk: boolean | null = null;
        let lastTestMessage: string | null = null;
        const rawTest = await getSettingValue(ctx, `ai_test_${id}`);
        if (rawTest) {
          try {
            const t = JSON.parse(rawTest) as { ok?: unknown; message?: unknown };
            lastTestOk = typeof t.ok === "boolean" ? t.ok : null;
            lastTestMessage = typeof t.message === "string" ? t.message : null;
          } catch {
            // ignore malformed test record
          }
        }
        providers.push({
          id,
          connected: key != null,
          source: (await envAiKey(ctx, id)) ? "env" : key ? "saved" : "none",
          masked: scope.isOwner ? maskSecret(key) : null,
          lastTestOk: scope.isOwner ? lastTestOk : null,
          lastTestMessage: scope.isOwner ? lastTestMessage : null,
        });
      }
      return {
        providers,
        usage: {
          chatRequests: usage.chatRequests,
          searches: usage.searches,
          voiceChars: usage.voiceChars,
          voiceGenerations: usage.voiceGenerations,
          cartesiaChars: usage.cartesiaChars,
          elevenChars: usage.elevenChars,
          transcriptionMinutes: Math.round((usage.transcriptionSeconds / 60) * 10) / 10,
          dayChatRequests: usage.dayChatRequests,
          daySearches: usage.daySearches,
          dayVoiceGenerations: usage.dayVoiceGenerations,
        },
        limits: {
          chatRequests: AI_LIMITS.chatRequests,
          searches: AI_LIMITS.searches,
          voiceChars: AI_LIMITS.voiceChars,
          voiceGenerations: AI_LIMITS.voiceGenerations,
          voiceGenerationsDaily: AI_DAILY_CAPS.voiceGenerations,
          cartesiaChars: 20000,
          elevenChars: 10000,
          transcriptionMinutes: AI_LIMITS.transcriptionMinutes,
        },
        searchProviderNote: scope.isOwner ? await readSearchProviderNote(ctx) : null,
      };
    },
  }),

  saveAiKey: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Saves one free AI provider API key on the server (never returned to the client in full) so Owlget can use that provider.",
    request: z.object({ sessionToken: optSessionToken,
      provider: z.enum(["gemini", "google_tts", "groq", "tavily", "cartesia", "elevenlabs", "cloudflare", "openrouter"]),
      apiKey: z.string().trim().min(8).max(400),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await setSettingValue(ctx, `ai_key_${args.provider}`, args.apiKey.trim());
      await deleteSettingValue(ctx, `ai_test_${args.provider}`);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeAiKey: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes one saved AI provider API key; that feature falls back to the built-in behaviour.",
    request: z.object({ sessionToken: optSessionToken,
      provider: z.enum(["gemini", "google_tts", "groq", "tavily", "cartesia", "elevenlabs", "cloudflare", "openrouter"]),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await deleteSettingValue(ctx, `ai_key_${args.provider}`);
      await deleteSettingValue(ctx, `ai_test_${args.provider}`);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  testAiConnection: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Tests one saved AI provider key with a tiny real request to that provider and reports plain-language success or failure. Never returns or logs the key.",
    request: z.object({ sessionToken: optSessionToken,
      provider: z.enum(["gemini", "google_tts", "groq", "tavily", "cartesia", "elevenlabs", "cloudflare", "openrouter"]),
    }),
    response: z.object({ ok: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      const ownerScope = await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const key = await getAiKey(ctx, args.provider);
      const { lang } = await profileLocale(ctx, ownerScope.profileKey);
      const finish = async (ok: boolean, message: string) => {
        await setSettingValue(
          ctx,
          `ai_test_${args.provider}`,
          JSON.stringify({ ok, message, at: new Date().toISOString() }),
        );
        ctx.invalidateQueries();
        return { ok, message };
      };
      if (!key) return finish(false, srv(lang, "test.noKey"));
      try {
        if (args.provider === "gemini") {
          const res = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash",
            { headers: { "x-goog-api-key": key } },
          );
          if (res.ok) return finish(true, srv(lang, "test.geminiOk"));
          if (res.status === 400 || res.status === 401 || res.status === 403)
            return finish(false, srv(lang, "test.geminiBad"));
          return finish(false, srv(lang, "test.geminiErr", { status: String(res.status) }));
        }
        if (args.provider === "google_tts") {
          const res = await fetch(
            "https://texttospeech.googleapis.com/v1/voices?languageCode=en-GB",
            { headers: { "x-goog-api-key": key } },
          );
          if (res.ok) return finish(true, srv(lang, "test.chirpOk"));
          if (res.status === 400 || res.status === 401 || res.status === 403)
            return finish(false, srv(lang, "test.chirpBad"));
          return finish(false, srv(lang, "test.chirpErr", { status: String(res.status) }));
        }
        if (args.provider === "groq") {
          const res = await fetch("https://api.groq.com/openai/v1/models", {
            headers: { Authorization: `Bearer ${key}` },
          });
          if (res.ok) return finish(true, srv(lang, "test.groqOk"));
          if (res.status === 401 || res.status === 403)
            return finish(false, srv(lang, "test.groqBad"));
          return finish(false, srv(lang, "test.groqErr", { status: String(res.status) }));
        }
        if (args.provider === "cartesia") {
          const res = await fetch("https://api.cartesia.ai/voices", { headers: { "X-API-Key": key, "Cartesia-Version": "2025-04-16" } });
          if (res.status === 401 || res.status === 403) return finish(false, "Cartesia rejected this key. Copy the whole key from your Cartesia dashboard (API Keys) and try again.");
          if (!res.ok) return finish(false, `Cartesia didn't answer just now (error ${res.status}). Your key is saved — try the test again in a minute.`);
          // The account endpoint answering is NOT proof the voice
          // works — synthesize one tiny word with the exact call the
          // live voice uses, so a "Connected" result means speech
          // really plays. (A key can list voices yet fail TTS, e.g.
          // no TTS permission or an unavailable voice/model.)
          try {
            await cartesiaTts(key, "Hi", "en");
            return finish(true, "Connected — Cartesia answered and generated a test voice clip. Owlget's instant voice will use Cartesia Sonic first: fastest, most natural, ChatGPT-like. No device voice is ever used.");
          } catch (e) {
            const msg = e instanceof Error ? e.message : "";
            return finish(false, `Cartesia key connects, but voice generation failed${msg ? ` (${msg})` : ""}. Check the key has text-to-speech access and your plan includes the Sonic model, then test again — until this passes, spoken replies fall back to the next voice.`);
          }
        }
        if (args.provider === "elevenlabs") {
          const res = await fetch("https://api.elevenlabs.io/v1/user", { headers: { "xi-api-key": key } });
          if (res.status === 401 || res.status === 403) return finish(false, "ElevenLabs rejected this key. Copy the whole key from your ElevenLabs profile (API Keys) and try again.");
          if (!res.ok) return finish(false, `ElevenLabs didn't answer just now (error ${res.status}). Your key is saved — try again in a minute.`);
          try {
            await elevenLabsTts(key, "Hi");
            return finish(true, "Connected — ElevenLabs answered and generated a test voice clip. Owlget will use ElevenLabs as its premium voice when Cartesia is not connected.");
          } catch (e) {
            const msg = e instanceof Error ? e.message : "";
            if (msg.includes("402")) return finish(false, "ElevenLabs key connects, but the account is out of credits (402 Payment Required) — voice generation is billed per character, so add credits or a plan in ElevenLabs, then test again. Until this passes, spoken replies fall back to the next voice.");
            return finish(false, `ElevenLabs key connects, but voice generation failed${msg ? ` (${msg})` : ""}. Check the key has text-to-speech permission, then test again — until this passes, spoken replies fall back to the next voice.`);
          }
        }
        if (args.provider === "openrouter") {
          // Real test: the key must read its own account info AND the
          // live free-model list must contain at least one :free
          // model — that list is what the router chain runs on.
          const res = await fetch("https://openrouter.ai/api/v1/auth/key", {
            headers: { Authorization: `Bearer ${key}` },
          });
          if (res.status === 401 || res.status === 403)
            return finish(false, "OpenRouter rejected this key. Copy the whole key from openrouter.ai (Keys) and try again.");
          if (!res.ok) return finish(false, `OpenRouter didn't answer just now (error ${res.status}). Your key is saved — try the test again in a minute.`);
          try {
            const ids = await openRouterFreeModelIds(key);
            return finish(true, `Connected — OpenRouter answered and currently lists ${ids.length} free models. Owlget reads that list live (never a hardcoded model) and uses OpenRouter :free as the third brain in the fallback chain, after Gemini and Groq.`);
          } catch {
            return finish(false, "OpenRouter key connects, but its live model list could not be read just now — try the test again in a minute.");
          }
        }
        if (args.provider === "cloudflare") {
          // Real test now: resolve the credentials (env pair or the
          // saved "accountId:apiToken") and run one tiny Workers AI
          // call — the same call the router chain's backup brain uses.
          const creds = await cloudflareCreds(ctx);
          if (!creds) return finish(false, "Paste your Cloudflare details as accountId:apiToken, or set CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN on the server.");
          try {
            await cloudflareText(ctx, creds, "Reply with exactly this word: ok");
            return finish(true, "Connected — Cloudflare Workers AI answered a real test call. It is the backup brain (last in the fallback chain) and can also generate avatars.");
          } catch (e) {
            const msg = e instanceof Error ? e.message : "";
            if (msg.includes("401") || msg.includes("403")) return finish(false, "Cloudflare rejected these credentials. Check the Account ID and that the API token has Workers AI access, then test again.");
            return finish(false, `Cloudflare credentials are saved, but the test call failed${msg ? ` (${msg})` : ""}. Check the token has Workers AI access, then test again.`);
          }
        }
        // tavily — one tiny basic search (uses 1 of the 1,000 free
        // credits). The key travels in the Authorization: Bearer
        // header ONLY — the old api_key-in-body form is rejected by
        // Tavily, which is what silently killed every live search.
        const res = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            query: "headphones price",
            search_depth: "basic",
            max_results: 1,
            include_answer: false,
          }),
        });
        if (res.ok) {
          tavilyKeyRejected = false;
          await bumpAiUsage(ctx, { searches: 1 });
          await recordSearchProviderError(ctx, null);
          return finish(true, srv(lang, "test.tavilyOk"));
        }
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          // The key itself is bad/exhausted — but searches must not
          // die with it: verify the keyless fallback actually works
          // and say exactly that.
          tavilyKeyRejected = true;
          await recordSearchProviderError(ctx, `Tavily rejected the saved key (HTTP ${res.status}) — searches are running in Tavily keyless mode until a valid key is saved.`);
          try {
            const k = await fetch("https://api.tavily.com/search", {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Tavily-Access-Mode": "keyless" },
              body: JSON.stringify({ query: "headphones price", search_depth: "basic", max_results: 1, include_answer: false }),
            });
            if (k.ok) {
              await bumpAiUsage(ctx, { searches: 1 });
              return finish(false, `${srv(lang, "test.tavilyBad")} ${srv(lang, "test.tavilyKeyless")}`);
            }
          } catch { /* keyless probe failed too — plain bad-key message */ }
          return finish(false, srv(lang, "test.tavilyBad"));
        }
        return finish(false, srv(lang, "test.tavilyErr", { status: String(res.status) }));
      } catch {
        return finish(false, srv(lang, "test.network"));
      }
    },
  }),

  synthesizeSpeech: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Speaks one short Owlget reply sentence in Owlget's ONE locked voice. The voice chain has exactly three providers, each with ONE fixed voice ID — Cartesia (locked) → ElevenLabs (locked) → Gemini Flash TTS (locked voice Sulafat, same free Gemini key as the chat brain — no Google Cloud billing); Google Chirp is not part of the voice chain at all. The session's voice is pinned DETERMINISTICALLY by that priority BEFORE the first attempt and persisted server-side (voiceSession), never chosen by whoever happens to answer first, so a flaky primary can never hand a conversation to a different persona. Only the pinned provider+voice is ever attempted for the session: any failure (timeout, abort, 402, any error) retries the SAME provider + SAME voice ID once and then returns silence — the voice never switches provider or persona mid-session for any reason and never falls back to the device/system voice. The pin and every attempt are written to the voice log (provider + voice ID) for Admin. Caches by provider+text+language+speed and tracks daily Gemini voice generations.",
    request: z.object({
      text: z.string().trim().min(1).max(600),
      language: z.string().trim().max(10).default("en-GB"),
      rate: z.number().min(0.7).max(1.4).default(1),
      // The conversation's voice-session id (client-generated per
      // chat). Optional for older clients; without it each call is
      // its own session and the priority order applies per call.
      voiceSession: z.string().trim().max(80).optional(),
    }),
    response: z.object({
      audioBase64: z.string().nullable(),
      mimeType: z.string(),
      provider: z.string(),
      voiceId: z.string(),
      cached: z.boolean(),
      note: z.string().nullable(),
    }),
    async handler(ctx, args) {
      rateLimit("tts", 40, 60_000, ((args as { sessionToken?: string }).sessionToken ?? "anon").slice(-12));
      const uiLang = normLang(args.language);
      const languageCode = LANG_LOCALE[uiLang];
      const rate = args.rate ?? 1;
      const session = args.voiceSession?.trim() ? args.voiceSession.trim() : null;
      const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);
      const voiceIdFor = (p: VoiceProviderId): string => LOCKED_VOICE_IDS[p];
      // The session's pin, if one already exists (memory or the
      // persisted server-side pin store). Read BEFORE anything is
      // attempted: a pinned session can only ever be served by its
      // pinned provider + voice ID.
      const pin = session ? await getVoicePin(ctx, session) : null;
      const lockedProvider: VoiceProviderId | null = pin?.provider ?? null;
      // Set once the session's voice is pinned (below); failure
      // responses report the pinned provider + voice ID.
      let chosenProvider: VoiceProviderId | null = lockedProvider;
      const fallback = (note: string) => ({
        audioBase64: null,
        mimeType: "audio/mpeg",
        provider: chosenProvider ?? "none",
        voiceId: chosenProvider ? voiceIdFor(chosenProvider) : "",
        cached: false,
        note,
      });
      // Key lookups run in parallel — sequential round-trips here
      // directly delayed the first spoken word. The voice chain has
      // exactly three providers; no other key is even read here.
      const [cartesiaKey, elevenKey, geminiKey] = await Promise.all([
        getAiKey(ctx, "cartesia"),
        getAiKey(ctx, "elevenlabs"),
        getAiKey(ctx, "gemini"),
      ]);
      if (!cartesiaKey && !elevenKey && !geminiKey) {
        return fallback(VOICE_FAIL_NOTE[uiLang]("noKey"));
      }
      const usage = await getAiUsage(ctx);
      // THE PIN, deterministic and BEFORE the first attempt: a new
      // session's voice is the highest-priority CONNECTED provider —
      // Cartesia, then ElevenLabs, then Gemini — chosen by priority,
      // NOT by whoever happens to answer first, and persisted
      // server-side before any provider is called. From then on the
      // pin rules the whole session: if the pinned provider fails
      // (timeout, abort, 402, any error), the SAME provider + SAME
      // voice ID is retried once and then Owlget stays silent — no
      // other provider is ever attempted for the session, for any
      // reason, and the device voice is never used.
      const connectedOrder: VoiceProviderId[] = [];
      if (cartesiaKey) connectedOrder.push("cartesia");
      if (elevenKey) connectedOrder.push("elevenlabs");
      if (geminiKey) connectedOrder.push("gemini");
      // Pin on first SUCCESS, not on key presence: a dead Cartesia
      // key used to silence the whole chat while ElevenLabs/Gemini
      // worked. Before any voice has been heard, fall through in
      // priority order and pin whoever first speaks; once heard,
      // the lock is strict (same voice, retry once, then silence).
      const heard = pin?.heard === true;
      const chosen: VoiceProviderId | null = heard ? pin!.provider : connectedOrder[0] ?? null;
      chosenProvider = chosen;
      const mayTry = (p: VoiceProviderId) => heard ? p === chosen : connectedOrder.includes(p);
      type VoiceOut = { audioBase64: string; mimeType: string; provider: string; voiceId: string; cached: boolean; note: null };
      const succeed = (p: VoiceProviderId, out: { audioBase64: string; mimeType: string }, cached: boolean): VoiceOut => ({
        audioBase64: out.audioBase64,
        mimeType: out.mimeType,
        provider: p,
        voiceId: voiceIdFor(p),
        cached,
        note: null,
      });
      // The pinned provider's attempt, with cache. The pinned voice
      // is always retried ONCE on failure — same provider, same
      // voice ID — and EVERY attempt is written to the voice log;
      // after the retry the caller returns silence. There is no
      // second provider to fall through to, by design.
      const attempt = async (
        p: VoiceProviderId,
        gen: () => Promise<{ audioBase64: string; mimeType: string }>,
        onOk: () => Promise<void>,
      ): Promise<VoiceOut> => {
        const ck = ttsCacheKey(p, args.text, languageCode, rate);
        const hit = ttsCache.get(ck);
        if (hit) return succeed(p, hit, true);
        const tries = 2;
        let lastErr: unknown = null;
        for (let i = 0; i < tries; i++) {
          try {
            const out = await gen();
            chosenProvider = p;
            if (session) await pinVoiceSession(ctx, session, p, voiceIdFor(p), true);
            await onOk();
            if (ttsCache.size > 24) ttsCache.clear();
            ttsCache.set(ck, out);
            return succeed(p, out, false);
          } catch (e) {
            lastErr = e;
            await logVoiceError(ctx, {
              provider: p,
              voiceId: voiceIdFor(p),
              error: i + 1 < tries
                ? `attempt ${i + 1}/${tries} failed: ${errText(e)} — retrying the SAME provider + voice ID.`
                : `attempt ${i + 1}/${tries} failed: ${errText(e)} — retries exhausted: staying silent; NO other provider attempted for this session.`,
              session,
            });
          }
        }
        throw lastErr instanceof Error ? lastErr : new Error("Voice generation failed.");
      };

      // --- Priority 1: Cartesia Sonic (locked voice: Katie) ---
      if (cartesiaKey && mayTry("cartesia")) {
        try {
          return await attempt("cartesia", () => cartesiaTts(cartesiaKey, args.text, uiLang), async () => {
            await bumpAiUsage(ctx, { cartesiaChars: args.text.length } as never);
          });
        } catch {
          if (heard) return fallback(VOICE_FAIL_NOTE[uiLang]("failed"));
          // Not heard yet: fall through to the next locked voice.
        }
      }
      // --- Priority 2: ElevenLabs (locked voice: Rachel) ---
      if (elevenKey && mayTry("elevenlabs")) {
        try {
          return await attempt("elevenlabs", () => elevenLabsTts(elevenKey, args.text), async () => {
            await bumpAiUsage(ctx, { elevenChars: args.text.length } as never);
          });
        } catch {
          if (heard) return fallback(VOICE_FAIL_NOTE[uiLang]("failed"));
        }
      }
      // --- Priority 3: Gemini Flash TTS (locked voice: Sulafat) ---
      if (geminiKey && mayTry("gemini")) {
        if (usage.dayVoiceGenerations >= AI_DAILY_CAPS.voiceGenerations) {
          return fallback(VOICE_FAIL_NOTE[uiLang]("limit", String(AI_DAILY_CAPS.voiceGenerations)));
        }
        if (usage.voiceGenerations >= AI_LIMITS.voiceGenerations) {
          return fallback(VOICE_FAIL_NOTE[uiLang]("limit"));
        }
        try {
          return await attempt("gemini", () => geminiTts(geminiKey, args.text, uiLang), async () => {
            await bumpAiUsage(ctx, { voiceGenerations: 1 });
          });
        } catch (e) {
          const msg = errText(e);
          if (msg.includes("429")) {
            return fallback(VOICE_FAIL_NOTE[uiLang]("busy"));
          }
          if (msg.includes("400") || msg.includes("401") || msg.includes("403")) {
            return fallback(VOICE_FAIL_NOTE[uiLang]("rejected"));
          }
          return fallback(VOICE_FAIL_NOTE[uiLang]("failed"));
        }
      }
      if (lockedProvider && pin) {
        // The pinned provider's key was removed mid-conversation:
        // stay silent rather than switch to another voice.
        await logVoiceError(ctx, {
          provider: lockedProvider,
          voiceId: pin.voiceId,
          error: "Pinned voice provider is not connected (its key was removed) — stayed silent instead of switching voices.",
          session,
        });
      }
      return fallback(VOICE_FAIL_NOTE[uiLang]("failed"));
    },
  }),

  getVoiceErrorLog: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Owner-only: returns Owlget's locked voice IDs (exactly three — Cartesia, ElevenLabs, Gemini; Chirp is not part of the voice chain) and the recent voice log: the session pin entry written before each session's first attempt plus every attempt (provider + voice ID + error), so the lock — pinned voice, same-voice retry, then silence, never a provider switch — is provable from the log alone. Booleans/IDs only — never key material.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      lockedVoices: z.array(z.object({ provider: z.string(), voiceId: z.string() })),
      entries: z.array(
        z.object({
          at: z.string(),
          provider: z.string(),
          voiceId: z.string(),
          error: z.string(),
          session: z.string().nullable(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const lockedVoices = [
        { provider: "cartesia", voiceId: LOCKED_VOICE_IDS.cartesia },
        { provider: "elevenlabs", voiceId: LOCKED_VOICE_IDS.elevenlabs },
        { provider: "gemini", voiceId: LOCKED_VOICE_IDS.gemini },
      ];
      let entries: VoiceLogEntry[] = [];
      const raw = await getSettingValue(ctx, "voice_error_log");
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) entries = parsed as VoiceLogEntry[];
        } catch {
          entries = [];
        }
      }
      return { lockedVoices, entries: entries.slice(0, 50) };
    },
  }),

  testAiRouter: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Owner-only test of the AI router fallback chain (Gemini → Groq → OpenRouter :free → Cloudflare Workers AI → built-in inference). Named providers are made to fail with a mock error; all other connected providers answer a tiny real probe. Returns the step-by-step trace and which provider served, proving the fallback order without touching user data.",
    request: z.object({ sessionToken: optSessionToken,
      simulateFail: z.array(z.enum(["gemini", "groq", "openrouter", "cloudflare"])).max(4).default([]),
      // Deterministic mode: connected providers that are not in
      // simulateFail answer with a mock reply instead of a real call,
      // so the chain order is provable even where live provider
      // calls are unavailable. Disconnected providers still read
      // "not connected" — a mock never fakes a connection.
      mockServeAll: z.boolean().default(false),
    }),
    response: z.object({
      servedBy: z.string().nullable(),
      chain: z.array(z.object({ provider: z.string(), state: z.string() })),
      note: z.string(),
    }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const trace: AiChainStep[] = [];
      const out = await aiChainText(ctx, "Reply with exactly this word: router-ok", {
        simulateFail: args.simulateFail as AiBrainId[],
        simulateOk: args.mockServeAll ? [...AI_CHAIN_ORDER] : [],
        trace,
      });
      return {
        servedBy: out?.provider ?? null,
        chain: trace.map((s) => ({ provider: s.provider, state: s.state })),
        note: out
          ? `Served by ${out.provider}. Any provider after it was not called.`
          : "No connected provider served — callers fall back to the built-in inference path.",
      };
    },
  }),

  transcribeAudio: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Transcribes a short voice recording with Groq Whisper Large v3 Turbo when a Groq key is connected. Returns no text (so the client uses browser speech recognition) when no key is connected or Groq errors.",
    request: z.object({ sessionToken: optSessionToken,
      dataBase64: z.string().min(10).max(14_000_000),
      mimeType: z.string().trim().max(60),
      durationSeconds: z.number().min(0).max(600).optional(),
    }),
    response: z.object({
      text: z.string().nullable(),
      provider: z.string(),
      note: z.string().nullable(),
    }),
    async handler(ctx, args) {
      rateLimit("transcribe", 20, 60_000, ((args as { sessionToken?: string }).sessionToken ?? "anon").slice(-12));
      const { lang } = await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken));
      const key = await getAiKey(ctx, "groq");
      if (!key) {
        return {
          text: null,
          provider: "browser",
          note: srv(lang, "tr.noKey"),
        };
      }
      const usage = await getAiUsage(ctx);
      if (usage.transcriptionSeconds / 60 >= AI_LIMITS.transcriptionMinutes) {
        return {
          text: null,
          provider: "browser",
          note: srv(lang, "tr.cap"),
        };
      }
      try {
        const bytes = Buffer.from(args.dataBase64, "base64");
        const ext = args.mimeType.includes("mp4")
          ? "m4a"
          : args.mimeType.includes("ogg")
            ? "ogg"
            : "webm";
        const form = new FormData();
        form.append("file", new Blob([bytes], { type: args.mimeType }), `voice.${ext}`);
        form.append("model", "whisper-large-v3-turbo");
        form.append("response_format", "json");
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}` },
          body: form,
        });
        if (!res.ok) throw new Error(`Whisper failed (${res.status}).`);
        const data = (await res.json()) as { text?: string };
        const text = (data.text ?? "").trim();
        if (!text) throw new Error("Whisper returned no text.");
        await bumpAiUsage(ctx, {
          transcriptionSeconds: Math.max(1, Math.round(args.durationSeconds ?? 5)),
        });
        return { text, provider: "groq", note: null };
      } catch {
        return {
          text: null,
          provider: "browser",
          note: srv(lang, "tr.fail"),
        };
      }
    },
  }),

  scanReceiptImage: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Reads a receipt or product photo with Gemini vision and extracts product-passport fields (name, retailer, dates, price, serial) for the user to review before saving to the Library. Needs a Gemini key; never saves anything by itself.",
    request: z.object({ sessionToken: optSessionToken,
      dataBase64: z.string().min(10).max(14_000_000),
      mimeType: z.string().trim().max(60),
    }),
    response: z.object({
      found: z.boolean(),
      name: z.string().nullable(),
      category: z.string().nullable(),
      retailer: z.string().nullable(),
      purchaseDate: z.string().nullable(),
      priceEur: z.number().nullable(),
      warrantyEndDate: z.string().nullable(),
      serialNumber: z.string().nullable(),
      summary: z.string(),
      note: z.string().nullable(),
    }),
    async handler(ctx, args) {
      rateLimit("scan", 10, 60_000, ((args as { sessionToken?: string }).sessionToken ?? "anon").slice(-12));
      const empty = (summary: string, note: string | null) => ({
        found: false,
        name: null,
        category: null,
        retailer: null,
        purchaseDate: null,
        priceEur: null,
        warrantyEndDate: null,
        serialNumber: null,
        summary,
        note,
      });
      const { lang } = await profileLocale(ctx, await profileKeyForToken(ctx, (args as { sessionToken?: string }).sessionToken));
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png") {
        return empty(srv(lang, "scan.notPhoto"), null);
      }
      const key = await getAiKey(ctx, "gemini");
      if (!key) {
        return empty(
          srv(lang, "scan.noGemini"),
          srv(lang, "scan.noGeminiNote"),
        );
      }
      try {
        const text = await geminiText(
          ctx,
          key,
          `This photo shows a receipt, a product, or its packaging/label. Extract what you can actually read — never guess. Respond with JSON only, in exactly this shape: {"name":"product name or null","category":"one of Tech, Home, Fashion, Sports, Gaming, Beauty, Kids, Motors, Other, or null","retailer":"shop or seller or null","purchaseDate":"YYYY-MM-DD or null","priceEur":123.45 or null,"warrantyEndDate":"YYYY-MM-DD or null","serialNumber":"... or null","summary":"one short sentence describing what the photo shows and what was found"}. The price is the total amount paid for the main product, in euros. Dates must be real dates you can read or that follow directly from a stated warranty length and purchase date. Write the summary sentence in ${LANG_NAME[lang]}.`,
          { dataBase64: args.dataBase64, mimeType: args.mimeType },
        );
        const parsed = parseJsonLoose(text);
        const scanSchema = z.object({
          name: z.string().nullable(),
          category: z.string().nullable(),
          retailer: z.string().nullable(),
          purchaseDate: z.string().nullable(),
          priceEur: z.number().nullable(),
          warrantyEndDate: z.string().nullable(),
          serialNumber: z.string().nullable(),
          summary: z.string(),
        });
        const checked = scanSchema.safeParse(parsed);
        if (!checked.success) {
          return empty(srv(lang, "scan.unclear"), null);
        }
        const d = checked.data;
        const dateOk = (v: string | null) => (isValidIsoDate(v) ? v : null);
        return {
          found: d.name != null || d.priceEur != null,
          name: d.name,
          category: d.category,
          retailer: d.retailer,
          purchaseDate: dateOk(d.purchaseDate),
          priceEur: d.priceEur != null && d.priceEur > 0 ? d.priceEur : null,
          warrantyEndDate: dateOk(d.warrantyEndDate),
          serialNumber: d.serialNumber,
          summary: d.summary,
          note: null,
        };
      } catch {
        return empty(srv(lang, "scan.failed"), null);
      }
    },
  }),

  registerWithEmail: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Creates a Owlget account with name, email and password. The password is stored only as a PBKDF2 hash. Returns a session token on success, or a plain error code (exists / invalid).",
    request: z.object({
      name: z.string().trim().min(1).max(80),
      email: z.string().trim().toLowerCase().min(3).max(160),
      password: z.string().min(8).max(200),
    }),
    response: authResultSchema,
    handler: async (ctx, args): Promise<AuthResult> => {
      rateLimit("register", 10, 60_000, args.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.email)) return authFail("invalid");
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      if (existing.length > 0) return authFail("exists");
      const passwordHash = await hashPassword(args.password);
      const inserted = await db
        .insert(schema.users)
        .values({ email: args.email, name: args.name, passwordHash, provider: "email" })
        .returning();
      const user = inserted[0];
      if (!user) return authFail("invalid");
      const token = await createSession(ctx, user.id);
      return { ok: true, error: null, token, user: toAccountUser(user) };
    },
  }),

  signInWithEmail: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Signs in to a Owlget email account. Returns a session token, or the error code 'credentials' when the email/password pair does not match.",
    request: z.object({
      email: z.string().trim().toLowerCase().min(3).max(160),
      password: z.string().min(1).max(200),
    }),
    response: authResultSchema,
    handler: async (ctx, args): Promise<AuthResult> => {
      const db = ctx.db<typeof schema>();
      rateLimit("signIn", 10, 60_000, args.email);
      const rows = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      const user = rows[0];
      if (!user || !user.passwordHash) return authFail("credentials");
      const ok = await verifyPassword(args.password, user.passwordHash);
      if (!ok) return authFail("credentials");
      const token = await createSession(ctx, user.id);
      return { ok: true, error: null, token, user: toAccountUser(user) };
    },
  }),

  getAccount: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the account for a session token (from register/sign-in), or null when the token is missing, expired or unknown.",
    request: z.object({ token: z.string().max(300) }),
    response: z.object({ user: accountUserSchema.nullable() }),
    handler: async (ctx, args) => {
      return { user: await userForToken(ctx, args.token) };
    },
  }),

  signOut: defineAction({
    privileged: [privileged.readEnv],
    description: "Ends the session for the given token.",
    request: z.object({ token: z.string().max(300) }),
    response: z.object({ ok: z.boolean() }),
    handler: async (ctx, args) => {
      if (args.token) {
        const db = ctx.db<typeof schema>();
        const tokenHash = await sha256Hex(args.token);
        await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
      }
      return { ok: true };
    },
  }),


  requestPasswordReset: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Starts a password reset: if an email/password account exists for the address and reset email is configured (Resend), a single-use link valid for one hour is emailed. The response never reveals whether the account exists.",
    request: z.object({
      email: z.string().trim().toLowerCase().min(3).max(160),
      returnUrl: z.string().trim().max(500).optional(),
    }),
    response: z.object({ ok: z.boolean(), emailConfigured: z.boolean() }),
    handler: async (ctx, args) => {
      rateLimit("passwordReset", 5, 60_000);
      const resendKey = await envValue(ctx, "RESEND_API_KEY");
      const from = await envValue(ctx, "RESEND_FROM");
      const emailConfigured = !!(resendKey && from);
      // Generic response either way — no account enumeration. When
      // email is not configured the UI says so honestly instead of
      // pretending a message was sent.
      if (!emailConfigured) return { ok: true, emailConfigured: false };
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      const user = rows[0];
      if (!user || !user.passwordHash) return { ok: true, emailConfigured: true };
      // Only link back to Owlget itself: the configured APP_URL wins;
      // otherwise the caller's origin must be an Owlget/Vercel/local
      // host, so a reset token can never be mailed pointing at an
      // attacker's site.
      let base = await envValue(ctx, "APP_URL");
      if (!base && args.returnUrl) {
        try {
          const u = new URL(args.returnUrl);
          const host = u.hostname.toLowerCase();
          const allowed = host === "owlget.vercel.app" || host.endsWith(".vercel.app") ||
            host === "localhost" || host === "127.0.0.1";
          if (allowed && (u.protocol === "https:" || host === "localhost" || host === "127.0.0.1")) {
            base = `${u.origin}${u.pathname}`;
          }
        } catch { base = null; }
      }
      if (!base) return { ok: true, emailConfigured: true };
      const token = bytesToB64(crypto.getRandomValues(new Uint8Array(32))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
      await db.insert(schema.passwordResetTokens).values({
        userId: user.id,
        tokenHash: await sha256Hex(token),
        expiresAt: Date.now() + 60 * 60 * 1000,
      });
      const link = `${base.replace(/\/$/, "")}/#reset=${encodeURIComponent(token)}`;
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from,
            to: [args.email],
            subject: "Reset your Owlget password",
            text: `Someone asked to reset the password for this Owlget account.\n\nOpen this link within one hour to choose a new password:\n${link}\n\nIf this wasn't you, ignore this email — your password stays unchanged.`,
          }),
        });
      } catch { /* generic response regardless */ }
      return { ok: true, emailConfigured: true };
    },
  }),

  resetPassword: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Completes a password reset with the emailed single-use token: sets the new password (PBKDF2 hash), burns the token and signs out every existing session.",
    request: z.object({
      token: z.string().trim().min(20).max(300),
      password: z.string().min(8).max(200),
    }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable() }),
    handler: async (ctx, args) => {
      rateLimit("passwordResetUse", 10, 60_000);
      const db = ctx.db<typeof schema>();
      const tokenHash = await sha256Hex(args.token);
      const rows = await db.select().from(schema.passwordResetTokens)
        .where(eq(schema.passwordResetTokens.tokenHash, tokenHash));
      const row = rows[0];
      if (!row || row.usedAt != null || row.expiresAt < Date.now()) {
        return { ok: false, error: "expired" };
      }
      await db.update(schema.passwordResetTokens)
        .set({ usedAt: Date.now() })
        .where(eq(schema.passwordResetTokens.id, row.id));
      await db.update(schema.users)
        .set({ passwordHash: await hashPassword(args.password) })
        .where(eq(schema.users.id, row.userId));
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, row.userId));
      ctx.invalidateQueries();
      return { ok: true, error: null };
    },
  }),

  signInWithOAuthToken: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Completes a social sign-in (Google / Facebook / Apple) after the provider's own OAuth flow returns a token. Google ID tokens are verified with Google's tokeninfo endpoint and Facebook access tokens with the Graph API; the account is created or matched by verified email. Returns a Owlget session token.",
    request: z.object({
      provider: z.enum(["google", "facebook", "apple"]),
      token: z.string().min(10).max(8000),
    }),
    response: authResultSchema,
    handler: async (ctx, args): Promise<AuthResult> => {
      let email: string | null = null;
      let name = "";
      let sub: string | null = null;
      try {
        if (args.provider === "google") {
          // POST body, not a query string, so the token stays out of URLs.
          const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ id_token: args.token }).toString(),
          });
          if (!res.ok) return authFail("oauth");
          const info = (await res.json()) as Record<string, unknown>;
          const googleAud = (await envValue(ctx, "GOOGLE_OAUTH_CLIENT_ID")) ?? (await getSettingValue(ctx, "oauth_google_client_id"));
          if (!googleAud || info.aud !== googleAud) return authFail("oauth");
          if (typeof info.email !== "string" || (info.email_verified !== true && info.email_verified !== "true")) return authFail("oauth");
          email = info.email.toLowerCase();
          name = typeof info.name === "string" ? info.name : "";
          sub = typeof info.sub === "string" ? info.sub : null;
        } else if (args.provider === "facebook") {
          const fbAppId = (await envValue(ctx, "FACEBOOK_APP_ID")) ?? (await getSettingValue(ctx, "oauth_facebook_client_id")) ?? (await getSettingValue(ctx, "oauth_facebook_app_id"));
          const fbSecret = await envValue(ctx, "FACEBOOK_APP_SECRET");
          if (!fbAppId || !fbSecret) return authFail("oauth");
          const dbg = await fetch(`https://graph.facebook.com/debug_token?input_token=${encodeURIComponent(args.token)}`, {
            headers: { Authorization: `Bearer ${fbAppId}|${fbSecret}` },
          });
          if (!dbg.ok) return authFail("oauth");
          const dbgInfo = (await dbg.json()) as { data?: { app_id?: string; is_valid?: boolean } };
          if (!dbgInfo.data?.is_valid || String(dbgInfo.data.app_id) !== String(fbAppId)) return authFail("oauth");
          // Bearer header, not a query string, so the token stays out of URLs.
          // Only public_profile is requested (the app's valid scope),
          // so email is optional: identity is the verified Facebook
          // user id, matched below by provider + subject.
          const res = await fetch("https://graph.facebook.com/me?fields=id,name", {
            headers: { Authorization: `Bearer ${args.token}` },
          });
          if (!res.ok) return authFail("oauth");
          const info = (await res.json()) as Record<string, unknown>;
          if (typeof info.id !== "string" || !info.id) return authFail("oauth");
          email = typeof info.email === "string" && info.email.includes("@") ? info.email.toLowerCase() : null;
          name = typeof info.name === "string" ? info.name : "";
          sub = info.id;
        } else {
          // Apple sign-in DISABLED until ID-token signature is verified
          // against Apple JWKS (iss/aud/exp): payload-only decoding is
          // forgeable and would allow account takeover by email.
          return authFail("oauth");
        }
      } catch {
        return authFail("oauth");
      }
      if (!email && !(args.provider === "facebook" && sub)) return authFail("oauth");
      const db = ctx.db<typeof schema>();
      let user: typeof schema.users.$inferSelect | undefined;
      if (sub) {
        const bySub = await db.select().from(schema.users)
          .where(and(eq(schema.users.provider, args.provider), eq(schema.users.providerSub, sub)));
        user = bySub[0];
      }
      if (!user && email) {
        const rows = await db.select().from(schema.users).where(eq(schema.users.email, email));
        user = rows[0];
        // Link the verified provider identity to the matched account
        // so later sign-ins match by subject even without an email.
        if (user && sub && !user.providerSub) {
          await db.update(schema.users).set({ providerSub: sub }).where(eq(schema.users.id, user.id));
        }
      }
      if (!user) {
        const storedEmail = email ?? `facebook:${sub}`;
        const inserted = await db
          .insert(schema.users)
          .values({ email: storedEmail, name, passwordHash: null, provider: args.provider, providerSub: sub })
          .returning();
        user = inserted[0];
        if (!user) return authFail("oauth");
      }
      const token = await createSession(ctx, user.id);
      return { ok: true, error: null, token, user: toAccountUser(user) };
    },
  }),

  getOAuthConfig: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the social sign-in client IDs Omar has saved (public identifiers, safe to show), or nulls when a provider is not set up yet.",
    request: z.object({}),
    response: z.object({
      googleClientId: z.string().nullable(),
      facebookAppId: z.string().nullable(),
      appleClientId: z.string().nullable(),
      facebookLoginApproved: z.boolean(),
      passwordResetEmailConfigured: z.boolean(),
    }),
    handler: async (ctx) => {
      // Production deployments can provide the public client IDs as
      // env vars (GOOGLE_OAUTH_CLIENT_ID / FACEBOOK_APP_ID /
      // APPLE_CLIENT_ID); they win over IDs saved in the app.
      const facebookAppId = (await envValue(ctx, "FACEBOOK_APP_ID")) ?? (await getSettingValue(ctx, "oauth_facebook_app_id"));
      const facebookReady = Boolean(facebookAppId && (await envValue(ctx, "FACEBOOK_APP_SECRET")));
      return {
        googleClientId: (await envValue(ctx, "GOOGLE_OAUTH_CLIENT_ID")) ?? (await getSettingValue(ctx, "oauth_google_client_id")),
        // Sign-in requires the app secret for debug_token; without it
        // the button can only fail, so do not advertise it.
        facebookAppId: facebookReady ? facebookAppId : null,
        // Apple sign-in is disabled until JWKS verification exists;
        // never render a button that cannot succeed.
        appleClientId: null,
        facebookLoginApproved:
          (await envValue(ctx, "FACEBOOK_LOGIN_APPROVED")) === "true" ||
          (await getSettingValue(ctx, "oauth_facebook_approved")) === "true",
        passwordResetEmailConfigured: !!((await envValue(ctx, "RESEND_API_KEY")) && (await envValue(ctx, "RESEND_FROM"))),
      };
    },
  }),

  saveOAuthConfig: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Saves (or clears, with an empty value) one social sign-in client ID: Google OAuth client ID, Facebook app ID, or Apple Service ID. Client IDs are public identifiers, not secrets.",
    request: z.object({ sessionToken: optSessionToken,
      provider: z.enum(["google", "facebook", "apple"]),
      clientId: z.string().trim().max(300),
      // Facebook only: owner flips this on once Meta Login Review
      // approves the app; until then the public button is disabled.
      facebookApproved: z.boolean().optional(),
    }),
    response: z.object({ ok: z.boolean() }),
    handler: async (ctx, args) => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const key = `oauth_${args.provider}_client_id`;
      // A Facebook-approval toggle call carries no client ID and must
      // never clear the saved app ID; an explicit empty save (no
      // toggle field) still clears it.
      if (args.clientId) await setSettingValue(ctx, key, args.clientId);
      else if (args.facebookApproved === undefined) await deleteSettingValue(ctx, key);
      if (args.provider === "facebook" && args.facebookApproved !== undefined) {
        if (args.facebookApproved) await setSettingValue(ctx, "oauth_facebook_approved", "true");
        else await deleteSettingValue(ctx, "oauth_facebook_approved");
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  purgeImplausiblePrices: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Rewrites saved deal reports in the caller's scope, permanently removing implausible offers (outside the product category's price band or wild outliers versus the median offer), and clears implausible stored wishlist prices. Owner-gated for the full dataset; a signed-in user purges only their own scope.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      reportsScanned: z.number(),
      reportsFixed: z.number(),
      offersRemoved: z.number(),
      wishlistCleared: z.number(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      return purgeImplausiblePricesForScope(ctx, scope);
    },
  }),

  getAccessInfo: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the caller's access level for UI gating: whether they are signed in, whether they are the Owlget owner account, and whether any account exists yet. No emails or secrets are returned.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      signedIn: z.boolean(),
      isOwner: z.boolean(),
      accountsExist: z.boolean(),
    }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken, { allowAnonymous: true });
      return {
        signedIn: scope.user != null,
        isOwner: scope.isOwner,
        accountsExist: (await firstUserId(ctx)) != null,
      };
    },
  }),

  getProductionConfig: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Reports which production environment variables are present on the server (booleans only — never values): AI provider keys (GEMINI_API_KEY, TAVILY_API_KEY, GROQ_API_KEY, CARTESIA_API_KEY, ELEVENLABS_API_KEY, OPENROUTER_API_KEY, CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN), DATABASE_URL, AUTH_SECRET, the social OAuth client IDs, Stripe billing keys (STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_PRICE_ID) and alert-delivery keys (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, RESEND_API_KEY). Used by the owner to verify a Vercel deployment.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      envKeys: z.object({
        gemini: z.boolean(),
        tavily: z.boolean(),
        groq: z.boolean(),
        cartesia: z.boolean(),
        elevenlabs: z.boolean(),
        openrouter: z.boolean(),
        cloudflare: z.boolean(),
      }),
      databaseUrlSet: z.boolean(),
      authSecretSet: z.boolean(),
      oauth: z.object({
        google: z.boolean(),
        facebook: z.boolean(),
        apple: z.boolean(),
      }),
      payments: z.object({
        stripeSecretSet: z.boolean(),
        stripePublishableSet: z.boolean(),
        stripePriceSet: z.boolean(),
      }),
      alerts: z.object({
        vapidPublicSet: z.boolean(),
        vapidPrivateSet: z.boolean(),
        vapidSubjectSet: z.boolean(),
        vapidSavedInApp: z.boolean(),
        resendSet: z.boolean(),
      }),
      integrations: z.object({
        awinSet: z.boolean(),
        ebaySet: z.boolean(),
        ebayCampaignSet: z.boolean(),
      }),
    }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      return {
        envKeys: {
          gemini: (await envAiKey(ctx, "gemini")) != null,
          tavily: (await envAiKey(ctx, "tavily")) != null,
          groq: (await envAiKey(ctx, "groq")) != null,
          cartesia: (await envAiKey(ctx, "cartesia")) != null,
          elevenlabs: (await envAiKey(ctx, "elevenlabs")) != null,
          openrouter: (await envAiKey(ctx, "openrouter")) != null,
          cloudflare: (await cloudflareCreds(ctx)) != null,
        },
        databaseUrlSet: (await envValue(ctx, "DATABASE_URL")) != null,
        authSecretSet: (await envValue(ctx, "AUTH_SECRET")) != null,
        oauth: {
          google: (await envValue(ctx, "GOOGLE_OAUTH_CLIENT_ID")) != null,
          facebook: (await envValue(ctx, "FACEBOOK_APP_ID")) != null,
          apple: (await envValue(ctx, "APPLE_CLIENT_ID")) != null,
        },
        payments: await (async () => {
          // Present is not ready: a malformed value, or a live secret
          // paired with a test publishable key (or vice versa), must
          // not read as "Set" in Backend readiness. Format/mode only —
          // this never calls Stripe and cannot prove the account is
          // activated, the price is active/recurring, or payouts work.
          const secret = await envValue(ctx, "STRIPE_SECRET_KEY");
          const publishable = await envValue(ctx, "STRIPE_PUBLISHABLE_KEY");
          const price = await envValue(ctx, "STRIPE_PRICE_ID");
          const secretMode = secret?.match(/^(?:sk|rk)_(live|test)_/)?.[1] ?? null;
          const publishableMode = publishable?.match(/^pk_(live|test)_/)?.[1] ?? null;
          return {
            stripeSecretSet: secretMode != null,
            stripePublishableSet: publishableMode != null && (secretMode == null || publishableMode === secretMode),
            stripePriceSet: price != null && /^price_/.test(price),
          };
        })(),
        alerts: {
          vapidPublicSet: (await envValue(ctx, "VAPID_PUBLIC_KEY")) != null,
          vapidPrivateSet: (await envValue(ctx, "VAPID_PRIVATE_KEY")) != null,
          vapidSubjectSet: (await envValue(ctx, "VAPID_SUBJECT")) != null,
          vapidSavedInApp: (await vapidKeys(ctx))?.source === "saved",
          resendSet: (await envValue(ctx, "RESEND_API_KEY")) != null,
        },
        integrations: {
          awinSet: (await awinCreds(ctx)) != null,
          ebaySet: (await ebayCreds(ctx)) != null,
          ebayCampaignSet: Boolean((await ebayCreds(ctx))?.campaignId),
        },
      };
    },
  }),

  getAlertSetup: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Reports whether push/email alert delivery is configured: the VAPID public key (public by design — the browser needs it to subscribe) or null, where the keys come from (deployment env, saved in Admin, or none), how many devices the caller has subscribed, and whether an email provider key exists. Never returns private keys or secrets.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({
      vapidPublicKey: z.string().nullable(),
      vapidPrivateSet: z.boolean(),
      vapidConfigured: z.boolean(),
      vapidSource: z.enum(["env", "saved", "none"]),
      subscriptionCount: z.number(),
      emailProviderSet: z.boolean(),
    }),
    async handler(ctx, args) {
      const keys = await vapidKeys(ctx);
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken, { allowAnonymous: true });
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, scope.visible));
      return {
        vapidPublicKey: keys?.publicKey ?? null,
        vapidPrivateSet: keys != null,
        vapidConfigured: keys != null,
        vapidSource: keys?.source ?? ("none" as const),
        subscriptionCount: rows.length,
        emailProviderSet: (await envValue(ctx, "RESEND_API_KEY")) != null,
      };
    },
  }),

  savePushSubscription: defineAction({
    privileged: [privileged.readEnv],
    description: "Stores this browser's Web Push subscription (endpoint + its p256dh/auth encryption keys) so Owlget can send price-drop alerts to this device. Re-subscribing the same device updates its row.",
    request: z.object({
      sessionToken: optSessionToken,
      endpoint: z.string().trim().url().max(1000),
      p256dh: z.string().trim().min(40).max(200),
      auth: z.string().trim().min(16).max(100),
      userAgent: z.string().trim().max(300).optional(),
    }),
    response: z.object({ ok: z.literal(true), subscriptionCount: z.number() }),
    async handler(ctx, args): Promise<{ ok: true; subscriptionCount: number }> {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      let host = "";
      try { host = new URL(args.endpoint).hostname.toLowerCase(); } catch { throw new Error("That push endpoint is not a valid URL."); }
      if (!args.endpoint.startsWith("https://") || host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.endsWith(".local")) {
        throw new Error("Push endpoints must be public https URLs from the browser's push service.");
      }
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.pushSubscriptions)
        .values({ userId: scope.writeId, endpoint: args.endpoint, p256dh: args.p256dh, auth: args.auth, userAgent: args.userAgent ?? null, updatedAt: new Date() })
        .onConflictDoUpdate({ target: schema.pushSubscriptions.endpoint, set: { userId: scope.writeId, p256dh: args.p256dh, auth: args.auth, userAgent: args.userAgent ?? null, updatedAt: new Date() } });
      const rows = await db.select().from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, scope.visible));
      ctx.invalidateQueries();
      return { ok: true as const, subscriptionCount: rows.length };
    },
  }),

  deletePushSubscription: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes this browser's Web Push subscription — Owlget stops sending push alerts to this device. The in-app bell keeps working.",
    request: z.object({ sessionToken: optSessionToken, endpoint: z.string().trim().url().max(1000) }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.pushSubscriptions).where(and(eq(schema.pushSubscriptions.endpoint, args.endpoint), inArray(schema.pushSubscriptions.userId, scope.visible)));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  sendTestPush: defineAction({
    privileged: [privileged.readEnv],
    description: "Sends a real test Web Push notification to every device the caller subscribed, and reports honest sent/failed/removed counts. Sends nothing and says so when VAPID keys or subscriptions are missing.",
    request: z.object({ sessionToken: optSessionToken }),
    response: z.object({ sent: z.number(), failed: z.number(), removed: z.number(), configured: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      const scope = await resolveScope(ctx, (args as { sessionToken?: string }).sessionToken);
      rateLimit("push-test", 5, 60_000, scope.profileKey);
      const { lang } = await profileLocale(ctx, scope.profileKey);
      const out = await sendPushToScope(ctx, scope, {
        title: srv(lang, "push.testTitle"),
        body: srv(lang, "push.testBody"),
        url: "/",
        tag: "owlget-test",
      });
      const message = !out.configured
        ? "Push keys are not set up yet — generate them in Admin → Push alerts (free, one tap), then enable push on this device."
        : out.sent > 0
          ? `Test push sent to ${out.sent} device${out.sent === 1 ? "" : "s"} — check your notifications.`
          : out.removed > 0
            ? "That device's subscription had expired and was removed — enable push again on this device."
            : "No subscribed device accepted the test — enable push on this device first, then try again.";
      return { ...out, message };
    },
  }),

  generateVapidKeys: defineAction({
    privileged: [privileged.readEnv],
    description: "Generates a fresh free VAPID key pair for Web Push and stores it server-side (Admin → Push alerts). Owner-gated. Rotating keys removes existing device subscriptions, which must re-enable push. Refused when deployment env keys are set, since those win.",
    request: z.object({ sessionToken: optSessionToken, subject: z.string().trim().max(200).optional() }),
    response: z.object({ ok: z.boolean(), publicKey: z.string().nullable(), message: z.string() }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const existing = await vapidKeys(ctx);
      if (existing?.source === "env") {
        return { ok: false, publicKey: existing.publicKey, message: "Deployment env keys (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) are set and win over saved keys — remove them from the deployment first if you want in-app keys." };
      }
      const pair = await generateVapidKeyPair();
      const subject = args.subject?.trim() ? args.subject.trim() : "https://owlget.vercel.app";
      await setSettingValue(ctx, "vapid_json", JSON.stringify({ ...pair, subject }));
      const db = ctx.db<typeof schema>();
      await db.delete(schema.pushSubscriptions);
      ctx.invalidateQueries();
      return { ok: true, publicKey: pair.publicKey, message: "Push keys generated and saved. Enable push on each device (Profile → Notifications) — old subscriptions were cleared because the keys changed." };
    },
  }),

  saveVapidKeys: defineAction({
    privileged: [privileged.readEnv],
    description: "Saves the owner's own VAPID key pair (public + private, base64url) and contact subject server-side for Web Push. Owner-gated; the private key is never returned. Saving new keys clears existing device subscriptions.",
    request: z.object({
      sessionToken: optSessionToken,
      publicKey: z.string().trim().min(80).max(200),
      privateKey: z.string().trim().min(40).max(200),
      subject: z.string().trim().max(200).optional(),
    }),
    response: z.object({ ok: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      if (!isValidVapidPublicKey(args.publicKey) || !isValidVapidPrivateKey(args.privateKey)) {
        return { ok: false, message: "Those keys don't look like a VAPID pair — public key is 87 base64url characters, private key 43. Or tap Generate and Owlget makes a pair for free." };
      }
      const subject = args.subject?.trim() ? args.subject.trim() : "https://owlget.vercel.app";
      await setSettingValue(ctx, "vapid_json", JSON.stringify({ publicKey: args.publicKey, privateKey: args.privateKey, subject }));
      const db = ctx.db<typeof schema>();
      await db.delete(schema.pushSubscriptions);
      ctx.invalidateQueries();
      return { ok: true, message: "Push keys saved. Enable push on each device (Profile → Notifications)." };
    },
  }),

  removeVapidKeys: defineAction({
    privileged: [privileged.readEnv],
    description: "Removes the saved VAPID keys and all device push subscriptions. Owner-gated. Deployment env keys, if set, are unaffected.",
    request: z.object({ sessionToken: optSessionToken }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      await deleteSettingValue(ctx, "vapid_json");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.pushSubscriptions);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  getLegalDetails: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Returns the operator's public legal details for the Imprint page (legal name, address, contact, content responsibility, VAT ID, dispute-resolution note) as saved by the owner, plus whether the imprint is complete. Fields the owner has not filled yet come back empty — the Imprint omits those lines entirely, never invented details.",
    request: z.object({}),
    response: z.object({
      operatorName: z.string(),
      street: z.string(),
      cityLine: z.string(),
      country: z.string(),
      email: z.string(),
      phone: z.string(),
      responsible: z.string(),
      vatId: z.string(),
      disputeNote: z.string(),
      complete: z.boolean(),
    }),
    async handler(ctx) {
      const empty = { operatorName: "", street: "", cityLine: "", country: "", email: "", phone: "", responsible: "", vatId: "", disputeNote: "" };
      const raw = await getSettingValue(ctx, "legal_json");
      if (!raw) return { ...empty, complete: false };
      try {
        const p = JSON.parse(raw) as Record<string, unknown>;
        const s = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
        const details = {
          operatorName: s("operatorName"),
          street: s("street"),
          cityLine: s("cityLine"),
          country: s("country"),
          email: s("email"),
          phone: s("phone"),
          responsible: s("responsible"),
          vatId: s("vatId"),
          disputeNote: s("disputeNote"),
        };
        return {
          ...details,
          complete: Boolean(details.operatorName && details.street && details.cityLine && details.email && details.responsible),
        };
      } catch {
        return { ...empty, complete: false };
      }
    },
  }),

  saveLegalDetails: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Saves the operator's public legal details shown on the Imprint page. Owner-only. Empty fields are omitted on the Imprint — nothing is invented.",
    request: z.object({ sessionToken: optSessionToken,
      operatorName: z.string().trim().max(160),
      street: z.string().trim().max(160),
      cityLine: z.string().trim().max(120),
      country: z.string().trim().max(80),
      email: z.string().trim().max(160),
      phone: z.string().trim().max(60),
      responsible: z.string().trim().max(160),
      vatId: z.string().trim().max(60),
      disputeNote: z.string().trim().max(600),
    }),
    response: okResponse,
    handler: async (ctx, args): Promise<z.infer<typeof okResponse>> => {
      await requireOwner(ctx, (args as { sessionToken?: string }).sessionToken);
      const { sessionToken: _sessionToken, ...details } = args;
      await setSettingValue(ctx, "legal_json", JSON.stringify(details));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  summarizeManual: defineAction({
    privileged: [privileged.readEnv],
    description:
      "Summarises pasted manual or warranty text into plain-language key points with Gemini (or Groq as fallback). Returns null when no brain is connected or the provider fails.",
    request: z.object({
      title: z.string().trim().min(1).max(200),
      text: z.string().trim().min(20).max(12000),
    }),
    response: z.object({ summary: z.string().nullable(), provider: z.string() }),
    async handler(ctx, args) {
      const out = await providerText(
        ctx,
        `Summarise this product manual / warranty text for "${args.title}" in plain language. Cover: what the warranty covers and for how long, the 3 most useful care or usage points, and anything the owner must do to keep the warranty valid. Max 130 words, short lines, no markdown headings.\n\nTEXT:\n${args.text}`,
      );
      return { summary: out, provider: out ? "ai" : "none" };
    },
  }),
} satisfies ActionsModule;
