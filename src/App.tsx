import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { Component, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
ArrowLeft,
ArrowRight,
Bell,
Bot,
Check,
CheckCircle2,
ChevronDown,
Plug, ChevronRight,
CircleAlert,
Clock,
Copy,
CreditCard,
Crown,
Globe,
HandCoins,
Heart,
Home,
Camera,
Captions,
LibraryBig,
ListChecks,
MapPin,
LifeBuoy,
Mail,
Pencil,
Gift,
Hash,
Ticket,
Menu,
MessageCircle,
MessagesSquare,
Mic,
MicOff,
Moon,
Package,
PackageCheck,
PiggyBank,
Play,
Plus,
RefreshCw,
RotateCcw,
ClipboardCheck,
Search,
Send,
Settings,
ShieldCheck,
Smile,
Sparkles,
Square,
Sun,
Tag,
Trash2,
TrendingDown,
TrendingUp,
Truck,
User,
Users,
Volume2,
VolumeX, Wrench,
Eye,
X,
Share2,
Download,
UserPlus,
Pause,
ChevronLeft,
Flame,
Wallet,
Cpu,
Shirt,
Dumbbell,
Gamepad2,
Baby,
Car,
Armchair,
Calculator,
Ship
} from "lucide-react";
// Web Push service worker, shipped as a real same-origin .js asset
// (a service worker cannot be a blob/data URL). Scope "./" keeps it
// controlling the app page wherever Owlget is deployed.
const pushWorkerAsset = "/owlget-sw.js"; // Vercel: real file in public/ (Muse build imports the .cjs asset)
const pushWorkerUrl = pushWorkerAsset as unknown as string;
import headphonesImg from "./assets/headphones.webp";
import earbudsImg from "./assets/earbuds.jpg";
import espressoImg from "./assets/espresso.webp";
import sneakersImg from "./assets/sneakers.webp";
import laptopImg from "./assets/laptop.webp";
// Transparent cut-outs of the same four product photos (white studio
// background flood-keyed out at build time) — these are what float
// around the hero phone and sit on the savings cards, as in Omar's
// reference; the opaque originals stay for thumbnails and the deck.
import headphonesCut from "./assets/headphones-cut.webp";
import espressoCut from "./assets/espresso-cut.webp";
import sneakersCut from "./assets/sneakers-cut.webp";
import laptopCut from "./assets/laptop-cut.webp";
import consoleImg from "./assets/console.webp";
import phoneImg from "./assets/phone.webp";
import watchImg from "./assets/watch.webp";
import washerImg from "./assets/washer.webp";
import companionImg from "./assets/companion.webp";
import amazonLogo from "./assets/logos/amazon.svg";
import mediamarktLogo from "./assets/logos/mediamarkt.svg";
import saturnLogo from "./assets/logos/saturn.svg";
import saturnMonoLogo from "./assets/logos/saturn-mono.svg";
import ottoLogo from "./assets/logos/otto.svg";
import ebayLogo from "./assets/logos/ebay.svg";
import zalandoLogo from "./assets/logos/zalando.svg";
import ikeaMonoLogo from "./assets/logos/ikea-mono.svg";
import kleinanzeigenLogo from "./assets/logos/kleinanzeigen.svg";
import mobiledeLogo from "./assets/logos/mobilede.svg";
import autoscout24Logo from "./assets/logos/autoscout24.svg";
import copartLogo from "./assets/logos/copart.svg";
import autotraderLogo from "./assets/logos/autotrader.svg";
import carscomLogo from "./assets/logos/carscom.png";
import leboncoinLogo from "./assets/logos/leboncoin.svg";
import olxLogo from "./assets/logos/olx.svg";
import cars24Logo from "./assets/logos/cars24.png";
import vintedLogo from "./assets/logos/vinted.svg";
import depopLogo from "./assets/logos/depop.svg";
import wallapopLogo from "./assets/logos/wallapop.svg";
import marktplaatsLogo from "./assets/logos/marktplaats.png";
import willhabenLogo from "./assets/logos/willhaben.svg";
import facebookLogo from "./assets/logos/facebook.svg";
import etsyLogo from "./assets/logos/etsy.svg";
import shopifyLogo from "./assets/logos/shopify.svg";
import woocommerceLogo from "./assets/logos/woocommerce.svg";
import idealoLogo from "./assets/logos/idealo.png";
import geizhalsLogo from "./assets/logos/geizhals.png";
import galaxusLogo from "./assets/logos/galaxus.png";
import kauflandLogo from "./assets/logos/kaufland.png";
import alternateLogo from "./assets/logos/alternate.png";
import cyberportLogo from "./assets/logos/cyberport.png";
import sonyLogo from "./assets/logos/sony.png";
import coolblueLogo from "./assets/logos/coolblue.png";
import notebooksbilligerLogo from "./assets/logos/notebooksbilliger.png";
import expertLogo from "./assets/logos/expert.png";
import euronicsLogo from "./assets/logos/euronics.png";
import check24Logo from "./assets/logos/check24.png";
import billigerLogo from "./assets/logos/billiger.png";
import conradLogo from "./assets/logos/conrad.png";
import reicheltLogo from "./assets/logos/reichelt.svg";
import mindfactoryLogo from "./assets/logos/mindfactory.png";
import casekingLogo from "./assets/logos/caseking.png";
import alibabaLogo from "./assets/logos/alibaba.png";
import aliexpressLogo from "./assets/logos/aliexpress.png";
import digitecLogo from "./assets/logos/digitec.png";
import microspotLogo from "./assets/logos/microspot.png";
import bolLogo from "./assets/logos/bol.svg";
import wehkampLogo from "./assets/logos/wehkamp.png";
import fnacLogo from "./assets/logos/fnac.svg";
import dartyLogo from "./assets/logos/darty.svg";
import cdiscountLogo from "./assets/logos/cdiscount.png";
import boulangerLogo from "./assets/logos/boulanger.svg";
import ldlcLogo from "./assets/logos/ldlc.webp";
import pccomponentesLogo from "./assets/logos/pccomponentes.jpg";
import elcorteinglesLogo from "./assets/logos/elcorteingles.svg";
import mediaworldLogo from "./assets/logos/mediaworld.png";
import unieuroLogo from "./assets/logos/unieuro.png";
import monclickLogo from "./assets/logos/monclick.jpg";
import allegroLogo from "./assets/logos/allegro.svg";
import mediaexpertLogo from "./assets/logos/mediaexpert.png";
import xkomLogo from "./assets/logos/xkom.png";
import euroagdLogo from "./assets/logos/euroagd.png";
import currysLogo from "./assets/logos/currys.jpg";
import argosLogo from "./assets/logos/argos.png";
import johnlewisLogo from "./assets/logos/johnlewis.svg";
import harveynormanLogo from "./assets/logos/harveynorman.png";
import bestbuyLogo from "./assets/logos/bestbuy.svg";
import walmartLogo from "./assets/logos/walmart.svg";
import targetLogo from "./assets/logos/target.svg";
import hepsiburadaLogo from "./assets/logos/hepsiburada.svg";
import trendyolLogo from "./assets/logos/trendyol.svg";
import teknosaLogo from "./assets/logos/teknosa.svg";
import noonLogo from "./assets/logos/noon.webp";
import sharafdgLogo from "./assets/logos/sharafdg.png";
import carrefourLogo from "./assets/logos/carrefour.svg";
import extraLogo from "./assets/logos/extra.webp";
import jarirLogo from "./assets/logos/jarir.webp";
import jumiaLogo from "./assets/logos/jumia.png";
import shpockLogo from "./assets/logos/shpock.svg";
import backmarketLogo from "./assets/logos/backmarket.png";
import refurbedLogo from "./assets/logos/refurbed.png";
import appStoreBadge from "./assets/app-store-badge.svg";
import googlePlayBadge from "./assets/google-play-badge.png";
import { SafeAreaTopScrim, fileToBase64 } from "./lib/compat";
import { actionFields } from "./lib/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import { LANGS, displayMajorToEurCents, eurCentsToDisplayMajor, fmtDateLoc, fmtEurOriginal, fmtMoney, getCurrency, getLang, initLang, isRtl, langFromLocale, localeOf, setCurrency, setFxRates, setLang, t, useLang, type Lang } from "./i18n";
import type { Actions } from "../server/src/actions-types";

const FIELDS = actionFields<typeof Actions>();

type Deal = ApiResponse<typeof api, "listDealRequests">["deals"][number];
type WishItem = ApiResponse<typeof api, "listWishlist">["items"][number];
type OwnedItem = ApiResponse<typeof api, "listOwned">["items"][number];
type SharedLists = ApiResponse<typeof api, "listSharedLists">["lists"];
type Reminder = ApiResponse<typeof api, "listReminders">["reminders"][number];

const CATEGORIES = [
  "Tech",
  "Home",
  "Fashion",
  "Sports",
  "Gaming",
  "Beauty",
  "Kids",
  "Motors",
  "Other",
];

export function fmt(cents: number | null | undefined): string {
  return fmtMoney(cents);
}

function parseEurToCents(value: string): number | null {
  const cleaned = value.replace(/[^0-9.,-]/g, "").replace(",", ".");
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 0) return null;
  // Amounts are typed in the user's chosen currency and stored as EUR
  // cents (converted at today's ECB rate); fmt() converts back for
  // display, so values round-trip in the chosen currency.
  return displayMajorToEurCents(n);
}
export function dispMajor(eurCents: number): string {
  const v = eurCentsToDisplayMajor(eurCents);
  return String(Math.round(v * 100) / 100);
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtDate(iso: string | null | undefined): string {
  return fmtDateLoc(iso);
}

// ------------------------------------------------------- Display titles
// A deal request stores the customer's raw words ("ok i see me the
// cheapest playstation and buy it for me"). That sentence is the
// search input, not a product name — anywhere a deal, negotiation or
// wishlist entry is TITLED (swipe deck, autopilot feed, deal cards,
// negotiation packs), show a cleaned product title instead: strip the
// conversational filler from both ends, keep the product words, cap
// the length. Display-only: the stored query is never rewritten, and
// a query that is already a plain product name comes back unchanged.
const DEAL_TITLE_LEAD =
  /^(ok(ay)?|hi|hey|hello|please|pls|so|well|um|i see|i want|i need|i would like|i'?m looking for|looking for|find me|find|get me|buy me|show me|search for|can you|could you|the cheapest|cheapest|best price for|me|ich suche|ich möchte|ich will|such mir|finde mir|die günstigsten?|günstigsten?)[\s,:\-]+/i;
const DEAL_TITLE_TRAIL =
  /[\s,]+(and\s+)?(buy|get|order|purchase)(\s+(it|this|that|one))?(\s+for\s+me)?[.!?]*$|\s+(for me|please|thanks|thank you)[.!?]*$|[.!?]+$/i;
export function dealTitle(raw: string): string {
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

// ------------------------------------------------- Best-price rule
// ONE headline rule, mirroring the server's single derivation
// (server/src/actions.ts: bestOfferIndex / markBestOffer) exactly.
// The server stamps exactly one offer per report with isBestPrice —
// that flag is the source of truth and always wins here. Only for
// reports saved before the flag existed does the client fall back,
// and then it applies the SAME eligibility rule, never a different
// "cheapest": an offer may headline (best price, cheapest badge,
// "I bought this" default, swipe-deck card, chat tail, group pack)
// only when it is NOT out of stock and NOT refurbished / used /
// B-Ware, unless the user's own words (the deal query) asked for
// refurbished stock. A refurb marketplace (Back Market, refurbed)
// is refurb by definition. When nothing shown is eligible the
// helpers return -1 / undefined — callers must show NO headline,
// never offers[0].
type ClientOffer = Deal["offers"][number];
const CLIENT_REFURB_QUERY_RE =
  /\b(refurbished|refurb|renewed|gebraucht|generalüberholt|second[-\s]?hand|pre[-\s]?owned|b[-\s]?ware|used)\b/i;
const CLIENT_REFURB_RETAILER_RE = /back\s?market|refurbed/i;
const CLIENT_REFURB_TEXT_RE =
  /\b(refurbished|renewed|pre[-\s]?owned|second[-\s]?hand|b[-\s]?ware|gebraucht|generalüberholt)\b/i;
function clientWantsRefurbished(text: string | null | undefined): boolean {
  return CLIENT_REFURB_QUERY_RE.test(text ?? "");
}
function clientIsRefurbOffer(o: ClientOffer): boolean {
  const cond = (o.condition ?? "").trim().toLowerCase();
  if (cond === "refurbished" || cond === "used") return true;
  if (CLIENT_REFURB_RETAILER_RE.test(o.retailer)) return true;
  return CLIENT_REFURB_TEXT_RE.test(`${o.title ?? ""} ${o.url ?? ""}`);
}
function clientHeadlineEligible(o: ClientOffer, allowRefurb: boolean): boolean {
  if (o.stock === "out") return false;
  if (!allowRefurb && clientIsRefurbOffer(o)) return false;
  return true;
}
// Index of the ONE best offer, or -1 when nothing is eligible.
// Flagged (server) offer wins; otherwise the cheapest eligible
// offer by true total, ties broken by the lower item price —
// byte-for-byte the server's bestOfferIndex rule.
export function clientBestOfferIndex(offers: ClientOffer[], query: string): number {
  const flagged = offers.findIndex((o) => o.isBestPrice);
  if (flagged >= 0) return flagged;
  const allowRefurb = clientWantsRefurbished(query);
  let best = -1;
  for (let i = 0; i < offers.length; i++) {
    const o = offers[i]!;
    if (!clientHeadlineEligible(o, allowRefurb)) continue;
    if (best < 0) { best = i; continue; }
    const b = offers[best]!;
    const ot = o.totalCents || o.priceCents;
    const bt = b.totalCents || b.priceCents;
    if (ot < bt || (ot === bt && o.priceCents < b.priceCents)) best = i;
  }
  return best;
}
export function clientBestOffer(offers: ClientOffer[], query: string): ClientOffer | undefined {
  const idx = clientBestOfferIndex(offers, query);
  return idx >= 0 ? offers[idx] : undefined;
}

// ---------------------------------------------------------- Safe links
// Every external link in the app passes this guard: absolute https
// only (never javascript:, data:, relative, "#" placeholders or
// whitespace-broken URLs). Offer links additionally mirror the
// server's validation — a category/search/home page is never rendered
// as a product link on the client either, so even an old saved report
// cannot resurrect a broken link.
const CLIENT_NON_PRODUCT_URL =
  /\/(content|themen|themen-specials|magazin|ratgeber|blog|news|category|kategorie|categorie)\/|\/liste\/|productcategory|[?&]_nkw=|[?&]q=|\/suche\/|\/suche\?|\/search\?|\/search\/|\/sch\/|refurbished|secondhand|second-hand|b-ware/i;

export function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!/^https:\/\//i.test(url) || /\s/.test(url)) return null;
  try {
    const u = new URL(url);
    return u.hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

export function isClientCategoryUrl(url: string): boolean {
  if (CLIENT_NON_PRODUCT_URL.test(url)) return true;
  try {
    const u = new URL(url);
    if (u.pathname === "/" || u.pathname === "") return true;
    const segs = u.pathname.split("/").filter(Boolean);
    const last = (segs[segs.length - 1] ?? "").toLowerCase();
    if (u.hostname.toLowerCase().includes("zalando.") && segs.length === 1 && !/\d{3,}/.test(last)) return true;
    if (segs.length === 1 && !/\d/.test(last) && !last.includes(".") && last.length < 24 && !last.includes("-")) return true;
  } catch {
    return true;
  }
  return false;
}

// The URL an offer may actually link to: product links must be safe
// https product pages; search fallbacks (urlKind "search") are only
// trusted when they sit on the named retailer's own domain — the
// server generates them from its own templates and re-validates them
// on read, and the client refuses anything that does not match.
export function offerHref(o: { url: string | null; urlKind?: string; retailer?: string }): string | null {
  const safe = safeHref(o.url);
  if (!safe) return null;
  if (o.urlKind === "search") {
    if (!o.retailer) return safe;
    try {
      const host = new URL(safe).hostname.toLowerCase().replace(/^www\./, "");
      const frag = o.retailer.toLowerCase().replace(/[^a-z0-9]/g, "");
      const hostNorm = host.replace(/[^a-z0-9]/g, "");
      return hostNorm.includes(frag) || frag.includes(host.split(".")[0] ?? "") ? safe : null;
    } catch {
      return null;
    }
  }
  return isClientCategoryUrl(safe) ? null : safe;
}

function daysUntil(iso: string): number {
  const now = new Date(`${todayStr()}T00:00:00`).getTime();
  const then = new Date(`${iso.slice(0, 10)}T00:00:00`).getTime();
  return Math.round((then - now) / 86_400_000);
}

function dueLabel(iso: string): string {
  const d = daysUntil(iso);
  if (d < 0) return t("rem.overdue", { n: String(Math.abs(d)) });
  if (d === 0) return t("rem.today");
  if (d === 1) return t("rem.tomorrow");
  if (d < 30) return t("rem.inDays", { n: String(d) });
  const months = Math.round(d / 30);
  return months <= 1 ? t("rem.inDays", { n: String(d) }) : t("rem.months", { n: String(months) });
}

// Display label for a stored category value (values stay in English in
// the database; only the label is translated).
export function catLabel(c: string): string {
  const key = `cat.${c}`;
  const v = t(key);
  return v === key ? c : v;
}

const inputCls =
  "w-full rounded-full border-0 bg-[var(--surface-2)] px-5 py-3 text-base text-[var(--text)] placeholder:text-[var(--dim)] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]";
const labelCls = "block text-sm font-medium text-[var(--text)] mb-1";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold tracking-tight text-[var(--on-accent)] shadow-[0_10px_25px_rgba(23,18,33,0.18)] transition-transform active:scale-[0.98] disabled:opacity-50 min-h-12";
const btnLime =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#cdf463] px-7 py-3.5 text-[15px] font-bold tracking-tight text-black shadow-[0_12px_30px_rgba(0,0,0,0.25)] transition-transform active:scale-[0.98] disabled:opacity-50 min-h-12 w-full sm:w-auto";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border-0 bg-[var(--surface-2)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition-transform active:scale-[0.98] disabled:opacity-50 min-h-11";

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {children}
    </div>
  );
}

// Owlget mark: an abstract owl, suggested rather than drawn — two bold
// arcs form an "O", two coral dots are the eyes, one small lime notch
// is the beak. Geometric and minimal, fintech-style, so it reads from
// 16px favicon size up to the footer wordmark, in light and dark mode
// (the ring follows the surrounding text colour via currentColor).
function OwlMark({ size = 26, beak = "var(--lime)", className = "" }: { size?: number; beak?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false" className={className}>
      <path d="M27.5 7.4 A17 17 0 0 1 27.5 40.6" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M20.5 40.6 A17 17 0 0 1 20.5 7.4" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="17.5" cy="21.5" r="3.6" fill="#ff7a59" />
      <circle cx="30.5" cy="21.5" r="3.6" fill="#ff7a59" />
      <path d="M24 34.5 L20.6 29 L27.4 29 Z" fill={beak} />
    </svg>
  );
}

function EmptyState({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-[32px] bg-[var(--surface)] px-6 py-10 text-center shadow-[0_20px_50px_rgba(23,18,33,0.06)]">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFB3C7] text-black shadow-sm">
        {icon}
      </div>
      <p className="owlget-logo mb-1 flex items-center justify-center gap-1.5 text-sm text-[var(--dim)]" aria-hidden><OwlMark size={17} /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
      <p className="font-display text-[17px] font-bold tracking-tight text-[var(--text)]">
        {title}
      </p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--dim)]">{body}</p>
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)]">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

function CategorySelect({
  id,
  value,
  onChange,
  label,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <select
        id={id}
        className={inputCls}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {catLabel(c)}
          </option>
        ))}
      </select>
    </div>
  );
}

// ---------------------------------------------------------------- Deal Agent
function AskOwlget({ onDone }: { onDone: () => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [lastDeal, setLastDeal] = useState<Deal | null>(null);
  const [query, setQuery] = useState("");
  const [url, setUrl] = useState("");
  const [budget, setBudget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const profQ = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile({}) });
  const [payMode, setPayMode] = useState<"cash" | "installments">("cash");
  const [payTerm, setPayTerm] = useState<number | null>(12);
  useEffect(() => { const pr = profQ.data?.profile; if (pr) { setPayMode(pr.payMode); setPayTerm(pr.payTermMonths ?? 12); } }, [profQ.data]);

  const run = useMutation({
    mutationFn: async (vars: { q?: string; link?: string; budgetCents?: number | null; forceFresh?: boolean }) => {
      const budgetCents = vars.budgetCents !== undefined ? vars.budgetCents : budget.trim() ? parseEurToCents(budget) : null;
      const link = (vars.link !== undefined ? vars.link : url).trim();
      return api.runDealSearch({
        query: (vars.q ?? query).trim(),
        language: localeOf(getLang()),
        paymentMode: payMode,
        // Every explicit search from this form is a fresh live run —
        // the server bypasses its evidence cache, so "Search again"
        // can never just re-show the previous (possibly empty) result.
        forceFresh: vars.forceFresh ?? true,
        ...(payMode === "installments" && payTerm != null ? { termMonths: payTerm } : {}),
        ...(link ? { inputUrl: link } : {}),
        ...(budgetCents != null ? { budgetCents } : {}),
      });
    },
    onSuccess: (res) => {
      setLastDeal(res.deal.id === -1 ? res.deal : null);
      setQuery("");
      setUrl("");
      setBudget("");
      queryClient.invalidateQueries();
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("deals.ask.errSearch")),
  });
  const trackTransient = useMutation({
    mutationFn: async (d: Deal) => api.addWishlistItem({ name: dealTitle(d.query), category: "Other", ...(d.budgetCents != null ? { targetPriceCents: d.budgetCents } : {}) }),
    onSuccess: () => { setLastDeal(null); queryClient.invalidateQueries(); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (query.trim().length < 2) {
      setError(t("deals.ask.errProduct"));
      return;
    }
    if (budget.trim() && parseEurToCents(budget) == null) {
      setError(t("deals.ask.errBudget"));
      return;
    }
    run.mutate({});
  }

  return (
    <section
      aria-label={t("deal.askAria")}
      className="relative overflow-hidden rounded-[22px] bg-[var(--deal-hero-bg)] p-4 text-[var(--hero-text)] shadow-[0_16px_40px_rgba(0,0,0,0.22)] sm:p-5"
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#cdf463]/20" />
      <div aria-hidden className="pointer-events-none absolute -bottom-12 right-24 h-28 w-28 rounded-full bg-[#ff9d87]/20" />
      <div className="relative">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#fdeeda] px-3 py-1 text-[11px] font-bold tracking-wide text-black">
        <Sparkles className="h-3.5 w-3.5" aria-hidden /> {t("deals.ask.badge")}
      </div>
      <h2 className="font-display mt-2 max-w-lg text-[22px] font-black leading-[1.05] tracking-tight sm:text-[28px]">
        {t("deals.ask.title").split("\n").map((line, i) => (<span key={i}>{line}{i === 0 && <br />}</span>))}
      </h2>
      <p className="mt-1.5 max-w-md text-[13.5px] font-medium leading-snug text-[var(--hero-sub)]">
        {t("deals.ask.sub")}
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-2.5">
        <div>
          <label htmlFor="deal-query" className="mb-1.5 block pl-2 text-[13px] font-bold uppercase tracking-wide text-[var(--hero-sub)]">
            {t("deals.ask.what")}
          </label>
          <input
            id="deal-query"
            {...FIELDS.runDealSearch.query}
            className="w-full rounded-full border-0 bg-white px-5 py-3.5 text-base font-medium text-black placeholder:text-black/35 shadow-[0_8px_20px_rgba(0,0,0,0.08)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
            placeholder={t("deal.queryPh")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="deal-url" className="mb-1.5 block pl-2 text-[13px] font-bold uppercase tracking-wide text-[var(--hero-sub)]">
              {t("deals.ask.link")}
            </label>
            <input
              id="deal-url"
              {...FIELDS.runDealSearch.inputUrl}
              className="w-full rounded-full border-0 bg-white px-5 py-3.5 text-base font-medium text-black placeholder:text-black/35 shadow-[0_8px_20px_rgba(0,0,0,0.08)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
              placeholder={t("deals.ask.linkPh")}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="deal-budget" className="mb-1.5 block pl-2 text-[13px] font-bold uppercase tracking-wide text-[var(--hero-sub)]">
              {t("deals.ask.budget")}
            </label>
            <input
              id="deal-budget"
              className="w-full rounded-full border-0 bg-white px-5 py-3.5 text-base font-medium text-black placeholder:text-black/35 shadow-[0_8px_20px_rgba(0,0,0,0.08)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
              placeholder="e.g. 250"
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>
        </div>
        <div className="rounded-[20px] bg-white/10 p-3">
          <PayToggle mode={payMode} term={payTerm} onChange={(m, tm) => { setPayMode(m); setPayTerm(tm); }} />
          <p className="mt-1.5 text-xs font-medium text-[var(--hero-sub)]">{payMode === "cash" ? t("pay.hintCash") : t("pay.hintInst")}</p>
        </div>
        <FormError message={error} />
        <button type="submit" className={btnLime} disabled={run.isPending}>
          {run.isPending ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden />
              {t("deals.ask.searching")}
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden />
              {t("deals.ask.find")}
            </>
          )}
        </button>
        {run.isPending && (
          <p className="text-xs font-medium text-[var(--hero-sub)]">
            {t("deals.ask.wait")}
          </p>
        )}
      </form>
      {lastDeal && lastDeal.offers.length === 0 && (
        <div className="mt-4 rounded-[24px] bg-white/10 p-4" role="status">
          <p className="text-sm leading-relaxed">{lastDeal.verdict}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnGhost} disabled={run.isPending} onClick={() => run.mutate({ q: lastDeal.query, link: lastDeal.inputUrl ?? "", budgetCents: lastDeal.budgetCents, forceFresh: true })}>
              <RefreshCw className={`h-4 w-4 ${run.isPending ? "animate-spin" : ""}`} aria-hidden /> {run.isPending ? t("deals.ask.searching") : t("deal.retry")}
            </button>
            <button type="button" className={btnGhost} disabled={trackTransient.isPending} onClick={() => trackTransient.mutate(lastDeal)}>
              <Heart className="h-4 w-4" aria-hidden /> {t("deal.trackInstead")}
            </button>
          </div>
          {trackTransient.isSuccess && <p className="mt-2 text-sm font-bold">{t("wish.addTitle")}</p>}
        </div>
      )}
      </div>
    </section>
  );
}



// ---------------------------------------------------------------- Countries
// Choosing a country sets the currency, suggests the language, and
// points deal search at that market's shops (server-side domains).
export const COUNTRIES: { code: string; currency: string; lang: Lang }[] = [
  { code: "DE", currency: "EUR", lang: "de" }, { code: "AT", currency: "EUR", lang: "de" },
  { code: "CH", currency: "CHF", lang: "de" }, { code: "NL", currency: "EUR", lang: "nl" },
  { code: "BE", currency: "EUR", lang: "nl" }, { code: "FR", currency: "EUR", lang: "fr" },
  { code: "ES", currency: "EUR", lang: "es" }, { code: "IT", currency: "EUR", lang: "it" },
  { code: "PL", currency: "PLN", lang: "pl" }, { code: "GB", currency: "GBP", lang: "en" },
  { code: "IE", currency: "EUR", lang: "en" }, { code: "US", currency: "USD", lang: "en" },
  { code: "TR", currency: "TRY", lang: "tr" }, { code: "AE", currency: "AED", lang: "en" },
  { code: "SA", currency: "SAR", lang: "en" }, { code: "EG", currency: "EGP", lang: "en" },
];
export const CURRENCIES = ["EUR", "CHF", "PLN", "GBP", "USD", "TRY", "AED", "SAR", "EGP"];
export function countryName(code: string): string {
  try { return new Intl.DisplayNames([localeOf(getLang())], { type: "region" }).of(code.toUpperCase()) ?? code; } catch { return code; }
}
export function countryOf(code: string) { return COUNTRIES.find((c) => c.code === code.toUpperCase()); }

export function CountryPicker({ value, onChange, surface }: { value: string; onChange: (code: string) => void; surface: "header" | "plain" }) {
  useLang();
  const cls = surface === "header"
    ? "min-h-11 rounded-full bg-[var(--header-chip)] px-3 text-sm font-bold text-[var(--header-text)] ring-1 ring-[var(--border)]"
    : "flex min-h-11 w-full items-center rounded-[16px] border border-black/5 dark:border-white/10 bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)]";
  return (
    <select aria-label={t("profile.country")} className={cls} value={COUNTRIES.some((c) => c.code === value.toUpperCase()) ? value.toUpperCase() : "DE"} onChange={(e) => onChange(e.target.value)}>
      {COUNTRIES.map((c) => (<option key={c.code} value={c.code}>{countryName(c.code)} · {c.currency}</option>))}
    </select>
  );
}

// Cash vs installments: one shared segmented control. Cash ranks by
// total one-time cost; installments rank by monthly + total payable
// and always show the extra cost vs cash. A monthly figure is never
// shown as if it were the cash price.
export function PayToggle({ mode, term, onChange }: { mode: "cash" | "installments"; term: number | null; onChange: (m: "cash" | "installments", term: number | null) => void }) {
  useLang();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t("pay.choose")}</span>
      <div className="inline-flex rounded-full bg-[var(--surface-2)] p-1" role="radiogroup" aria-label={t("pay.choose")}>
        <button type="button" role="radio" aria-checked={mode === "cash"} onClick={() => onChange("cash", term)} className={`min-h-9 rounded-full px-3.5 text-sm font-bold ${mode === "cash" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--text)]"}`}>{t("pay.cash")}</button>
        <button type="button" role="radio" aria-checked={mode === "installments"} onClick={() => onChange("installments", term ?? 12)} className={`min-h-9 rounded-full px-3.5 text-sm font-bold ${mode === "installments" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--text)]"}`}>{t("pay.inst")}</button>
      </div>
      {mode === "installments" && (
        <label className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)]">
          {t("pay.term")}
          <select aria-label={t("pay.term")} value={term ?? 12} onChange={(e) => onChange("installments", Number(e.target.value))} className="min-h-9 rounded-full bg-[var(--surface-2)] px-2.5 text-sm font-bold text-[var(--text)]">
            {[3, 6, 12, 24].map((n) => (<option key={n} value={n}>{t("pay.months", { n: String(n) })}</option>))}
          </select>
        </label>
      )}
    </div>
  );
}

export function trustChipCls(label: string | undefined): string {
  if (label === "excellent") return "bg-[#cdf463] text-black";
  if (label === "good") return "bg-[#d9f99d] text-black";
  if (label === "check") return "bg-[#fde68a] text-black";
  if (label === "avoid") return "bg-[#fecaca] text-[#7f1d1d]";
  return "bg-[var(--surface)] text-[var(--dim)]";
}

// ------------------------------------------------- Wait-or-buy verdict
// One calm verdict card per deal report, computed server-side from
// Omar's own recorded price history for the product plus fixed
// sale-season windows — with the basis and an honest confidence level
// printed on the card, and the fake-sale check underneath: the
// biggest "was/RRP" price claimed in the offers vs the highest price
// Owlget has ever recorded for this product.
function VerdictCard({ deal }: { deal: Deal }) {
  useLang();
  const q = useQuery({ queryKey: ["deal-insights", deal.id], queryFn: () => api.dealInsights({ dealId: deal.id }), enabled: deal.offers.length > 0 });
  if (deal.offers.length === 0) return null;
  const d = q.data;
  if (!d) {
    return <div aria-hidden className="mt-3 h-24 animate-pulse rounded-[24px] bg-[var(--surface-2)]" />;
  }
  const chipCls = d.verdict === "buy" ? "bg-[#cdf463] text-black" : d.verdict === "wait" ? "bg-[#ff9d87] text-[#171321]" : "bg-[var(--surface)] text-[var(--text)]";
  const fs = d.fakeSale;
  return (
    <div className="mt-3 rounded-[24px] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-base font-black ${chipCls}`}>
          {d.verdict === "buy" ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : d.verdict === "wait" ? <TrendingDown className="h-5 w-5" aria-hidden /> : <Sparkles className="h-5 w-5" aria-hidden />}
          {t(`verdict.${d.verdict}`)}
        </span>
        <span className="text-xs font-bold text-[var(--dim)]">{t("verdict.confidence", { level: t(`verdict.conf.${d.confidence}`) })}</span>
      </div>
      <ul className="mt-2 grid gap-1 text-sm leading-relaxed text-[var(--text)]">
        {d.historyCount > 0 && d.historyMinCents != null && d.historyAvgCents != null && (
          <li>{t("verdict.historyLine", { n: String(d.historyCount), date: d.historyFirstDate ? fmtDate(d.historyFirstDate) : "", min: fmt(d.historyMinCents), avg: fmt(d.historyAvgCents) })}</li>
        )}
        {d.vsAvgPct != null && d.vsAvgPct < 0 && <li>{t("verdict.vsAvgBelow", { pct: String(Math.abs(d.vsAvgPct)) })}</li>}
        {d.vsAvgPct != null && d.vsAvgPct > 0 && <li>{t("verdict.vsAvgAbove", { pct: String(d.vsAvgPct) })}</li>}
        {d.reasons.includes("noHistory") && <li>{t("verdict.noHistory")}</li>}
        {d.saleNow && d.saleKey && <li>{t("verdict.saleNow", { name: t(`verdict.sale.${d.saleKey}`) })}</li>}
        {!d.saleNow && d.saleDaysAway != null && d.saleKey && <li>{t("verdict.saleSoon", { name: t(`verdict.sale.${d.saleKey}`), n: String(d.saleDaysAway) })}</li>}
      </ul>
      {fs && (
        <div className={`mt-3 rounded-2xl p-3 text-sm leading-relaxed ${fs.flagged === true ? "bg-[#ff9d87]/25 text-[var(--text)] ring-1 ring-[#ff9d87]" : fs.flagged === false ? "bg-[#cdf463]/25 text-[var(--text)] ring-1 ring-[#7cb518]/50" : "bg-[var(--surface)] text-[var(--dim)]"}`} role={fs.flagged === true ? "alert" : undefined}>
          <p className="flex items-start gap-1.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              {fs.flagged === true && t("fake.flagged", { retailer: fs.retailer, was: fmt(fs.claimedWasCents), max: fmt(fs.historyMaxCents ?? 0) })}
              {fs.flagged === false && t("fake.genuine", { retailer: fs.retailer, was: fmt(fs.claimedWasCents), max: fmt(fs.historyMaxCents ?? 0) })}
              {fs.flagged === null && t("fake.unknown", { retailer: fs.retailer, was: fmt(fs.claimedWasCents) })}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------- Coupon finder
// Per-deal coupon hunt: for each retailer in the report (max 3), the
// server searches the live web and returns only codes literally
// found in the evidence — never invented ones. Each code shows its
// expected saving against that retailer's best offer here, a copy
// button, its source page and the check time, plus the honest note
// that only the retailer's checkout can confirm a code. Found codes
// can be saved into the coupon wallet (Own → gift cards & coupons).
type CouponResult = ApiResponse<typeof api, "findCoupons">;

function CouponFinder({ deal }: { deal: Deal }) {
  useLang();
  const queryClient = useQueryClient();
  const [results, setResults] = useState<CouponResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savedCodes, setSavedCodes] = useState<ReadonlySet<string>>(new Set());
  const retailers = useMemo(() => {
    const best = new Map<string, number>();
    for (const o of deal.offers) {
      const cur = best.get(o.retailer);
      if (cur == null || o.priceCents < cur) best.set(o.retailer, o.priceCents);
    }
    return [...best.entries()].slice(0, 3);
  }, [deal.offers]);
  if (retailers.length === 0) return null;

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const out: CouponResult[] = [];
      for (const [retailer] of retailers) out.push(await api.findCoupons({ retailer }));
      setResults(out);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const copyCode = (code: string) => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    }).catch(() => undefined);
  };

  const saveCode = async (retailer: string, c: CouponResult["coupons"][number]) => {
    const discountText = c.pctOff != null ? t("coupon.pctOff", { n: String(c.pctOff) }) : c.fixedOffCents != null ? fmt(c.fixedOffCents) : "";
    try {
      await api.saveCoupon({ title: `${retailer} — ${c.code}`, store: retailer, code: c.code, ...(discountText ? { discountText } : {}) });
      setSavedCodes((s) => new Set(s).add(c.code));
      queryClient.invalidateQueries({ queryKey: ["loyalty"] });
    } catch { /* wallet save is a bonus; the code stays copyable here */ }
  };

  return (
    <div className="mt-3 rounded-[24px] bg-[var(--surface-2)] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
          <Ticket className="h-4 w-4" aria-hidden /> {t("coupon.title")}
        </p>
        {!results && (
          <button type="button" className={`${btnGhost} ms-auto`} onClick={() => void run()} disabled={busy}>
            <Search className={`h-4 w-4 ${busy ? "animate-pulse" : ""}`} aria-hidden /> {busy ? t("coupon.searching") : t("coupon.find")}
          </button>
        )}
        {results && (
          <button type="button" className={`${btnGhost} ms-auto`} onClick={() => void run()} disabled={busy}>
            <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden /> {t("coupon.recheck")}
          </button>
        )}
      </div>
      {!results && <p className="mt-1 text-sm text-[var(--dim)]">{t("coupon.intro")}</p>}
      {err && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{err}</p>}
      {results && (
        <div className="mt-2 grid gap-3">
          {results.map((r) => {
            const price = retailers.find(([name]) => name === r.retailer)?.[1] ?? null;
            return (
              <div key={r.retailer}>
                <p className="text-xs font-bold text-[var(--dim)]">
                  <RetailerLogo name={r.retailer} />{r.retailer} · {t("coupon.checked", { when: new Date(r.checkedAt).toLocaleString(localeOf(getLang()), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
                </p>
                {r.coupons.length === 0 ? (
                  <p className="mt-1 text-sm text-[var(--dim)]">{t("coupon.none", { retailer: r.retailer })}</p>
                ) : (
                  <ul className="mt-1.5 grid gap-2">
                    {r.coupons.map((c) => {
                      const saves = price != null ? (c.pctOff != null ? Math.round((price * c.pctOff) / 100) : c.fixedOffCents) : null;
                      const href = safeHref(c.sourceUrl);
                      return (
                        <li key={c.code} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--surface)] px-3 py-2">
                          <span className="rounded-lg bg-[var(--surface-2)] px-2 py-1 font-mono text-sm font-black tracking-wide text-[var(--text)]">{c.code}</span>
                          <span className="text-sm font-bold text-[var(--text)]">
                            {c.pctOff != null ? t("coupon.pctOff", { n: String(c.pctOff) }) : c.fixedOffCents != null ? fmt(c.fixedOffCents) : ""}
                            {saves != null && saves > 0 && <span className="font-medium text-[var(--dim)]"> · {t("coupon.saves", { amount: fmt(saves) })}</span>}
                          </span>
                          <span className="ms-auto flex flex-wrap gap-1.5">
                            <button type="button" className={btnGhost} onClick={() => copyCode(c.code)} aria-label={`${t("share.copy")}: ${c.code}`}>
                              {copiedCode === c.code ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copiedCode === c.code ? t("share.copied") : t("share.copy")}
                            </button>
                            <button type="button" className={btnGhost} onClick={() => void saveCode(r.retailer, c)} disabled={savedCodes.has(c.code)}>
                              {savedCodes.has(c.code) ? <><Check className="h-4 w-4" aria-hidden /> {t("coupon.saved")}</> : t("coupon.save")}
                            </button>
                            {href && (
                              <a href={href} target="_blank" rel="noreferrer" className={btnGhost} aria-label={`${t("coupon.source")}: ${c.sourceName}`}>
                                {t("coupon.source")}
                              </a>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
          <p className="text-[11px] leading-relaxed text-[var(--dim)]">{t("coupon.honest")}</p>
        </div>
      )}
    </div>
  );
}

function DealCard({ deal }: { deal: Deal }) {
  useLang();
  const queryClient = useQueryClient();
  const [showBuy, setShowBuy] = useState(false);
  const [showBuyFlow, setShowBuyFlow] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // The headline offer is the server's ONE flagged best offer (or
  // the same eligibility derivation for legacy reports) — never
  // offers[0]: a scanned link leads its report, and an out-of-stock
  // or unasked-refurbished first row must never headline the card.
  // `best` gates the Best price header; `hasOffers` gates the
  // action buttons (the buy flows enforce eligibility themselves).
  const best = clientBestOffer(deal.offers, deal.query);
  const hasOffers = deal.offers.length > 0;
  // Junk queries (a greeting or a couple of stray words typed into
  // chat — "Hello") never headline the report when a real offer
  // exists: the card names the exact product the retailer named.
  const junkQuery = /^\s*(hello|hi|hey|hallo|test|ok|okay|yo)\b/i.test(deal.query) || deal.query.trim().length <= 3;
  const displayTitle = junkQuery && best?.title ? best.title : dealTitle(deal.query);
  const saving =
    deal.budgetCents != null && deal.bestPriceCents != null
      ? deal.budgetCents - deal.bestPriceCents
      : null;

  const negotiate = useMutation({
    mutationFn: () => api.draftNegotiation({ dealId: deal.id, language: localeOf(getLang()) }),
    onSuccess: (r) => {
      setDraft(r.message);
      queryClient.invalidateQueries({ queryKey: ["deals"] });
    },
    onError: (e) =>
      setDraft(t("deal.draftErr", { msg: e instanceof Error ? e.message : t("common.error") })),
  });
  const [negMsg, setNegMsg] = useState<string | null>(null);
  const negotiateOffer = useMutation({
    mutationFn: (o: Deal["offers"][number]) =>
      api.createNegotiation({
        productName: dealTitle(deal.query),
        retailer: o.retailer,
        dealRequestId: deal.id,
        ...(deal.budgetCents != null ? { targetPriceCents: deal.budgetCents } : {}),
      }),
    onSuccess: (r) => {
      setNegMsg(t("deal.negReady", { retailer: r.negotiation.retailer }));
      queryClient.invalidateQueries();
    },
    onError: (e) => setNegMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const startGroup = useMutation({
    mutationFn: () =>
      api.createGroupBuy({
        productName: dealTitle(deal.query),
        creatorName:
          queryClient.getQueryData<ApiResponse<typeof api, "getProfile">>(["profile"])?.profile?.name?.trim() || t("msg.you"),
        dealRequestId: deal.id,
        ...(deal.budgetCents != null ? { targetPriceCents: deal.budgetCents } : {}),
      }),
    onSuccess: (r) => {
      setNegMsg(t("deal.groupStarted", { code: r.group.code }));
      queryClient.invalidateQueries();
    },
    onError: (e) => setNegMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const setStatus = useMutation({
    mutationFn: (status: "approved" | "dismissed" | "report") =>
      api.setDealStatus({ dealId: deal.id, status }),
    onSuccess: () => { setActionError(null); queryClient.invalidateQueries(); },
    onError: (e) => setActionError(e instanceof Error ? e.message : t("common.error")),
  });
  const remove = useMutation({
    mutationFn: () => api.deleteDealRequest({ dealId: deal.id }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setActionError(e instanceof Error ? e.message : t("common.error")),
  });

  const shownDraft = draft ?? deal.negotiationDraft;
  // Payment display follows the saved profile preference. Reading
  // the query cache once at mount raced the profile fetch (empty
  // cache → always "cash"), so subscribe and sync like AskOwlget.
  const profQ = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile({}) });
  const [payMode, setPayMode] = useState<"cash" | "installments">("cash");
  const [payTerm, setPayTerm] = useState<number | null>(12);
  useEffect(() => { const pr = profQ.data?.profile; if (pr) { setPayMode(pr.payMode); setPayTerm(pr.payTermMonths ?? 12); } }, [profQ.data]);
  const trustedOffers = deal.offers.filter((o) => !o.isRisky);
  const riskyOffers = deal.offers.filter((o) => o.isRisky);
  const displayOffers = [...trustedOffers].sort((a, b) => {
    if (payMode === "installments") {
      const am = a.monthlyCents ?? Number.MAX_SAFE_INTEGER; const bm = b.monthlyCents ?? Number.MAX_SAFE_INTEGER;
      if (am !== bm) return am - bm;
      return (a.totalPayableCents ?? a.totalCents) - (b.totalPayableCents ?? b.totalCents);
    }
    return a.totalCents - b.totalCents || (b.trustScore ?? 0) - (a.trustScore ?? 0);
  });
  // The "cheapest" badge is NOT computed here: the server stamps
  // exactly one offer per report with isBestPrice (the cheapest
  // headline-eligible offer — never out of stock, never refurbished
  // unless asked), and every surface renders the badge from that
  // one flag, so the badge, the "Best price" header and the Buy
  // pick can never contradict each other again.

  return (
    <article className="rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
            {displayTitle}
          </h3>
          <p className="text-xs text-[var(--dim)]">
            {new Date(deal.createdAt).toLocaleDateString(localeOf(getLang()), {
              day: "numeric",
              month: "short",
            })}
            {deal.budgetCents != null && <> · {t("deal.budget", { amount: fmt(deal.budgetCents) })}</>}
            {safeHref(deal.inputUrl) && (
              <>
                {" · "}
                <a
                  href={safeHref(deal.inputUrl)!}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {t("deal.yourLink")}
                </a>
              </>
            )}
          </p>
        </div>
        <span
          className={
            deal.status === "bought"
              ? "rounded-full bg-[var(--lime)] px-2.5 py-1 text-xs font-bold text-[var(--on-lime)]"
              : deal.status === "approved"
                ? "rounded-full bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-[var(--on-accent)]"
                : deal.status === "dismissed"
                  ? "rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--dim)]"
                  : "rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)]"
          }
        >
          {deal.status === "bought"
            ? t("deal.status.bought")
            : deal.status === "approved"
              ? t("buy.pendingTitle")
              : deal.status === "dismissed"
                ? t("deal.status.dismissed")
                : t("deal.status.report")}
        </span>
      </div>

      {best && (
        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-1">
          <div>
            <p className="text-xs font-medium text-[var(--dim)]">{t("deal.best")}</p>
            <p className="font-display text-3xl font-extrabold text-[var(--text)]">
              {fmt(deal.bestPriceCents)}
            </p>
          </div>
          {saving != null && saving > 0 && (
            <p className="flex items-center gap-1 pb-1 text-sm font-bold text-[var(--accent)]">
              <TrendingDown className="h-4 w-4" aria-hidden />
              {t("deal.under", { amount: fmt(saving) })}
            </p>
          )}
          {saving != null && saving < 0 && (
            <p className="pb-1 text-sm font-medium text-[var(--amber)]">
              {t("deal.over", { amount: fmt(-saving) })}
            </p>
          )}
        </div>
      )}

      {deal.verdict && (
        <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
          {deal.verdict}
        </p>
      )}

      {!isCarDeal(deal) && deal.offers.length > 0 && (
        <div className="mt-4"><PayToggle mode={payMode} term={payTerm} onChange={(m, tm) => { setPayMode(m); setPayTerm(tm); }} /></div>
      )}
      {isCarDeal(deal) ? (
        <CarDealBody deal={deal} />
      ) : displayOffers.length > 0 ? (
        <div className="mt-3 overflow-x-auto rounded-[24px] bg-[var(--surface-2)] p-2">
          <table className="w-full min-w-[340px] text-sm">
            <thead>
              <tr className="bg-[var(--surface-2)] text-left text-xs text-[var(--dim)]">
                <th scope="col" className="px-3 py-2 font-medium">{t("deal.retailer")}</th>
                <th scope="col" className="px-3 py-2 font-medium">{t("deal.note")}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{t("deal.price")}</th>
              </tr>
            </thead>
            <tbody>
              {displayOffers.map((o, i) => (
                <tr
                  key={`${o.retailer}-${i}`}
                  className={`border-t border-black/5 dark:border-white/10 ${o.stock === "out" ? "opacity-55" : ""}`}
                >
                  <td className="px-3 py-2 font-medium text-[var(--text)]">
                    {o.imageUrl && <img src={o.imageUrl} alt={o.title ?? o.retailer} loading="lazy" className="mr-2 inline-block h-10 w-10 rounded-xl object-cover align-middle" />}
                    {offerHref(o) ? (
                      <a
                        href={offerHref(o)!}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-[var(--accent)] underline-offset-2"
                      >
                        <RetailerLogo name={o.retailer} />{o.retailer}
                        {o.urlKind === "search" && <span className="ml-1.5 rounded-full bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dim)]">{t("offer.search")}</span>}
                      </a>
                    ) : (
                      <><RetailerLogo name={o.retailer} />{o.retailer}</>
                    )}
                    {o.isBestPrice && (
                      <span className="ml-2 rounded-full bg-[var(--lime)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-lime)]">
                        {t("deal.cheapest")}
                      </span>
                    )}
                    {/* The offer's EXACT product title, visible in the
                        row itself — the retailer's own name for the
                        product, not just the shop's name. */}
                    {o.title && o.title.trim() && o.title.trim() !== o.retailer && (
                      <span className="mt-0.5 block text-xs font-semibold leading-snug text-[var(--text)]">{o.title}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[var(--dim)]">
                    {o.note}
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      {o.trustLabel && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${trustChipCls(o.trustLabel)}`} title={(o.trustReasons ?? []).join(" · ")}>
                          <ShieldCheck className="h-3 w-3" aria-hidden /> {t(`trust.${o.trustLabel}`)}{o.trustScore != null ? ` · ${o.trustScore}` : ""}
                        </span>
                      )}
                      {o.verifiedFromSource && (
                        <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.verified")}</span>
                      )}
                      {o.apiSource && (
                        <span className="rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.viaApi", { name: o.apiSource })}</span>
                      )}
                      {o.stock === "in_stock" && <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.inStock")}</span>}
                      {o.stock === "low" && <span className="rounded-full bg-[#fde68a] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.lowStock")}</span>}
                      {o.stock === "out" && <span className="rounded-full bg-[#fecaca] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.outStock")}</span>}
                      {/* Stock is always labelled explicitly: when the
                          source page stated nothing, the row says so
                          ("Stock not confirmed") instead of showing
                          no badge and implying availability. */}
                      {(!o.stock || o.stock === "unknown") && <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.stockUnknown")}</span>}
                      {o.condition === "refurbished" && <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.refurbished")}</span>}
                    </span>
                    {(o.sellerName || o.sellerRatingPct != null || o.sellerVerified || o.sellerTopRated) && (
                      <span className="mt-1 block text-[11px] leading-relaxed">
                        {o.sellerName ? `${t("trust.seller", { name: o.sellerName })} · ` : ""}
                        {o.sellerRatingPct != null ? t("trust.rating", { pct: String(o.sellerRatingPct), n: o.sellerReviews != null ? o.sellerReviews.toLocaleString(localeOf(getLang())) : "—" }) : t("trust.notVerified")}
                        {o.sellerTopRated ? ` · ${t("trust.topRated")}` : o.sellerVerified ? ` · ${t("trust.verifiedSeller")}` : ""}
                        {o.sellerLocation ? ` · ${o.sellerLocation}` : ""}
                        {o.returnsPolicy ? ` · ${o.returnsPolicy}` : ""}
                      </span>
                    )}
                    {(o.trustReasons ?? []).length > 0 && (
                      <span className="mt-0.5 block text-[11px] leading-relaxed">{(o.trustReasons ?? []).join(" · ")}</span>
                    )}
                    {o.reviewRating != null && (
                      <span className="mt-0.5 block text-[11px] font-bold">{t("offer.reviews", { rating: o.reviewRating.toFixed(1), n: String(o.reviewCount ?? 0) })}</span>
                    )}
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      {o.score > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-bold text-black" title={t("deals.scoreWhy")}>
                          <Sparkles className="h-3 w-3" aria-hidden /> {t("deals.score", { n: String(o.score) })}
                        </span>
                      )}
                      {o.sellerType === "aggregator" && (
                        <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("deals.aggregator")}</span>
                      )}
                      {/* Negotiate only where a seller can chat back:
                          seller-chat marketplaces (eBay, Kleinanzeigen,
                          Alibaba, AliExpress, Vinted, …). Shops and
                          comparison sites get no haggle button. */}
                      {MARKETPLACE_RE.test(o.retailer) && (
                        <button
                          type="button"
                          className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 text-[11px] font-bold text-[var(--text)]"
                          disabled={negotiateOffer.isPending}
                          onClick={() => negotiateOffer.mutate(o)}
                        >
                          <MessagesSquare className="h-3 w-3" aria-hidden /> {t("deals.negotiate")}
                        </button>
                      )}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-[var(--text)]">
                    {payMode === "installments" && o.monthlyCents != null ? (
                      <>
                        {t("pay.perMonth", { amount: fmt(o.monthlyCents), n: String(o.termMonths ?? payTerm ?? 12) })}
                        <span className="block text-[11px] font-medium text-[var(--dim)]">
                          {o.totalPayableCents != null ? t("pay.totalPayable", { total: fmt(o.totalPayableCents) }) : ""}
                          {o.totalPayableCents != null && o.totalPayableCents > o.totalCents ? ` · ${t("pay.extraVsCash", { amount: fmt(o.totalPayableCents - o.totalCents) })}` : ""}
                          {o.financeProvider ? ` · ${t("pay.via", { name: o.financeProvider })}` : ""}
                          {o.aprPercent != null ? ` · ${t("pay.apr", { n: String(o.aprPercent) })}` : ""}
                        </span>
                        <span className="block text-[11px] font-medium text-[var(--dim)]">{t("pay.cashPrice", { amount: fmt(o.totalCents) })}</span>
                        {getCurrency() !== "EUR" && <span className="block text-[11px] font-medium text-[var(--dim)]">{t("offer.original", { amount: fmtEurOriginal(o.totalCents) })}</span>}
                      </>
                    ) : (
                      <>
                        {fmt(o.priceCents)}
                        <span className="block text-[11px] font-medium text-[var(--dim)]">
                          {o.deliveryCents != null
                            ? t("deals.totalLine", { total: fmt(o.totalCents), delivery: o.deliveryCents === 0 ? t("deals.freeDelivery") : fmt(o.deliveryCents) })
                            : t("deals.totalNoDelivery", { total: fmt(o.totalCents) })}
                        </span>
                        {o.monthlyCents != null && (
                          <span className="block text-[11px] font-medium text-[var(--dim)]">
                            {t("pay.perMonth", { amount: fmt(o.monthlyCents), n: String(o.termMonths ?? 12) })}
                            {o.totalPayableCents != null ? ` · ${t("pay.totalPayable", { total: fmt(o.totalPayableCents) })}` : ""}
                          </span>
                        )}
                        {payMode === "installments" && o.monthlyCents == null && (
                          <span className="block text-[11px] font-medium text-[var(--dim)]">{t("pay.noInst")}</span>
                        )}
                        {getCurrency() !== "EUR" && <span className="block text-[11px] font-medium text-[var(--dim)]">{t("offer.original", { amount: fmtEurOriginal(o.totalCents) })}</span>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-3 pb-1 pt-2 text-[11px] leading-relaxed text-[var(--dim)]">{t("deals.affiliate")}</p>
        </div>
      ) : (
        <p className="mt-3 rounded-[20px] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--dim)]">
          {t("deal.noPrice")}
        </p>
      )}

      {!isCarDeal(deal) && <CouponFinder deal={deal} />}

      {!isCarDeal(deal) && <VerdictCard deal={deal} />}

      {!isCarDeal(deal) && riskyOffers.length > 0 && (
        <div className="mt-3 rounded-[24px] bg-[#fff1f2] p-3 dark:bg-[#3f1d24]" role="alert">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><ShieldCheck className="h-4 w-4" aria-hidden /> {t("trust.riskySection")}</p>
          <ul className="mt-2 grid gap-1.5">
            {riskyOffers.map((o, i) => (
              <li key={`risky-${o.retailer}-${i}`} className="text-sm text-[var(--text)]">
                {offerHref(o) ? (<a href={offerHref(o)!} target="_blank" rel="noreferrer" className="font-semibold underline decoration-[var(--danger)] underline-offset-2"><RetailerLogo name={o.retailer} />{o.retailer} — {fmt(o.totalCents)}</a>) : (<span className="font-semibold"><RetailerLogo name={o.retailer} />{o.retailer} — {fmt(o.totalCents)}</span>)}
                {o.isBestPrice && (
                  <span className="ml-2 rounded-full bg-[var(--lime)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-lime)]">
                    {t("deal.cheapest")}
                  </span>
                )}
                {o.title && o.title.trim() && o.title.trim() !== o.retailer && (
                  <span className="block text-xs font-semibold leading-snug">{o.title}</span>
                )}
                <span className="block text-xs text-[var(--dim)]">{t("trust.risky")} {(o.trustReasons ?? []).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!isCarDeal(deal) && <PriceHistoryCard query={deal.query} />}

      {shownDraft && (
        <div className="mt-4 rounded-[20px] border border-black/5 dark:border-white/10 bg-[var(--surface-2)] p-4 rounded-[24px]">
          <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
            <MessagesSquare className="h-4 w-4" aria-hidden />
            {t("deal.draftTitle")}
          </p>
          <textarea
            aria-label={t("deal.draftAria")}
            className="mt-2 w-full rounded-[16px] border border-black/5 dark:border-white/10 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]"
            rows={4}
            value={shownDraft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            type="button"
            className={btnGhost}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shownDraft);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden /> {t("chat.copied")}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden /> {t("chat.copy")}
              </>
            )}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {deal.status === "report" && hasOffers && (
          <>
            {/* No standalone "approve" here: approving IS the buy
                flow below (one approval → Pending payment → checkout
                handoff). A bare status flip was the dead-end Omar
                hit — it marked deals approved with no checkout, no
                Pending payment state and nothing filed. */}
            {deal.offers.some((o) => MARKETPLACE_RE.test(o.retailer)) && (
              <button
                type="button"
                className={btnGhost}
                onClick={() => negotiate.mutate()}
                disabled={negotiate.isPending}
              >
                <MessagesSquare className="h-4 w-4" aria-hidden />
                {negotiate.isPending ? t("deal.drafting") : t("deal.negotiate")}
              </button>
            )}
          </>
        )}
        {deal.status !== "bought" && hasOffers && (
          <button
            type="button"
            className={btnPrimary}
            aria-expanded={showBuyFlow}
            onClick={() => setShowBuyFlow((s) => !s)}
          >
            <CreditCard className="h-4 w-4" aria-hidden /> {t("chat.buyCta")}
            <ChevronDown className="h-4 w-4" aria-hidden />
          </button>
        )}
        {deal.status !== "bought" && hasOffers && (
          <button
            type="button"
            className={btnGhost}
            aria-expanded={showBuy}
            onClick={() => setShowBuy((s) => !s)}
          >
            <PackageCheck className="h-4 w-4" aria-hidden /> {t("deal.boughtBtn")}
            <ChevronDown className="h-4 w-4" aria-hidden />
          </button>
        )}
        {deal.status !== "bought" && hasOffers && (
          <button
            type="button"
            className={btnGhost}
            onClick={() => startGroup.mutate()}
            disabled={startGroup.isPending}
          >
            <Users className="h-4 w-4" aria-hidden /> {t("deal.groupBuy")}
          </button>
        )}
        {deal.status === "report" && (
          <button
            type="button"
            className={btnGhost}
            onClick={() => setStatus.mutate("dismissed")}
            disabled={setStatus.isPending}
          >
            <X className="h-4 w-4" aria-hidden /> {t("deal.dismiss")}
          </button>
        )}
        {(deal.status === "dismissed" || deal.status === "approved") && (
          <button
            type="button"
            className={btnGhost}
            onClick={() => setStatus.mutate("report")}
            disabled={setStatus.isPending}
          >
            {t("deal.reopen")}
          </button>
        )}
        <button
          type="button"
          className={btnGhost}
          aria-label={t("deal.delete", { name: deal.query })}
          onClick={() => remove.mutate()}
          disabled={remove.isPending}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {actionError && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{actionError}</p>}
      {negMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{negMsg}</p>}
      {showBuyFlow && hasOffers && <BuyFlowCard dealId={deal.id} />}
      {showBuy && hasOffers && <BuyForm deal={deal} onClose={() => setShowBuy(false)} />}
    </article>
  );
}

function BuyForm({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const queryClient = useQueryClient();
  // The form DEFAULTS to the server's ONE flagged best offer —
  // never blindly to offers[0]: a scanned link leads its report, so
  // the first row can be the priciest page the user happened to scan
  // (the live test defaulted to Conrad €242.86 over eBay €159.99).
  // The fallback for reports saved before the flag existed applies
  // the SAME eligibility rule via clientBestOfferIndex: exclude
  // out-of-stock AND refurbished/used/B-Ware unless the query asked
  // for refurbished. When nothing is eligible the index is -1 and
  // NO offer is preselected — never offers[0] as a headline default;
  // the user must pick explicitly (out-of-stock stays disabled).
  const cheapestIdx = clientBestOfferIndex(deal.offers, deal.query);
  const [offerIdx, setOfferIdx] = useState(cheapestIdx);
  // The filed product name is the EXACT name the retailer/manufacturer
  // gave the product (the offer's source-page title) — never the raw
  // chat/search text. The user can still edit it before saving; when
  // they switch offers, an untouched name follows the new offer.
  const [name, setName] = useState(() => (cheapestIdx >= 0 ? deal.offers[cheapestIdx]?.title?.trim() : undefined) || dealTitle(deal.query));
  const [nameEdited, setNameEdited] = useState(false);
  const [category, setCategory] = useState(() => (isCarDeal(deal) ? "Motors" : "Tech"));
  const [purchaseDate, setPurchaseDate] = useState(todayStr());
  const [warrantyEnd, setWarrantyEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const offer = offerIdx >= 0 ? deal.offers[offerIdx] : undefined;

  const buy = useMutation({
    mutationFn: async () => {
      if (!offer) throw new Error(t("err.pickOffer"));
      return api.approveDealPurchase({
        dealId: deal.id,
        retailer: offer.retailer,
        // What the user actually pays is the total incl. delivery —
        // the same figure buyDealForMe files from chat. Filing the
        // bare shelf price understated the library value and the
        // price-protection baseline.
        priceCents: offer.totalCents || offer.priceCents,
        name: name.trim(),
        category,
        purchaseDate,
        ...(warrantyEnd ? { warrantyEndDate: warrantyEnd } : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      onClose();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("err.savePurchase")),
  });

  return (
    <form
      className="mt-4 grid gap-3 rounded-[20px] border border-black/5 dark:border-white/10 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (!name.trim()) {
          setError(t("err.buyName"));
          return;
        }
        buy.mutate();
      }}
    >
      <div className="sm:col-span-2">
        <label htmlFor={`buy-offer-${deal.id}`} className={labelCls}>
          {t("form.whichOffer")}
        </label>
        <select
          id={`buy-offer-${deal.id}`}
          className={inputCls}
          value={offerIdx >= 0 ? offerIdx : ""}
          onChange={(e) => {
            const idx = Number(e.target.value);
            setOfferIdx(idx);
            if (!nameEdited) {
              const next = deal.offers[idx];
              if (next?.title?.trim()) setName(next.title.trim());
            }
          }}
        >
          {offerIdx < 0 && <option value="" disabled>{t("err.pickOffer")}</option>}
          {deal.offers.map((o, i) => (
            <option key={i} value={i} disabled={o.stock === "out"}>
              {o.retailer} — {fmt(o.totalCents || o.priceCents)}{o.stock === "out" ? ` — ${t("offer.outStock")}` : o.stock === "low" ? ` — ${t("offer.lowStock")}` : o.stock === "in_stock" ? ` — ${t("offer.inStock")}` : ` — ${t("offer.stockUnknown")}`}{o.condition === "refurbished" ? ` — ${t("offer.refurbished")}` : ""}
            </option>
          ))}
        </select>
      </div>
      <Field label={t("form.productName")}>
        <input
          aria-label={t("form.productName")}
          {...FIELDS.approveDealPurchase.name}
          className={inputCls}
          value={name}
          onChange={(e) => { setName(e.target.value); setNameEdited(true); }}
        />
      </Field>
      <CategorySelect
        id={`buy-cat-${deal.id}`}
        label={t("wish.category")}
        value={category}
        onChange={setCategory}
      />
      <Field label={t("form.purchaseDate")}>
        <input
          aria-label={t("form.purchaseDate")}
          type="date"
          className={inputCls}
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
        />
      </Field>
      <Field label={t("form.warrantyEndsOpt")}>
        <input
          aria-label={t("form.warrantyEnds")}
          type="date"
          className={inputCls}
          value={warrantyEnd}
          onChange={(e) => setWarrantyEnd(e.target.value)}
        />
      </Field>
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className={btnPrimary} disabled={buy.isPending}>
          <PackageCheck className="h-4 w-4" aria-hidden />
          {buy.isPending ? t("common.saving") : t("form.addLibrary")}
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ Cars
// Motors end to end: a structured car search over the worldwide car
// marketplaces + auctions, verified listing cards (photo, price, km,
// year, fuel, gearbox, location, seller — only what the listing's own
// page states), true-cost and landed-cost ESTIMATES with editable
// assumptions, scam flags from the report's own numbers, history +
// viewing checklists, and price tracking through the wishlist.
function isCarDeal(deal: Deal): boolean {
  return deal.offers.some((o) => o.carYear != null || o.carKm != null || o.carFuel != null || o.carAuction);
}
const CAR_MAKES = ["Volkswagen", "BMW", "Mercedes-Benz", "Audi", "Opel", "Ford", "Toyota", "Honda", "Nissan", "Renault", "Peugeot", "Citroën", "Fiat", "Skoda", "Seat", "Cupra", "Hyundai", "Kia", "Mazda", "Volvo", "Tesla", "Porsche", "Ferrari", "Lamborghini", "Land Rover", "Jaguar", "Mini", "Smart", "Dacia", "Suzuki", "Mitsubishi", "Subaru", "Lexus", "Alfa Romeo", "Jeep", "Chevrolet", "Dodge", "Cadillac", "Polestar", "MG", "BYD"];
const CAR_MARKET_CODES = ["DE", "AT", "CH", "GB", "US", "FR", "IT", "ES", "NL", "PL", "AE", "IN", "AU"];

function CarSearchForm() {
  useLang();
  const queryClient = useQueryClient();
  const profQ = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile({}) });
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [fuel, setFuel] = useState("");
  const [gearbox, setGearbox] = useState("");
  const [maxKm, setMaxKm] = useState("");
  const [budget, setBudget] = useState("");
  const [location, setLocation] = useState("");
  const [market, setMarket] = useState("");
  const [auctions, setAuctions] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<Deal | null>(null);
  useEffect(() => {
    const c = profQ.data?.profile?.country;
    if (c && !market && CAR_MARKET_CODES.includes(c.toUpperCase())) setMarket(c.toUpperCase());
  }, [profQ.data, market]);
  const search = useMutation({
    mutationFn: () =>
      api.runCarSearch({
        make: make.trim(),
        model: model.trim(),
        ...(yearFrom ? { yearFrom: Number(yearFrom) } : {}),
        ...(yearTo ? { yearTo: Number(yearTo) } : {}),
        ...(fuel ? { fuel } : {}),
        ...(gearbox ? { gearbox } : {}),
        ...(maxKm ? { maxKm: Number(maxKm.replace(/[^\d]/g, "")) } : {}),
        ...(budget ? { budgetCents: parseEurToCents(budget) ?? undefined } : {}),
        ...(location.trim() ? { location: location.trim() } : {}),
        ...(market ? { market } : {}),
        includeAuctions: auctions,
        language: localeOf(getLang()),
      }),
    onSuccess: (r) => {
      setResult(r.deal);
      queryClient.invalidateQueries({ queryKey: ["deals"] });
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!make.trim()) { setErr(t("car.errMake")); return; }
    if (budget && parseEurToCents(budget) == null) { setErr(t("deals.ask.errBudget")); return; }
    search.mutate();
  };
  return (
    <section aria-label={t("car.title")} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03]">
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text)]">
        <Car className="h-5 w-5" aria-hidden /> {t("car.title")}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("car.sub")}</p>
      <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
        <Field label={t("car.make")}>
          <input aria-label={t("car.make")} {...FIELDS.runCarSearch.make} className={inputCls} value={make} onChange={(e) => setMake(e.target.value)} list="car-makes" autoComplete="off" />
          <datalist id="car-makes">{CAR_MAKES.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        <Field label={t("car.model")}>
          <input aria-label={t("car.model")} {...FIELDS.runCarSearch.model} className={inputCls} value={model} onChange={(e) => setModel(e.target.value)} autoComplete="off" />
        </Field>
        <Field label={t("car.yearFrom")}>
          <input aria-label={t("car.yearFrom")} className={inputCls} inputMode="numeric" placeholder="2018" value={yearFrom} onChange={(e) => setYearFrom(e.target.value.replace(/[^\d]/g, "").slice(0, 4))} />
        </Field>
        <Field label={t("car.yearTo")}>
          <input aria-label={t("car.yearTo")} className={inputCls} inputMode="numeric" placeholder="2023" value={yearTo} onChange={(e) => setYearTo(e.target.value.replace(/[^\d]/g, "").slice(0, 4))} />
        </Field>
        <Field label={t("car.fuel")}>
          <select aria-label={t("car.fuel")} className={inputCls} value={fuel} onChange={(e) => setFuel(e.target.value)}>
            <option value="">{t("car.any")}</option>
            <option value="Petrol">{t("car.fuel.petrol")}</option>
            <option value="Diesel">{t("car.fuel.diesel")}</option>
            <option value="Electric">{t("car.fuel.electric")}</option>
            <option value="Hybrid">{t("car.fuel.hybrid")}</option>
            <option value="LPG">{t("car.fuel.lpg")}</option>
          </select>
        </Field>
        <Field label={t("car.gearbox")}>
          <select aria-label={t("car.gearbox")} className={inputCls} value={gearbox} onChange={(e) => setGearbox(e.target.value)}>
            <option value="">{t("car.any")}</option>
            <option value="Manual">{t("car.gear.manual")}</option>
            <option value="Automatic">{t("car.gear.automatic")}</option>
          </select>
        </Field>
        <Field label={t("car.maxKm")}>
          <input aria-label={t("car.maxKm")} className={inputCls} inputMode="numeric" placeholder="100000" value={maxKm} onChange={(e) => setMaxKm(e.target.value)} />
        </Field>
        <Field label={t("car.budget")}>
          <input aria-label={t("car.budget")} className={inputCls} inputMode="decimal" placeholder="20000" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </Field>
        <Field label={t("car.location")}>
          <input aria-label={t("car.location")} className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="off" />
        </Field>
        <Field label={t("car.market")}>
          <select aria-label={t("car.market")} className={inputCls} value={market || "DE"} onChange={(e) => setMarket(e.target.value)}>
            {CAR_MARKET_CODES.map((c) => (
              <option key={c} value={c}>{countryName(c) !== c ? `${countryName(c)} (${c})` : c}</option>
            ))}
          </select>
        </Field>
        <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-[var(--text)] sm:col-span-2">
          <input type="checkbox" className="h-5 w-5 accent-[#7cb518]" checked={auctions} onChange={(e) => setAuctions(e.target.checked)} />
          {t("car.auctions")}
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className={btnPrimary} disabled={search.isPending}>
            <Search className="h-4 w-4" aria-hidden /> {search.isPending ? t("car.searching") : t("car.search")}
          </button>
          {err && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{err}</p>}
        </div>
      </form>
      {result && result.id === -1 && (
        <p role="status" className="mt-3 rounded-[20px] bg-[var(--surface-2)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">{result.verdict}</p>
      )}
    </section>
  );
}

function numInput(v: string, fallback: number): number {
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function TrueCostPanel({ offer }: { offer: ClientOffer }) {
  useLang();
  const fuelKey = (offer.carFuel ?? "").toLowerCase();
  const isEv = /elektr|electric|ev\b/.test(fuelKey);
  const isDiesel = /diesel/.test(fuelKey);
  const isHybrid = /hybrid/.test(fuelKey);
  const price = offer.priceCents;
  const [insurance, setInsurance] = useState(String(price < 500000 ? 600 : price < 1500000 ? 850 : price < 3000000 ? 1200 : 1600));
  const [tax, setTax] = useState(isEv ? "0" : isDiesel ? "220" : isHybrid ? "60" : "120");
  const [use, setUse] = useState(isEv ? "18" : isDiesel ? "6" : isHybrid ? "5" : "7.5");
  const [kmYear, setKmYear] = useState("15000");
  const [fuelPrice, setFuelPrice] = useState(isEv ? "0.34" : isDiesel ? "1.66" : "1.78");
  const [maint, setMaint] = useState("600");
  const [years, setYears] = useState("4");
  const [downPct, setDownPct] = useState("20");
  const [apr, setApr] = useState("6.9");
  const [term, setTerm] = useState("60");
  const insC = Math.round(numInput(insurance, 0) * 100);
  const taxC = Math.round(numInput(tax, 0) * 100);
  const maintC = Math.round(numInput(maint, 0) * 100);
  const fuelYearC = Math.round((numInput(use, 0) / 100) * numInput(kmYear, 0) * numInput(fuelPrice, 0) * 100);
  const runningC = insC + taxC + maintC + fuelYearC;
  const yrs = Math.max(1, Math.min(15, Math.round(numInput(years, 4))));
  const cashTotalC = price + runningC * yrs;
  const downC = Math.round(price * (Math.min(90, numInput(downPct, 20)) / 100));
  const principal = price - downC;
  const r = numInput(apr, 0) / 100 / 12;
  const n = Math.max(1, Math.round(numInput(term, 60)));
  const monthlyC = r > 0 ? Math.round((principal * r) / (1 - Math.pow(1 + r, -n))) : Math.round(principal / n);
  const totalPayableC = downC + monthlyC * n;
  const finTotalC = totalPayableC + runningC * yrs;
  const fld = (label: string, v: string, set: (s: string) => void, step = "any") => (
    <Field label={label}>
      <input aria-label={label} className={inputCls} inputMode="decimal" step={step} value={v} onChange={(e) => set(e.target.value)} />
    </Field>
  );
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface)] p-3.5">
      <p className="text-sm font-bold text-[var(--text)]">{t("car.tc.title")}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{t("car.tc.note")}</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {fld(t("car.tc.insurance"), insurance, setInsurance)}
        {fld(t("car.tc.tax"), tax, setTax)}
        {fld(t("car.tc.fuelUse"), use, setUse)}
        {fld(t("car.tc.kmYear"), kmYear, setKmYear, "1")}
        {fld(t("car.tc.fuelPrice"), fuelPrice, setFuelPrice)}
        {fld(t("car.tc.maint"), maint, setMaint)}
        {fld(t("car.tc.years"), years, setYears, "1")}
      </div>
      <dl className="mt-3 grid gap-1 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.fuelYear")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(fuelYearC)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.runningYear")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(runningC)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.totalCost", { n: String(yrs) })}</dt><dd className="font-display text-base font-extrabold text-[var(--text)]">{fmt(cashTotalC)}</dd></div>
      </dl>
      <p className="mt-3 text-sm font-bold text-[var(--text)]">{t("car.tc.finance")}</p>
      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {fld(t("car.tc.down"), String(Math.round(downC / 100)), (s) => setDownPct(String(Math.min(90, Math.max(0, (numInput(s, 0) * 10000) / Math.max(1, price))))), "1")}
        {fld(t("car.tc.apr"), apr, setApr)}
        {fld(t("car.tc.term"), term, setTerm, "1")}
      </div>
      <dl className="mt-3 grid gap-1 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.monthly")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(monthlyC)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.totalPayable")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(totalPayableC)} <span className="text-xs text-[var(--dim)]">({t("car.tc.extraVsCash")}: {fmt(Math.max(0, totalPayableC - price))})</span></dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.cashTotal", { n: String(yrs) })}</dt><dd className="font-semibold text-[var(--text)]">{fmt(cashTotalC)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.tc.finTotal", { n: String(yrs) })}</dt><dd className="font-display text-base font-extrabold text-[var(--text)]">{fmt(finTotalC)}</dd></div>
      </dl>
      <a href="https://www.check24.de/kfz-versicherung/" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-bold text-[var(--text)]">
        <CompanyChip name="CHECK24" /> {t("car.tc.insuranceLink")}
      </a>
    </div>
  );
}

function LandedCostPanel({ offer }: { offer: ClientOffer }) {
  useLang();
  const [feePct, setFeePct] = useState("10");
  const [shipping, setShipping] = useState("1200");
  const [dutyPct, setDutyPct] = useState(offer.carPriceNote ? "10" : "0");
  const [vatPct, setVatPct] = useState("19");
  const bid = offer.priceCents;
  const feeC = Math.round(bid * (numInput(feePct, 0) / 100));
  const shipC = Math.round(numInput(shipping, 0) * 100);
  const customs = bid + shipC;
  const dutyC = Math.round(customs * (numInput(dutyPct, 0) / 100));
  const vatC = Math.round((customs + dutyC) * (numInput(vatPct, 0) / 100));
  const total = bid + feeC + shipC + dutyC + vatC;
  const fld = (label: string, v: string, set: (s: string) => void) => (
    <Field label={label}>
      <input aria-label={label} className={inputCls} inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} />
    </Field>
  );
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface)] p-3.5">
      <p className="text-sm font-bold text-[var(--text)]">{t("car.lc.title")}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{t("car.lc.note")}</p>
      {(offer.carTitleStatus === "salvage" || offer.carAuction) && (
        <p role="alert" className="mt-2 rounded-2xl bg-[#fff1f2] px-3 py-2 text-[13px] font-medium leading-relaxed text-[var(--text)] dark:bg-[#3f1d24]">{t("car.lc.salvageWarn")}</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {fld(t("car.lc.feePct"), feePct, setFeePct)}
        {fld(t("car.lc.shipping"), shipping, setShipping)}
        {fld(t("car.lc.dutyPct"), dutyPct, setDutyPct)}
        {fld(t("car.lc.vatPct"), vatPct, setVatPct)}
      </div>
      <dl className="mt-3 grid gap-1 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.lc.bid")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(bid)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.lc.total")}</dt><dd className="font-display text-base font-extrabold text-[var(--text)]">{fmt(total)}</dd></div>
      </dl>
    </div>
  );
}

function CarOfferCard({ offer, deal }: { offer: ClientOffer; deal: Deal }) {
  useLang();
  const queryClient = useQueryClient();
  const [showCost, setShowCost] = useState(false);
  const [showLanded, setShowLanded] = useState(false);
  const [tracked, setTracked] = useState(false);
  const [negMsg, setNegMsg] = useState<string | null>(null);
  const negotiateOffer = useMutation({
    mutationFn: () =>
      api.createNegotiation({
        productName: offer.title ?? dealTitle(deal.query),
        retailer: offer.retailer,
        dealRequestId: deal.id > 0 ? deal.id : undefined,
        ...(deal.budgetCents != null ? { targetPriceCents: deal.budgetCents } : {}),
      }),
    onSuccess: (r) => {
      setNegMsg(t("deal.negReady", { retailer: r.negotiation.retailer }));
      queryClient.invalidateQueries();
    },
    onError: (e) => setNegMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const track = useMutation({
    mutationFn: () =>
      api.addWishlistItem({
        name: offer.title ?? dealTitle(deal.query),
        category: "Motors",
        ...(offer.url ? { productUrl: offer.url } : {}),
        targetPriceCents: offer.priceCents,
      }),
    onSuccess: () => {
      setTracked(true);
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (e) => setNegMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const href = safeHref(offer.url);
  const specs: string[] = [
    offer.carYear != null ? String(offer.carYear) : t("car.notStated"),
    offer.carKm != null ? t("car.km", { n: offer.carKm.toLocaleString(localeOf(getLang())) }) : t("car.notStated"),
    offer.carFuel ?? t("car.notStated"),
    offer.carGearbox ?? t("car.notStated"),
  ];
  return (
    <article className={`overflow-hidden rounded-[22px] bg-[var(--surface-2)] ${offer.isRisky ? "ring-2 ring-[var(--danger)]" : ""}`}>
      {offer.imageUrl ? (
        <img src={offer.imageUrl} alt={offer.title ?? offer.retailer} loading="lazy" className="h-44 w-full object-cover" />
      ) : (
        <div className="flex h-24 items-center justify-center bg-[var(--surface)]" aria-hidden>
          <Car className="h-10 w-10 text-[var(--dim)]" />
        </div>
      )}
      <div className="p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center text-sm font-bold text-[var(--text)]"><RetailerLogo name={offer.retailer} />{offer.retailer}</span>
          {offer.isBestPrice && (
            <span className="rounded-full bg-[var(--lime)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-lime)]">{t("deal.cheapest")}</span>
          )}
          {offer.carAuction && (
            <span className="rounded-full bg-[#fde68a] px-2 py-0.5 text-[11px] font-bold text-black">{t("car.auction")}</span>
          )}
          {offer.carTitleStatus === "salvage" && (
            <span className="rounded-full bg-[#fecaca] px-2 py-0.5 text-[11px] font-bold text-black">{t("car.salvage")}</span>
          )}
          {offer.carSellerKind && (
            <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">
              {offer.carSellerKind === "dealer" ? t("car.dealer") : offer.carSellerKind === "private" ? t("car.private") : t("car.auction")}
            </span>
          )}
          {offer.trustLabel && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${trustChipCls(offer.trustLabel)}`} title={(offer.trustReasons ?? []).join(" · ")}>
              <ShieldCheck className="h-3 w-3" aria-hidden /> {t(`trust.${offer.trustLabel}`)}{offer.trustScore != null ? ` · ${offer.trustScore}` : ""}
            </span>
          )}
        </div>
        {offer.title && <h4 className="font-display mt-1.5 text-[17px] font-extrabold leading-snug tracking-tight text-[var(--text)]">{offer.title}</h4>}
        <p className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">{fmt(offer.priceCents)}</p>
        {offer.carPriceNote && <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{offer.carPriceNote}</p>}
        <p className="mt-2 flex flex-wrap gap-1.5">
          {specs.map((s, i) => (
            <span key={i} className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text)]">{s}</span>
          ))}
          {(offer.sellerLocation || offer.sellerName) && (
            <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text)]">
              {[offer.sellerName, offer.sellerLocation].filter(Boolean).join(" · ")}
            </span>
          )}
        </p>
        {(offer.trustReasons ?? []).length > 0 && (
          <ul className="mt-2 grid gap-1">
            {(offer.trustReasons ?? []).map((r, i) => (
              <li key={i} className="flex gap-1.5 text-xs leading-relaxed text-[var(--text)]"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--amber)]" aria-hidden /> {r}</li>
            ))}
          </ul>
        )}
        {offer.carAuction && offer.carTitleStatus !== "salvage" && (
          <p className="mt-1.5 text-xs text-[var(--dim)]">{t("car.titleUnknown")}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {href && (
            <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-bold text-[var(--text)]">
              {t("car.viewListing")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
            </a>
          )}
          {MARKETPLACE_RE.test(offer.retailer) && (
            <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-bold text-[var(--text)]" disabled={negotiateOffer.isPending} onClick={() => negotiateOffer.mutate()}>
              <MessagesSquare className="h-3.5 w-3.5" aria-hidden /> {t("deals.negotiate")}
            </button>
          )}
          <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-bold text-[var(--text)]" disabled={track.isPending || tracked} onClick={() => track.mutate()}>
            <TrendingDown className="h-3.5 w-3.5" aria-hidden /> {tracked ? t("car.tracked") : t("car.track")}
          </button>
          <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-bold text-[var(--text)]" aria-expanded={showCost} onClick={() => setShowCost((s) => !s)}>
            <Calculator className="h-3.5 w-3.5" aria-hidden /> {t("car.trueCost")}
          </button>
          {(offer.carAuction || offer.carPriceNote) && (
            <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13px] font-bold text-[var(--text)]" aria-expanded={showLanded} onClick={() => setShowLanded((s) => !s)}>
              <Ship className="h-3.5 w-3.5" aria-hidden /> {t("car.landed")}
            </button>
          )}
        </div>
        {negMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{negMsg}</p>}
        {showCost && <TrueCostPanel offer={offer} />}
        {showLanded && <LandedCostPanel offer={offer} />}
      </div>
    </article>
  );
}

function CarChecklists({ dealId }: { dealId: number }) {
  useLang();
  const storeKey = `owlget-car-checks-${dealId}`;
  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(window.localStorage.getItem(storeKey) ?? "{}") as Record<string, boolean>; } catch { return {}; }
  });
  const toggle = (id: string) => {
    setChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try { window.localStorage.setItem(storeKey, JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  };
  const group = (title: string, prefix: string, keys: string[]) => (
    <div className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
      <p className="text-sm font-bold text-[var(--text)]">{title}</p>
      <ul className="mt-2 grid gap-1.5">
        {keys.map((k) => {
          const id = `${prefix}.${k}`;
          return (
            <li key={id}>
              <label className="flex min-h-9 items-start gap-2.5 text-sm leading-relaxed text-[var(--text)]">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#7cb518]" checked={!!checks[id]} onChange={() => toggle(id)} aria-label={t(`car.${id}`)} />
                <span>{t(`car.${id}`)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2">
      {group(t("car.hist.title"), "hist", ["1", "2", "3", "4", "5", "6"])}
      {group(t("car.view.title"), "view", ["1", "2", "3", "4", "5", "6"])}
    </div>
  );
}

function CarDealBody({ deal }: { deal: Deal }) {
  useLang();
  const risky = deal.offers.filter((o) => o.isRisky);
  const normal = deal.offers.filter((o) => !o.isRisky);
  return (
    <div className="mt-3">
      <div className="grid gap-3 lg:grid-cols-2">
        {normal.map((o, i) => <CarOfferCard key={`${o.retailer}-${i}`} offer={o} deal={deal} />)}
      </div>
      {risky.length > 0 && (
        <div className="mt-3 rounded-[24px] bg-[#fff1f2] p-3 dark:bg-[#3f1d24]" role="alert">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><ShieldCheck className="h-4 w-4" aria-hidden /> {t("trust.riskySection")}</p>
          <div className="mt-2 grid gap-3 lg:grid-cols-2">
            {risky.map((o, i) => <CarOfferCard key={`risky-${o.retailer}-${i}`} offer={o} deal={deal} />)}
          </div>
        </div>
      )}
      <CarChecklists dealId={deal.id} />
    </div>
  );
}

// ------------------------------------------- One-prompt agent (free rails)
// ONE prompt runs the whole pipeline server-side (runOnePromptAgent):
// understand → search web + Shopify's free Shop catalog → compare →
// negotiation draft → buy prepared. ONE approval
// (prepareAgentCheckout) then opens the deepest free checkout that
// exists for the picked offer: a real Shop MCP checkout, the store's
// own UCP checkout, or a Stagehand/browser-use handoff package for
// the user's own machine. Payment is always the user's, on the
// store's page — the panel says so, and lists the honest limits.
type AgentRun = ApiResponse<typeof api, "runOnePromptAgent">;
type AgentCheckout = ApiResponse<typeof api, "prepareAgentCheckout">;

function fmtForeign(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat(localeOf(getLang()), { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

function CopyBlock({ label, text, copyKey, copied, onCopy }: { label: string; text: string; copyKey: string; copied: string | null; onCopy: (key: string, text: string) => void }) {
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{label}</p>
        <button type="button" onClick={() => onCopy(copyKey, text)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 text-xs font-bold ring-1 ring-[var(--border)] transition-transform active:scale-95">
          <Copy className="h-3.5 w-3.5" aria-hidden /> {copied === copyKey ? t("agent.copied") : t("agent.copy")}
        </button>
      </div>
      <pre className="msg-scroll mt-1.5 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-[var(--surface)] p-3 text-[11.5px] leading-relaxed ring-1 ring-[var(--border)]">{text}</pre>
    </div>
  );
}

function OnePromptAgent() {
  useLang();
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [run, setRun] = useState<AgentRun | null>(null);
  const [checkout, setCheckout] = useState<AgentCheckout | null>(null);
  const [filed, setFiled] = useState<ApiResponse<typeof api, "confirmDealBought"> | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [ucpUrl, setUcpUrl] = useState("");
  const [ucpErr, setUcpErr] = useState<string | null>(null);
  const [ucpRes, setUcpRes] = useState<ApiResponse<typeof api, "checkUcpSupport"> | null>(null);

  const statusQ = useQuery({ queryKey: ["agent-status"], queryFn: () => api.getAgentStatus({}), staleTime: 5 * 60 * 1000 });

  const runMut = useMutation({
    mutationFn: async () => api.runOnePromptAgent({ prompt: prompt.trim(), language: localeOf(getLang()) }),
    onSuccess: (res) => {
      setRun(res);
      setCheckout(null);
      setFiled(null);
      queryClient.invalidateQueries();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const approveMut = useMutation({
    mutationFn: async () => {
      if (!run) throw new Error(t("common.error"));
      return api.prepareAgentCheckout({ dealId: run.deal.id, ...(run.quote.offerUrl ? { offerUrl: run.quote.offerUrl } : {}) });
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const confirmMut = useMutation({
    mutationFn: async () => {
      if (!run) throw new Error(t("common.error"));
      return api.confirmDealBought({ dealId: run.deal.id, ...(run.quote.offerUrl ? { offerUrl: run.quote.offerUrl } : {}) });
    },
    onSuccess: (r) => {
      setFiled(r);
      queryClient.invalidateQueries();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const ucpMut = useMutation({
    mutationFn: async () => api.checkUcpSupport({ url: ucpUrl.trim() }),
    onSuccess: (res) => setUcpRes(res),
    onError: (e) => setUcpErr(e instanceof Error ? e.message : t("common.error")),
  });

  const onCopy = (key: string, text: string) => {
    const done = () => {
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => setErr(t("common.error")));
    } else {
      setErr(t("common.error"));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (prompt.trim().length < 3) {
      setErr(t("agent.errPrompt"));
      return;
    }
    runMut.mutate();
  };

  const onApprove = () => {
    setErr(null);
    // Popup-safe, same rule as the Buy card: the tab opens inside
    // the tap and navigates once the server prepared the checkout;
    // a self-handle (in-app webview) counts as blocked and the
    // ready panel's real link below is the way out.
    const win = window.open("about:blank", "_blank");
    const openedNewTab = !!win && win !== window;
    approveMut.mutate(undefined, {
      onSuccess: (r) => {
        setCheckout(r);
        queryClient.invalidateQueries();
        if (openedNewTab && win) {
          try { win.location.href = r.checkoutUrl; } catch { /* tab already navigated/closed */ }
        }
      },
      onError: () => { if (openedNewTab && win) { try { win.close(); } catch { /* ignore */ } } },
    });
  };

  const quoteOffer = run?.quote.offerUrl ? run.deal.offers.find((o) => o.url === run.quote.offerUrl) : undefined;
  const st = statusQ.data;

  return (
    <section aria-label={t("agent.badge")} className="relative overflow-hidden rounded-[22px] bg-[var(--surface)] p-4 shadow-[0_16px_40px_rgba(23,18,33,0.10)] sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#cdf463]/25" />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#cdf463] px-3 py-1 text-[11px] font-bold tracking-wide text-black">
            <Bot className="h-3.5 w-3.5" aria-hidden /> {t("agent.badge")}
          </span>
          {st && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--dim)]" role="status">
              <span className={`h-2 w-2 rounded-full ${st.shopMcpLive ? "bg-[#7cb518]" : "bg-[#ff8a9a]"}`} aria-hidden />
              {st.shopMcpLive ? t("agent.shopLive") : t("agent.shopDown")}
              <span aria-hidden>·</span> Gemini {st.geminiConnected ? t("agent.brainOn") : t("agent.brainOff")}
              <span aria-hidden>·</span> Groq {st.groqConnected ? t("agent.brainOn") : t("agent.brainOff")}
            </span>
          )}
        </div>
        <h2 className="font-display mt-2 text-[22px] font-black leading-[1.05] tracking-tight sm:text-[28px]">{t("agent.title")}</h2>
        <p className="mt-1.5 max-w-xl text-[13.5px] font-medium leading-snug text-[var(--dim)]">{t("agent.sub")}</p>

        <form onSubmit={submit} className="mt-3 grid gap-2.5">
          <div>
            <label htmlFor="agent-prompt" className="mb-1.5 block pl-2 text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">{t("agent.promptLabel")}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="agent-prompt"
                {...FIELDS.runOnePromptAgent.prompt}
                className="min-h-[52px] min-w-0 flex-1 rounded-full bg-[var(--surface-2)] px-5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
                placeholder={t("agent.promptPh")}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                autoComplete="off"
              />
              <button type="submit" className={btnLime} disabled={runMut.isPending}>
                {runMut.isPending ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> : <Bot className="h-4 w-4" aria-hidden />}
                {runMut.isPending ? t("agent.running") : t("agent.run")}
              </button>
            </div>
          </div>
        </form>
        {err && <p className="mt-2 text-sm font-bold text-[var(--danger)]" role="alert">{err}</p>}

        {run && (
          <div className="mt-4 grid gap-3">
            <ol className="grid gap-1.5" aria-label={t("agent.badge")}>
              {run.steps.map((s) => (
                <li key={s.key} className="flex items-start gap-2 text-sm">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${s.state === "done" ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
                    {s.state === "done" ? <Check className="h-3 w-3" aria-hidden /> : <span aria-hidden>–</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="font-bold">{t(`agent.step.${s.key}`)}</span>
                    {s.state === "skipped" && <span className="text-[var(--dim)]"> · {t("agent.skipped")}</span>}
                    <span className="block text-[13px] leading-snug text-[var(--dim)]">{s.detail}</span>
                  </span>
                </li>
              ))}
            </ol>

            <p className="rounded-2xl bg-[var(--surface-2)] px-3.5 py-3 text-sm leading-relaxed">{run.deal.verdict}</p>

            {run.deal.negotiationDraft && (
              <details className="rounded-2xl bg-[var(--surface-2)] px-3.5 py-3">
                <summary className="cursor-pointer text-sm font-bold">{t("agent.negTitle")}</summary>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--dim)]">{run.deal.negotiationDraft}</p>
              </details>
            )}

            {run.quote.eligible && !checkout && !filed && (
              <div className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
                <p className="font-display text-base font-extrabold">{t("agent.bestTitle")}</p>
                <div className="mt-2.5 flex items-center gap-3">
                  {quoteOffer?.imageUrl ? (
                    <img src={quoteOffer.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#cdf463] text-black"><OwlMark size={26} beak="#3d2320" /></span>
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-[15px] font-extrabold leading-snug">{run.quote.productTitle}</p>
                    {run.quote.retailer && <p className="mt-0.5 flex items-center text-sm font-bold"><RetailerLogo name={run.quote.retailer} />{run.quote.retailer}</p>}
                  </div>
                </div>
                <dl className="mt-3 grid gap-1.5 text-sm">
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("buy.price")}</dt><dd className="font-bold">{fmt(run.quote.priceCents)}</dd></div>
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("chat.buyDelivery")}</dt><dd className="font-bold">{run.quote.deliveryCents == null ? t("buy.deliveryAtCheckout") : run.quote.deliveryCents === 0 ? t("buy.deliveryFree") : fmt(run.quote.deliveryCents)}</dd></div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-1.5"><dt className="font-bold">{run.quote.deliveryAtCheckout ? t("buy.totalPlusDelivery") : t("chat.buyTotal")}</dt><dd className="font-display text-lg font-black">{fmt(run.quote.totalCents)}</dd></div>
                </dl>
                {run.quote.isRisky && (
                  <p className="mt-2 flex items-start gap-1.5 text-[13px] font-bold leading-relaxed" role="alert"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {t("buy.riskTitle")} — {t("buy.riskFlag")}</p>
                )}
                <p className="mt-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#cdf463]/30 px-2.5 py-1 text-[11px] font-extrabold ring-1 ring-[#cdf463]/50">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {t(`agent.route.${run.route.kind}`)}
                  </span>
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--dim)]">{run.route.detail}</p>
                <button type="button" className={`${btnPrimary} mt-3 w-full justify-center`} disabled={approveMut.isPending} onClick={onApprove}>
                  <CreditCard className="h-4 w-4" aria-hidden /> {approveMut.isPending ? t("agent.approving") : t("agent.approve")}
                </button>
              </div>
            )}

            {checkout && !filed && (
              <div className="rounded-[20px] bg-[#cdf463]/15 p-3.5 ring-1 ring-[#cdf463]/40">
                <p className="flex items-center gap-2 font-display text-base font-extrabold"><Clock className="h-4 w-4" aria-hidden /> {t("agent.checkoutReady")} · {t("buy.pendingTitle")}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed">{checkout.note}</p>
                {checkout.checkoutTotalCents != null && checkout.checkoutCurrency && checkout.checkoutCurrency !== "EUR" && (
                  <p className="mt-1.5 text-[13.5px] font-bold leading-relaxed" role="note">{t("agent.storeTotal", { amount: fmtForeign(checkout.checkoutTotalCents, checkout.checkoutCurrency), retailer: checkout.retailer, currency: checkout.checkoutCurrency })}</p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <a href={checkout.checkoutUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--text)] px-4 text-sm font-bold text-[var(--bg)] transition-transform active:scale-95">
                    {checkout.route === "browser_agent" ? t("agent.openProduct") : t("agent.openCheckout")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                  </a>
                  <button type="button" className={btnPrimary} disabled={confirmMut.isPending} onClick={() => { setErr(null); confirmMut.mutate(); }}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden /> {confirmMut.isPending ? t("chat.buyWorking") : t("buy.confirmPaid")}
                  </button>
                </div>
                {checkout.handoff && (
                  <div className="mt-3 rounded-2xl bg-[var(--surface)] p-3.5 ring-1 ring-[var(--border)]">
                    <p className="flex items-center gap-2 font-display text-sm font-extrabold"><Bot className="h-4 w-4" aria-hidden /> {t("agent.handoffTitle")}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{t("agent.handoffBody")}</p>
                    <CopyBlock label={t("agent.taskLabel")} text={checkout.handoff.task} copyKey="task" copied={copied} onCopy={onCopy} />
                    <p className="mt-3 text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{t("agent.stopRules")}</p>
                    <ul className="mt-1 grid gap-1">
                      {checkout.handoff.stopRules.map((r) => (
                        <li key={r} className="flex items-start gap-1.5 text-[13px] leading-snug"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {r}</li>
                      ))}
                    </ul>
                    <CopyBlock label="Stagehand (TypeScript)" text={checkout.handoff.stagehandTs} copyKey="stagehand" copied={copied} onCopy={onCopy} />
                    <CopyBlock label="browser-use (Python)" text={checkout.handoff.browserUsePy} copyKey="browseruse" copied={copied} onCopy={onCopy} />
                  </div>
                )}
              </div>
            )}

            {filed && (
              <div className="rounded-[20px] bg-[#cdf463]/25 p-3.5" role="status">
                <p className="flex items-center gap-2 font-display text-base font-extrabold"><CheckCircle2 className="h-5 w-5 text-[#7cb518]" aria-hidden /> {t("chat.buyDoneTitle")}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed">{t("chat.buyDoneBody", { retailer: filed.retailer, total: fmt(filed.totalCents), date: fmtDate(filed.protectionUntil) })} {t("agent.filedNote")}</p>
              </div>
            )}

            <div className="rounded-2xl bg-[var(--surface-2)] px-3.5 py-3">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{t("agent.limitsTitle")}</p>
              <ul className="mt-1.5 grid gap-1">
                {run.limits.map((l) => (
                  <li key={l} className="flex items-start gap-1.5 text-[13px] leading-snug text-[var(--dim)]"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {l}</li>
                ))}
              </ul>
              <button type="button" className={`${btnGhost} mt-2.5`} onClick={() => { setRun(null); setCheckout(null); setFiled(null); setPrompt(""); setErr(null); }}>
                <RotateCcw className="h-4 w-4" aria-hidden /> {t("agent.newRun")}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 border-t border-[var(--border)] pt-3.5">
          <p className="font-display text-sm font-extrabold">{t("agent.ucpTitle")}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">{t("agent.ucpSub")}</p>
          <form
            className="mt-2 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setUcpErr(null);
              setUcpRes(null);
              if (ucpUrl.trim().length < 4) { setUcpErr(t("agent.errPrompt")); return; }
              ucpMut.mutate();
            }}
          >
            <input
              id="agent-ucp-url"
              {...FIELDS.checkUcpSupport.url}
              aria-label={t("agent.ucpTitle")}
              className="min-h-[48px] min-w-0 flex-1 rounded-full bg-[var(--surface-2)] px-5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
              placeholder={t("agent.ucpPh")}
              value={ucpUrl}
              onChange={(e) => setUcpUrl(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className={btnGhost} disabled={ucpMut.isPending}>
              <Globe className="h-4 w-4" aria-hidden /> {ucpMut.isPending ? t("agent.ucpChecking") : t("agent.ucpCheck")}
            </button>
          </form>
          {ucpErr && <p className="mt-2 text-sm font-bold text-[var(--danger)]" role="alert">{ucpErr}</p>}
          {ucpRes && (
            <p className="mt-2 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5 text-[13.5px] font-bold leading-relaxed" role="status">
              {ucpRes.supported
                ? t("agent.ucpYes", { host: ucpRes.host, version: ucpRes.version ?? "", caps: ucpRes.capabilities.map((c) => c.replace("dev.ucp.", "").replace("dev.shopify.", "shopify:")).join(", "), handlers: ucpRes.paymentHandlers.join(", ") })
                : t("agent.ucpNo", { host: ucpRes.host })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function DealsView() {
  useLang();
  const deals = useQuery({
    queryKey: ["deals"],
    queryFn: () => api.listDealRequests({ limit: 30 }),
  });
  // Products | Cars: the homepage Cars band sets the stored mode
  // before navigating here; the toggle itself remembers the choice.
  const [mode, setMode] = useState<"products" | "cars">(() => {
    try { return window.localStorage.getItem("owlget-deals-mode") === "cars" ? "cars" : "products"; } catch { return "products"; }
  });
  const pickMode = (m: "products" | "cars") => {
    setMode(m);
    try { window.localStorage.setItem("owlget-deals-mode", m); } catch { /* private mode */ }
  };
  return (
    <div className="grid min-w-0 gap-3 [&>*]:min-w-0">
      <div className="flex w-fit rounded-full bg-[var(--surface)] p-1 shadow-[0_8px_24px_rgba(23,18,33,0.06)]" role="group" aria-label={`${t("car.mode.products")} / ${t("car.mode.cars")}`}>
        <button type="button" aria-pressed={mode === "products"} onClick={() => pickMode("products")} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-transform active:scale-95 ${mode === "products" ? "bg-[var(--lime)] text-[var(--on-lime)]" : "text-[var(--text)]"}`}>
          <Tag className="h-4 w-4" aria-hidden /> {t("car.mode.products")}
        </button>
        <button type="button" aria-pressed={mode === "cars"} onClick={() => pickMode("cars")} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-transform active:scale-95 ${mode === "cars" ? "bg-[var(--lime)] text-[var(--on-lime)]" : "text-[var(--text)]"}`}>
          <Car className="h-4 w-4" aria-hidden /> {t("car.mode.cars")}
        </button>
      </div>
      {mode === "cars" ? <CarSearchForm /> : <><OnePromptAgent /><AskOwlget onDone={() => {}} /></>}
      {deals.isPending && <p className="text-sm text-[var(--dim)]">{t("deal.loading")}</p>}
      {deals.error && (
        <p className="text-sm text-[var(--danger)]">{t("deal.loadErr")}</p>
      )}
      {deals.data && deals.data.deals.length === 0 && (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" aria-hidden />}
          title={t("deal.noneTitle")}
          body={t("deal.noneBody")}
        />
      )}
      {deals.data?.deals.map((d) => <DealCard key={d.id} deal={d} />)}
      <NegotiationsSection />
    </div>
  );
}

// ------------------------------------------------------------------ Wishlist
function WishlistView() {
  useLang();
  const queryClient = useQueryClient();
  const items = useQuery({
    queryKey: ["wishlist"],
    queryFn: () => api.listWishlist({}),
  });
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Tech");
  const [url, setUrl] = useState("");
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [checkMsg, setCheckMsg] = useState<Record<number, string>>({});

  const add = useMutation({
    mutationFn: async () => {
      const targetCents = target.trim() ? parseEurToCents(target) : null;
      return api.addWishlistItem({
        name: name.trim(),
        category,
        ...(url.trim() ? { productUrl: url.trim() } : {}),
        ...(targetCents != null ? { targetPriceCents: targetCents } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
    },
    onSuccess: () => {
      setName("");
      setUrl("");
      setTarget("");
      setNote("");
      setShowAdd(false);
      queryClient.invalidateQueries();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("err.addItem")),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteWishlistItem({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const check = useMutation({
    mutationFn: (id: number) => api.checkWishlistPrice({ id }),
    onSuccess: (r, id) => {
      setCheckMsg((m) => ({
        ...m,
        [id]: r.found
          ? t("wish.checkFound", { price: fmt(r.currentPriceCents), retailer: r.retailer ?? t("wish.aRetailer") })
          : t("wish.checkNone"),
      }));
      queryClient.invalidateQueries();
    },
    onError: (e, id) =>
      setCheckMsg((m) => ({
        ...m,
        [id]: t("wish.checkFailed", { msg: e instanceof Error ? e.message : t("common.error") }),
      })),
  });

  return (
    <div className="grid gap-4">
      {!showAdd && (
        <div>
          <button type="button" className={btnPrimary} aria-expanded={false} onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" aria-hidden /> {t("wish.addTitle")}
          </button>
        </div>
      )}
      {showAdd && (
      <form
        className="rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          if (!name.trim()) {
            setError(t("err.wishWhat"));
            return;
          }
          if (target.trim() && parseEurToCents(target) == null) {
            setError(t("err.wishTarget"));
            return;
          }
          add.mutate();
        }}
      >
        <h2 className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
          {t("wish.addTitle")}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label={t("wish.product")}>
            <input
              aria-label={t("wish.product")}
              {...FIELDS.addWishlistItem.name}
              className={inputCls}
              placeholder="e.g. Dyson V15 Detect"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <CategorySelect id="wish-cat" label={t("wish.category")} value={category} onChange={setCategory} />
          <Field label={t("wish.link")}>
            <input
              aria-label={t("wish.link")}
              {...FIELDS.addWishlistItem.productUrl}
              className={inputCls}
              placeholder="https://…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </Field>
          <Field label={t("wish.target")}>
            <input
              aria-label={t("wish.target")}
              className={inputCls}
              placeholder="e.g. 449"
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t("wish.note")}>
              <input
                aria-label={t("wish.note")}
                {...FIELDS.addWishlistItem.note}
                className={inputCls}
                placeholder={t("wish.notePh")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
          </div>
        </div>
        <div className="mt-3 grid gap-2">
          <FormError message={error} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={btnPrimary} disabled={add.isPending}>
              <Plus className="h-4 w-4" aria-hidden />
              {add.isPending ? t("wish.adding") : t("wish.add")}
            </button>
            <button type="button" className={btnGhost} onClick={() => setShowAdd(false)}>
              {t("common.cancel")}
            </button>
          </div>
        </div>
      </form>
      )}

      {items.isPending && <p className="text-sm text-[var(--dim)]">{t("wish.loading")}</p>}
      {items.data && items.data.items.length === 0 && (
        <EmptyState
          icon={<Heart className="h-5 w-5" aria-hidden />}
          title={t("wish.emptyTitle")}
          body={t("wish.emptyBody")}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.data?.items.map((item) => (
          <WishCard
            key={item.id}
            item={item}
            checkMsg={checkMsg[item.id]}
            checking={check.isPending && check.variables === item.id}
            onCheck={() => check.mutate(item.id)}
            onRemove={() => remove.mutate(item.id)}
          />
        ))}
      </div>
    </div>
  );
}

function WishCard({
  item,
  checkMsg,
  checking,
  onCheck,
  onRemove,
}: {
  item: WishItem;
  checkMsg?: string;
  checking: boolean;
  onCheck: () => void;
  onRemove: () => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [url, setUrl] = useState(item.productUrl ?? "");
  const [target, setTarget] = useState(
    item.targetPriceCents != null ? String(item.targetPriceCents / 100) : "",
  );
  const [note, setNote] = useState(item.note ?? "");
  const atTarget =
    item.targetPriceCents != null &&
    item.currentPriceCents != null &&
    item.currentPriceCents <= item.targetPriceCents;

  const save = useMutation({
    mutationFn: async () =>
      api.updateWishlistItem({
        id: item.id,
        name: name.trim(),
        category,
        productUrl: url.trim() ? url.trim() : null,
        targetPriceCents: target.trim() ? parseEurToCents(target) : null,
        note: note.trim() ? note.trim() : null,
      }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries();
    },
  });

  return (
    <article className="flex flex-col rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4">
      <div className="flex items-start justify-between gap-2">
        {(() => {
          const photo = deckPhoto(item.name);
          return photo ? (
            <img src={photo.img} alt={t(photo.altKey)} className="h-14 w-14 shrink-0 rounded-[18px] object-cover shadow-inner ring-1 ring-black/5" loading="lazy" />
          ) : (
            <CatTile category={item.category} />
          );
        })()}
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] font-bold tracking-tight text-[var(--text)]">
            {item.productUrl ? (
              <a href={safeHref(item.productUrl) ?? undefined} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                {item.name}
              </a>
            ) : (
              item.name
            )}
          </h3>
          <p className="text-xs text-[var(--dim)]">
            {catLabel(item.category)}
            {item.retailer ? ` · ${t("wish.seenAt", { retailer: item.retailer })}` : ""}
          </p>
          {item.retailer && companyLogo(item.retailer) && (
            <span className="mt-1 block"><CompanyChip name={item.retailer} /></span>
          )}
        </div>
        {atTarget && (
          <span className="rounded-full bg-[var(--lime)] px-2.5 py-1 text-xs font-bold text-[var(--on-lime)]">
            {t("wish.atTarget")}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end gap-5">
        <div>
          <p className="text-xs text-[var(--dim)]">{t("wish.current")}</p>
          <p className="font-display text-2xl font-bold text-[var(--text)]">
            {fmt(item.currentPriceCents)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--dim)]">{t("wish.yourTarget")}</p>
          <p className="font-display text-xl font-extrabold tracking-tight text-[var(--accent)]">
            {fmt(item.targetPriceCents)}
          </p>
        </div>
      </div>
      {item.note && <p className="mt-2 text-sm text-[var(--dim)]">{item.note}</p>}
      <p className="mt-1 text-xs text-[var(--dim)]">
        {item.lastCheckedAt
          ? t("wish.lastChecked", { when: new Date(item.lastCheckedAt).toLocaleString(localeOf(getLang()), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })
          : t("wish.notChecked")}
      </p>
      {checkMsg && <p className="mt-2 text-sm font-medium text-[var(--accent)]">{checkMsg}</p>}

      {editing ? (
        <form
          className="mt-3 grid gap-3 border-t border-black/5 dark:border-white/10 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <Field label={t("wish.product")}>
            <input aria-label={t("wish.product")} {...FIELDS.updateWishlistItem.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <CategorySelect id={`wish-edit-cat-${item.id}`} label={t("wish.category")} value={category} onChange={setCategory} />
          <Field label={t("wish.link")}>
            <input aria-label={t("wish.link")} {...FIELDS.updateWishlistItem.productUrl} className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
          <Field label={t("wish.targetShort")}>
            <input aria-label={t("wish.targetShort")} className={inputCls} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </Field>
          <Field label={t("form.notes")}>
            <input aria-label={t("form.notes")} {...FIELDS.updateWishlistItem.note} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending}>
              {t("wish.save")}
            </button>
            <button type="button" className={btnGhost} onClick={() => setEditing(false)}>
              {t("wish.cancel")}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <button type="button" className={btnPrimary} onClick={onCheck} disabled={checking}>
            <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} aria-hidden />
            {checking ? t("wish.checking") : t("wish.check")}
          </button>
          <button type="button" className={btnGhost} onClick={() => setEditing(true)}>
            {t("wish.edit")}
          </button>
          <button
            type="button"
            className={btnGhost}
            aria-label={t("wish.remove", { name: item.name })}
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}
    </article>
  );
}

// ------------------------------------------------------------------- Library
function LibraryView({ ask }: { ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const items = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const [showForm, setShowForm] = useState(false);
  const [tool, setTool] = useState("receipt");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Tech");
  const [retailer, setRetailer] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(todayStr());
  const [price, setPrice] = useState("");
  const [warrantyEnd, setWarrantyEnd] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [repairGuide, setRepairGuide] = useState("");
  const [spareParts, setSpareParts] = useState("");
  const [serial, setSerial] = useState("");
  const [modelNumber, setModelNumber] = useState("");
  const [ean, setEan] = useState("");
  const [mpn, setMpn] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  async function scanPhoto(file: File) {
    setScanning(true);
    setScanMsg(null);
    try {
      const { dataBase64, mimeType } = await fileToBase64(file);
      const res = await api.scanReceiptImage({ dataBase64, mimeType });
      if (res.found) {
        if (res.name) setName(res.name);
        if (res.category && CATEGORIES.includes(res.category)) setCategory(res.category);
        if (res.retailer) setRetailer(res.retailer);
        if (res.purchaseDate) setPurchaseDate(res.purchaseDate);
        if (res.priceEur != null) setPrice(String(res.priceEur));
        if (res.warrantyEndDate) setWarrantyEnd(res.warrantyEndDate);
        if (res.serialNumber) setSerial(res.serialNumber);
        setShowForm(true);
        setScanMsg(t("lib.scanFilled", { summary: res.summary }));
      } else {
        setScanMsg(res.summary);
      }
    } catch {
      setScanMsg(t("err.scanFailed"));
    } finally {
      setScanning(false);
    }
  }

  const add = useMutation({
    mutationFn: async () =>
      api.addOwnedItem({
        name: name.trim(),
        category,
        purchaseDate,
        pricePaidCents: parseEurToCents(price) ?? 0,
        ...(retailer.trim() ? { retailer: retailer.trim() } : {}),
        ...(warrantyEnd ? { warrantyEndDate: warrantyEnd } : {}),
        ...(manualUrl.trim() ? { manualUrl: manualUrl.trim() } : {}),
        ...(repairGuide.trim() ? { repairGuide: repairGuide.trim() } : {}),
        ...(spareParts.trim() ? { spareParts: spareParts.trim() } : {}),
        ...(serial.trim() ? { serialNumber: serial.trim() } : {}),
        ...(modelNumber.trim() ? { modelNumber: modelNumber.trim() } : {}),
        ...(ean.trim() ? { ean: ean.trim() } : {}),
        ...(mpn.trim() ? { mpn: mpn.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      }),
    onSuccess: () => {
      setShowForm(false);
      setName("");
      setRetailer("");
      setPrice("");
      setWarrantyEnd("");
      setManualUrl("");
      setRepairGuide("");
      setSpareParts("");
      setSerial("");
      setModelNumber("");
      setEan("");
      setMpn("");
      setNotes("");
      queryClient.invalidateQueries();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("err.addProduct")),
  });

  return (
    <div className="grid gap-3">
      <SectionHero
        badge={t("sec.own")}
        title={t("feat.products.t")}
        sub={t("feat.products.c")}
        gradient="bg-gradient-to-br from-[#e3d7ff] via-[#ffb59d] to-[#fdeeda]"
        darkText
        icon={<LibraryBig className="h-6 w-6" aria-hidden />}
        panel="library"
        ask={ask}
        chips={[
          { label: t("lib.add"), icon: <Plus className="h-3.5 w-3.5" aria-hidden />, onClick: () => setShowForm(true) },
          { label: t("chat.chip3"), icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden />, onClick: () => ask(t("chat.chip3")) },
          { label: t("chat.chip6"), icon: <LibraryBig className="h-3.5 w-3.5" aria-hidden />, onClick: () => ask(t("chat.chip6")) },
        ]}
      />
      {/* Library at a glance: ONE compact strip with the honest
          numbers from your own rows — not four stacked tiles. */}
      {items.data && items.data.items.length > 0 && (() => {
        const list = items.data.items;
        const totalValue = list.reduce((n, i) => n + i.pricePaidCents, 0);
        const underWarranty = list.filter((i) => i.warrantyEndDate && i.warrantyEndDate >= todayStr()).length;
        const watchingN = list.filter((i) => i.protectionStatus === "watching" || i.protectionStatus === "drop_found").length;
        return (
          <section aria-label={t("own.statValue")} className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-[18px] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)]">
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)]"><Package className="h-4 w-4" aria-hidden /> <strong className="font-display text-base font-black text-[var(--text)]">{list.length}</strong> {t("prof.statOwned")}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)]"><Wallet className="h-4 w-4" aria-hidden /> <strong className="font-display text-base font-black text-[var(--text)]">{fmt(totalValue)}</strong> {t("own.statValue")}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)]"><ShieldCheck className="h-4 w-4" aria-hidden /> <strong className="font-display text-base font-black text-[var(--text)]">{underWarranty}</strong> {t("own.statWarranty")}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)]"><TrendingDown className="h-4 w-4" aria-hidden /> <strong className="font-display text-base font-black text-[var(--text)]">{watchingN}</strong> {t("wid.protection")}</span>
          </section>
        );
      })()}

      {/* Slim add toolbar: scan a photo or open the add form — two
          small buttons, no giant card. Pasting a receipt lives in
          the Receipt tab below the products. */}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${btnGhost} cursor-pointer`}>
          <Camera className="h-4 w-4" aria-hidden /> {scanning ? t("lib.reading") : t("lib.choosePhoto")}
          <input
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            aria-label={t("lib.scanAria")}
            disabled={scanning}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanPhoto(f); e.target.value = ""; }}
          />
        </label>
        <button
          type="button"
          className={btnPrimary}
          aria-expanded={showForm}
          onClick={() => setShowForm((s) => !s)}
        >
          <Plus className="h-4 w-4" aria-hidden /> {t("lib.add")}
        </button>
        {scanMsg && <p role="status" className="text-sm font-medium text-[var(--text)]">{scanMsg}</p>}
      </div>

      {showForm && (
        <form
          className="grid gap-3 rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            if (!name.trim()) {
              setError(t("err.libName"));
              return;
            }
            if (parseEurToCents(price) == null) {
              setError(t("err.libPrice"));
              return;
            }
            add.mutate();
          }}
        >
          <Field label={t("form.productName")}>
            <input aria-label={t("form.productName")} {...FIELDS.addOwnedItem.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Samsung Galaxy S24" />
          </Field>
          <CategorySelect id="own-cat" label={t("wish.category")} value={category} onChange={setCategory} />
          <Field label={t("form.boughtFrom")}>
            <input aria-label={t("form.boughtFrom")} {...FIELDS.addOwnedItem.retailer} className={inputCls} value={retailer} onChange={(e) => setRetailer(e.target.value)} placeholder={t("form.phRetailer")} />
          </Field>
          <Field label={t("form.pricePaid")}>
            <input aria-label={t("form.pricePaid")} className={inputCls} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 899" />
          </Field>
          <Field label={t("form.purchaseDate")}>
            <input aria-label={t("form.purchaseDate")} type="date" className={inputCls} value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </Field>
          <Field label={t("form.warrantyEnds")}>
            <input aria-label={t("form.warrantyEnds")} type="date" className={inputCls} value={warrantyEnd} onChange={(e) => setWarrantyEnd(e.target.value)} />
          </Field>
          <Field label={t("form.manualLink")}>
            <input aria-label={t("form.manualLink")} {...FIELDS.addOwnedItem.manualUrl} className={inputCls} value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder={t("form.phManual")} />
          </Field>
          <Field label={t("lib.serial")}>
            <input aria-label={t("lib.serial")} {...FIELDS.addOwnedItem.serialNumber} className={inputCls} value={serial} onChange={(e) => setSerial(e.target.value)} />
          </Field>
          <Field label={t("lib.model")}>
            <input aria-label={t("lib.model")} {...FIELDS.addOwnedItem.modelNumber} className={inputCls} value={modelNumber} onChange={(e) => setModelNumber(e.target.value)} />
          </Field>
          <Field label={t("lib.ean")}>
            <input aria-label={t("lib.ean")} {...FIELDS.addOwnedItem.ean} className={inputCls} value={ean} onChange={(e) => setEan(e.target.value)} />
          </Field>
          <Field label={t("lib.mpn")}>
            <input aria-label={t("lib.mpn")} {...FIELDS.addOwnedItem.mpn} className={inputCls} value={mpn} onChange={(e) => setMpn(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t("form.repair")}>
              <textarea aria-label={t("form.repair")} {...FIELDS.addOwnedItem.repairGuide} className={inputCls} rows={2} value={repairGuide} onChange={(e) => setRepairGuide(e.target.value)} placeholder={t("form.phRepair")} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={t("form.spare")}>
              <input aria-label={t("form.spare")} {...FIELDS.addOwnedItem.spareParts} className={inputCls} value={spareParts} onChange={(e) => setSpareParts(e.target.value)} placeholder={t("form.phSpare")} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={t("form.notes")}>
              <input aria-label={t("form.notes")} {...FIELDS.addOwnedItem.notes} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <FormError message={error} />
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnPrimary} disabled={add.isPending}>
              {add.isPending ? t("common.saving") : t("form.saveLibrary")}
            </button>
            <button type="button" className={btnGhost} onClick={() => setShowForm(false)}>
              {t("common.cancel")}
            </button>
          </div>
        </form>
      )}

      {items.isPending && <p className="text-sm text-[var(--dim)]">{t("lib.loading")}</p>}
      {items.data && items.data.items.length === 0 && !showForm && (
        <EmptyState
          icon={<LibraryBig className="h-5 w-5" aria-hidden />}
          title={t("lib.emptyTitle")}
          body={t("lib.emptyBody")}
        />
      )}
      <div className="grid gap-3">
        {items.data?.items.map((item) => (
          <OwnedCard key={item.id} item={item} />
        ))}
      </div>

      {/* Everything else on this page is a tool, not the product
          list — so it lives behind ONE tab bar under the products:
          Receipt inbox / Reminders / Gift cards / Coupons, one panel
          at a time, every add form collapsed until asked for. */}
      <div className="grid gap-3">
        <SubTabs
          value={tool}
          onChange={setTool}
          tabs={[
            { id: "receipt", label: t("receipt.title") },
            { id: "reminders", label: t("rem.title") },
            { id: "gift", label: t("gift.cards") },
            { id: "coupons", label: t("gift.coupons") },
          ]}
        />
        {tool === "receipt" && <ReceiptInbox />}
        {tool === "reminders" && <RemindersSection />}
        {tool === "gift" && <GiftWallet part="cards" />}
        {tool === "coupons" && <GiftWallet part="coupons" />}
      </div>
    </div>
  );
}

// ------------------------------------------------------- Gift wallet
// Gift cards & coupons the user owns live in Own (Library) now — the
// separate Loyalty & cards section (Owlget Card waitlist, miles and
// points programs) was removed in the declutter Omar agreed: cards,
// loyalty and miles stay parked until real partners exist. Coupons
// found by the per-deal coupon finder are saved into this wallet.
function GiftWallet({ part }: { part: "cards" | "coupons" }) {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const [store, setStore] = useState(""); const [balance, setBalance] = useState(""); const [hint, setHint] = useState(""); const [gExpiry, setGExpiry] = useState("");
  const [cTitle, setCTitle] = useState(""); const [cStore, setCStore] = useState(""); const [cCode, setCCode] = useState(""); const [cDisc, setCDisc] = useState(""); const [cExpiry, setCExpiry] = useState("");
  const [gErr, setGErr] = useState<string | null>(null);
  const [showCardForm, setShowCardForm] = useState(false);
  const [showCouponForm, setShowCouponForm] = useState(false);
  const saveCard = useMutation({ mutationFn: async () => api.saveGiftCard({ store: store.trim(), balanceCents: parseEurToCents(balance) ?? 0, ...(hint.trim() ? { codeHint: hint.trim() } : {}), ...(gExpiry ? { expiryDate: gExpiry } : {}) }), onSuccess: () => { setStore(""); setBalance(""); setHint(""); setGExpiry(""); setShowCardForm(false); queryClient.invalidateQueries({ queryKey: ["loyalty"] }); } });
  const delCard = useMutation({ mutationFn: async (id: number) => api.deleteGiftCard({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  const saveCoupon = useMutation({ mutationFn: async () => api.saveCoupon({ title: cTitle.trim(), ...(cStore.trim() ? { store: cStore.trim() } : {}), ...(cCode.trim() ? { code: cCode.trim() } : {}), ...(cDisc.trim() ? { discountText: cDisc.trim() } : {}), ...(cExpiry ? { expiryDate: cExpiry } : {}) }), onSuccess: () => { setCTitle(""); setCStore(""); setCCode(""); setCDisc(""); setCExpiry(""); setShowCouponForm(false); queryClient.invalidateQueries({ queryKey: ["loyalty"] }); } });
  const delCoupon = useMutation({ mutationFn: async (id: number) => api.deleteCoupon({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  const markUsed = useMutation({ mutationFn: async (c: { id: number; title: string }) => api.saveCoupon({ id: c.id, title: c.title, used: true }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  return (
    <div className="grid gap-4">
      {part === "cards" && (
      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Gift className="h-5 w-5" aria-hidden /> {t("gift.cards")}</h3>
        {data.data && <p className="mt-1 text-sm font-bold text-[var(--text)]">{t("gift.total")}: {fmt(data.data.giftTotalCents)}</p>}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(data.data?.giftCards ?? []).map((g) => (
            <div key={g.id} className="hero-surface rounded-[20px] p-4 text-[var(--hero-text)]">
              <p className="font-display text-base font-extrabold">{g.store}</p>
              <p className="mt-1 font-display text-2xl font-black">{fmt(g.balanceCents)}</p>
              <p className="mt-1 text-xs text-[var(--hero-sub)]">{g.codeHint ? `•••• ${g.codeHint}` : ""}{g.expiryDate ? ` · ${t("gift.expiring", { date: fmtDate(g.expiryDate) })}` : ""}</p>
              <button type="button" className="mt-2 text-xs font-bold text-[var(--accent)]" onClick={() => delCard.mutate(g.id)} aria-label={`${t("loy.delete")}: ${g.store}`}>{t("loy.delete")}</button>
            </div>
          ))}
          {(data.data?.giftCards ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("gift.emptyCards")}</p>}
        </div>
        {!showCardForm && (
          <button type="button" className={`${btnGhost} mt-3`} aria-expanded={false} onClick={() => setShowCardForm(true)}>
            <Plus className="h-4 w-4" aria-hidden /> {t("gift.addCard")}
          </button>
        )}
        {showCardForm && (
        <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!store.trim() || parseEurToCents(balance) == null) { setGErr(t("gift.emptyCards")); return; } setGErr(null); saveCard.mutate(); }}>
          <Field label={t("gift.store")}><input aria-label={t("gift.store")} {...FIELDS.saveGiftCard.store} className={inputCls} value={store} onChange={(e) => setStore(e.target.value)} /></Field>
          <Field label={t("gift.balance")}><input aria-label={t("gift.balance")} inputMode="decimal" className={inputCls} value={balance} onChange={(e) => setBalance(e.target.value)} /></Field>
          <Field label={t("gift.codeHint")}><input aria-label={t("gift.codeHint")} className={inputCls} value={hint} onChange={(e) => setHint(e.target.value)} /></Field>
          <Field label={t("loy.expiry")}><input aria-label={t("loy.expiry")} type="date" className={inputCls} value={gExpiry} onChange={(e) => setGExpiry(e.target.value)} /></Field>
          <FormError message={gErr} />
                    <div className="flex flex-wrap gap-2 sm:col-span-2"><button type="submit" className={btnPrimary} disabled={saveCard.isPending}>{t("gift.addCard")}</button><button type="button" className={btnGhost} onClick={() => setShowCardForm(false)}>{t("common.cancel")}</button></div>
        </form>
        )}
      </section>
      )}
      {part === "coupons" && (
      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Ticket className="h-5 w-5" aria-hidden /> {t("gift.coupons")}</h3>
        <div className="mt-3 grid gap-2">
          {(data.data?.coupons ?? []).map((c) => (
            <div key={c.id} className={`flex flex-wrap items-center gap-3 rounded-[20px] bg-[var(--surface-2)] p-3.5 ${c.used ? "opacity-55" : ""}`}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-[var(--text)]">{c.title}{c.store ? ` · ${c.store}` : ""}</span>
                <span className="block text-xs text-[var(--dim)]">{c.discountText ?? ""}{c.code ? ` · ${c.code}` : ""}{c.expiryDate ? ` · ${t("gift.expiring", { date: fmtDate(c.expiryDate) })}` : ""}{c.used ? ` · ${t("gift.used")}` : ""}</span>
              </span>
              {!c.used && <button type="button" className={btnGhost} onClick={() => markUsed.mutate(c)}>{t("gift.markUsed")}</button>}
              <button type="button" className="inline-flex min-h-9 items-center text-xs font-bold text-[var(--danger)]" onClick={() => delCoupon.mutate(c.id)} aria-label={`${t("loy.delete")}: ${c.title}`}>{t("loy.delete")}</button>
            </div>
          ))}
          {(data.data?.coupons ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("gift.emptyCoupons")}</p>}
        </div>
        {!showCouponForm && (
          <button type="button" className={`${btnGhost} mt-3`} aria-expanded={false} onClick={() => setShowCouponForm(true)}>
            <Plus className="h-4 w-4" aria-hidden /> {t("gift.addCoupon")}
          </button>
        )}
        {showCouponForm && (
        <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!cTitle.trim()) { setGErr(t("gift.emptyCoupons")); return; } setGErr(null); saveCoupon.mutate(); }}>
          <Field label={t("gift.couponTitle")}><input aria-label={t("gift.couponTitle")} {...FIELDS.saveCoupon.title} className={inputCls} value={cTitle} onChange={(e) => setCTitle(e.target.value)} /></Field>
          <Field label={t("gift.store")}><input aria-label={t("gift.store")} className={inputCls} value={cStore} onChange={(e) => setCStore(e.target.value)} /></Field>
          <Field label={t("gift.discount")}><input aria-label={t("gift.discount")} className={inputCls} value={cDisc} onChange={(e) => setCDisc(e.target.value)} /></Field>
          <Field label={t("gift.code")}><input aria-label={t("gift.code")} className={inputCls} value={cCode} onChange={(e) => setCCode(e.target.value)} /></Field>
          <Field label={t("loy.expiry")}><input aria-label={t("loy.expiry")} type="date" className={inputCls} value={cExpiry} onChange={(e) => setCExpiry(e.target.value)} /></Field>
          <div className="flex items-end gap-2"><button type="submit" className={btnPrimary} disabled={saveCoupon.isPending}>{t("gift.addCoupon")}</button><button type="button" className={btnGhost} onClick={() => setShowCouponForm(false)}>{t("common.cancel")}</button></div>
        </form>
        )}
      </section>
      )}
    </div>
  );
}

// One-tap send: the system share sheet with everything prefilled
// (mail, messages, WhatsApp…). Falls back to copying when sharing is
// unavailable. Owlget never sends anything itself.
export async function shareText(title: string, text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ title, text });
      return "shared";
    }
  } catch { /* user closed the sheet */ return "failed"; }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

type ProtectionCheck = ApiResponse<typeof api, "checkPriceProtection">;

// ------------------------------------------------------- Regret shield
// The first-30-days safety net, one small card per recent purchase:
// is it cheaper elsewhere now (real price-protection data), is the
// return window closing (the user's own return-by date), and is
// there anything to do at all — act, or relax. Shows only while the
// purchase is fresh or protection is live; nothing is invented: a
// slot with no data says so and points at where to add it.
function RegretShieldPanel({ item }: { item: OwnedItem }) {
  useLang();
  const queryClient = useQueryClient();
  const startWatch = useMutation({
    mutationFn: async () => api.setProtectionState({ ownedId: item.id, state: "watching", windowDays: 30 }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => undefined,
  });
  const ageDays = Math.floor((Date.now() - new Date(`${item.purchaseDate}T00:00:00`).getTime()) / 86400000);
  const fresh = ageDays >= 0 && ageDays <= 35;
  const live = item.protectionStatus === "watching" || item.protectionStatus === "drop_found" || item.protectionStatus === "claimed";
  if (!fresh && !live) return null;
  const drop = item.protectionStatus === "drop_found" && item.protectionBestCents != null && item.protectionBestCents < item.pricePaidCents;
  const saving = drop ? item.pricePaidCents - (item.protectionBestCents ?? 0) : 0;
  const returnDays = item.returnBy ? daysUntil(item.returnBy) : null;
  const urgent = drop || (returnDays != null && returnDays >= 0 && returnDays <= 3);
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
        <ShieldCheck className="h-4 w-4" aria-hidden /> {t("regret.title")}
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${urgent ? "bg-[#ff9d87] text-[#171321]" : "bg-[#cdf463] text-black"}`}>
          {urgent ? t("regret.act") : t("regret.relax")}
        </span>
        <span className="text-xs font-medium text-[var(--dim)]">{t("regret.ageLine", { n: String(Math.max(0, ageDays)) })}</span>
      </p>
      <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-[var(--text)]">
        {drop && <li>{t("regret.cheaper", { amount: fmt(saving), retailer: item.protectionRetailer ?? "" })}</li>}
        {!drop && item.protectionStatus === "watching" && (
          <li className="text-[var(--dim)]">
            {item.protectionCheckedAt
              ? t("regret.watchingChecked", { when: new Date(item.protectionCheckedAt).toLocaleDateString(localeOf(getLang()), { day: "numeric", month: "short" }) })
              : t("regret.watching")}
          </li>
        )}
        {!drop && item.protectionStatus === "none" && (
          <li className="flex flex-wrap items-center gap-2 text-[var(--dim)]">
            {t("regret.notWatching")}
            <button type="button" className={btnGhost} onClick={() => startWatch.mutate()} disabled={startWatch.isPending}>{t("prot.start")}</button>
          </li>
        )}
        {item.returnBy
          ? <li>{t("regret.returnLine", { date: fmtDate(item.returnBy), n: String(Math.max(0, returnDays ?? 0)) })}</li>
          : <li className="text-[var(--dim)]">{t("regret.noReturnDate")}</li>}
        {item.protectionUntil && item.protectionStatus !== "none" && (
          <li className="text-[var(--dim)]">{t("regret.windowLine", { date: fmtDate(item.protectionUntil) })}</li>
        )}
      </ul>
    </div>
  );
}

// ------------------------------------------------- Repair or replace
// Broken or tired item? One panel compares the three honest numbers:
// your repair quote (yours — Owlget never invents repair prices),
// what the item could still sell for (the real resale estimate), and
// what a replacement costs today (a real deal search). The verdict
// is a labelled rule of thumb from those numbers, warranty first.
function RepairReplacePanel({ item }: { item: OwnedItem }) {
  useLang();
  const [quote, setQuote] = useState("");
  const [condition, setCondition] = useState<"like_new" | "good" | "fair">("good");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ resaleLow: number; resaleHigh: number; replaceBest: number | null; replaceRetailer: string | null } | null>(null);
  const quoteCents = parseEurToCents(quote);
  const ageYears = (Date.now() - new Date(`${item.purchaseDate}T00:00:00`).getTime()) / (365.25 * 86400000);
  const underWarranty = item.warrantyEndDate != null && item.warrantyEndDate >= todayStr();

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const [resale, dealRes] = await Promise.all([
        api.resaleListing({ ownedId: item.id, condition }),
        api.runDealSearch({ query: item.name }),
      ]);
      const best = dealRes.deal.bestPriceCents;
      setRes({
        resaleLow: resale.lowCents,
        resaleHigh: resale.highCents,
        replaceBest: best,
        replaceRetailer: best != null ? (clientBestOffer(dealRes.deal.offers, dealRes.deal.query)?.retailer ?? null) : null,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const verdict = (() => {
    if (!res) return null;
    if (underWarranty) return t("repair.verdictWarranty", { date: fmtDate(item.warrantyEndDate) });
    if (quoteCents != null && quoteCents > 0 && res.replaceBest != null) {
      const ratio = quoteCents / res.replaceBest;
      if (ratio <= 0.3) return t("repair.verdictRepair", { pct: String(Math.round(ratio * 100)) });
      if (ratio >= 0.6) return t("repair.verdictReplace", { pct: String(Math.round(ratio * 100)) });
      return t("repair.verdictEither");
    }
    if (ageYears >= 6) return t("repair.verdictOldReplace", { years: String(Math.floor(ageYears)) });
    if (ageYears <= 2) return t("repair.verdictYoungRepair", { years: String(Math.max(1, Math.floor(ageYears))) });
    return t("repair.verdictEither");
  })();

  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
        <Wrench className="h-4 w-4" aria-hidden /> {t("repair.title")}
      </p>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("repair.intro")}</p>
      {underWarranty && <p className="mt-1 text-sm font-semibold text-[var(--text)]">{t("repair.warrantyLine", { date: fmtDate(item.warrantyEndDate) })}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t("repair.quote")}>
          <input aria-label={t("repair.quote")} className={inputCls} inputMode="decimal" value={quote} onChange={(e) => setQuote(e.target.value)} placeholder={t("repair.quotePh")} />
        </Field>
        <div>
          <span className={labelCls}>{t("resale.condition")}</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("resale.condition")}>
            {(["like_new", "good", "fair"] as const).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={condition === c} onClick={() => setCondition(c)} className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold transition-transform active:scale-95 ${condition === c ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] text-[var(--text)]"}`}>
                {t(`resale.cond.${c}`)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <button type="button" className={`${btnGhost} mt-3`} onClick={() => void run()} disabled={busy}>
        <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden /> {busy ? t("repair.working") : t("repair.compare")}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{err}</p>}
      {res && (
        <div className="mt-3 grid gap-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-[var(--surface)] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">{t("repair.colRepair")}</p>
              <p className="font-display mt-1 text-lg font-black text-[var(--text)]">{quoteCents != null && quoteCents > 0 ? fmt(quoteCents) : "—"}</p>
              <p className="text-[11px] text-[var(--dim)]">{t("repair.colRepairSub")}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface)] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">{t("repair.colResale")}</p>
              <p className="font-display mt-1 text-lg font-black text-[var(--text)]">{fmt(res.resaleLow)}–{fmt(res.resaleHigh)}</p>
              <p className="text-[11px] text-[var(--dim)]">{t("repair.colResaleSub")}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface)] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">{t("repair.colReplace")}</p>
              <p className="font-display mt-1 text-lg font-black text-[var(--text)]">{res.replaceBest != null ? fmt(res.replaceBest) : "—"}</p>
              <p className="text-[11px] text-[var(--dim)]">{res.replaceRetailer ?? t("repair.colReplaceSub")}</p>
            </div>
          </div>
          {verdict && (
            <p className="rounded-2xl bg-[#cdf463]/25 px-3 py-2 text-sm font-semibold leading-relaxed text-[var(--text)] ring-1 ring-[#7cb518]/40">
              {verdict}
            </p>
          )}
          <p className="text-[11px] leading-relaxed text-[var(--dim)]">{t("repair.honest")}</p>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------- Delivery & returns
// One compact panel per library item: a four-step order timeline
// (tap a step to move the order along — it saves for real), tracking
// number/link with copy, the delivery ETA, a return-window countdown,
// and a return pack (retailer-ready text via share/copy, then mark
// returned). Dates are the user's own (typed in, or extracted from a
// pasted order email by the receipt inbox) — nothing is guessed.
const ORDER_STEPS = ["ordered", "shipped", "out_for_delivery", "delivered"] as const;

function DeliveryPanel({ item }: { item: OwnedItem }) {
  useLang();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [prep, setPrep] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState(item.trackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(item.trackingUrl ?? "");
  const [eta, setEta] = useState(item.deliveryEta ?? "");
  const [returnBy, setReturnBy] = useState(item.returnBy ?? "");

  const save = useMutation({
    mutationFn: async (patch: Parameters<typeof api.setOrderTracking>[0]) => api.setOrderTracking(patch),
    onSuccess: () => { setMsg(null); queryClient.invalidateQueries({ queryKey: ["owned"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });

  const status = item.orderStatus || "ordered";
  const stepIdx = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);
  const etaDays = item.deliveryEta ? daysUntil(item.deliveryEta) : null;
  const returnDays = item.returnBy ? daysUntil(item.returnBy) : null;
  const trackingHref = safeHref(item.trackingUrl);

  const saveForm = () => {
    save.mutate({
      id: item.id,
      trackingNumber: trackingNumber.trim() ? trackingNumber.trim() : null,
      trackingUrl: trackingUrl.trim() ? trackingUrl.trim() : null,
      deliveryEta: eta ? eta : null,
      returnBy: returnBy ? returnBy : null,
    });
    setEditing(false);
  };

  const buildReturnPack = () => {
    const lines = [
      `${t("ship.returnPackTitle")}: ${item.name}`,
      item.retailer ? `${t("form.boughtFrom")}: ${item.retailer}` : null,
      `${t("form.purchaseDate")}: ${fmtDate(item.purchaseDate)}`,
      `${t("form.pricePaid")}: ${fmt(item.pricePaidCents)}`,
      item.returnBy ? `${t("ship.returnBy")}: ${fmtDate(item.returnBy)}` : null,
      item.trackingNumber ? `${t("ship.tracking")}: ${item.trackingNumber}` : null,
    ].filter(Boolean);
    setPrep(lines.join("\n"));
  };

  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
        <Truck className="h-4 w-4" aria-hidden /> {t("ship.title")}
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${status === "delivered" ? "bg-[#cdf463] text-black" : status === "returned" ? "bg-[var(--surface)] text-[var(--dim)]" : "bg-[var(--surface)] text-[var(--text)]"}`}>
          {t(`ship.state.${status}`)}
        </span>
        {status !== "delivered" && status !== "returned" && etaDays != null && etaDays >= 0 && (
          <span className="text-xs font-medium text-[var(--dim)]">{t("ship.etaLine", { date: fmtDate(item.deliveryEta), n: String(etaDays) })}</span>
        )}
        {returnDays != null && status !== "returned" && (
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${returnDays < 0 ? "bg-[var(--surface)] text-[var(--dim)]" : returnDays <= 3 ? "bg-[#ff9d87] text-[#171321]" : "bg-[var(--surface)] text-[var(--text)]"}`}>
            {returnDays < 0 ? t("ship.returnEnded") : t("ship.returnLeft", { n: String(returnDays) })}
          </span>
        )}
      </p>

      {/* Timeline: tap a step to move the order to that stage. */}
      {status !== "returned" ? (
        <ol className="mt-3 flex items-start" aria-label={t("ship.title")}>
          {ORDER_STEPS.map((s, i) => {
            const done = i <= stepIdx;
            return (
              <li key={s} className={`flex items-start ${i < ORDER_STEPS.length - 1 ? "flex-1" : ""}`}>
                <button
                  type="button"
                  onClick={() => save.mutate({ id: item.id, orderStatus: s })}
                  disabled={save.isPending}
                  aria-label={`${t("ship.state." + s)} — ${item.name}`}
                  aria-current={i === stepIdx ? "step" : undefined}
                  className="group flex w-12 shrink-0 flex-col items-center gap-1 text-center"
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full ring-2 transition-transform group-active:scale-95 ${done ? "bg-[#7cb518] text-white ring-[#7cb518]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>
                    {done ? <Check className="h-4 w-4" aria-hidden /> : <span className="h-2 w-2 rounded-full bg-current" aria-hidden />}
                  </span>
                  <span className={`text-[10px] font-bold leading-tight ${done ? "text-[var(--text)]" : "text-[var(--dim)]"}`}>{t(`ship.state.${s}`)}</span>
                </button>
                {i < ORDER_STEPS.length - 1 && <span aria-hidden className={`mt-4 h-0.5 min-w-2 flex-1 rounded ${i < stepIdx ? "bg-[#7cb518]" : "bg-[var(--border)]"}`} />}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-[var(--dim)]">{t("ship.returnedLine")}</p>
      )}

      {/* Tracking row */}
      {item.trackingNumber ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--dim)]">{t("ship.tracking")}</span>
          <span className="rounded-lg bg-[var(--surface)] px-2 py-1 font-mono text-xs font-bold text-[var(--text)]">{item.trackingNumber}</span>
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              if (!navigator.clipboard?.writeText) return;
              void navigator.clipboard.writeText(item.trackingNumber ?? "").then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }).catch(() => undefined);
            }}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? t("share.copied") : t("share.copy")}
          </button>
          {trackingHref && (
            <a href={trackingHref} target="_blank" rel="noreferrer" className={btnGhost}>
              {t("ship.trackParcel")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </a>
          )}
        </div>
      ) : (
        !editing && <p className="mt-2 text-sm text-[var(--dim)]">{t("ship.noTracking")}</p>
      )}

      {/* Actions */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
          <Pencil className="h-4 w-4" aria-hidden /> {t("ship.edit")}
        </button>
        {status === "delivered" && (
          <button type="button" className={btnGhost} onClick={buildReturnPack}>
            <PackageCheck className="h-4 w-4" aria-hidden /> {t("ship.prepareReturn")}
          </button>
        )}
      </div>

      {editing && (
        <form
          className="mt-3 grid gap-3 rounded-2xl bg-[var(--surface)] p-3 sm:grid-cols-2"
          onSubmit={(e) => { e.preventDefault(); saveForm(); }}
        >
          <Field label={t("ship.tracking")}><input aria-label={t("ship.tracking")} {...FIELDS.setOrderTracking.trackingNumber} className={inputCls} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} /></Field>
          <Field label={t("ship.trackingLink")}><input aria-label={t("ship.trackingLink")} {...FIELDS.setOrderTracking.trackingUrl} className={inputCls} value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} /></Field>
          <Field label={t("ship.eta")}><input aria-label={t("ship.eta")} type="date" className={inputCls} value={eta} onChange={(e) => setEta(e.target.value)} /></Field>
          <Field label={t("ship.returnBy")}><input aria-label={t("ship.returnBy")} type="date" className={inputCls} value={returnBy} onChange={(e) => setReturnBy(e.target.value)} /></Field>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending}>{t("common.save")}</button>
            <button type="button" className={btnGhost} onClick={() => setEditing(false)}>{t("common.cancel")}</button>
          </div>
        </form>
      )}

      {prep && (
        <div className="mt-3 rounded-2xl bg-[var(--surface)] p-3">
          <p className="text-xs font-bold text-[var(--dim)]">{t("ship.returnPackTitle")}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text)]">{prep}</p>
          <p className="mt-1 text-xs text-[var(--dim)]">{t("ship.returnHint")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className={btnGhost}
              onClick={async () => {
                const r = await shareText(t("ship.returnPackTitle"), prep);
                setMsg(r === "copied" ? t("chat.copied") : r === "shared" ? t("prot.sentHint") : null);
              }}
            >
              <Send className="h-4 w-4" aria-hidden /> {t("ship.sendReturn")}
            </button>
            <button type="button" className={btnGhost} onClick={() => save.mutate({ id: item.id, orderStatus: "returned" })} disabled={save.isPending}>
              <Check className="h-4 w-4" aria-hidden /> {t("ship.markReturned")}
            </button>
          </div>
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{msg}</p>}
    </div>
  );
}

function ProtectionPanel({ item }: { item: OwnedItem }) {
  useLang();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<ProtectionCheck | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const check = useMutation({
    mutationFn: async () => api.checkPriceProtection({ ownedId: item.id }),
    onSuccess: (r) => { setResult(r); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const setState = useMutation({
    mutationFn: async (s: "watching" | "claimed" | "refund_received") =>
      api.setProtectionState({ ownedId: item.id, state: s, ...(s === "watching" ? { windowDays: 30 } : {}) }),
    onSuccess: () => { setMsg(null); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const status = result?.status ?? item.protectionStatus;
  const best = result?.bestPriceCents ?? item.protectionBestCents;
  const refund = best != null ? Math.max(0, item.pricePaidCents - best) : null;
  const daysLeft = item.protectionUntil ? daysUntil(item.protectionUntil) : null;
  const claimDraft = result?.claimDraft ?? null;

  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
        <ShieldCheck className="h-4 w-4" aria-hidden /> {t("prot.title")}
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${status === "drop_found" || status === "claimed" ? "bg-[#cdf463] text-black" : status === "refund_received" ? "bg-[var(--lime)] text-[var(--on-lime)]" : "bg-[var(--surface)] text-[var(--dim)]"}`}>
          {t(`prot.state.${status}`)}
        </span>
        {status !== "none" && daysLeft != null && daysLeft >= 0 && (
          <span className="text-xs font-medium text-[var(--dim)]">{t("prot.daysLeft", { n: String(daysLeft) })}</span>
        )}
      </p>
      {status === "none" && (
        <>
          <p className="mt-1 text-sm text-[var(--dim)]">{t("prot.noneBody")}</p>
          <button type="button" className={`${btnGhost} mt-2`} onClick={() => setState.mutate("watching")} disabled={setState.isPending}>
            {t("prot.start")}
          </button>
        </>
      )}
      {(status === "watching" || status === "drop_found" || status === "claimed") && (
        <div className="mt-2 grid gap-2">
          {status === "drop_found" && best != null && refund != null && refund > 0 && (
            <p className="text-sm text-[var(--text)]">
              <RetailerLogo name={result?.retailer ?? item.protectionRetailer} />
              {t("prot.dropFound", { paid: fmt(item.pricePaidCents), now: fmt(best), retailer: result?.retailer ?? item.protectionRetailer ?? "", refund: fmt(refund) })}
            </p>
          )}
          {status === "watching" && (
            <p className="text-sm text-[var(--dim)]">
              {item.protectionCheckedAt
                ? t("prot.watchingChecked", { when: new Date(item.protectionCheckedAt).toLocaleString(localeOf(getLang()), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })
                : t("prot.watching")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => check.mutate()} disabled={check.isPending}>
              <RefreshCw className={`h-4 w-4 ${check.isPending ? "animate-spin" : ""}`} aria-hidden /> {check.isPending ? t("prot.checking") : t("prot.checkNow")}
            </button>
            {status === "claimed" && (
              <button type="button" className={btnGhost} onClick={() => setState.mutate("refund_received")} disabled={setState.isPending}>
                <Check className="h-4 w-4" aria-hidden /> {t("prot.refundReceived")}
              </button>
            )}
          </div>
          {claimDraft && status !== "watching" && (
            <div className="rounded-2xl bg-[var(--surface)] p-3">
              <p className="text-xs font-bold text-[var(--dim)]">{t("prot.claimPack")}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text)]">{claimDraft}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnGhost}
                  onClick={async () => {
                    const r = await shareText(t("prot.claimPack"), claimDraft);
                    setMsg(r === "copied" ? t("chat.copied") : r === "shared" ? t("prot.sentHint") : null);
                    if (r !== "failed" && status === "drop_found") setState.mutate("claimed");
                  }}
                >
                  <Send className="h-4 w-4" aria-hidden /> {t("prot.sendClaim")}
                </button>
                {safeHref(result?.url ?? item.protectionUrl) && (
                  <a href={safeHref(result?.url ?? item.protectionUrl)!} target="_blank" rel="noreferrer" className={btnGhost}>
                    {t("prot.openRetailer")}
                  </a>
                )}
              </div>
            </div>
          )}
          {status === "drop_found" && !claimDraft && (
            <p className="text-sm text-[var(--dim)]">{t("prot.tapCheck")}</p>
          )}
        </div>
      )}
      {status === "refund_received" && (
        <p className="mt-1 text-sm text-[var(--text)]">{t("prot.receivedLine", { amount: fmt(refund ?? 0) })}</p>
      )}
      {status === "expired" && <p className="mt-1 text-sm text-[var(--dim)]">{t("prot.expired")}</p>}
      {msg && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{msg}</p>}
    </div>
  );
}

function ResalePanel({ item }: { item: OwnedItem }) {
  useLang();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [condition, setCondition] = useState<"like_new" | "good" | "fair">("good");
  const [soldPrice, setSoldPrice] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const listing = useMutation({
    mutationFn: async () => api.resaleListing({ ownedId: item.id, condition }),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const setResale = useMutation({
    mutationFn: async (p: { status: "listed" | "sold" | "cancelled" | "none"; priceCents?: number }) =>
      api.setResaleStatus({ ownedId: item.id, status: p.status, ...(p.priceCents != null ? { priceCents: p.priceCents } : {}) }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const data = listing.data;
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <button type="button" className="flex min-h-9 items-center gap-2 text-sm font-bold text-[var(--text)]" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Tag className="h-4 w-4" aria-hidden /> {t("resale.title")}
        {item.resaleStatus !== "none" && (
          <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--dim)]">{t(`resale.state.${item.resaleStatus}`)}</span>
        )}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="mt-2 grid gap-3">
          <div>
            <span className={labelCls}>{t("resale.condition")}</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("resale.condition")}>
              {(["like_new", "good", "fair"] as const).map((c) => (
                <button key={c} type="button" role="radio" aria-checked={condition === c} onClick={() => setCondition(c)} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ${condition === c ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] text-[var(--text)]"}`}>
                  {t(`resale.cond.${c}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <button type="button" className={btnPrimary} onClick={() => listing.mutate()} disabled={listing.isPending}>
              <Sparkles className="h-4 w-4" aria-hidden /> {listing.isPending ? t("resale.generating") : t("resale.generate")}
            </button>
          </div>
          {data && (
            <>
              <p className="text-sm text-[var(--text)]">
                {t("resale.range", { low: fmt(data.lowCents), high: fmt(data.highCents) })}{" "}
                <span className="text-[var(--dim)]">{data.basis === "verified_new_price" && data.basisNewCents != null ? t("resale.basisNew", { price: fmt(data.basisNewCents) }) : t("resale.basisPaid")}</span>
              </p>
              <div className="rounded-2xl bg-[var(--surface)] p-3">
                <p className="font-display text-sm font-extrabold text-[var(--text)]">{data.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text)]">{data.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnGhost} onClick={async () => { const r = await shareText(data.title, `${data.title}\n\n${data.description}`); setMsg(r === "copied" ? t("chat.copied") : null); }}>
                  <Send className="h-4 w-4" aria-hidden /> {t("resale.share")}
                </button>
                <a href={`https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(item.name)}`} target="_blank" rel="noreferrer" className={btnGhost}>{t("resale.openEbay")}</a>
                <a href={`https://www.kleinanzeigen.de/s-${encodeURIComponent(item.name.toLowerCase().replace(/\s+/g, "-"))}/k0`} target="_blank" rel="noreferrer" className={btnGhost}>{t("resale.openKlein")}</a>
                {item.resaleStatus === "none" && (
                  <button type="button" className={btnGhost} onClick={() => setResale.mutate({ status: "listed" })} disabled={setResale.isPending}>{t("resale.markListed")}</button>
                )}
              </div>
            </>
          )}
          {item.resaleStatus === "listed" && (
            <div className="flex flex-wrap items-end gap-2">
              <Field label={t("resale.soldPrice")}>
                <input aria-label={t("resale.soldPrice")} className={inputCls} inputMode="decimal" value={soldPrice} onChange={(e) => setSoldPrice(e.target.value)} placeholder="0.00" />
              </Field>
              <button type="button" className={btnGhost} disabled={setResale.isPending || parseEurToCents(soldPrice) == null} onClick={() => setResale.mutate({ status: "sold", priceCents: parseEurToCents(soldPrice) ?? 0 })}>
                <Check className="h-4 w-4" aria-hidden /> {t("resale.markSold")}
              </button>
              <button type="button" className={btnGhost} onClick={() => setResale.mutate({ status: "cancelled" })} disabled={setResale.isPending}>{t("common.cancel")}</button>
            </div>
          )}
          {item.resaleStatus === "sold" && item.resalePriceCents != null && (
            <p className="text-sm font-bold text-[var(--text)]">{t("resale.soldLine", { amount: fmt(item.resalePriceCents) })}</p>
          )}
          {msg && <p role="status" className="text-sm text-[var(--dim)]">{msg}</p>}
        </div>
      )}
    </div>
  );
}

type ReceiptFields = {
  name: string; retailer: string; priceCents: number | null; date: string;
  serialNumber: string; trackingNumber: string; category: string; confidence: number;
};

// Receipt inbox: paste or photograph a receipt once — Owlget extracts,
// files the Library passport, starts price protection and logs the
// Money expense automatically. Only low-confidence extractions ask
// for a quick confirm/edit first. Email forwarding is honestly
// marked as coming soon (no fake inbox address).
function ReceiptInbox() {
  useLang();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<ReceiptFields | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [lastFiled, setLastFiled] = useState<{ ownedId: number; expenseId: number | null } | null>(null);

  async function fileIt(f: ReceiptFields) {
    const price = f.priceCents ?? 0;
    const warranty = (() => {
      const d = new Date(`${f.date}T00:00:00`);
      d.setFullYear(d.getFullYear() + 2);
      return d.toISOString().slice(0, 10);
    })();
    const added = await api.addOwnedItem({
      name: f.name.trim(),
      category: f.category || "Other",
      purchaseDate: f.date,
      pricePaidCents: price,
      protectionDays: 30,
      warrantyEndDate: warranty,
      ...(f.retailer.trim() ? { retailer: f.retailer.trim() } : {}),
      ...(f.serialNumber.trim() ? { serialNumber: f.serialNumber.trim() } : {}),
    });
    // A tracking number in the order email starts delivery tracking
    // (no number → the call just confirms the empty tracking fields).
    const tracking = f.trackingNumber.trim();
    await api.setOrderTracking({
      id: added.id,
      trackingNumber: tracking || null,
      ...(tracking ? { orderStatus: "shipped" as const } : {}),
    }).catch(() => {});
    let expenseId: number | null = null;
    if (price > 0) {
      const exp = await api.addExpense({ label: f.name.trim(), amountCents: price, category: f.category || "Other", date: f.date });
      expenseId = exp.id;
    }
    // Passport links from live search — applied when found.
    void api.findPassportLinks({ name: f.name.trim() }).then(async (links) => {
      if (links.manualUrl || links.repairGuide || links.spareParts) {
        await api.updateOwnedItem({
          id: added.id, name: f.name.trim(), category: f.category || "Other",
          retailer: f.retailer.trim() ? f.retailer.trim() : null,
          purchaseDate: f.date, pricePaidCents: price, warrantyEndDate: warranty,
          manualUrl: links.manualUrl, repairGuide: links.repairGuide, spareParts: links.spareParts,
          serialNumber: f.serialNumber.trim() ? f.serialNumber.trim() : null, notes: null,
          modelNumber: null, ean: null, mpn: null,
        }).catch(() => {});
        queryClient.invalidateQueries();
      }
    }).catch(() => {});
    setLastFiled({ ownedId: added.id, expenseId });
    setPending(null);
    setText("");
    setMsg(t("receipt.filed", { name: f.name.trim() }));
    queryClient.invalidateQueries();
  }

  async function processText() {
    if (!text.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.parseReceiptText({ text: text.trim() });
      const f: ReceiptFields = {
        name: r.name ?? "", retailer: r.retailer ?? "", priceCents: r.priceCents,
        date: r.date ?? todayStr(), serialNumber: r.serialNumber ?? "",
        trackingNumber: r.trackingNumber ?? "",
        category: r.category ?? "Other", confidence: r.confidence,
      };
      if (f.confidence >= 0.7 && f.name.trim() && f.priceCents != null) await fileIt(f);
      else { setPending(f); setMsg(t("receipt.confirm")); }
    } catch {
      setMsg(t("receipt.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function processPhoto(file: File) {
    setBusy(true);
    setMsg(null);
    try {
      const { dataBase64, mimeType } = await fileToBase64(file);
      const r = await api.scanReceiptImage({ dataBase64, mimeType });
      if (r.found && r.name) {
        await fileIt({
          name: r.name, retailer: r.retailer ?? "",
          priceCents: r.priceEur != null ? Math.round(r.priceEur * 100) : null,
          date: r.purchaseDate ?? todayStr(), serialNumber: r.serialNumber ?? "",
          trackingNumber: "",
          category: r.category ?? "Other", confidence: 0.9,
        });
      } else {
        setMsg(r.summary || t("receipt.failed"));
      }
    } catch {
      setMsg(t("receipt.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <p className="font-display flex items-center gap-2 text-base font-extrabold text-[var(--text)]"><Package className="h-5 w-5" aria-hidden /> {t("receipt.title")}</p>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("receipt.body")}</p>
      <label htmlFor="receipt-text" className="sr-only">{t("receipt.title")}</label>
      <textarea
        id="receipt-text"
        {...FIELDS.parseReceiptText.text}
        className={`${inputCls} mt-3`}
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("receipt.ph")}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={() => void processText()} disabled={busy || !text.trim()}>
          <Sparkles className="h-4 w-4" aria-hidden /> {busy ? t("receipt.working") : t("receipt.fileBtn")}
        </button>
        <label className={`${btnGhost} cursor-pointer`}>
          <Camera className="h-4 w-4" aria-hidden /> {t("receipt.photoBtn")}
          <input type="file" accept="image/jpeg,image/png" className="sr-only" aria-label={t("receipt.photoBtn")} disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void processPhoto(f); e.target.value = ""; }} />
        </label>
      </div>
      <p className="mt-3 text-xs text-[var(--dim)]">{t("receipt.emailSoon")}</p>
      {pending && (
        <form className="mt-3 grid gap-3 rounded-2xl bg-[var(--surface-2)] p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (pending.name.trim() && pending.priceCents != null) void fileIt(pending); }}>
          <Field label={t("form.productName")}><input aria-label={t("form.productName")} {...FIELDS.addOwnedItem.name} className={inputCls} value={pending.name} onChange={(e) => setPending({ ...pending, name: e.target.value })} /></Field>
          <Field label={t("form.boughtFrom")}><input aria-label={t("form.boughtFrom")} {...FIELDS.updateOwnedItem.retailer} className={inputCls} value={pending.retailer} onChange={(e) => setPending({ ...pending, retailer: e.target.value })} /></Field>
          <Field label={t("form.pricePaid")}><input aria-label={t("form.pricePaid")} className={inputCls} inputMode="decimal" value={pending.priceCents != null ? String(pending.priceCents / 100) : ""} onChange={(e) => setPending({ ...pending, priceCents: parseEurToCents(e.target.value) })} /></Field>
          <Field label={t("form.purchaseDate")}><input aria-label={t("form.purchaseDate")} type="date" className={inputCls} value={pending.date} onChange={(e) => setPending({ ...pending, date: e.target.value })} /></Field>
          <Field label={t("ship.tracking")}><input aria-label={t("ship.tracking")} {...FIELDS.setOrderTracking.trackingNumber} className={inputCls} value={pending.trackingNumber} onChange={(e) => setPending({ ...pending, trackingNumber: e.target.value })} /></Field>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnPrimary} disabled={busy}><Check className="h-4 w-4" aria-hidden /> {t("receipt.confirmBtn")}</button>
            <button type="button" className={btnGhost} onClick={() => setPending(null)}>{t("common.cancel")}</button>
          </div>
        </form>
      )}
      {msg && (
        <p role="status" className="mt-3 text-sm font-medium text-[var(--text)]">
          {msg}{" "}
          {lastFiled && (
            <button type="button" className="font-bold underline underline-offset-2" onClick={async () => { await api.deleteOwnedItem({ id: lastFiled.ownedId }); if (lastFiled.expenseId) await api.deleteExpense({ id: lastFiled.expenseId }).catch(() => {}); setLastFiled(null); setMsg(null); queryClient.invalidateQueries(); }}>
              {t("receipt.undo")}
            </button>
          )}
        </p>
      )}
    </div>
  );
}

// Category artwork for an owned item: no product photos at all —
// each category gets its own Owlget-palette gradient tile with a
// line icon, so the library reads as one designed system and never
// shows a photo of a product the user doesn't own.
const CAT_ART: Record<string, { cls: string; icon: ReactNode }> = {
  Tech: { cls: "from-[#e3d7ff] to-[#a5c8f5]", icon: <Cpu className="h-6 w-6" aria-hidden /> },
  Home: { cls: "from-[#fdeeda] to-[#ffb59d]", icon: <Armchair className="h-6 w-6" aria-hidden /> },
  Fashion: { cls: "from-[#ffb59d] to-[#ff9d87]", icon: <Shirt className="h-6 w-6" aria-hidden /> },
  Sports: { cls: "from-[#e9fbc8] to-[#cdf463]", icon: <Dumbbell className="h-6 w-6" aria-hidden /> },
  Gaming: { cls: "from-[#e3d7ff] to-[#67c7ff]", icon: <Gamepad2 className="h-6 w-6" aria-hidden /> },
  Beauty: { cls: "from-[#ffe9a8] to-[#ffb59d]", icon: <Sparkles className="h-6 w-6" aria-hidden /> },
  Kids: { cls: "from-[#e3d7ff] to-[#ffb59d]", icon: <Baby className="h-6 w-6" aria-hidden /> },
  Motors: { cls: "from-[#ece9f7] to-[#b79ced]", icon: <Car className="h-6 w-6" aria-hidden /> },
  Other: { cls: "from-[#f3e7dd] to-[#e3d7ff]", icon: <Package className="h-6 w-6" aria-hidden /> },
};
function CatTile({ category, sizeCls = "h-14 w-14 rounded-[18px]" }: { category: string; sizeCls?: string }) {
  const art = CAT_ART[category] ?? CAT_ART.Other!;
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center bg-gradient-to-br text-[#171321] shadow-inner ring-1 ring-black/5 ${art.cls} ${sizeCls}`}>
      {art.icon}
    </span>
  );
}

// The car passport (category Motors): VIN, plate, mileage, fuel,
// gearbox, first registration and the three dates that matter — TÜV /
// inspection, insurance renewal, next service — each with a one-tap
// reminder, plus the stored-documents checklist. Every field is the
// owner's own entry (edited via the passport form); nothing is
// fetched or invented.
const CAR_DOC_KEYS = ["registration", "servicebook", "tuv", "insurance", "contract", "key"] as const;
function CarPassportPanel({ item }: { item: OwnedItem }) {
  useLang();
  const queryClient = useQueryClient();
  const [reminded, setReminded] = useState<Record<string, boolean>>({});
  const remind = useMutation({
    mutationFn: (r: { field: string; title: string; dueDate: string }) => api.addReminder({ title: r.title, dueDate: r.dueDate }),
    onSuccess: (_r, vars) => {
      setReminded((prev) => ({ ...prev, [vars.field]: true }));
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
    },
  });
  const saveDocs = useMutation({
    mutationFn: (docs: string[]) =>
      api.updateOwnedItem({
        id: item.id,
        name: item.name,
        category: item.category,
        retailer: item.retailer,
        purchaseDate: item.purchaseDate,
        pricePaidCents: item.pricePaidCents,
        warrantyEndDate: item.warrantyEndDate,
        manualUrl: item.manualUrl,
        repairGuide: item.repairGuide,
        spareParts: item.spareParts,
        serialNumber: item.serialNumber,
        modelNumber: item.modelNumber,
        ean: item.ean,
        mpn: item.mpn,
        notes: item.notes,
        documents: docs,
      }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const dateRow = (field: string, label: string, date: string | null) => (
    <div>
      <dt className="text-xs font-medium text-[var(--dim)]">{label}</dt>
      <dd className="flex flex-wrap items-center gap-2 text-[var(--text)]">
        {date ? <>{fmtDate(date)} <span className="text-xs text-[var(--dim)]">({dueLabel(date)})</span></> : "—"}
        {date && (
          <button
            type="button"
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 text-[11px] font-bold text-[var(--text)]"
            disabled={remind.isPending || reminded[field]}
            onClick={() => remind.mutate({ field, title: `${label} — ${item.name}`, dueDate: date })}
          >
            <Bell className="h-3 w-3" aria-hidden /> {reminded[field] ? t("car.pp.reminded") : t("car.pp.remind")}
          </button>
        )}
      </dd>
    </div>
  );
  const hasAny = item.vin || item.licensePlate || item.mileageKm != null || item.fuelType || item.gearbox || item.firstRegistration || item.tuvUntil || item.insuranceUntil || item.serviceUntil;
  return (
    <section aria-label={t("car.pp.title")} className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
        <Car className="h-4 w-4" aria-hidden /> {t("car.pp.title")}
      </p>
      {hasAny ? (
        <dl className="mt-2.5 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.pp.vin")}</dt>
            <dd className="text-[var(--text)]">{item.vin ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.pp.plate")}</dt>
            <dd className="text-[var(--text)]">{item.licensePlate ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.pp.mileage")}</dt>
            <dd className="text-[var(--text)]">{item.mileageKm != null ? t("car.km", { n: item.mileageKm.toLocaleString(localeOf(getLang())) }) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.pp.firstReg")}</dt>
            <dd className="text-[var(--text)]">{fmtDate(item.firstRegistration)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.fuel")}</dt>
            <dd className="text-[var(--text)]">{item.fuelType ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("car.gearbox")}</dt>
            <dd className="text-[var(--text)]">{item.gearbox ?? "—"}</dd>
          </div>
          {dateRow("tuv", t("car.pp.tuv"), item.tuvUntil)}
          {dateRow("insurance", t("car.pp.insurance"), item.insuranceUntil)}
          {dateRow("service", t("car.pp.service"), item.serviceUntil)}
        </dl>
      ) : (
        <p className="mt-1.5 text-sm text-[var(--dim)]">{t("car.pp.vin")} · {t("car.pp.plate")} · {t("car.pp.tuv")} — {t("form.editPassport")}</p>
      )}
      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t("car.pp.docs")}</p>
      <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
        {CAR_DOC_KEYS.map((k) => {
          const on = item.documents.includes(k);
          return (
            <li key={k}>
              <label className="flex min-h-9 items-center gap-2.5 text-sm text-[var(--text)]">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[#7cb518]"
                  checked={on}
                  disabled={saveDocs.isPending}
                  aria-label={t(`car.doc.${k}`)}
                  onChange={() => saveDocs.mutate(on ? item.documents.filter((d) => d !== k) : [...item.documents, k])}
                />
                <span>{t(`car.doc.${k}`)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OwnedCard({ item }: { item: OwnedItem }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.deleteOwnedItem({ id: item.id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const warrantyDays = item.warrantyEndDate ? daysUntil(item.warrantyEndDate) : null;
  const warrantyState =
    warrantyDays == null
      ? null
      : warrantyDays < 0
        ? "expired"
        : warrantyDays <= 60
          ? "ending"
          : "active";

  return (
    <article className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4">
      {/* Clean card: photo + name only. One tap opens the full
          detail — passport (warranty, manual, serial, receipt
          facts), price protection, delivery, repair and resale. */}
      <button
        type="button"
        className="flex w-full min-w-0 items-center gap-3 text-left"
        aria-expanded={open}
        aria-label={`${item.name} — ${t("lib.passport")}`}
        onClick={() => setOpen((o) => !o)}
      >
        {(() => {
          const photo = deckPhoto(item.name);
          return photo ? (
            <img src={photo.img} alt={t(photo.altKey)} className="h-14 w-14 shrink-0 rounded-[18px] object-cover shadow-inner ring-1 ring-black/5" loading="lazy" />
          ) : (
            <CatTile category={item.category} />
          );
        })()}
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-[17px] font-bold tracking-tight text-[var(--text)]">{item.name}</span>
          <span className="block truncate text-xs text-[var(--dim)]">
            {catLabel(item.category)} · {fmt(item.pricePaidCents)}
          </span>
          {item.retailer && companyLogo(item.retailer) && (
            <span className="mt-1 block"><CompanyChip name={item.retailer} /></span>
          )}
          {/* Status at a glance: where the order is, whether the
              price is being watched, whether it's up for resale —
              the three things the old card buried in five panels. */}
          <span className="mt-1.5 flex flex-wrap gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--text)]">
              <Truck className="h-3 w-3" aria-hidden />
              {item.orderStatus === "ordered" ? t("ship.state.ordered") : item.orderStatus === "delivered" ? t("ship.state.delivered") : item.orderStatus === "returned" ? t("ship.state.returned") : t("ship.state.shipped")}
            </span>
            {item.protectionStatus === "watching" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--text)]">
                <ShieldCheck className="h-3 w-3" aria-hidden /> {t("prot.state.watching")}
              </span>
            )}
            {item.protectionStatus === "drop_found" && item.protectionBestCents != null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-black text-black">
                <TrendingDown className="h-3 w-3" aria-hidden /> −{fmt(item.pricePaidCents - item.protectionBestCents)}
              </span>
            )}
            {item.protectionStatus === "claimed" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--text)]">
                <ShieldCheck className="h-3 w-3" aria-hidden /> {t("prot.state.claimed")}
              </span>
            )}
            {item.resaleStatus !== "none" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ffb59d] px-2 py-0.5 text-[11px] font-bold text-[#171321]">
                <Tag className="h-3 w-3" aria-hidden /> {t(`resale.state.${item.resaleStatus}`)}
              </span>
            )}
          </span>
        </span>
        {warrantyState && (
          <span
            className={
              warrantyState === "expired"
                ? "shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--dim)]"
                : warrantyState === "ending"
                  ? "shrink-0 rounded-full bg-[#fde8cf] px-2.5 py-1 text-xs font-bold text-[var(--amber)]"
                  : "shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]"
            }
          >
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            {warrantyState === "expired"
              ? t("lib.warrantyExpired")
              : t("lib.warrantyChip", { label: dueLabel(item.warrantyEndDate!).toLowerCase() })}
          </span>
        )}
        <ChevronDown className={`h-5 w-5 shrink-0 text-[var(--dim)] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && !editing && (
        <dl className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("form.purchaseDate")}</dt>
            <dd className="text-[var(--text)]">{fmtDate(item.purchaseDate)} · {fmt(item.pricePaidCents)}{item.retailer ? ` · ${item.retailer}` : ""}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("own.returnTitle")}</dt>
            <dd className="text-[var(--text)]">{(() => { const end = new Date(`${item.purchaseDate}T00:00:00`); end.setDate(end.getDate() + 30); const days = Math.ceil((end.getTime() - Date.now()) / 86400000); return days > 0 ? t("own.returnDays", { n: String(days) }) : t("own.returnClosed"); })()}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.warrantyEnds")}</dt>
            <dd className="text-[var(--text)]">{fmtDate(item.warrantyEndDate)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.serial")}</dt>
            <dd className="text-[var(--text)]">{item.serialNumber ?? t("lib.serialNone")}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.model")}</dt>
            <dd className="text-[var(--text)]">{item.modelNumber ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.ean")}</dt>
            <dd className="text-[var(--text)]">{item.ean ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.mpn")}</dt>
            <dd className="text-[var(--text)]">{item.mpn ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.manual")}</dt>
            <dd className="text-[var(--text)]">
              {safeHref(item.manualUrl) ? (
                <a href={safeHref(item.manualUrl)!} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">
                  {t("lib.openManual")}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.spare")}</dt>
            <dd className="text-[var(--text)]">{item.spareParts ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-[var(--dim)]">{t("lib.repair")}</dt>
            <dd className="whitespace-pre-wrap text-[var(--text)]">{item.repairGuide ?? "—"}</dd>
          </div>
          {item.notes && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--dim)]">{t("form.notes")}</dt>
              <dd className="text-[var(--text)]">{item.notes}</dd>
            </div>
          )}
          {(item.repairGuide ?? "").length + (item.notes ?? "").length >= 20 && (
            <div className="sm:col-span-2">
              <button
                type="button"
                className={btnGhost}
                disabled={summarizing}
                onClick={async () => {
                  setSummarizing(true);
                  try {
                    const res = await api.summarizeManual({ title: item.name, text: [item.repairGuide ?? "", item.notes ?? ""].join("\n") });
                    setSummary(res.summary ?? t("err.summaryNone"));
                  } catch {
                    setSummary(t("err.summaryFailed"));
                  } finally {
                    setSummarizing(false);
                  }
                }}
              >
                <Sparkles className="h-4 w-4" aria-hidden /> {summarizing ? t("lib.summarising") : t("lib.summarise")}
              </button>
              {summary && <p role="status" className="mt-2 whitespace-pre-wrap rounded-2xl bg-[var(--surface)] p-3 text-sm text-[var(--text)]">{summary}</p>}
            </div>
          )}
          <div className="flex gap-2 pt-1 sm:col-span-2">
            <button type="button" className={btnGhost} onClick={() => setEditing(true)}>
              {t("form.editPassport")}
            </button>
            <button
              type="button"
              className={btnGhost}
              aria-label={t("lib.removeAria", { name: item.name })}
              onClick={() => remove.mutate()}
              disabled={remove.isPending}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> {t("form.remove")}
            </button>
          </div>
        </dl>
      )}

      {open && editing && (
        <OwnedEditForm item={item} onDone={() => setEditing(false)} />
      )}

      {open && !editing && (
        <>
          {item.category === "Motors" && <CarPassportPanel item={item} />}
          <ProtectionPanel item={item} />
          <RegretShieldPanel item={item} />
          <DeliveryPanel item={item} />
          <RepairReplacePanel item={item} />
          <ResalePanel item={item} />
        </>
      )}
    </article>
  );
}

function OwnedEditForm({ item, onDone }: { item: OwnedItem; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [retailer, setRetailer] = useState(item.retailer ?? "");
  const [purchaseDate, setPurchaseDate] = useState(item.purchaseDate);
  const [price, setPrice] = useState(String(item.pricePaidCents / 100));
  const [warrantyEnd, setWarrantyEnd] = useState(item.warrantyEndDate ?? "");
  const [manualUrl, setManualUrl] = useState(item.manualUrl ?? "");
  const [repairGuide, setRepairGuide] = useState(item.repairGuide ?? "");
  const [spareParts, setSpareParts] = useState(item.spareParts ?? "");
  const [serial, setSerial] = useState(item.serialNumber ?? "");
  const [modelNumber, setModelNumber] = useState(item.modelNumber ?? "");
  const [ean, setEan] = useState(item.ean ?? "");
  const [mpn, setMpn] = useState(item.mpn ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  // Car passport fields (category Motors).
  const [vin, setVin] = useState(item.vin ?? "");
  const [plate, setPlate] = useState(item.licensePlate ?? "");
  const [mileage, setMileage] = useState(item.mileageKm != null ? String(item.mileageKm) : "");
  const [fuelType, setFuelType] = useState(item.fuelType ?? "");
  const [gearbox, setGearbox] = useState(item.gearbox ?? "");
  const [firstReg, setFirstReg] = useState(item.firstRegistration ?? "");
  const [tuvUntil, setTuvUntil] = useState(item.tuvUntil ?? "");
  const [insuranceUntil, setInsuranceUntil] = useState(item.insuranceUntil ?? "");
  const [serviceUntil, setServiceUntil] = useState(item.serviceUntil ?? "");

  const save = useMutation({
    mutationFn: async () =>
      api.updateOwnedItem({
        id: item.id,
        name: name.trim(),
        category,
        retailer: retailer.trim() ? retailer.trim() : null,
        purchaseDate,
        pricePaidCents: parseEurToCents(price) ?? item.pricePaidCents,
        warrantyEndDate: warrantyEnd ? warrantyEnd : null,
        manualUrl: manualUrl.trim() ? manualUrl.trim() : null,
        repairGuide: repairGuide.trim() ? repairGuide.trim() : null,
        spareParts: spareParts.trim() ? spareParts.trim() : null,
        serialNumber: serial.trim() ? serial.trim() : null,
        modelNumber: modelNumber.trim() ? modelNumber.trim() : null,
        ean: ean.trim() ? ean.trim() : null,
        mpn: mpn.trim() ? mpn.trim() : null,
        notes: notes.trim() ? notes.trim() : null,
        vin: vin.trim() ? vin.trim() : null,
        licensePlate: plate.trim() ? plate.trim() : null,
        mileageKm: mileage.trim() ? Number(mileage.replace(/[^\d]/g, "")) || null : null,
        fuelType: fuelType.trim() ? fuelType.trim() : null,
        gearbox: gearbox.trim() ? gearbox.trim() : null,
        firstRegistration: firstReg ? firstReg : null,
        tuvUntil: tuvUntil ? tuvUntil : null,
        insuranceUntil: insuranceUntil ? insuranceUntil : null,
        serviceUntil: serviceUntil ? serviceUntil : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      onDone();
    },
  });

  return (
    <form
      className="mt-2 grid gap-3 rounded-[20px] border border-black/5 dark:border-white/10 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field label={t("form.productName")}>
        <input aria-label={t("form.productName")} {...FIELDS.updateOwnedItem.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <CategorySelect id={`own-edit-cat-${item.id}`} label={t("wish.category")} value={category} onChange={setCategory} />
      <Field label={t("form.boughtFrom")}>
        <input aria-label={t("form.boughtFrom")} {...FIELDS.updateOwnedItem.retailer} className={inputCls} value={retailer} onChange={(e) => setRetailer(e.target.value)} />
      </Field>
      <Field label={t("form.pricePaid")}>
        <input aria-label={t("form.pricePaid")} className={inputCls} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
      </Field>
      <Field label={t("form.purchaseDate")}>
        <input aria-label={t("form.purchaseDate")} type="date" className={inputCls} value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
      </Field>
      <Field label={t("form.warrantyEnds")}>
        <input aria-label={t("form.warrantyEnds")} type="date" className={inputCls} value={warrantyEnd} onChange={(e) => setWarrantyEnd(e.target.value)} />
      </Field>
      <Field label={t("form.manualLink")}>
        <input aria-label={t("form.manualLink")} {...FIELDS.updateOwnedItem.manualUrl} className={inputCls} value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} />
      </Field>
      <Field label={t("lib.serial")}>
        <input aria-label={t("lib.serial")} {...FIELDS.updateOwnedItem.serialNumber} className={inputCls} value={serial} onChange={(e) => setSerial(e.target.value)} />
      </Field>
      <Field label={t("lib.model")}>
        <input aria-label={t("lib.model")} {...FIELDS.updateOwnedItem.modelNumber} className={inputCls} value={modelNumber} onChange={(e) => setModelNumber(e.target.value)} />
      </Field>
      <Field label={t("lib.ean")}>
        <input aria-label={t("lib.ean")} {...FIELDS.updateOwnedItem.ean} className={inputCls} value={ean} onChange={(e) => setEan(e.target.value)} />
      </Field>
      <Field label={t("lib.mpn")}>
        <input aria-label={t("lib.mpn")} {...FIELDS.updateOwnedItem.mpn} className={inputCls} value={mpn} onChange={(e) => setMpn(e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t("form.repair")}>
          <textarea aria-label={t("form.repair")} {...FIELDS.updateOwnedItem.repairGuide} className={inputCls} rows={2} value={repairGuide} onChange={(e) => setRepairGuide(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={t("form.spare")}>
          <input aria-label={t("form.spare")} {...FIELDS.updateOwnedItem.spareParts} className={inputCls} value={spareParts} onChange={(e) => setSpareParts(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={t("form.notes")}>
          <input aria-label={t("form.notes")} {...FIELDS.updateOwnedItem.notes} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      {category === "Motors" && (
        <>
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--text)] sm:col-span-2">
            <Car className="h-4 w-4" aria-hidden /> {t("car.pp.title")}
          </p>
          <Field label={t("car.pp.vin")}>
            <input aria-label={t("car.pp.vin")} {...FIELDS.updateOwnedItem.vin} className={inputCls} value={vin} onChange={(e) => setVin(e.target.value)} autoComplete="off" />
          </Field>
          <Field label={t("car.pp.plate")}>
            <input aria-label={t("car.pp.plate")} {...FIELDS.updateOwnedItem.licensePlate} className={inputCls} value={plate} onChange={(e) => setPlate(e.target.value)} autoComplete="off" />
          </Field>
          <Field label={t("car.pp.mileage")}>
            <input aria-label={t("car.pp.mileage")} className={inputCls} inputMode="numeric" value={mileage} onChange={(e) => setMileage(e.target.value)} />
          </Field>
          <Field label={t("car.pp.firstReg")}>
            <input aria-label={t("car.pp.firstReg")} type="date" className={inputCls} value={firstReg} onChange={(e) => setFirstReg(e.target.value)} />
          </Field>
          <Field label={t("car.fuel")}>
            <input aria-label={t("car.fuel")} {...FIELDS.updateOwnedItem.fuelType} className={inputCls} value={fuelType} onChange={(e) => setFuelType(e.target.value)} autoComplete="off" />
          </Field>
          <Field label={t("car.gearbox")}>
            <input aria-label={t("car.gearbox")} {...FIELDS.updateOwnedItem.gearbox} className={inputCls} value={gearbox} onChange={(e) => setGearbox(e.target.value)} autoComplete="off" />
          </Field>
          <Field label={t("car.pp.tuv")}>
            <input aria-label={t("car.pp.tuv")} type="date" className={inputCls} value={tuvUntil} onChange={(e) => setTuvUntil(e.target.value)} />
          </Field>
          <Field label={t("car.pp.insurance")}>
            <input aria-label={t("car.pp.insurance")} type="date" className={inputCls} value={insuranceUntil} onChange={(e) => setInsuranceUntil(e.target.value)} />
          </Field>
          <Field label={t("car.pp.service")}>
            <input aria-label={t("car.pp.service")} type="date" className={inputCls} value={serviceUntil} onChange={(e) => setServiceUntil(e.target.value)} />
          </Field>
        </>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className={btnPrimary} disabled={save.isPending}>
          {save.isPending ? t("common.saving") : t("form.savePassport")}
        </button>
        <button type="button" className={btnGhost} onClick={onDone}>
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}

// --------------------------------------------------------------------- Lists
function ListsView() {
  useLang();
  const queryClient = useQueryClient();
  const lists = useQuery({
    queryKey: ["lists"],
    queryFn: () => api.listSharedLists({}),
  });
  const [listName, setListName] = useState("");
  const create = useMutation({
    mutationFn: () => api.createSharedList({ name: listName.trim() }),
    onSuccess: () => {
      setListName("");
      queryClient.invalidateQueries();
    },
  });
  const removeList = useMutation({
    mutationFn: (id: number) => api.deleteSharedList({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  const data: SharedLists = lists.data?.lists ?? [];

  return (
    <div className="grid gap-4">
      <form
        className="flex flex-wrap items-end gap-2 rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (listName.trim()) create.mutate();
        }}
      >
        <div className="min-w-52 flex-1">
          <label htmlFor="new-list-name" className={labelCls}>
            {t("lists.newLabel")}
          </label>
          <input
            id="new-list-name"
            {...FIELDS.createSharedList.name}
            className={inputCls}
            placeholder={t("lists.newPh")}
            value={listName}
            onChange={(e) => setListName(e.target.value)}
          />
        </div>
        <button type="submit" className={btnPrimary} disabled={create.isPending || !listName.trim()}>
          <Plus className="h-4 w-4" aria-hidden /> {t("lists.create")}
        </button>
      </form>

      {lists.isPending && <p className="text-sm text-[var(--dim)]">{t("lists.loading")}</p>}
      {lists.data && data.length === 0 && (
        <EmptyState
          icon={<ListChecks className="h-5 w-5" aria-hidden />}
          title={t("lists.emptyTitle")}
          body={t("lists.emptyBody")}
        />
      )}
      {data.map((list) => (
        <SharedListCard
          key={list.id}
          list={list}
          onDelete={() => removeList.mutate(list.id)}
        />
      ))}
    </div>
  );
}

function SharedListCard({
  list,
  onDelete,
}: {
  list: SharedLists[number];
  onDelete: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [by, setBy] = useState("");
  const boughtCount = list.items.filter((i) => i.bought).length;

  const addItem = useMutation({
    mutationFn: () =>
      api.addSharedListItem({
        listId: list.id,
        name: name.trim(),
        ...(qty.trim() ? { quantity: qty.trim() } : {}),
        ...(by.trim() ? { addedBy: by.trim() } : {}),
      }),
    onSuccess: () => {
      setName("");
      setQty("");
      queryClient.invalidateQueries();
    },
  });
  const updateItem = useMutation({
    mutationFn: (args: Parameters<typeof api.updateSharedListItem>[0]) =>
      api.updateSharedListItem(args),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const removeItem = useMutation({
    mutationFn: (id: number) => api.deleteSharedListItem({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  return (
    <section className="rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">{list.name}</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--dim)]">
            {t("lists.bought", { a: String(boughtCount), b: String(list.items.length) })}
          </span>
          <button
            type="button"
            className={btnGhost}
            aria-label={t("lists.deleteAria", { name: list.name })}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      {list.items.length > 0 && (
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full bg-[var(--accent)]"
            style={{ width: `${Math.round((boughtCount / list.items.length) * 100)}%` }}
          />
        </div>
      )}
      <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
        {list.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-2 py-2.5">
            <label className="flex min-w-44 flex-1 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[#ff9d87]"
                checked={item.bought}
                aria-label={t("lists.markBought", { name: item.name })}
                onChange={(e) =>
                  updateItem.mutate({
                    id: item.id,
                    claimedBy: item.claimedBy,
                    bought: e.target.checked,
                    priceCents: item.priceCents,
                  })
                }
              />
              <span className={item.bought ? "text-[var(--dim)] line-through" : "text-[var(--text)]"}>
                {item.name}
                {item.quantity ? ` · ${item.quantity}` : ""}
              </span>
            </label>
            <span className="text-xs text-[var(--dim)]">
              {item.addedBy ? t("lists.addedBy", { name: item.addedBy }) : ""}
              {item.claimedBy ? ` · ${t("lists.gettingIt", { name: item.claimedBy })}` : ""}
              {item.priceCents != null ? ` · ${fmt(item.priceCents)}` : ""}
            </span>
            {!item.bought && (
              <ClaimControl
                item={item}
                onClaim={(who) =>
                  updateItem.mutate({
                    id: item.id,
                    claimedBy: who,
                    bought: item.bought,
                    priceCents: item.priceCents,
                  })
                }
              />
            )}
            <button
              type="button"
              className={btnGhost}
              aria-label={t("lists.removeItemAria", { name: item.name, list: list.name })}
              onClick={() => removeItem.mutate(item.id)}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex flex-wrap items-end gap-2 border-t border-black/5 dark:border-white/10 pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) addItem.mutate();
        }}
      >
        <div className="min-w-40 flex-1">
          <label htmlFor={`list-item-${list.id}`} className={labelCls}>
            {t("lists.addItem")}
          </label>
          <input
            id={`list-item-${list.id}`}
            {...FIELDS.addSharedListItem.name}
            className={inputCls}
            placeholder={t("lists.neededPh")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="w-24">
          <label htmlFor={`list-qty-${list.id}`} className={labelCls}>
            {t("lists.qty")}
          </label>
          <input
            id={`list-qty-${list.id}`}
            className={inputCls}
            placeholder="x2"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
        <div className="w-32">
          <label htmlFor={`list-by-${list.id}`} className={labelCls}>
            {t("lists.yourName")}
          </label>
          <input
            id={`list-by-${list.id}`}
            className={inputCls}
            placeholder={t("lists.addedByPh")}
            value={by}
            onChange={(e) => setBy(e.target.value)}
          />
        </div>
        <button type="submit" className={btnPrimary} disabled={addItem.isPending || !name.trim()}>
          <Plus className="h-4 w-4" aria-hidden /> {t("common.add")}
        </button>
      </form>
    </section>
  );
}

function ClaimControl({
  item,
  onClaim,
}: {
  item: SharedLists[number]["items"][number];
  onClaim: (who: string | null) => void;
}) {
  const [who, setWho] = useState("");
  const [open, setOpen] = useState(false);
  if (item.claimedBy) {
    return (
      <button type="button" className={btnGhost} onClick={() => onClaim(null)}>
        {t("lists.unclaim")}
      </button>
    );
  }
  if (!open) {
    return (
      <button type="button" className={btnGhost} onClick={() => setOpen(true)}>
        {t("lists.illGetIt")}
      </button>
    );
  }
  return (
    <span className="flex items-center gap-1">
      <input
        aria-label={t("lists.claimNameAria")}
        className="w-28 rounded-[16px] border border-black/5 dark:border-white/10 bg-[var(--surface)] px-2 py-1.5 text-sm"
        placeholder={t("lists.claimNamePh")}
        value={who}
        onChange={(e) => setWho(e.target.value)}
      />
      <button
        type="button"
        className={btnGhost}
        onClick={() => {
          if (who.trim()) onClaim(who.trim());
        }}
      >
        {t("lists.claim")}
      </button>
    </span>
  );
}

// ----------------------------------------------------------------- Reminders
function RemindersSection({ compact }: { compact?: boolean }) {
  useLang();
  const queryClient = useQueryClient();
  const reminders = useQuery({
    queryKey: ["reminders"],
    queryFn: () => api.listReminders({}),
  });
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(todayStr());
  const [note, setNote] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const add = useMutation({
    mutationFn: () =>
      api.addReminder({
        title: title.trim(),
        dueDate: due,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    onSuccess: () => {
      setTitle("");
      setNote("");
      setShowAdd(false);
      queryClient.invalidateQueries();
    },
  });
  const setDone = useMutation({
    mutationFn: (args: { id: number; done: boolean }) => api.setReminderDone(args),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteReminder({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  const all: Reminder[] = reminders.data?.reminders ?? [];
  const shown = compact ? all.slice(0, 5) : all;

  return (
    <section className="rounded-[22px] bg-[var(--surface)] shadow-[0_12px_32px_rgba(23,18,33,0.06)] border border-black/[0.03] p-4">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
        <Bell className="h-5 w-5 text-[var(--accent)]" aria-hidden />
        {t("rem.title")}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t("rem.sub")}
      </p>
      {reminders.isPending && <p className="mt-2 text-sm text-[var(--dim)]">{t("rem.loading")}</p>}
      {reminders.data && all.length === 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]">
          {t("rem.empty")}
        </p>
      )}
      <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
        {shown.map((r) => {
          const manualId = r.id.startsWith("manual-")
            ? Number(r.id.replace("manual-", ""))
            : null;
          const overdue = daysUntil(r.dueDate) < 0 && !r.done;
          return (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              {manualId != null ? (
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[#ff9d87]"
                  checked={r.done}
                  aria-label={t("rem.markDone", { title: r.title })}
                  onChange={(e) => setDone.mutate({ id: manualId, done: e.target.checked })}
                />
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[var(--accent)]">
                  {r.kind === "warranty" ? (
                    <ShieldCheck className="h-4 w-4" aria-hidden />
                  ) : r.kind === "renewal" ? (
                    <RefreshCw className="h-4 w-4" aria-hidden />
                  ) : (
                    <TrendingDown className="h-4 w-4" aria-hidden />
                  )}
                </span>
              )}
              <div className="flex-1">
                <p className={`text-sm font-medium ${r.done ? "text-[var(--dim)] line-through" : "text-[var(--text)]"}`}>
                  {r.title}
                </p>
                {r.note && <p className="text-xs text-[var(--dim)]">{r.note}</p>}
              </div>
              <span
                className={`text-xs font-semibold ${overdue ? "text-[var(--danger)]" : "text-[var(--dim)]"}`}
              >
                {fmtDate(r.dueDate)} · {dueLabel(r.dueDate)}
              </span>
              {manualId != null && (
                <button
                  type="button"
                  className={btnGhost}
                  aria-label={t("rem.deleteAria", { title: r.title })}
                  onClick={() => remove.mutate(manualId)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!compact && !showAdd && (
        <div className="mt-4 border-t border-black/5 dark:border-white/10 pt-3">
          <button type="button" className={btnGhost} aria-expanded={false} onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" aria-hidden /> {t("rem.new")}
          </button>
        </div>
      )}
      {!compact && showAdd && (
        <form
          className="mt-4 flex flex-wrap items-end gap-2 border-t border-black/5 dark:border-white/10 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim()) add.mutate();
          }}
        >
          <div className="min-w-44 flex-1">
            <label htmlFor="reminder-title" className={labelCls}>
              {t("rem.new")}
            </label>
            <input
              id="reminder-title"
              {...FIELDS.addReminder.title}
              className={inputCls}
              placeholder={t("rem.ph")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="reminder-date" className={labelCls}>
              {t("rem.due")}
            </label>
            <input
              id="reminder-date"
              type="date"
              className={inputCls}
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </div>
          <div className="min-w-36 flex-1">
            <label htmlFor="reminder-note" className={labelCls}>
              {t("rem.note")}
            </label>
            <input
              id="reminder-note"
              {...FIELDS.addReminder.note}
              className={inputCls}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button type="submit" className={btnPrimary} disabled={add.isPending || !title.trim()}>
            <Plus className="h-4 w-4" aria-hidden /> {t("common.add")}
          </button>
          <button type="button" className={btnGhost} onClick={() => setShowAdd(false)}>
            {t("common.cancel")}
          </button>
        </form>
      )}
    </section>
  );
}


// ------------------------------------------------------- Voice (one voice)
// Owlget has ONE voice — a warm, natural AI voice in the feel of
// ChatGPT's voice, from the locked server chain Cartesia → ElevenLabs
// → Gemini (one fixed voice ID each; Chirp is not part of the chain).
// It is the same voice for every reply and every language.
//
// Omar's rule, absolute: Owlget NEVER uses the device / system / browser
// voice (speechSynthesis) for its replies — not as a fallback, not on
// timeout, not on quota, not on error. If the AI voice cannot speak,
// Owlget stays silent, shows a small honest note and offers a retry.
// (Voice INPUT — microphone dictation — is a separate feature and is
// unaffected; it lives in the chat's mic handling.)
//
// Page-refresh bug fix: the old player prefetched EVERY chunk in
// parallel as base64 WAV strings, kept up to 60 of them in a cache and
// played them through `data:` URLs. Uncompressed WAV base64 for one
// reply is megabytes; on iOS that memory spike crashed the WebView and
// reloaded the whole page, wiping the chat. This player instead:
//   • fetches only the tiny first chunk up front, and prefetches at
//     most ONE chunk ahead while the current one plays;
//   • decodes base64 to bytes once and plays through a Blob object
//     URL, revoked the moment playback ends or is stopped;
//   • caches decoded bytes for at most 8 short phrases (≤ 400 KB
//     each, ~2 MB total), never base64 strings;
//   • cancels stale runs via a run id — a new reply or Stop discards
//     every in-flight fetch and pending chunk;
//   • wraps everything in try/catch: a voice failure can never throw
//     into React, remount the app or lose chat state.
export type VoicePrefs = { voiceOn: boolean; voiceRate: number };

// Turn written text into natural spoken text: no markdown, no links, no
// symbols or emoji, prices and percentages said the way a person says them.
export function cleanForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, t("speech.link"))
    .replace(/[*_#`>[\]()]/g, "")
    .replace(/€\s?(\d[\d.,]*)/g, `$1 ${t("speech.euros")}`)
    .replace(/£\s?(\d[\d.,]*)/g, `$1 ${t("speech.pounds")}`)
    .replace(/(\d+(?:[.,]\d+)?)\s?%/g, `$1 ${t("speech.percent")}`)
    .replace(/[•·]/g, ", ")
    .replace(/&/g, ` ${t("speech.and")} `)
    .replace(/—/g, ", ")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ------------------------------------------- Owlget voice (server TTS)
// THE ORB-NEVER-TALKS ROOT CAUSE (fixed in this build): every chunk
// used to create a brand-new Audio element and call play() on it
// AFTER an async fetch — outside any user gesture. iOS Safari blocks
// exactly that (play() rejects with NotAllowedError), the rejection
// was swallowed by `.catch(() => done())`, and Owlget "stayed silent"
// with the failure note rendered in the chat composer — BEHIND the
// full-screen orb (z-70), so the user saw and heard nothing at all.
// The fix: ONE shared audio element, unlocked inside the tap that
// opens the orb (a real user gesture), reused for every chunk of
// every reply. An element unlocked by a gesture may keep playing
// after async fetches on iOS; a fresh element per chunk may not.
let sharedAudioEl: HTMLAudioElement | null = null;
let voiceAudioCtx: AudioContext | null = null;
export function unlockVoiceAudio() {
  try {
    if (!sharedAudioEl) {
      sharedAudioEl = new Audio();
      sharedAudioEl.preload = "auto";
    }
    // A 44-byte silent WAV: playing it inside the gesture is what
    // unlocks the element for later programmatic playback on iOS.
    sharedAudioEl.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
    void sharedAudioEl.play().catch(() => { /* gesture-less callers: the orb-open tap retries */ });
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      if (!voiceAudioCtx) voiceAudioCtx = new AC();
      if (voiceAudioCtx.state === "suspended") void voiceAudioCtx.resume().catch(() => { /* ignore */ });
    }
  } catch { /* no audio support — voice fails visibly via onNote, never silently */ }
}
function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = "auto";
  }
  return sharedAudioEl;
}

let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;
// Decoded-audio cache: bytes, not base64 strings; tiny and bounded.
const voiceAudioCache = new Map<string, { buf: Uint8Array; mime: string }>();
const VOICE_CACHE_MAX_ENTRIES = 8;
const VOICE_CACHE_MAX_BYTES = 400_000;
let speechRunId = 0;
let activeSpeechKey = "";
// The conversation's voice session. The server pins each session
// DETERMINISTICALLY to the highest-priority connected voice provider
// (one locked voice ID) and never switches provider or persona for
// the rest of the conversation (a failure retries the same voice
// once, then Owlget stays silent). A new chat starts a new session.
let voiceSessionId = "";
function currentVoiceSession(): string {
  if (!voiceSessionId) {
    voiceSessionId = `vs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }
  return voiceSessionId;
}
export function resetVoiceSession() {
  voiceSessionId = "";
  voiceAudioCache.clear();
}

function releaseCurrentAudio() {
  if (currentAudio) {
    try { currentAudio.pause(); } catch { /* already stopped */ }
    try { currentAudio.removeAttribute("src"); currentAudio.load(); } catch { /* ignore */ }
    currentAudio = null;
  }
  if (currentObjectUrl) {
    try { URL.revokeObjectURL(currentObjectUrl); } catch { /* ignore */ }
    currentObjectUrl = null;
  }
}

export function stopSmartSpeech() {
  speechRunId += 1;
  activeSpeechKey = "";
  releaseCurrentAudio();
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// The concise spoken version: cleaned text, first sentences only,
// capped short so the voice finishes close to reading time and the
// audio stays small.
export function conciseForSpeech(text: string): string[] {
  const clean = cleanForSpeech(text);
  const all = (clean.match(/[^.!?…]+[.!?…]*\s*/g)?.map((s) => s.trim()).filter(Boolean) ?? [clean]);
  const maxSentences = clean.length > 500 ? 2 : 3;
  const maxChars = clean.length > 500 ? 300 : 380;
  const out: string[] = [];
  let total = 0;
  for (const s of all) {
    if (out.length >= maxSentences) break;
    if (total + s.length > maxChars && out.length > 0) break;
    out.push(s.slice(0, maxChars));
    total += s.length;
    if (total >= maxChars) break;
  }
  return out.length > 0 ? out : [clean.slice(0, maxChars)];
}

type VoiceEntry = { buf: Uint8Array; mime: string } | null;

export async function speakSmart(
  text: string,
  prefs: VoicePrefs,
  onDone?: () => void,
  onNote?: (note: string) => void,
  onPreparing?: () => void,
) {
  // The whole player is failure-proof: any error degrades to silence +
  // a note. It must never throw, reload or remount anything.
  try {
    const speechKey = `${prefs.voiceRate}|${text.slice(0, 120)}`;
    if (activeSpeechKey === speechKey) { onDone?.(); return; } // duplicate run guard
    stopSmartSpeech();
    const run = speechRunId;
    activeSpeechKey = speechKey;
    const sentences = conciseForSpeech(text);
    if (sentences.length === 0 || !sentences[0]) { activeSpeechKey = ""; onDone?.(); return; }
    // First chunk is TINY (the first clause, ~44 characters at most)
    // so the fastest provider (Cartesia first, then ElevenLabs, then
    // Gemini) returns it fast and speech starts almost immediately —
    // the rest streams in behind it via the prefetch window below.
    // Nothing ever waits for the full reply to be synthesized.
    const first = sentences[0]!;
    let chunks: string[] = sentences;
    {
      let head = first;
      const clauseIdx = [", ", "; ", " — ", ": "]
        .map((sep) => first.indexOf(sep, 12))
        .filter((i) => i > 0);
      if (clauseIdx.length > 0 && Math.min(...clauseIdx) < 52) {
        head = first.slice(0, Math.min(...clauseIdx) + 1).trim();
      } else if (first.length > 46) {
        const sp = first.lastIndexOf(" ", 44);
        if (sp > 16) head = first.slice(0, sp).trim();
      }
      if (head.length < first.length) {
        chunks = [head, first.slice(head.length).trim(), ...sentences.slice(1)].filter(Boolean);
      }
    }
    const lang = localeOf(getLang());
    const rate = Math.min(1.3, Math.max(0.8, prefs.voiceRate * 1.06));

    const fetchChunk = async (sentence: string): Promise<VoiceEntry> => {
      // The cache is namespaced by voice session: audio from another
      // conversation (possibly another locked voice) is never replayed.
      const cacheKey = `${currentVoiceSession()}|${lang}|${rate.toFixed(2)}|${sentence}`;
      const hitEntry = voiceAudioCache.get(cacheKey);
      if (hitEntry) return hitEntry;
      try {
        const res = await api.synthesizeSpeech({ text: sentence, language: lang, rate, voiceSession: currentVoiceSession() });
        if (!res.audioBase64) {
          if (res.note) onNote?.(res.note);
          return null;
        }
        let buf: Uint8Array;
        try {
          buf = base64ToBytes(res.audioBase64);
        } catch {
          return null;
        }
        const entry = { buf, mime: res.mimeType || "audio/wav" };
        // Cache only small phrases, bounded to a handful of entries —
        // repeated greetings are free, memory stays flat.
        if (buf.length <= VOICE_CACHE_MAX_BYTES) {
          if (voiceAudioCache.size >= VOICE_CACHE_MAX_ENTRIES) {
            const oldest = voiceAudioCache.keys().next().value;
            if (oldest) voiceAudioCache.delete(oldest);
          }
          voiceAudioCache.set(cacheKey, entry);
        }
        return entry;
      } catch {
        return null;
      }
    };

    let preparingShown = false;
    // Streaming playback with a small prefetch window: the first
    // chunk starts immediately and the next TWO chunks are fetched
    // while the current one plays, so speech never stalls waiting on
    // the network. Chunks are short (the whole spoken reply is capped
    // near 380 chars), so the window stays tiny in memory.
    const fetches = new Map<number, Promise<VoiceEntry>>();
    const ensureFetch = (idx: number) => {
      if (idx < chunks.length && !fetches.has(idx)) fetches.set(idx, fetchChunk(chunks[idx]!));
    };
    ensureFetch(0);
    ensureFetch(1);
    for (let i = 0; i < chunks.length; i++) {
      if (run !== speechRunId) return;
      ensureFetch(i + 2);
      const sentence = chunks[i]!;
      const cacheKey = `${currentVoiceSession()}|${lang}|${rate.toFixed(2)}|${sentence}`;
      if (!voiceAudioCache.has(cacheKey) && !preparingShown) { preparingShown = true; onPreparing?.(); }
      const entry = await fetches.get(i)!;
      if (run !== speechRunId) return;
      // (cache lookups above use the same session-namespaced key)
      if (!entry) {
        // AI voice unavailable: stay silent. The server already sent
        // an honest note via onNote; never substitute another voice.
        activeSpeechKey = "";
        onDone?.();
        return;
      }
      let playBlocked = false;
      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => { if (!settled) { settled = true; resolve(); } };
        try {
          const blob = new Blob([entry.buf], { type: entry.mime });
          const objUrl = URL.createObjectURL(blob);
          releaseCurrentAudio();
          currentObjectUrl = objUrl;
          // The ONE shared, gesture-unlocked element plays every
          // chunk — never a fresh element per chunk (see above).
          const audio = getSharedAudio();
          audio.src = objUrl;
          audio.playbackRate = rate;
          try { audio.preservesPitch = true; } catch { /* older browsers */ }
          currentAudio = audio;
          audio.onended = done;
          audio.onerror = done;
          // Hard cap per chunk so a stuck audio element can never
          // wedge the player (or the page) forever.
          window.setTimeout(done, 30_000);
          void audio.play().catch((err: unknown) => {
            // A blocked play() used to be swallowed here — the exact
            // silent-orb bug. Surface it: the reply stays retryable
            // and the note renders where the user can see it.
            if (err instanceof DOMException && err.name === "NotAllowedError") playBlocked = true;
            done();
          });
        } catch {
          done();
        }
      });
      releaseCurrentAudio();
      if (playBlocked) {
        activeSpeechKey = "";
        onNote?.(t("voice.blocked"));
        onDone?.();
        return;
      }
    }
    if (run === speechRunId) activeSpeechKey = "";
    onDone?.();
  } catch {
    try { onDone?.(); } catch { /* ignore */ }
  }
}

// ------------------------------------------------------- Retailer logos
// Genuine retailer brand artwork (SVG files in ./assets/logos, sourced from
// Wikimedia Commons — see DATA-PLAN.md), shown at one consistent height with
// the aspect ratio untouched, in each retailer's real colours.
const RETAILER_LOGOS: { name: string; src: string }[] = [
  { name: "Amazon", src: amazonLogo },
  { name: "MediaMarkt", src: mediamarktLogo },
  { name: "Saturn", src: saturnMonoLogo },
  { name: "OTTO", src: ottoLogo },
  { name: "eBay", src: ebayLogo },
  { name: "Zalando", src: zalandoLogo },
  { name: "IKEA", src: ikeaMonoLogo },
];

function RetailerMarquee({ onRetailer }: { onRetailer?: (name: string) => void }) {
  useLang();
  // One slim themed bar, one logo row: the band colour and the logo
  // knockout come from the --marquee-* tokens, so the strip flips
  // with the theme (white band, black logos in dark mode; deep-plum
  // band, white logos in light mode). The logos in the scrolling
  // track are themselves the tappable retailer searches (the
  // duplicated loop copy is decorative only, so there is exactly one
  // row of controls).
  const row = (interactive: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={interactive ? undefined : true}>
      {RETAILER_LOGOS.map(({ name, src }) =>
        interactive ? (
          <button
            key={name}
            type="button"
            onClick={() => onRetailer?.(name)}
            aria-label={t("retailers.at", { name })}
            title={name}
            className="mx-4 flex h-9 min-h-0 items-center justify-center px-2 sm:mx-6"
          >
            <img
              src={src}
              alt=""
              className="h-6 w-auto max-w-none object-contain"
              loading="eager"
              draggable={false}
            />
          </button>
        ) : (
          <span key={name} className="mx-4 flex h-9 items-center justify-center px-2 sm:mx-6" aria-hidden>
            <img
              src={src}
              alt=""
              className="h-6 w-auto max-w-none object-contain"
              loading="eager"
              draggable={false}
            />
          </span>
        ),
      )}
    </div>
  );
  return (
    <div
      className="marquee overflow-x-auto py-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      dir="ltr"
      aria-label={t("retailers.aria")}
    >
      <div className="marquee-track">
        {row(true)}
        {row(false)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------- Home
type Tab = "home" | "chat" | "deals" | "wishlist" | "messages" | "library" | "sell" | "lists" | "profile" | "admin" | "premium" | "info";
type InfoPage = "features" | "about" | "careers" | "contact" | "help" | "trust" | "privacy" | "terms" | "app" | "affiliate" | "imprint" | "deploy" | "status";

const SAVINGS = [
  { nameKey: "prod.espresso", discount: "-18%", img: espressoCut, altKey: "prod.espressoAlt", promptKey: "save.promptEspresso" },
  { nameKey: "prod.headphones", discount: "-24%", img: headphonesCut, altKey: "prod.headphonesAlt", promptKey: "save.promptHeadphones" },
  { nameKey: "save.sneakers", discount: "-15%", img: sneakersCut, altKey: "prod.sneakersAlt", promptKey: "save.promptSneakers" },
  { nameKey: "save.laptop", discount: "-20%", img: laptopCut, altKey: "prod.laptopAlt", promptKey: "save.promptLaptop" },
];

// ------------------------------------------------------------ Motion helpers
// Scroll-triggered reveal in the site's ONE motion system (fade +
// 20px rise, 0.7s, cubic-bezier(0.22, 1, 0.36, 1) — see .reveal in
// theme.css), driven by IntersectionObserver;
// transform/opacity only. ONE motion system site-wide: fade + 20px
// rise, 0.7s, cubic-bezier(0.22, 1, 0.36, 1) — see .reveal in theme.css.
// Cards in a group pass an even 70ms stagger via `delay`.
//
// Why the two stages: an earlier version observed with a POSITIVE
// bottom rootMargin (+45%), which expands the observer root, so every
// section "triggered" while it was still ~45% of a viewport BELOW the
// screen — the animation played out and finished entirely off-screen,
// and by the time the user scrolled the section into view it already
// looked static. This version instead:
//  - content renders fully visible (no-JS / reduced-motion / pre-scroll
//    readers always see everything, and controls stay operable);
//  - a first observer with a +35% bottom rootMargin arms the hidden
//    start state while the element is still off-screen, approaching the
//    viewport — never while it can be seen;
//  - a second observer with a NEGATIVE bottom rootMargin (-10%) then
//    starts the animation as the element actually enters the viewport,
//    so the user watches the whole motion happen. It plays once and
//    never re-arms, so scrolling back up never re-animates.
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    // Already (mostly) on screen at mount: leave it visible — the hero /
    // page entrance animation covers it.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;
    let inObs: IntersectionObserver | null = null;
    let raf2 = 0;
    const armObs = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        armObs.disconnect();
        setArmed(true);
        inObs = new IntersectionObserver(
          (es) => {
            if (!es.some((e) => e.isIntersecting)) return;
            inObs?.disconnect();
            requestAnimationFrame(() => {
              raf2 = requestAnimationFrame(() => setInView(true));
            });
          },
          { threshold: 0, rootMargin: "0px 0px -10% 0px" },
        );
        inObs.observe(el);
      },
      { threshold: 0, rootMargin: "0px 0px 35% 0px" },
    );
    armObs.observe(el);
    return () => {
      armObs.disconnect();
      inObs?.disconnect();
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);
  return (
    <div ref={ref} className={`${armed ? `reveal ${inView ? "is-in" : ""}` : ""} ${className}`} style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  );
}

// Animated money counter: counts up when it scrolls into view.
function CountUpMoney({ cents, realOnly = false }: { cents: number | null; realOnly?: boolean }) {
  // The 28640 fallback is the labelled example figure for the homepage
  // phone artwork ONLY. Real money surfaces (the Profile savings hero)
  // pass realOnly so a user who has saved nothing sees £0.00 — never an
  // example number dressed up as their own savings (full-site test,
  // 9 Dec 2026: the profile was showing the converted example figure
  // as a real "Saved" total).
  const target = cents != null && cents > 0 ? cents : realOnly ? 0 : 28640;
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || started.current) return;
        started.current = true;
        obs.disconnect();
        const t0 = performance.now();
        const dur = 1100;
        const tick = (now: number) => {
          // Clamp progress at 0 as well as 1: the first rAF timestamp
          // is the frame's start time and can precede t0 (captured in
          // the observer callback), which made p negative and the
          // count run BELOW zero — the profile briefly rendered a
          // large negative "Saved" figure, and £0.00 as "-£0.00"
          // (full-site test, 9 Dec 2026).
          const p = Math.min(1, Math.max(0, (now - t0) / dur));
          setVal(Math.max(0, Math.round(target * (1 - Math.pow(1 - p, 3)))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);
  return <span ref={ref} className="tabular-nums">{fmt(val)}</span>;
}

// ------------------------------------------------------- Social brand glyphs
// Genuine brand marks (simple-icons paths) for the footer social row.
function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}
function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}
// Footer social row. X links to Owlget's real account
// (x.com/owlget, created by Omar). WhatsApp has no Owlget number,
// so its icon opens a WhatsApp share of Owlget — the same wa.me
// share pattern the group-buy invite uses — a clean icon like the
// others, never a link to an invented number.
const SOCIALS: { name: string; site: string; href: string; Icon: ComponentType<{ className?: string }> }[] = [
  { name: "X", site: "x.com", href: "https://x.com/owlget", Icon: XIcon },
  { name: "Facebook", site: "facebook.com", href: "https://www.facebook.com/people/Owlget/61597209968194/", Icon: FacebookIcon },
  { name: "Instagram", site: "instagram.com", href: "https://www.instagram.com/owlgetapp", Icon: InstagramIcon },
  { name: "TikTok", site: "tiktok.com", href: "https://www.tiktok.com/@owlgetapp", Icon: TikTokIcon },
  { name: "WhatsApp", site: "whatsapp.com", href: `https://wa.me/?text=${encodeURIComponent("Owlget — Find it. Compare it. Get it smarter. Owl get it for you.")}`, Icon: WhatsAppIcon },
];

// Official store badges — Apple's and Google's own badge artwork, unmodified
// (sourced from their official badge services; see DATA-PLAN.md), shown at
// one consistent height. Clicking explains honestly that the apps are
// coming soon.
function StoreBadges({ onClick, heightCls }: { onClick: () => void; heightCls: string }) {
  useLang();
  return (
    <>
      <button type="button" onClick={onClick} aria-label={t("store.appStore")} className="transition-transform active:scale-[0.98]">
        <img src={appStoreBadge} alt="" width={120} height={40} className={`${heightCls} w-auto`} loading="lazy" />
      </button>
      <button type="button" onClick={onClick} aria-label={t("store.googlePlay")} className="transition-transform active:scale-[0.98]">
        <img src={googlePlayBadge} alt="" width={564} height={168} className={`${heightCls} w-auto`} loading="lazy" />
      </button>
    </>
  );
}

// Realistic modern iPhone frame: metallic edge with highlight, thin bezels,
// side buttons, Dynamic Island with camera, and a true status bar.
function StatusBarIcons() {
  return (
    <span className="flex items-center gap-[1.8cqw] text-black" aria-hidden>
      <svg viewBox="0 0 17 11" fill="currentColor" className="h-[3.8cqw] w-auto"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.7" y="5" width="3" height="6" rx="1" /><rect x="9.3" y="2.5" width="3" height="8.5" rx="1" /><rect x="14" y="0" width="3" height="11" rx="1" /></svg>
      <svg viewBox="0 0 15 11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="h-[3.8cqw] w-auto"><path d="M1.6 3.6a10.5 10.5 0 0 1 11.8 0" /><path d="M4.2 6.4a6.6 6.6 0 0 1 6.6 0" /><circle cx="7.5" cy="9.1" r="1.15" fill="currentColor" stroke="none" /></svg>
      <svg viewBox="0 0 27 12" fill="none" className="h-[4.2cqw] w-auto"><rect x="0.7" y="0.7" width="21" height="10.6" rx="3.2" stroke="currentColor" opacity="0.4" /><rect x="2.3" y="2.3" width="14.5" height="7.4" rx="1.9" fill="currentColor" /><path d="M24.6 4v4a2.3 2.3 0 0 0 0-4Z" fill="currentColor" opacity="0.55" /></svg>
    </span>
  );
}

// The frame is a CSS container: every dimension — corner radii, bezel,
// side buttons, Dynamic Island, camera lens and the status bar — is sized
// in cqw (1% of the phone's own width), so the whole phone scales
// proportionally at any size. The geometry follows the real iPhone Pro
// Max hardware, measured off the device: body 77.6 × 163 mm (ratio
// 0.476), display 1320 × 2868, body corner radius ≈ 13% of width (the
// previous 18.5% made it read as a watch face — that was the "weird"
// look), bezel ≈ 3% of width per side, Dynamic Island ≈ 23.5% of the
// screen width sitting ≈ 2% below the screen's top edge, small
// enough to clear the status-bar icons at its sides. Buttons sit
// where the hardware has them: Action button + volume up/down on the
// left edge (upper third), the long Side button on the right edge, and
// the flush Camera Control lower on the right edge. The phone stands
// upright and fully visible — nothing is cropped or tilted.
function IPhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative w-full [container-type:inline-size]">
      <div
        className="relative rounded-[13.2cqw] p-[0.9cqw] shadow-[0_35px_70px_rgba(0,0,0,0.5)] ring-1 ring-white/15"
        style={{ backgroundImage: "linear-gradient(155deg,#9a9aa2,#2a2a30 32%,#55555e 74%,#131316)" }}
      >
        <div aria-hidden className="absolute -left-[0.75cqw] top-[33cqw] h-[8.5cqw] w-[1cqw] rounded-l-md bg-[#6a6a72]" />
        <div aria-hidden className="absolute -left-[0.75cqw] top-[46cqw] h-[13.5cqw] w-[1cqw] rounded-l-md bg-[#6a6a72]" />
        <div aria-hidden className="absolute -left-[0.75cqw] top-[62.5cqw] h-[13.5cqw] w-[1cqw] rounded-l-md bg-[#6a6a72]" />
        <div aria-hidden className="absolute -right-[0.75cqw] top-[49cqw] h-[21cqw] w-[1cqw] rounded-r-md bg-[#6a6a72]" />
        <div aria-hidden className="absolute -right-[0.55cqw] top-[97cqw] h-[15cqw] w-[0.7cqw] rounded-r-md bg-[#43434b]" />
        <div className="rounded-[12.3cqw] bg-black p-[2.1cqw]">
          <div className="relative flex flex-col overflow-hidden rounded-[10.4cqw] bg-[var(--surface)] text-[var(--text)]" style={{ aspectRatio: "1320 / 2868" }}>
            <div aria-hidden className="absolute left-1/2 top-[2.1cqw] z-20 flex h-[5.4cqw] w-[23.5cqw] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-[2.2cqw]">
              <span className="block h-[1.9cqw] w-[1.9cqw] rounded-full bg-[#1d2a45] shadow-[inset_0_0_2px_1px_rgba(90,130,210,0.8)]" />
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-gradient-to-br from-white/10 via-transparent to-transparent" />
            <div className="relative z-10 flex items-center justify-between pl-[10cqw] pr-[8.5cqw] pt-[4.1cqw] text-[4.4cqw] font-bold leading-none text-[var(--text)]">
              <span>9:41</span>
              <StatusBarIcons />
            </div>
            <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// The hero phone: a true iPhone Pro Max silhouette, standing fully
// upright inside its lime panel — no tilt, no crop. The panel is a
// padded box that completely contains the handset (frame, side
// buttons and shadow included), the screen carries the real
// 1320×2868 Pro Max aspect ratio, and every element of the screen
// UI is sized in cqw (percent of the phone's own width), so the
// whole device scales like one rigid object at any size instead of
// a squat box of fixed-pixel content.
function PhoneMockup({ savedCents }: { savedCents: number | null }) {
  return (
    <figure className="relative mx-auto w-[236px] max-w-[72vw] shrink-0 sm:w-[262px] lg:w-[280px]">
        <IPhoneFrame>
          <div className="flex min-h-0 flex-1 flex-col px-[6cqw] pb-[4cqw] pt-[3.5cqw]">
            <div className="flex items-center justify-between">
              <p className="owlget-logo font-display flex items-center gap-[1.8cqw] text-[6.4cqw] tracking-tight">
                <span className="block h-[7cqw] w-[7cqw] shrink-0 [&>svg]:h-full [&>svg]:w-full"><OwlMark size={24} beak="#b8e62e" /></span>
                <span>OWLGET<span className="text-[#ff7a59]">.</span></span>
              </p>
              <span aria-hidden className="flex h-[8.5cqw] w-[8.5cqw] items-center justify-center rounded-full bg-[#ff9d87] font-display text-[4.2cqw] font-black text-black">O</span>
            </div>
            <p className="font-display mt-[4.5cqw] text-[5.9cqw] font-extrabold leading-[1.12]">{t("home.greeting")}</p>
            {/* The phone screen is illustrative artwork: its figures
                are examples, never the visitor's real savings (the
                real total appears in the profile once signed in), so
                the screen carries the EXAMPLE tag where everyone can
                see it. */}
            <p className="mt-[2.5cqw]"><span className="rounded-full bg-[var(--surface-2)] px-[2.2cqw] py-[0.7cqw] text-[2.9cqw] font-extrabold uppercase tracking-[0.14em] text-[var(--dim)]">{t("show.example")}</span></p>
            <div className="mt-[3cqw] rounded-[5.5cqw] bg-[#cdf463] p-[4.5cqw] text-[#171321]">
              <p className="text-[3.9cqw] font-semibold">{t("hero.youSaved")}</p>
              <p className="font-display mt-[1cqw] text-[9.2cqw] font-black leading-none">
                <CountUpMoney cents={savedCents} />
              </p>
              <p className="mt-[1.2cqw] text-[3.9cqw]">{t("hero.savedMonth")}</p>
            </div>
            <div className="mt-[5cqw] flex items-center gap-[2.8cqw]">
              <img src={espressoImg} alt="" className="h-[11.5cqw] w-[11.5cqw] shrink-0 rounded-[3.2cqw] object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[4.1cqw] font-bold leading-tight">{t("hero.priceDrop")}</p>
                <p className="truncate text-[3.5cqw] text-[var(--dim)]">{t("home.coffee")} · {fmt(44900)}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-[2cqw] py-[0.8cqw] text-[3.8cqw] font-bold text-[var(--danger)]">-18%</span>
              <ChevronRight className="h-[4.5cqw] w-[4.5cqw] shrink-0 text-[var(--dim)]" aria-hidden />
            </div>
            <div className="mt-[5cqw] border-t border-[var(--border)] pt-[4cqw]">
              <p className="text-[3.2cqw] font-bold uppercase tracking-[0.12em] text-[var(--dim)]">{t("hero.trackedForYou")}</p>
              <div className="mt-[2.8cqw] flex items-center gap-[2.2cqw]">
                <img src={headphonesImg} alt="" className="h-[10cqw] w-[10cqw] shrink-0 rounded-[3cqw] object-cover" />
                <span className="min-w-0 flex-1 truncate text-[3.7cqw] font-semibold">{t("prod.headphones")}</span>
                <span className="shrink-0 text-[3.7cqw] font-bold">{fmt(21200)} <span className="text-[var(--danger)]">−15%</span></span>
              </div>
              <div className="mt-[2.8cqw] flex items-center gap-[2.2cqw]">
                <img src={laptopImg} alt="" className="h-[10cqw] w-[10cqw] shrink-0 rounded-[3cqw] object-cover" />
                <span className="min-w-0 flex-1 truncate text-[3.7cqw] font-semibold">{t("prod.laptop")}</span>
                <span className="shrink-0 text-[3.7cqw] font-bold">{fmt(119900)} <span className="text-[var(--danger)]">−10%</span></span>
              </div>
            </div>
            <div className="mt-[5cqw] flex items-center gap-[2.8cqw] rounded-[5cqw] bg-[var(--surface-2)] p-[3.8cqw]">
              <span className="flex h-[9cqw] w-[9cqw] shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black" aria-hidden><MessagesSquare className="h-[4.8cqw] w-[4.8cqw]" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[4.1cqw] font-bold leading-tight">{t("pillar.negotiate")}</p>
                <p className="text-[3.5cqw] leading-snug text-[var(--dim)]">{t("prod.headphones")} · {fmt(21200)}</p>

              </div>
              <span className="shrink-0 rounded-full bg-black px-[2.6cqw] py-[1.2cqw] text-[3.6cqw] font-bold text-white">{t("chat.approve")}</span>
            </div>
            <div className="flex-1" />
            <div aria-hidden className="mt-[4cqw] border-t border-[var(--border)] pt-[2.8cqw]">
              <div className="flex items-start justify-around text-[var(--dim)]">
                <span className="flex w-[13cqw] flex-col items-center gap-[0.9cqw] text-[var(--text)]">
                  <Home className="h-[5.6cqw] w-[5.6cqw]" />
                  <span className="text-[2.7cqw] font-semibold leading-none">{t("nav.home")}</span>
                </span>
                <span className="flex w-[13cqw] flex-col items-center gap-[0.9cqw]">
                  <Tag className="h-[5.6cqw] w-[5.6cqw]" />
                  <span className="text-[2.7cqw] font-semibold leading-none">{t("sec.shop")}</span>
                </span>
                <span className="flex h-[11.5cqw] w-[11.5cqw] shrink-0 -translate-y-[1.2cqw] items-center justify-center rounded-full bg-[#ff7a59] text-white shadow-md">
                  <Plus className="h-[6cqw] w-[6cqw]" />
                </span>
                <span className="flex w-[13cqw] flex-col items-center gap-[0.9cqw]">
                  <Wallet className="h-[5.6cqw] w-[5.6cqw]" />
                  <span className="text-[2.7cqw] font-semibold leading-none">{t("sec.money")}</span>
                </span>
                <span className="flex w-[13cqw] flex-col items-center gap-[0.9cqw]">
                  <Package className="h-[5.6cqw] w-[5.6cqw]" />
                  <span className="text-[2.7cqw] font-semibold leading-none">{t("sec.own")}</span>
                </span>
              </div>
              <span className="mx-auto mt-[2.6cqw] block h-[1.3cqw] w-[36cqw] rounded-full bg-[var(--text)]" />
            </div>
          </div>
        </IPhoneFrame>
    </figure>
  );
}

// Getting-started checklist: five real first steps, each ticked off
// from the user's actual data (dashboard counts, connected keys,
// saved country). Dismissal is remembered on this device; the card
// also disappears on its own once every step is done.
function OnboardingChecklist({ go, ask, profile }: { go: (t: Tab) => void; ask: (text: string) => void; profile: Profile }) {
  useLang();
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const conns = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });
  const [dismissed, setDismissed] = useState(() => {
    try { return window.localStorage.getItem("modo-onboarding-dismissed") === "1"; } catch { return false; }
  });
  if (dismissed || !dash.data) return null;
  const anyKey = (conns.data?.providers ?? []).some((p) => p.connected);
  const items: { label: string; optional?: boolean; ownerOnly?: boolean; done: boolean; action: () => void }[] = [
    // Connecting the owner's AI keys is an owner-admin step, never a
    // customer onboarding step.
    { label: t("onboard.key"), optional: true, ownerOnly: true, done: anyKey, action: () => go("admin") },
    { label: t("onboard.deal"), done: dash.data.dealCount > 0, action: () => ask("") },
    { label: t("onboard.track"), done: dash.data.wishlistCount > 0, action: () => go("wishlist") },
    { label: t("onboard.receipt"), done: dash.data.ownedCount > 0, action: () => go("deals") },
    { label: t("onboard.country"), done: profile.country.trim() !== "", action: () => go("profile") },
  ].filter((i) => !i.ownerOnly || (accessQ.data?.signedIn === true && accessQ.data?.isOwner === true));
  const doneCount = items.filter((i) => i.done).length;
  if (doneCount === items.length) return null;
  return (
    <section aria-label={t("home.checklist")} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">{t("home.checklist")}</h2>
          <p className="mt-0.5 text-sm text-[var(--dim)]">{t("onboard.progress", { done: String(doneCount), total: String(items.length) })}</p>
        </div>
        <button
          type="button"
          aria-label={t("onboard.dismiss")}
          onClick={() => { setDismissed(true); try { window.localStorage.setItem("modo-onboarding-dismissed", "1"); } catch { /* ignore */ } }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)] transition-transform active:scale-95"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={items.length} aria-label={t("home.checklist")}>
        <div className="h-full rounded-full bg-[#7cb518] transition-all" style={{ width: `${(doneCount / items.length) * 100}%` }} />
      </div>
      <ul className="mt-3 grid gap-1.5">
        {items.map((item) => (
          <li key={item.label}>
            {item.done ? (
              <p className="flex min-h-11 items-center gap-3 rounded-[16px] px-3 text-sm font-semibold text-[var(--dim)]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7cb518]" aria-hidden />
                <span className="flex-1 line-through decoration-[#7cb518]/60">{item.label}</span>
              </p>
            ) : (
              <button type="button" onClick={item.action} className="flex min-h-11 w-full items-center gap-3 rounded-[16px] px-3 text-left text-sm font-bold text-[var(--text)] transition-colors hover:bg-[var(--surface-2)]" aria-label={item.label}>
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--dim)]" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.optional && <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)]">{t("onboard.optional")}</span>}
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ------------------------------------------------------------- Swipe deck
// Tinder-style yes/no deck — the homepage's one interactive
// centrepiece, run as a daily ritual: five cards a day, chosen from
// Omar's real data first (deal reports' best verified offers, then
// wishlist items), topped up with clearly labelled examples with real
// product photography. The day's five are picked once (rotated by
// date so a fresh mix shows tomorrow) and the session persists in
// localStorage, so leaving and coming back resumes where he stopped;
// finishing the day grows a streak. Swipe right (or tap Yes) tracks
// the item for real: a deal's best offer is added to the wishlist at
// that price, a wishlist item gets a fresh live price check, an
// example starts a real search for that product. Swipe left (or No)
// skips. Undo brings the last card back. Drag works with touch and
// mouse (touch-pan-y keeps vertical page scroll alive), the Yes/No
// buttons are full tap targets, and ←/→ keys work when the deck is
// focused. All motion uses the site's one easing curve; the global
// reduced-motion rule collapses the fling/snap transitions.
type DeckCard = {
  key: string;
  kind: "deal" | "wish" | "example";
  title: string;
  sub: string;
  // The retailer behind the price, when there is one — its real
  // logo rides on the card as a chip (same treatment as Messages).
  retailer: string | null;
  priceCents: number | null;
  // Honest comparison prices: wasCents is the priciest other offer in
  // the same verified report (struck through next to the best price);
  // saveCents is the gap to that offer, or to the user's own budget.
  wasCents: number | null;
  saveCents: number | null;
  note: string | null;
  img: string | null;
  alt: string;
  bg: string;
  badge: string | null;
  dealId?: number;
  wishId?: number;
  promptKey?: string;
};

type DeckSession = { date: string; keys: string[]; decided: Record<string, 1 | -1>; order: string[] };
const DECK_STORE_KEY = "owlget-deck-v1";
const DECK_STREAK_KEY = "owlget-deck-streak";
const DECK_DAILY_COUNT = 5;

function localDayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const DECK_BGS = ["bg-[#fdeeda]", "bg-[#e3d7ff]", "bg-[#e3d7ff]", "bg-[#ffb59d]"];

// Real product photos for real cards: when a deal or wishlist title
// names one of the product families Owlget has a genuine photo for,
// the card leads with that photo (the same photos the homepage hero
// uses) instead of a bare icon panel. Anything else keeps the pastel
// monogram panel — never a stock photo of a different product.
const DECK_PHOTOS: { match: RegExp; img: string; altKey: string }[] = [
  // Earbuds are NOT headphones: AirPods / in-ears get the real
  // earbuds photo (AirPods Pro in their case), never the over-ear
  // headphones shot — the live A–Z test's wrong-image failure. This
  // entry must stay ABOVE the headphones entry: deckPhoto takes the
  // first match, and "AirPods" titles also match loose audio words.
  { match: /airpod|earbud|in-ear|in ear|true wireless|galaxy buds|pixel buds/i, img: earbudsImg, altKey: "prod.earbudsAlt" },
  { match: /headphone|kopfh[öo]rer|over-ear|wh-?1000|xm[45]\b/i, img: headphonesImg, altKey: "prod.headphonesAlt" },
  { match: /espresso|coffee|kaffee|delonghi|de'longhi|siebtr[äa]ger/i, img: espressoImg, altKey: "prod.espressoAlt" },
  { match: /sneaker|shoe|schuh|trainer|stan smith|jordan/i, img: sneakersImg, altKey: "prod.sneakersAlt" },
  { match: /laptop|macbook|notebook|ultrabook|thinkpad|\bxps\b/i, img: laptopImg, altKey: "prod.laptopAlt" },
  { match: /playstation|\bps[45]\b/i, img: consoleImg, altKey: "prod.consoleAlt" },
  { match: /iphone|smartphone|galaxy|pixel|handy|mobile phone/i, img: phoneImg, altKey: "prod.phoneAlt" },
  { match: /smartwatch|apple watch|galaxy watch|fitbit|garmin/i, img: watchImg, altKey: "prod.watchAlt" },
  { match: /washing machine|washer|waschmaschine|tumble dryer|dryer/i, img: washerImg, altKey: "prod.washerAlt" },
];
function deckPhoto(title: string): { img: string; altKey: string } | null {
  const hit = DECK_PHOTOS.find((p) => p.match.test(title));
  return hit ? { img: hit.img, altKey: hit.altKey } : null;
}

function SwipeDeck({ go, ask }: { go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const dealsQ = useQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const [session, setSession] = useState<DeckSession | null>(() => {
    // Deck progress is OPTIONAL on-device storage (consent choice).
    if (!optionalStorageAllowed()) return null;
    try {
      const raw = window.localStorage.getItem(DECK_STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as DeckSession;
        if (s.date === localDayKey() && Array.isArray(s.keys)) return s;
      }
    } catch { /* private mode */ }
    return null;
  });
  const [streak, setStreak] = useState<number>(() => {
    if (!optionalStorageAllowed()) return 0;
    try {
      const raw = window.localStorage.getItem(DECK_STREAK_KEY);
      if (raw) return (JSON.parse(raw) as { streak?: number }).streak ?? 0;
    } catch { /* private mode */ }
    return 0;
  });
  const [dragX, setDragX] = useState(0);
  const [leaving, setLeaving] = useState<1 | -1 | 0>(0);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; pointerId: number } | null>(null);
  const busyRef = useRef(false);

  const cards = useMemo<DeckCard[]>(() => {
    const out: DeckCard[] = [];
    const bg = () => DECK_BGS[out.length % DECK_BGS.length] ?? "bg-[#fdeeda]";
    for (const d of dealsQ.data?.deals ?? []) {
      // Swipe deck headlines ONLY the server's flagged best offer
      // (or the same eligibility derivation for legacy reports):
      // out-of-stock and unasked refurbished/used offers are
      // excluded, and a deal with no eligible offer gets NO card —
      // never a fallback to offers[0] or to a price-match on
      // bestPriceCents, which could resurrect an ineligible row.
      const best = clientBestOffer(d.offers, d.query);
      if (!best) continue;
      const bestPriceCents = best.priceCents;
      const title = dealTitle(d.query);
      const photo = deckPhoto(title);
      const topOffer = d.offers.reduce<number | null>((m, o) => (m == null || o.priceCents > m ? o.priceCents : m), null);
      const wasCents = topOffer != null && topOffer > bestPriceCents ? topOffer : null;
      const saveCents = wasCents != null ? wasCents - bestPriceCents
        : d.budgetCents != null && d.budgetCents > bestPriceCents ? d.budgetCents - bestPriceCents : null;
      out.push({
        key: `deal-${d.id}`, kind: "deal", title,
        sub: t("swipe.bestAt", { retailer: best.retailer }),
        retailer: best.retailer,
        priceCents: bestPriceCents, wasCents, saveCents,
        note: null,
        img: photo?.img ?? null, alt: photo ? t(photo.altKey) : "", bg: bg(), badge: null, dealId: d.id,
      });
    }
    for (const w of wishQ.data?.items ?? []) {
      const atTarget = w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents;
      const photo = deckPhoto(w.name);
      out.push({
        key: `wish-${w.id}`, kind: "wish", title: w.name,
        sub: w.retailer ?? catLabel(w.category),
        retailer: w.retailer ?? null,
        priceCents: w.currentPriceCents ?? w.targetPriceCents, wasCents: null, saveCents: null,
        note: atTarget ? t("swipe.atTarget") : w.targetPriceCents != null ? t("swipe.target", { amount: fmt(w.targetPriceCents) }) : null,
        img: photo?.img ?? null, alt: photo ? t(photo.altKey) : "", bg: bg(), badge: null, wishId: w.id,
      });
    }
    for (const s of SAVINGS) {
      out.push({
        key: `ex-${s.nameKey}`, kind: "example", title: t(s.nameKey),
        sub: "", retailer: null, priceCents: null, wasCents: null, saveCents: null, note: null,
        img: s.img, alt: t(s.altKey), bg: "bg-white", badge: s.discount, promptKey: s.promptKey,
      });
    }
    return out;
  }, [dealsQ.data, wishQ.data]);

  const persist = (next: DeckSession) => {
    setSession(next);
    try { if (optionalStorageAllowed()) window.localStorage.setItem(DECK_STORE_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };

  // Pick today's five once the real data has had its chance to load:
  // rotate the pool by the day number so tomorrow's mix differs, and
  // never re-pick mid-day (the stored session wins).
  useEffect(() => {
    if (session || cards.length === 0 || dealsQ.isLoading || wishQ.isLoading) return;
    const dayNum = Math.floor(Date.now() / 86400000);
    const start = dayNum % cards.length;
    const rotated = [...cards.slice(start), ...cards.slice(0, start)];
    persist({ date: localDayKey(), keys: rotated.slice(0, DECK_DAILY_COUNT).map((c) => c.key), decided: {}, order: [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, cards, dealsQ.isLoading, wishQ.isLoading]);

  const byKey = useMemo(() => new Map(cards.map((c) => [c.key, c])), [cards]);
  const remainingKeys = session ? session.keys.filter((k) => !(k in session.decided) && byKey.has(k)) : [];
  const currentKey = remainingKeys[0];
  const current = currentKey ? byKey.get(currentKey) : undefined;
  const total = session?.keys.length ?? 0;
  const doneCount = session?.order.length ?? 0;
  const loading = !session || ((dealsQ.isLoading || wishQ.isLoading) && !current);
  const complete = session != null && total > 0 && !loading && remainingKeys.length === 0;

  // Finishing the day grows the streak: +1 when yesterday was the
  // last finished day, reset to 1 after a gap, unchanged if today
  // was already counted.
  useEffect(() => {
    if (!complete || !session) return;
    try {
      const raw = window.localStorage.getItem(DECK_STREAK_KEY);
      const prev = raw ? (JSON.parse(raw) as { last?: string; streak?: number }) : {};
      if (prev.last === session.date) { setStreak(prev.streak ?? 0); return; }
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const next = prev.last === localDayKey(y) ? (prev.streak ?? 0) + 1 : 1;
      if (optionalStorageAllowed()) window.localStorage.setItem(DECK_STREAK_KEY, JSON.stringify({ last: session.date, streak: next }));
      setStreak(next);
    } catch { /* private mode */ }
  }, [complete, session]);

  const decide = (dir: 1 | -1) => {
    const card = current;
    if (!card || !session || busyRef.current) return;
    busyRef.current = true;
    setLeaving(dir);
    if (dir === 1) {
      if (card.kind === "deal" && card.dealId != null) {
        const deal = (dealsQ.data?.deals ?? []).find((d) => d.id === card.dealId);
        const best = deal ? clientBestOffer(deal.offers, deal.query) : undefined;
        void api.addWishlistItem({
          name: card.title, category: "Other",
          ...(best?.url ? { productUrl: best.url } : {}),
          ...(card.priceCents != null ? { targetPriceCents: card.priceCents } : {}),
        }).then(() => { queryClient.invalidateQueries({ queryKey: ["wishlist"] }); }).catch(() => undefined);
        setSavedNote(t("swipe.saved"));
      } else if (card.kind === "wish" && card.wishId != null) {
        void api.checkWishlistPrice({ id: card.wishId })
          .then(() => { queryClient.invalidateQueries({ queryKey: ["wishlist"] }); })
          .catch(() => undefined);
        setSavedNote(t("swipe.saved"));
      } else if (card.kind === "example" && card.promptKey) {
        ask(t(card.promptKey));
      }
    }
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      persist({ ...session, decided: { ...session.decided, [card.key]: dir }, order: [...session.order, card.key] });
      setLeaving(0);
      setDragX(0);
      busyRef.current = false;
    }, reduce ? 30 : 300);
  };

  const undo = () => {
    if (!session || busyRef.current || session.order.length === 0) return;
    const lastKey = session.order[session.order.length - 1];
    if (!lastKey) return;
    const decided = { ...session.decided };
    delete decided[lastKey];
    persist({ ...session, decided, order: session.order.slice(0, -1) });
    setSavedNote(null);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (busyRef.current) return;
    dragRef.current = { startX: e.clientX, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    setDragX(e.clientX - d.startX);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || e.pointerId !== d.pointerId) return;
    if (dragX > 90) decide(1);
    else if (dragX < -90) decide(-1);
    else setDragX(0);
  };

  const onKeyDown = (e: { key: string; preventDefault: () => void }) => {
    const rtl = isRtl(getLang());
    if (e.key === "ArrowRight") { e.preventDefault(); decide(rtl ? -1 : 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); decide(rtl ? 1 : -1); }
  };

  // Full-bleed stage card: the photo (or pastel art stage) fills the
  // whole card, a soft scrim rises from the bottom, and every fact
  // floats in one frosted-glass panel — retailer logo chip, title,
  // a big display price, the struck-through comparison and the lime
  // savings pill. One layout for every card, so nothing jumps
  // between cards; a card with no genuine photo for its product
  // keeps the pastel stage with the giant monogram — never a photo
  // of a different product.
  const renderCard = (card: DeckCard, top: boolean) => {
    const logo = companyLogo(card.retailer);
    return (
      <article className="relative flex h-full flex-col overflow-hidden rounded-[28px] bg-[var(--surface)] text-left shadow-[0_30px_60px_rgba(10,4,24,0.35)] ring-1 ring-black/10">
        <div className={`absolute inset-0 ${card.img ? "bg-white" : card.bg}`}>
          {card.img ? (
            <img src={card.img} alt={top ? card.alt : ""} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          ) : (
            <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-[#171321]">
              <span className="font-display select-none text-[110px] font-black leading-none tracking-tight opacity-[0.12]">{card.title.charAt(0).toUpperCase()}</span>
              <span className="absolute flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-2xl ring-1 ring-black/5">
                <OwlMark size={42} beak="#7cb518" />
              </span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/55 via-black/15 to-transparent" aria-hidden />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
          {card.kind === "example"
            ? <span className="rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">{t("swipe.example")}</span>
            : <span aria-hidden />}
          {card.badge && <span className="rounded-full bg-[#ff9d87] px-3.5 py-1.5 font-display text-base font-black text-[#171321] shadow-xl ring-1 ring-black/10">{card.badge}</span>}
        </div>
        <div className="relative mt-auto p-3.5 sm:p-4">
          <div className="rounded-[20px] bg-white/[0.92] p-3.5 shadow-[0_18px_40px_rgba(10,4,24,0.35)] ring-1 ring-white/60 backdrop-blur-md sm:p-4">
            {logo
              ? <div className="mb-2"><CompanyChipLogo logo={logo} /></div>
              : card.sub ? (
                <p className="mb-1.5 flex items-center gap-1.5 truncate text-[13px] font-semibold text-black/55">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${card.kind === "deal" ? "bg-[#7cb518]" : card.kind === "wish" ? "bg-[#ff9d87]" : "bg-[#b79ced]"}`} aria-hidden />
                  {card.sub}
                </p>
              ) : null}
            <h3 className="font-display line-clamp-2 text-[21px] font-extrabold leading-[1.08] tracking-tight text-[#171321] sm:text-2xl">{card.title}</h3>
            {card.priceCents != null && (
              <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1.5">
                <span className="font-display text-[30px] font-black leading-none tabular-nums text-[#171321] sm:text-[34px]">{fmt(card.priceCents)}</span>
                {card.wasCents != null && <span className="pb-1 text-lg font-bold tabular-nums text-black/40 line-through">{fmt(card.wasCents)}</span>}
                {card.saveCents != null && (
                  <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-3 py-1 text-[13px] font-black text-black shadow">
                    <TrendingDown className="h-4 w-4" aria-hidden /> {t("swipe.save", { amount: fmt(card.saveCents) })}
                  </span>
                )}
              </div>
            )}
            {card.note && <span className="mt-2.5 inline-block rounded-full bg-[#171321] px-3 py-1 text-xs font-extrabold text-white ring-1 ring-black/10">{card.note}</span>}
          </div>
        </div>
      </article>
    );
  };

  const x = leaving !== 0 ? leaving * 560 : dragX;
  const dragProg = Math.min(1, Math.abs(x) / 150);
  const behind = remainingKeys.slice(1, 3).map((k) => byKey.get(k)).filter((c): c is DeckCard => c != null);

  return (
    <section aria-label={t("swipe.title")}>
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display max-w-md text-[22px] font-black leading-tight tracking-tight text-[var(--text)] sm:text-[28px]">{t("swipe.title")}</h2>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-[var(--dim)]">{t("swipe.sub")}</p>
            <p className="mt-2 max-w-md text-[13px] font-medium text-[var(--dim)]">{t("home.exampleChecked", { date: fmtDate("2026-12-09") })}</p>
          </div>
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#cdf463] px-3 text-sm font-extrabold text-black">
                <Flame className="h-4 w-4" aria-hidden /> {t("swipe.streak", { n: String(streak) })}
              </span>
            )}
            {total > 0 && (
              <p className="text-sm font-bold tabular-nums text-[var(--dim)]" aria-live="polite">
                {t("swipe.progress", { a: String(Math.min(doneCount + (complete ? 0 : 1), total)), b: String(total) })}
              </p>
            )}
          </div>
        </div>
      </Reveal>

      {total > 1 && (
        <div className="mx-auto mt-6 flex max-w-4xl gap-2 px-1" aria-hidden>
          {(session?.keys ?? []).map((k, i) => (
            <span key={k} className={`h-2 flex-1 rounded-full transition-all duration-500 ${i < doneCount ? "bg-[#cdf463]" : i === doneCount && !complete ? "bg-[var(--text)] ring-2 ring-[#cdf463]/60" : "bg-[var(--border)]"}`} />
          ))}
        </div>
      )}
      <Reveal delay={70}>
        <div className="relative mx-auto mt-4 h-[460px] w-full max-w-3xl sm:h-[520px]">
          {behind.map((card, i) => (
            <div key={card.key} aria-hidden className="absolute inset-0" style={{ transform: `translateY(${(i + 1) * 12 * (1 - dragProg * 0.55)}px) scale(${1 - (i + 1) * 0.045 * (1 - dragProg * 0.7)})`, zIndex: 2 - i }}>
              {renderCard(card, false)}
            </div>
          ))}
          {current ? (
            <div
              key={current.key}
              role="group"
              aria-label={current.title}
              tabIndex={0}
              onKeyDown={onKeyDown}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="absolute inset-0 z-10 touch-pan-y select-none outline-none focus-visible:outline-[3px] focus-visible:outline-[#7cb518]"
              style={{
                transform: `translateX(${x}px) rotate(${Math.max(-13, Math.min(13, x / 16))}deg)`,
                opacity: leaving !== 0 ? 0 : 1,
                transition: dragRef.current ? "none" : "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                cursor: "grab",
                willChange: "transform",
              }}
            >
              {renderCard(current, true)}
              <div aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[28px]" style={{ background: x > 0 ? "rgba(205,244,99,0.20)" : "rgba(255,122,89,0.20)", opacity: Math.min(0.85, Math.abs(x) / 170) }} />
              {x > 24 && (
                <span aria-hidden style={{ opacity: Math.min(1, x / 90), transform: `rotate(-12deg) scale(${0.85 + 0.15 * Math.min(1, x / 90)})` }} className="absolute start-5 top-16 z-20 rounded-xl border-4 border-[#cdf463] bg-black/40 px-4 py-1 font-display text-[26px] font-black uppercase tracking-[0.18em] text-[#cdf463] shadow-2xl">
                  {t("swipe.yes")}
                </span>
              )}
              {x < -24 && (
                <span aria-hidden style={{ opacity: Math.min(1, Math.abs(x) / 90), transform: `rotate(12deg) scale(${0.85 + 0.15 * Math.min(1, Math.abs(x) / 90)})` }} className="absolute end-5 top-16 z-20 rounded-xl border-4 border-[#ff8a9a] bg-black/40 px-4 py-1 font-display text-[26px] font-black uppercase tracking-[0.18em] text-[#ff8a9a] shadow-2xl">
                  {t("swipe.no")}
                </span>
              )}
            </div>
          ) : complete ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 rounded-[28px] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-card)] ring-1 ring-black/5">
              <OwlMark size={52} beak="#b8e62e" />
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">{t("swipe.done")}</h3>
              <p className="max-w-xs text-[15px] leading-relaxed text-[var(--dim)]">{t("swipe.doneSub")}</p>
              {streak > 0 && (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#cdf463] px-3 text-sm font-extrabold text-black">
                  <Flame className="h-4 w-4" aria-hidden /> {t("swipe.streak", { n: String(streak) })}
                </span>
              )}
              <button type="button" onClick={() => ask("")} className="mt-2 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-black px-6 font-display text-base font-extrabold text-white shadow-lg transition-transform active:scale-[0.98]">
                {t("swipe.find")} <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
            </div>
          ) : (
            <div aria-hidden className="h-full animate-pulse rounded-[22px] bg-[var(--surface)] shadow-[var(--shadow-card)] ring-1 ring-black/5" />
          )}
        </div>
      </Reveal>

      {current && (
        <div className="mx-auto mt-5 flex w-full max-w-3xl items-center justify-center gap-5 sm:gap-7">
          <div className="flex flex-col items-center gap-1.5">
            <button type="button" onClick={() => decide(-1)} aria-label={t("swipe.noAria", { name: current.title })} className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[var(--surface)] shadow-[0_16px_36px_rgba(229,72,77,0.28)] ring-1 ring-black/5 transition-transform hover:scale-105 active:scale-95 sm:h-[68px] sm:w-[68px]">
              <X className="h-7 w-7 text-[#e5484d]" strokeWidth={2.75} aria-hidden />
            </button>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--dim)]">{t("swipe.no")}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <button type="button" onClick={undo} disabled={doneCount === 0} aria-label={t("swipe.undo")} className="mt-2 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)] shadow-[var(--shadow-card)] ring-1 ring-black/5 transition-transform active:scale-95 disabled:opacity-40">
              <RotateCcw className="h-5 w-5" aria-hidden />
            </button>
            <span className="text-[11px] font-bold text-[var(--dim)]">{t("swipe.undo")}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <button type="button" onClick={() => decide(1)} aria-label={t("swipe.yesAria", { name: current.title })} className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#cdf463] shadow-[0_20px_44px_rgba(163,204,40,0.5)] ring-1 ring-black/10 transition-transform hover:scale-105 active:scale-95 sm:h-[80px] sm:w-[80px]">
              <Heart className="h-9 w-9 fill-black text-black" aria-hidden />
            </button>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text)]">{t("swipe.yes")}</span>
          </div>
        </div>
      )}
      {!current && complete && doneCount > 0 && (
        <div className="mt-6 flex items-center justify-center">
          <button type="button" onClick={undo} aria-label={t("swipe.undo")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-black/5 transition-transform active:scale-95">
            <RotateCcw className="h-4 w-4" aria-hidden /> {t("swipe.undo")}
          </button>
        </div>
      )}
      <div className="mt-3 flex min-h-6 items-center justify-center" aria-live="polite">
        {savedNote
          ? <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><CheckCircle2 className="h-4 w-4 text-[#7cb518]" aria-hidden /> {savedNote} · <button type="button" className="underline underline-offset-2" onClick={() => go("wishlist")}>{t("nav.wishlist")}</button></p>
          : current ? <p className="text-xs font-medium text-[var(--dim)]">{t("swipe.hint")}</p> : null}
      </div>
    </section>
  );
}

// ------------------------------------------------------------ Site tour
// "See how it works" next to "Get started for free" opens this: a
// 42-second video-style showcase of the site itself — six chapters,
// seven seconds each, animated scenes of the real Owlget flows (ask,
// compare, negotiate, protection, passports, home) in the brand
// colours, with captions, chapter segments that fill as it plays,
// play/pause, skip and restart. No footage and no sound: the scenes
// are the site's own UI language, so it never goes stale when the
// design changes. Reduced-motion users get a still poster with
// manual chapter stepping instead of autoplay.
const TOUR_CHAPTERS = 6;
const TOUR_SECONDS = 7;

function TourScene({ i }: { i: number }) {
  useLang();
  if (i === 0) {
    // Ask Owlget: a typed request and Owlget's reply bubble.
    return (
      <div className="flex h-full flex-col justify-center gap-3 p-5 sm:p-8" aria-hidden>
        <div className="msg-in ms-auto max-w-[75%] rounded-[20px] rounded-br-md bg-black px-4 py-3 text-sm font-semibold text-white shadow-lg">{t("chat.chip1")}</div>
        <div className="msg-in flex max-w-[85%] items-end gap-2" style={{ animationDelay: "500ms" }}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#cdf463] shadow"><OwlMark size={20} beak="#3d2320" /></span>
          <span className="rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-sm font-semibold text-[#171321] shadow-lg">{t("chat.chip2")}</span>
        </div>
        <div className="msg-in mt-1 flex items-center gap-2 rounded-full bg-white/95 py-2 pe-2 ps-5 shadow-lg" style={{ animationDelay: "1000ms" }}>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-black/45">{t("hero.ask")}</span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#171321] text-white"><Send className="h-4 w-4" /></span>
        </div>
      </div>
    );
  }
  if (i === 1) {
    // Compare honestly: three price bars racing, cash vs installments.
    const bars = [
      { w: "92%", price: fmt(25900), cls: "bg-white/25" },
      { w: "74%", price: fmt(21200), cls: "bg-[#ff9d87]" },
      { w: "58%", price: fmt(18900), cls: "bg-[#cdf463]" },
    ];
    return (
      <div className="flex h-full flex-col justify-center gap-3 p-5 sm:p-8" aria-hidden>
        {bars.map((b, j) => (
          <div key={j} className="flex items-center gap-3">
            <span className="relative h-11 min-w-0 flex-1 overflow-hidden rounded-2xl bg-white/10">
              <span key={`${i}-${j}`} className={`tour-bar absolute inset-y-0 left-0 rounded-2xl ${b.cls}`} style={{ width: b.w, animationDelay: `${j * 220}ms` }} />
            </span>
            <span className="font-display w-20 shrink-0 text-lg font-black text-white">{b.price}</span>
          </div>
        ))}
        <div className="mt-1 flex flex-wrap gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-black">{t("pay.cash")}</span>
          <span className="rounded-full bg-[#e3d7ff] px-3 py-1.5 text-xs font-black text-black">{t("pay.perMonth", { amount: fmt(1575), n: "12" })} · {t("pay.inst")}</span>
        </div>
      </div>
    );
  }
  if (i === 2) {
    // Negotiate: an offer goes out, a counter comes back lower.
    return (
      <div className="flex h-full flex-col justify-center gap-3 p-5 sm:p-8" aria-hidden>
        <div className="msg-in ms-auto max-w-[70%] rounded-[20px] rounded-br-md bg-[#5a342e] px-4 py-3 text-white shadow-lg ring-1 ring-[#cdf463]/30">
          <span className="block text-[10px] font-black uppercase tracking-[0.12em] text-white/60">{t("hub.makeOffer")}</span>
          <span className="font-display text-xl font-black">{fmt(17000)}</span>
        </div>
        <div className="msg-in max-w-[70%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-[#171321] shadow-lg" style={{ animationDelay: "600ms" }}>
          <span className="block text-[10px] font-black uppercase tracking-[0.12em] text-black/45">{t("hub.counter")}</span>
          <span className="font-display text-xl font-black">{fmt(18500)}</span>
        </div>
        <span className="msg-in inline-flex w-fit items-center gap-1.5 rounded-full bg-[#cdf463] px-3 py-1.5 text-xs font-black text-black shadow" style={{ animationDelay: "1100ms" }}>
          <TrendingDown className="h-3.5 w-3.5" /> {fmt(7400)}
        </span>
      </div>
    );
  }
  if (i === 3) {
    // Protected after buying: shield, then the refund lands.
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center sm:p-8" aria-hidden>
        <span className="live-orb-glow flex h-24 w-24 items-center justify-center rounded-full bg-[#cdf463] text-black shadow-[0_20px_50px_rgba(205,244,99,0.4)]"><ShieldCheck className="h-12 w-12" /></span>
        <span className="msg-in inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-display text-base font-black text-[#171321] shadow-lg" style={{ animationDelay: "600ms" }}>
          <TrendingDown className="h-5 w-5 text-[#c93a22]" /> {fmt(3200)}
        </span>
      </div>
    );
  }
  if (i === 4) {
    // Receipts become passports: receipt card → passport card.
    return (
      <div className="flex h-full items-center justify-center gap-3 p-5 sm:gap-5 sm:p-8" aria-hidden>
        <div className="msg-in w-32 rounded-[18px] bg-white p-3 shadow-xl sm:w-40">
          <span className="block h-2 w-3/4 rounded bg-black/15" />
          <span className="mt-2 block h-2 w-full rounded bg-black/10" />
          <span className="mt-1.5 block h-2 w-5/6 rounded bg-black/10" />
          <span className="mt-1.5 block h-2 w-2/3 rounded bg-black/10" />
          <span className="font-display mt-3 block text-base font-black text-[#171321]">{fmt(44900)}</span>
        </div>
        <ArrowRight className="h-6 w-6 shrink-0 text-[#cdf463] rtl:rotate-180" />
        <div className="msg-in w-32 rounded-[18px] bg-[#e3d7ff] p-3 shadow-xl sm:w-40" style={{ animationDelay: "500ms" }}>
          <span className="flex items-center gap-1.5 text-[#171321]"><ShieldCheck className="h-4 w-4" /><span className="text-[11px] font-black uppercase tracking-wide">{t("lib.passport")}</span></span>
          <span className="mt-2 block h-2 w-full rounded bg-black/15" />
          <span className="mt-1.5 block h-2 w-4/6 rounded bg-black/15" />
          <span className="mt-3 inline-block rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-black text-black">{t("lib.warrantyEnds")}</span>
        </div>
      </div>
    );
  }
  // Your home: four live widgets.
  return (
    <div className="grid h-full content-center grid-cols-2 gap-3 p-5 sm:p-8" aria-hidden>
      {[
        { icon: <PiggyBank className="h-6 w-6" />, label: t("prof.statSaved"), value: fmt(128400), cls: "bg-[#e3d7ff]" },
        { icon: <TrendingDown className="h-6 w-6" />, label: t("wid.drops"), value: "3", cls: "bg-[#e3d7ff]" },
        { icon: <ShieldCheck className="h-6 w-6" />, label: t("wid.protection"), value: fmt(3200), cls: "bg-[#cdf463]" },
        { icon: <MessagesSquare className="h-6 w-6" />, label: t("wid.negotiations"), value: "2", cls: "bg-[#ffb59d]" },
      ].map((w, j) => (
        <div key={j} className={`msg-in rounded-[20px] p-4 text-[#171321] shadow-lg ${w.cls}`} style={{ animationDelay: `${j * 160}ms` }}>
          {w.icon}
          <span className="font-display mt-2 block text-xl font-black leading-none">{w.value}</span>
          <span className="mt-1 block text-[11px] font-bold uppercase tracking-wide opacity-60">{w.label}</span>
        </div>
      ))}
    </div>
  );
}

function SiteTour({ onClose }: { onClose: () => void }) {
  useLang();
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(() => !(typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches));
  const [captions, setCaptions] = useState(true);
  const [cycle, setCycle] = useState(0); // restarts the segment fill on replay
  const last = chapter === TOUR_CHAPTERS - 1;

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => {
      if (last) setPlaying(false);
      else setChapter((c) => Math.min(TOUR_CHAPTERS - 1, c + 1));
    }, TOUR_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [playing, chapter, cycle, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const jump = (n: number) => { setChapter(Math.max(0, Math.min(TOUR_CHAPTERS - 1, n))); setCycle((c) => c + 1); };
  const restart = () => { setChapter(0); setCycle((c) => c + 1); setPlaying(true); };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t("tour.title")} onClick={onClose}>
      <div className="w-full max-w-2xl overflow-hidden rounded-t-[28px] bg-[var(--surface)] text-[var(--text)] shadow-2xl ring-1 ring-[var(--border)] sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 pb-1 pt-4">
          <p className="font-display min-w-0 flex-1 truncate text-lg font-extrabold">{t("tour.title")}</p>
          <button type="button" onClick={() => setCaptions((c) => !c)} aria-pressed={captions} aria-label={t("tour.cc")} className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 transition-transform active:scale-95 ${captions ? "bg-[#cdf463] text-black ring-black/10" : "bg-[var(--surface-2)] text-[var(--text)] ring-[var(--border)]"}`}>
            <Captions className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" onClick={onClose} aria-label={t("tour.close")} autoFocus className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-[var(--border)] transition-transform active:scale-95">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {/* Chapter segments */}
        <div className="flex gap-1.5 px-5 pt-2" aria-hidden>
          {Array.from({ length: TOUR_CHAPTERS }, (_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
              {i < chapter && <span className="block h-full w-full rounded-full bg-[#cdf463]" />}
              {i === chapter && (playing
                ? <span key={cycle} className="tour-fill block h-full w-full rounded-full bg-[#cdf463]" />
                : <span className="block h-full w-full rounded-full bg-[#cdf463]" />)}
            </span>
          ))}
        </div>
        {/* Stage */}
        <div className="relative mx-5 mt-4 h-64 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#3d2320] via-[#2b1e35] to-[#150e18] ring-1 ring-white/10 sm:h-72">
          <TourScene key={chapter} i={chapter} />
          <span className="absolute end-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-white/85">{t("tour.chapter")} {chapter + 1}/{TOUR_CHAPTERS}</span>
        </div>
        {/* Captions */}
        <div className="px-5 pt-4" aria-live="polite">
          <p className="font-display text-xl font-extrabold leading-tight">{t(`tour.s${chapter + 1}t`)}</p>
          {captions && <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t(`tour.s${chapter + 1}c`)}</p>}
          <p className="mt-2 text-xs font-medium text-[var(--dim)]">{t("tour.soundNote")}</p>
        </div>
        {/* Controls */}
        <div className="flex items-center gap-2 px-5 pb-5 pt-3">
          <button type="button" onClick={() => jump(chapter - 1)} disabled={chapter === 0} aria-label={t("tour.prev")} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)] transition-transform active:scale-95 disabled:opacity-35">
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </button>
          {last && !playing ? (
            <button type="button" onClick={restart} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#cdf463] font-display text-base font-extrabold text-black shadow-lg transition-transform active:scale-[0.98]">
              <RotateCcw className="h-5 w-5" aria-hidden /> {t("tour.restart")}
            </button>
          ) : (
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? t("tour.pause") : t("tour.play")} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#cdf463] font-display text-base font-extrabold text-black shadow-lg transition-transform active:scale-[0.98]">
              {playing ? <Pause className="h-5 w-5 fill-black" aria-hidden /> : <Play className="ms-0.5 h-5 w-5 fill-black" aria-hidden />} {playing ? t("tour.pause") : t("tour.play")}
            </button>
          )}
          <button type="button" onClick={() => jump(chapter + 1)} disabled={last} aria-label={t("tour.next")} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)] transition-transform active:scale-95 disabled:opacity-35">
            <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------- Owlget effect
// The homepage's live-numbers section: Owlget's autopilot, measured
// on the visitor's own account — total saved so far, wishlist items
// sitting at or under target right now, purchases under price
// protection, negotiations in flight — plus the freshest drops as a
// tappable feed. Every number is a real row from the user's own
// data (the same queries the profile hub uses); a new account sees
// honest zeroes and the feed simply stays away.
function OwlgetEffect({ go }: { go: (t: Tab) => void }) {
  useLang();
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const ownedQ = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const d = dash.data;
  const drops = (wishQ.data?.items ?? []).filter((w) => w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents);
  const watching = (ownedQ.data?.items ?? []).filter((o) => o.protectionStatus === "watching" || o.protectionStatus === "drop_found");
  const found = (ownedQ.data?.items ?? []).filter((o) => o.protectionStatus === "drop_found" && o.protectionBestCents != null);
  const stats: { label: string; value: string; icon: ReactNode; bg: string; action: () => void }[] = [
    { label: t("prof.statSaved"), value: d ? fmt(d.totalSavedCents) : "—", icon: <PiggyBank className="h-6 w-6" aria-hidden />, bg: "bg-[#cdf463]", action: () => go("profile") },
    { label: t("wid.drops"), value: String(drops.length), icon: <TrendingDown className="h-6 w-6" aria-hidden />, bg: "bg-[#e3d7ff]", action: () => go("wishlist") },
    { label: t("wid.protection"), value: fmt(d?.protectionPendingCents ?? 0), icon: <ShieldCheck className="h-6 w-6" aria-hidden />, bg: "bg-[#e3d7ff]", action: () => go("library") },
    { label: t("wid.negotiations"), value: String(d?.activeNegotiations ?? 0), icon: <MessagesSquare className="h-6 w-6" aria-hidden />, bg: "bg-[#ffb59d]", action: () => go("messages") },
  ];
  return (
    <section aria-label={t("fx.title")} className="relative overflow-hidden rounded-[28px] bg-[var(--surface)] p-4 text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)] sm:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#cdf463] via-[#ff9d87] to-[#e3d7ff]" />
      <div className="relative">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-2)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest ring-1 ring-[var(--border)]">
                <span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-[#cdf463] opacity-70" aria-hidden /><span className="h-2 w-2 rounded-full bg-[#cdf463]" aria-hidden /></span>
                {t("fx.live")}
              </p>
              <h2 className="font-display mt-2 max-w-md text-[22px] font-black leading-tight tracking-tight sm:text-[28px]">{t("fx.title")}</h2>
              <p className="mt-1.5 max-w-md text-sm font-medium leading-relaxed text-[var(--dim)]">{t("fx.sub")}</p>
            </div>
          </div>
        </Reveal>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 70}>
              <button type="button" onClick={s.action} className={`lift block h-full w-full rounded-[20px] p-3.5 text-left text-[#171321] shadow-lg ring-1 ring-black/10 ${s.bg}`} aria-label={s.label}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 shadow-sm">{s.icon}</span>
                <span className="font-display mt-2.5 block truncate text-[22px] font-black leading-none tabular-nums sm:text-2xl">{s.value}</span>
                <span className="mt-1.5 block text-xs font-extrabold uppercase leading-snug tracking-wider opacity-60">{s.label}</span>
              </button>
            </Reveal>
          ))}
        </div>
        {(drops.length > 0 || found.length > 0) && (
          <Reveal delay={120}>
            <ul className="mt-4 grid gap-2">
              {found.slice(0, 2).map((o) => (
                <li key={`f-${o.id}`}>
                  <button type="button" onClick={() => go("library")} className="flex w-full items-center gap-3 rounded-[20px] bg-[var(--surface-2)] px-4 py-3 text-left ring-1 ring-[var(--border)] transition-transform active:scale-[0.99]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><TrendingDown className="h-4.5 w-4.5" aria-hidden /></span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{o.name}</span>
                    <span className="shrink-0 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-black text-black">−{fmt(o.pricePaidCents - (o.protectionBestCents ?? o.pricePaidCents))}</span>
                  </button>
                </li>
              ))}
              {drops.slice(0, 2).map((w) => (
                <li key={`w-${w.id}`}>
                  <button type="button" onClick={() => go("wishlist")} className="flex w-full items-center gap-3 rounded-[20px] bg-[var(--surface-2)] px-4 py-3 text-left ring-1 ring-[var(--border)] transition-transform active:scale-[0.99]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e3d7ff] text-black"><Heart className="h-4.5 w-4.5" aria-hidden /></span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{w.name}</span>
                    <span className="shrink-0 font-display text-base font-black">{fmt(w.currentPriceCents)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
        <p className="mt-4 text-xs font-medium text-[var(--dim)]">{t("fx.watching", { n: String(watching.length) })}</p>
      </div>
    </section>
  );
}

// SwipeDeck and OwlgetEffect are retained components the current
// homepage (ReferenceHome) does not mount; referencing them here
// keeps them deliberately in the bundle instead of silently dead.
void SwipeDeck;
void OwlgetEffect;

function ReferenceHome({ go, ask, info }: { go: (t: Tab) => void; ask: (text: string) => void; info: (p: InfoPage) => void }) {
  useLang();
  const [tourOpen, setTourOpen] = useState(false);
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });

  // "Everything for smarter shopping": exactly the reference's five
  // compact pastel cards — compare, track, money, products, together.
  const features: { title: string; copy: string; bg: string; icon: ReactNode; tab: Tab }[] = [
    { title: t("feat.compare.t"), copy: t("feat.compare.c"), bg: "bg-[#ffb59d]", icon: <Tag className="h-6 w-6" aria-hidden />, tab: "deals" },
    { title: t("feat.track.t"), copy: t("feat.track.c"), bg: "bg-[#e3d7ff]", icon: <TrendingUp className="h-6 w-6" aria-hidden />, tab: "wishlist" },
    { title: t("feat.money.t"), copy: t("feat.money.c"), bg: "bg-[#cdf463]", icon: <Wallet className="h-6 w-6" aria-hidden />, tab: "profile" },
    { title: t("feat.products.t"), copy: t("feat.products.c"), bg: "bg-[#fdeeda]", icon: <Package className="h-6 w-6" aria-hidden />, tab: "library" },
    { title: t("feat.together.t"), copy: t("feat.together.c"), bg: "bg-[#ff9d87]", icon: <Users className="h-6 w-6" aria-hidden />, tab: "lists" },
  ];

  return (
    <div className="min-w-0 bg-[var(--bg)] text-[var(--text)]">
      {/* ---------------------------------------------------------- Hero */}
      {/* Omar's reference template layout, in Owlget's own colours:
          a full-bleed brown-plum band (themed — deep brown-plum in
          dark mode, warm tan in light mode) with a white pill badge,
          the three-line headline, subcopy, black pill + outlined pill
          buttons and three trust points on the left; on the right the
          phone (slightly tilted, as in the reference) standing on a
          lime blob, with the product photos floating cut-out style
          around it and a coral % tag. No pink anywhere. */}
      <section aria-label={t("home.heroAria")} className="hero-surface relative overflow-hidden text-[var(--hero-text)]">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-12 pt-9 sm:px-6 sm:pt-11 lg:grid-cols-2 lg:gap-6 lg:px-10 lg:pb-16 lg:pt-14">
          <div className="min-w-0">
            <span className="hero-in inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-[#171321] shadow ring-1 ring-black/5">
              {t("hero.badge")}
            </span>
            <h1 className="font-display mt-5 text-[40px] font-black leading-[1.03] tracking-tight text-[var(--hero-text)] sm:text-[54px] lg:text-[62px]">
              {t("hero.title").split("\n").map((line, i) => (<span key={i} className="hero-in block" style={{ "--hero-delay": `${90 + i * 90}ms` } as CSSProperties}>{line}</span>))}
            </h1>
            <p className="hero-in mt-4 max-w-md text-[15px] leading-relaxed text-[var(--hero-sub)] sm:text-base" style={{ "--hero-delay": "380ms" } as CSSProperties}>
              {t("hero.sub")}
            </p>
            <div className="hero-in mt-6 flex flex-wrap items-center gap-3" style={{ "--hero-delay": "470ms" } as CSSProperties}>
              <button type="button" onClick={() => ask("")} className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-black px-6 text-[15px] font-bold text-white shadow-lg transition-transform active:scale-[0.98]">
                {t("hero.start")} <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
              <button type="button" onClick={() => setTourOpen(true)} className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full px-5 text-[15px] font-bold text-[var(--hero-text)] shadow-[inset_0_0_0_2px_currentColor] transition-transform active:scale-[0.98]" aria-label={t("tour.open")}>
                <Play className="h-4 w-4 fill-current" aria-hidden /> {t("hero.how")}
              </button>
            </div>
            <ul className="hero-in mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-[var(--hero-sub)]" style={{ "--hero-delay": "560ms" } as CSSProperties}>
              <li className="inline-flex items-center gap-2"><Tag className="h-[18px] w-[18px] shrink-0" aria-hidden /> {t("hero.better")}</li>
              <li className="inline-flex items-center gap-2"><TrendingDown className="h-[18px] w-[18px] shrink-0" aria-hidden /> {t("hero.track")}</li>
              <li className="inline-flex items-center gap-2"><Package className="h-[18px] w-[18px] shrink-0" aria-hidden /> {t("hero.manage")}</li>
            </ul>
          </div>

          {/* Floating phone composition: lime blob, tilted phone,
              cut-out products and the coral % tag, as in the reference. */}
          <div className="hero-in relative mx-auto w-full max-w-[430px] pt-10 sm:pt-0 sm:max-w-[480px] lg:max-w-[540px]" style={{ "--hero-delay": "560ms" } as CSSProperties}>
            <div aria-hidden className="absolute left-[56%] top-1/2 h-[116%] w-[54%] -translate-x-1/2 -translate-y-1/2 rotate-[24deg] rounded-full bg-[#cdf463]" />
            <div className="relative z-10 rotate-[3deg] py-4">
              <PhoneMockup savedCents={dash.data?.totalSavedCents ?? null} />
            </div>
            {/* Decorative cut-outs frame the phone, never cover it:
                on phones they are smaller and parked in the clear
                space above/beside the device (the composition's top
                padding is their parking spot), so the phone's own
                wordmark, greeting and saved card always stay fully
                readable — a full-size cut-out used to sit on top of
                "OWLGET." / "Good morning" at 390px. */}
            <img src={headphonesCut} alt="" aria-hidden className="pointer-events-none absolute -top-1 left-1 z-20 w-[104px] -rotate-[6deg] [filter:drop-shadow(0_20px_20px_rgba(23,19,33,0.25))] min-[480px]:w-[128px] sm:-top-3 sm:left-0 sm:w-[190px] lg:-left-5" />
            <img src={espressoCut} alt="" aria-hidden className="pointer-events-none absolute -left-1 bottom-24 z-20 w-[92px] [filter:drop-shadow(0_20px_20px_rgba(23,19,33,0.25))] min-[480px]:w-[112px] sm:-left-2 sm:bottom-14 sm:w-[160px] lg:-left-4" />
            <img src={sneakersCut} alt="" aria-hidden className="pointer-events-none absolute -right-1 bottom-0 z-20 w-[108px] rotate-[5deg] [filter:drop-shadow(0_20px_20px_rgba(23,19,33,0.25))] min-[480px]:w-[132px] sm:-right-2 sm:w-[188px] lg:-right-4" />
            <span aria-hidden className="absolute right-1 top-9 z-30 rotate-[14deg] rounded-2xl bg-[#ff7a59] px-3.5 py-2 font-display text-[26px] font-black leading-none text-[#171321] shadow-xl ring-1 ring-black/10 sm:right-3">%</span>
          </div>
        </div>
      </section>

      {/* Retailer strip: one themed band of monochrome brand logos,
          scrolling right → left, directly under the hero. Each logo
          tap searches THAT retailer only — the retailer-specific
          "Compare prices at {name}" prompt for the tapped brand.
          Never a default product: a previous version hardcoded the
          wireless-headphones savings prompt for every brand, so any
          logo tap auto-searched headphones. */}
      <RetailerMarquee onRetailer={(name) => ask(t("retailers.at", { name }))} />

      {tourOpen && <SiteTour onClose={() => setTourOpen(false)} />}

      {/* Cars entry: one slim band under the retailer strip — the
          whole Motors category (find, true cost, auctions, sell,
          passport) behind two taps, no extra clutter on the page. */}
      <section aria-label={t("car.home.t")} className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <Reveal>
          <div className="mt-8 flex flex-col gap-4 rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--lime)] text-[var(--on-lime)]" aria-hidden>
              <Car className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-black tracking-tight text-[var(--text)] sm:text-2xl">{t("car.home.t")}</h2>
              <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">{t("car.home.c")}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-hidden>
                <ChannelLogo name="mobile.de" tile="h-7 w-12" />
                <ChannelLogo name="AutoScout24" tile="h-7 w-12" />
                <ChannelLogo name="Kleinanzeigen" tile="h-7 w-12" />
                <ChannelLogo name="eBay" tile="h-7 w-12" />
                <ChannelLogo name="Copart" tile="h-7 w-12" />
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                className={btnPrimary}
                onClick={() => { try { window.localStorage.setItem("owlget-deals-mode", "cars"); } catch { /* private mode */ } go("deals"); }}
              >
                <Search className="h-4 w-4" aria-hidden /> {t("car.home.find")}
              </button>
              <button type="button" className={btnGhost} onClick={() => go("sell")}>
                <Tag className="h-4 w-4" aria-hidden /> {t("car.home.sell")}
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid min-w-0 gap-10 py-10 sm:gap-12 sm:py-12 [&>*]:min-w-0">

      {/* ------------------------------------------- Everything (5 cards) */}
      <section id="features" aria-label={t("features.title")} className="scroll-mt-24 lg:scroll-mt-[136px]">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display max-w-md text-[26px] font-black leading-[1.12] tracking-tight text-[var(--text)] sm:text-[34px]">{t("features.title")}</h2>
            <button type="button" onClick={() => info("features")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-[var(--text)] ring-2 ring-[var(--border)] transition-transform active:scale-[0.98]">
              {t("features.explore")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </button>
          </div>
        </Reveal>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 70} className={i === 4 ? "col-span-2 md:col-span-1" : ""}>
              <button type="button" onClick={() => go(f.tab)} className={`lift flex h-full w-full flex-col rounded-[22px] p-4 text-left text-[#171321] shadow-[var(--shadow-card)] ring-1 ring-black/5 sm:p-5 ${f.bg}`} aria-label={f.title}>
                {f.icon}
                <span className="font-display mt-3 block text-[17px] font-extrabold leading-tight">{f.title}</span>
                <span className="mt-1 block text-[13px] leading-snug opacity-75">{f.copy}</span>
                <span className="mt-auto flex pt-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow ring-1 ring-black/5" aria-hidden>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Companion (lime) */}
      <Reveal>
        <section aria-label={t("companion.title")} className="relative rounded-[28px] bg-[var(--lime)] text-[#171321] shadow-[var(--shadow-card)] ring-1 ring-black/10">
          <div className="grid items-stretch md:grid-cols-2">
            {/* The reference shot: a young man with curly hair, seen
                from a low angle, holding a pink phone, photographed
                against the same lime as the panel so he sits in the
                colour. On md+ the photo breaks out of the panel's top
                edge (rounded corners + shadow) — the pop-out Omar
                asked for — while staying cropped at the left. */}
            <div className="relative min-h-[280px] sm:min-h-[320px] md:min-h-full">
              <img src={companionImg} alt={t("companion.title")} className="absolute inset-0 h-full w-full rounded-t-[28px] object-cover object-[42%_25%] sm:rounded-t-[28px] md:-top-9 md:h-[calc(100%+2.25rem)] md:rounded-[26px] md:shadow-[0_30px_60px_rgba(23,19,33,0.35)]" loading="lazy" />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-11">
              <span className="inline-flex w-fit items-center rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow ring-1 ring-black/5">{t("companion.badge")}</span>
              <h2 className="font-display mt-4 text-[28px] font-black leading-[1.1] tracking-tight sm:text-[36px]">{t("companion.title")}</h2>
              <ul className="mt-5 grid gap-2.5 text-[15px] font-semibold">
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> {t("companion.1")}</li>
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> {t("companion.2")}</li>
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> {t("companion.3")}</li>
              </ul>
              <button type="button" onClick={() => go("profile")} className="mt-6 inline-flex min-h-[50px] w-fit items-center gap-2 rounded-full bg-black px-6 text-[15px] font-bold text-white shadow-lg transition-transform active:scale-[0.98]">
                {t("companion.cta")} <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
            </div>
          </div>
        </section>
      </Reveal>

      {/* ------------------------------------------------ Real savings */}
      {/* ONE item, compared properly: a single product picture with
          the discount badge on it, and the same item's price at
          several retailers — real brand logo + price per row, the
          cheapest flagged, old price struck through next to the new
          one. Prices are a labelled example (the EXAMPLE tag sits on
          the picture); tapping the card asks Owlget to run the real
          search for this product. */}
      <section aria-label={t("savings.title")}>
        <div className="lg:flex lg:items-center lg:gap-10">
          <Reveal className="lg:w-72 lg:shrink-0">
            <div className="min-w-0">
              <h2 className="font-display max-w-sm text-[26px] font-black leading-[1.12] tracking-tight text-[var(--text)] sm:text-[32px]">{t("savings.title")}</h2>
              <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-[var(--dim)]">{t("savings.sub")}</p>
            </div>
          </Reveal>
          <Reveal delay={70} className="mt-5 min-w-0 flex-1 lg:mt-0">
            <button type="button" onClick={() => ask(t("save.promptHeadphones"))} className="lift block w-full overflow-hidden rounded-[22px] bg-[var(--surface)] text-left text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)]" aria-label={t("save.cardAria", { name: t("prod.headphones"), discount: "-24%" })}>
              <span className="grid sm:grid-cols-[240px_1fr]">
                <span className="relative block">
                  <img src={headphonesCut} alt={t("prod.headphonesAlt")} className="h-48 w-full object-contain p-4 sm:h-full" loading="lazy" />
                  <span className="absolute right-3 top-3 rounded-full bg-[#ff7a59] px-2.5 py-1 font-display text-sm font-black text-[#171321] shadow ring-1 ring-black/10">-24%</span>
                  <span className="absolute left-3 top-3 rounded-full bg-[#171321] px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-white shadow">{t("swipe.example")}</span>
                </span>
                <span className="block px-4 py-4 sm:px-5">
                  <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-display text-lg font-black">{t("prod.headphones")}</span>
                    <span className="text-sm font-semibold text-[var(--dim)] line-through">{fmt(32900)}</span>
                    <span className="font-display text-xl font-black text-[var(--accent)]">{fmt(24900)}</span>
                  </span>
                  <span className="mt-3 grid gap-1.5">
                    {[
                      { retailer: "Amazon", price: 24900, best: true },
                      { retailer: "MediaMarkt", price: 25900, best: false },
                      { retailer: "Saturn", price: 26900, best: false },
                      { retailer: "OTTO", price: 27900, best: false },
                    ].map((r) => (
                      <span key={r.retailer} className="flex items-center gap-2.5">
                        <CompanyChip name={r.retailer} />
                        {r.best && <span className="rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-black text-black">{t("deal.cheapest")}</span>}
                        <span className={`ms-auto font-display text-[15px] ${r.best ? "font-black" : "font-bold text-[var(--dim)]"}`}>{fmt(r.price)}</span>
                      </span>
                    ))}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent)]">
                    {t("savings.title")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                  </span>
                </span>
              </span>
            </button>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------ App banner */}
      {/* Reference layout: a band — headline left, a tilted phone in
          the middle showing a lock-screen price-drop notification,
          the store badges on the right — in Owlget's brown app
          colours (themed tokens, both modes). */}
      <Reveal>
        <section aria-label={t("app.title")} className="app-surface relative overflow-hidden rounded-[28px] text-[var(--app-text)] shadow-[var(--shadow-card)] ring-1 ring-black/10">
          <div className="grid items-center gap-6 px-6 pb-0 pt-9 sm:px-10 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-12">
            <div className="min-w-0 pb-2 lg:pb-12">
              <h2 className="font-display text-[28px] font-black leading-[1.1] tracking-tight sm:text-[36px]">
                {t("app.title").split("\n").map((line, i) => (<span key={i} className="block">{line}</span>))}
              </h2>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[var(--app-sub)]">{t("app.sub")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3 lg:hidden">
                <StoreBadges onClick={() => info("app")} heightCls="h-12" />
              </div>
            </div>
            <div aria-hidden className="relative mx-auto w-[190px] shrink-0 translate-y-10 -rotate-[7deg] sm:w-[210px] lg:translate-y-12">
              <IPhoneFrame>
                <div className="flex min-h-0 flex-1 flex-col items-center px-[6cqw] pt-[7cqw] text-center">
                  <p className="font-display text-[15cqw] font-black leading-none tracking-tight">9:41</p>
                  <div className="mt-[9cqw] w-full rounded-[5.5cqw] bg-[var(--surface-2)] p-[3.8cqw] text-left shadow-[0_10px_30px_rgba(23,19,33,0.14)]">
                    <div className="flex items-center gap-[2.2cqw]">
                      <span className="flex h-[8cqw] w-[8cqw] shrink-0 items-center justify-center rounded-[2.4cqw] bg-[#cdf463]"><OwlMark size={17} beak="#3d2320" /></span>
                      <span className="text-[3.5cqw] font-bold uppercase tracking-[0.08em] text-[var(--dim)]">Owlget</span>
                      <span className="ms-auto shrink-0 text-[3.5cqw] text-[var(--dim)]">{t("home.justNow")}</span>
                    </div>
                    <p className="mt-[2cqw] text-[4.2cqw] font-bold leading-snug">{t("home.priceDropNotif", { name: t("home.coffee") })}</p>
                    <p className="mt-[0.6cqw] text-[3.9cqw] text-[var(--dim)]">{fmt(44900)} · −18%</p>
                  </div>
                  {/* The rest of the Owlget notification family, same
                      lock-screen treatment: negotiation reply,
                      warranty ending, delivery update. */}
                  {[
                    { icon: <MessagesSquare className="h-[4.2cqw] w-[4.2cqw]" aria-hidden />, bg: "bg-[#ffb59d]", text: t("home.notifNeg"), time: "1h" },
                    { icon: <ShieldCheck className="h-[4.2cqw] w-[4.2cqw]" aria-hidden />, bg: "bg-[#e3d7ff]", text: t("home.notifWarranty"), time: "3h" },
                    { icon: <Truck className="h-[4.2cqw] w-[4.2cqw]" aria-hidden />, bg: "bg-[#cdf463]", text: t("home.notifDelivery"), time: "5h" },
                  ].map((n) => (
                    <div key={n.text} className="mt-[3cqw] flex w-full items-center gap-[2.6cqw] rounded-[5.5cqw] bg-[var(--surface-2)] p-[3.2cqw] text-left shadow-[0_10px_30px_rgba(23,19,33,0.12)]">
                      <span className={`flex h-[8cqw] w-[8cqw] shrink-0 items-center justify-center rounded-[2.4cqw] text-[#171321] ${n.bg}`}>{n.icon}</span>
                      <span className="min-w-0 flex-1 text-[3.9cqw] font-bold leading-snug text-[var(--text)]">{n.text}</span>
                      <span className="shrink-0 text-[3.3cqw] text-[var(--dim)]">{n.time}</span>
                    </div>
                  ))}
                </div>
              </IPhoneFrame>
            </div>
            <div className="hidden flex-wrap items-center gap-3 justify-self-end pb-12 lg:flex">
              <StoreBadges onClick={() => info("app")} heightCls="h-12" />
            </div>
          </div>
        </section>
      </Reveal>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------ Chat
type ChatMsg = {
  id: number;
  role: "user" | "assistant";
  text: string;
  deal?: Deal;
  draft?: string;
  // When the message carries a negotiation draft, the negotiation it
  // belongs to — the user approves the exact text before anything is
  // sent (see the Approve & send control under the draft).
  negId?: number;
  // The buy flow: a message carrying a buy payload renders the
  // BuyFlowCard for that deal — the card itself asks the server for
  // the exact product/total (prepareBuy), so a stored message never
  // carries a stale or locally computed price. buyDone is set only
  // once payment is confirmed and the order is filed. (Older stored
  // messages carried retailer/total fields; the card ignores them.)
  buy?: { dealId: number; retailer?: string; totalCents?: number; delivery?: string | null; productName?: string };
  buyDone?: boolean;
};

// Marketplace sellers (people, not corporate retailers) are the ones
// Owlget actually negotiates with — and ONLY where the buyer can
// really chat with the seller: eBay, Kleinanzeigen, Alibaba,
// AliExpress, Vinted, Facebook Marketplace, Depop, Wallapop,
// Marktplaats, willhaben and Shpock. Fixed-price shops with no
// seller chat (Back Market, refurbed), buyback counters with fixed
// quotes (momox, rebuy) and checkout marketplaces with no haggle
// chat (Kaufland) were removed — there is nobody to negotiate with
// there. Corporate retailers get a price-match ask instead.
export const MARKETPLACE_RE = /ebay|kleinanzeigen|alibaba|aliexpress|facebook|vinted|depop|wallapop|marktplaats|willhaben|shpock|leboncoin|gumtree|olx|subito/i;

// ------------------------------------------------- Never read the user back
// Omar's rule: the voice speaks ONLY Owlget's own replies — never the
// user's typing read back. Assistant status lines love to restate the
// request ("Searching for Sony WH-1000XM5 headphones under €250
// now…"), which is exactly his words coming back at him. Before
// anything is spoken, drop every sentence that is a verbatim copy of
// the user's last message or mostly built from its words. If nothing
// of Owlget's own remains, nothing is spoken.
export function stripUserEcho(text: string, userText: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const u = norm(userText);
  if (u.length < 8) return text;
  const uWords = new Set(u.split(" ").filter((w) => w.length > 2));
  if (uWords.size === 0) return text;
  const sentences = text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text];
  const kept = sentences.filter((s) => {
    const sn = norm(s);
    if (!sn) return false;
    if (sn.includes(u) || (sn.length >= 8 && u.includes(sn))) return false;
    const sWords = sn.split(" ").filter((w) => w.length > 2);
    if (sWords.length === 0) return false;
    const overlap = sWords.filter((w) => uWords.has(w)).length / sWords.length;
    return overlap < 0.65;
  });
  return kept.join(" ").replace(/\s+/g, " ").trim();
}

// URLs inside chat message text: only a URL that is one of this
// message's own validated offer links, or a clean product page on a
// known retailer domain, becomes tappable. Anything else the model
// wrote (hallucinated, malformed, category/search/home pages) is
// shown as plain site-name text — never as a link that fails.
const CHAT_LINK_HOST_OK =
  /(amazon\.|mediamarkt\.|saturn\.|otto\.|ebay\.|galaxus\.|idealo\.|geizhals\.|kaufland\.|alternate\.|cyberport\.|conrad\.|zalando\.|coolblue\.|notebooksbilliger\.|expert\.|euronics\.|mindfactory\.|sony\.|check24\.|billiger\.)/i;
export function renderChatText(text: string, deal?: Deal): ReactNode {
  const allowed = new Set(
    (deal?.offers ?? []).map((o) => offerHref(o)).filter((u): u is string => typeof u === "string"),
  );
  const parts = text.split(/(https?:\/\/[^\s<>"')]+)/g);
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      const clean = part.replace(/[.,;:!?]+$/, "");
      const trail = part.slice(clean.length);
      let host = "";
      try { host = new URL(clean).hostname; } catch { host = ""; }
      const ok =
        safeHref(clean) != null &&
        (allowed.has(clean) || (CHAT_LINK_HOST_OK.test(host) && !isClientCategoryUrl(clean)));
      if (ok) {
        return (
          <span key={idx}>
            <a href={clean} target="_blank" rel="noreferrer" className="font-semibold underline decoration-[#cdf463] underline-offset-2">
              {host.replace(/^www\./, "")}
            </a>
            {trail}
          </span>
        );
      }
      return <span key={idx}>{host ? host.replace(/^www\./, "") : ""}{trail}</span>;
    }
    return <span key={idx}>{part}</span>;
  });
}

// Error boundary around the chat: any render/audio failure degrades
// to a small recovery panel — never a blank page or a full reload.
// Chat history is persisted (see ChatView), so "Reload chat" brings
// the whole conversation straight back.
export class ChatBoundary extends Component<{ children: ReactNode }, { hasError: boolean; nonce: number }> {
  override state = { hasError: false, nonce: 0 };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  override componentDidCatch() {
    try { stopSmartSpeech(); } catch { /* ignore */ }
  }
  override render() {
    if (this.state.hasError) {
      return (
        <section aria-label="Chat" className="flex h-full flex-col items-center justify-center gap-3 bg-[var(--bg)] px-6 text-center">
          <p className="font-display text-lg font-extrabold text-[var(--text)]">{t("chat.errorTitle")}</p>
          <p className="max-w-sm text-sm text-[var(--dim)]">{t("chat.errorBody")}</p>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#cdf463] px-5 text-sm font-bold text-black"
            onClick={() => this.setState((st) => ({ hasError: false, nonce: st.nonce + 1 }))}
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> {t("chat.errorReload")}
          </button>
        </section>
      );
    }
    return <div key={this.state.nonce} className="h-full">{this.props.children}</div>;
  }
}

// Error boundary for the tab views: a render failure in any one
// section (the live A–Z test hit My products and Profile rendering
// as a blank black page on mobile) degrades to a small recovery
// panel with a working reload — never a blank page. The boundary is
// keyed by tab in App, so switching sections always remounts clean.
export class ViewBoundary extends Component<{ children: ReactNode }, { hasError: boolean; nonce: number }> {
  override state = { hasError: false, nonce: 0 };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  override componentDidCatch() { /* recovery panel below is the surface */ }
  override render() {
    if (this.state.hasError) {
      return (
        <section aria-label={t("view.errorTitle")} className="mx-auto grid w-full max-w-[430px] gap-3 rounded-[22px] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)]">
          <p className="font-display text-lg font-extrabold text-[var(--text)]">{t("view.errorTitle")}</p>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t("view.errorBody")}</p>
          <button
            type="button"
            className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-[#cdf463] px-5 text-sm font-bold text-black"
            onClick={() => this.setState((st) => ({ hasError: false, nonce: st.nonce + 1 }))}
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> {t("view.errorReload")}
          </button>
        </section>
      );
    }
    return <div key={this.state.nonce}>{this.props.children}</div>;
  }
}

function ChatDealActions({ deal }: { deal: Deal }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  // NO standalone "Approve" here: the old button only flipped the
  // deal's status to approved — no checkout opened anywhere, yet it
  // wore the Approve label (the live A–Z failure: "Approve" did not
  // open the retailer's page). Approving IS the Buy flow: the Buy
  // button beside this one opens the buy card, whose own Approve
  // opens the checkout in a NEW tab. What remains here is Track.
  const track = useMutation({
    mutationFn: () => api.addWishlistItem({ name: dealTitle(deal.query), category: "Other", ...(deal.budgetCents != null ? { targetPriceCents: deal.budgetCents } : {}) }),
    onSuccess: () => { setMsg(t("wish.addTitle")); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  return (
    <>
      <button type="button" className={btnGhost} disabled={track.isPending} onClick={() => track.mutate()}>{t("chat.track")}</button>
      {msg && <span className="text-xs font-bold text-[var(--dim)]" role="status">{msg}</span>}
    </>
  );
}

// ------------------------------------------- Buy it for me (chat + Find deals)
// ONE flow, shared by the chat card and the Find deals card — the
// state machine Omar asked for, as automatic as a web app can
// honestly be:
//   1. The SERVER picks the one buyable offer (prepareBuy): the
//      cheapest eligible offer by total (verified product page +
//      exact title, category / search links refused). A risk flag
//      NEVER silently overrides the cheapest pick — the card warns
//      clearly, lists the flagged reasons, and offers the trusted
//      alternatives as explicit switch buttons; only true
//      ineligibility skips a cheaper offer, and the card says why.
//      The single total = price + delivery is quoted as VERIFIED
//      only when delivery is known; with delivery unknown the card
//      shows "price + delivery at checkout" and the verified step
//      stays unticked. No client-side "cheapest" math exists.
//   2. One Approve tap: the checkout tab opens FROM THE TAP (popup-
//      safe — the old code opened it after an async call, so mobile
//      browsers blocked it and Approve dead-ended), prefilled as far
//      as the retailer allows (Amazon basket deep link when the
//      product URL carries an ASIN), and the deal goes Pending
//      payment. NOTHING is filed yet.
//   3. The user confirms payment on the retailer's own page with
//      their own saved card / wallet — a web app cannot drive a
//      third-party checkout across origins, past login or CAPTCHA,
//      and no card detail ever touches chat, code or storage.
//   4. Only their "I paid" confirmation files the order, passport
//      and 30-day price protection (confirmDealBought).
function BuyFlowCard({ dealId, onFiled }: { dealId: number; onFiled?: (res: ApiResponse<typeof api, "confirmDealBought">) => void }) {
  useLang();
  const queryClient = useQueryClient();
  // The user's explicit offer selection (from the alternatives
  // list). Null = the server default: the cheapest eligible offer.
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const quoteQ = useQuery({
    queryKey: ["prepare-buy", dealId, selectedUrl],
    queryFn: () => api.prepareBuy({ dealId, ...(selectedUrl ? { offerUrl: selectedUrl } : {}) }),
  });
  const [localPhase, setLocalPhase] = useState<"pending" | "done" | null>(null);
  const [filed, setFiled] = useState<ApiResponse<typeof api, "confirmDealBought"> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  // True ONLY when window.open returned a real handle — the pending
  // copy may claim the product page opened only then.
  const [pageOpened, setPageOpened] = useState(false);
  const approveMut = useMutation({
    mutationFn: async () => api.buyDealForMe({ dealId, ...(selectedUrl ? { offerUrl: selectedUrl } : {}) }),
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const confirmMut = useMutation({
    mutationFn: async () => api.confirmDealBought({ dealId, ...(selectedUrl ? { offerUrl: selectedUrl } : {}) }),
    onSuccess: (r) => {
      setFiled(r);
      setLocalPhase("done");
      queryClient.invalidateQueries();
      onFiled?.(r);
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const q = quoteQ.data;
  const phase: "quote" | "pending" | "done" = localPhase ?? (q?.status === "bought" ? "done" : q?.status === "approved" ? "pending" : "quote");
  const photo = q?.imageUrl ? { img: q.imageUrl, altKey: "prod.earbudsAlt" } : q ? deckPhoto(q.productTitle) : null;

  const onApprove = () => {
    setErr(null);
    // Popup-safe: the tab opens synchronously inside the tap, then
    // navigates once the server confirms the approval — opening it
    // after the await (the old code) got it blocked as a popup.
    const win = window.open("about:blank", "_blank");
    // Track the REAL result: the pending copy claims the product
    // page opened only when window.open returned a handle. When the
    // browser blocks the tab (win === null) the copy says so and
    // tells the user to tap 'Open the product page' — it never
    // claims a page is open that is not.
    // NEVER SAME TAB: some in-app browsers/webviews answer
    // window.open(_blank) with a handle to the CURRENT window
    // (win === window). Navigating that handle would replace
    // Owlget itself with the retailer's page — the live A–Z
    // failure. A self-handle counts as "blocked": the approval
    // still lands on Pending payment and the pending panel's
    // explicit Open-checkout link (a real target=_blank anchor)
    // is the way out.
    const openedNewTab = !!win && win !== window;
    setPopupBlocked(!openedNewTab);
    setPageOpened(openedNewTab);
    // Even when the browser blocks the tab, the approval itself must
    // still land on Pending payment — the pending panel below carries
    // the Open checkout link, so the buy never dead-ends here.
    approveMut.mutate(undefined, {
      onSuccess: (r) => {
        setLocalPhase("pending");
        queryClient.invalidateQueries();
        if (openedNewTab && win) {
          try { win.location.href = r.checkoutUrl; } catch { /* tab already navigated/closed */ }
        }
      },
      onError: () => { if (openedNewTab && win) { try { win.close(); } catch { /* ignore */ } } },
    });
  };

  if (quoteQ.isPending || !q) {
    return (
      <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3.5 text-[var(--text)]">
        <p className="flex items-center gap-2 text-sm font-bold text-[var(--dim)]" role="status"><RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> {t("buy.checking")}</p>
      </div>
    );
  }

  const steps = [
    // The "verified total" step is only TICKED when the total really
    // is verified — i.e. delivery is known. With delivery unknown the
    // product alone is verified and the total is only final at the
    // retailer's checkout, so the step stays unticked (current) and
    // says exactly that.
    { label: q.deliveryAtCheckout ? t("buy.stepProductOnly") : t("buy.stepVerified"), state: !q.eligible ? "todo" as const : q.deliveryAtCheckout ? "current" as const : "done" as const },
    { label: t("buy.stepApprove"), state: phase === "quote" ? "current" as const : "done" as const },
    { label: t("buy.stepPay", { retailer: q.retailer ?? "" }), state: phase === "pending" ? "current" as const : phase === "done" ? "done" as const : "todo" as const },
    { label: t("buy.stepFiled"), state: phase === "done" ? "done" as const : "todo" as const },
  ];

  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3.5 text-[var(--text)]">
      <p className="font-display text-base font-extrabold">{t("buy.headline")}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{t("buy.sub")}</p>

      <div className="mt-3 flex items-center gap-3">
        {photo ? (
          <img src={photo.img} alt={t(photo.altKey)} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#cdf463] text-black"><OwlMark size={26} beak="#3d2320" /></span>
        )}
        <div className="min-w-0">
          <p className="font-display text-[15px] font-extrabold leading-snug">{q.productTitle}</p>
          {q.retailer && <p className="mt-0.5 flex items-center text-sm font-bold"><RetailerLogo name={q.retailer} />{q.retailer}</p>}
        </div>
      </div>

      {!q.eligible ? (
        <p className="mt-3 rounded-2xl bg-[#ff8a9a]/10 px-3 py-2.5 text-sm font-bold leading-relaxed text-[var(--text)]" role="alert">
          {q.reason === "no_verified_product" ? t("buy.blockNoProduct") : q.reason === "out_of_stock" ? t("buy.blockStock") : q.reason === "refurbished_only" ? t("buy.blockRefurbished") : q.reason === "delivery_unknown" ? t("buy.blockDelivery") : t("buy.blockNoOffers")}
        </p>
      ) : (
        <>
          <dl className="mt-3 grid gap-1.5 text-sm">
            <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("buy.price")}</dt><dd className="font-bold">{fmt(q.priceCents)}</dd></div>
            <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("chat.buyDelivery")}</dt><dd className="text-right font-bold">{q.deliveryCents == null ? t("buy.deliveryAtCheckout") : q.deliveryCents === 0 ? t("buy.deliveryFree") : fmt(q.deliveryCents)}{q.deliveryTime ? <span className="block text-xs font-medium text-[var(--dim)]">{q.deliveryTime}</span> : null}</dd></div>
            <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-1.5"><dt className="font-bold">{q.deliveryAtCheckout ? t("buy.totalPlusDelivery") : t("chat.buyTotal")}</dt><dd className="font-display text-lg font-black">{fmt(q.totalCents)}</dd></div>
          </dl>

          {/* Risk is warned about, never silently routed around: the
              cheapest pick stays the pick, the warning is loud, and
              the trusted offers below are the user's to switch to. */}
          {q.isRisky && (
            <div className="mt-3 rounded-2xl bg-[#ff8a9a]/15 px-3 py-2.5 ring-1 ring-[#ff8a9a]/40" role="alert">
              <p className="flex items-center gap-1.5 font-display text-sm font-extrabold"><CircleAlert className="h-4 w-4 shrink-0" aria-hidden /> {t("buy.riskTitle")}</p>
              <p className="mt-1 text-[13px] leading-relaxed">{t("buy.riskBody", { reasons: q.trustReasons.length > 0 ? q.trustReasons.join(" · ") : t("buy.riskFlag") })}</p>
            </div>
          )}
          {q.skippedCheaper && (
            <p className="mt-2 text-[13px] font-bold leading-relaxed text-[var(--dim)]" role="note">
              {t("buy.skippedCheaper", { retailer: q.skippedCheaper.retailer, total: fmt(q.skippedCheaper.totalCents), reason: t(q.skippedCheaper.reason === "out_of_stock" ? "buy.skipReasonStock" : q.skippedCheaper.reason === "refurbished" ? "buy.skipReasonRefurbished" : q.skippedCheaper.reason === "comparison_site" ? "buy.skipReasonComparison" : q.skippedCheaper.reason === "wrong_product" ? "buy.skipReasonProduct" : "buy.skipReasonPage") })}
            </p>
          )}
          {phase === "quote" && q.alternatives.length > 0 && (
            <div className="mt-3 grid gap-1.5">
              {q.alternatives.map((a) => (
                <button key={a.offerUrl} type="button" onClick={() => { setSelectedUrl(a.offerUrl); setErr(null); }} className="flex min-h-11 items-center justify-between gap-2 rounded-2xl bg-[var(--surface)] px-3 py-2 text-left ring-1 ring-[var(--border)] transition-transform active:scale-[0.98]">
                  <span className="flex min-w-0 items-center text-sm font-bold"><RetailerLogo name={a.retailer} /><span className="truncate">{t("buy.switchOffer", { retailer: a.retailer, total: fmt(a.totalCents) })}</span></span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${a.isRisky ? "bg-[#ff8a9a]/25 text-[var(--text)]" : "bg-[#cdf463] text-black"}`}>{a.isRisky ? t("buy.altRisky") : t("buy.trustedAlt")}</span>
                </button>
              ))}
            </div>
          )}

          <ol className="mt-3 grid gap-1.5" aria-label={t("buy.stepsAria")}>
            {steps.map((s, i) => (
              <li key={i} className={`flex items-center gap-2 text-[13px] font-bold ${s.state === "todo" ? "text-[var(--dim)]" : "text-[var(--text)]"}`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${s.state === "done" ? "bg-[#cdf463] text-black" : s.state === "current" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
                  {s.state === "done" ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
                </span>
                {s.label}
              </li>
            ))}
          </ol>

          {phase === "quote" && (
            <button type="button" className={`${btnPrimary} mt-3 w-full justify-center`} disabled={approveMut.isPending} onClick={onApprove}>
              <CreditCard className="h-4 w-4" aria-hidden /> {approveMut.isPending ? t("chat.buyWorking") : t("buy.approve")}
            </button>
          )}
          {phase === "pending" && (
            <div className="mt-3 rounded-2xl bg-[#cdf463]/20 px-3 py-3">
              <p className="flex items-center gap-2 font-display text-sm font-extrabold"><Clock className="h-4 w-4" aria-hidden /> {t("buy.pendingTitle")}</p>
              {/* The copy follows the REAL window.open result: blocked
                  → say it did NOT open and point at the button;
                  opened → say it opened; unknown (deal was already
                  pending when the card loaded) → neutral wording
                  that claims nothing about a tab. */}
              {popupBlocked ? (
                <p className="mt-1 text-[13px] font-bold leading-relaxed" role="alert">{t("buy.popupBlocked")}</p>
              ) : (
                <p className="mt-1 text-[13px] leading-relaxed">{t(pageOpened ? "buy.pendingOpened" : "buy.pendingBody", { retailer: q.retailer ?? "" })}</p>
              )}
              <div className="mt-2.5 flex flex-wrap gap-2">
                {q.checkoutUrl && (
                  <a href={q.checkoutUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--text)] px-4 text-sm font-bold text-[var(--bg)] transition-transform active:scale-95">
                    {t("buy.openCheckout")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                  </a>
                )}
                <button type="button" className={btnPrimary} disabled={confirmMut.isPending} onClick={() => { setErr(null); confirmMut.mutate(); }}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> {confirmMut.isPending ? t("chat.buyWorking") : t("buy.confirmPaid")}
                </button>
              </div>
            </div>
          )}
          {phase === "done" && (
            <div className="mt-3 rounded-2xl bg-[#cdf463]/25 px-3 py-3" role="status">
              <p className="flex items-center gap-2 font-display text-sm font-extrabold"><CheckCircle2 className="h-5 w-5 text-[#7cb518]" aria-hidden /> {t("chat.buyDoneTitle")}</p>
              <p className="mt-1 text-[13px] leading-relaxed">
                {filed
                  ? t("chat.buyDoneBody", { retailer: filed.retailer, total: fmt(filed.totalCents), date: fmtDate(filed.protectionUntil) })
                  : t("chat.buyFiled")}
              </p>
            </div>
          )}
        </>
      )}
      {err && <p className="mt-2 text-xs font-bold text-[var(--danger)]" role="alert">{err}</p>}
    </div>
  );
}

// ------------------------------------------- Negotiation approval (chat)
// A negotiation draft is NEVER sent on its own. The user reads the
// exact text, edits it if they like, and taps Approve & send; only
// then does the server log the approval and deliver through a
// connected marketplace API where one genuinely permits it —
// otherwise it says plainly that the message is ready to paste into
// the seller's own chat. Nothing binding happens without this tap.
function NegotiateSendActions({ negId, draft, msgId }: { negId: number; draft: string; msgId: number }) {
  useLang();
  const queryClient = useQueryClient();
  const [note, setNote] = useState<string | null>(null);
  const [approved, setApproved] = useState(false);
  const sendMut = useMutation({
    mutationFn: async () => {
      const el = document.getElementById(`chat-draft-${msgId}`) as HTMLTextAreaElement | null;
      const message = (el?.value ?? draft).trim();
      return api.sendNegotiationMessage({ negotiationId: negId, message: message || draft });
    },
    onSuccess: (r) => { setApproved(true); setNote(r.note); queryClient.invalidateQueries({ queryKey: ["negotiations"] }); queryClient.invalidateQueries({ queryKey: ["threads"] }); },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  if (approved) {
    return <p className="mt-2 rounded-2xl bg-[#cdf463]/25 px-3 py-2 text-sm text-[var(--text)]" role="status"><span className="font-bold">{t("chat.negApproved")}</span>{note ? ` ${note}` : ""}</p>;
  }
  return (
    <div className="mt-2">
      <button type="button" className={btnPrimary} disabled={sendMut.isPending} onClick={() => sendMut.mutate()}>
        <Send className="h-4 w-4" aria-hidden /> {sendMut.isPending ? t("chat.negSending") : t("chat.negApprove")}
      </button>
      <p className="mt-1.5 text-xs text-[var(--dim)]">{t("chat.negApproveHint")}</p>
      {note && <p className="mt-1 text-xs font-bold text-[var(--danger)]" role="alert">{note}</p>}
    </div>
  );
}

// ------------------------------------------------------- Live voice orb
// ChatGPT-style live voice: a full-screen dark stage with one glowing
// orb in the centre. Tap the orb button in the chat header and you
// just talk — the orb breathes with your voice while listening (real
// mic level through an analyser), swirls while Owlget thinks, and
// pulses while it speaks in its one AI voice (Cartesia → ElevenLabs →
// Gemini, never the device voice). Captions show what you said and
// what Owlget answered. Tap the orb mid-reply to interrupt; the mic
// reopens by itself when Owlget finishes. Mute and End live at the
// bottom, inside the safe area.
type LiveRecog = {
  lang: string; interimResults: boolean; continuous: boolean;
  start: () => void; stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type LiveState = "listening" | "thinking" | "speaking" | "muted" | "blocked";

function LiveVoiceOrb({ onClose, onUtterance, speaking, busy, latestReply, onInterrupt, voiceNote, voiceFailed, onRetryVoice, deal, steps, onOpenDeal }: {
  onClose: () => void;
  onUtterance: (text: string) => void;
  speaking: boolean;
  busy: boolean;
  latestReply: string;
  onInterrupt: () => void;
  // The chat's voice-failure note + retry, rendered INSIDE the orb:
  // the composer copy sits behind this z-70 stage, which is why a
  // failed reply used to be invisible as well as inaudible.
  voiceNote: string | null;
  voiceFailed: boolean;
  onRetryVoice: () => void;
  // The live deal context: the item being looked at right now, with
  // its real picture, retailer logos and prices, plus the pipeline
  // stage — the orb informs, it doesn't just glow.
  deal: Deal | null;
  // The pipeline steps, derived by the chat from REAL state only:
  // Searching/Comparing are ticked only when a search actually ran,
  // Negotiating appears only when a real negotiation record exists
  // for the deal, and a Pending payment step replaces "Ready to
  // approve" when the deal is actually pending payment.
  steps: { key: string; label: string; state: "done" | "current" | "todo" }[];
  onOpenDeal: () => void;
}) {
  useLang();
  const [liveState, setLiveState] = useState<LiveState>("listening");
  const [micAttempt, setMicAttempt] = useState(0);
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState("");
  const [youSaid, setYouSaid] = useState("");
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const closedRef = useRef(false);
  const mutedRef = useRef(false);
  const speakingRef = useRef(speaking);
  const busyRef = useRef(busy);
  const stateRef = useRef<LiveState>("listening");
  const recogRef = useRef<LiveRecog | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const levelRef = useRef(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechSeenRef = useRef(false);
  const silenceSinceRef = useRef(0);
  const discardRecRef = useRef(false);
  const restartTimerRef = useRef(0);
  // Speech-to-text failures used to loop silently forever (recorder
  // restarts, SR restarts, no message). They now count up: after
  // repeated failures the orb says so, stops hammering the mic, and
  // a tap on the orb retries. recStartRef gives the transcription
  // the REAL clip duration instead of a hardcoded 4 seconds.
  const sttFailsRef = useRef(0);
  const sttBlockedRef = useRef(false);
  const recStartRef = useRef(0);
  const sttFailed = () => {
    sttFailsRef.current += 1;
    if (sttFailsRef.current >= 2) {
      sttBlockedRef.current = true;
      setNote(t("live.sttError"));
    }
    return sttBlockedRef.current;
  };
  const srSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const setStateBoth = (s: LiveState) => { stateRef.current = s; setLiveState(s); };

  // ---- listening engines -------------------------------------------------
  const stopListening = () => {
    try { recogRef.current?.stop(); } catch { /* already stopped */ }
    recogRef.current = null;
    if (recRef.current && recRef.current.state !== "inactive") {
      discardRecRef.current = true;
      try { recRef.current.stop(); } catch { /* ignore */ }
    }
    recRef.current = null;
  };

  const submitUtterance = (text: string) => {
    const clean = text.trim();
    if (!clean || closedRef.current) return;
    stopListening();
    setCaption("");
    setYouSaid(clean);
    setStateBoth("thinking");
    onUtterance(clean);
  };

  const startRecorderTurn = () => {
    const stream = streamRef.current;
    if (!stream || closedRef.current || mutedRef.current || typeof MediaRecorder === "undefined") return;
    try {
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      speechSeenRef.current = false;
      silenceSinceRef.current = 0;
      discardRecRef.current = false;
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = async () => {
        recRef.current = null;
        if (discardRecRef.current || closedRef.current) return;
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size === 0 || !speechSeenRef.current) { if (!closedRef.current && !mutedRef.current && stateRef.current === "listening" && !sttBlockedRef.current) startRecorderTurn(); return; }
        setStateBoth("thinking");
        const durationSeconds = Math.max(1, Math.round((performance.now() - recStartRef.current) / 1000));
        try {
          const file = new File([blob], "voice.webm", { type: blob.type });
          const { dataBase64, mimeType } = await fileToBase64(file);
          const res = await api.transcribeAudio({ dataBase64, mimeType, durationSeconds });
          if (res.text) { sttFailsRef.current = 0; submitUtterance(res.text); return; }
          // Heard something but nothing came back: count it, and
          // after repeated misses say so instead of looping mutely.
          if (!closedRef.current && !mutedRef.current) { setStateBoth("listening"); if (!sttFailed()) startRecorderTurn(); }
        } catch {
          if (!closedRef.current && !mutedRef.current) { setStateBoth("listening"); if (!sttFailed()) startRecorderTurn(); }
        }
      };
      recRef.current = rec;
      recStartRef.current = performance.now();
      rec.start();
    } catch { /* recorder unavailable — SR path or nothing */ }
  };

  const startListening = () => {
    if (closedRef.current || mutedRef.current || speakingRef.current || busyRef.current || sttBlockedRef.current) return;
    setStateBoth("listening");
    if (srSupported) {
      try {
        const Ctor = (window as unknown as { SpeechRecognition?: new () => LiveRecog; webkitSpeechRecognition?: new () => LiveRecog }).SpeechRecognition
          ?? (window as unknown as { webkitSpeechRecognition?: new () => LiveRecog }).webkitSpeechRecognition;
        if (!Ctor) { startRecorderTurn(); return; }
        if (recogRef.current) return;
        const rec = new Ctor();
        rec.lang = localeOf(getLang());
        rec.interimResults = true;
        rec.continuous = true;
        rec.onresult = (e) => {
          let interim = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i]!;
            const transcript = r[0]?.transcript ?? "";
            if (r.isFinal) { if (transcript.trim()) { sttFailsRef.current = 0; submitUtterance(transcript); return; } }
            else interim += transcript;
          }
          if (interim) setCaption(interim);
        };
        rec.onerror = (ev) => {
          recogRef.current = null;
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            // ONE source of truth for the orb's state: a denied mic
            // is the "blocked" state (with the Retry mic button
            // below) — never "Listening", which is what the header
            // used to claim while the mic was dead.
            sttBlockedRef.current = true;
            setStateBoth("blocked");
            setNote(t("chat.vn.blocked"));
            return;
          }
          // Transient errors reopen via onend — but not forever and
          // never silently: repeated failures surface the honest
          // note and stop the restart loop until the user taps.
          if (ev.error !== "no-speech" && ev.error !== "aborted") sttFailed();
        };
        rec.onend = () => {
          recogRef.current = null;
          if (!closedRef.current && !mutedRef.current && !speakingRef.current && !busyRef.current && !sttBlockedRef.current && stateRef.current === "listening") {
            window.clearTimeout(restartTimerRef.current);
            restartTimerRef.current = window.setTimeout(() => startListening(), 250);
          }
        };
        recogRef.current = rec;
        rec.start();
      } catch {
        startRecorderTurn();
      }
    } else {
      startRecorderTurn();
    }
  };
  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;

  // ---- mic level + voice activity (drives the orb + Whisper VAD) --------
  // Re-runs whenever micAttempt changes — that is the Retry mic path:
  // it re-asks for the microphone instead of leaving the orb stuck.
  useEffect(() => {
    let cancelled = false;
    let lastPaint = 0;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (cancelled) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        streamRef.current = stream;
        // Mic granted (again): leave the blocked state and listen.
        if (stateRef.current === "blocked") {
          sttBlockedRef.current = false;
          setNote(null);
          setStateBoth("listening");
          startListeningRef.current();
        }
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        const ctxAudio = new AC();
        const analyser = ctxAudio.createAnalyser();
        analyser.fftSize = 512;
        ctxAudio.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          rafRef.current = requestAnimationFrame(loop);
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) { const v = (data[i]! - 128) / 128; sum += v * v; }
          const rms = Math.min(1, Math.sqrt(sum / data.length) * 3.2);
          levelRef.current = rms;
          // Whisper-turn VAD: once speech is heard, ~0.9s of silence
          // ends the turn and sends it for transcription.
          if (!srSupported && recRef.current && stateRef.current === "listening") {
            if (rms > 0.09) { speechSeenRef.current = true; silenceSinceRef.current = 0; }
            else if (speechSeenRef.current) {
              if (!silenceSinceRef.current) silenceSinceRef.current = performance.now();
              else if (performance.now() - silenceSinceRef.current > 900) {
                const rec = recRef.current;
                if (rec && rec.state !== "inactive") { discardRecRef.current = false; try { rec.stop(); } catch { /* ignore */ } }
              }
            }
          }
          const now = performance.now();
          if (now - lastPaint > 70) { lastPaint = now; setLevel(rms); }
        };
        loop();
      } catch {
        // Mic denied/blocked: the state IS "blocked" (never
        // "Listening"), the note says why, and the Retry mic button
        // in the orb re-runs this effect via micAttempt.
        if (!cancelled) {
          sttBlockedRef.current = true;
          setStateBoth("blocked");
          setNote(t("chat.vn.blocked"));
        }
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micAttempt]);

  // ---- conversation loop: listen → think → speak → listen again ---------
  useEffect(() => { speakingRef.current = speaking; busyRef.current = busy; }, [speaking, busy]);
  useEffect(() => {
    if (speaking) {
      stopListening();
      setStateBoth("speaking");
      setCaption("");
    } else if (!busy && stateRef.current !== "listening" && stateRef.current !== "muted") {
      startListeningRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speaking, busy]);
  useEffect(() => {
    startListeningRef.current();
    return () => {
      closedRef.current = true;
      window.clearTimeout(restartTimerRef.current);
      stopListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) {
      stopListening();
      setStateBoth("muted");
    } else {
      setStateBoth("listening");
      startListeningRef.current();
    }
  };

  const endSession = () => {
    closedRef.current = true;
    stopListening();
    onInterrupt();
    onClose();
  };

  // Retry mic (blocked state): clear the block, re-ask for the
  // microphone (the mic effect re-runs on micAttempt) and listen
  // again — the recovery lives INSIDE the orb, where the failure is.
  const retryMic = () => {
    unlockVoiceAudio();
    sttBlockedRef.current = false;
    sttFailsRef.current = 0;
    setNote(null);
    setStateBoth("listening");
    setMicAttempt((n) => n + 1);
    startListeningRef.current();
  };

  const orbScale = liveState === "listening" ? 1 + level * 0.22 : 1;
  const stateLabel = liveState === "listening" ? t("live.listening") : liveState === "thinking" ? t("live.thinking") : liveState === "speaking" ? t("live.speaking") : liveState === "blocked" ? t("live.blocked") : t("live.muted");
  const replyCaption = stripUserEcho(latestReply, youSaid);
  // The informative card: the item under discussion, from the real
  // deal — its genuine photo when Owlget has one for the product
  // family, the exact product title, and the top offers with their
  // retailer logos and single-source totals. The card headlines the
  // server's ONE flagged best offer when it is a real product page;
  // otherwise the first headline-ELIGIBLE real product offer (never
  // out of stock, never unasked refurbished/used — the same single
  // derivation as every other surface): a deal with no eligible
  // real product to show gets no item card at all — never a
  // dressed-up search query, a category page, or an ineligible
  // first row wearing the product's name.
  const leadOffer = (() => {
    if (!deal) return null;
    const best = clientBestOffer(deal.offers, deal.query);
    if (best && best.urlKind === "product" && (best.title?.trim().length ?? 0) > 0) return best;
    const allowRefurb = clientWantsRefurbished(deal.query);
    return deal.offers.find((o) => o.urlKind === "product" && (o.title?.trim().length ?? 0) > 0 && !!o.imageUrl && clientHeadlineEligible(o, allowRefurb)) ?? null;
  })();
  const photo = leadOffer?.imageUrl ? { img: leadOffer.imageUrl, altKey: "prod.earbudsAlt" } : leadOffer ? deckPhoto(leadOffer.title ?? deal!.query) ?? deckPhoto(deal!.query) : null;
  const stageSteps = steps;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[var(--bg)] text-[var(--text)]" role="dialog" aria-modal="true" aria-label={t("live.title")}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 45% at 50% 38%, rgba(124,92,214,0.28), transparent 70%), radial-gradient(45% 35% at 50% 85%, rgba(205,244,99,0.10), transparent 70%)" }} />
      <div className="relative flex items-center justify-between px-4 pt-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-bold ring-1 ring-[var(--border)]">
          <span className={`h-2 w-2 rounded-full ${liveState === "muted" || liveState === "blocked" ? "bg-[#ff8a9a]" : "bg-[#cdf463] animate-pulse"}`} aria-hidden />
          {stateLabel}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--dim)]"><OwlMark size={16} beak="#cdf463" /> {t("live.title")}</span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-6">
        <div className="relative flex items-center justify-center">
          <div aria-hidden className={`absolute h-72 w-72 rounded-full bg-[#7c5cd6]/30 blur-3xl transition-transform duration-150 ${liveState === "speaking" ? "live-orb-glow" : ""}`} style={{ transform: `scale(${1 + level * 0.35})` }} />
          <div aria-hidden className={`absolute h-56 w-56 rounded-full bg-[#cdf463]/15 blur-2xl ${liveState === "thinking" ? "live-orb-breathe" : ""}`} />
          <button
            type="button"
            onClick={() => {
              unlockVoiceAudio();
              if (stateRef.current === "blocked") { retryMic(); return; }
              if (sttBlockedRef.current) {
                // Tap to retry after an honest STT failure: clear the
                // block + note and listen again.
                sttBlockedRef.current = false;
                sttFailsRef.current = 0;
                setNote(null);
                setStateBoth("listening");
                startListeningRef.current();
                return;
              }
              if (speaking) { onInterrupt(); startListeningRef.current(); }
            }}
            aria-label={speaking ? t("live.interrupt") : t("live.title")}
            className="relative h-44 w-44 rounded-full shadow-[0_30px_80px_rgba(124,92,214,0.45)] ring-1 ring-white/25 transition-transform duration-150 sm:h-52 sm:w-52"
            style={{
              transform: `scale(${orbScale})`,
              background: "radial-gradient(circle at 32% 28%, #fdf6ec 0%, #ffb59d 26%, #ff7a59 45%, #7c5cd6 78%, #3d2320 115%)",
            }}
          >
            <span aria-hidden className={`absolute inset-0 rounded-full ${liveState === "thinking" ? "live-orb-spin" : ""}`} style={{ background: "conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.35) 40deg, transparent 90deg, rgba(205,244,99,0.30) 200deg, transparent 260deg)" }} />
            <span aria-hidden className={`absolute inset-[13%] rounded-full bg-[#150e18]/25 backdrop-blur-[2px] ${liveState === "speaking" ? "live-orb-speak" : ""}`} />
            <span className="absolute inset-0 flex items-center justify-center">
              <OwlMark size={64} beak="#cdf463" />
            </span>
          </button>
        </div>
        <p className="mt-8 text-center font-display text-xl font-extrabold" aria-live="polite">{stateLabel}</p>
        <p className="mt-1 text-center text-sm text-[var(--dim)]">{speaking ? t("live.tapInterrupt") : liveState === "listening" ? t("live.justTalk") : ""}</p>

        {/* Waveform: while listening the bars ride the REAL mic
            level; while speaking they run the speaking animation;
            while thinking they sit low. The orb's motion language,
            made visible under the orb itself. */}
        <div className="mt-4 flex h-7 items-center gap-1.5" aria-hidden>
          {[0.55, 0.85, 1, 0.7, 0.9, 0.6, 0.8].map((w, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-full bg-[#cdf463] ${liveState === "speaking" ? "live-wave-bar" : ""}`}
              style={{
                height: "100%",
                transform: liveState === "listening" ? `scaleY(${Math.max(0.12, Math.min(1, level * 1.6 * w + 0.08))})` : liveState === "speaking" ? undefined : "scaleY(0.18)",
                opacity: liveState === "muted" || liveState === "blocked" ? 0.3 : 0.9,
                ...(liveState === "speaking" ? { animationDelay: `${i * 110}ms` } : {}),
              }}
            />
          ))}
        </div>

        <div className="mt-6 w-full max-w-md space-y-2 text-center" aria-live="polite">
          {(caption || youSaid) && (
            <p className="rounded-3xl bg-[var(--surface-2)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--text)] ring-1 ring-[var(--border)]">
              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-widest text-[#7cb518]">{t("live.you")}</span>
              {caption || youSaid}
            </p>
          )}
          {replyCaption && liveState !== "listening" && (
            <p className="rounded-3xl bg-[var(--surface-2)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--text)] ring-1 ring-[var(--border)]">
              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-widest text-[var(--accent)]">Owlget</span>
              {replyCaption.length > 220 ? `${replyCaption.slice(0, 220)}…` : replyCaption}
            </p>
          )}
          {note && <p className="text-sm font-bold text-[#ff8a9a]" role="alert">{note}</p>}
          {liveState === "blocked" && (
            <button type="button" onClick={retryMic} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#cdf463] px-5 font-display text-sm font-extrabold text-black transition-transform active:scale-95">
              <RefreshCw className="h-4 w-4" aria-hidden /> {t("live.retryMic")}
            </button>
          )}
          {voiceNote && (
            <div className="rounded-3xl bg-[#ff8a9a]/10 px-4 py-3 ring-1 ring-[#ff8a9a]/35">
              <p className="text-sm font-bold leading-relaxed text-[var(--text)]" role="alert">{voiceNote}</p>
              {voiceFailed && (
                <button type="button" onClick={onRetryVoice} className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#cdf463] px-4 text-sm font-extrabold text-black transition-transform active:scale-95">
                  <RefreshCw className="h-4 w-4" aria-hidden /> {t("voice.retry")}
                </button>
              )}
            </div>
          )}
        </div>

        {deal && leadOffer && (
          <button type="button" onClick={onOpenDeal} aria-label={t("live.openDeal")} className="msg-in mt-5 w-full max-w-md rounded-[24px] bg-[var(--surface-2)] p-3.5 text-left ring-1 ring-[var(--border)] transition-transform active:scale-[0.98]">
            <span className="flex items-center gap-3">
              {photo ? (
                <img src={photo.img} alt={t(photo.altKey)} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#cdf463] text-black"><OwlMark size={26} beak="#3d2320" /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[15px] font-extrabold leading-snug text-[var(--text)]">{leadOffer.title}</span>
                <span className="mt-0.5 block text-xs font-bold text-[#7cb518]">{t("live.from", { retailer: leadOffer.retailer })} · {fmt(leadOffer.totalCents || leadOffer.priceCents)}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
            </span>
            {stageSteps.length > 0 && (
              <span className="mt-3 flex flex-wrap items-center gap-1.5" aria-label={t("live.stepsAria")}>
                {stageSteps.map((s) => {
                  // Each step carries its OWN state from the chat's
                  // real-state derivation — no positional rule, so a
                  // step can never show done for work that never
                  // happened (the old linear index ticked
                  // "Negotiating" whenever the deal was ready, even
                  // with no negotiation in existence).
                  const done = s.state === "done";
                  const current = s.state === "current";
                  return (
                    <span key={s.key} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${current ? "bg-[#cdf463] text-black" : done ? "bg-[#cdf463]/25 text-[var(--text)]" : "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
                      {done ? <Check className="h-3 w-3" aria-hidden /> : current ? <span className="h-2 w-2 animate-pulse rounded-full bg-black/60" aria-hidden /> : null}
                      {s.label}
                    </span>
                  );
                })}
              </span>
            )}
            <span className="mt-3 grid gap-1.5">
              {deal.offers.slice(0, 3).map((o, i) => (
                <span key={`${o.retailer}-${i}`} className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--surface)] px-3 py-1.5">
                  <span className="flex min-w-0 items-center text-sm font-bold text-[var(--text)]"><RetailerLogo name={o.retailer} /><span className="truncate">{o.retailer}</span>{o.isBestPrice && <span className="ml-2 shrink-0 rounded-full bg-[#cdf463] px-2 py-0.5 text-[10px] font-extrabold text-black">{t("chat.cheapest")}</span>}{o.stock === "out" && <span className="ml-2 shrink-0 rounded-full bg-[#fecaca] px-2 py-0.5 text-[10px] font-extrabold text-black">{t("offer.outStock")}</span>}{(!o.stock || o.stock === "unknown") && <span className="ml-2 shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-bold text-[var(--dim)]">{t("offer.stockUnknown")}</span>}</span>
                  <span className="shrink-0 font-display text-sm font-extrabold text-[var(--text)]">{fmt(o.totalCents || o.priceCents)}</span>
                </span>
              ))}
            </span>
          </button>
        )}
      </div>

      <div className="relative flex items-center justify-center gap-5 px-6 pb-safe pt-2" style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}>
        {/* No mute button while the mic is BLOCKED: there is no live
            microphone to mute, and showing one next to "Microphone
            blocked" contradicted the state (the Retry mic button in
            the orb body is the one control that applies). An inert
            spacer keeps the End button centred. */}
        {liveState === "blocked" ? (
          <span className="flex h-14 w-14" aria-hidden />
        ) : (
          <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? t("live.unmute") : t("live.mute")} className={`flex h-14 w-14 items-center justify-center rounded-full ring-1 transition-transform active:scale-95 ${muted ? "bg-[#ff8a9a] text-black ring-transparent" : "bg-[var(--surface-2)] text-[var(--text)] ring-[var(--border)]"}`}>
            {muted ? <MicOff className="h-6 w-6" aria-hidden /> : <Mic className="h-6 w-6" aria-hidden />}
          </button>
        )}
        <button type="button" onClick={endSession} aria-label={t("live.end")} className="flex h-14 min-w-32 items-center justify-center gap-2 rounded-full bg-[#e5484d] px-6 font-display text-base font-extrabold text-white shadow-lg transition-transform active:scale-95">
          <X className="h-5 w-5" aria-hidden /> {t("live.end")}
        </button>
        <span className="flex h-14 w-14 items-center justify-center" aria-hidden>
          <Captions className="h-6 w-6 text-[#7cb518]" />
        </span>
      </div>
    </div>
  );
}

function ChatView({ seed, go, prefs, onPrefs, displayName, avatar, avatarColor, customUrl }: { seed: { text: string; nonce: number }; go: (t: Tab) => void; prefs: VoicePrefs; onPrefs: (p: VoicePrefs) => void; displayName: string; avatar: string; avatarColor: string; customUrl: string | null }) {
  const queryClient = useQueryClient();
  useLang();
  const greeting = t("chat.greeting", { name: displayName });
  const [messages, setMessages] = useState<ChatMsg[]>(() => {
    // Chat history on this device is OPTIONAL storage (consent
    // choice): with "Essential only" the chat always starts fresh.
    if (!optionalStorageAllowed()) return [{ id: 0, role: "assistant", text: greeting }];
    try {
      const raw = window.localStorage.getItem("modo-chat-v1");
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMsg[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((m) => m && typeof m.text === "string" && (m.role === "user" || m.role === "assistant")).slice(-50);
        }
      }
    } catch { /* private mode / corrupt copy — start fresh */ }
    return [{ id: 0, role: "assistant", text: greeting }];
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const voiceOn = prefs.voiceOn;
  const [speaking, setSpeaking] = useState(false);
  const [preparingVoice, setPreparingVoice] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [voiceFailedText, setVoiceFailedText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const idRef = useRef(1);
  const restoredScroll = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const lastSeed = useRef(0);
  // The user's most recent message — the voice must never read it
  // back (see stripUserEcho). Live voice mode: while the orb session
  // is open, replies are always spoken (that is the point of the
  // mode), still only Owlget's own words.
  const lastUserRef = useRef("");
  const [liveOn, setLiveOn] = useState(false);
  const liveRef = useRef(false);
  // Utterances are NEVER dropped: send() used to `return` silently
  // while busy, which ate orb utterances that landed mid-reply. They
  // queue here and run in order the moment the current reply ends.
  const busyRef = useRef(false);
  const queuedRef = useRef<string[]>([]);
  useEffect(() => { liveRef.current = liveOn; if (!liveOn) stopSmartSpeech(); }, [liveOn]);

  const latestReply = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]!;
      if (m.role === "assistant") return m.text;
    }
    return "";
  }, [messages]);

  // What the live orb shows while it works: the newest real deal in
  // this chat (its picture, retailers and prices) and the stage the
  // current request has reached — Searching → Comparing →
  // Negotiating → Ready to approve. Derived only from real chat
  // state; nothing is staged for the orb.
  // A deal only counts as the orb's item when it carries at least
  // one REAL product offer (verified product page + exact title) —
  // the same gate the orb card itself applies, enforced here too so
  // a search-link-only report never becomes "the item" anywhere.
  const dealHasRealProduct = (d: Deal) => d.offers.some((o) => o.urlKind === "product" && (o.title?.trim().length ?? 0) > 0);
  const orbDealFromChat = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]!;
      if (m.deal && m.deal.offers.length > 0 && dealHasRealProduct(m.deal)) return m.deal;
    }
    return null;
  }, [messages]);
  // The orb's item card must ALWAYS show the last real search — even
  // after a new chat or a reload wiped the message list — so the
  // newest deal is persisted on this device and read back as the
  // fallback. Only real searched deals are ever stored; nothing is
  // staged for the orb.
  const [storedDeal, setStoredDeal] = useState<Deal | null>(() => {
    if (!optionalStorageAllowed()) return null;
    try {
      const raw = window.localStorage.getItem("modo-last-deal-v1");
      if (raw) {
        const d = JSON.parse(raw) as Deal;
        if (d && Array.isArray(d.offers) && d.offers.length > 0 && dealHasRealProduct(d)) return d;
      }
    } catch { /* private mode / corrupt copy — no card until a search runs */ }
    return null;
  });
  useEffect(() => {
    if (!orbDealFromChat) return;
    setStoredDeal(orbDealFromChat);
    try {
      if (optionalStorageAllowed()) {
        window.localStorage.setItem("modo-last-deal-v1", JSON.stringify({ ...orbDealFromChat, offers: orbDealFromChat.offers.slice(0, 8) }));
      }
    } catch { /* storage full/blocked — the in-chat card still works */ }
  }, [orbDealFromChat]);
  const orbDeal = orbDealFromChat ?? storedDeal;
  // Real negotiation records, for the orb's Negotiating step: the
  // step exists ONLY when a negotiation row exists for this deal
  // (server-side record linked to the deal, or a negotiation draft
  // the server created in this chat). No record → no step at all,
  // never a ticked "Negotiating" for work that never happened.
  const negsQ = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  const orbSteps = useMemo<{ key: string; label: string; state: "done" | "current" | "todo" }[]>(() => {
    const deal = orbDeal;
    if (!deal && !busy) return [];
    const hasNeg = !!deal && (
      (negsQ.data?.negotiations ?? []).some((n) => n.dealRequestId === deal.id) ||
      messages.some((m) => m.negId != null && m.deal?.id === deal.id)
    );
    const pending = deal?.status === "approved";
    const bought = deal?.status === "bought";
    const steps: { key: string; label: string; state: "done" | "current" | "todo" }[] = [
      // Searching/Comparing tick ONLY because a search actually ran
      // and returned this deal — while a search is in flight and no
      // deal exists yet, Searching is the current step, nothing more.
      { key: "searching", label: t("live.stepSearch"), state: deal ? "done" : "current" },
      { key: "comparing", label: t("live.stepCompare"), state: deal ? "done" : "todo" },
    ];
    if (hasNeg) steps.push({ key: "negotiating", label: t("live.stepNegotiate"), state: pending || bought ? "done" : "current" });
    if (pending) {
      // The deal IS pending payment — the orb says exactly that
      // instead of "Ready to approve".
      steps.push({ key: "pending", label: t("live.stepPending"), state: "current" });
    } else if (deal) {
      steps.push({ key: "ready", label: t("live.stepReady"), state: bought ? "done" : "current" });
    }
    return steps;
  }, [orbDeal, busy, messages, negsQ.data]);

  // Continue ids after any restored history, persist every change, and
  // restore the scroll position once after a reload/remount.
  useEffect(() => {
    const maxId = messages.reduce((mx, m) => Math.max(mx, m.id), 0);
    if (idRef.current <= maxId) idRef.current = maxId + 1;
    try {
      const slim = messages.slice(-50).map((m) => ({ ...m, deal: m.deal ? { ...m.deal, offers: m.deal.offers.slice(0, 8) } : undefined }));
      const json = JSON.stringify(slim);
      if (json.length < 700_000 && optionalStorageAllowed()) window.localStorage.setItem("modo-chat-v1", json);
    } catch { /* storage full/blocked — chat still works in memory */ }
    if (!restoredScroll.current && listRef.current) {
      restoredScroll.current = true;
      try {
        const pos = Number(window.sessionStorage.getItem("modo-chat-scroll") ?? "");
        if (Number.isFinite(pos) && pos > 0) listRef.current.scrollTop = pos;
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  function speak(text: string) {
    if (!voiceOn && !liveRef.current) return;
    // Only Owlget's own words are ever spoken: any sentence that
    // reads the user's typing back is stripped first, and if the
    // whole reply was an echo, Owlget stays silent for it.
    const clean = stripUserEcho(text, lastUserRef.current);
    if (!clean) return;
    setSpeaking(true);
    setPreparingVoice(false);
    setVoiceFailedText(null);
    // speakSmart starts with a tiny first chunk and prefetches the
    // next chunks while it plays; text is never delayed waiting for
    // the full reply's audio. On any failure Owlget stays silent
    // (never the device voice) and offers a retry for this reply.
    void speakSmart(
      clean,
      prefs,
      () => { setSpeaking(false); setPreparingVoice(false); },
      (note) => { setVoiceNote(note); setVoiceFailedText(clean); },
      () => setPreparingVoice(true),
    );
  }
  function retryVoice() {
    if (!voiceFailedText) return;
    const text = voiceFailedText;
    setVoiceNote(null);
    setVoiceFailedText(null);
    setSpeaking(true);
    void speakSmart(
      text,
      prefs,
      () => { setSpeaking(false); setPreparingVoice(false); },
      (note) => { setVoiceNote(note); setVoiceFailedText(text); },
      () => setPreparingVoice(true),
    );
  }
  function newChat() {
    stopSpeaking();
    // A new conversation gets a new voice session: the server-side
    // voice lock (one provider + one voice ID) starts fresh here.
    resetVoiceSession();
    idRef.current = 1;
    try { window.localStorage.removeItem("modo-chat-v1"); } catch { /* ignore */ }
    setMessages([{ id: 0, role: "assistant", text: greeting }]);
    setInput("");
  }
  function stopSpeaking() {
    stopSmartSpeech();
    setSpeaking(false);
    setPreparingVoice(false);
  }

  function push(role: "user" | "assistant", text: string, extra?: Partial<ChatMsg>): ChatMsg {
    const msg: ChatMsg = { id: idRef.current++, role, text, ...extra };
    setMessages((m) => [...m, msg]);
    // User messages are NEVER spoken — only assistant replies are,
    // and speak() strips any echo of this text out of them first.
    if (role === "user") lastUserRef.current = text;
    if (role === "assistant") speak(text);
    return msg;
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (seed.nonce > 0 && seed.nonce !== lastSeed.current) {
      lastSeed.current = seed.nonce;
      if (seed.text.trim()) void send(seed.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed.nonce]);

  async function answerDataQuestion(topic: string | null): Promise<string> {
    try {
      if (topic === "warranties" || topic === "owned") {
        const { items } = await api.listOwned({});
        if (items.length === 0) return t("chat.ans.libEmpty");
        if (topic === "owned") {
          const list = items.slice(0, 5).map((i) => `${i.name} (${fmt(i.pricePaidCents)})`).join(", ");
          return items.length === 1
            ? t("chat.ans.ownOne", { list })
            : t("chat.ans.ownMany", { n: String(items.length), list });
        }
        const withW = items.filter((i) => i.warrantyEndDate).sort((a, b) => (a.warrantyEndDate ?? "").localeCompare(b.warrantyEndDate ?? ""));
        if (withW.length === 0) return t("chat.ans.noWarranty");
        const next = withW[0]!;
        return `${t("chat.ans.soonest", { name: next.name, date: fmtDate(next.warrantyEndDate), label: dueLabel(next.warrantyEndDate!).toLowerCase() })} ${withW.length > 1 ? t("chat.ans.warrantiesTotal", { n: String(withW.length) }) : ""}`.trim();
      }
      if (topic === "money" || topic === "savings") {
        // Money questions answer with what Owlget actually saved the
        // user (deals, negotiations, price protection, resale) — the
        // generic budget/subscription tracking was removed.
        const d = await api.getDashboard({});
        return t("chat.ans.savings", { amount: fmt(d.totalSavedCents), deals: d.boughtDealCount > 1 ? t("chat.ans.savingsDeals", { n: String(d.boughtDealCount) }) : d.boughtDealCount === 1 ? t("chat.ans.savingsDealOne") : "" });
      }
      if (topic === "reminders") {
        const { reminders } = await api.listReminders({});
        if (reminders.length === 0) return t("chat.ans.remEmpty");
        const top = reminders.slice(0, 3).map((r) => `${r.title} — ${fmtDate(r.dueDate)} (${dueLabel(r.dueDate).toLowerCase()})`).join("; ");
        return t("chat.ans.remTop", { list: top });
      }
      if (topic === "wishlist") {
        const { items } = await api.listWishlist({});
        if (items.length === 0) return t("chat.ans.wishEmpty");
        const at = items.filter((i) => i.targetPriceCents != null && i.currentPriceCents != null && i.currentPriceCents <= i.targetPriceCents);
        const atPart = at.length > 1 ? t("chat.ans.wishAt", { n: String(at.length) }) : at.length === 1 ? t("chat.ans.wishAtOne") : "";
        return items.length === 1 ? t("chat.ans.wishOne", { at: atPart }) : t("chat.ans.wishMany", { n: String(items.length), at: atPart });
      }
    } catch {
      return t("chat.ans.dataError");
    }
    return t("chat.ans.dataHelp");
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setInput("");
    if (busyRef.current) { queuedRef.current.push(text); return; }
    await runSend(text);
  }

  // The "Find a product" chip names NO product — tapping it must ask
  // WHICH product, never run a search for a thing called "a product"
  // (the live failure). It answers locally (no round trip, no fake
  // user message in the transcript) and puts the cursor in the input
  // so the user can simply type the product. The server carries the
  // same guard for the words typed or spoken.
  function askWhichProduct() {
    push("assistant", t("chat.askWhich"));
    try { document.getElementById("chat-input")?.focus(); } catch { /* input not mounted */ }
  }

  async function runSend(text: string) {
    busyRef.current = true;
    push("user", text);
    setBusy(true);
    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));
      const plan = await api.modoChat({ message: text, history, language: localeOf(getLang()) });
      if (plan.intent === "car_search" && plan.product) {
        push("assistant", plan.reply || t("car.chat.searching", { product: plan.product }));
        // "Make Model" → the car search's structured fields. Two-word
        // makes (Land Rover, Mercedes-Benz, Alfa Romeo) stay together.
        const words = plan.product.trim().split(/\s+/);
        const twoWordMakes = ["land rover", "mercedes benz", "mercedes-benz", "alfa romeo"];
        let make = words[0]!;
        let model = words.slice(1).join(" ");
        if (words.length > 2 && twoWordMakes.includes(words.slice(0, 2).join(" ").toLowerCase())) {
          make = words.slice(0, 2).join(" ");
          model = words.slice(2).join(" ");
        }
        const { deal } = await api.runCarSearch({
          make,
          model,
          language: localeOf(getLang()),
          ...(plan.budgetCents != null ? { budgetCents: plan.budgetCents } : {}),
        });
        queryClient.invalidateQueries();
        const chatBest = clientBestOffer(deal.offers, deal.query);
        push(
          "assistant",
          chatBest && deal.bestPriceCents != null
            ? `${deal.verdict} ${t("chat.ans.foundTail", { price: fmt(deal.bestPriceCents), retailer: chatBest.retailer })}`
            : deal.verdict,
          { deal },
        );
      } else if (plan.intent === "deal_search" && plan.product) {
        push("assistant", plan.reply || t("chat.ans.searching", { product: plan.product }));
        const { deal } = await api.runDealSearch({
          query: plan.product,
          language: localeOf(getLang()),
          forceFresh: true,
          ...(plan.paymentMode ? { paymentMode: plan.paymentMode } : {}),
          ...(plan.budgetCents != null ? { budgetCents: plan.budgetCents } : {}),
        });
        queryClient.invalidateQueries();
        const chatBest = clientBestOffer(deal.offers, deal.query);
        push(
          "assistant",
          chatBest && deal.bestPriceCents != null
            ? `${deal.verdict} ${t("chat.ans.foundTail", { price: fmt(deal.bestPriceCents), retailer: chatBest.retailer })}`
            : deal.verdict,
          { deal },
        );
      } else if (plan.intent === "wishlist_add" && plan.product) {
        await api.addWishlistItem({
          name: plan.product,
          category: "Other",
          ...(plan.budgetCents != null ? { targetPriceCents: plan.budgetCents } : {}),
        });
        queryClient.invalidateQueries();
        push("assistant", t("chat.ans.tracked", { product: plan.product, budget: plan.budgetCents != null ? t("chat.ans.trackedBudget", { amount: fmt(plan.budgetCents) }) : "" }));
      } else if (plan.intent === "negotiate") {
        const wanted = (plan.product ?? "").trim().toLowerCase();
        // "Negotiate with the seller about my order": an owned item
        // (a real order in the library) wins over deal reports — the
        // negotiation is then about that order, with its seller.
        const { items: ownedItems } = await api.listOwned({});
        const orderItem = wanted
          ? ownedItems.find((i) => i.name.toLowerCase().includes(wanted) || wanted.includes(i.name.toLowerCase()))
          : undefined;
        if (orderItem) {
          // Negotiating works only with a marketplace seller who can
          // chat back — an owned item bought from a shop has no seller
          // to haggle with, so say so instead of faking a pack.
          if (!orderItem.retailer || !MARKETPLACE_RE.test(orderItem.retailer)) {
            push("assistant", t("chat.ans.negMarketplaceOnly"));
          } else {
            const { negotiation: pack } = await api.createNegotiation({
              productName: orderItem.name,
              retailer: orderItem.retailer,
              ...(plan.budgetCents != null ? { targetPriceCents: plan.budgetCents } : {}),
            });
            queryClient.invalidateQueries();
            const opener = pack.log.find((l) => l.kind === "draft_opener");
            push(
              "assistant",
              t("chat.ans.negOrder", {
                name: orderItem.name,
                retailer: pack.retailer,
                opening: pack.openingCents != null ? fmt(pack.openingCents) : "—",
              }),
              opener ? { draft: opener.text, negId: pack.id } : undefined,
            );
          }
        } else {
          const { deals } = await api.listDealRequests({ limit: 10 });
          // Negotiate ONLY where a seller can chat back: a deal counts
          // as a target only when one of its offers is a seller-chat
          // marketplace (eBay, Kleinanzeigen, Alibaba, AliExpress,
          // Vinted, …). Shops and comparison sites never get a pack.
          // The marketplace offer must also be headline-eligible
          // (same single rule: not out of stock, not unasked
          // refurbished/used) — an ineligible first marketplace row
          // never becomes the negotiation target.
          const eligibleMkt = (d: (typeof deals)[number]) => {
            const allowRefurb = clientWantsRefurbished(d.query);
            return d.offers.filter((o) => MARKETPLACE_RE.test(o.retailer) && clientHeadlineEligible(o, allowRefurb));
          };
          const hasMkt = (d: (typeof deals)[number]) => eligibleMkt(d).length > 0;
          const target =
            deals.find((d) => d.offers.length > 0 && wanted && d.query.toLowerCase().includes(wanted) && hasMkt(d)) ??
            deals.find((d) => d.offers.length > 0 && hasMkt(d));
          if (!target) {
            push("assistant", deals.length > 0 ? t("chat.ans.negMarketplaceOnly") : t("chat.ans.negNone"));
          } else {
            const mktOffers = eligibleMkt(target);
            const bestOffer = clientBestOffer(mktOffers, target.query) ?? mktOffers[0]!;
            const { negotiation: pack } = await api.createNegotiation({
              productName: target.query,
              retailer: bestOffer.retailer,
              dealRequestId: target.id,
              ...(plan.budgetCents != null ? { targetPriceCents: plan.budgetCents } : target.budgetCents != null ? { targetPriceCents: target.budgetCents } : {}),
            });
            queryClient.invalidateQueries();
            const opener = pack.log.find((l) => l.kind === "draft_opener");
            push(
              "assistant",
              t("chat.ans.negPack", {
                retailer: pack.retailer,
                opening: pack.openingCents != null ? fmt(pack.openingCents) : "—",
                landing: pack.landingLowCents != null && pack.landingHighCents != null ? `${fmt(pack.landingLowCents)} – ${fmt(pack.landingHighCents)}` : "—",
                best: pack.bestVerifiedCents != null ? fmt(pack.bestVerifiedCents) : "—",
              }),
              opener ? { draft: opener.text, negId: pack.id } : undefined,
            );
          }
        }
      } else if (plan.intent === "protect") {
        const { items } = await api.listOwned({});
        const wanted = (plan.product ?? "").trim().toLowerCase();
        const item =
          items.find((i) => wanted && i.name.toLowerCase().includes(wanted)) ??
          items.find((i) => i.protectionStatus === "watching" || i.protectionStatus === "drop_found") ??
          items[0];
        if (!item) {
          push("assistant", t("chat.ans.protectNone"));
        } else if (item.protectionStatus === "none") {
          await api.setProtectionState({ ownedId: item.id, state: "watching", windowDays: 30 });
          queryClient.invalidateQueries();
          push("assistant", t("chat.ans.protectStarted", { name: item.name }));
        } else {
          const r = await api.checkPriceProtection({ ownedId: item.id });
          queryClient.invalidateQueries();
          push(
            "assistant",
            r.status === "drop_found" && r.bestPriceCents != null && r.refundCents != null
              ? t("chat.ans.protectDrop", { name: item.name, paid: fmt(item.pricePaidCents), now: fmt(r.bestPriceCents), retailer: r.retailer ?? "", refund: fmt(r.refundCents) })
              : t("chat.ans.protectOk", { name: item.name, paid: fmt(item.pricePaidCents) }),
            r.claimDraft ? { draft: r.claimDraft } : undefined,
          );
        }
      } else if (plan.intent === "sell") {
        const { items } = await api.listOwned({});
        const wanted = (plan.product ?? "").trim().toLowerCase();
        const item = items.find((i) => wanted && i.name.toLowerCase().includes(wanted)) ?? items[0];
        if (!item) {
          push("assistant", t("chat.ans.sellNone"));
        } else {
          const listing = await api.resaleListing({ ownedId: item.id, condition: "good" });
          queryClient.invalidateQueries();
          push(
            "assistant",
            t("chat.ans.sellReady", { name: item.name, low: fmt(listing.lowCents), high: fmt(listing.highCents), basis: listing.basis === "verified_new_price" && listing.basisNewCents != null ? t("chat.ans.sellBasisNew", { price: fmt(listing.basisNewCents) }) : t("chat.ans.sellBasisPaid") }),
            { draft: `${listing.title}\n\n${listing.description}` },
          );
        }
      } else if (plan.intent === "data_question") {
        push("assistant", await answerDataQuestion(plan.topic));
      } else {
        push("assistant", plan.reply || t("chat.ans.fallback"));
      }
    } catch {
      push("assistant", t("chat.error"));
    } finally {
      busyRef.current = false;
      setBusy(false);
      const next = queuedRef.current.shift();
      if (next) void runSend(next);
    }
  }

  const aiConnChat = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });

  // Voice in the composer is the ORB only (Omar's call): the old
  // dictation mic next to the text box is gone — tapping the orb in
  // the composer opens the full-screen LiveVoiceOrb, which listens,
  // transcribes and speaks Owlget's replies in Owlget's own voice
  // (never the device voice, never reading the user's words back).

  return (
    <section aria-label={t("chat.title")} className="flex h-full flex-col bg-[var(--bg)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 px-4 py-3">
          <button type="button" onClick={() => go("home")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)]" aria-label={t("info.back")}>
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("chat.back")}
          </button>
          <div className="flex min-w-40 flex-1 items-center gap-2.5 px-1">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><OwlMark size={21} beak="#3d2320" /></span>
            <div className="min-w-0">
              <p className="font-display truncate text-base font-extrabold leading-tight text-[var(--text)]"><span className="owlget-logo">OWLGET<span className="text-[#ff7a59]">.</span></span> · {t("chat.title")}</p>
              <p className="truncate text-xs text-[var(--dim)]">{t("chat.sub")}</p>
            </div>
          </div>
          <button type="button" onClick={newChat} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)]">
            <Plus className="h-4 w-4" aria-hidden /> {t("chat.new")}
          </button>
          <button type="button" onClick={() => { onPrefs({ ...prefs, voiceOn: !voiceOn }); stopSpeaking(); }} aria-pressed={voiceOn} aria-label={voiceOn ? t("chat.voiceOffAria") : t("chat.voiceOnAria")} className={`flex h-11 w-11 items-center justify-center rounded-full ${voiceOn ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
            {voiceOn ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
          </button>
          {speaking && (
            <button type="button" onClick={stopSpeaking} aria-label={t("chat.stopAria")} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ff9d87] text-black">
              <Square className="h-4 w-4 fill-black" aria-hidden />
            </button>
          )}
          <button type="button" onClick={() => setSettingsOpen((o) => !o)} aria-expanded={settingsOpen} aria-label={t("chat.settings")} className={`flex h-11 w-11 items-center justify-center rounded-full ${settingsOpen ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
            <Settings className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {settingsOpen && (
          <div className="border-t border-[var(--border)]">
            <div className="mx-auto w-full max-w-3xl px-4 py-4">
              <p className="font-display mb-3 text-base font-extrabold text-[var(--text)]">{t("chat.settings")}</p>
              <VoiceSettings prefs={prefs} onChange={onPrefs} />
              <div className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
                <p className="text-sm font-bold text-[var(--text)]">{t("chat.aiTitle")}</p>
                <p className="mt-0.5 text-sm text-[var(--dim)]">
                  {aiConnChat.data
                    ? aiConnChat.data.providers.map((p) => `${p.id === "gemini" ? t("chat.aiGemini") : p.id === "google_tts" ? t("chat.aiChirp") : p.id === "groq" ? "Groq" : "Tavily"}: ${p.connected ? t("chat.aiConnected") : t("chat.aiNotConnected")}`).join(" · ")
                    : t("chat.aiChecking")}
                </p>
                {accessQ.data?.signedIn && accessQ.data?.isOwner && (
                  <button type="button" onClick={() => go("admin")} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)]">
                    <Sparkles className="h-4 w-4" aria-hidden /> {t("chat.aiManage")}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div ref={listRef} onScroll={(e) => { try { window.sessionStorage.setItem("modo-chat-scroll", String(e.currentTarget.scrollTop)); } catch { /* ignore */ } }} className="mx-auto w-full max-w-3xl flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
        {messages.length <= 1 && (
          <div className="hero-surface relative overflow-hidden rounded-[28px] p-5 text-[var(--hero-text)] shadow-[var(--shadow-card)]">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/20" />
            <div aria-hidden className="pointer-events-none absolute -bottom-14 right-24 h-32 w-32 rounded-full bg-[#ff9d87]/20" />
            <div className="relative">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><OwlMark size={26} beak="#3d2320" /></span>
              <p className="font-display mt-3 text-2xl font-black leading-tight">{t("chat.title")}</p>
              <p className="mt-1 text-sm font-medium text-[var(--hero-sub)]">{t("chat.sub")}</p>
              <div className="mt-4 grid grid-cols-2 gap-2" aria-label={t("chat.suggestAria")}>
                {[
                  { text: t("chat.chip1"), icon: <Search className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]", ask: true },
                  { text: t("chat.chip2"), icon: <TrendingDown className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]", ask: false },
                  { text: t("chat.chip3"), icon: <ShieldCheck className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb59d]", ask: false },
                  { text: t("chat.chip4"), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]", ask: false },
                  { text: t("chat.chip5"), icon: <PiggyBank className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]", ask: false },
                  { text: t("chat.chip6"), icon: <LibraryBig className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb59d]", ask: false },
                ].map((c) => (
                  <button key={c.text} type="button" disabled={busy} onClick={() => { if (c.ask) askWhichProduct(); else void send(c.text); }} className={`flex flex-col gap-2.5 rounded-[20px] p-3.5 text-left text-[#171321] shadow-md transition-transform active:scale-[0.97] disabled:opacity-50 ${c.bg}`}>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">{c.icon}</span>
                    <span className="text-[13px] font-bold leading-snug">{c.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex items-end gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`msg-in max-w-[88%] rounded-[24px] px-4 py-3 text-[15px] leading-relaxed sm:max-w-[80%] ${m.role === "user" ? "rounded-br-md bg-[var(--chat-user-bg)] text-[var(--chat-user-text)]" : "rounded-bl-md bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-card)]"}`}>
              <p>{renderChatText(m.text, m.deal)}</p>
              {m.deal && m.deal.offers.length > 0 && (
                <ul className="mt-3 grid gap-2">
                  {m.deal.offers.slice(0, 4).map((o, i) => (
                    <li key={`${o.retailer}-${i}`} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface)] px-3 py-2">
                      <span className="min-w-0">
                        {offerHref(o) ? (
                          <a href={offerHref(o)!} target="_blank" rel="noreferrer" className="font-bold text-[var(--text)] underline decoration-[#cdf463] underline-offset-2"><RetailerLogo name={o.retailer} />{o.retailer}{o.urlKind === "search" && <span className="ml-1.5 rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dim)]">{t("offer.search")}</span>}</a>
                        ) : (
                          <span className="font-bold"><RetailerLogo name={o.retailer} />{o.retailer}</span>
                        )}
                        {o.isBestPrice && <span className="ml-2 rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-bold text-black">{t("chat.cheapest")}</span>}
                        {o.stock === "out" && <span className="ml-2 rounded-full bg-[#fecaca] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.outStock")}</span>}
                        {(!o.stock || o.stock === "unknown") && <span className="ml-2 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.stockUnknown")}</span>}
                        {o.title && <span className="block truncate text-xs font-semibold text-[var(--text)]">{o.title}</span>}
                        {o.note && <span className="block truncate text-xs text-[var(--dim)]">{o.note}</span>}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="font-display block text-base font-extrabold leading-tight">{fmt(o.priceCents)}</span>
                        {/* Every price says how it's paid: one-off
                            cash, or the installment plan next to it —
                            never a bare number that could be either. */}
                        {o.monthlyCents != null ? (
                          <span className="mt-0.5 inline-block rounded-full bg-[#e3d7ff] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#171321]">
                            {t("pay.inst")} · {t("pay.perMonth", { amount: fmt(o.monthlyCents), n: String(o.termMonths ?? 12) })}
                          </span>
                        ) : (
                          <span className="mt-0.5 inline-block rounded-full bg-[#cdf463] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-black">
                            {t("pay.cash")}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {m.deal && m.deal.id > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btnGhost} onClick={() => go("deals")}>{t("chat.openDeals")}</button>
                  <button type="button" className={btnGhost} onClick={() => void send(t("chat.chip4"))}>{t("chat.negotiate")}</button>
                  <ChatDealActions deal={m.deal} />
                  <button type="button" className={btnGhost} onClick={() => {
                    // No client-side cheapest math and no locally
                    // invented total: the card asks the server for the
                    // one buyable offer (prepareBuy) and quotes that.
                    push("assistant", t("chat.buyPrompt", { name: m.deal!.query }), { buy: { dealId: m.deal!.id } });
                  }}>
                    <CreditCard className="h-4 w-4" aria-hidden /> {t("chat.buyCta")}
                  </button>
                </div>
              )}
              {m.buy && (
                <BuyFlowCard
                  dealId={m.buy.dealId}
                  onFiled={(r) => {
                    setMessages((ms) => ms.map((x) => (x.id === m.id ? { ...x, buyDone: true } : x)));
                    push("assistant", t("chat.buyDone", { retailer: r.retailer, total: fmt(r.totalCents) }));
                  }}
                />
              )}
              {m.draft && (
                <div className="mt-3">
                  <textarea aria-label={t("deal.draftAria")} className="w-full rounded-2xl bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]" rows={4} defaultValue={m.draft} id={`chat-draft-${m.id}`} />
                  <button type="button" className={`${btnGhost} mt-2`} onClick={async () => {
                    const el = document.getElementById(`chat-draft-${m.id}`) as HTMLTextAreaElement | null;
                    try { await navigator.clipboard.writeText(el?.value ?? m.draft ?? ""); setCopiedId(m.id); setTimeout(() => setCopiedId(null), 2000); } catch { setCopiedId(null); }
                  }}>
                    {copiedId === m.id ? <><Check className="h-4 w-4" aria-hidden /> {t("chat.copied")}</> : <><Copy className="h-4 w-4" aria-hidden /> {t("chat.copy")}</>}
                  </button>
                  {m.negId != null && <NegotiateSendActions negId={m.negId} draft={m.draft} msgId={m.id} />}
                </div>
              )}
            </div>
            {m.role === "user" && (
              <AvatarDisplay avatar={avatar} avatarColor={avatarColor} name={displayName} customUrl={customUrl} sizeCls="h-8 w-8" textCls="text-xs" />
            )}
          </div>
        ))}
        {busy && (
          <div className="flex justify-start" aria-label={t("chat.thinkingAria")}>
            <div className="flex items-center gap-2 rounded-[24px] rounded-bl-md bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--dim)]">
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> {t("chat.working")}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 pb-safe pt-3">
        <div className="mx-auto w-full max-w-3xl">
        {preparingVoice && speaking && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-[var(--dim)]" role="status"><RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> {t("chat.preparingVoice")}</p>}
        {voiceNote && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[var(--dim)]" role="status">
            <span>{voiceNote}</span>
            {voiceFailedText && !speaking && (
              <button type="button" onClick={retryVoice} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-bold text-[var(--text)]">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden /> {t("voice.retry")}
              </button>
            )}
          </p>
        )}
        <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <label htmlFor="chat-input" className="sr-only">{t("chat.placeholder")}</label>
          <input id="chat-input" {...FIELDS.modoChat.message} className="min-h-[52px] min-w-0 flex-1 rounded-full bg-[var(--surface-2)] px-5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]" placeholder={t("chat.placeholder")} value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
          <button type="button" onClick={() => {
            // Orb open: unlock the shared audio element INSIDE this
            // tap (the gesture iOS requires), then speak the greeting
            // through it in the locked voice. The greeting is pure
            // TTS — it never waits for, or depends on, microphone
            // permission; if the voice fails, speak() surfaces the
            // honest note + retry inside the orb (voiceNote props).
            unlockVoiceAudio();
            stopSpeaking();
            liveRef.current = true;
            setLiveOn(true);
            speak(t("live.greeting"));
          }} aria-label={t("live.open")} title={t("live.open")} className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-white shadow-[0_10px_28px_rgba(124,92,214,0.45)] ring-1 ring-white/30 transition-transform active:scale-95" style={{ background: "radial-gradient(circle at 32% 28%, #ffb59d 0%, #ff7a59 38%, #7c5cd6 85%)" }}>
            <span aria-hidden className="h-5 w-5 rounded-full bg-white/25 shadow-[inset_0_0_6px_rgba(255,255,255,0.7)]" />
            <span aria-hidden className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#cdf463] ring-2 ring-[var(--surface)]" />
          </button>
          <button type="submit" disabled={busy || !input.trim()} aria-label={t("chat.send")} className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black transition-transform active:scale-95 disabled:opacity-40">
            <Send className="h-6 w-6" aria-hidden />
          </button>
        </form>
        <p className="mt-2 text-center text-xs text-[var(--dim)]">{t("chat.never")}</p>
        </div>
      </div>
      {liveOn && (
        <LiveVoiceOrb
          onClose={() => setLiveOn(false)}
          onUtterance={(text) => { void send(text); }}
          speaking={speaking}
          busy={busy}
          latestReply={latestReply}
          onInterrupt={stopSpeaking}
          voiceNote={voiceNote}
          voiceFailed={!!voiceFailedText && !speaking}
          onRetryVoice={retryVoice}
          deal={orbDeal}
          steps={orbSteps}
          onOpenDeal={() => { setLiveOn(false); go("deals"); }}
        />
      )}
    </section>
  );
}
// -------------------------------------------------------------------- Profile
export type Profile = {
  name: string; email: string; avatar: string; avatarColor: string; country: string;
  currency: string; language: string; monthlyBudgetCents: number | null;
  notifyPriceDrops: boolean; notifyWarranty: boolean; notifyRenewals: boolean;
  theme: "dark" | "light"; voiceOn: boolean; voiceName: string; voiceRate: number;
  autopilot: boolean; autoPriceChecks: boolean; autoNegotiation: boolean;
  autoProtection: boolean; autoReceipts: boolean; autoReminders: boolean;
  autoDealRefresh: boolean;
  payMode: "cash" | "installments"; payTermMonths: number | null;
};
export const DEFAULT_PROFILE: Profile = {
  name: "", email: "", avatar: "", avatarColor: "#ff9d87", country: "DE", currency: "EUR",
  language: "de-DE", monthlyBudgetCents: null, notifyPriceDrops: true,
  notifyWarranty: true, notifyRenewals: true, theme: "dark", voiceOn: false,
  voiceName: "", voiceRate: 1,
  autopilot: true, autoPriceChecks: true, autoNegotiation: true,
  autoProtection: true, autoReceipts: true, autoReminders: true,
  autoDealRefresh: true,
  payMode: "cash", payTermMonths: 12,
};
const AVATAR_COLORS = ["#ff9d87", "#cdf463", "#e3d7ff", "#ff9d87", "#7dd3fc", "#f5b04c", "#5a342e", "#171321"];

// ------------------------------------------------------------ Avatars
// 25 built-in brand avatars: the abstract OwlMark (two-arc "O", coral
// eyes, lime beak notch) recolored across Owlget's palette — solids,
// pastels and gradients, dark and light. Pure inline SVG data URIs:
// no people, no photos, no AI generation, works offline. Profile
// .avatar values: "" = initial on a colour, "o1".."o25" = gallery.
function owlAvatar(bg: string, ring: string, eyes: string, beak: string, bg2?: string): string {
  const defs = bg2 ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>` : "";
  const fill = bg2 ? "url(#g)" : bg;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${defs}<rect width="48" height="48" fill="${fill}"/><path d="M27.5 7.4 A17 17 0 0 1 27.5 40.6" stroke="${ring}" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="M20.5 40.6 A17 17 0 0 1 20.5 7.4" stroke="${ring}" stroke-width="5.5" stroke-linecap="round" fill="none"/><circle cx="17.5" cy="21.5" r="3.6" fill="${eyes}"/><circle cx="30.5" cy="21.5" r="3.6" fill="${eyes}"/><path d="M24 34.5 L20.6 29 L27.4 29 Z" fill="${beak}"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
const OWL_AVATAR_COMBOS: [string, string, string, string, string?][] = [
  ["#2a1620", "#fff8f1", "#ff7a59", "#cdf463"],
  ["#fff8f1", "#2a1620", "#ff7a59", "#b8e62e"],
  ["#ff9d87", "#171321", "#241016", "#cdf463"],
  ["#cdf463", "#171321", "#ff7a59", "#171321"],
  ["#e3d7ff", "#2a1620", "#ff7a59", "#7cb518"],
  ["#7dd3fc", "#171321", "#ff7a59", "#171321"],
  ["#ff9d87", "#2a1620", "#d94f30", "#171321"],
  ["#f5b04c", "#241016", "#241016", "#fff8f1"],
  ["#3d2320", "#cdf463", "#ff7a59", "#cdf463", "#150e18"],
  ["#5a342e", "#fff8f1", "#ff9d87", "#cdf463", "#3d2320"],
  ["#d3f8e2", "#123524", "#ff7a59", "#123524"],
  ["#fdeeda", "#5a342e", "#ff7a59", "#7cb518"],
  ["#171321", "#cdf463", "#ff7a59", "#cdf463"],
  ["#ffffff", "#171321", "#ff7a59", "#b8e62e"],
  ["#0f4c5c", "#fff8f1", "#ff9d87", "#cdf463"],
  ["#32233d", "#e3d7ff", "#ff7a59", "#cdf463"],
  ["#ff9d87", "#241016", "#241016", "#fff8f1", "#f5b04c"],
  ["#7dd3fc", "#171321", "#ff7a59", "#171321", "#e3d7ff"],
  ["#1b4332", "#d3f8e2", "#f5b04c", "#cdf463"],
  ["#880e4f", "#fce4ec", "#ff9d87", "#cdf463"],
  ["#eac9a8", "#3d2320", "#d94f30", "#3d2320"],
  ["#334155", "#e2e8f0", "#ff9d87", "#cdf463"],
  ["#cdf463", "#171321", "#171321", "#ff7a59", "#7cb518"],
  ["#efe6fb", "#32233d", "#ff7a59", "#7cb518"],
  ["#ff7a59", "#fff8f1", "#fff8f1", "#171321", "#ff9d87"],
];
export const OWL_AVATARS: { id: string; src: string }[] = OWL_AVATAR_COMBOS.map((c, i) => ({
  id: `o${i + 1}`,
  src: owlAvatar(c[0], c[1], c[2], c[3], c[4]),
}));
export function owlAvatarSrc(avatar: string): string | null {
  return OWL_AVATARS.find((a) => a.id === avatar)?.src ?? null;
}

export function AvatarDisplay({
  avatar, avatarColor, name, sizeCls, textCls,
}: {
  avatar?: string; avatarColor: string; name: string; customUrl?: string | null; sizeCls: string; textCls: string;
}) {
  const src = avatar ? owlAvatarSrc(avatar) : null;
  if (src) return <img src={src} alt="" className={`${sizeCls} shrink-0 rounded-full object-cover ring-1 ring-black/10`} />;
  const initial = (name.trim() || "O").charAt(0).toUpperCase();
  return (
    <span aria-hidden className={`flex ${sizeCls} shrink-0 items-center justify-center rounded-full font-display ${textCls} font-black text-black`} style={{ backgroundColor: avatarColor }}>
      {initial}
    </span>
  );
}

// Avatar picker for Profile: the 25 OwlMark brand avatars plus the
// initial/colour fallback. No generation, no uploads — picking is
// instant and the choice persists in the profile.
function AvatarPicker({ value, onChange, initial }: { value: string; onChange: (a: string) => void; initial: string }) {
  useLang();
  const tileCls = (selected: boolean) =>
    `relative aspect-square w-full overflow-hidden rounded-full transition-transform active:scale-95 ${selected ? "ring-4 ring-[var(--text)]" : "ring-1 ring-black/10"}`;
  return (
    <div>
      <span className={labelCls}>{t("avatar.title")}</span>
      <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6" role="radiogroup" aria-label={t("avatar.title")}>
        {OWL_AVATARS.map((a, i) => (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={value === a.id}
            aria-label={t("avatar.pick", { n: String(i + 1) })}
            onClick={() => onChange(a.id)}
            className={tileCls(value === a.id)}
          >
            <img src={a.src} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={value === ""}
          aria-label={t("avatar.initial")}
          onClick={() => onChange("")}
          className={`${tileCls(value === "")} flex items-center justify-center bg-[#ff9d87] font-display text-xl font-black text-black`}
        >
          {initial}
        </button>
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">{t("avatar.hint")}</p>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
      <span className="flex-1">
        <span className="block text-sm font-bold text-[var(--text)]">{label}</span>
        <span className="block text-xs text-[var(--dim)]">{hint}</span>
      </span>
      <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#7cb518]" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
    </label>
  );
}

// Shared voice settings — used by the chat Settings panel and by Profile, so
// both always stay in sync. Owlget has exactly one voice: there is no list and
// no picker, just spoken replies on/off, speaking speed and a preview.
function VoiceSettings({ prefs, onChange }: { prefs: VoicePrefs; onChange: (p: VoicePrefs) => void }) {
  useLang();
  const [previewing, setPreviewing] = useState(false);
  const [previewNote, setPreviewNote] = useState<string | null>(null);
  const supported = typeof window !== "undefined" && "Audio" in window;
  const aiConn = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const cartesiaConnected = aiConn.data?.providers.find((p) => p.id === "cartesia")?.connected === true;
  const elevenConnected = aiConn.data?.providers.find((p) => p.id === "elevenlabs")?.connected === true;
  const geminiConnected = aiConn.data?.providers.find((p) => p.id === "gemini")?.connected === true;
  const dayVoice = aiConn.data?.usage.dayVoiceGenerations ?? 0;
  const dayVoiceLimit = aiConn.data?.limits.voiceGenerationsDaily ?? 40;
  const dayVoicePct = dayVoiceLimit > 0 ? Math.round((dayVoice / dayVoiceLimit) * 100) : 0;

  function preview() {
    if (previewing) {
      stopSmartSpeech();
      setPreviewing(false);
      return;
    }
    unlockVoiceAudio();
    setPreviewNote(null);
    setPreviewing(true);
    void speakSmart(
      t("voice.previewText"),
      { voiceOn: true, voiceRate: prefs.voiceRate },
      () => setPreviewing(false),
      (note) => setPreviewNote(note),
    );
  }

  return (
    <div className="grid gap-3">
      <Toggle label={t("voice.spoken")} hint={t("voice.spokenHint")} checked={prefs.voiceOn} onChange={(v) => onChange({ ...prefs, voiceOn: v })} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={preview} disabled={!supported} aria-label={t("voice.hear")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#cdf463] px-5 text-sm font-bold text-black shadow-sm transition-transform active:scale-[0.98] disabled:opacity-40">
          {previewing ? <Square className="h-4 w-4 fill-black" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {previewing ? t("voice.stopPreview") : t("voice.hear")}
        </button>
        <span className="text-sm text-[var(--dim)]">
          {cartesiaConnected
            ? t("voice.statusCartesia")
            : elevenConnected
              ? t("voice.statusEleven")
              : geminiConnected
                ? t("voice.statusGemini")
                : t("voice.statusNone")}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">{t("voice.lockNote")}</p>
      {!cartesiaConnected && !elevenConnected && (
        <p className="rounded-2xl bg-[#cdf463]/25 px-3 py-2 text-sm font-medium text-[var(--text)]" role="status">{t("voice.betterHint")}</p>
      )}
      {geminiConnected && !cartesiaConnected && !elevenConnected && (
        <p className="text-sm text-[var(--dim)]" role="status">
          {t("voice.today", { used: String(dayVoice), limit: String(dayVoiceLimit) })}
          {dayVoicePct >= 80 ? ` ${t("voice.todayClose")}` : ` ${t("voice.todayNote")}`}
        </p>
      )}
      {previewNote && <p className="text-sm text-[var(--dim)]" role="status">{previewNote}</p>}
      {!supported && <p className="text-sm text-[var(--dim)]">{t("voice.unsupported")}</p>}
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-[var(--text)]">{t("voice.speed")}</span>
        <input type="range" min={0.8} max={1.2} step={0.05} value={prefs.voiceRate} onChange={(e) => onChange({ ...prefs, voiceRate: Number(e.target.value) })} className="w-36 accent-[#7cb518]" aria-label={t("voice.speed")} />
        <span className="text-sm text-[var(--dim)]">{prefs.voiceRate.toFixed(2)}×</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ AI connections
type AiProviderId = "gemini" | "google_tts" | "groq" | "tavily" | "cartesia" | "elevenlabs" | "cloudflare" | "openrouter";
type AiProviderStatus = ApiResponse<typeof api, "getAiConnections">["providers"][number];

const AI_PROVIDER_META: {
  id: AiProviderId;
  // Dictionary prefix under ai.* holding this provider's name, powers,
  // free-tier note, setup steps and key-link label (translated).
  keyPrefix: "gemini" | "groq" | "tavily" | "cartesia" | "eleven" | "cloudflare" | "openrouter";
  keyUrl: string;
  optional?: boolean;
  recommended?: boolean;
}[] = [
  { id: "cartesia", keyPrefix: "cartesia", keyUrl: "https://play.cartesia.ai/", recommended: true },
  { id: "elevenlabs", keyPrefix: "eleven", keyUrl: "https://elevenlabs.io/app/settings/api-keys" },
  { id: "gemini", keyPrefix: "gemini", keyUrl: "https://aistudio.google.com/apikey" },
  { id: "groq", keyPrefix: "groq", keyUrl: "https://console.groq.com/keys" },
  { id: "tavily", keyPrefix: "tavily", keyUrl: "https://app.tavily.com" },
  { id: "cloudflare", keyPrefix: "cloudflare", keyUrl: "https://dash.cloudflare.com", optional: true },
  { id: "openrouter", keyPrefix: "openrouter", keyUrl: "https://openrouter.ai/keys", optional: true },
];

function AiProviderCard({ meta, status }: { meta: (typeof AI_PROVIDER_META)[number]; status: AiProviderStatus | undefined }) {
  useLang();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const connected = status?.connected === true;
  const name = t(`ai.${meta.keyPrefix}.name`);
  const steps = t(`ai.${meta.keyPrefix}.steps`).split("\n");

  const save = useMutation({
    mutationFn: async () => api.saveAiKey({ provider: meta.id, apiKey: draft.trim() }),
    onSuccess: () => { setDraft(""); setMsg(t("ai.keySaved")); queryClient.invalidateQueries({ queryKey: ["ai-connections"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("ai.errSaveKey")),
  });
  const test = useMutation({
    mutationFn: async () => api.testAiConnection({ provider: meta.id }),
    onSuccess: (res) => { setMsg(res.message); queryClient.invalidateQueries({ queryKey: ["ai-connections"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("ai.errTest")),
  });
  const remove = useMutation({
    mutationFn: async () => api.removeAiKey({ provider: meta.id }),
    onSuccess: () => { setConfirmRemove(false); setMsg(t("ai.keyRemoved")); queryClient.invalidateQueries({ queryKey: ["ai-connections"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("ai.errRemove")),
  });

  const statusLabel = !connected
    ? t("ai.statusNot")
    : status?.lastTestOk === true
      ? t("ai.statusOk")
      : status?.lastTestOk === false
        ? t("ai.statusFail")
        : t("ai.statusUntested");
  const statusCls = !connected
    ? "bg-[var(--surface-2)] text-[var(--dim)]"
    : status?.lastTestOk === false
      ? "bg-[#ffe3e0] text-[#c22540]"
      : "bg-[#cdf463] text-black";

  return (
    <article className="rounded-[24px] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-display flex-1 text-base font-extrabold text-[var(--text)]">{name}</h4>
        {meta.recommended && <span className="rounded-full bg-[#cdf463] px-3 py-1 text-xs font-bold text-black">{t("ai.recommended")}</span>}
        {meta.optional && <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--dim)]">{t("ai.optionalBadge")}</span>}
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusCls}`}>{statusLabel}</span>
      </div>
      {meta.optional && (
        <p className="mt-2 rounded-2xl bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]">{t("ai.optionalBanner")}</p>
      )}
      <p className="mt-1.5 text-sm text-[var(--text)]">{t(`ai.${meta.keyPrefix}.powers`)}</p>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("ai.freePrefix")} {t(`ai.${meta.keyPrefix}.free`)}</p>
      {connected && status?.masked && (
        <p className="mt-2 text-sm text-[var(--dim)]">{status.source === "env" ? t("ai.envKey", { masked: status.masked }) : t("ai.savedKey", { masked: status.masked })}</p>
      )}
      {status?.lastTestMessage && status.lastTestOk === false && (
        <p className="mt-1 text-sm text-[var(--danger)]">{status.lastTestMessage}</p>
      )}
      <ol className="mt-3 grid gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2 text-sm text-[var(--text)]">
            <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[11px] font-black">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a href={meta.keyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--text)] underline decoration-[#cdf463] decoration-2 underline-offset-4">
        {t(`ai.${meta.keyPrefix}.link`)} <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
      <form
        className="mt-2 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim().length < 8) { setMsg(t("ai.keyShort")); return; }
          save.mutate();
        }}
      >
        <label htmlFor={`ai-key-${meta.id}`} className="sr-only">{t("ai.keyAria", { name })}</label>
        <input
          id={`ai-key-${meta.id}`}
          {...FIELDS.saveAiKey.apiKey}
          type="password"
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-full bg-[var(--surface)] px-4 text-sm text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
          placeholder={connected ? t("ai.keyPhNew") : t("ai.keyPh")}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="inline-flex min-h-11 items-center rounded-full bg-[var(--text)] px-4 text-sm font-bold text-[var(--bg)] disabled:opacity-50" disabled={save.isPending || !draft.trim()}>
          {save.isPending ? t("ai.savingKey") : t("ai.saveKey")}
        </button>
        <button type="button" className={btnGhost} disabled={!connected || test.isPending} onClick={() => test.mutate()}>
          {test.isPending ? t("ai.testing") : t("ai.testBtn")}
        </button>
        {connected && !confirmRemove && (
          <button type="button" className={btnGhost} onClick={() => setConfirmRemove(true)}>{t("ai.removeKey")}</button>
        )}
        {connected && confirmRemove && (
          <>
            <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--danger)] px-4 text-sm font-bold text-white disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? t("ai.removing") : t("ai.yesRemove")}
            </button>
            <button type="button" className={btnGhost} onClick={() => setConfirmRemove(false)}>{t("ai.keepKey")}</button>
          </>
        )}
      </form>
      {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
    </article>
  );
}

function AiConnections() {
  useLang();
  const conn = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  // Usage rows carry their own period label: Gemini voice is tracked
  // DAILY (its free limit is tight) as well as monthly.
  const usageRows: { label: string; used: number; limit: number; suffix: string; warn: string }[] = conn.data
    ? [
        { label: t("ai.u.chat"), used: conn.data.usage.chatRequests, limit: conn.data.limits.chatRequests, suffix: t("ai.u.suffixMonth", { n: String(conn.data.usage.dayChatRequests) }), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.search"), used: conn.data.usage.searches, limit: conn.data.limits.searches, suffix: t("ai.u.suffixMonth", { n: String(conn.data.usage.daySearches) }), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.voiceDay"), used: conn.data.usage.dayVoiceGenerations, limit: conn.data.limits.voiceGenerationsDaily, suffix: t("ai.u.voiceDaySuffix"), warn: t("ai.u.warnVoiceDay") },
        { label: t("ai.u.voiceMonth"), used: conn.data.usage.voiceGenerations, limit: conn.data.limits.voiceGenerations, suffix: t("ai.u.voiceMonthSuffix"), warn: t("ai.u.warnVoiceMonth") },
        { label: t("ai.u.cartesia"), used: conn.data.usage.cartesiaChars ?? 0, limit: conn.data.limits.cartesiaChars ?? 20000, suffix: t("ai.u.cartesiaSuffix"), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.eleven"), used: conn.data.usage.elevenChars ?? 0, limit: conn.data.limits.elevenChars ?? 10000, suffix: t("ai.u.elevenSuffix"), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.groq"), used: conn.data.usage.transcriptionMinutes, limit: conn.data.limits.transcriptionMinutes, suffix: t("ai.u.groqSuffix"), warn: t("ai.u.warnGeneric") },
      ]
    : [];
  const numLoc = localeOf(getLang());
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("ai.title")}>
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Sparkles className="h-5 w-5" aria-hidden /> {t("ai.title")}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t("ai.intro")}
      </p>
      {conn.isPending && <p className="mt-3 text-sm text-[var(--dim)]">{t("ai.loading")}</p>}
      {conn.isError && <p className="mt-3 text-sm text-[var(--danger)]">{t("ai.loadErr")}</p>}
      {conn.data && (
        <>
          <div className="mt-4 grid gap-2" aria-label={t("ai.usageAria")}>
            {usageRows.map((r) => {
              const pct = r.limit > 0 ? Math.min(100, Math.round((r.used / r.limit) * 100)) : 0;
              return (
                <div key={r.label} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text)]">{r.label}</span>
                    <span className="text-xs text-[var(--dim)]">{t("ai.u.usageOf", { used: r.used.toLocaleString(numLoc), limit: r.limit.toLocaleString(numLoc), suffix: r.suffix })}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={r.label}>
                    <div className={`h-full rounded-full ${pct >= 80 ? "bg-[#ff9d87]" : "bg-[#7cb518]"}`} style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                  {pct >= 80 && <p className="mt-1.5 text-xs font-bold text-[var(--danger)]">{r.warn}</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid gap-3">
            {AI_PROVIDER_META.map((meta) => (
              <AiProviderCard key={meta.id} meta={meta} status={conn.data.providers.find((p) => p.id === meta.id)} />
            ))}
          </div>
          <div className="mt-4 grid gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--dim)]">
            <p><ShieldCheck className="mr-1 inline h-4 w-4" aria-hidden /> <strong className="text-[var(--text)]">{t("ai.storageLead")}</strong> {t("ai.storageBody")}</p>
            <p><strong className="text-[var(--text)]">{t("ai.privacyLead")}</strong> {t("ai.privacyBody")}</p>
          </div>
        </>
      )}
    </section>
  );
}

// --------------------------------------------------------- Retailer APIs
// Official retailer price feeds. eBay's Browse API runs on the owner's
// own free eBay developer app — the SAME credentials as the seller
// connection in Sell → Connected accounts — and Amazon's Product
// Advertising API on the owner's Associates (PartnerNet) credentials.
// When one is connected, every deal search queries it directly and its
// offers are badged "Live via … API". OTTO and MediaMarkt/Saturn
// publish no public price API (partner access only), so their rows say
// so and their prices keep coming from live web search. Secrets are
// stored server-side only; this page ever shows is a mask.
type RetailerApiStatus = ApiResponse<typeof api, "getRetailerApiConnections">;

const AMAZON_MARKETPLACE_OPTIONS = ["www.amazon.de", "www.amazon.co.uk", "www.amazon.com", "www.amazon.fr", "www.amazon.es", "www.amazon.it", "www.amazon.nl", "www.amazon.pl"] as const;

function RapiChip({ configured, lastTestOk }: { configured: boolean; lastTestOk: boolean | null }) {
  useLang();
  if (!configured) return <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--dim)]">{t("rapi.statusNot")}</span>;
  if (lastTestOk === true) return <span className="rounded-full bg-[#cdf463] px-3 py-1 text-xs font-bold text-black">{t("rapi.statusLive")}</span>;
  if (lastTestOk === false) return <span className="rounded-full bg-[#ffe3e0] px-3 py-1 text-xs font-bold text-[#c22540]">{t("rapi.statusFail")}</span>;
  return <span className="rounded-full bg-[#fdeeda] px-3 py-1 text-xs font-bold text-black">{t("rapi.statusReady")}</span>;
}

function EbayApiCard({ status, go }: { status: RetailerApiStatus["ebay"] | undefined; go: (tab: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [ruName, setRuName] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const configured = status?.configured === true;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["retailer-apis"] });
    queryClient.invalidateQueries({ queryKey: ["connected-accounts"] });
  };
  const save = useMutation({
    mutationFn: async () => api.saveEbayCredentials({ clientId: clientId.trim(), clientSecret: clientSecret.trim(), ruName: ruName.trim(), campaignId: campaignId.trim() || undefined }),
    onSuccess: () => { setClientId(""); setClientSecret(""); setRuName(""); setCampaignId(""); setMsg(t("ai.keySaved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const test = useMutation({
    mutationFn: async () => api.testRetailerApi({ retailer: "ebay" }),
    onSuccess: (r) => { setMsg(r.message); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const remove = useMutation({
    mutationFn: async () => api.removeEbayCredentials({}),
    onSuccess: () => { setConfirmRemove(false); setMsg(t("ai.keyRemoved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const steps = t("rapi.ebay.steps").split("\n");
  return (
    <article className="rounded-[24px] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-display flex-1 text-base font-extrabold text-[var(--text)]">{t("rapi.ebay.name")}</h4>
        <RapiChip configured={configured} lastTestOk={status?.lastTestOk ?? null} />
      </div>
      <p className="mt-1.5 text-sm text-[var(--text)]">{t("rapi.ebay.powers")}</p>
      {configured && status?.clientIdMasked && (
        <p className="mt-2 text-sm text-[var(--dim)]">{t("rapi.ebay.savedLine", { masked: status.clientIdMasked })}{status.campaignSet ? ` · ${t("rapi.ebay.campaignOn")}` : ""}</p>
      )}
      {status?.lastTestMessage && status.lastTestOk === false && (
        <p className="mt-1 text-sm text-[var(--danger)]">{status.lastTestMessage}</p>
      )}
      <ol className="mt-3 grid gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2 text-sm text-[var(--text)]">
            <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[11px] font-black">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a href="https://developer.ebay.com/my/keys" target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--text)] underline decoration-[#cdf463] decoration-2 underline-offset-4">
        {t("rapi.ebay.link")} <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
      <form
        className="mt-2 grid gap-2 sm:grid-cols-3"
        onSubmit={(e) => { e.preventDefault(); if (clientId.trim() && clientSecret.trim() && ruName.trim()) save.mutate(); }}
      >
        <Field label={t("conn.clientId")}><input aria-label={t("conn.clientId")} {...FIELDS.saveEbayCredentials.clientId} className={inputCls} value={clientId} onChange={(e) => setClientId(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("conn.clientSecret")}><input aria-label={t("conn.clientSecret")} {...FIELDS.saveEbayCredentials.clientSecret} type="password" className={inputCls} value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("conn.ruName")}><input aria-label={t("conn.ruName")} {...FIELDS.saveEbayCredentials.ruName} className={inputCls} value={ruName} onChange={(e) => setRuName(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("rapi.ebay.campaign")}><input aria-label={t("rapi.ebay.campaign")} {...FIELDS.saveEbayCredentials.campaignId} className={inputCls} value={campaignId} onChange={(e) => setCampaignId(e.target.value)} autoComplete="off" inputMode="numeric" /></Field>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
          <button type="submit" className={btnPrimary} disabled={save.isPending || !clientId.trim() || !clientSecret.trim() || !ruName.trim()}>
            {save.isPending ? t("ai.savingKey") : t("ai.saveKey")}
          </button>
          <button type="button" className={btnGhost} disabled={!configured || test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? t("ai.testing") : t("ai.testBtn")}
          </button>
          {configured && !confirmRemove && (
            <button type="button" className={btnGhost} onClick={() => setConfirmRemove(true)}>{t("ai.removeKey")}</button>
          )}
          {configured && confirmRemove && (
            <>
              <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--danger)] px-4 text-sm font-bold text-white disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {remove.isPending ? t("ai.removing") : t("ai.yesRemove")}
              </button>
              <button type="button" className={btnGhost} onClick={() => setConfirmRemove(false)}>{t("ai.keepKey")}</button>
            </>
          )}
        </div>
      </form>
      {configured && (
        status?.oauthConnected ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><CheckCircle2 className="h-4 w-4 text-[#7cb518]" aria-hidden /> {t("rapi.ebay.oauthOk")}</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-sm text-[var(--dim)]">{t("rapi.ebay.oauthHint")}</p>
            <button type="button" className={btnGhost} onClick={() => go("sell")}>{t("rapi.ebay.openSell")}</button>
          </div>
        )
      )}
      {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
    </article>
  );
}

function AmazonApiCard({ status }: { status: RetailerApiStatus["amazon"] | undefined }) {
  useLang();
  const queryClient = useQueryClient();
  const [accessKey, setAccessKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [partnerTag, setPartnerTag] = useState("");
  const [marketplace, setMarketplace] = useState<(typeof AMAZON_MARKETPLACE_OPTIONS)[number]>("www.amazon.de");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const configured = status?.configured === true;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["retailer-apis"] });
  const save = useMutation({
    mutationFn: async () => api.saveAmazonPaapiCredentials({ accessKey: accessKey.trim(), secretKey: secretKey.trim(), partnerTag: partnerTag.trim(), marketplace }),
    onSuccess: () => { setAccessKey(""); setSecretKey(""); setPartnerTag(""); setMsg(t("ai.keySaved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const test = useMutation({
    mutationFn: async () => api.testRetailerApi({ retailer: "amazon" }),
    onSuccess: (r) => { setMsg(r.message); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const remove = useMutation({
    mutationFn: async () => api.removeAmazonPaapiCredentials({}),
    onSuccess: () => { setConfirmRemove(false); setMsg(t("ai.keyRemoved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const steps = t("rapi.amazon.steps").split("\n");
  return (
    <article className="rounded-[24px] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-display flex-1 text-base font-extrabold text-[var(--text)]">{t("rapi.amazon.name")}</h4>
        <RapiChip configured={configured} lastTestOk={status?.lastTestOk ?? null} />
      </div>
      <p className="mt-1.5 text-sm text-[var(--text)]">{t("rapi.amazon.powers")}</p>
      {configured && status?.accessKeyMasked && (
        <p className="mt-2 text-sm text-[var(--dim)]">{t("rapi.amazon.savedLine", { masked: status.accessKeyMasked, tag: status.partnerTag ?? "—", marketplace: status.marketplace ?? "—" })}</p>
      )}
      {status?.lastTestMessage && status.lastTestOk === false && (
        <p className="mt-1 text-sm text-[var(--danger)]">{status.lastTestMessage}</p>
      )}
      <ol className="mt-3 grid gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2 text-sm text-[var(--text)]">
            <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[11px] font-black">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a href="https://partnernet.amazon.de/gp/flex/advertising/api/sign-in.html" target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--text)] underline decoration-[#cdf463] decoration-2 underline-offset-4">
        {t("rapi.amazon.link")} <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
      <form
        className="mt-2 grid gap-2 sm:grid-cols-2"
        onSubmit={(e) => { e.preventDefault(); if (accessKey.trim() && secretKey.trim() && partnerTag.trim()) save.mutate(); }}
      >
        <Field label={t("rapi.amazon.accessKey")}><input aria-label={t("rapi.amazon.accessKey")} {...FIELDS.saveAmazonPaapiCredentials.accessKey} className={inputCls} value={accessKey} onChange={(e) => setAccessKey(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("rapi.amazon.secretKey")}><input aria-label={t("rapi.amazon.secretKey")} {...FIELDS.saveAmazonPaapiCredentials.secretKey} type="password" className={inputCls} value={secretKey} onChange={(e) => setSecretKey(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("rapi.amazon.partnerTag")}><input aria-label={t("rapi.amazon.partnerTag")} {...FIELDS.saveAmazonPaapiCredentials.partnerTag} className={inputCls} value={partnerTag} onChange={(e) => setPartnerTag(e.target.value)} autoComplete="off" /></Field>
        <Field label={t("rapi.amazon.marketplace")}>
          <select aria-label={t("rapi.amazon.marketplace")} className={inputCls} value={marketplace} onChange={(e) => setMarketplace(e.target.value as (typeof AMAZON_MARKETPLACE_OPTIONS)[number])}>
            {AMAZON_MARKETPLACE_OPTIONS.map((m) => (<option key={m} value={m}>{m}</option>))}
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" className={btnPrimary} disabled={save.isPending || !accessKey.trim() || !secretKey.trim() || !partnerTag.trim()}>
            {save.isPending ? t("ai.savingKey") : t("ai.saveKey")}
          </button>
          <button type="button" className={btnGhost} disabled={!configured || test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? t("ai.testing") : t("ai.testBtn")}
          </button>
          {configured && !confirmRemove && (
            <button type="button" className={btnGhost} onClick={() => setConfirmRemove(true)}>{t("ai.removeKey")}</button>
          )}
          {configured && confirmRemove && (
            <>
              <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--danger)] px-4 text-sm font-bold text-white disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {remove.isPending ? t("ai.removing") : t("ai.yesRemove")}
              </button>
              <button type="button" className={btnGhost} onClick={() => setConfirmRemove(false)}>{t("ai.keepKey")}</button>
            </>
          )}
        </div>
      </form>
      {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
    </article>
  );
}

function AwinApiCard({ status }: { status: RetailerApiStatus["awin"] | undefined }) {
  useLang();
  const queryClient = useQueryClient();
  const [publisherId, setPublisherId] = useState("");
  const [feedApiKey, setFeedApiKey] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const configured = status?.configured === true;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["retailer-apis"] });
  const save = useMutation({
    mutationFn: async () => api.saveAwinCredentials({ publisherId: publisherId.trim(), feedApiKey: feedApiKey.trim() }),
    onSuccess: () => { setPublisherId(""); setFeedApiKey(""); setMsg(t("ai.keySaved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const test = useMutation({
    mutationFn: async () => api.testRetailerApi({ retailer: "awin" }),
    onSuccess: (r) => { setMsg(r.message); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const remove = useMutation({
    mutationFn: async () => api.removeAwinCredentials({}),
    onSuccess: () => { setConfirmRemove(false); setMsg(t("ai.keyRemoved")); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const steps = t("rapi.awin.steps").split("\n");
  return (
    <article className="rounded-[24px] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-display flex-1 text-base font-extrabold text-[var(--text)]">{t("rapi.awin.name")}</h4>
        <RapiChip configured={configured} lastTestOk={status?.lastTestOk ?? null} />
      </div>
      <p className="mt-1.5 text-sm text-[var(--text)]">{t("rapi.awin.powers")}</p>
      {configured && status?.publisherId && (
        <p className="mt-2 text-sm text-[var(--dim)]">{t("rapi.awin.savedLine", { id: status.publisherId })}</p>
      )}
      {configured && status && status.advertisers.length > 0 && (
        <p className="mt-1 text-sm text-[var(--dim)]">{t("rapi.awin.advertisers", { names: status.advertisers.join(", ") })}</p>
      )}
      {status?.lastTestMessage && status.lastTestOk === false && (
        <p className="mt-1 text-sm text-[var(--danger)]">{status.lastTestMessage}</p>
      )}
      <ol className="mt-3 grid gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2 text-sm text-[var(--text)]">
            <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[11px] font-black">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a href="https://help.awin.com/developers/docs/downloading-a-list-of-your-product-feeds" target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--text)] underline decoration-[#cdf463] decoration-2 underline-offset-4">
        {t("rapi.awin.link")} <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
      <form
        className="mt-2 grid gap-2 sm:grid-cols-2"
        onSubmit={(e) => { e.preventDefault(); if (publisherId.trim() && feedApiKey.trim()) save.mutate(); }}
      >
        <Field label={t("rapi.awin.publisherId")}><input aria-label={t("rapi.awin.publisherId")} {...FIELDS.saveAwinCredentials.publisherId} className={inputCls} value={publisherId} onChange={(e) => setPublisherId(e.target.value)} autoComplete="off" inputMode="numeric" /></Field>
        <Field label={t("rapi.awin.feedKey")}><input aria-label={t("rapi.awin.feedKey")} {...FIELDS.saveAwinCredentials.feedApiKey} type="password" className={inputCls} value={feedApiKey} onChange={(e) => setFeedApiKey(e.target.value)} autoComplete="off" /></Field>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" className={btnPrimary} disabled={save.isPending || !publisherId.trim() || !feedApiKey.trim()}>
            {save.isPending ? t("ai.savingKey") : t("ai.saveKey")}
          </button>
          <button type="button" className={btnGhost} disabled={!configured || test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? t("ai.testing") : t("ai.testBtn")}
          </button>
          {configured && !confirmRemove && (
            <button type="button" className={btnGhost} onClick={() => setConfirmRemove(true)}>{t("ai.removeKey")}</button>
          )}
          {configured && confirmRemove && (
            <>
              <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--danger)] px-4 text-sm font-bold text-white disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {remove.isPending ? t("ai.removing") : t("ai.yesRemove")}
              </button>
              <button type="button" className={btnGhost} onClick={() => setConfirmRemove(false)}>{t("ai.keepKey")}</button>
            </>
          )}
        </div>
      </form>
      {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
    </article>
  );
}

function RetailerApiConnections({ go }: { go: (tab: Tab) => void }) {
  useLang();
  const q = useQuery({ queryKey: ["retailer-apis"], queryFn: () => api.getRetailerApiConnections({}) });
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("rapi.title")}>
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Plug className="h-5 w-5" aria-hidden /> {t("rapi.title")}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("rapi.intro")}</p>
      {q.isPending && <p className="mt-3 text-sm text-[var(--dim)]">{t("ai.loading")}</p>}
      {q.isError && <p className="mt-3 text-sm text-[var(--danger)]">{t("ai.loadErr")}</p>}
      {q.data && (
        <div className="mt-4 grid gap-3">
          <EbayApiCard status={q.data.ebay} go={go} />
          <AmazonApiCard status={q.data.amazon} />
          <AwinApiCard status={q.data.awin} />
          {["OTTO", t("rapi.mms")].map((name) => (
            <div key={name} className="flex flex-wrap items-center gap-2 rounded-[20px] bg-[var(--surface-2)] px-4 py-3">
              <span className="font-display text-sm font-extrabold text-[var(--text)]">{name}</span>
              <span className="min-w-0 flex-1 text-xs text-[var(--dim)]">{t("rapi.gatedBody")}</span>
              <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--dim)]">{t("conn.state.partner")}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Language picker — a button + listbox (not a native <select>) so it is
// fully operable by touch, keyboard and automated checks alike. Shows
// each language's own name; the choice persists through the same
// handlers the native selects used (header/menu: changeLanguage;
// profile: form + onLanguage).
// Anchored popover positioning: measure the anchor button and return a
// viewport-clamped `position: fixed` style for a panel rendered through
// a portal. This is what keeps dropdowns fully on screen everywhere:
// absolute positioning inside the header menu / footer used to push
// panels off the right edge (worst in RTL) or off the bottom of the
// phone screen, so menus looked half cut. The panel width is capped to
// the viewport and its left edge is clamped with a 12px margin on both
// sides, in LTR and RTL alike.
function useAnchoredPanel(open: boolean, anchorRef: { current: HTMLElement | null }, panelWidth: number, dropUp?: boolean): CSSProperties | null {
  const [style, setStyle] = useState<CSSProperties | null>(null);
  useEffect(() => {
    if (!open) { setStyle(null); return; }
    const el = anchorRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      const w = Math.min(panelWidth, window.innerWidth - 24);
      const left = Math.min(Math.max(12, r.right - w), window.innerWidth - w - 12);
      setStyle(dropUp
        ? { position: "fixed", left, width: w, bottom: window.innerHeight - r.top + 8, zIndex: 90 }
        : { position: "fixed", left, width: w, top: r.bottom + 8, zIndex: 90 });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open, dropUp, panelWidth, anchorRef]);
  return style;
}

// Shared dismissal for anchored popovers: tap outside (the panel lives
// in a portal, so both the anchor root and the panel are checked),
// Escape, and page scroll (scrolling inside the panel itself is fine).
function usePopoverDismiss(open: boolean, onClose: () => void, refs: { current: HTMLElement | null }[]) {
  useEffect(() => {
    if (!open) return;
    const openedAt = Date.now();
    const inside = (target: EventTarget | null) => {
      const node = target as Node | null;
      return !!node && refs.some((r) => r.current?.contains(node));
    };
    const onDown = (e: PointerEvent) => { if (!inside(e.target)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    // Mobile browsers fire a small scroll adjustment in the same
    // gesture as the tap that OPENS the popover (layout shift, the
    // sticky header settling, the tap highlight) — with no grace
    // window that scroll closed the panel in the same tap, so the
    // bell / language menu looked dead ("tap does nothing"). Scroll
    // only dismisses once the popover has been open a beat.
    const onScroll = (e: Event) => { if (Date.now() - openedAt < 450) return; if (!inside(e.target)) onClose(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);
}

function LanguagePicker({
  value,
  onChange,
  surface,
  dropUp,
}: {
  value: Lang;
  onChange: (l: Lang) => void;
  surface: "header" | "plain";
  // Open the list upward — used at the bottom of the menu, where a
  // downward list would run off the bottom of the screen.
  dropUp?: boolean;
}) {
  useLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  // The list is rendered through a portal with viewport-clamped fixed
  // positioning (see useAnchoredPanel): it can never be clipped by an
  // ancestor, pushed off the side of the phone, or hidden behind the
  // bottom tab bar — in LTR, RTL, light and dark.
  const panelStyle = useAnchoredPanel(open, btnRef, 256, dropUp);
  usePopoverDismiss(open, () => setOpen(false), [rootRef, panelRef]);
  const current = LANGS.find((l) => l.code === value) ?? LANGS[0]!;
  const btnCls =
    surface === "header"
      ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--header-chip)] px-3 text-sm font-bold text-[var(--header-text)] ring-1 ring-[var(--border)]"
      : "flex min-h-11 w-full items-center justify-between gap-2 rounded-[16px] border border-black/5 dark:border-white/10 bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)]";
  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("header.language")}
        onClick={() => setOpen((o) => !o)}
        className={btnCls}
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Globe className="h-4 w-4 shrink-0" aria-hidden />
          <span className="whitespace-nowrap">{current.native}</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && panelStyle && createPortal(
          <ul
            ref={panelRef}
            role="listbox"
            aria-label={t("header.language")}
            style={panelStyle}
            className="max-h-[min(26rem,70vh)] overflow-y-auto rounded-[20px] bg-[var(--surface)] p-1.5 text-[var(--text)] shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-black/10"
          >
            {LANGS.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l.code === value}
                  onClick={() => {
                    onChange(l.code);
                    setOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-start text-sm font-semibold hover:bg-[var(--surface-2)] ${l.code === value ? "bg-[var(--surface-2)]" : ""}`}
                >
                  <span className="whitespace-nowrap">
                    {l.native} <span className="font-normal text-[var(--dim)]">— {l.label}</span>
                  </span>
                  {l.code === value && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>, document.body)}
    </div>
  );
}

// ------------------------------------------------------- Negotiations
type Negotiation = ApiResponse<typeof api, "listNegotiations">["negotiations"][number];

function NegotiationCard({ n, bestCounter }: { n: Negotiation; bestCounter: boolean }) {
  useLang();
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const drafts = n.log.filter((l) => l.kind.startsWith("draft"));
  const replies = n.log.filter((l) => l.kind === "reply");
  const logReply = useMutation({
    mutationFn: async () => api.logSellerReply({ id: n.id, text: replyText.trim() }),
    onSuccess: (r) => {
      setReplyText("");
      setMsg(r.suggestedCounterCents != null ? t("neg.suggested", { amount: fmt(r.suggestedCounterCents) }) : null);
      queryClient.invalidateQueries();
    },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const setStatus = useMutation({
    mutationFn: async (s: "sent" | "countered" | "accepted" | "rejected") => api.setNegotiationStatus({ id: n.id, status: s }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const accept = useMutation({
    mutationFn: async () => api.acceptNegotiation({ id: n.id, ...(n.sellerOfferCents != null ? { agreedPriceCents: n.sellerOfferCents } : {}) }),
    onSuccess: () => { setMsg(t("neg.accepted")); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const statusLabel = t(`neg.state.${n.status}`);
  return (
    <article className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-lg font-extrabold text-[var(--text)]">{dealTitle(n.productName)}</h4>
          <p className="text-sm text-[var(--dim)]"><RetailerLogo name={n.retailer} />{n.retailer}{n.groupBuyId ? ` · ${t("neg.groupLeverage")}` : ""}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${bestCounter ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
          {bestCounter ? `${t("neg.bestCounter")} · ` : ""}{statusLabel}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {[
          { label: t("neg.opening"), value: n.openingCents != null ? fmt(n.openingCents) : "—" },
          { label: t("neg.landing"), value: n.landingLowCents != null && n.landingHighCents != null ? `${fmt(n.landingLowCents)} – ${fmt(n.landingHighCents)}` : "—" },
          { label: t("neg.walkaway"), value: n.walkawayCents != null ? fmt(n.walkawayCents) : "—" },
          { label: t("neg.bestVerified"), value: n.bestVerifiedCents != null ? fmt(n.bestVerifiedCents) : "—" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-[var(--surface-2)] px-3 py-2">
            <dt className="text-xs font-medium text-[var(--dim)]">{s.label}</dt>
            <dd className="font-display text-base font-extrabold text-[var(--text)]">{s.value}</dd>
          </div>
        ))}
      </dl>
      {n.sellerOfferCents != null && (
        <p className="mt-2 text-sm font-bold text-[var(--text)]">{t("neg.sellerOffer", { amount: fmt(n.sellerOfferCents) })}</p>
      )}
      {drafts.length > 0 && (
        <div className="mt-3 grid gap-2">
          {drafts.map((d, i) => (
            <div key={`${d.kind}-${i}`} className="rounded-2xl bg-[var(--surface-2)] p-3">
              <p className="text-xs font-bold text-[var(--dim)]">{t(`neg.draft.${d.kind}`)}{d.priceCents != null ? ` · ${fmt(d.priceCents)}` : ""}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text)]">{d.text}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={btnGhost} onClick={async () => { const r = await shareText(n.productName, d.text); setMsg(r === "copied" ? t("chat.copied") : null); if (r !== "failed" && n.status === "draft") setStatus.mutate("sent"); }}>
                  <Send className="h-4 w-4" aria-hidden /> {t("neg.send")}
                </button>
                {n.productUrl && (
                  <a href={safeHref(n.productUrl) ?? undefined} target="_blank" rel="noreferrer" className={btnGhost}>{t("neg.openSeller")}</a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {replies.length > 0 && (
        <div className="mt-2 grid gap-1">
          {replies.map((r, i) => (
            <p key={i} className="rounded-2xl bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]">
              <span className="font-bold">{n.retailer}: </span>{r.text}{r.priceCents != null ? ` (${fmt(r.priceCents)})` : ""}
            </p>
          ))}
        </div>
      )}
      {n.status !== "bought" && n.status !== "rejected" && (
        <div className="mt-3 grid gap-2">
          <label htmlFor={`reply-${n.id}`} className={labelCls}>{t("neg.logReply")}</label>
          <textarea id={`reply-${n.id}`} {...FIELDS.logSellerReply.text} className={inputCls} rows={2} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={t("neg.logReplyPh")} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => logReply.mutate()} disabled={logReply.isPending || replyText.trim().length < 2}>
              <Sparkles className="h-4 w-4" aria-hidden /> {logReply.isPending ? t("neg.analysing") : t("neg.logBtn")}
            </button>
            {n.sellerOfferCents != null && (
              <button type="button" className={btnGhost} onClick={() => accept.mutate()} disabled={accept.isPending}>
                <Check className="h-4 w-4" aria-hidden /> {t("neg.accept")}
              </button>
            )}
            <button type="button" className={btnGhost} onClick={() => setStatus.mutate("rejected")} disabled={setStatus.isPending}>{t("neg.reject")}</button>
          </div>
        </div>
      )}
      {n.status === "bought" && n.agreedPriceCents != null && (
        <p className="mt-2 text-sm font-bold text-[var(--text)]">{t("neg.boughtLine", { amount: fmt(n.agreedPriceCents) })}</p>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{msg}</p>}
    </article>
  );
}

function NegotiationsSection() {
  useLang();
  const queryClient = useQueryClient();
  const negs = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  const [product, setProduct] = useState("");
  const [retailer, setRetailer] = useState("");
  const [target, setTarget] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const create = useMutation({
    mutationFn: async () => api.createNegotiation({
      productName: product.trim(),
      retailer: retailer.trim(),
      ...(parseEurToCents(target) != null ? { targetPriceCents: parseEurToCents(target)! } : {}),
    }),
    onSuccess: () => { setProduct(""); setRetailer(""); setTarget(""); setMsg(null); setShowCreate(false); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const list = negs.data?.negotiations ?? [];
  // Best counter per product: the lowest seller offer wins the badge.
  const bestByProduct = new Map<string, number>();
  for (const n of list) {
    if (n.sellerOfferCents != null) {
      const cur = bestByProduct.get(n.productName);
      if (cur == null || n.sellerOfferCents < cur) bestByProduct.set(n.productName, n.sellerOfferCents);
    }
  }
  return (
    <section className="grid gap-3" aria-label={t("neg.title")}>
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><MessagesSquare className="h-5 w-5" aria-hidden /> {t("neg.title")}</h3>
      <p className="text-sm text-[var(--dim)]">{t("neg.intro")}</p>
      {!showCreate && (
        <div>
          <button type="button" className={btnPrimary} aria-expanded={false} onClick={() => setShowCreate(true)}>
            <Sparkles className="h-4 w-4" aria-hidden /> {t("neg.prepare")}
          </button>
        </div>
      )}
      {showCreate && (
      <form className="grid gap-3 rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (product.trim().length >= 2 && retailer.trim()) create.mutate(); }}>
        <Field label={t("form.productName")}><input aria-label={t("form.productName")} {...FIELDS.createNegotiation.productName} className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} placeholder={t("neg.productPh")} /></Field>
        <Field label={t("neg.seller")}><input aria-label={t("neg.seller")} {...FIELDS.createNegotiation.retailer} className={inputCls} value={retailer} onChange={(e) => setRetailer(e.target.value)} placeholder={t("neg.sellerPh")} /></Field>
        <Field label={t("neg.target")}><input aria-label={t("neg.target")} className={inputCls} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="180" /></Field>
        <div className="flex flex-wrap gap-2 sm:col-span-3">
          <button type="submit" className={btnPrimary} disabled={create.isPending || product.trim().length < 2 || !retailer.trim()}>
            <Sparkles className="h-4 w-4" aria-hidden /> {create.isPending ? t("neg.preparing") : t("neg.prepare")}
          </button>
          <button type="button" className={btnGhost} onClick={() => setShowCreate(false)}>{t("common.cancel")}</button>
        </div>
      </form>
      )}
      {msg && <p role="alert" className="text-sm text-[var(--danger)]">{msg}</p>}
      {list.length === 0 && !negs.isPending && <p className="text-sm text-[var(--dim)]">{t("neg.empty")}</p>}
      {list.map((n) => (
        <NegotiationCard key={n.id} n={n} bestCounter={n.sellerOfferCents != null && bestByProduct.get(n.productName) === n.sellerOfferCents && list.filter((x) => x.productName === n.productName && x.sellerOfferCents != null).length > 1} />
      ))}
    </section>
  );
}

// --------------------------------------------------------- Group buys
type GroupBuy = ApiResponse<typeof api, "listGroupBuys">["groups"][number];

function GroupBuyCard({ g }: { g: GroupBuy }) {
  useLang();
  const queryClient = useQueryClient();
  const [agreedPrice, setAgreedPrice] = useState("");
  const [agreedUrl, setAgreedUrl] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const setStatus = useMutation({
    mutationFn: async (p: { status: "negotiating" | "secured" | "closed"; price?: number; url?: string }) =>
      api.setGroupBuyStatus({ id: g.id, status: p.status, ...(p.price != null ? { agreedPriceCents: p.price } : {}), ...(p.url ? { agreedUrl: p.url } : {}) }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const pack = useMutation({
    mutationFn: async () => {
      // Find (or run) a deal search so the pack uses verified prices
      // and a real retailer — fully automatic from the group alone.
      const deals = await api.listDealRequests({ limit: 30 });
      let deal = deals.deals.find((d) => d.query.trim().toLowerCase() === g.productName.trim().toLowerCase() && d.offers.length > 0);
      if (!deal) {
        const res = await api.runDealSearch({ query: g.productName, ...(g.targetPriceCents != null ? { budgetCents: g.targetPriceCents } : {}), language: localeOf(getLang()) });
        deal = res.deal;
      }
      const best = clientBestOffer(deal.offers, deal.query);
      if (!best) throw new Error(t("group.noOffers"));
      return api.createNegotiation({
        productName: g.productName,
        retailer: best.retailer,
        groupBuyId: g.id,
        dealRequestId: deal.id > 0 ? deal.id : undefined,
        ...(g.targetPriceCents != null ? { targetPriceCents: g.targetPriceCents } : {}),
      });
    },
    onSuccess: () => { setMsg(t("group.packReady")); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const combined = g.targetPriceCents != null ? g.targetPriceCents * g.memberCount : null;
  return (
    <article className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-lg font-extrabold text-[var(--text)]">{g.productName}</h4>
          <p className="text-sm text-[var(--dim)]">
            {t("group.members", { n: String(g.memberCount) })}{combined != null ? ` · ${t("group.combined", { amount: fmt(combined) })}` : ""}{g.targetPriceCents != null ? ` · ${t("group.target", { amount: fmt(g.targetPriceCents) })}` : ""}
          </p>
          <p className="text-xs text-[var(--dim)]">{g.members.join(", ")}</p>
        </div>
        <span className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-bold text-[var(--text)]">{t(`group.state.${g.status}`)}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-2xl bg-[var(--surface-2)] px-4 py-2 font-display text-xl font-black tracking-[0.2em] text-[var(--text)]">{g.code}</span>
        <button type="button" className={btnGhost} onClick={async () => { const r = await shareText(g.productName, t("group.inviteText", { product: g.productName, code: g.code })); setMsg(r === "copied" ? t("chat.copied") : null); }}>
          <Send className="h-4 w-4" aria-hidden /> {t("group.invite")}
        </button>
        {(g.status === "gathering" || g.status === "negotiating") && (
          <button type="button" className={btnGhost} onClick={() => pack.mutate()} disabled={pack.isPending}>
            <MessagesSquare className="h-4 w-4" aria-hidden /> {pack.isPending ? t("neg.preparing") : t("group.pack")}
          </button>
        )}
      </div>
      {g.status === "negotiating" && (
        <form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const p = parseEurToCents(agreedPrice); if (p != null) setStatus.mutate({ status: "secured", price: p, url: agreedUrl.trim() || undefined }); }}>
          <Field label={t("group.agreedPrice")}><input aria-label={t("group.agreedPrice")} className={inputCls} inputMode="decimal" value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} /></Field>
          <Field label={t("group.agreedUrl")}><input aria-label={t("group.agreedUrl")} className={inputCls} value={agreedUrl} onChange={(e) => setAgreedUrl(e.target.value)} placeholder="https://" /></Field>
          <div className="sm:col-span-2"><button type="submit" className={btnGhost} disabled={setStatus.isPending}><Check className="h-4 w-4" aria-hidden /> {t("group.secure")}</button></div>
        </form>
      )}
      {g.status === "secured" && g.agreedPriceCents != null && (
        <p className="mt-2 text-sm font-bold text-[var(--text)]">
          {t("group.securedLine", { amount: fmt(g.agreedPriceCents) })}{" "}
          {safeHref(g.agreedUrl) && <a href={safeHref(g.agreedUrl)!} target="_blank" rel="noreferrer" className="underline decoration-[var(--accent)] underline-offset-2">{t("group.openDeal")}</a>}
        </p>
      )}
      {(g.status === "gathering" || g.status === "negotiating" || g.status === "secured") && (
        <button type="button" className={`${btnGhost} mt-2`} onClick={() => setStatus.mutate({ status: "closed" })} disabled={setStatus.isPending}>{t("group.close")}</button>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{msg}</p>}
    </article>
  );
}

function GroupBuysSection() {
  useLang();
  const queryClient = useQueryClient();
  const groups = useQuery({ queryKey: ["group-buys"], queryFn: () => api.listGroupBuys({}) });
  const deals = useQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({ limit: 30 }) });
  const [product, setProduct] = useState("");
  const [target, setTarget] = useState("");
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: async () => api.createGroupBuy({
      productName: product.trim(),
      creatorName: name.trim(),
      ...(parseEurToCents(target) != null ? { targetPriceCents: parseEurToCents(target)! } : {}),
    }),
    onSuccess: () => { setProduct(""); setTarget(""); setMsg(null); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const join = useMutation({
    mutationFn: async () => api.joinGroupBuy({ code: joinCode.trim(), name: name.trim() }),
    onSuccess: (r) => {
      if (!r.group) { setMsg(t("group.notFound")); return; }
      setJoinCode("");
      setMsg(null);
      queryClient.invalidateQueries();
    },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const startFromDeal = useMutation({
    mutationFn: async (d: { id: number; query: string; budgetCents: number | null }) => api.createGroupBuy({
      productName: dealTitle(d.query),
      creatorName: name.trim(),
      dealRequestId: d.id,
      ...(d.budgetCents != null ? { targetPriceCents: d.budgetCents } : {}),
    }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const list = groups.data?.groups ?? [];
  return (
    <section className="grid gap-3" aria-label={t("group.title")}>
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><Users className="h-5 w-5" aria-hidden /> {t("group.title")}</h3>
      <p className="text-sm text-[var(--dim)]">{t("group.intro")}</p>
      <div className="grid gap-3 rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t("form.productName")}><input aria-label={t("form.productName")} {...FIELDS.createGroupBuy.productName} className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
          <Field label={t("group.targetPrice")}><input aria-label={t("group.targetPrice")} className={inputCls} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="180" /></Field>
          <Field label={t("group.yourName")}><input aria-label={t("group.yourName")} {...FIELDS.createGroupBuy.creatorName} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => create.mutate()} disabled={create.isPending || product.trim().length < 2 || !name.trim()}>
            <Plus className="h-4 w-4" aria-hidden /> {t("group.create")}
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t("group.joinCode")}><input aria-label={t("group.joinCode")} {...FIELDS.joinGroupBuy.code} className={inputCls} value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="ABC123" /></Field>
          <button type="button" className={btnGhost} onClick={() => join.mutate()} disabled={join.isPending || joinCode.trim().length < 4 || !name.trim()}>{t("group.join")}</button>
        </div>
        {(deals.data?.deals ?? []).filter((d) => d.offers.length > 0).length > 0 && (
          <div>
            <span className={labelCls}>{t("group.fromDeal")}</span>
            <div className="flex flex-wrap gap-2">
              {(deals.data?.deals ?? []).filter((d) => d.offers.length > 0).slice(0, 4).map((d) => (
                <button key={d.id} type="button" className={btnGhost} disabled={!name.trim() || startFromDeal.isPending} onClick={() => startFromDeal.mutate(d)}>
                  <Users className="h-4 w-4" aria-hidden /> {dealTitle(d.query)}
                </button>
              ))}
            </div>
            {!name.trim() && <p className="mt-1 text-xs text-[var(--dim)]">{t("group.nameFirst")}</p>}
          </div>
        )}
      </div>
      {msg && <p role="alert" className="text-sm text-[var(--danger)]">{msg}</p>}
      {list.length === 0 && !groups.isPending && <p className="text-sm text-[var(--dim)]">{t("group.empty")}</p>}
      {list.map((g) => <GroupBuyCard key={g.id} g={g} />)}
    </section>
  );
}

// ------------------------------------------------- Push alerts (Profile)
// Real Web Push on THIS device, free and standard: the browser asks
// permission, Owlget registers its service worker, subscribes with
// the server's VAPID public key, and stores the subscription
// server-side. Price-drop / protection alerts then arrive even when
// Owlget is closed. Until the owner generates the (free) VAPID keys
// in Admin, the row says so plainly and the in-app bell is where
// alerts appear — nothing ever claims a push was sent when it wasn't.
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function keyToBase64Url(key: ArrayBuffer | null): string {
  if (!key) return "";
  const bytes = new Uint8Array(key);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return window.btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function registerPushWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(pushWorkerUrl, { scope: "./" });
}
function PushAlertsRow() {
  useLang();
  const queryClient = useQueryClient();
  const setupQ = useQuery({ queryKey: ["alert-setup"], queryFn: () => api.getAlertSetup({}) });
  const supported = typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
  const [perm, setPerm] = useState<string>(() => (typeof Notification !== "undefined" ? Notification.permission : "unsupported"));
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const setup = setupQ.data;
  const isIos = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    navigator.serviceWorker.getRegistration("./")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => { if (!cancelled) setSubscribed(sub != null); })
      .catch(() => { if (!cancelled) setSubscribed(false); });
    return () => { cancelled = true; };
  }, [supported]);

  async function enable() {
    if (!supported || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const permission = await Notification.requestPermission();
      setPerm(permission);
      if (permission !== "granted") return;
      if (!setup?.vapidPublicKey) {
        setMsg(t("push.waitingKeys"));
        return;
      }
      const reg = await registerPushWorker();
      await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub = existing ?? (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(setup.vapidPublicKey) as BufferSource,
      }));
      await api.savePushSubscription({
        endpoint: sub.endpoint,
        p256dh: keyToBase64Url(sub.getKey("p256dh")),
        auth: keyToBase64Url(sub.getKey("auth")),
        userAgent: navigator.userAgent.slice(0, 300),
      });
      setSubscribed(true);
      setMsg(t("push.enabledMsg"));
      queryClient.invalidateQueries({ queryKey: ["alert-setup"] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : t("push.enableFail"));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (!supported || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("./");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await api.deletePushSubscription({ endpoint: sub.endpoint }).catch(() => undefined);
        await sub.unsubscribe().catch(() => false);
      }
      setSubscribed(false);
      setMsg(t("push.disabledMsg"));
      queryClient.invalidateQueries({ queryKey: ["alert-setup"] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const test = useMutation({
    mutationFn: async () => api.sendTestPush({}),
    onSuccess: (r) => setMsg(r.message),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });

  return (
    <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
      <div className="flex min-h-11 flex-wrap items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-[var(--text)]">{t("push.title")}</span>
          <span className="block text-xs leading-relaxed text-[var(--dim)]">{t("push.hint")}</span>
        </span>
        {!supported ? (
          <span className="shrink-0 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]">{t("push.unsupported")}</span>
        ) : subscribed ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {t("push.on")}</span>
        ) : (
          <button type="button" className={btnGhost} disabled={busy} onClick={() => void enable()}>{busy ? t("push.enabling") : t("push.enable")}</button>
        )}
      </div>
      {supported && subscribed && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} disabled={test.isPending} onClick={() => test.mutate()}>{test.isPending ? t("ai.testing") : t("push.testBtn")}</button>
          <button type="button" className={btnGhost} disabled={busy} onClick={() => void disable()}>{t("push.disable")}</button>
        </div>
      )}
      {supported && perm === "denied" && <p role="status" className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t("push.denied")}</p>}
      {supported && isIos && !standalone && <p role="status" className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t("push.iosHint")}</p>}
      {supported && setup && !setup.vapidConfigured && <p role="status" className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t("push.waitingKeys")}</p>}
      {setup && setup.subscriptionCount > 0 && <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{t("push.deviceCount", { n: String(setup.subscriptionCount) })}</p>}
      {msg && <p role="status" className="mt-2 text-xs font-semibold leading-relaxed text-[var(--text)]">{msg}</p>}
      {setup && <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{setup.emailProviderSet ? t("push.emailReady") : t("push.emailWaiting")}</p>}
    </div>
  );
}

// ------------------------------------------------- Push alerts (Admin)
// Owner setup for free Web Push: one tap generates the VAPID key pair
// server-side (or paste your own / use deployment env vars), then
// every device enables push in Profile → Notifications and price-drop
// alerts are delivered by the browser's own push service — no vendor,
// no per-message cost.
function PushAdminCard() {
  useLang();
  const queryClient = useQueryClient();
  const setupQ = useQuery({ queryKey: ["alert-setup"], queryFn: () => api.getAlertSetup({}) });
  const [subject, setSubject] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const setup = setupQ.data;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["alert-setup"] });
    queryClient.invalidateQueries({ queryKey: ["production-config"] });
  };
  const generate = useMutation({
    mutationFn: async () => api.generateVapidKeys({ subject: subject.trim() || undefined }),
    onSuccess: (r) => { setMsg(r.message); setConfirmRotate(false); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const saveOwn = useMutation({
    mutationFn: async () => api.saveVapidKeys({ publicKey: publicKey.trim(), privateKey: privateKey.trim(), subject: subject.trim() || undefined }),
    onSuccess: (r) => { setMsg(r.message); if (r.ok) { setPublicKey(""); setPrivateKey(""); } refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const remove = useMutation({
    mutationFn: async () => api.removeVapidKeys({}),
    onSuccess: () => { setMsg(t("pushAdmin.removed")); setConfirmRemove(false); refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const test = useMutation({
    mutationFn: async () => api.sendTestPush({}),
    onSuccess: (r) => setMsg(r.message),
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("pushAdmin.title")}>
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Bell className="h-5 w-5" aria-hidden /> {t("pushAdmin.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("pushAdmin.body")}</p>
      {setup && (
        <p className="mt-3 inline-flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
          {setup.vapidConfigured ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {t(setup.vapidSource === "env" ? "pushAdmin.sourceEnv" : "pushAdmin.sourceSaved")}</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fdeeda] px-2.5 py-1 text-xs font-extrabold text-black">{t("pushAdmin.notSet")}</span>
          )}
          <span className="text-xs font-semibold text-[var(--dim)]">{t("push.deviceCount", { n: String(setup.subscriptionCount) })}</span>
        </p>
      )}
      <div className="mt-3 grid gap-2">
        <Field label={t("pushAdmin.subject")}><input aria-label={t("pushAdmin.subject")} {...FIELDS.generateVapidKeys.subject} className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="mailto:you@example.com" autoComplete="off" /></Field>
        <div className="flex flex-wrap items-center gap-2">
          {!setup?.vapidConfigured || confirmRotate ? (
            <button type="button" className={btnPrimary} disabled={generate.isPending} onClick={() => generate.mutate()}>
              {generate.isPending ? t("pushAdmin.generating") : setup?.vapidConfigured ? t("pushAdmin.rotateYes") : t("pushAdmin.generate")}
            </button>
          ) : (
            <button type="button" className={btnGhost} onClick={() => setConfirmRotate(true)}>{t("pushAdmin.rotate")}</button>
          )}
          {confirmRotate && <button type="button" className={btnGhost} onClick={() => setConfirmRotate(false)}>{t("ai.keepKey")}</button>}
          <button type="button" className={btnGhost} disabled={test.isPending} onClick={() => test.mutate()}>{test.isPending ? t("ai.testing") : t("push.testBtn")}</button>
          {setup?.vapidSource === "saved" && !confirmRemove && (
            <button type="button" className={btnGhost} onClick={() => setConfirmRemove(true)}>{t("ai.removeKey")}</button>
          )}
          {confirmRemove && (
            <>
              <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--danger)] px-4 text-sm font-bold text-white disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate()}>{t("ai.yesRemove")}</button>
              <button type="button" className={btnGhost} onClick={() => setConfirmRemove(false)}>{t("ai.keepKey")}</button>
            </>
          )}
        </div>
        {confirmRotate && <p role="status" className="text-xs leading-relaxed text-[var(--dim)]">{t("pushAdmin.rotateWarn")}</p>}
        <details className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
          <summary className="min-h-11 cursor-pointer text-sm font-bold text-[var(--text)]">{t("pushAdmin.ownKeys")}</summary>
          <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); if (publicKey.trim() && privateKey.trim()) saveOwn.mutate(); }}>
            <Field label={t("pushAdmin.publicKey")}><input aria-label={t("pushAdmin.publicKey")} {...FIELDS.saveVapidKeys.publicKey} className={inputCls} value={publicKey} onChange={(e) => setPublicKey(e.target.value)} autoComplete="off" /></Field>
            <Field label={t("pushAdmin.privateKey")}><input aria-label={t("pushAdmin.privateKey")} {...FIELDS.saveVapidKeys.privateKey} type="password" className={inputCls} value={privateKey} onChange={(e) => setPrivateKey(e.target.value)} autoComplete="off" /></Field>
            <div><button type="submit" className={btnGhost} disabled={saveOwn.isPending || !publicKey.trim() || !privateKey.trim()}>{t("ai.saveKey")}</button></div>
          </form>
        </details>
      </div>
      {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
    </section>
  );
}

// --------------------------------------------- Installable web app (PWA)
// The install card on the App page: captures the browser's real
// beforeinstallprompt when it fires (Chrome/Edge/Android), reports
// the already-installed state in standalone mode, and otherwise
// shows the exact per-platform Add-to-Home-Screen steps. No fake
// store buttons, no simulated install.
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
function InstallAppCard() {
  useLang();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => {
    try {
      return window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    } catch { return false; }
  });
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const isIos = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <section className="rounded-[22px] bg-[var(--surface-2)] p-4" aria-label={t("pwa.title")}>
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Download className="h-5 w-5" aria-hidden /> {t("pwa.title")}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t("pwa.body")}</p>
      {installed ? (
        <p role="status" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#cdf463] px-3 py-1.5 text-sm font-extrabold text-black"><Check className="h-4 w-4" aria-hidden /> {t("pwa.installed")}</p>
      ) : deferred ? (
        <button type="button" className={`${btnPrimary} mt-3`} onClick={async () => { try { await deferred.prompt(); const choice = await deferred.userChoice; if (choice.outcome === "accepted") setInstalled(true); } catch { /* prompt dismissed */ } setDeferred(null); }}>
          <Download className="h-4 w-4" aria-hidden /> {t("pwa.install")}
        </button>
      ) : (
        <ul className="mt-3 grid gap-1.5 text-sm leading-relaxed text-[var(--text)]">
          <li>{isIos ? t("pwa.iosSteps") : t("pwa.androidSteps")}</li>
          <li>{t("pwa.desktopSteps")}</li>
        </ul>
      )}
    </section>
  );
}

// ------------------------------------------------------------ Premium
function PremiumPage({ go }: { go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const wl = useQuery({ queryKey: ["premium-waitlist"], queryFn: () => api.getPremiumWaitlist({}) });
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const join = useMutation({
    mutationFn: async () => api.joinPremiumWaitlist({ email: email.trim() }),
    onSuccess: () => { setMsg(t("premium.joined")); queryClient.invalidateQueries({ queryKey: ["premium-waitlist"] }); },
    onError: () => setMsg(t("premium.errEmail")),
  });
  const saved = dash.data?.totalSavedCents ?? 0;
  const feats: { free: string; premium: string }[] = [
    { free: t("premium.f1f"), premium: t("premium.f1p") },
    { free: t("premium.f2f"), premium: t("premium.f2p") },
    { free: t("premium.f3f"), premium: t("premium.f3p") },
    { free: t("premium.f4f"), premium: t("premium.f4p") },
  ];
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <button type="button" onClick={() => go("home")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("info.back")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("info.back")}
      </button>
      <section className="hero-surface relative overflow-hidden rounded-[28px] p-6 text-[var(--hero-text)] shadow-[var(--shadow-card)]">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><Crown className="h-6 w-6" aria-hidden /></span>
          <h2 className="font-display mt-3 text-3xl font-black tracking-tight">{t("premium.title")}</h2>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-[var(--hero-sub)]">{t("premium.intro")}</p>
        </div>
      </section>
      <section className="rounded-[28px] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[24px] bg-[var(--surface-2)] p-5">
            <p className="font-display text-lg font-extrabold text-[var(--text)]">{t("premium.free")}</p>
            <p className="font-display mt-1 text-3xl font-black text-[var(--text)]">{t("premium.freePrice")}</p>
            <ul className="mt-3 grid gap-1.5 text-sm text-[var(--text)]">
              {feats.map((f) => <li key={f.free} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {f.free}</li>)}
            </ul>
          </div>
          <div className="rounded-[24px] bg-[#cdf463] p-5 text-black">
            <p className="font-display text-lg font-extrabold">{t("premium.premium")}</p>
            <p className="font-display mt-1 text-3xl font-black">{t("premium.price")}</p>
            <ul className="mt-3 grid gap-1.5 text-sm">
              {feats.map((f) => <li key={f.premium} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {f.premium}</li>)}
            </ul>
          </div>
        </div>
        <p className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--text)]">{t("premium.honest")}</p>
        <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
          <p className="text-sm font-bold text-[var(--text)]">{t("premium.setupTitle")}</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("premium.setupBody")}</p>
        </div>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) join.mutate(); else setMsg(t("premium.errEmail")); }}>
          <div className="min-w-0 flex-1">
            <Field label={t("premium.email")}><input aria-label={t("premium.email")} {...FIELDS.joinPremiumWaitlist.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          </div>
          <button type="submit" className={btnPrimary} disabled={join.isPending}>{join.isPending ? t("common.saving") : t("premium.join")}</button>
        </form>
        {msg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{msg}</p>}
        {wl.data && wl.data.count > 0 && <p className="mt-1 text-xs text-[var(--dim)]">{t("premium.count", { n: String(wl.data.count) })}</p>}
        {saved > 0 && (
          <div className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
            <p className="text-sm font-bold text-[var(--text)]">{t("premium.shareTitle", { amount: fmt(saved) })}</p>
            <p className="mt-0.5 text-sm text-[var(--dim)]">{t("premium.shareBody")}</p>
            <button type="button" className={`${btnGhost} mt-2`} onClick={() => void shareText("Owlget", t("premium.shareText", { amount: fmt(saved) }))}>
              <Send className="h-4 w-4" aria-hidden /> {t("premium.shareBtn")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------- AI connections page parts
// Social sign-in setup (owner): lives on the AI connections page, NOT
// in Profile. Client IDs are public identifiers, safe to store/show.
function OAuthSetupSection() {
  useLang();
  const queryClient = useQueryClient();
  const oauthCfg = useQuery({ queryKey: ["oauth-config"], queryFn: () => api.getOAuthConfig({}) });
  const [cfgInputs, setCfgInputs] = useState<Record<OAuthProvider, string>>({ google: "", facebook: "", apple: "" });
  const [cfgMsg, setCfgMsg] = useState<string | null>(null);
  const pageAddress = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";
  const saveCfg = useMutation({
    mutationFn: async (p: { provider: OAuthProvider; clientId: string }) => await api.saveOAuthConfig(p),
    onSuccess: () => {
      setCfgMsg(t("auth.savedCfg"));
      queryClient.invalidateQueries({ queryKey: ["oauth-config"] });
    },
    onError: () => setCfgMsg(t("auth.errGeneric")),
  });
  const providers: { id: OAuthProvider; label: string; steps: string; idLabel: string; saved: string | null | undefined }[] = [
    { id: "google", label: "Google", steps: t("auth.googleSteps"), idLabel: t("auth.googleId"), saved: oauthCfg.data?.googleClientId },
    { id: "facebook", label: "Facebook", steps: t("auth.facebookSteps"), idLabel: t("auth.facebookId"), saved: oauthCfg.data?.facebookAppId },
    { id: "apple", label: "Apple", steps: t("auth.appleSteps"), idLabel: t("auth.appleId"), saved: oauthCfg.data?.appleClientId },
  ];
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("auth.setupTitle")}>
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("auth.setupTitle")}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t("auth.setupIntro")}</p>
      <p className="mt-2 text-sm text-[var(--dim)]">
        {t("auth.redirectUri")} <span className="break-all font-semibold text-[var(--text)]">{pageAddress}</span>
      </p>
      <div className="mt-3 grid gap-4">
        {providers.map((p) => (
          <div key={p.id} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
            <p className="text-sm font-bold text-[var(--text)]">{p.label}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{p.steps}</p>
            {p.saved && <p className="mt-2 break-all text-xs font-semibold text-[var(--dim)]">{p.idLabel}: {p.saved}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                {...FIELDS.saveOAuthConfig.clientId}
                className={`${inputCls} min-w-0 flex-1`}
                value={cfgInputs[p.id]}
                onChange={(e) => setCfgInputs((c) => ({ ...c, [p.id]: e.target.value }))}
                placeholder={t("auth.clientIdPh")}
                aria-label={p.idLabel}
              />
              <button type="button" className={btnGhost} disabled={saveCfg.isPending} onClick={() => saveCfg.mutate({ provider: p.id, clientId: cfgInputs[p.id].trim() })}>
                {t("common.save")}
              </button>
            </div>
          </div>
        ))}
      </div>
      {cfgMsg && <p role="status" className="mt-3 text-sm font-semibold text-[var(--text)]">{cfgMsg}</p>}
    </section>
  );
}

// The separate AI connections page: every API key, usage meter and
// sign-in setup lives here — Profile stays clean.

// ------------------------------------------------------- Backend readiness
// Owner-only checklist: which production env vars / keys a live
// deployment has, booleans only (getProductionConfig never returns
// values). Keys saved in AI connections count as set, exactly like
// env vars — the two sources are merged here for one honest picture.
function ProductionReadiness() {
  useLang();
  const cfgQ = useQuery({ queryKey: ["production-config"], queryFn: () => api.getProductionConfig({}) });
  const aiQ = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const connected = (id: string) => aiQ.data?.providers.find((p) => p.id === id)?.connected === true;
  const cfg = cfgQ.data;
  const rows: { label: string; set: boolean }[] = cfg
    ? [
        { label: t("ready.database"), set: cfg.databaseUrlSet },
        { label: t("ready.authSecret"), set: cfg.authSecretSet },
        { label: t("ready.gemini"), set: cfg.envKeys.gemini || connected("gemini") },
        { label: t("ready.tavily"), set: cfg.envKeys.tavily || connected("tavily") },
        { label: t("ready.groq"), set: cfg.envKeys.groq || connected("groq") },
        { label: t("ready.cartesia"), set: cfg.envKeys.cartesia || connected("cartesia") },
        { label: t("ready.elevenlabs"), set: cfg.envKeys.elevenlabs || connected("elevenlabs") },
        { label: t("ready.openrouter"), set: cfg.envKeys.openrouter || connected("openrouter") },
        { label: t("ready.cloudflare"), set: cfg.envKeys.cloudflare || connected("cloudflare") },
        { label: t("ready.oauthGoogle"), set: cfg.oauth.google },
        { label: t("ready.oauthFacebook"), set: cfg.oauth.facebook },
        { label: t("ready.oauthApple"), set: cfg.oauth.apple },
        { label: t("ready.stripeSecret"), set: cfg.payments.stripeSecretSet },
        { label: t("ready.stripePublishable"), set: cfg.payments.stripePublishableSet },
        { label: t("ready.stripePrice"), set: cfg.payments.stripePriceSet },
        { label: t("ready.vapidPublic"), set: cfg.alerts.vapidPublicSet || cfg.alerts.vapidSavedInApp },
        { label: t("ready.vapidPrivate"), set: cfg.alerts.vapidPrivateSet || cfg.alerts.vapidSavedInApp },
        { label: t("ready.resend"), set: cfg.alerts.resendSet },
        { label: t("ready.awin"), set: cfg.integrations.awinSet },
        { label: t("ready.ebay"), set: cfg.integrations.ebaySet },
      ]
    : [];
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><ShieldCheck className="h-5 w-5" aria-hidden /> {t("ready.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("ready.intro")}</p>
      {cfgQ.isPending ? (
        <p className="mt-3 text-sm text-[var(--dim)]" role="status">…</p>
      ) : cfgQ.isError || !cfg ? (
        <p className="mt-3 text-sm font-medium text-[var(--danger)]" role="alert">{t("common.error")}</p>
      ) : (
        <ul className="mt-3 grid gap-1.5">
          {rows.map((r) => (
            <li key={r.label} className="flex min-h-11 items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
              <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--text)]">{r.label}</span>
              {r.set ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {t("ready.set")}</span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]"><X className="h-3.5 w-3.5" aria-hidden /> {t("ready.missing")}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">{t("ready.coreNote")}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{t("ready.launchNote")}</p>
    </section>
  );
}

// ------------------------------------------------------- Site check report
// The published result of the full-site bug + design test Omar asked
// for on 9 Dec 2026: every section driven on phone and desktop, in
// dark and light themes. Owner-only, like the rest of Admin — it is a
// working record, not customer marketing copy. EN/DE pairs, same
// pattern as the Roadmap above.
// ------------------------------------------------------- Error log
// Error visibility (launch checklist): the app records its own
// crashes and unhandled promise failures on THIS device (capped ring
// buffer in localStorage, newest first) and the owner reads them in
// Admin below — so a dead-button class of bug is visible without
// waiting for a user to report it. Nothing is transmitted anywhere;
// an external reporter (e.g. Sentry) can forward these later.
type ClientError = { at: number; message: string; source: "error" | "promise" | "manual" };
const ERROR_LOG_KEY = "owlget-errors-v1";
const ERROR_LOG_CAP = 25;
function readClientErrors(): ClientError[] {
  try {
    const raw = window.localStorage.getItem(ERROR_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e): e is ClientError => !!e && typeof e === "object" && typeof (e as ClientError).message === "string" && typeof (e as ClientError).at === "number")
      .slice(0, ERROR_LOG_CAP);
  } catch { return []; }
}
function recordClientError(message: string, source: ClientError["source"]) {
  // The error log is OPTIONAL on-device storage (see the consent
  // block below): an "Essential only" choice stops every write here.
  if (!optionalStorageAllowed()) return;
  try {
    const clean = message.trim().slice(0, 300);
    if (!clean) return;
    const list = readClientErrors();
    // Collapse a burst of the same failure into the newest entry.
    if (list[0] && list[0].message === clean && list[0].source === source) {
      list[0] = { ...list[0], at: Date.now() };
    } else {
      list.unshift({ at: Date.now(), message: clean, source });
    }
    window.localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(list.slice(0, ERROR_LOG_CAP)));
  } catch { /* private mode / full storage: logging must never break the app */ }
}
let errorCaptureInstalled = false;
function installErrorCapture() {
  if (errorCaptureInstalled) return;
  errorCaptureInstalled = true;
  window.addEventListener("error", (e) => {
    recordClientError(e.message || "Unknown error", "error");
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason as unknown;
    const msg = r instanceof Error ? r.message : typeof r === "string" ? r : "Unhandled promise rejection";
    recordClientError(msg, "promise");
  });
}
function ErrorLogPanel() {
  const lang = useLang();
  const [errors, setErrors] = useState<ClientError[]>(() => readClientErrors());
  const refresh = () => setErrors(readClientErrors());
  const clear = () => {
    try { window.localStorage.removeItem(ERROR_LOG_KEY); } catch { /* ignore */ }
    setErrors([]);
  };
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display flex min-w-0 flex-1 items-center gap-2 text-lg font-extrabold text-[var(--text)]"><CircleAlert className="h-5 w-5 shrink-0" aria-hidden /> {t("errlog.title")}</h3>
        {errors.length > 0 && <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]">{t("errlog.count", { n: String(errors.length) })}</span>}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("errlog.intro")}</p>
      {errors.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--dim)]">{t("errlog.empty")}</p>
      ) : (
        <ul className="mt-3 grid gap-1.5">
          {errors.map((e, i) => (
            <li key={`${e.at}-${i}`} className="flex items-start gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm leading-relaxed text-[var(--text)]">{e.message}</p>
                <p className="mt-0.5 text-xs font-medium text-[var(--dim)]">
                  {new Date(e.at).toLocaleString(localeOf(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  {" · "}
                  {e.source === "error" ? t("errlog.sourceError") : e.source === "promise" ? t("errlog.sourcePromise") : t("errlog.sourceManual")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={refresh} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]" aria-label={t("errlog.refresh")}>
          <RefreshCw className="h-4 w-4" aria-hidden /> {t("errlog.refresh")}
        </button>
        {errors.length > 0 && (
          <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--danger)] ring-1 ring-[var(--border)]" aria-label={t("errlog.clear")}>
            <Trash2 className="h-4 w-4" aria-hidden /> {t("errlog.clear")}
          </button>
        )}
      </div>
    </section>
  );
}

// ------------------------------------------- Admin: voice log + AI router
// The server-side voice error log: every failed spoken reply lands
// here with its provider + locked voice ID, so "the voice changed /
// went silent" is always explainable. Also shows the locked voice ID
// per provider — the one persona each provider may ever use.
function VoiceLogPanel() {
  const lang = useLang();
  const logQ = useQuery({ queryKey: ["voice-error-log"], queryFn: () => api.getVoiceErrorLog({}) });
  const data = logQ.data;
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Mic className="h-5 w-5" aria-hidden /> {t("vlog.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("vlog.intro")}</p>
      {data && (
        <>
          <h4 className="mt-3 text-sm font-extrabold text-[var(--text)]">{t("vlog.lockedTitle")}</h4>
          <ul className="mt-1.5 grid gap-1.5">
            {data.lockedVoices.map((v) => (
              <li key={v.provider} className="flex min-h-11 items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text)]">{v.provider}</span>
                <span className="shrink-0 rounded-full bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--dim)]">{v.voiceId}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h4 className="mt-4 text-sm font-extrabold text-[var(--text)]">{t("vlog.recentTitle")}</h4>
      {logQ.isPending ? (
        <p className="mt-2 text-sm text-[var(--dim)]" role="status">…</p>
      ) : logQ.isError || !data ? (
        <p className="mt-2 text-sm font-medium text-[var(--danger)]" role="alert">{t("common.error")}</p>
      ) : data.entries.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--dim)]">{t("vlog.empty")}</p>
      ) : (
        <ul className="mt-2 grid gap-1.5">
          {data.entries.map((e, i) => (
            <li key={`${e.at}-${i}`} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
              <p className="break-words text-sm leading-relaxed text-[var(--text)]">{e.error}</p>
              <p className="mt-0.5 text-xs font-medium text-[var(--dim)]">
                {new Date(e.at).toLocaleString(localeOf(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                {" · "}{e.provider}{" · "}<span className="font-mono">{e.voiceId}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <button type="button" onClick={() => void logQ.refetch()} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]" aria-label={t("errlog.refresh")}>
          <RefreshCw className="h-4 w-4" aria-hidden /> {t("errlog.refresh")}
        </button>
      </div>
    </section>
  );
}

// The AI router test: pick providers to "break" (mock failures) and
// run the real server chain — Gemini → Groq → OpenRouter :free →
// Cloudflare → built-in inference — to prove the fallback order.
function AiRouterTestPanel() {
  useLang();
  const PROVIDERS = ["gemini", "groq", "openrouter", "cloudflare"] as const;
  type BrainId = (typeof PROVIDERS)[number];
  const [fail, setFail] = useState<BrainId[]>([]);
  const [mockServe, setMockServe] = useState(false);
  const [trace, setTrace] = useState<{ servedBy: string | null; chain: { provider: string; state: string }[]; note: string } | null>(null);
  const run = useMutation({
    mutationFn: async () => api.testAiRouter({ simulateFail: fail, mockServeAll: mockServe }),
    onSuccess: (r) => setTrace(r),
    onError: (e) => setTrace({ servedBy: null, chain: [], note: e instanceof Error ? e.message : t("common.error") }),
  });
  const toggle = (p: BrainId) => setFail((f) => (f.includes(p) ? f.filter((x) => x !== p) : [...f, p]));
  const stateLabel = (s: string) =>
    s === "served" ? t("router.stateServed") : s === "simulated_served" ? t("router.stateSimulatedServed") : s === "simulated_failure" ? t("router.stateSimulated") : s === "failed" ? t("router.stateFailed") : t("router.stateNotConnected");
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Sparkles className="h-5 w-5" aria-hidden /> {t("router.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("router.intro")}</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("router.failLabel")}>
        {PROVIDERS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={fail.includes(p)}
            onClick={() => toggle(p)}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ring-1 ${fail.includes(p) ? "bg-[#ffe3e0] text-[#c22540] ring-[#c22540]/40" : "bg-[var(--surface-2)] text-[var(--text)] ring-[var(--border)]"}`}
          >
            {t("router.failToggle", { provider: p })}
          </button>
        ))}
      </div>
      <div className="mt-2">
        <button
          type="button"
          aria-pressed={mockServe}
          onClick={() => setMockServe((v) => !v)}
          className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ring-1 ${mockServe ? "bg-[#cdf463] text-black ring-transparent" : "bg-[var(--surface-2)] text-[var(--text)] ring-[var(--border)]"}`}
        >
          {t("router.mockToggle")}
        </button>
      </div>
      <button type="button" disabled={run.isPending} onClick={() => run.mutate()} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--text)] px-4 text-sm font-bold text-[var(--bg)]">
        <Play className="h-4 w-4" aria-hidden /> {run.isPending ? t("router.running") : t("router.run")}
      </button>
      {trace && (
        <div className="mt-3" role="status">
          <ul className="grid gap-1.5">
            {trace.chain.map((s) => (
              <li key={s.provider} className="flex min-h-11 items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
                <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--text)]">{s.provider}</span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${s.state === "served" || s.state === "simulated_served" ? "bg-[#cdf463] text-black" : s.state === "not_connected" ? "bg-[var(--surface)] text-[var(--dim)]" : "bg-[#ffe3e0] text-[#c22540]"}`}>{stateLabel(s.state)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{trace.note}</p>
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------- Consent & storage
// Privacy-light, consent-first (launch checklist §7): Owlget runs NO
// advertising or analytics trackers — the Privacy page already says
// so, and this notice makes the on-device storage match it. Two kinds
// of local storage exist: ESSENTIAL (sign-in session, theme, language,
// country/currency — the app cannot work without them) and OPTIONAL
// convenience storage (chat history kept on this device, the deals
// deck session + streak, the on-device error log, the onboarding
// dismissal). The first visit shows the notice; the choice is stored
// in localStorage and can be changed any time from the footer's
// "Privacy choices" link. Choosing "Essential only" also deletes the
// optional stores already on this device, and every optional write
// (chat persist, deck persist, error log) checks the choice first.
type ConsentChoice = { decided: boolean; optional: boolean };
const CONSENT_KEY = "owlget-consent-v1";
function optionalStoreKeys(): string[] {
  return ["modo-chat-v1", DECK_STORE_KEY, DECK_STREAK_KEY, ERROR_LOG_KEY, "modo-onboarding-dismissed"];
}
function readConsent(): ConsentChoice {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { optional?: unknown };
      if (typeof p.optional === "boolean") return { decided: true, optional: p.optional };
    }
  } catch { /* private mode — treat as undecided */ }
  return { decided: false, optional: true };
}
function optionalStorageAllowed(): boolean {
  const c = readConsent();
  return !c.decided || c.optional;
}
function saveConsentChoice(optional: boolean) {
  try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ optional, at: Date.now() })); } catch { /* ignore */ }
  if (!optional) {
    for (const k of optionalStoreKeys()) { try { window.localStorage.removeItem(k); } catch { /* ignore */ } }
  }
}
function ConsentNotice({ onChoose, onPrivacy, status }: { onChoose: (optional: boolean) => void; onPrivacy: () => void; status?: string }) {
  useLang();
  return (
    <div className="fixed inset-x-0 bottom-safe-offset-20 z-50 px-3 sm:px-6 lg:bottom-4" role="region" aria-label={t("consent.title")}>
      {/* One slim bar, ~52px tall on every viewport: the body copy is
          a single truncated line (full text lives on the Privacy page),
          so the notice can never balloon into a card that swallows the
          hero — the failure mode of the previous flex strip, whose
          wrapping paragraph stretched it over half the first screen.
          It hugs the bottom edge (above the mobile tab bar), and the
          App only mounts it once the visitor has scrolled past the
          hero (or opened another page), so it never overlays the hero
          at all. */}
      <div className="mx-auto flex h-[52px] w-full max-w-2xl flex-nowrap items-center gap-2 rounded-2xl bg-[var(--surface)] py-2 pe-2 ps-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] ring-1 ring-[var(--border)] sm:gap-3 sm:ps-4">
        <h2 className="font-display flex shrink-0 items-center gap-2 text-sm font-extrabold text-[var(--text)]"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden /> <span className="hidden min-[420px]:inline">{t("consent.title")}</span></h2>
        <p className="hidden min-w-0 flex-1 truncate text-xs text-[var(--dim)] md:block">{status ?? t("consent.body")}</p>
        <div className="ms-auto flex shrink-0 flex-nowrap items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => onChoose(true)} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full bg-[#cdf463] px-3.5 text-[13px] font-extrabold text-black shadow" aria-label={t("consent.accept")}>{t("consent.accept")}</button>
          <button type="button" onClick={() => onChoose(false)} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-bold text-[var(--text)] ring-1 ring-[var(--border)]" aria-label={t("consent.essential")}>{t("consent.essential")}</button>
          <button type="button" onClick={onPrivacy} className="hidden min-h-9 items-center whitespace-nowrap px-1.5 text-[13px] font-bold text-[var(--dim)] underline underline-offset-4 min-[560px]:inline-flex" aria-label={t("footer.privacy")}>{t("footer.privacy")}</button>
        </div>
      </div>
    </div>
  );
}

const SITE_CHECK: { status: "fixed" | "ok" | "open"; en: string; de: string }[] = [
  { status: "ok", en: "FREE BATCH PROOF CHECKLIST — PUSH / AWIN / EBAY / VOICE / CARS / MOBILE, 11 Dec 2026. PASS (built + tested this build): (1) WEB PUSH, free standard VAPID, no vendor: server generates/saves the key pair (Admin → Push alerts, one tap), encrypts payloads itself (RFC 8291 aes128gcm + RFC 8292 JWT, pure WebCrypto), stores per-device subscriptions, and sends on real events only — wishlist price crossing its target and price-protection drops (manual + autopilot, transition-only, no spam). Crypto proof: a payload encrypted by the new code was independently decrypted and matched byte-for-byte, VAPID JWT signature verified; sandbox end-to-end: keys generated, subscription saved, test push reached Google's real push service (FCM), which reported the synthetic subscription expired — it was pruned and counted honestly (sent 0 / removed 1), no fake success. Profile → Notifications enables/disables push on the device and can send a test; key rotation clears old subscriptions. (2) AWIN, integration-ready and honest: publisher ID + Create-a-Feed data-feed key saved in Admin → Retailer APIs (or AWIN_PUBLISHER_ID/AWIN_FEED_API_KEY env); the server lists joined advertiser feeds, downloads up to 3 relevant EUR feeds (6 MB/15 s caps), parses the CSV and merges tracked-link offers (aw_deep_link, 'Awin feed' source) into the same deal search, wishlist and autopilot — inert with zero behaviour change until credentials exist. Proof: no-credentials test answers honestly; a fake key was refused by Awin's real endpoint (HTTP 401) with the feed-key-vs-API-token explanation. (3) EBAY: existing Browse API + OAuth seller connection kept; credentials now also read from EBAY_CLIENT_ID/EBAY_CLIENT_SECRET/EBAY_RUNAME env, and an optional free eBay Partner Network campaign ID (Admin field or EBAY_CAMPAIGN_ID) switches Browse results to tracked affiliate links at the same buyer price. Proof: no-credentials test answers honestly, nothing faked. (4) VOICE: locked-voice synthesis returned real MP3 audio from Cartesia (the one locked voice ID; ElevenLabs/Gemini same-voice fallbacks, NEVER the device voice — failure retries then silence). (5) CARS: live search 'Volkswagen Golf', Germany, €20,000 returned 3 verified mobile.de listings with exact URLs/specs (cheapest €16,990, 69,090 km, diesel). (6) DEAL SEARCH regression after the Awin merge: Sony WH-1000XM5 returned 6 real offers, best NEW €177.99 correctly badged over a cheaper refurbished €176.99. (7) BUG FIXED in the A–Z pass: autopilot wishlist checks stored price+delivery into the same field the manual check fills with the item price, so target-hit state flipped meaning by path — both now store/compare the item price. (8) DESIGN/MOBILE: audit clean — 0px phone overflow, no console errors, no broken images; Admin Retailer APIs (eBay campaign field, Awin card), Push alerts card, readiness rows (VAPID/Awin/eBay honest Set/Missing) and launch checklist (alerts Done once keys exist, Awin Open until test passes) verified in the live phone probe; stale copy that claimed push was not connected corrected. OPEN — needs Omar/accounts/devices, nothing here is claimed live: generate the VAPID keys in the real Admin (sandbox keys do not ship) and enable push on each device (iPhone: add Owlget to the Home Screen first); join Awin as publisher, join retailer programmes, save publisher ID + feed key and pass the test before Awin offers can appear; eBay developer app credentials/approval for live Browse, EPN campaign ID optional; Omar's own phone voice check. Package synced to the Vercel zip with typechecks/tests/build green — NOT deployed, by instruction.", de: "BEWEIS-CHECKLISTE KOSTENLOS-BATCH — PUSH / AWIN / EBAY / STIMME / AUTOS / MOBIL, 11. Dez. 2026. BESTANDEN (gebaut + in diesem Build getestet): (1) WEB PUSH, kostenloser Standard-VAPID, kein Anbieter: Der Server erzeugt/speichert das Schlüsselpaar (Admin → Push-Alarme, ein Tipp), verschlüsselt Payloads selbst (RFC 8291 aes128gcm + RFC 8292 JWT, reines WebCrypto), speichert Geräte-Abonnements und sendet nur bei echten Ereignissen — Wunschlisten-Preis erreicht das Ziel und Preisschutz-Treffer (manuell + Autopilot, nur beim Übergang, kein Spam). Krypto-Beweis: Ein von dem neuen Code verschlüsselter Payload wurde unabhängig entschlüsselt und stimmte Byte für Byte; VAPID-JWT-Signatur verifiziert; Sandbox Ende-zu-Ende: Schlüssel erzeugt, Abonnement gespeichert, Test-Push erreichte Googles echten Push-Dienst (FCM), der das synthetische Abonnement als abgelaufen meldete — es wurde entfernt und ehrlich gezählt (gesendet 0 / entfernt 1), kein vorgetäuschter Erfolg. Profil → Benachrichtigungen aktiviert/deaktiviert Push auf dem Gerät und kann einen Test senden; Schlüsselrotation löscht alte Abonnements. (2) AWIN, integrationsbereit und ehrlich: Publisher-ID + Create-a-Feed-Datenfeed-Schlüssel in Admin → Händler-APIs (oder Env AWIN_PUBLISHER_ID/AWIN_FEED_API_KEY); der Server listet die beigetretenen Advertiser-Feeds, lädt bis zu 3 relevante EUR-Feeds (6-MB-/15-s-Limits), parst das CSV und mischt Angebote mit Tracking-Links (aw_deep_link, Quelle 'Awin feed') in dieselbe Deal-Suche, Wunschliste und Autopilot — ohne Zugangsdaten komplett inaktiv, null Verhaltensänderung. Beweis: Test ohne Zugangsdaten antwortet ehrlich; ein falscher Schlüssel wurde von Awins echtem Endpunkt abgelehnt (HTTP 401) mit der Erklärung Feed-Schlüssel vs. API-Token. (3) EBAY: Bestehende Browse-API + OAuth-Verkäuferverbindung bleiben; Zugangsdaten kommen jetzt auch aus den Env-Variablen EBAY_CLIENT_ID/EBAY_CLIENT_SECRET/EBAY_RUNAME, und eine optionale kostenlose eBay-Partner-Network-Campaign-ID (Admin-Feld oder EBAY_CAMPAIGN_ID) schaltet Browse-Ergebnisse auf getrackte Affiliate-Links zum gleichen Käuferpreis. Beweis: Test ohne Zugangsdaten antwortet ehrlich, nichts vorgetäuscht. (4) STIMME: Die Synthese der gesperrten Stimme lieferte echtes MP3-Audio von Cartesia (die eine gesperrte Stimm-ID; ElevenLabs/Gemini als Ersatz derselben Stimme, NIE die Gerätestimme — Fehler wiederholt, dann Stille). (5) AUTOS: Live-Suche 'Volkswagen Golf', Deutschland, 20.000 € lieferte 3 verifizierte mobile.de-Anzeigen mit exakten URLs/Daten (günstigster 16.990 €, 69.090 km, Diesel). (6) DEAL-SUCHE Regression nach der Awin-Einbindung: Sony WH-1000XM5 lieferte 6 echte Angebote, bestes NEUES 177,99 € korrekt vor einem günstigeren generalüberholten 176,99 € markiert. (7) BUG BEHOBEN im A–Z-Durchgang: Autopilot-Wunschlistenprüfungen speicherten Preis+Versand in dasselbe Feld, das die manuelle Prüfung mit dem Artikelpreis füllt — der Ziel-Erreicht-Status wechselte je nach Pfad die Bedeutung; beide speichern/vergleichen jetzt den Artikelpreis. (8) DESIGN/MOBIL: Audit sauber — 0 px Überlauf auf dem Handy, keine Konsolenfehler, keine kaputten Bilder; Admin Händler-APIs (eBay-Campaign-Feld, Awin-Karte), Push-Alarme-Karte, Readiness-Zeilen (VAPID/Awin/eBay ehrlich Gesetzt/Fehlt) und Start-Checkliste (Alarme Erledigt, sobald Schlüssel existieren, Awin Offen bis Test besteht) in der Live-Handy-Probe verifiziert; veraltete Texte, die Push als nicht verbunden darstellten, korrigiert. OFFEN — braucht Omar/Konten/Geräte, nichts davon wird als live behauptet: VAPID-Schlüssel in der echten Admin erzeugen (Sandbox-Schlüssel werden nicht ausgeliefert) und Push auf jedem Gerät aktivieren (iPhone: Owlget zuerst zum Home-Bildschirm hinzufügen); Awin als Publisher beitreten, Händlerprogrammen beitreten, Publisher-ID + Feed-Schlüssel speichern und Test bestehen, bevor Awin-Angebote erscheinen können; eBay-Developer-App-Zugangsdaten/Freigabe für Live-Browse, EPN-Campaign-ID optional; Omars eigene Handy-Stimmprüfung. Paket in die Vercel-ZIP synchronisiert, Typechecks/Tests/Build grün — NICHT deployed, wie angewiesen." },
  { status: "fixed", en: "AIRPODS LIVE FAIL FIX — BEST PRICE / BADGE / IMAGE / REDIRECT, 11 Dec 2026 — My products PASSED; the AirPods search still failed: an OUT-OF-STOCK REFURBISHED offer headlined as cheapest, the wrong product image/link shipped, and the badges contradicted each other. NOW ONE HEADLINE RULE everywhere (server-side, single source): an offer may headline — best price, cheapest badge, verdict sentence, Buy pick, wishlist and price-protection figures — only when it is NOT out of stock and NOT refurbished/used/B-Ware, unless the user's own words asked for refurbished. (1) ONE SOURCE FOR THE BADGE: the server stamps exactly one offer per report with isBestPrice (markBestOffer/bestOfferIndex); the Find deals card, chat rows, live orb, swipe deck and the 'I bought this' form all render/default from that flag and the derived bestPriceCents — no client recomputes its own cheapest anymore (the orb used the top-3, chat the top-4, the card only trusted offers: three different 'cheapest' offers). When nothing shown is eligible, the report honestly has NO best price and NO badge. (2) BUY: pickBuyOffer excludes refurbished stock the user didn't ask for, reports it in skippedCheaper with the new 'refurbished' reason, and prepareBuy can answer the new 'refurbished_only' block; the refurbished-condition parser no longer brands a new product refurbished over a bare 'used' in body text. (3) EXACT TITLES VISIBLE: every Deals row (and chat row, and the risky-sellers section) now prints the offer's exact source title under the retailer name — previously the title existed only as the thumbnail's alt text. (4) LOGO IMAGES REJECTED: og-default / logo / placeholder / share images are refused at the page fetch, the evidence merge, the exact-product and Buy gates, and stripped from saved reports on read (isJunkProductImage) — a shop's logo is never the product's photo again. (5) REDIRECTS VERIFIED: fetchRetailerPage and the live link checker now verify a redirect's landing page against the product — a cross-host redirect (or any redirect for a model-coded product) whose final title names a different product (the Geizhals AirPods link landing on a RAM kit) is rejected as a dead/wrong link. (6) STOCK ALWAYS LABELLED: every row states its stock explicitly — In stock / Low stock / Out of stock / 'Stock not confirmed' when the source page said nothing — instead of a missing badge implying availability.", de: "AIRPODS-LIVE-FEHLER BEHOBEN — BESTPREIS / BADGE / BILD / WEITERLEITUNG, 11. Dez. 2026 — „Meine Produkte“ BESTAND; die AirPods-Suche fiel weiter durch: ein AUSVERKAUFTES, GENERALÜBERHOLTES Angebot stand als günstigstes da, falsches Produktbild/falscher Link, widersprüchliche Badges. JETZT EINE SCHLAGZEILEN-REGEL überall (serverseitig, eine Quelle): Ein Angebot darf nur dann Schlagzeile sein — Bestpreis, Günstigste-Badge, Urteilssatz, Kauf-Auswahl, Wunschlisten- und Preisschutz-Zahlen — wenn es NICHT ausverkauft und NICHT generalüberholt/gebraucht/B-Ware ist, außer der Nutzer hat selbst danach gesucht. (1) EINE QUELLE FÜR DAS BADGE: Der Server markiert genau ein Angebot pro Bericht mit isBestPrice (markBestOffer/bestOfferIndex); Deals-Karte, Chat-Zeilen, Live-Kugel, Wisch-Deck und das Formular „Ich habe das gekauft“ rendern/starten alle von dieser Markierung und dem abgeleiteten bestPriceCents — kein Client berechnet mehr sein eigenes „günstigstes“ (die Kugel nahm die Top 3, der Chat die Top 4, die Karte nur vertrauenswürdige Angebote: drei verschiedene „günstigste“ Angebote). Ist nichts Gezeigtes berechtigt, hat der Bericht ehrlich KEINEN Bestpreis und KEIN Badge. (2) KAUF: pickBuyOffer schließt nicht angefragte generalüberholte Ware aus, meldet sie in skippedCheaper mit dem neuen Grund „refurbished“, und prepareBuy kann mit dem neuen Block „refurbished_only“ antworten; der Zustands-Parser brandmarkt ein neues Produkt nicht mehr wegen eines bloßen „used“ im Text als generalüberholt. (3) EXAKTE TITEL SICHTBAR: Jede Deals-Zeile (und Chat-Zeile und der Risiko-Verkäufer-Bereich) zeigt jetzt den exakten Quelltitel des Angebots unter dem Händlernamen — vorher existierte der Titel nur als Alt-Text des Vorschaubilds. (4) LOGO-BILDER ABGELEHNT: og-default-/Logo-/Platzhalter-/Share-Bilder werden beim Seitenabruf, beim Zusammenführen der Belege, an den Exakt-Produkt- und Kauf-Gates abgelehnt und beim Lesen aus gespeicherten Berichten entfernt (isJunkProductImage) — ein Shop-Logo ist nie wieder das Produktfoto. (5) WEITERLEITUNGEN GEPRÜFT: fetchRetailerPage und die Live-Linkprüfung verifizieren jetzt die Zielseite einer Weiterleitung gegen das Produkt — eine hostübergreifende Weiterleitung (oder jede Weiterleitung bei einem Produkt mit Modellcode), deren endgültiger Titel ein anderes Produkt nennt (der Geizhals-AirPods-Link landete auf einem RAM-Kit), wird als toter/falscher Link abgelehnt. (6) BESTAND IMMER BESCHRIFTET: Jede Zeile nennt ihren Bestand ausdrücklich — Auf Lager / Wenig Bestand / Ausverkauft / „Bestand nicht bestätigt“, wenn die Quellseite nichts sagte — statt dass ein fehlendes Badge Verfügbarkeit suggeriert." },
  { status: "fixed", en: "CHEAPEST-DEFAULT + PENDING COPY + ORB STATE FIX, 10 Dec 2026 — the live retest still failed Buy: it defaulted to Conrad €242.86 over the eBay €159.99 the report itself showed cheapest. ROOT CAUSE: the previous fix made pickBuyOffer silently drop trust-flagged RISKY sellers whenever a trusted offer existed — an honest-sounding rule that broke the user's plain expectation: the cheapest eligible offer shown IS the buy default. NOW: (1) BUY DEFAULT = CHEAPEST ELIGIBLE, ALWAYS: pickBuyOffer ranks the eligible pool (verified product page + exact title) by true total with NO trust filter; a risk flag changes nothing about the pick. The card warns loudly instead — red risk panel with the seller's flagged reasons ('check the seller's ratings, returns and buyer protection before you pay') — and the other eligible offers (Conrad included) are explicit 'Switch to …' alternative buttons with trusted/higher-risk badges; the user's selection (offerUrl) is honoured by prepareBuy, buyDealForMe AND confirmDealBought, so the filed order is the offer they actually paid on. A cheaper offer is skipped ONLY for true ineligibility (no verified product page / category-search-guide link, wrong product or generation, or a price-comparison page nobody can pay on) and prepareBuy reports it in skippedCheaper with the reason, which the card prints. (2) PENDING COPY FOLLOWS window.open: the card tracks the real handle — null/blocked shows 'Your browser blocked the product page tab, so the page did NOT open … tap Open the product page'; a real handle shows the opened wording; a deal that was already pending when the card loaded uses neutral copy that claims nothing about a tab. Nothing is filed until 'I paid' either way, and unknown delivery still reads 'price + delivery at checkout'. (3) ORB STEPS DERIVE FROM REAL STATE: the orb no longer runs a linear Searching→Comparing→Negotiating→Ready index (which ticked Negotiating for free). Each step carries its own state from the chat: Searching/Comparing tick only when a search actually ran and returned the deal; the Negotiating step EXISTS only when a real negotiation record exists for that deal (server row linked to the deal, or a server-created draft in this chat); a deal in Pending payment (status approved) shows a current 'Pending payment' step instead of 'Ready to approve'. (4) ORB GREETING TTS: opening the orb now speaks a greeting through the gesture-unlocked shared audio element in the one locked voice — pure TTS that never waits for microphone permission; a failure surfaces the honest note + Retry inside the orb via the existing voiceNote path instead of being swallowed. Mic-blocked stays the honest BLOCKED state with the mute button hidden, as before.", de: "FIX: GÜNSTIGSTE ALS STANDARD + PENDING-TEXT + KUGEL-STATUS, 10. Dez. 2026 — der Live-Nachtest fiel beim Kauf weiter durch: Standard war Conrad 242,86 € statt des im Bericht als günstigstes gezeigten eBay-Angebots zu 159,99 €. URSACHE: Der vorherige Fix ließ pickBuyOffer Verkäufer mit RISIKO-Markierung still fallen, sobald ein vertrauenswürdiges Angebot existierte — eine ehrlich klingende Regel, die die klare Erwartung des Nutzers brach: Das günstigste kaufbare gezeigte Angebot IST der Kauf-Standard. JETZT: (1) KAUF-STANDARD = GÜNSTIGSTES KAUFBARES ANGEBOT, IMMER: pickBuyOffer sortiert die kaufbaren Angebote (geprüfte Produktseite + exakter Titel) nach echtem Gesamtpreis OHNE Vertrauens-Filter; eine Risiko-Markierung ändert an der Auswahl nichts. Die Karte warnt stattdessen laut — rotes Risiko-Panel mit den markierten Gründen („Prüfen Sie Bewertungen, Rückgaberecht und Käuferschutz, bevor Sie zahlen“) — und die anderen kaufbaren Angebote (Conrad inklusive) sind explizite „Wechseln zu …“-Buttons mit Vertrauens-/Risiko-Badge; die Auswahl des Nutzers (offerUrl) respektieren prepareBuy, buyDealForMe UND confirmDealBought, sodass die abgelegte Bestellung das Angebot ist, für das wirklich gezahlt wurde. Ein günstigeres Angebot wird NUR bei echter Nicht-Kaufbarkeit übersprungen (keine geprüfte Produktseite / Kategorie-Such-Ratgeber-Link, falsches Produkt oder falsche Generation oder eine Preisvergleichs-Seite, auf der man nicht zahlen kann), und prepareBuy meldet es in skippedCheaper samt Grund, den die Karte ausdruckt. (2) PENDING-TEXT FOLGT window.open: Die Karte verfolgt das echte Handle — null/blockiert zeigt „Ihr Browser hat den Tab blockiert, die Seite wurde NICHT geöffnet … tippen Sie auf Produktseite öffnen“; ein echtes Handle zeigt die Geöffnet-Formulierung; ein Deal, der beim Laden der Karte schon ausstand, nutzt neutrale Formulierung ohne Tab-Behauptung. Angelegt wird bis „Ich habe bezahlt“ in jedem Fall nichts, und unbekannter Versand heißt weiter „Preis + Versand im Checkout“. (3) KUGEL-SCHRITTE AUS ECHTEM STATUS: Die Kugel nutzt keinen linearen Suchen→Vergleichen→Verhandeln→Bereit-Index mehr (der Verhandeln gratis abhakte). Jeder Schritt trägt seinen eigenen Status aus dem Chat: Suchen/Vergleichen haken nur ab, wenn eine Suche wirklich lief und den Deal lieferte; der Schritt Verhandeln EXISTIERT nur, wenn ein echter Verhandlungs-Datensatz für diesen Deal existiert (Server-Zeile mit Deal-Verknüpfung oder ein server-erstellter Entwurf in diesem Chat); ein Deal mit Zahlung ausstehend (Status genehmigt) zeigt einen aktuellen Schritt „Zahlung ausstehend“ statt „Bereit zur Genehmigung“. (4) KUGEL-BEGRÜSSUNG PER TTS: Beim Öffnen spricht die Kugel jetzt eine Begrüßung über das in der Tipp-Geste entsperrte gemeinsame Audio-Element in der einen gesperrten Stimme — reine TTS, die nie auf die Mikrofon-Erlaubnis wartet; ein Fehler zeigt den ehrlichen Hinweis + Wiederholen in der Kugel über den bestehenden voiceNote-Pfad statt verschluckt zu werden. Mikrofon blockiert bleibt der ehrliche BLOCKIERT-Status mit verstecktem Stumm-Button wie bisher." },
  { status: "fixed", en: "LIVE HONESTY FAIL FIX, 10 Dec 2026 — the live retest PASSED search (Sony: eBay €159.99, Geizhals €211.89, Conrad €242.86) and Pending payment, but Buy still defaulted to Conrad, and seven honesty defects sat behind it. ROOT CAUSES + FIXES: (1) BUY PICK: the live link checker treated eBay's bot-wall redirect (/splashui/ etc.) as proof the /itm/ page was dead, downgraded the cheapest offer to a search link and silently removed it from the Buy pick — bot-wall redirects (splash/captcha/challenge/consent/sign-in) no longer count as dead, and the pick now also never defaults to a trust-flagged RISKY seller while a trusted eligible offer exists; Buy defaults to the cheapest eligible offer. The 'I bought this' form also defaulted to offers[0] (the scanned page leads its report — Conrad) and now defaults to the cheapest offer by true total. (2) TOTAL VERIFIED: the buy card ticked 'Exact product & total verified' even when delivery was unknown — the step is now ticked ONLY when delivery is known; otherwise it stays unticked and reads 'Exact product verified — the total is only final at checkout', with the total labelled price + delivery at checkout. (3) CHECKOUT CLAIM: 'Your checkout at {retailer} is open' was not true — approval opens the exact PRODUCT page (Amazon: the basket with the item). The pending copy now says exactly that and warns the shop may ask for sign-in or identity verification; the button reads 'Open the product page'. (4) BEST PRICE HEADER: 'Best price' was offers[0]'s price at save time and was OVERWRITTEN by buyDealForMe / confirmDealBought / approveDealPurchase with the selected offer's price — it is now always the minimum price across the offers the report shows, derived on read, and no buy action writes it again. (5) ADVICE MATHS: getPriceHistory compared the LAST recorded row (the most expensive offer, by insertion order) against the average of all rows and called the current price 'high' next to a far cheaper offer; dealInsights compared a first search against an average/lowest that contained itself. Both now share one maths (checkMinSeries): per-check minimums, latest = the newest check's best, and dealInsights' baseline EXCLUDES the deal's own check — a first search honestly reports no baseline. (6) 'FIND A PRODUCT' CHIP: tapping it sent the literal words as a search for 'a product'. The chip now asks 'Which product are you looking for?' in place and focuses the input; the server refuses the same generic phrase typed or spoken (and any classifier output whose 'product' is generic) with the same question, in all 8 languages. (7) GUIDE/BLOG OFFERS: review/test/guide pages could still surface as offers — NON_PRODUCT_URL now also rejects /review(s)/, /guide(s)/, /kaufberatung, /how-to/, /test(s)/, /vergleich/, /bestenliste, /top-N and blog. paths; known content hosts (YouTube, Reddit, Wikipedia, chip.de, computerbild, test.de, WhatHiFi, TechRadar, RTINGS and peers) are non-product on any path; and a result whose own headline calls itself a review/test/buying guide is rejected in pass 1 and in the model's citable set. (8) ORB: the mute button is HIDDEN while the mic is blocked (there is no live mic to mute; Retry mic is the control), the stage steps use ONE done/current rule (the old special case left 'Negotiating' unfinished while 'Ready' already showed current), and the item card only ever renders a REAL product offer (verified product page + exact source title) — a search-link-only deal shows no item card, in chat, on-device storage and the orb alike.", de: "LIVE-EHRLICHKEITS-FIX, 10. Dez. 2026 — der Live-Nachtest BESTAND die Suche (Sony: eBay 159,99 €, Geizhals 211,89 €, Conrad 242,86 €) und „Zahlung ausstehend“, aber Kauf wählte weiter Conrad, und dahinter lagen sieben Ehrlichkeitsfehler. URSACHEN + FIXES: (1) KAUF-AUSWAHL: Die Live-Linkprüfung wertete eBays Bot-Wall-Weiterleitung (/splashui/ usw.) als Beweis, dass die /itm/-Seite tot sei, stufte das günstigste Angebot auf einen Suchlink herab und entfernte es still aus der Kauf-Auswahl — Bot-Wall-Weiterleitungen (Splash/Captcha/Challenge/Consent/Anmeldung) zählen nicht mehr als tot, und die Auswahl nimmt nie einen als RISKANT markierten Verkäufer als Standard, solange ein vertrauenswürdiges kaufbares Angebot existiert; Kauf startet mit dem günstigsten kaufbaren Angebot. Auch das Formular „Ich habe das gekauft“ startete bei offers[0] (die gescannte Seite führt ihren Bericht — Conrad) und startet jetzt beim günstigsten Angebot nach echtem Gesamtpreis. (2) GESAMTPREIS GEPRÜFT: Die Kaufkarte hakte „Exaktes Produkt & Gesamtpreis geprüft“ auch bei unbekanntem Versand ab — der Schritt ist jetzt NUR bei bekanntem Versand abgehakt; sonst bleibt er offen und lautet „Exaktes Produkt geprüft — der Gesamtpreis steht erst im Checkout fest“, mit dem Label „Preis + Versand im Checkout“. (3) CHECKOUT-BEHAUPTUNG: „Ihr Checkout bei {Händler} ist geöffnet“ stimmte nicht — die Genehmigung öffnet die exakte PRODUKTSEITE (Amazon: der Warenkorb mit dem Artikel). Der Text sagt jetzt genau das und weist darauf hin, dass der Shop eine Anmeldung oder Identitätsprüfung verlangen kann; der Button heißt „Produktseite öffnen“. (4) BESTPREIS-KOPF: „Bester Preis“ war beim Speichern der Preis von offers[0] und wurde von buyDealForMe / confirmDealBought / approveDealPurchase mit dem Preis des gewählten Angebots ÜBERSCHRIEBEN — er ist jetzt immer der Mindestpreis über die Angebote, die der Bericht zeigt, beim Lesen abgeleitet, und keine Kauf-Aktion schreibt ihn mehr. (5) RATGEBER-MATHEMATIK: getPriceHistory verglich die ZULETZT gespeicherte Zeile (das teuerste Angebot, nach Einfügereihenfolge) mit dem Durchschnitt aller Zeilen und nannte den aktuellen Preis „hoch“ — direkt neben einem viel günstigeren Angebot; dealInsights verglich eine erste Suche mit einem Durchschnitt/Tiefstwert, der sie selbst enthielt. Beide teilen jetzt EINE Mathematik (checkMinSeries): Mindestpreis pro Prüfung, „aktuell“ = Bester der neuesten Prüfung, und die Basis von dealInsights SCHLIESST die eigene Prüfung des Deals AUS — eine erste Suche meldet ehrlich „keine Basis“. (6) CHIP „EIN PRODUKT FINDEN“: Tippen sandte die Worte wörtlich als Suche nach „a product“. Der Chip fragt jetzt an Ort und Stelle „Welches Produkt suchen Sie?“ und fokussiert die Eingabe; der Server lehnt dieselbe generische Phrase getippt oder gesprochen ab (und jede Klassifikation, deren „Produkt“ generisch ist) — mit derselben Frage, in allen 8 Sprachen. (7) RATGEBER-/BLOG-ANGEBOTE: Test-/Guide-Seiten konnten weiter als Angebote auftauchen — NON_PRODUCT_URL lehnt jetzt auch /review(s)/, /guide(s)/, /kaufberatung, /how-to/, /test(s)/, /vergleich/, /bestenliste, /top-N und blog.-Pfade ab; bekannte Content-Hosts (YouTube, Reddit, Wikipedia, chip.de, Computerbild, test.de, WhatHiFi, TechRadar, RTINGS u. a.) sind auf jedem Pfad kein Produkt; und ein Ergebnis, dessen eigene Überschrift es als Test/Review/Kaufberatung bezeichnet, wird in Pass 1 und in der zitierbaren Menge des Modells abgelehnt. (8) KUGEL: Der Stumm-Button ist VERSTECKT, solange das Mikrofon blockiert ist (es gibt kein aktives Mikrofon zum Stummschalten; „Mikrofon erneut versuchen“ ist die Kontrolle), die Schritte nutzen EINE Erledigt/Aktuell-Regel (der alte Sonderfall ließ „Verhandeln“ unfertig, während „Bereit“ schon aktuell zeigte), und die Artikelkarte rendert nur je ein ECHTES Produktangebot (geprüfte Produktseite + exakter Quelltitel) — ein Deal nur mit Suchlinks zeigt keine Artikelkarte, im Chat, im Geräte-Speicher und in der Kugel gleichermaßen." },
  { status: "fixed", en: "SEARCH PIPELINE + BUY + ORB + PASSPORT IDENTITY, 10 Dec 2026 — LIVE SEARCH ROOT CAUSE: every Tavily call sent the API key in the JSON body; Tavily only accepts it in the Authorization: Bearer header, so every call failed, callers swallowed the errors, evidence was empty and verdicts fell back to the default source list. Now: Bearer auth everywhere (search, extract, connection test); on auth/quota failure (401/403/429) — or with no key at all — the same call retries in Tavily keyless mode (X-Tavily-Access-Mode: keyless); provider failures are RECORDED (Admin → AI connections shows the last search-provider status) and an empty verdict carries the honest search-status note instead of silence. QUOTA: retailer domain groups are deduped (country shops first, defaults fill the rest — no shop is searched twice) and a search costs at most ~6 provider calls; the internal usage counter only gates KEYED calls and can no longer block a search outright — keyless takes over. CACHE: empty or price-less evidence is never cached, and Search again (Find deals + chat + Shop scan) sends forceFresh so a retry genuinely re-runs. SCAN LINK: the pasted product URL is now actually used — extracted first (Tavily extract, then a direct fetch parsing JSON-LD Product offers + og:price) so that retailer's exact offer leads, with comparison offers around it; the same direct-fetch fallback rescues price-less search results, and if the provider is down entirely, idealo/Geizhals search pages are fetched directly (exact product links with printed prices only — never category prices, never invented). Price parsing covers German formats (1.299,00 €, 212,– €, EUR 212.00) and JSON-LD prices; EANs are only accepted with a valid EAN-13 checksum. BUY: unknown delivery no longer dead-ends Approve — the buy proceeds with the total labelled 'Price + delivery at checkout' (never a fake all-in total); the standalone status-flip 'Approve' button on deal cards is gone (approving IS the buy flow), approved deals read 'Pending payment', and a popup-blocked checkout still lands on Pending payment with the Open checkout link in the card. ORB: one state source of truth — a denied/blocked mic is the BLOCKED state (red, 'Microphone blocked', Retry mic button inside the orb that re-asks for the mic), never 'Listening'; the item card always renders from the last real search (persisted on-device across chats/reloads) with photo, exact title, retailer logos/prices and stage steps. PASSPORT IDENTITY: My products are named with the exact brand product name/model from the retailer/manufacturer (the offer's source title — the Buy form defaults to it and follows the chosen offer; chat text never names a product), and the passport shows serial number (or the honest 'Serial not provided — add it from the receipt or the product box'), model number, EAN and MPN where the source page's structured data carries them — all editable, serial included. Chat suggestion chip 1 is now the generic 'Find a product'.", de: "SUCH-PIPELINE + KAUF + KUGEL + PASS-IDENTITÄT, 10. Dez. 2026 — LIVE-SUCH-URSACHE: Jeder Tavily-Aufruf schickte den API-Schlüssel im JSON-Body; Tavily akzeptiert ihn nur im Authorization-Bearer-Header, also scheiterte jeder Aufruf, die Fehler wurden verschluckt, die Belege waren leer und die Urteile fielen auf die Standard-Quellenliste zurück. Jetzt: Bearer-Auth überall (Suche, Extract, Verbindungstest); bei Auth-/Quota-Fehlern (401/403/429) — oder ganz ohne Schlüssel — läuft derselbe Aufruf im Tavily-Keyless-Modus (X-Tavily-Access-Mode: keyless); Anbieterfehler werden PROTOKOLLIERT (Admin → KI-Verbindungen zeigt den letzten Such-Anbieterstatus) und ein leeres Urteil trägt den ehrlichen Suchstatus statt Schweigen. QUOTA: Händler-Domain-Gruppen sind dedupliziert (Landesshops zuerst, Standard füllt auf — kein Shop wird doppelt gesucht), eine Suche kostet höchstens ~6 Anbieter-Aufrufe; der interne Zähler sperrt nur KEYED-Aufrufe und kann eine Suche nicht mehr komplett blockieren — Keyless übernimmt. CACHE: Leere oder preislose Belege werden nie gecacht, und „Erneut suchen“ (Angebote finden + Chat + Shop-Scan) sendet forceFresh, sodass ein Retry wirklich neu läuft. SCAN-LINK: Die eingefügte Produkt-URL wird jetzt wirklich genutzt — zuerst extrahiert (Tavily Extract, dann Direktabruf mit JSON-LD-Produktangeboten + og:price), sodass das exakte Angebot dieses Händlers führt, mit Vergleichsangeboten darum; derselbe Direktabruf rettet preislose Suchergebnisse, und bei komplettem Anbieter-Ausfall werden idealo-/Geizhals-Suchseiten direkt gelesen (nur exakte Produktlinks mit gedruckten Preisen — nie Kategoriepreise, nie erfunden). Preis-Parsen deckt deutsche Formate (1.299,00 €, 212,– €, EUR 212.00) und JSON-LD-Preise ab; EANs werden nur mit gültiger EAN-13-Prüfsumme akzeptiert. KAUF: Unbekannter Versand blockiert Genehmigen nicht mehr — der Kauf läuft mit dem ehrlichen Label „Preis + Versand im Checkout“ (nie ein falscher Gesamtpreis); der eigenständige Status-Kipp-Button „Genehmigen“ auf Deal-Karten ist weg (Genehmigen IST der Kaufablauf), genehmigte Deals heißen „Zahlung ausstehend“, und ein popup-blockierter Checkout landet trotzdem auf Zahlung ausstehend mit Checkout-Link in der Karte. KUGEL: Eine einzige Zustands-Wahrheit — ein blockiertes Mikrofon ist der Zustand BLOCKIERT (rot, „Mikrofon blockiert“, Button „Mikrofon erneut versuchen“ IN der Kugel, der das Mikrofon erneut anfragt), nie „Ich höre zu“; die Artikelkarte rendert immer aus der letzten echten Suche (geräte-lokal über Chats/Reloads gespeichert) mit Foto, exaktem Titel, Händler-Logos/Preisen und Schritten. PASS-IDENTITÄT: Meine Produkte tragen den exakten Marken-Produktnamen/das Modell von Händler/Hersteller (der Quelltitel des Angebots — das Kaufformular startet damit und folgt dem gewählten Angebot; Chat-Text benennt nie ein Produkt), und der Pass zeigt Seriennummer (oder ehrlich „Seriennummer nicht angegeben — vom Kassenbon oder der Verpackung eintragen“), Modellnummer, EAN und MPN, wo die strukturierten Daten der Quellseite sie tragen — alles editierbar, Seriennummer inklusive. Chat-Vorschlag 1 ist jetzt das generische „Ein Produkt finden“." },
  { status: "fixed", en: "ORB TALK-BACK + BUY IT FOR ME STATE MACHINE, 10 Dec 2026 — THE ORB NEVER TALKED BACK, ROOT CAUSE FOUND AND FIXED: every spoken chunk created a brand-new Audio element and called play() on it AFTER an async fetch, outside any user gesture; iOS Safari blocks exactly that (NotAllowedError), the rejection was swallowed by a bare .catch, and the failure note rendered in the chat composer BEHIND the full-screen orb (z-70) — so the user heard nothing and saw nothing. Now: ONE shared audio element is unlocked inside the tap that opens the orb (silent-WAV play + AudioContext resume in the gesture) and reused for every chunk; a blocked play() surfaces the honest note + Retry INSIDE the orb; the voice stays the one locked voice (same provider + voice ID retry, then silence, never the device voice, never a persona switch). INFORMATIVE ORB: the orb is now a living avatar — breathing/pulse/spin states, a waveform that rides the REAL mic level while listening and animates while speaking — and it shows what it is working on: the current item's real photo, exact product title, retailer logos with the single-source totals, and the stage steps Searching → Comparing → Negotiating → Ready to approve (derived from real chat state only); tapping the card closes the orb into Find deals. STT no longer loops silently: recorder turns send their REAL duration (was hardcoded 4s), repeated transcription/recognition failures show 'I couldn't make out what you said — tap the orb and try again' and stop until tapped. Utterances sent while Owlget is busy are QUEUED, never dropped (the old send() returned silently when busy). BUY IT FOR ME REBUILT as a state machine after Omar's live failure (§119.99 Alternate category link, no model name, total claimed with delivery 'shown at checkout', order/passport/protection filed before payment, seller page never opened, Find deals had no Buy button at all): the server alone picks the ONE buyable offer (prepareBuy) — a verified PRODUCT page only (category/search links are rejected with an honest explanation), delivery KNOWN (unknown delivery = no total is ever quoted), exact product title from the source page/API, and the single total = price + delivery computed in one place (the search pipeline also stopped re-parsing delivery from the short note — the Conrad €4.99 vs €138.65 and Amazon free vs €4.99 splits came from two different parses of the same offer). Approve is ONE tap: the checkout tab opens synchronously from the tap (popup-safe; the old post-await window.open was blocked), prefilled as far as the retailer allows (Amazon basket deep link when the product URL carries an ASIN, otherwise the exact product page), and the deal goes PENDING PAYMENT — nothing is filed. A web app cannot drive a third-party checkout cross-origin or past login/CAPTCHA, and no card detail ever touches chat, code or storage: the user confirms payment on the retailer's page with their saved card/wallet, and only their 'I paid' confirmation (confirmDealBought) files the tracked order, passport and 30-day price protection. Find deals now has the same Buy it for me flow on every deal card. EN + DE copy throughout; other languages fall back to English as everywhere.", de: "SPRACHKUGEL-ANTWORT + „KAUF ES FÜR MICH“-ZUSTANDSMASCHINE, 10. Dez. 2026 — WARUM DIE KUGEL NIE ANTWORTETE, URSACHE GEFUNDEN UND BEHOBEN: Jeder Sprachabschnitt erzeugte ein neues Audio-Element und rief play() erst NACH einem asynchronen Abruf auf, außerhalb jeder Tipp-Geste; iOS Safari blockiert genau das (NotAllowedError), die Ablehnung wurde von einem bloßen .catch verschluckt, und der Fehlerhinweis erschien im Chat-Eingabebereich HINTER der Vollbild-Kugel (z-70) — der Nutzer hörte nichts und sah nichts. Jetzt: EIN gemeinsames Audio-Element wird im Tipp, der die Kugel öffnet, entsperrt (stilles WAV + AudioContext-Fortsetzung in der Geste) und für jeden Abschnitt wiederverwendet; ein blockiertes play() zeigt den ehrlichen Hinweis + Wiederholen IN der Kugel; die Stimme bleibt die eine gesperrte Stimme (Wiederholung mit demselben Anbieter + derselben Stimm-ID, dann Stille, nie die Gerätestimme, nie ein Persona-Wechsel). INFORMATIVE KUGEL: Die Kugel ist jetzt ein lebendiger Avatar — Atem-/Puls-/Wirbel-Zustände, eine Wellenform, die beim Zuhören dem ECHTEN Mikrofonpegel folgt und beim Sprechen animiert — und sie zeigt, woran sie arbeitet: das echte Foto des aktuellen Artikels, den exakten Produkttitel, Händler-Logos mit den Gesamtpreisen aus einer Quelle und die Schritte Suchen → Vergleichen → Verhandeln → Bereit zur Genehmigung (nur aus echtem Chat-Zustand abgeleitet); Tippen auf die Karte schließt die Kugel in „Angebote finden“. Spracherkennung schleift nicht mehr stumm: Aufnahmen senden ihre ECHTE Dauer (vorher hartcodiert 4 s), wiederholte Erkennungsfehler zeigen „Ich konnte Sie nicht verstehen — tippen Sie auf die Kugel und versuchen Sie es noch einmal“ und stoppen bis zum Tipp. Äußerungen während einer laufenden Antwort werden EINGEREIHT, nie verworfen (das alte send() kehrte bei busy stumm zurück). „KAUF ES FÜR MICH“ NEU GEBAUT als Zustandsmaschine nach Omars Live-Fehler (119,99 € Alternate-Kategorie-Link, kein Modellname, Gesamtpreis trotz Lieferung „wird im Checkout angezeigt“ behauptet, Bestellung/Pass/Schutz vor jeder Zahlung angelegt, Händlerseite nie geöffnet, „Angebote finden“ hatte gar keinen Kauf-Button): Der Server allein wählt das EINE kaufbare Angebot (prepareBuy) — nur eine geprüfte PRODUKTSEITE (Kategorie-/Such-Links werden mit ehrlicher Erklärung abgelehnt), BEKANNTE Lieferung (unbekannte Lieferung = es wird nie ein Gesamtpreis genannt), exakter Produkttitel von der Quellseite/API, und der einzige Gesamtpreis = Preis + Lieferung an einer Stelle berechnet (die Such-Pipeline parst die Lieferung auch nicht mehr aus der Kurznote — die Conrad-4,99-€-vs.-138,65-€- und Amazon-kostenlos-vs.-4,99-€-Widersprüche kamen aus zwei verschiedenen Parses desselben Angebots). Genehmigen ist EIN Tipp: Der Checkout-Tab öffnet synchron aus dem Tipp (popup-sicher; das alte window.open nach dem Await wurde blockiert), so weit vorbefüllt, wie der Händler es erlaubt (Amazon-Warenkorb-Deep-Link, wenn die Produkt-URL eine ASIN trägt, sonst die exakte Produktseite), und der Deal geht auf ZAHLUNG AUSSTEHEND — angelegt wird nichts. Eine Web-App kann einen fremden Checkout nicht herkunftsübergreifend oder an Login/CAPTCHA vorbei steuern, und keine Kartendaten berühren je Chat, Code oder Speicher: Der Nutzer bestätigt die Zahlung auf der Händlerseite mit gespeicherter Karte/Wallet, und erst seine „Ich habe bezahlt“-Bestätigung (confirmDealBought) legt Bestellung, Pass und 30 Tage Preisschutz an. „Angebote finden“ hat jetzt denselben „Kauf es für mich“-Ablauf auf jeder Deal-Karte. Texte auf EN + DE; andere Sprachen fallen wie überall auf Englisch zurück." },
  { status: "fixed", en: "Voice lock HARDENED + Chirp removed, 10 Dec 2026 — an earlier test log (session locktest-session-1) showed the exact failure this build eliminates for good: a Cartesia attempt aborted and a DIFFERENT provider (ElevenLabs, a different persona) was attempted next, and a fourth voice (Google Chirp) sat in the chain outside the agreed priority. Now the voice chain has EXACTLY three providers, each with ONE fixed voice ID — Cartesia Katie a0e99841… → ElevenLabs Rachel 21m00Tcm4… → Gemini Sulafat — and Chirp is removed from the chain entirely (no Chirp code path, no Chirp entry in Admin → Voice log's locked list, no Chirp card or 'prefers Chirp' status anywhere in the app; a saved Google Cloud key is never read for speech). The session's voice is PINNED before the first attempt and the pin is persisted server-side, so it survives restarts and rules the whole conversation: any failure — timeout, abort, 402, any error — retries the SAME provider + SAME voice ID once, then Owlget stays silent; it NEVER switches provider or persona mid-session for any reason and never uses the device voice. The Admin voice log now records the pin and EVERY attempt, so the lock is provable from the log alone. FAILURE-INJECTION PROOF (sandbox): with Cartesia forced to fail, session locktest-fail-1 logged exactly: PINNED → cartesia/a0e99841…, attempt 1/2 failed → retrying the SAME provider + voice ID, attempt 2/2 failed → staying silent, NO other provider attempted — for both chunks, with ZERO ElevenLabs, Gemini or Chirp attempts in that session. Fresh EN and DE sessions pinned the same provider + same locked voice ID with real audio.", de: "Stimm-Sperre GEHÄRTET + Chirp entfernt, 10. Dez. 2026 — ein früheres Test-Protokoll (Sitzung locktest-session-1) zeigte genau den Fehler, den dieser Build endgültig beseitigt: Ein Cartesia-Versuch brach ab und danach wurde ein ANDERER Anbieter (ElevenLabs, eine andere Persona) versucht, und eine vierte Stimme (Google Chirp) saß außerhalb der vereinbarten Priorität in der Kette. Jetzt hat die Stimm-Kette GENAU drei Anbieter mit je EINER festen Stimm-ID — Cartesia Katie a0e99841… → ElevenLabs Rachel 21m00Tcm4… → Gemini Sulafat — und Chirp ist vollständig aus der Kette entfernt (kein Chirp-Codepfad, kein Chirp-Eintrag in der Sperrliste unter Admin → Stimm-Protokoll, keine Chirp-Karte und kein „bevorzugt Chirp“-Status irgendwo in der App; ein gespeicherter Google-Cloud-Schlüssel wird nie für Sprache gelesen). Die Stimme der Sitzung wird VOR dem ersten Versuch GESPERRT und die Sperre serverseitig gespeichert, sodass sie Neustarts übersteht und das ganze Gespräch regiert: Jeder Fehler — Timeout, Abbruch, 402, jeder Fehler — wiederholt DENSELBEN Anbieter + DIESELBE Stimm-ID einmal, dann bleibt Owlget stumm; es wechselt NIE Anbieter oder Persona mitten in der Sitzung, aus keinem Grund, und nutzt nie die Gerätestimme. Das Stimm-Protokoll unter Admin zeichnet jetzt die Sperre und JEDEN Versuch auf, sodass die Sperre allein aus dem Protokoll beweisbar ist. FEHLER-INJEKTIONS-BEWEIS (Sandbox): Mit erzwungenem Cartesia-Fehler protokollierte Sitzung locktest-fail-1 exakt: GESPERRT → cartesia/a0e99841…, Versuch 1/2 fehlgeschlagen → Wiederholung mit DEMSELBEN Anbieter + DERSELBEN Stimm-ID, Versuch 2/2 fehlgeschlagen → Stille, KEIN anderer Anbieter versucht — für beide Abschnitte, mit NULL ElevenLabs-, Gemini- oder Chirp-Versuchen in dieser Sitzung. Frische EN- und DE-Sitzungen sperrten denselben Anbieter + dieselbe Stimm-ID mit echtem Audio." },
  { status: "ok", en: "FULL PASS/FAIL CHECKLIST, 10 Dec 2026 — every item tested this build (live probe drive + server-action proofs in the sandbox): Home PASS (hero, sections, footer render clean, no console errors); Find deals PASS (real reports, retailer logos, checked-at prices, cash vs installments, verdict + fake-sale check); Brand tap PASS (marquee logos open Chat with that retailer's own compare request — same ask path as the header search); Chat intents PASS (deal_search / wishlist / negotiate / data questions route to the real actions); Buy E2E PASS (deal 13 → exact total €94.20, the offer's verified total — price €94.20 with no delivery charge on that offer — Galaxus checkout handoff link, library row with passport shell + protection until 2027-01-09; deal 10 with no verified offer → REFUSED, nothing created; no approval → nothing bought, Owlget never charges); Negotiate PASS — seller-chat only (retailer-only report refused with an honest explanation; eBay marketplace report produced a real draft); My products PASS (passports, protection, delivery/returns, resale, receipt inbox); Sell PASS — exactly 8 channels with honest states (eBay API not_configured until Omar's dev app, Kleinanzeigen/Vinted/Facebook/Amazon partner-gated, Etsy/Shopify/WooCommerce api_available); Shop together PASS (shared lists, group buys with codes, household, gift planner); Profile gate + accounts PASS (signed-out sees sign-in + benefits only; email register/sign-in/out work; social buttons only when the owner's app IDs exist); Dropdowns PASS (language listbox = 8 languages opening upward at the screen bottom, country + pay-term selects operable, nothing clipped); Languages PASS — exactly 8 (EN DE ES FR IT NL PL TR), NO Arabic, section names locked (Find deals / Negotiate / My products / Sell my stuff / Shop together), missing strings fall back to English, never blank; Dark/light PASS (one toggle flips header, hero, sections, Messages glass, footer; brown sections lighten with dark text); Mobile/desktop PASS (0px sideways overflow at phone width, one straight grid, no overlapping or clipped controls; the retailer marquee is the one intentional sideways scroller); Logos + prices PASS (genuine retailer artwork, real checked prices with source + time); Real pictures PASS (real product photos, no broken images); Alerts PASS (bell merges price/protection drops, warranty/return/delivery windows, wishlist hits, unread messages, no duplicates; push/email delivery honestly waits on the owner's VAPID/Resend keys); Premium PASS (Free vs €4.99 comparison + waitlist only — no payment taken; billing flips live only when Stripe keys exist on the deployment); Legal PASS (Privacy/Terms/Imprint live; imprint shows the owner's saved details or honest placeholders — Gewerbe registration is Omar's step); Launch status PASS (public page + Admin checklist read the real server state: accounts Live; payments/alerts/retailer APIs/trademark/native apps honestly 'Setup needed'); AI router PASS — Gemini → Groq → OpenRouter :free (free list read live, no hardcoded model IDs) → Cloudflare → built-in inference, proven step-by-step in Admin → AI router test (Gemini served; Gemini broken → Groq served; both broken → OpenRouter + Cloudflare honestly 'not connected', never faked); Voice lock PASS (see the entry above: pin before first attempt, same-ID retry, then silence, Chirp gone). NO FAIL items remain in code; the only open items are Omar's own accounts/keys/registrations, labelled as such everywhere.", de: "VOLLE BESTANDEN/FEHLGESCHLAGEN-CHECKLISTE, 10. Dez. 2026 — jeder Punkt in diesem Build geprüft (Live-Probefahrt + Server-Aktions-Beweise in der Sandbox): Start BESTANDEN (Hero, Bereiche, Fußzeile sauber, keine Konsolenfehler); Angebote finden BESTANDEN (echte Berichte, Händler-Logos, Preise mit Prüfzeit, Bar vs. Raten, Urteil + Fake-Sale-Prüfung); Marken-Tipp BESTANDEN (Marquee-Logos öffnen den Chat mit der eigenen Vergleichs-Anfrage des Händlers — derselbe Ask-Pfad wie die Kopf-Suche); Chat-Absichten BESTANDEN (Deal-Suche / Wunschliste / Verhandeln / Datenfragen routen zu den echten Aktionen); Kauf E2E BESTANDEN (Deal 13 → exakter Gesamtpreis 94,20 €, der geprüfte Gesamtpreis des Angebots — Preis 94,20 €, kein Versandaufschlag bei diesem Angebot — Galaxus-Checkout-Übergabe-Link, Bibliotheks-Zeile mit Pass-Hülle + Schutz bis 09.01.2027; Deal 10 ohne geprüftes Angebot → ABGELEHNT, nichts erstellt; ohne Genehmigung wird nichts gekauft, Owlget belastet nie selbst); Verhandeln BESTANDEN — nur Verkäufer-Chat (Bericht nur mit Shops ehrlich abgelehnt; eBay-Marktplatz-Bericht erzeugte einen echten Entwurf); Meine Produkte BESTANDEN (Pässe, Schutz, Lieferung/Rückgabe, Weiterverkauf, Bon-Postfach); Verkaufen BESTANDEN — genau 8 Kanäle mit ehrlichen Zuständen (eBay-API nicht konfiguriert bis Omars Entwickler-App, Kleinanzeigen/Vinted/Facebook/Amazon partnergebunden, Etsy/Shopify/WooCommerce API-verfügbar); Gemeinsam einkaufen BESTANDEN (geteilte Listen, Gruppenkäufe mit Codes, Haushalt, Geschenkplaner); Profil-Sperre + Konten BESTANDEN (abgemeldet nur Anmeldung + Vorteile; E-Mail-Registrierung/An-/Abmeldung funktioniert; Social-Buttons nur mit den App-IDs des Besitzers); Dropdowns BESTANDEN (Sprach-Listbox = 8 Sprachen, öffnet am Bildschirmrand nach oben, Länder- + Raten-Auswahl bedienbar, nichts abgeschnitten); Sprachen BESTANDEN — genau 8 (EN DE ES FR IT NL PL TR), KEIN Arabisch, Bereichsnamen fixiert (Find deals / Negotiate / My products / Sell my stuff / Shop together), fehlende Strings fallen auf Englisch zurück, nie leer; Dunkel/Hell BESTANDEN (ein Umschalter kippt Kopf, Hero, Bereiche, Messages-Glas, Fußzeile; braune Bereiche hellen mit dunklem Text auf); Handy/Desktop BESTANDEN (0 px seitliches Überlaufen in Handybreite, ein gerades Raster, keine überlappenden oder abgeschnittenen Bedienelemente; die Händler-Marquee ist der einzige absichtliche Seiten-Scroller); Logos + Preise BESTANDEN (echte Händler-Grafiken, echte geprüfte Preise mit Quelle + Zeit); Echte Bilder BESTANDEN (echte Produktfotos, keine defekten Bilder); Alarme BESTANDEN (die Glocke führt Preis-/Schutz-Stürze, Garantie-/Rückgabe-/Lieferfenster, Wunschlisten-Treffer und ungelesene Nachrichten zusammen, keine Duplikate; Push-/E-Mail-Zustellung wartet ehrlich auf Omars VAPID-/Resend-Schlüssel); Premium BESTANDEN (Vergleich Gratis vs. 4,99 € + nur Warteliste — keine Zahlung; Abrechnung wird erst live, wenn Stripe-Schlüssel in der Bereitstellung existieren); Rechtliches BESTANDEN (Datenschutz/AGB/Impressum live; Impressum zeigt die gespeicherten Daten des Besitzers oder ehrliche Platzhalter — die Gewerbe-Anmeldung ist Omars Schritt); Launch-Status BESTANDEN (öffentliche Seite + Admin-Checkliste lesen den echten Server-Zustand: Konten Live; Zahlungen/Alarme/Händler-APIs/Marke/native Apps ehrlich „Einrichtung nötig“); KI-Router BESTANDEN — Gemini → Groq → OpenRouter :free (Free-Liste live gelesen, keine hartcodierten Modell-IDs) → Cloudflare → eingebaute Inferenz, Schritt für Schritt bewiesen unter Admin → KI-Router-Test (Gemini bediente; Gemini kaputt → Groq bediente; beide kaputt → OpenRouter + Cloudflare ehrlich „nicht verbunden“, nie vorgetäuscht); Stimm-Sperre BESTANDEN (siehe Eintrag oben: Sperre vor dem ersten Versuch, Wiederholung mit derselben ID, dann Stille, Chirp entfernt). KEINE Fehlschläge im Code übrig; die einzigen offenen Punkte sind Omars eigene Konten/Schlüssel/Anmeldungen, überall so beschriftet." },
  { status: "fixed", en: "Voice lock + AI router, 10 Dec 2026 — THE WOMAN-VOICE BUG IS FIXED AT THE ROOT: the old chain silently fell through to the next provider whenever the primary hiccuped, and every provider has a different persona, so a reply could start in one woman's voice and continue in another's. Now each provider has exactly ONE locked voice ID (Cartesia Katie a0e99841…, ElevenLabs Rachel 21m00Tcm4…, Gemini Sulafat, Chirp Kore) and every conversation is pinned DETERMINISTICALLY to the highest-priority connected provider (never to whoever happens to answer first, so a flaky primary cannot hand the chat to a different persona): every chunk uses only that provider+voice, a failure retries the SAME voice once and then Owlget stays silent — it never switches provider, persona or to the device voice mid-conversation, and typed text is never read aloud (voice replies only, orb or speaker toggle). Every voice failure is logged with provider + voice ID under Admin → Voice log. Priority for a new session: Cartesia → ElevenLabs → Gemini. AI ROUTER: every brain call now runs one chain — Gemini (primary) → Groq (fast) → OpenRouter :free (the free-model list is read LIVE from OpenRouter's models API and filtered to :free — no hardcoded model IDs) → Cloudflare Workers AI (backup, CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN or the saved accountId:token) → built-in inference. Admin → AI router test breaks any provider with a mock failure and proves the order step by step; Admin → Backend readiness shows OpenRouter + Cloudflare as booleans only — no secret ever leaves the server. Not connected stays honest: without an OpenRouter/Cloudflare key those chain steps simply read 'not connected'.", de: "Stimm-Sperre + KI-Router, 10. Dez. 2026 — DER FRAUENSTIMMEN-FEHLER IST AN DER WURZEL BEHOBEN: Die alte Kette fiel bei jedem Schluckauf des Hauptanbieters still zum nächsten Anbieter durch, und jeder Anbieter hat eine andere Persona — so konnte eine Antwort in einer Frauenstimme beginnen und in einer anderen weitergehen. Jetzt hat jeder Anbieter genau EINE gesperrte Stimm-ID (Cartesia Katie a0e99841…, ElevenLabs Rachel 21m00Tcm4…, Gemini Sulafat, Chirp Kore), und jedes Gespräch wird DETERMINISTISCH an den verbundenen Anbieter mit der höchsten Priorität gebunden (nie an den, der zufällig zuerst antwortet, damit ein wackeliger Hauptanbieter den Chat nie an eine andere Persona übergibt): Jeder Abschnitt nutzt nur diesen Anbieter + diese Stimme, ein Fehler wiederholt DIESELBE Stimme einmal und dann bleibt Owlget stumm — es wechselt nie Anbieter, Persona oder zur Gerätestimme mitten im Gespräch, und getippter Text wird nie vorgelesen (nur Stimmantworten, Orb oder Lautsprecher-Schalter). Jeder Stimmfehler wird mit Anbieter + Stimm-ID unter Admin → Stimm-Protokoll gespeichert. Priorität für eine neue Sitzung: Cartesia → ElevenLabs → Gemini. KI-ROUTER: Jeder Gehirn-Aufruf läuft jetzt über eine Kette — Gemini (primär) → Groq (schnell) → OpenRouter :free (die Free-Modellliste wird LIVE aus der OpenRouter-Models-API gelesen und auf :free gefiltert — keine hartcodierten Modell-IDs) → Cloudflare Workers AI (Backup, CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN oder das gespeicherte accountId:token) → eingebaute Inferenz. Admin → KI-Router-Test bricht jeden Anbieter mit einem Mock-Fehler und beweist die Reihenfolge Schritt für Schritt; Admin → Backend-Bereitschaft zeigt OpenRouter + Cloudflare nur als Booleans — kein Geheimnis verlässt je den Server. Nicht verbunden bleibt ehrlich: Ohne OpenRouter-/Cloudflare-Schlüssel lesen diese Ketten-Schritte einfach „nicht verbunden“." },
  { status: "ok", en: "Buy it for me re-verified end to end, 10 Dec 2026 — one intent in Chat runs the real multi-retailer search (exact retailer logos, real prices with checked-at time, true cost = price + delivery, returns policy where the source states it); the deal card shows cash vs installments side by side when the source offers both, the wait-or-buy verdict with the fake-sale check against recorded price history, and a Negotiate pack ONLY when the best offer is a seller-chat marketplace. The buy card shows the EXACT total (price + delivery), seller and delivery before anything happens; one Approve tap files the tracked order in My products (order status + tracking fields, 30-day price protection on, passport shell) and opens the retailer's own checkout page — Owlget never charges anything itself and never buys without that approval. Receipt scan or manual entry completes the passport (warranty, manual, serial); protection checks keep watching the price, and resale starts from the same passport. PASS in the sandbox: approval → library row with protection window + handoff link returned; no-approval path creates nothing.", de: "„Kauf es für mich“ Ende-zu-Ende erneut geprüft, 10. Dez. 2026 — eine Absicht im Chat startet die echte Multi-Händler-Suche (exakte Händler-Logos, echte Preise mit Geprüft-um-Zeit, echte Kosten = Preis + Versand, Rückgaberecht, wo die Quelle es nennt); die Deal-Karte zeigt Bar vs. Raten nebeneinander, wenn die Quelle beides bietet, das Warten-oder-Kaufen-Urteil mit Fake-Sale-Prüfung gegen die gespeicherte Preishistorie und ein Verhandlungs-Paket NUR, wenn das beste Angebot ein Verkäufer-Chat-Marktplatz ist. Die Kaufkarte zeigt den EXAKTEN Gesamtpreis (Preis + Versand), Verkäufer und Lieferung, bevor irgendetwas passiert; ein Genehmigen-Tipp legt die verfolgte Bestellung in Meine Produkte (Bestellstatus + Sendungsfelder, 30 Tage Preisschutz an, Pass-Hülle) und öffnet die eigene Checkout-Seite des Händlers — Owlget belastet selbst nie etwas und kauft nie ohne diese Genehmigung. Bon-Scan oder manuelle Eingabe vervollständigt den Pass (Garantie, Anleitung, Seriennummer); Schutz-Prüfungen beobachten den Preis weiter, und der Weiterverkauf startet aus demselben Pass. BESTANDEN in der Sandbox: Genehmigung → Bibliotheks-Zeile mit Schutzfenster + Übergabe-Link; ohne Genehmigung entsteht nichts." },
  { status: "ok", en: "31-point finish, 10 Dec 2026 — readiness is now measured, not asserted: Admin → Backend readiness reports the real server state for Stripe (secret / publishable / Premium price ID), push (VAPID public + private) and email (Resend) keys alongside the core keys, and the Launch checklist's payments + alerts rows flip from those same server values — they read Done only when the keys actually exist on the deployment. Profile → Notifications gained a real device push row: the button runs the browser's own notification-permission request, shows granted/denied honestly, and states plainly that delivery waits on the owner's VAPID keys; the email line reports the provider state from the same check. PWA: the page now ships an install manifest, Apple home-screen metas, Open Graph/Twitter previews and structured data; the App page carries a real install card (browser install prompt when offered, already-installed state in standalone mode, exact Add-to-Home-Screen steps otherwise) — no fake store listing. Section heroes: showcase panels now stretch to one uniform height in a straight grid column (fixed 270px), so every top graphic lines up the same on every section. STILL OWNER-ONLY, unchanged and labelled as such everywhere: Gewerbe registration, the Stripe account itself, VAPID + Resend key creation, eBay/Amazon developer credentials, Google/Facebook app IDs, DPMA/EUIPO trademark search + filing, native store apps, tester invites.", de: "31-Punkte-Abschluss, 10. Dez. 2026 — Bereitschaft wird jetzt gemessen statt behauptet: Admin → Backend-Bereitschaft meldet den echten Server-Zustand für Stripe (Secret / Publishable / Premium-Preis-ID), Push (VAPID öffentlich + privat) und E-Mail (Resend) neben den Kern-Schlüsseln, und die Zahlungs- + Alarm-Zeilen der Start-Checkliste kippen aus denselben Server-Werten — sie zeigen nur dann Erledigt, wenn die Schlüssel in der Bereitstellung wirklich existieren. Profil → Benachrichtigungen hat eine echte Geräte-Push-Zeile: Der Button startet die Benachrichtigungs-Erlaubnis des Browsers selbst, zeigt Erteilt/Abgelehnt ehrlich und sagt klar, dass die Zustellung auf die VAPID-Schlüssel des Besitzers wartet; die E-Mail-Zeile meldet den Anbieter-Zustand aus derselben Prüfung. PWA: Die Seite liefert jetzt ein Installations-Manifest, Apple-Home-Screen-Metas, Open-Graph-/Twitter-Vorschauen und strukturierte Daten; die App-Seite trägt eine echte Installations-Karte (Browser-Installationsdialog, wenn angeboten, Bereits-installiert-Zustand im Standalone-Modus, sonst die genauen Schritte zum Home-Bildschirm) — kein gefälschter Store-Eintrag. Bereichs-Heros: Die Showcase-Panels dehnen sich jetzt auf eine einheitliche Höhe in einer geraden Raster-Spalte (fest 270px), sodass jede Top-Grafik in jedem Bereich gleich ausgerichtet ist. WEITERHIN NUR BESITZER, unverändert und überall so beschriftet: Gewerbe-Anmeldung, das Stripe-Konto selbst, VAPID- + Resend-Schlüssel-Erstellung, eBay-/Amazon-Entwicklerdaten, Google-/Facebook-App-IDs, DPMA-/EUIPO-Markenrecherche + -anmeldung, native Store-Apps, Tester-Einladungen." },
  { status: "ok", en: "A–Z feature test, 10 Dec 2026 — buying side, all PASS in the live build: Home (hero, features, savings, app banner render clean, no console errors); Find deals (search form, real deal reports with retailer logos, cash/installments toggle, verdict + coupon finder); Brand tap (each marquee logo opens Chat with that retailer's own “Compare prices at {name}” request — the same ask path the header search uses, driven live); Chat (full page, starter cards, personalised greeting); Voice (server AI voice only — Cartesia/ElevenLabs/Gemini order, silent + retry note on failure, never the device voice; live audio needs the owner's connected keys); Buy (approve → “I bought this” files Library + price protection at the total incl. delivery; chat buy card is one-tap approval only); Negotiate (packs/drafts only for seller-chat marketplaces — eBay, Kleinanzeigen, Alibaba, AliExpress, Vinted, Facebook Marketplace, Depop, Wallapop, Marktplaats, Willhaben, Shpock — shops and comparison sites get no haggle button, on the deal cards and in the server alike).", de: "A–Z-Funktionstest, 10. Dez. 2026 — Kaufseite, alle BESTANDEN im Live-Build: Start (Hero, Features, Ersparnis, App-Banner sauber, keine Konsolenfehler); Angebote finden (Suchformular, echte Deal-Berichte mit Händler-Logos, Bar/Raten-Umschalter, Urteil + Gutschein-Finder); Marken-Tipp (jedes Marquee-Logo öffnet den Chat mit der eigenen Anfrage „Preise bei {name} vergleichen“ — derselbe Ask-Pfad wie die Kopf-Suche, live gefahren); Chat (Vollseite, Starter-Karten, persönliche Begrüßung); Stimme (nur Server-KI-Stimme — Reihenfolge Cartesia/ElevenLabs/Gemini, bei Fehlern stumm + Wiederholen-Hinweis, nie die Geräte-Stimme; Live-Audio braucht die verbundenen Schlüssel des Besitzers); Kaufen (Genehmigen → „Gekauft“ legt Bibliothek + Preisschutz zum Gesamtpreis inkl. Versand an; die Chat-Kaufkarte ist nur Ein-Tipp-Genehmigung); Verhandeln (Pakete/Entwürfe nur für Verkäufer-Chat-Marktplätze — eBay, Kleinanzeigen, Alibaba, AliExpress, Vinted, Facebook Marketplace, Depop, Wallapop, Marktplaats, Willhaben, Shpock — Shops und Vergleichsseiten bekommen keinen Feilsch-Button, auf den Deal-Karten und im Server gleichermaßen)." },
  { status: "ok", en: "A–Z feature test, 10 Dec 2026 — owning/selling side, all PASS: My products (decluttered cards, passport/protection/delivery/resale behind one tap, Receipt/Reminders/Gift cards/Coupons in one tab bar); Sell my stuff (exactly 8 verified channels with real logos — eBay Live API, Kleinanzeigen/Vinted/Facebook Marketplace/Amazon Seller partner-ready, Etsy/Shopify/WooCommerce own-shop APIs; removed platforms stay removed, legacy rows keep name + link only); Shop together (shared lists, group buys with codes, household, gift planner); Profile + accounts (signed-out sees sign-in + benefits only, signed-in gets the instant dashboard; email register/sign-in/out verified end-to-end, social buttons appear only when the owner's app IDs exist); Dropdowns (language listbox shows all 8 languages and opens upward at the screen bottom, country picker, pay-term select — all operable, none clipped); Languages (8 languages, section names locked — Find deals / Negotiate / My products / Sell my stuff / Shop together — missing strings fall back to English, never blank).", de: "A–Z-Funktionstest, 10. Dez. 2026 — Besitz-/Verkaufsseite, alle BESTANDEN: Meine Produkte (aufgeräumte Karten, Pass/Schutz/Lieferung/Weiterverkauf hinter einem Tipp, Rechnung/Erinnerungen/Geschenkkarten/Gutscheine in einer Tab-Leiste); Meine Sachen verkaufen (genau 8 geprüfte Kanäle mit echten Logos — eBay Live-API, Kleinanzeigen/Vinted/Facebook Marketplace/Amazon Seller partnerbereit, Etsy/Shopify/WooCommerce eigene Shop-APIs; entfernte Plattformen bleiben entfernt, alte Zeilen behalten nur Name + Link); Gemeinsam einkaufen (geteilte Listen, Gruppenkäufe mit Codes, Haushalt, Geschenkplaner); Profil + Konten (abgemeldet nur Anmeldung + Vorteile, angemeldet das sofortige Dashboard; E-Mail-Registrierung/An-/Abmeldung Ende-zu-Ende geprüft, Social-Buttons nur mit den App-IDs des Besitzers); Dropdowns (Sprach-Listbox zeigt alle 8 Sprachen und öffnet am Bildschirmrand nach oben, Länderwahl, Raten-Auswahl — alle bedienbar, nichts abgeschnitten); Sprachen (8 Sprachen, Bereichsnamen fixiert — Angebote finden / Verhandeln / Meine Produkte / Meine Sachen verkaufen / Gemeinsam einkaufen — fehlende Strings fallen auf Englisch zurück, nie leer)." },
  { status: "fixed", en: "A–Z test, 10 Dec 2026 — alignment + chrome: the hero's decorative cut-outs covered the phone's “OWLGET.” wordmark and “Good morning” on phones — they are now smaller, parked in the clear space above/beside the phone and tap-transparent, so no text is ever obscured (verified in phone + desktop screenshots, both themes); the Sell showcase panel's “14 Watchers” stat clipped at the panel edge — the stat row now wraps inside the panel. Also PASS: dark/light (one toggle flips header, hero, sections, Messages glass and footer together; brown sections lighten with dark text in light mode); footer (all columns navigate and land at the target page's top, socials link to the real Owlget accounts, store badges open the honest coming-soon page); alerts (bell merges price drops, protection drops, warranty/return/delivery windows, wishlist hits and unread messages — no duplicates); Premium (Free vs €4.99 comparison + waitlist only, no payment taken, setup steps printed); legal (Privacy/Terms/Imprint live, imprint shows the owner's real details or honest placeholders); Launch status (public page + Admin checklist: accounts Live; payments, push/email alerts, retailer APIs, trademark and native app honestly “Setup needed”). The retailer marquee is the one intentional sideways scroller (logos move right-to-left; the bar also swipes). OPEN, owner-only: live AI keys on the host, Stripe, VAPID/email provider, eBay/Amazon developer credentials, DPMA/EUIPO filing, native apps, tester invites.", de: "A–Z-Test, 10. Dez. 2026 — Ausrichtung + Rahmen: Die Deko-Ausschnitte des Heros verdeckten auf Handys das „OWLGET.“-Wortzeichen und „Good morning“ des Telefons — sie sind jetzt kleiner, im freien Raum über/neben dem Telefon geparkt und tipp-transparent, sodass nie Text verdeckt wird (geprüft in Handy- + Desktop-Screenshots, beide Modi); die „14 Watchers“-Statistik im Sell-Panel wurde am Panelrand abgeschnitten — die Statistik-Zeile bricht jetzt im Panel um. Ebenfalls BESTANDEN: Dunkel/Hell (ein Umschalter kippt Kopf, Hero, Bereiche, Messages-Glas und Fußzeile gemeinsam; braune Bereiche hellen im Hellmodus mit dunklem Text auf); Fußzeile (alle Spalten navigieren und landen oben auf der Zielseite, Socials verlinken auf die echten Owlget-Konten, Store-Badges öffnen die ehrliche Bald-verfügbar-Seite); Alarme (die Glocke führt Preisstürze, Schutz-Stürze, Garantie-/Rückgabe-/Lieferfenster, Wunschlisten-Treffer und ungelesene Nachrichten zusammen — keine Duplikate); Premium (Vergleich Gratis vs. 4,99 € + nur Warteliste, keine Zahlung, Einrichtungsschritte abgedruckt); Rechtliches (Datenschutz/AGB/Impressum live, Impressum zeigt die echten Daten des Besitzers oder ehrliche Platzhalter); Launch-Status (öffentliche Seite + Admin-Checkliste: Konten Live; Zahlungen, Push-/E-Mail-Alarme, Händler-APIs, Marke und native App ehrlich „Einrichtung nötig“). Die Händler-Marquee ist der einzige absichtliche Seiten-Scroller (Logos laufen rechts-nach-links; die Leiste lässt sich auch wischen). OFFEN, nur Besitzer: Live-KI-Schlüssel beim Hoster, Stripe, VAPID/E-Mail-Anbieter, eBay-/Amazon-Entwicklerdaten, DPMA-/EUIPO-Anmeldung, native Apps, Tester-Einladungen." },
  { status: "fixed", en: "Privacy choices are now real controls, not just words in the Privacy policy: a first-visit notice explains the two kinds of on-device storage (essential: sign-in, theme, language — optional: chat history, deals-deck progress, the on-device error log). “Essential only” deletes the optional stores from the device and stops every optional write; the footer’s “Privacy choices” link reopens the choice at any time. Owlget still runs no advertising or analytics trackers.", de: "Die Datenschutz-Auswahl ist jetzt eine echte Einstellung, nicht nur Worte in der Datenschutzerklärung: Ein Hinweis beim ersten Besuch erklärt die zwei Arten der Geräte-Speicherung (notwendig: Anmeldung, Design, Sprache — optional: Chatverlauf, Fortschritt im Deals-Stapel, das Fehlerprotokoll auf dem Gerät). „Nur notwendige“ löscht die optionalen Speicher vom Gerät und stoppt jeden optionalen Schreibzugriff; der Fußzeilen-Link „Datenschutz-Auswahl“ öffnet die Wahl jederzeit erneut. Owlget nutzt weiterhin keine Werbe- oder Analyse-Tracker." },
  { status: "fixed", en: "Error visibility: Owlget now records its own crashes and failed requests on the device and lists the latest 25 for the owner in Admin → Error log — a broken button no longer stays invisible until a user reports it. The log stays on the device and nothing is sent anywhere; an external reporter can forward it later.", de: "Fehler-Sichtbarkeit: Owlget zeichnet jetzt eigene Abstürze und fehlgeschlagene Anfragen auf dem Gerät auf und listet die letzten 25 für den Besitzer unter Admin → Fehlerprotokoll — ein kaputter Button bleibt nicht mehr unsichtbar, bis ein Nutzer ihn meldet. Das Protokoll bleibt auf dem Gerät, nichts wird gesendet; ein externer Melder kann es später weiterleiten." },
  { status: "ok", en: "Data notice checked against reality: the profile and sign-in copy say data is stored server-side and attached to your account when you sign in. The old “stored on this device only” wording from the retired stub build appears nowhere in the app.", de: "Daten-Hinweis gegen die Realität geprüft: Profil- und Anmelde-Texte sagen, dass Daten serverseitig gespeichert und beim Anmelden mit dem Konto verknüpft werden. Der alte Wortlaut „nur auf diesem Gerät gespeichert“ aus dem stillgelegten Stub-Build kommt nirgends in der App vor." },
  { status: "fixed", en: "The standalone backend function crashed on load with “module not found: _lib/actions”. The package is pure ESM, and Node's ESM loader — which runs the Vercel Function — rejects extensionless relative imports, even though TypeScript's bundler resolution accepted them. Every relative import in the backend now carries its explicit .js extension, the API typecheck runs under NodeNext resolution so it can never regress silently, and the compiled function was verified loading under plain Node ESM. The deploy package was re-synced with all of the fixes below in the same pass.", de: "Die eigenständige Backend-Funktion stürzte beim Laden mit „module not found: _lib/actions“. Das Paket ist reines ESM, und der ESM-Loader von Node — der die Vercel Function ausführt — verweigert relative Importe ohne Dateiendung, obwohl die Bundler-Auflösung von TypeScript sie akzeptierte. Jeder relative Import im Backend trägt jetzt seine explizite .js-Endung, die API-Typprüfung läuft mit NodeNext-Auflösung, damit das nie wieder still durchrutscht, und die kompilierte Funktion wurde unter reinem Node ESM als ladend verifiziert. Das Deploy-Paket wurde im selben Durchlauf mit allen folgenden Fixes neu synchronisiert." },
  { status: "fixed", en: "Profile “Saved” hero showed the £286.40 example figure (currency-converted) as if it were your real savings when nothing had been saved yet. It now shows your real total — £0.00 until Owlget actually saves you money. The labelled example stays only inside the homepage phone artwork.", de: "Die „Gespart“-Karte im Profil zeigte den Beispielbetrag von 286,40 £ (umgerechnet) als echte Ersparnis, obwohl noch nichts gespart war. Jetzt steht dort deine echte Summe — 0,00 £, bis Owlget dir wirklich Geld spart. Das beschriftete Beispiel bleibt nur in der Handy-Grafik auf der Startseite." },
  { status: "fixed", en: "The savings count-up animation could run below zero when its first frame timestamp raced its start time — the profile briefly showed a large negative “Saved” figure (and £0.00 as “-£0.00”). Progress is now clamped at zero, and every savings term in the total is floored at zero too.", de: "Die Hochzähl-Animation der Ersparnis konnte unter null laufen, wenn der Zeitstempel des ersten Frames vor ihrer Startzeit lag — im Profil stand kurz ein großer negativer „Gespart“-Betrag (und 0,00 £ als „-0,00 £“). Der Fortschritt wird jetzt bei null geklemmt, und jeder Ersparnis-Anteil in der Summe ist ebenfalls bei null gedeckelt." },
  { status: "fixed", en: "Notifications showed every wishlist price hit twice — once as a wishlist alert and once as the autopilot reminder for the same hit. Duplicates are now merged; the reminder itself still lives in Own.", de: "Benachrichtigungen zeigten jeden Wunschlisten-Preistreffer doppelt — einmal als Wunschlisten-Alarm und einmal als Autopilot-Erinnerung für denselben Treffer. Duplikate werden jetzt zusammengeführt; die Erinnerung selbst bleibt unter „Own“." },
  { status: "fixed", en: "On phones with a home indicator, page and footer bottoms could sit too close behind the fixed bottom bar. Bottom clearance now includes the safe-area inset, so the last content always clears the bar.", de: "Auf Handys mit Home-Indikator konnten Seiten- und Fußzeilenende zu knapp hinter der festen unteren Leiste sitzen. Der untere Abstand enthält jetzt den Safe-Area-Abstand — der letzte Inhalt bleibt immer frei sichtbar." },
  { status: "fixed", en: "On desktop the header search label was squeezed and cut off (“Search or paste a pro…”). The header now gives it room — the language switcher moves to the menu and footer below extra-large widths, and the pill uses a short label (“Search or paste a link”) until wide screens, where the full wording returns.", de: "Auf dem Desktop wurde die Such-Beschriftung im Kopfbereich gequetscht und abgeschnitten („Search or paste a pro…“). Der Kopfbereich gibt ihr jetzt Platz — der Sprachumschalter wandert unterhalb von XL-Breiten ins Menü und die Fußzeile, und die Suche nutzt bis zu breiten Bildschirmen eine kurze Beschriftung („Suche oder Link einfügen“); dort kehrt der volle Wortlaut zurück." },
  { status: "fixed", en: "Product names inside the homepage phone were clipped next to their prices. Type and spacing in the tracked and negotiate rows were adjusted so names and prices fit.", de: "Produktnamen im Handy auf der Startseite wurden neben ihren Preisen abgeschnitten. Schrift und Abstände in den Tracking- und Verhandlungs-Zeilen wurden angepasst, sodass Namen und Preise passen." },
  { status: "ok", en: "Every section exercised and working: Home, Shop (Deals, Wishlist, Scan & links), Messages (retailer logos and buyer pictures on threads), Own, Sell, Together, Chat, Profile, Premium and the info pages — no console errors, no broken images, no sideways scrolling at phone width, in dark and light themes.", de: "Alle Bereiche geprüft und funktionsfähig: Start, Shop (Deals, Wunschliste, Scan & Links), Nachrichten (Händler-Logos und Käuferbilder an den Threads), Own, Sell, Together, Chat, Profil, Premium und die Info-Seiten — keine Konsolenfehler, keine defekten Bilder, kein seitliches Scrollen in Handybreite, in dunklem und hellem Modus." },
  { status: "open", en: "Not a code bug: the live backend (database + API keys on the host) is what makes AI chat, search and voice fully live on the public site — see Production readiness above.", de: "Kein Code-Fehler: Das Live-Backend (Datenbank + API-Schlüssel beim Hoster) macht KI-Chat, Suche und Stimme auf der öffentlichen Seite vollständig live — siehe „Production readiness“ oben." },
];

function SiteCheckReport() {
  const lang = useLang();
  const de = lang === "de";
  const chip = (s: "fixed" | "ok" | "open") =>
    s === "fixed"
      ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {de ? "Behoben" : "Fixed"}</span>
      : s === "ok"
        ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--text)] ring-1 ring-[var(--border)]"><Check className="h-3.5 w-3.5" aria-hidden /> {de ? "Geprüft" : "Checked"}</span>
        : <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]">{de ? "Offen" : "Open"}</span>;
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><ClipboardCheck className="h-5 w-5" aria-hidden /> {de ? "Website-Check — zuletzt 10. Dez. 2026" : "Site check — latest 10 Dec 2026"}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{de ? "Vollständige Bug-, Design- und A–Z-Funktionsprüfung: jede Sektion einzeln auf Handy und Desktop, in dunklem und hellem Modus durchgeklickt. Ergebnisse und behobene Fehler stehen unten." : "Full bug, design and A–Z feature pass: every section driven one by one on phone and desktop, in dark and light themes. Results and fixed failures are recorded below."}</p>
      <ul className="mt-3 grid gap-1.5">
        {SITE_CHECK.map((f, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
            <span className="min-w-0 flex-1 text-sm leading-relaxed text-[var(--text)]">{de ? f.de : f.en}</span>
            {chip(f.status)}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ------------------------------------------------------- Legal details form
// Owner-only: the operator's real business details for the Imprint.
// Saved via saveLegalDetails (server owner-gated, global setting);
// the Imprint page renders them and keeps honest placeholders for
// anything still empty.
type LegalForm = { operatorName: string; street: string; cityLine: string; country: string; email: string; phone: string; responsible: string; vatId: string; disputeNote: string };
const LEGAL_FIELDS: { key: keyof LegalForm; labelKey: string }[] = [
  { key: "operatorName", labelKey: "legal.operatorName" },
  { key: "street", labelKey: "legal.street" },
  { key: "cityLine", labelKey: "legal.cityLine" },
  { key: "country", labelKey: "legal.country" },
  { key: "email", labelKey: "legal.email" },
  { key: "phone", labelKey: "legal.phone" },
  { key: "responsible", labelKey: "legal.responsible" },
  { key: "vatId", labelKey: "legal.vatId" },
  { key: "disputeNote", labelKey: "legal.disputeNote" },
];
function LegalDetailsForm() {
  useLang();
  const queryClient = useQueryClient();
  const legalQ = useQuery({ queryKey: ["legal-details"], queryFn: () => api.getLegalDetails({}) });
  const [form, setForm] = useState<LegalForm>({ operatorName: "", street: "", cityLine: "", country: "", email: "", phone: "", responsible: "", vatId: "", disputeNote: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const loadedFor = useRef<string>("");
  useEffect(() => {
    const d = legalQ.data;
    if (!d) return;
    const sig = JSON.stringify(d);
    if (loadedFor.current === sig) return;
    loadedFor.current = sig;
    setForm({ operatorName: d.operatorName, street: d.street, cityLine: d.cityLine, country: d.country, email: d.email, phone: d.phone, responsible: d.responsible, vatId: d.vatId, disputeNote: d.disputeNote });
  }, [legalQ.data]);
  const save = useMutation({
    mutationFn: async () => api.saveLegalDetails({ ...form }),
    onSuccess: () => { setMsg(t("legal.saved")); queryClient.invalidateQueries({ queryKey: ["legal-details"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Mail className="h-5 w-5" aria-hidden /> {t("legal.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("legal.intro")}</p>
      {legalQ.data && (
        <p className="mt-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${legalQ.data.complete ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
            {legalQ.data.complete ? <Check className="h-3.5 w-3.5" aria-hidden /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden />} {legalQ.data.complete ? t("legal.complete") : t("legal.incomplete")}
          </span>
        </p>
      )}
      <form
        className="mt-3 grid gap-3"
        onSubmit={(e) => { e.preventDefault(); setMsg(null); save.mutate(); }}
      >
        {LEGAL_FIELDS.map((f) => (
          <Field key={f.key} label={t(f.labelKey)}>
            <input
              {...FIELDS.saveLegalDetails[f.key]}
              className={inputCls}
              value={form[f.key]}
              onChange={(e) => setForm((c) => ({ ...c, [f.key]: e.target.value }))}
              aria-label={t(f.labelKey)}
            />
          </Field>
        ))}
        {msg && <p role="status" className="text-sm font-medium text-[var(--text)]">{msg}</p>}
        <div><button type="submit" className={btnPrimary} disabled={save.isPending || legalQ.isPending}>{save.isPending ? t("profile.saving") : t("legal.save")}</button></div>
      </form>
    </section>
  );
}

// ------------------------------------------------------- Launch checklist
// Legal / trademark / tester readiness, owner-only like the rest of
// Admin. Two kinds of rows. LIVE rows are computed from the app's
// own state right now — imprint completeness, retailer API test
// results, backend core config, this device's error log, waitlist
// count — and can never be ticked by hand, so the checklist can't
// drift into fiction. YOUR-STEP rows are the filings, registrations
// and logins only Omar can do (DPMA/EUIPO, Gewerbe, tester invites);
// he ticks them off here and the ticks persist on this device only,
// the same on-device pattern as the error log.
const LAUNCH_CHECKS_KEY = "owlget-launch-checks-v1";
function readLaunchChecks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LAUNCH_CHECKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) if (typeof v === "boolean") out[k] = v;
    return out;
  } catch { return {}; }
}

function LaunchChecklist() {
  useLang();
  const legalQ = useQuery({ queryKey: ["legal-details"], queryFn: () => api.getLegalDetails({}) });
  const rapiQ = useQuery({ queryKey: ["retailer-apis"], queryFn: () => api.getRetailerApiConnections({}) });
  const cfgQ = useQuery({ queryKey: ["production-config"], queryFn: () => api.getProductionConfig({}) });
  const aiQ = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const wlQ = useQuery({ queryKey: ["premium-waitlist"], queryFn: () => api.getPremiumWaitlist({}) });
  const [checks, setChecks] = useState<Record<string, boolean>>(() => readLaunchChecks());
  const [errCount] = useState<number>(() => readClientErrors().length);
  const toggle = (id: string, v: boolean) => {
    setChecks((c) => {
      const next = { ...c, [id]: v };
      if (optionalStorageAllowed()) {
        try { window.localStorage.setItem(LAUNCH_CHECKS_KEY, JSON.stringify(next)); } catch { /* private mode */ }
      }
      return next;
    });
  };
  const connected = (id: string) => aiQ.data?.providers.find((p) => p.id === id)?.connected === true;
  const cfg = cfgQ.data;
  const liveRows: { label: string; done: boolean | null }[] = [
    { label: t("launch.live.imprint"), done: legalQ.data ? legalQ.data.complete : null },
    { label: t("launch.live.ebay"), done: rapiQ.data ? rapiQ.data.ebay.configured && rapiQ.data.ebay.lastTestOk === true : null },
    { label: t("launch.live.amazon"), done: rapiQ.data ? rapiQ.data.amazon.configured && rapiQ.data.amazon.lastTestOk === true : null },
    { label: t("launch.live.backend"), done: cfg ? cfg.databaseUrlSet && cfg.authSecretSet && (cfg.envKeys.gemini || connected("gemini")) && (cfg.envKeys.tavily || connected("tavily")) : null },
    { label: errCount === 0 ? t("launch.live.errors") : t("launch.live.errorsN", { n: String(errCount) }), done: errCount === 0 },
    // Payments + alerts flip from the server's own env report: billing
    // counts as live only when all three Stripe values exist, alerts
    // only when both VAPID keys and the email provider key exist —
    // never ticked by hand. The native-store row stays Open by
    // construction: no store app exists yet (the installable web app
    // is tracked on the public status page, not here).
    { label: t("launch.live.payments"), done: cfg ? cfg.payments.stripeSecretSet && cfg.payments.stripePublishableSet && cfg.payments.stripePriceSet : null },
    { label: t("launch.live.alerts"), done: cfg ? (cfg.alerts.vapidPublicSet && cfg.alerts.vapidPrivateSet) || cfg.alerts.vapidSavedInApp : null },
    { label: t("launch.live.awin"), done: rapiQ.data ? rapiQ.data.awin.configured && rapiQ.data.awin.lastTestOk === true : null },
    { label: t("launch.live.app"), done: false },
  ];
  const manualRows: { id: string; label: string }[] = [
    { id: "tm-search", label: t("launch.tm.search") },
    { id: "tm-file", label: t("launch.tm.file") },
    { id: "legal-gst", label: t("launch.legal.gst") },
    { id: "legal-review", label: t("launch.legal.review") },
    { id: "legal-domain", label: t("launch.legal.domain") },
    { id: "testers-group", label: t("launch.testers.group") },
    { id: "testers-feedback", label: t("launch.testers.feedback") },
    { id: "testers-phone", label: t("launch.testers.phone") },
  ];
  const pill = (done: boolean | null) => done === null
    ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]">…</span>
    : done
      ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {t("launch.state.done")}</span>
      : <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]"><CircleAlert className="h-3.5 w-3.5" aria-hidden /> {t("launch.state.open")}</span>;
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("launch.title")}>
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><ClipboardCheck className="h-5 w-5" aria-hidden /> {t("launch.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("launch.intro")}</p>
      <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--dim)]">{t("launch.state.live")}</p>
      <ul className="mt-2 grid gap-1.5">
        {liveRows.map((r) => (
          <li key={r.label} className="flex min-h-11 items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
            <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--text)]">{r.label}</span>
            {pill(r.done)}
          </li>
        ))}
        {wlQ.data && (
          <li className="flex min-h-11 items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
            <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--text)]">{t("launch.live.waitlist", { n: String(wlQ.data.count) })}</span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]">{wlQ.data.count}</span>
          </li>
        )}
      </ul>
      <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--dim)]">{t("launch.state.yours")}</p>
      <div className="mt-2 grid gap-2">
        {manualRows.map((r) => (
          <Toggle key={r.id} label={r.label} hint="" checked={checks[r.id] === true} onChange={(v) => toggle(r.id, v)} />
        ))}
      </div>
      <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-xs leading-relaxed text-[var(--dim)]">{t("launch.tm.note")}</p>
    </section>
  );
}

// ------------------------------------------------------------- Owner admin
// Everything operational lives here and ONLY here: the owner's API
// keys, the autopilot controls, the business roadmap, data export /
// price cleanup and owner stats. The server owner-gates these
// actions already; the panel itself shows a signed-in non-owner
// nothing but an honest notice, and no customer-facing navigation
// links here — the only doors are the owner rows in Profile and the
// header menu, both rendered for the owner only.
function AdminView({ go, profile, onProfile }: { go: (t: Tab) => void; profile: Profile; onProfile: (p: Profile) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });
  const dashQ = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const wlQ = useQuery({ queryKey: ["premium-waitlist"], queryFn: () => api.getPremiumWaitlist({}) });
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [purgeMsg, setPurgeMsg] = useState<string | null>(null);
  const exportData = useMutation({
    mutationFn: () => api.exportMyData({}),
    onSuccess: (r) => {
      const blob = new Blob([r.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "owlget-my-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExportMsg(t("data.done"));
    },
    onError: () => setExportMsg(t("data.failed")),
  });
  const purge = useMutation({
    mutationFn: () => api.purgeImplausiblePrices({}),
    onSuccess: (r) => {
      queryClient.invalidateQueries();
      setPurgeMsg(r.offersRemoved > 0 || r.wishlistCleared > 0
        ? t("data.purgeDone", { reports: String(r.reportsScanned), removed: String(r.offersRemoved), fixed: String(r.reportsFixed), wish: String(r.wishlistCleared) })
        : t("data.purgeNone", { reports: String(r.reportsScanned) }));
    },
    onError: (e) => setPurgeMsg(e instanceof Error ? e.message : t("data.failed")),
  });

  if (accessQ.data && !accessQ.data.isOwner) {
    return (
      <div className="mx-auto grid w-full max-w-2xl gap-4">
        <button type="button" onClick={() => go("profile")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("conn.back")}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("conn.back")}
        </button>
        <section className="rounded-[28px] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="font-display flex items-center gap-2 text-2xl font-black tracking-tight text-[var(--text)]"><ShieldCheck className="h-6 w-6" aria-hidden /> {t("admin.title")}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">{t("admin.only")}</p>
        </section>
      </div>
    );
  }

  const d = dashQ.data;
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <button type="button" onClick={() => go("profile")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("conn.back")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("conn.back")}
      </button>
      <div className="hero-surface relative overflow-hidden rounded-[28px] p-6 text-[var(--hero-text)] shadow-[var(--shadow-card)]">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><Plug className="h-6 w-6" aria-hidden /></span>
          <h2 className="font-display text-3xl font-black tracking-tight">{t("admin.title")}</h2>
        </div>
        {d && (
          <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statSaved")}: {fmt(d.totalSavedCents)}</span>
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statDeals")}: {d.dealCount}</span>
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statOwned")}: {d.ownedCount}</span>
            {wlQ.data && wlQ.data.count > 0 && <span className="rounded-full bg-[#cdf463] px-3 py-1.5 text-black">{t("premium.count", { n: String(wlQ.data.count) })}</span>}
          </div>
        )}
      </div>

      <AiConnections />
      <RetailerApiConnections go={go} />
      <PushAdminCard />
      <OAuthSetupSection />
      <ProductionReadiness />
      <LaunchChecklist />
      <SiteCheckReport />
      <ErrorLogPanel />
      <VoiceLogPanel />
      <AiRouterTestPanel />
      <LegalDetailsForm />

      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("auto.title")}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t("auto.intro")}</p>
        <div className="mt-3 grid gap-2">
          <Toggle label={t("auto.master")} hint={t("auto.masterHint")} checked={profile.autopilot} onChange={(v) => onProfile({ ...profile, autopilot: v })} />
          {profile.autopilot && (
            <>
              <Toggle label={t("auto.priceChecks")} hint={t("auto.priceChecksHint")} checked={profile.autoPriceChecks} onChange={(v) => onProfile({ ...profile, autoPriceChecks: v })} />
              <Toggle label={t("auto.negotiation")} hint={t("auto.negotiationHint")} checked={profile.autoNegotiation} onChange={(v) => onProfile({ ...profile, autoNegotiation: v })} />
              <Toggle label={t("auto.protection")} hint={t("auto.protectionHint")} checked={profile.autoProtection} onChange={(v) => onProfile({ ...profile, autoProtection: v })} />
              <Toggle label={t("auto.receipts")} hint={t("auto.receiptsHint")} checked={profile.autoReceipts} onChange={(v) => onProfile({ ...profile, autoReceipts: v })} />
              <Toggle label={t("auto.reminders")} hint={t("auto.remindersHint")} checked={profile.autoReminders} onChange={(v) => onProfile({ ...profile, autoReminders: v })} />
              <Toggle label={t("auto.dealRefresh")} hint={t("auto.dealRefreshHint")} checked={profile.autoDealRefresh} onChange={(v) => onProfile({ ...profile, autoDealRefresh: v })} />
            </>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">{t("auto.limits")}</p>
      </section>

      <RoadmapView />

      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Download className="h-5 w-5" aria-hidden /> {t("data.title")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("data.body")}</p>
        <button type="button" className={`${btnGhost} mt-3`} onClick={() => exportData.mutate()} disabled={exportData.isPending}>
          <Download className="h-4 w-4" aria-hidden /> {exportData.isPending ? t("data.exporting") : t("data.export")}
        </button>
        {exportMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{exportMsg}</p>}
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t("data.purgeBody")}</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t("data.purgeAuto")}</p>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => purge.mutate()} disabled={purge.isPending}>
            <Sparkles className="h-4 w-4" aria-hidden /> {purge.isPending ? t("data.purging") : t("data.purge")}
          </button>
          {purgeMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{purgeMsg}</p>}
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------- Account / sign-in
type Account = ApiResponse<typeof api, "getAccount">["user"];
type OAuthProvider = "google" | "facebook" | "apple";

function getSessionToken(): string {
  try { return window.localStorage.getItem("modo-session") ?? ""; } catch { return ""; }
}
function setSessionToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem("modo-session", token);
    else window.localStorage.removeItem("modo-session");
  } catch { /* private mode */ }
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.58v2.97h3.87c2.26-2.09 3.57-5.16 3.57-8.74z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-2.97c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.07A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.31A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.58.38-2.31V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.07z" />
      <path fill="#EA4335" d="M12 4.73c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.98 3.07C6.22 6.84 8.87 4.73 12 4.73z" />
    </svg>
  );
}
function AppleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103.965 12.09 1.48 2.925 3.24 6.214 5.556 6.089 2.237-.117 3.083-1.443 5.783-1.443 2.675 0 3.522 1.443 5.923 1.402 2.45-.04 4.006-2.217 5.496-5.156.863-1.696 1.219-3.336 1.242-3.42-.028-.013-2.382-.917-3.93-3.65-1.237-2.172-2.254-5.564-2.216-5.655-.058-.023-2.246-1.403-5.698-1.23M15.52 3.83c.843-1.012 1.41-2.418 1.256-3.82-1.216.05-2.684.806-3.556 1.818-.78.906-1.468 2.354-1.284 3.737 1.357.106 2.742-.691 3.584-1.735" />
    </svg>
  );
}

function AccountSection({ profile, onProfileSync }: { profile: Profile; onProfileSync: (p: Profile) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string>(() => getSessionToken());
  const account = useQuery({ queryKey: ["account", token], queryFn: () => api.getAccount({ token }), enabled: token.length > 0 });
  const oauthCfg = useQuery({ queryKey: ["oauth-config"], queryFn: () => api.getOAuthConfig({}) });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [setupMsg, setSetupMsg] = useState<string | null>(null);
  const pageAddress = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";

  // A social sign-in completes in the provider tab and stores the session
  // in localStorage — pick it up when this tab regains focus.
  useEffect(() => {
    const sync = () => setToken(getSessionToken());
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const user = account.data?.user ?? null;

  function errText(code: string | null): string {
    if (code === "exists") return t("auth.errExists");
    if (code === "credentials") return t("auth.errCredentials");
    if (code === "oauth") return t("auth.errOAuth");
    return t("auth.errGeneric");
  }

  function finishAuth(res: { ok: boolean; error: string | null; token: string | null; user: Account }) {
    if (res.ok && res.token && res.user) {
      setSessionToken(res.token);
      setToken(res.token);
      setPassword("");
      setErr(null);
      // Attach the account identity to the editable profile. Nothing else
      // in the profile, and no saved data, is touched.
      const next: Profile = { ...profile, name: res.user.name || profile.name, email: res.user.email };
      void api.updateProfile(next).then(() => {
        onProfileSync(next);
        queryClient.invalidateQueries({ queryKey: ["profile"] });
      }).catch(() => {});
    } else {
      setErr(errText(res.error));
    }
  }

  const emailAuth = useMutation({
    mutationFn: async () => (mode === "signup"
      ? await api.registerWithEmail({ name: name.trim(), email: email.trim(), password })
      : await api.signInWithEmail({ email: email.trim(), password })),
    onSuccess: finishAuth,
    onError: () => setErr(t("auth.errGeneric")),
  });

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    if (mode === "signup" && !name.trim()) { setErr(t("auth.errName")); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password || (mode === "signup" && password.length < 8)) {
      setErr(t("auth.errInvalid"));
      return;
    }
    emailAuth.mutate();
  }

  const signOutMut = useMutation({
    mutationFn: async () => { await api.signOut({ token }); },
    onSuccess: () => {
      setSessionToken(null);
      setToken("");
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });

  function startOAuth(provider: OAuthProvider) {
    setSetupMsg(null);
    setErr(null);
    const cfg = oauthCfg.data;
    const clientId = provider === "google" ? cfg?.googleClientId : provider === "facebook" ? cfg?.facebookAppId : cfg?.appleClientId;
    const label = provider === "google" ? "Google" : provider === "facebook" ? "Facebook" : "Apple";
    if (!clientId) {
      // Honest state: social sign-in activates only once the owner adds
      // their own developer app ID below. Nothing is faked.
      setSetupMsg(t("auth.setupNeeded", { provider: label }));
      return;
    }
    const redirectUri = pageAddress;
    const state = `modo-${provider}`;
    let url = "";
    if (provider === "google") {
      url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=id_token&scope=${encodeURIComponent("openid email profile")}&state=${state}&nonce=${Math.random().toString(36).slice(2)}`;
    } else if (provider === "facebook") {
      url = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent("email,public_profile")}&state=${state}`;
    } else {
      url = `https://appleid.apple.com/auth/authorize?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=${encodeURIComponent("code id_token")}&response_mode=fragment&scope=${encodeURIComponent("name email")}&state=${state}`;
    }
    window.open(url, "_blank", "noopener");
  }

  const socialBtn =
    "flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[var(--surface-2)] px-5 text-[15px] font-bold text-[var(--text)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.98]";

  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("auth.title")}>
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("auth.title")}</h3>
      {token && account.isPending ? (
        // Session is being restored — never flash the sign-in form at
        // someone who is already signed in.
        <p className="mt-3 text-sm text-[var(--dim)]" role="status">{t("auth.checking")}</p>
      ) : user ? (
        <div className="mt-4">
          <div className="flex items-center gap-4">
            <AvatarDisplay avatar={profile.avatar} avatarColor={profile.avatarColor} name={user.name || profile.name} customUrl={null} sizeCls="h-14 w-14" textCls="text-xl" />
            <div className="min-w-0">
              <p className="font-display truncate text-lg font-extrabold text-[var(--text)]">{user.name || user.email}</p>
              <p className="truncate text-sm text-[var(--dim)]">{t("auth.signedInAs", { email: user.email })}</p>
              <p className="text-sm text-[var(--dim)]">{t("auth.viaProvider", { provider: user.provider === "email" ? t("auth.email") : user.provider })}</p>
            </div>
          </div>
          <button type="button" className={`${btnGhost} mt-4`} onClick={() => signOutMut.mutate()} disabled={signOutMut.isPending}>
            {t("auth.signOut")}
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t("auth.sub")}</p>
          {/* Social sign-in buttons render ONLY for providers whose
              client ID is actually configured (saved by the owner or
              provided as a server env var). Until then they stay
              hidden — no dead buttons, no fake sign-in. */}
          {(oauthCfg.data?.googleClientId || oauthCfg.data?.facebookAppId || oauthCfg.data?.appleClientId) ? (
            <>
              <div className="mt-4 grid gap-2.5">
                {oauthCfg.data?.googleClientId && (
                  <button type="button" className={socialBtn} onClick={() => startOAuth("google")}>
                    <GoogleIcon className="h-5 w-5" /> {t("auth.google")}
                  </button>
                )}
                {oauthCfg.data?.facebookAppId && (
                  <button type="button" className={socialBtn} onClick={() => startOAuth("facebook")}>
                    <span className="text-[#1877F2]"><FacebookIcon className="h-5 w-5" /></span> {t("auth.facebook")}
                  </button>
                )}
                {oauthCfg.data?.appleClientId && (
                  <button type="button" className={socialBtn} onClick={() => startOAuth("apple")}>
                    <AppleIcon className="h-5 w-5" /> {t("auth.apple")}
                  </button>
                )}
              </div>
              {setupMsg && <p role="status" className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--text)]">{setupMsg}</p>}
              <div className="my-4 flex items-center gap-3" aria-hidden>
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t("auth.or")}</span>
                <span className="h-px flex-1 bg-[var(--border)]" />
              </div>
            </>
          ) : null}
          {!(oauthCfg.data?.googleClientId || oauthCfg.data?.facebookAppId || oauthCfg.data?.appleClientId) && (
            <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--dim)]">{t("auth.socialPending")}</p>
          )}
          <form className="grid gap-3" onSubmit={submitEmail}>
            {mode === "signup" && (
              <Field label={t("auth.name")}>
                <input {...FIELDS.registerWithEmail.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-label={t("auth.name")} />
              </Field>
            )}
            <Field label={t("auth.email")}>
              <input {...FIELDS.signInWithEmail.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-label={t("auth.email")} />
            </Field>
            <Field label={t("auth.password")}>
              <input {...FIELDS.signInWithEmail.password} type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} aria-label={t("auth.password")} />
            </Field>
            {mode === "signup" && <p className="-mt-1 text-xs text-[var(--dim)]">{t("auth.passwordHint")}</p>}
            {err && <p role="alert" className="text-sm font-semibold text-[var(--danger)]">{err}</p>}
            <button type="submit" className={btnPrimary} disabled={emailAuth.isPending}>
              {emailAuth.isPending ? t("auth.working") : mode === "signup" ? t("auth.signUp") : t("auth.signIn")}
            </button>
          </form>
          <p className="mt-3 text-sm text-[var(--dim)]">
            {mode === "signin" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
            <button type="button" className="font-bold text-[var(--text)] underline underline-offset-2" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setErr(null); }}>
              {mode === "signin" ? t("auth.signUp") : t("auth.signIn")}
            </button>
          </p>
        </div>
      )}

    </section>
  );
}

// "Owlget saved me €X" share card + referral invite. The savings figure
// is the user's real dashboard total; the invite is a personal code
// with an honest note — referral rewards only start when Premium
// billing launches, and the copy says exactly that.
function ShareInviteCard({ savedCents }: { savedCents: number | null }) {
  useLang();
  const codeQ = useQuery({ queryKey: ["referral-code"], queryFn: () => api.getReferralCode({}) });
  const [copied, setCopied] = useState(false);
  const inviteText = codeQ.data ? t("share.inviteText", { code: codeQ.data.code }) : "";
  async function copyInvite() {
    if (!inviteText) return;
    try { await navigator.clipboard.writeText(inviteText); setCopied(true); } catch { setCopied(false); }
  }
  return (
    <>
      <section aria-label={t("share.cardBtn")} className="hero-surface rounded-[28px] p-5 text-[var(--hero-text)] shadow-[var(--shadow-card)]">
        <p className="owlget-logo font-display flex items-center gap-2 text-xl leading-none"><OwlMark size={22} className="shrink-0" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
        <p className="font-display mt-4 text-4xl font-black tracking-tight text-[var(--accent)]">{savedCents != null ? fmt(savedCents) : "—"}</p>
        <p className="mt-1 text-sm font-semibold text-[var(--hero-sub)]">{t("share.cardBody")}</p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#cdf463] px-5 text-sm font-extrabold text-black transition-transform active:scale-95"
          onClick={() => { if (savedCents != null) void shareText("Owlget", t("home.shareText", { amount: fmt(savedCents) })); }}
        >
          <Share2 className="h-4 w-4" aria-hidden /> {t("share.cardBtn")}
        </button>
      </section>
      <section aria-label={t("share.inviteTitle")} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><UserPlus className="h-5 w-5" aria-hidden /> {t("share.inviteTitle")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("share.inviteBody")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t("share.codeLabel")}</span>
          <span className="rounded-full bg-[var(--surface-2)] px-3.5 py-1.5 font-display text-base font-black tracking-wide text-[var(--text)]">{codeQ.data?.code ?? "…"}</span>
          <button type="button" className={btnGhost} onClick={() => void copyInvite()} disabled={!codeQ.data} aria-label={t("share.copyInvite")}>
            {copied ? <><Check className="h-4 w-4" aria-hidden /> {t("share.copied")}</> : <><Copy className="h-4 w-4" aria-hidden /> {t("share.copyInvite")}</>}
          </button>
        </div>
      </section>
    </>
  );
}

// ------------------------------------------------------- Share savings card
// A branded "Owlget saved you €X" card for the Profile hub, built
// ONLY from Omar's real savings total — Profile renders it solely
// when totalSavedCents > 0, so the number is always honest. Sharing
// sends the text (never a page URL — the shell owns page sharing):
// the Web Share API where the device offers it, a WhatsApp deep
// link, or copy-to-clipboard.
// ------------------------------------------------------- Referral invite
// A plain, honest invite: no fake bonus, no invented rewards — just
// "I use Owlget, try it", shared through the device share sheet,
// WhatsApp or copy. The more shoppers negotiate together, the more
// group-buying power everyone gets.
function ReferralCard() {
  useLang();
  const [copied, setCopied] = useState(false);
  const text = t("ref.text");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const copy = () => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => undefined);
  };
  const btnCls = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold transition-transform active:scale-95";
  return (
    <section aria-label={t("ref.title")} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <p className="flex items-center gap-2 font-display text-lg font-extrabold text-[var(--text)]"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e3d7ff] text-black"><UserPlus className="h-5 w-5" aria-hidden /></span> {t("ref.title")}</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t("ref.body")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {canShare && (
          <button type="button" onClick={() => { void navigator.share({ title: "OWLGET.", text }).catch(() => undefined); }} className={`${btnCls} bg-[var(--text)] text-[var(--bg)]`}>
            <Share2 className="h-4 w-4" aria-hidden /> {t("ref.cta")}
          </button>
        )}
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp — ${t("ref.cta")}`} className={`${btnCls} bg-[var(--surface-2)] text-[var(--text)]`}>
          <WhatsAppIcon className="h-5 w-5" /> WhatsApp
        </a>
        <button type="button" onClick={copy} className={`${btnCls} bg-[var(--surface-2)] text-[var(--text)]`}>
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? t("ref.copied") : t("ref.copy")}
        </button>
      </div>
    </section>
  );
}

function ShareSavingsCard({ savedCents, dealCount, ownedCount }: { savedCents: number; dealCount: number; ownedCount: number }) {
  useLang();
  const [copied, setCopied] = useState(false);
  const text = t("share.text", { amount: fmt(savedCents) });
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const share = () => { if (canShare) void navigator.share({ title: "OWLGET.", text }).catch(() => undefined); };
  const copy = () => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => undefined);
  };
  const btnCls = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold transition-transform active:scale-95";
  return (
    <section aria-label={t("share.title")} className="hero-surface relative overflow-hidden rounded-[28px] p-5 text-[var(--hero-text)] shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="owlget-logo font-display flex items-center gap-2 text-lg leading-none"><OwlMark size={22} beak="#b8e62e" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
        <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 text-xs font-bold ring-1 ring-[var(--border)]">{t("footer.slogan")}</span>
      </div>
      <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-[var(--hero-sub)]">{t("share.title")}</p>
      <p className="font-display mt-1 text-[42px] font-black leading-none tabular-nums">{fmt(savedCents)}</p>
      <p className="mt-2 text-sm font-medium text-[var(--hero-sub)]">{t("share.sub", { deals: String(dealCount), owned: String(ownedCount) })}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {canShare && (
          <button type="button" onClick={share} className={`${btnCls} bg-[#cdf463] text-black shadow-lg`}>
            <Share2 className="h-4 w-4" aria-hidden /> {t("share.cta")}
          </button>
        )}
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp — ${t("share.cta")}`} className={`${btnCls} bg-[var(--header-chip)] text-[var(--hero-text)] ring-1 ring-[var(--border)]`}>
          <WhatsAppIcon className="h-5 w-5" /> WhatsApp
        </a>
        <button type="button" onClick={copy} className={`${btnCls} bg-[var(--header-chip)] text-[var(--hero-text)] ring-1 ring-[var(--border)]`}>
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? t("share.copied") : t("share.copy")}
        </button>
      </div>
    </section>
  );
}

function ProfileView({ profile, onSaved, go, ask, onLanguage }: { profile: Profile; onSaved: (p: Profile) => void; go: (t: Tab) => void; ask: (text: string) => void; onLanguage?: (locale: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Profile>(profile);
  const [budget, setBudget] = useState(profile.monthlyBudgetCents != null ? String(profile.monthlyBudgetCents / 100) : "");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { setForm(profile); setBudget(profile.monthlyBudgetCents != null ? String(profile.monthlyBudgetCents / 100) : ""); }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      const budgetCents = budget.trim() ? parseEurToCents(budget) : null;
      const next: Profile = { ...form, monthlyBudgetCents: budgetCents };
      await api.updateProfile(next);
      return next;
    },
    onSuccess: (next) => { setMsg(t("profile.saved")); onSaved(next); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("profile.errSave")),
  });
  const reset = useMutation({
    mutationFn: () => api.resetAllData({ confirm: true }),
    onSuccess: () => { queryClient.invalidateQueries(); onSaved({ ...DEFAULT_PROFILE, theme: form.theme }); setConfirmReset(false); setMsg(t("profile.deletedAll")); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("profile.errDelete")),
  });

  const initial = (form.name.trim() || "O").charAt(0).toUpperCase();

  const [screen, setScreen] = useState<"hub" | "edit">("hub");
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });
  const dashQ = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const loyQ = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const ownedQ = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const dealsQ = useQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({}) });
  const threadsQ = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  // The dashboard is account-only (Omar: it showed a fake local
  // profile while nobody was signed in). Signed-out visitors get the
  // sign-in form plus what an account gives them — never the hub, its
  // savings figures or its activity. Sign-in state comes from the
  // real session: the account behind the stored token when there is
  // one, otherwise the server-side access check.
  const sessionToken = getSessionToken();
  const accountQ = useQuery({ queryKey: ["account", sessionToken], queryFn: () => api.getAccount({ token: sessionToken }), enabled: sessionToken.length > 0 });
  const signedIn = sessionToken.length > 0 ? accountQ.data?.user != null : accessQ.data?.signedIn === true;
  const accessKnown = sessionToken.length > 0 ? accountQ.data !== undefined : accessQ.data !== undefined;
  if (accessKnown && !signedIn) {
    return (
      <div className="mx-auto grid w-full max-w-[430px] gap-3">
        <section className="rounded-[22px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" aria-label={t("auth.title")}>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">{t("prof.guestTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t("prof.guestBody")}</p>
          <ul className="mt-4 grid gap-2.5">
            {[t("feat.compare.t"), t("feat.track.t"), t("feat.products.t"), t("feat.together.t")].map((label) => (
              <li key={label} className="flex items-center gap-2.5 text-sm font-bold text-[var(--text)]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><Check className="h-3.5 w-3.5" aria-hidden /></span>
                {label}
              </li>
            ))}
          </ul>
        </section>
        <AccountSection profile={profile} onProfileSync={onSaved} />
      </div>
    );
  }
  if (screen === "hub") {
    const d = dashQ.data;
    const hour = new Date().getHours();
    const greet = hour < 12 ? t("prof.greetMorning") : hour < 18 ? t("prof.greetAfternoon") : t("prof.greetEvening");
    const firstName = (form.name.trim() || t("prof.guestTitle")).split(" ")[0]!;
    // Savings sparkline: cumulative savings from bought deals over
    // time (real rows only); falls back to a two-point rise to the
    // current total, or a flat line when nothing is saved yet.
    const bought = (dealsQ.data?.deals ?? [])
      .filter((dl) => dl.status === "bought" && dl.budgetCents != null && dl.bestPriceCents != null)
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    let run = 0;
    const series = bought.map((dl) => (run += Math.max(0, (dl.budgetCents ?? 0) - (dl.bestPriceCents ?? 0))));
    const sparkVals = series.length >= 2 ? series : d && d.totalSavedCents > 0 ? [0, d.totalSavedCents] : [0, 0];
    const sparkMax = Math.max(1, ...sparkVals);
    const sparkPts = sparkVals.map((v, i) => `${(i / Math.max(1, sparkVals.length - 1)) * 260},${52 - (v / sparkMax) * 44}`).join(" ");
    const drops = (wishQ.data?.items ?? []).filter((w) => w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents);
    const watching = (ownedQ.data?.items ?? []).filter((o) => o.protectionStatus === "watching" || o.protectionStatus === "drop_found").length;
    const unread = (threadsQ.data?.threads ?? []).reduce((n, th) => n + th.unreadCount, 0);
    const quick: { label: string; icon: ReactNode; action: () => void; bg: string }[] = [
      { label: t("prof.qaAsk"), icon: <MessageCircle className="h-6 w-6" aria-hidden />, action: () => ask(""), bg: "bg-[#cdf463]" },
      { label: t("prof.qaScan"), icon: <Camera className="h-6 w-6" aria-hidden />, action: () => go("deals"), bg: "bg-[#e3d7ff]" },
      { label: t("prof.qaDeals"), icon: <Tag className="h-6 w-6" aria-hidden />, action: () => go("deals"), bg: "bg-[#fdeeda]" },
      { label: t("prof.qaNego"), icon: <MessagesSquare className="h-6 w-6" aria-hidden />, action: () => go("messages"), bg: "bg-[#ff9d87]" },
    ];
    const liveCards: { label: string; value: string; sub: string; icon: ReactNode; bg: string; action: () => void; badge?: string }[] = [
      { label: t("wid.drops"), value: drops.length ? String(drops.length) : "—", sub: drops.length ? drops.slice(0, 2).map((w) => w.name).join(", ") : t("wid.teach.wish"), icon: <TrendingDown className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]", action: () => go("wishlist") },
      { label: t("wid.protection"), value: fmt(d?.protectionPendingCents ?? 0), sub: t("prof.watchingN", { n: String(watching) }), icon: <ShieldCheck className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]", action: () => go("library") },
      { label: t("wid.negotiations"), value: String(d?.activeNegotiations ?? 0), sub: t("wid.negotiationsBody"), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb59d]", action: () => go("messages"), ...(unread > 0 ? { badge: t("prof.unread", { n: String(unread) }) } : {}) },
      { label: t("wid.gift"), value: loyQ.data ? fmt(loyQ.data.giftTotalCents) : "—", sub: t("gift.title"), icon: <Gift className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]", action: () => go("library") },
    ];
    type Act = { icon: ReactNode; title: string; sub: string; at: number; action: () => void };
    const acts: Act[] = [
      ...(dealsQ.data?.deals ?? []).map((dl): Act => ({ icon: <Tag className="h-4 w-4" aria-hidden />, title: dl.query, sub: fmtDate(new Date(dl.createdAt).toISOString().slice(0, 10)), at: new Date(dl.createdAt).getTime(), action: () => go("deals") })),
      ...(ownedQ.data?.items ?? []).map((o): Act => ({ icon: <PackageCheck className="h-4 w-4" aria-hidden />, title: o.name, sub: fmtDate(o.purchaseDate), at: new Date(o.createdAt).getTime(), action: () => go("library") })),
      ...(wishQ.data?.items ?? []).map((w): Act => ({ icon: <Heart className="h-4 w-4" aria-hidden />, title: w.name, sub: fmtDate(new Date(w.createdAt).toISOString().slice(0, 10)), at: new Date(w.createdAt).getTime(), action: () => go("wishlist") })),
    ].sort((a, b) => b.at - a.at).slice(0, 6);
    const rows: { label: string; icon: ReactNode; action: () => void; bg: string }[] = [
      { label: t("prof.edit"), icon: <Pencil className="h-5 w-5" aria-hidden />, action: () => setScreen("edit"), bg: "bg-[#e3d7ff]" },
      { label: t("prof.gift"), icon: <Gift className="h-5 w-5" aria-hidden />, action: () => go("library"), bg: "bg-[#fdeeda]" },
      // Owner admin (API keys, autopilot controls, roadmap, export
      // and stats) is offered to the owner only — a signed-in
      // customer never sees this row or the panel behind it.
      ...(accessQ.data?.signedIn && accessQ.data?.isOwner ? [{ label: t("admin.title"), icon: <ShieldCheck className="h-5 w-5" aria-hidden />, action: () => go("admin"), bg: "bg-[#ffb59d]" }] : []),
      { label: t("prof.premiumRow"), icon: <Crown className="h-5 w-5" aria-hidden />, action: () => go("premium"), bg: "bg-[#ffe9a8]" },
    ];
    const dropItem = drops[0] ?? null;
    const protDrop = (ownedQ.data?.items ?? []).find((o) => o.protectionStatus === "drop_found" && o.protectionBestCents != null) ?? null;
    const tracked = (wishQ.data?.items ?? []).slice(0, 2);
    return (
      <div className="mx-auto grid w-full max-w-[430px] gap-3">
        {/* The profile IS the phone: the hub mirrors the hero phone's
            screen block for block — logo + avatar header, greeting,
            the lavender saved card, a price-drop row, "Tracked for
            you", the negotiate card and the bottom icon nav — all
            fed by the same real data the phone mockup previews. */}
        <section aria-label={t("nav.profile")} className="overflow-hidden rounded-[28px] bg-white p-3.5 text-[#171321] shadow-[0_22px_48px_rgba(10,4,24,0.32)] ring-1 ring-black/10 sm:p-4">
          <div className="flex items-center justify-between">
            <p className="owlget-logo font-display flex items-center gap-1.5 text-[19px] tracking-tight">
              <span className="block h-[22px] w-[22px] shrink-0 [&>svg]:h-full [&>svg]:w-full"><OwlMark size={24} beak="#b8e62e" /></span>
              <span>OWLGET<span className="text-[#ff7a59]">.</span></span>
            </p>
            <AvatarDisplay avatar={form.avatar} avatarColor={form.avatarColor} name={form.name} customUrl={null} sizeCls="h-9 w-9" textCls="text-sm" />
          </div>
          <p className="font-display mt-4 text-[19px] font-extrabold leading-tight">{greet}, {firstName}</p>

          <div className="mt-2.5 rounded-[18px] bg-[#cdf463] p-3.5">
            <p className="text-xs font-semibold">{t("hero.youSaved")}</p>
            <p className="font-display mt-0.5 text-[28px] font-black leading-none tabular-nums"><CountUpMoney cents={d ? d.totalSavedCents : null} realOnly /></p>
            <p className="mt-1 text-xs">{t("hero.savedMonth")} · {t("prof.statDeals")}: {d?.dealCount ?? 0} · {t("prof.statOwned")}: {d?.ownedCount ?? 0}</p>
            <svg viewBox="0 0 260 56" className="mt-2 w-full" aria-hidden="true" preserveAspectRatio="none" style={{ height: 34 }}>
              <polyline points={sparkPts} fill="none" stroke="#171321" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(d?.protectionPendingCents ?? 0) > 0 && <span className="rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-bold ring-1 ring-black/5">{t("wid.protection")}: {fmt(d!.protectionPendingCents)}</span>}
              {(d?.negotiatedSavingsCents ?? 0) > 0 && <span className="rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-bold ring-1 ring-black/5">{t("wid.negotiations")}: {fmt(d!.negotiatedSavingsCents)}</span>}
              {(d?.protectionReceivedCents ?? 0) > 0 && <span className="rounded-full bg-[#cdf463] px-2.5 py-1 text-[11px] font-extrabold ring-1 ring-black/5">{t("wid.protection")}: {fmt(d!.protectionReceivedCents)}</span>}
            </div>
          </div>

          {(dropItem || protDrop) && (
            <button type="button" onClick={() => go(protDrop && !dropItem ? "library" : "wishlist")} className="mt-4 flex w-full items-center gap-2.5 text-left transition-transform active:scale-[0.99]" aria-label={t("hero.priceDrop")}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[#ffe3e0] text-[#c93a22]"><TrendingDown className="h-5 w-5" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold leading-tight">{t("hero.priceDrop")}</span>
                <span className="block truncate text-xs text-black/60">
                  {protDrop && !dropItem ? `${protDrop.name} · ${fmt(protDrop.protectionBestCents)}` : `${dropItem!.name} · ${fmt(dropItem!.currentPriceCents)}`}
                </span>
              </span>
              {protDrop && !dropItem && protDrop.protectionBestCents != null && (
                <span className="shrink-0 rounded-full bg-[#ffe3e0] px-2 py-0.5 text-xs font-bold text-[#c93a22]">−{fmt(protDrop.pricePaidCents - protDrop.protectionBestCents)}</span>
              )}
              <ChevronRight className="h-4 w-4 shrink-0 text-black/40 rtl:rotate-180" aria-hidden />
            </button>
          )}

          {tracked.length > 0 && (
            <div className="mt-4 border-t border-black/5 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-black/40">{t("hero.trackedForYou")}</p>
              <div className="mt-2 grid gap-2.5">
                {tracked.map((w) => (
                  <button key={w.id} type="button" onClick={() => go("wishlist")} className="flex w-full items-center gap-2.5 text-left transition-transform active:scale-[0.99]" aria-label={w.name}>
                    <CatTile category={w.category} sizeCls="h-10 w-10 rounded-[12px]" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{w.name}</span>
                    <span className="shrink-0 text-[13px] font-bold tabular-nums">
                      {fmt(w.currentPriceCents ?? w.targetPriceCents)}
                      {w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents && <span className="text-[#c93a22]"> · {t("swipe.atTarget")}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button type="button" onClick={() => go("messages")} className="mt-4 flex w-full items-center gap-2.5 rounded-[18px] bg-[#f2f8d8] p-3 text-left transition-transform active:scale-[0.99]" aria-label={t("pillar.negotiate")}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><MessagesSquare className="h-4.5 w-4.5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold leading-tight">{t("pillar.negotiate")}</span>
              <span className="block text-xs leading-snug text-black/60">{t("wid.negotiations")}: {d?.activeNegotiations ?? 0}{unread > 0 ? ` · ${t("prof.unread", { n: String(unread) })}` : ""}</span>
            </span>
            <span className="shrink-0 rounded-full bg-black px-2.5 py-1 text-xs font-bold text-white">{t("chat.approve")}</span>
          </button>

          <nav className="mt-4 border-t border-black/5 pt-3" aria-label={t("nav.sections")}>
            <div className="flex items-center justify-around text-black/30">
              <button type="button" onClick={() => go("home")} aria-label={t("nav.home")} className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"><Home className="h-6 w-6" aria-hidden /></button>
              <button type="button" onClick={() => go("deals")} aria-label={t("sec.shop")} className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"><Tag className="h-6 w-6" aria-hidden /></button>
              <button type="button" onClick={() => go("messages")} aria-label={t("shop.tab.hub")} className="relative flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95">
                <MessagesSquare className="h-6 w-6" aria-hidden />
                {unread > 0 && <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e5484d] px-1 text-[9px] font-black text-white">{unread}</span>}
              </button>
              <button type="button" onClick={() => go("library")} aria-label={t("sec.own")} className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"><LibraryBig className="h-6 w-6" aria-hidden /></button>
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-black" aria-current="page" aria-label={t("nav.profile")}><User className="h-6 w-6" aria-hidden /></span>
            </div>
            <span className="mx-auto mt-2 block h-[5px] w-32 rounded-full bg-black/85" aria-hidden />
          </nav>
        </section>

        {/* Get-started checklist lives here now, not on the homepage —
            it renders nothing once every step is done or dismissed. */}
        <OnboardingChecklist go={go} ask={ask} profile={profile} />

        {/* Share card — only with real savings to brag about */}
        {d && d.totalSavedCents > 0 && (
          <ShareSavingsCard savedCents={d.totalSavedCents} dealCount={d.dealCount} ownedCount={d.ownedCount} />
        )}

        <ReferralCard />

        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("prof.activity")}>
          {quick.map((q) => (
            <button key={q.label} type="button" onClick={q.action} className="flex flex-col items-center gap-1.5 rounded-[22px] py-1 text-[var(--text)] transition-transform active:scale-95" aria-label={q.label}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-full text-black shadow-md ${q.bg}`}>{q.icon}</span>
              <span className="text-xs font-bold">{q.label}</span>
            </button>
          ))}
        </div>

        {/* Live cards — swipeable */}
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <div className="flex snap-x snap-mandatory gap-3">
            {liveCards.map((c) => (
              <button key={c.label} type="button" onClick={c.action} aria-label={c.label} className={`relative w-[9.25rem] shrink-0 snap-start rounded-[20px] p-3 text-left text-[#171321] shadow-[0_10px_24px_rgba(23,18,33,0.12)] ring-1 ring-black/5 transition-transform active:scale-[0.97] ${c.bg}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">{c.icon}</span>
                  {c.badge && <span className="rounded-full bg-[#171321] px-2 py-0.5 text-[10px] font-extrabold text-white">{c.badge}</span>}
                </span>
                <span className="mt-2 block text-[11px] font-extrabold uppercase tracking-wider opacity-60">{c.label}</span>
                <span className="font-display block truncate text-[19px] font-black leading-tight">{c.value}</span>
                <span className="mt-0.5 line-clamp-2 block text-xs font-medium opacity-75">{c.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent activity */}
        <section aria-label={t("prof.activity")} className="overflow-hidden rounded-[22px] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <h3 className="font-display px-4 pb-1 pt-3 text-[15px] font-extrabold text-[var(--text)]">{t("prof.activity")}</h3>
          {acts.length === 0 && <p className="px-4 pb-3 pt-1 text-sm text-[var(--dim)]">{t("prof.activityEmpty")}</p>}
          {acts.map((a, i) => (
            <button key={i} type="button" onClick={a.action} className="flex min-h-[52px] w-full items-center gap-3 border-b border-[var(--border)] px-4 text-left last:border-0 transition-transform active:scale-[0.99]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)]">{a.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-[var(--text)]">{a.title}</span>
                <span className="block text-xs text-[var(--dim)]">{a.sub}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
            </button>
          ))}
        </section>

        <section className="overflow-hidden rounded-[22px] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {rows.map((r) => (
            <button key={r.label} type="button" onClick={r.action} className="flex min-h-[56px] w-full items-center gap-3 border-b border-[var(--border)] px-4 text-left last:border-0 transition-transform active:scale-[0.99]">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black shadow-sm ${r.bg}`}>{r.icon}</span>
              <span className="flex-1 text-[15px] font-bold text-[var(--text)]">{r.label}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
            </button>
          ))}
        </section>
        <ShareInviteCard savedCents={d ? d.totalSavedCents : null} />
        <AccountSection profile={form} onProfileSync={onSaved} />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div><button type="button" className={btnGhost} onClick={() => setScreen("hub")}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("prof.back")}</button></div>
      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-4">
          <AvatarDisplay avatar={form.avatar} avatarColor={form.avatarColor} name={form.name} customUrl={null} sizeCls="h-16 w-16" textCls="text-2xl" />
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">{form.name.trim() || t("profile.title")}</h2>
            <p className="text-sm text-[var(--dim)]">{form.email.trim() || t("profile.noEmail")} · {t("profile.stored")}</p>
          </div>
        </div>
      </section>

      <AccountSection profile={profile} onProfileSync={onSaved} />

      <form className="grid gap-4 rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) { setMsg(t("profile.errName")); return; } if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setMsg(t("profile.errEmail")); return; } if (budget.trim() && parseEurToCents(budget) == null) { setMsg(t("profile.errBudget")); return; } save.mutate(); }}>
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("profile.details")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("profile.name")}><input aria-label={t("profile.nameAria")} {...FIELDS.updateProfile.name} className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("profile.phName")} /></Field>
          <Field label={t("profile.email")}><input aria-label={t("profile.emailAria")} {...FIELDS.updateProfile.email} type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></Field>
          <Field label={t("profile.country")}><input aria-label={t("profile.countryAria")} {...FIELDS.updateProfile.country} className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder={t("profile.phCountry")} /></Field>
          <div>
            <label htmlFor="profile-currency" className={labelCls}>{t("profile.currency")}</label>
            <select id="profile-currency" className={inputCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c === "EUR" || c === "GBP" || c === "USD" || c === "CHF" ? t(`cur.${c}`) : c}</option>
              ))}
            </select>
          </div>
          <div>
            <span className={labelCls}>{t("profile.language")}</span>
            <LanguagePicker
              surface="plain"
              value={langFromLocale(form.language)}
              onChange={(l) => { setForm({ ...form, language: localeOf(l) }); onLanguage?.(localeOf(l)); }}
            />
          </div>
        </div>
        <AvatarPicker value={form.avatar} onChange={(a) => setForm({ ...form, avatar: a })} initial={initial} />
        <div>
          <span className={labelCls}>{t("profile.avatar")}</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("profile.avatarAria")}>
            {AVATAR_COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={form.avatarColor === c} aria-label={t("profile.avatarColourAria", { colour: c })} onClick={() => setForm({ ...form, avatarColor: c })} className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-base font-black text-black ${form.avatarColor === c ? "ring-4 ring-[var(--text)]" : "ring-1 ring-black/10"}`} style={{ backgroundColor: c }}>{initial}</button>
            ))}
          </div>
        </div>
        <div>
          <span className={labelCls}>{t("profile.appearance")}</span>
          <div className="flex gap-2" role="radiogroup" aria-label={t("profile.themeAria")}>
            {(["dark", "light"] as const).map((th) => (
              <button key={th} type="button" role="radio" aria-checked={form.theme === th} onClick={() => setForm({ ...form, theme: th })} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold capitalize ${form.theme === th ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
                {th === "dark" ? <Moon className="h-4 w-4" aria-hidden /> : <Sun className="h-4 w-4" aria-hidden />} {th === "dark" ? t("profile.dark") : t("profile.light")}
              </button>
            ))}
          </div>
        </div>
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("profile.notifications")}</h3>
        <div className="grid gap-2">
          <Toggle label={t("profile.notif.price")} hint={t("profile.notif.priceHint")} checked={form.notifyPriceDrops} onChange={(v) => setForm({ ...form, notifyPriceDrops: v })} />
          <Toggle label={t("profile.notif.warranty")} hint={t("profile.notif.warrantyHint")} checked={form.notifyWarranty} onChange={(v) => setForm({ ...form, notifyWarranty: v })} />
          <Toggle label={t("profile.notif.renewal")} hint={t("profile.notif.renewalHint")} checked={form.notifyRenewals} onChange={(v) => setForm({ ...form, notifyRenewals: v })} />
        </div>
        <p className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed text-[var(--dim)]">{t("status.alertsBody")}</p>
        <PushAlertsRow />
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("profile.voice")}</h3>
        <VoiceSettings prefs={{ voiceOn: form.voiceOn, voiceRate: form.voiceRate }} onChange={(p) => setForm({ ...form, voiceOn: p.voiceOn, voiceRate: p.voiceRate })} />
        {msg && <p role="status" className="text-sm font-medium text-[var(--text)]">{msg}</p>}
        <div><button type="submit" className={btnPrimary} disabled={save.isPending}>{save.isPending ? t("profile.saving") : t("profile.save")}</button></div>
      </form>

      <section className="grid gap-2 rounded-[28px] bg-[var(--surface)] p-3 shadow-[var(--shadow-card)]">
        <button type="button" onClick={() => go("premium")} className="flex min-h-14 items-center gap-3 rounded-[20px] px-3 text-left transition-colors hover:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><Crown className="h-5 w-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[var(--text)]">{t("premium.title")}</span>
            <span className="block truncate text-xs text-[var(--dim)]">{t("profile.premiumHint")}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
        </button>
      </section>


      <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--danger)]"><Trash2 className="h-5 w-5" aria-hidden /> {t("profile.deleteTitle")}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t("profile.deleteBody")}</p>
        {!confirmReset ? (
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => setConfirmReset(true)}>{t("profile.deleteBtn")}</button>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--danger)] px-5 text-sm font-bold text-white" onClick={() => reset.mutate()} disabled={reset.isPending}>{reset.isPending ? "…" : t("profile.deleteYes")}</button>
            <button type="button" className={btnGhost} onClick={() => setConfirmReset(false)}>{t("profile.keep")}</button>
          </div>
        )}
      </section>
    </div>
  );
}



// ----------------------------------------------------------------------- Info
// Info-page copy lives in the i18n dictionary (info.<page>.title /
// info.<page>.body, paragraphs separated by newlines) so every page is
// translated in all 9 languages with no AI quota.
const INFO_ART: Record<InfoPage, { gradient: string; darkText?: boolean; brand?: boolean; icon: ReactNode }> = {
  features: { gradient: "bg-gradient-to-br from-[#ffb59d] to-[#e3d7ff]", darkText: true, icon: <Sparkles className="h-6 w-6" aria-hidden /> },
  about: { gradient: "", brand: true, icon: <OwlMark size={26} beak="#cdf463" /> },
  careers: { gradient: "bg-gradient-to-br from-[#e3d7ff] to-[#e3d7ff]", darkText: true, icon: <Users className="h-6 w-6" aria-hidden /> },
  contact: { gradient: "bg-gradient-to-br from-[#ff9d87] to-[#ff9d87]", darkText: true, icon: <Mail className="h-6 w-6" aria-hidden /> },
  help: { gradient: "bg-gradient-to-br from-[#cdf463] to-[#b8e62e]", darkText: true, icon: <LifeBuoy className="h-6 w-6" aria-hidden /> },
  trust: { gradient: "bg-gradient-to-br from-[#e3d7ff] to-[#e3d7ff]", darkText: true, icon: <ShieldCheck className="h-6 w-6" aria-hidden /> },
  privacy: { gradient: "bg-gradient-to-br from-[#e3d7ff] to-[#cdf463]", darkText: true, icon: <ShieldCheck className="h-6 w-6" aria-hidden /> },
  terms: { gradient: "bg-gradient-to-br from-[#fdeeda] to-[#ffb59d]", darkText: true, icon: <ListChecks className="h-6 w-6" aria-hidden /> },
  app: { gradient: "", brand: true, icon: <Download className="h-6 w-6" aria-hidden /> },
  affiliate: { gradient: "bg-gradient-to-br from-[#f5b04c] to-[#ff9d87]", darkText: true, icon: <HandCoins className="h-6 w-6" aria-hidden /> },
  imprint: { gradient: "bg-gradient-to-br from-[#fdeeda] to-[#e3d7ff]", darkText: true, icon: <Mail className="h-6 w-6" aria-hidden /> },
  deploy: { gradient: "", brand: true, icon: <Sparkles className="h-6 w-6" aria-hidden /> },
  status: { gradient: "bg-gradient-to-br from-[#cdf463] to-[#b8e62e]", darkText: true, icon: <ClipboardCheck className="h-6 w-6" aria-hidden /> },
};

// Public launch status (items 26–31): what is live today, what is
// waiting on owner setup, and the exact step that unblocks each one.
// Badges are honest by construction: "Live now" only where the feature
// genuinely works for every visitor today (email accounts, in-app
// alerts are described inside their rows); payments, push/email
// delivery, retailer-API pricing, trademark filing, the native app
// and tester invites are "Setup needed" until they truly ship.
function StatusRows() {
  useLang();
  const rows: { title: string; body: string; live: boolean }[] = [
    { title: t("status.accounts"), body: t("status.accountsBody"), live: true },
    { title: t("status.payments"), body: t("status.paymentsBody"), live: false },
    { title: t("status.alerts"), body: t("status.alertsBody"), live: false },
    { title: t("status.apis"), body: t("status.apisBody"), live: false },
    { title: t("status.legal"), body: t("status.legalBody"), live: false },
    { title: t("status.app"), body: t("status.appBody"), live: false },
    { title: t("status.testers"), body: t("status.testersBody"), live: false },
  ];
  return (
    <div className="grid gap-3">
      <p className="text-[15px] leading-relaxed text-[var(--text)]">{t("status.intro")}</p>
      {rows.map((r) => (
        <section key={r.title} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display min-w-0 flex-1 text-base font-extrabold tracking-tight text-[var(--text)]">{r.title}</h3>
            {r.live ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-extrabold text-black"><Check className="h-3.5 w-3.5" aria-hidden /> {t("status.live")}</span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--dim)] ring-1 ring-[var(--border)]"><CircleAlert className="h-3.5 w-3.5" aria-hidden /> {t("status.setup")}</span>
            )}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{r.body}</p>
        </section>
      ))}
    </div>
  );
}

function InfoView({ page, go, ask }: { page: InfoPage; go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const title = t(`info.${page}.title`);
  // Imprint: when the owner has saved real legal details (Admin →
  // Legal details), render those; every field still empty keeps the
  // honest placeholder body from the dictionary — never invented.
  const legalQ = useQuery({ queryKey: ["legal-details"], queryFn: () => api.getLegalDetails({}), enabled: page === "imprint" });
  const legal = page === "imprint" ? legalQ.data : undefined;
  const legalFilled = legal && (legal.operatorName || legal.street || legal.cityLine || legal.country || legal.email || legal.phone || legal.responsible || legal.vatId || legal.disputeNote);
  const legalBody: string[] | null = legal && legalFilled
    ? [
        `## ${t("imp.operator")}`,
        legal.operatorName || "[—]",
        ...(legal.street ? [legal.street] : []),
        ...(legal.cityLine ? [legal.cityLine] : []),
        ...(legal.country ? [legal.country] : []),
        `## ${t("imp.contact")}`,
        ...(legal.email ? [`${t("imp.email")}: ${legal.email}`] : []),
        ...(legal.phone ? [`${t("imp.phone")}: ${legal.phone}`] : []),
        `## ${t("imp.responsible")}`,
        legal.responsible || "[—]",
        ...(legal.vatId ? [`## ${t("imp.vat")}`, `VAT ID: ${legal.vatId}`] : []),
        `## ${t("imp.disputes")}`,
        legal.disputeNote || t("legal.disputePh"),
      ]
    : null;
  const body = legalBody ?? t(`info.${page}.body`).split("\n");
  const art = INFO_ART[page];
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <button type="button" onClick={() => go("home")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("info.back")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("info.back")}
      </button>
      <div className={`relative overflow-hidden rounded-[28px] ${art.brand ? "hero-surface" : art.gradient} ${art.brand ? "text-[var(--hero-text)]" : art.darkText ? "text-[#171321]" : "text-white"} p-6 shadow-[var(--shadow-card)]`}>
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative flex items-center gap-3.5">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg ${art.brand ? "bg-[var(--lime)] text-[var(--on-lime)]" : art.darkText ? "bg-[#171321] text-white" : "bg-[#cdf463] text-black"}`}>{art.icon}</span>
          <h2 className="font-display text-[26px] font-black tracking-tight">{title}</h2>
        </div>
      </div>
      <article className="rounded-[28px] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        {page === "status" ? (
          <div className="mt-1"><StatusRows /></div>
        ) : (
        <div className="mt-4 grid gap-3">
          {body.map((p, i) => p.startsWith("## ")
            ? (<h3 key={`${i}-${p.slice(3, 24)}`} className="font-display mt-2 text-lg font-extrabold tracking-tight text-[var(--text)]">{p.slice(3)}</h3>)
            : (<p key={`${i}-${p.slice(0, 32)}`} className="text-[15px] leading-relaxed text-[var(--text)]">{p}</p>))}
        </div>
        )}
        {page === "features" && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => go("deals")}>{t("feat.compare.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("wishlist")}>{t("feat.track.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("library")}>{t("feat.products.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("sell")}>{t("sec.sell")}</button>
            <button type="button" className={btnGhost} onClick={() => go("lists")}>{t("feat.together.t")}</button>
            <button type="button" className={btnGhost} onClick={() => ask("")}>{t("chat.title")}</button>
          </div>
        )}
        {page === "contact" && (
          <div className="mt-5"><button type="button" className={btnPrimary} onClick={() => ask("")}>{t("info.openChat")}</button></div>
        )}
        {page === "app" && (
          <div className="mt-5"><InstallAppCard /></div>
        )}
      </article>
    </div>
  );
}

// ----------------------------------------------------------------------- App
function tabsList(): { id: Tab; label: string; icon: ReactNode }[] {
  return [
    { id: "home", label: t("nav.home"), icon: <Home className="h-4 w-4" aria-hidden /> },
    { id: "chat", label: t("nav.chat"), icon: <MessageCircle className="h-4 w-4" aria-hidden /> },
    { id: "deals", label: t("sec.shop"), icon: <Bot className="h-4 w-4" aria-hidden /> },
    { id: "messages", label: t("shop.tab.hub"), icon: <MessagesSquare className="h-4 w-4" aria-hidden /> },
    { id: "library", label: t("sec.own"), icon: <LibraryBig className="h-4 w-4" aria-hidden /> },
    { id: "sell", label: t("sec.sell"), icon: <Tag className="h-4 w-4" aria-hidden /> },
    { id: "lists", label: t("sec.together"), icon: <ListChecks className="h-4 w-4" aria-hidden /> },
    { id: "profile", label: t("nav.profile"), icon: <User className="h-4 w-4" aria-hidden /> },
  ];
}

// ---------------------------------------------------------- UI showcase panels
// The site's graphics are Owlget's own interface, drawn as clean
// premium UI cards — no generated artwork, no abstract blobs (Omar
// rejected those). Each panel is a miniature of the real screen it
// stands for: a price comparison with real retailer logos and a
// cash-vs-instalments row, a negotiation thread with an agreed
// price, a product passport with warranty + price protection, a
// cross-marketplace listing with live-style stats. The figures are
// the same labelled example the hero phone shows (see the "Example"
// caption there); the panels themselves carry the example tag too.
// One component, four kinds — used by the hero cards, the feature
// cards and every section hero, so the whole site speaks one visual
// language.
export type UiPanelKind = "hunt" | "negotiate" | "library" | "resell";

function UiPanel({ kind }: { kind: UiPanelKind }) {
  useLang();
  const shell = "relative h-full overflow-hidden rounded-[16px] bg-white p-2.5 text-left text-[#171321] shadow-[0_10px_24px_rgba(23,18,33,0.16)] ring-1 ring-black/10";
  const rowLabel = "text-[10px] font-extrabold uppercase tracking-[0.12em] text-black/40";
  // The EXAMPLE tag gets its own slim row at the top of every
  // panel (never an absolutely-positioned overlay, never sharing
  // the product-name row): it used to sit at top-right on top of
  // the product name / price, and even inline it starved the name
  // of width in the narrow hero cards. On its own row, names and
  // prices always get the panel's full width.
  const exampleTag = (
    <span className="ms-auto shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-black/35">{t("show.example")}</span>
  );
  if (kind === "hunt") {
    const rows: { logo: string; alt: string; price: ReactNode; best?: boolean }[] = [
      { logo: mediamarktLogo, alt: "MediaMarkt", best: true, price: <span className="font-display text-[15px] font-black">{fmt(17700)}</span> },
      { logo: amazonLogo, alt: "Amazon", price: <span className="font-display text-[15px] font-extrabold">{fmt(18900)}</span> },
      { logo: ottoLogo, alt: "OTTO", price: <span className="text-[12px] font-bold text-black/60">{fmt(1610)}<span className="font-semibold text-black/45">{t("show.perMonth", { n: "12" })}</span></span> },
    ];
    return (
      <div className={shell} aria-hidden>
        <div className="mb-1.5 flex">{exampleTag}</div>
        <div className="flex items-center gap-2.5">
          <img src={headphonesImg} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" loading="lazy" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-extrabold leading-tight">{t("prod.headphones")}</p>
            <p className={rowLabel}>{t("feat.compare.t")}</p>
          </div>
        </div>
        <div className="mt-2 grid gap-1">
          {rows.map((r) => (
            <div key={r.alt} className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${r.best ? "bg-[#cdf463]/50 ring-1 ring-[#cdf463]" : "bg-black/[0.04]"}`}>
              <img src={r.logo} alt={r.alt} className="h-3.5 w-auto max-w-[76px] shrink-0 object-contain" loading="lazy" />
              <span className="ms-auto shrink-0">{r.price}</span>
              {r.best && <span className="shrink-0 rounded-full bg-[#171321] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">{t("deal.cheapest")}</span>}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-[11px] font-extrabold"><Check className="h-3.5 w-3.5" aria-hidden /> {t("verdict.buy")}</span>
          <span className="truncate text-[11px] font-semibold text-black/50">{t("deal.best")} · −15%</span>
        </div>
      </div>
    );
  }
  if (kind === "negotiate") {
    return (
      <div className={shell} aria-hidden>
        <div className="mb-1.5 flex">{exampleTag}</div>
        <div className="grid gap-2">
          <div className="max-w-[82%] rounded-2xl rounded-bl-md bg-black/[0.05] px-3 py-2">
            <p className={rowLabel}>{t("show.theirs")}</p>
            <p className="font-display text-[17px] font-black leading-tight">{fmt(24900)}</p>
          </div>
          <div className="ms-auto max-w-[82%] rounded-2xl rounded-br-md bg-[#3d2320] px-3 py-2 text-white">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-white/50">{t("show.ours")}</p>
            <p className="font-display text-[17px] font-black leading-tight">{fmt(21500)}</p>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 border-t border-black/[0.06] pt-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#cdf463] px-2.5 py-1 text-[11px] font-extrabold"><Check className="h-3.5 w-3.5" aria-hidden /> {t("show.agreed")}</span>
          <span className="font-display text-[15px] font-black">{fmt(22800)}</span>
          <span className="ms-auto shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] font-bold text-black/45">−{fmt(2100)}</span>
        </div>
      </div>
    );
  }
  if (kind === "library") {
    return (
      <div className={shell} aria-hidden>
        <div className="mb-1.5 flex">{exampleTag}</div>
        <div className="flex items-center gap-2.5">
          <img src={espressoImg} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" loading="lazy" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-extrabold leading-tight">{t("prod.espresso")}</p>
            <p className={rowLabel}>{t("lib.passport")}</p>
          </div>
        </div>
        <div className="mt-2 grid gap-1 text-[12px] font-semibold">
          <p className="flex items-center gap-2 rounded-xl bg-black/[0.04] px-2.5 py-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#5b8c00]" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{t("lib.warrantyEnds")}</span>
            <span className="shrink-0 font-bold">{fmtDate("2027-12-14")}</span>
          </p>
          <p className="flex items-center gap-2 rounded-xl bg-black/[0.04] px-2.5 py-2">
            <TrendingDown className="h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{t("wid.protection")}</span>
            <span className="shrink-0 rounded-full bg-[#ffe3e0] px-2 py-0.5 text-[10px] font-extrabold text-[#c93a22]">{t("hero.priceDrop")} −{fmt(2000)}</span>
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[t("lib.manual"), t("lib.repair"), t("lib.spare")].map((chip) => (
            <span key={chip} className="rounded-full bg-[#e3d7ff] px-2.5 py-1 text-[10px] font-extrabold text-[#171321]">{chip}</span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={shell} aria-hidden>
      <div className="mb-1.5 flex">{exampleTag}</div>
      <div className="flex items-center gap-2.5">
        <img src={sneakersImg} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" loading="lazy" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-extrabold leading-tight">{t("save.sneakers")}</p>
          <p className={rowLabel}>{t("pillar.sell")}</p>
        </div>
        <span className="font-display shrink-0 text-[16px] font-black">{fmt(8500)}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-black/[0.04] px-2.5 py-1.5">
        <span className={`${rowLabel} shrink-0`}>{t("show.listedOn")}</span>
        <span className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5">
          <img src={ebayLogo} alt="eBay" className="h-3.5 w-auto max-w-[44px] shrink-0 object-contain" loading="lazy" />
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px] font-bold">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Eye className="h-4 w-4 shrink-0 text-black/40" aria-hidden /> 128 <span className="font-semibold text-black/45">{t("sell.statViews")}</span></span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><MessagesSquare className="h-4 w-4 shrink-0 text-black/40" aria-hidden /> 6 <span className="font-semibold text-black/45">{t("sell.statMessages")}</span></span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Heart className="h-4 w-4 shrink-0 text-black/40" aria-hidden /> 14 <span className="font-semibold text-black/45">{t("sell.watchers")}</span></span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------- Section helpers
// Each top section owns one brand colour: it tints the active header
// nav pill, the section's sub-tab pill and its hero accents, so moving
// between sections feels like walking through one colourful app.
export const NAV_ACTIVE: Partial<Record<Tab, string>> = {
  deals: "bg-[#cdf463] text-black",
  messages: "bg-[#e3d7ff] text-black",
  library: "bg-[#e3d7ff] text-black",
  sell: "bg-[#ff9d87] text-black",
  lists: "bg-[#ff9d87] text-black",
};

// Every top section opens with the same kind of banner: a vivid
// brand-palette gradient, a big display headline, a clean UI
// showcase panel of the section's own screen, tappable action chips and —
// on the personal sections — a live "Ask Owlget" text box that hands
// the typed request straight to the chat. The vivid colour banners
// are fixed brand colours in both themes; the neutral brown-plum
// banners (Shop, Messages) pass tone="brand" instead and wear the
// themed hero surface, flipping with dark/light like the home hero.
// The entrance reuses the site's one .hero-in fade-rise sequence.
export const HERO_PASTELS = ["#cdf463", "#e3d7ff", "#ffb59d", "#fdeeda", "#e3d7ff", "#ffb59d"];

function SectionHero({
  badge, title, sub, gradient, darkText = false, tone, icon, panel, ask, chips, children,
}: {
  badge: string;
  title: string;
  sub: string;
  gradient: string;
  darkText?: boolean;
  // "brand": the banner wears the themed hero surface (deep
  // brown-plum in dark mode, warm tan in light mode) with hero text
  // tokens, exactly like the homepage hero — for the sections whose
  // banner is a neutral brand band rather than a vivid colour.
  tone?: "brand";
  icon: ReactNode;
  panel?: UiPanelKind;
  ask?: (text: string) => void;
  chips?: { label: string; icon?: ReactNode; onClick: () => void }[];
  children?: ReactNode;
}) {
  useLang();
  const [text, setText] = useState("");
  const askId = `hero-ask-${badge.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  const brand = tone === "brand";
  const ink = brand ? "text-[var(--hero-text)]" : darkText ? "text-[#171321]" : "text-white";
  const subInk = brand ? "text-[var(--hero-sub)]" : darkText ? "text-[#171321]/70" : "text-white/85";
  return (
    <section className={`relative overflow-hidden rounded-[22px] ${brand ? "hero-surface" : gradient} ${ink} shadow-[0_14px_36px_rgba(0,0,0,0.18)]`}>
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15" />
      <div aria-hidden className="pointer-events-none absolute -bottom-14 left-1/3 h-28 w-28 rounded-full bg-black/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-7 right-2 opacity-[0.09]"><OwlMark size={72} beak="#cdf463" /></span>
      <div className="relative p-3.5 sm:p-4">
        <div className={`grid items-stretch gap-3 ${panel ? "sm:grid-cols-[minmax(0,1fr)_270px]" : ""}`}>
          <div className="min-w-0">
            <div className="flex items-start gap-2.5">
              <span className={`hero-in flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-md ${brand ? "bg-[var(--lime)] text-[var(--on-lime)]" : darkText ? "bg-[#171321] text-white" : "bg-[#cdf463] text-black"}`}>{icon}</span>
              <div className="min-w-0">
                <p className={`hero-in inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ${brand ? "bg-[var(--header-chip)] text-[var(--hero-text)] ring-1 ring-[var(--border)]" : darkText ? "bg-[#171321] text-white" : "bg-white/15 text-white ring-1 ring-white/25"}`} style={{ "--hero-delay": "50ms" } as CSSProperties}>{badge}</p>
                <h2 className="hero-in font-display mt-1.5 text-[19px] font-black leading-tight tracking-tight sm:text-[22px]" style={{ "--hero-delay": "120ms" } as CSSProperties}>{title}</h2>
                <p className={`hero-in mt-0.5 line-clamp-2 max-w-lg text-[13px] font-medium leading-snug ${subInk}`} style={{ "--hero-delay": "200ms" } as CSSProperties}>{sub}</p>
              </div>
            </div>
            {children}
            {ask && (
              <form
                className="hero-in mt-3 flex max-w-xl items-center gap-2"
                style={{ "--hero-delay": "340ms" } as CSSProperties}
                onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text.trim()); }}
              >
                <label htmlFor={askId} className="sr-only">{t("hero.ask")}</label>
                <input
                  id={askId}
                  className="min-h-[44px] min-w-0 flex-1 rounded-full border-0 bg-white px-4 text-sm font-medium text-black shadow-[0_8px_20px_rgba(0,0,0,0.14)] placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
                  placeholder={t("hero.ask")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  autoComplete="off"
                />
                <button type="submit" disabled={!text.trim()} aria-label={t("chat.send")} className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 disabled:opacity-40 ${brand ? "bg-[var(--hero-text)] text-[var(--hero-bg)]" : "bg-[#171321] text-white"}`}>
                  <Send className="h-4.5 w-4.5" aria-hidden />
                </button>
              </form>
            )}
            {chips && chips.length > 0 && (
              <div className="hero-in mt-2.5 flex flex-wrap gap-1.5" style={{ "--hero-delay": "410ms" } as CSSProperties}>
                {chips.map((c) => (
                  <button key={c.label} type="button" onClick={c.onClick} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold shadow-sm transition-transform active:scale-95 ${brand ? "bg-[var(--header-chip)] text-[var(--hero-text)] ring-1 ring-[var(--border)]" : darkText ? "bg-[#171321]/10 text-[#171321] ring-1 ring-[#171321]/15 hover:bg-[#171321]/15" : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"}`}>
                    {c.icon} {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {panel && (
            <div className="hero-in h-full min-w-0" style={{ "--hero-delay": "280ms" } as CSSProperties}>
              <UiPanel kind={panel} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SubTabs({ tabs, value, onChange, activeCls }: { tabs: { id: string; label: string }[]; value: string; onChange: (id: string) => void; activeCls?: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
      {tabs.map((tb) => (
        <button key={tb.id} type="button" role="tab" aria-selected={value === tb.id} onClick={() => onChange(tb.id)} className={`min-h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold shadow-sm transition-transform active:scale-95 ${value === tb.id ? (activeCls ?? "bg-[var(--text)] text-[var(--bg)]") : "bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>{tb.label}</button>
      ))}
    </div>
  );
}

export function PriceHistoryCard({ query }: { query: string }) {
  useLang();
  const hist = useQuery({ queryKey: ["price-history", query], queryFn: () => api.getPriceHistory({ query }) });
  const pts = hist.data?.points ?? [];
  if (hist.isPending || pts.length === 0) return null;
  // The label counts CHECKS (one search ≈ one minute bucket — the
  // server's own grouping), not raw rows: a single search records
  // one row per offer, so counting rows claimed "4 checks recorded"
  // for one search while the verdict card next to it honestly said
  // there was no earlier history.
  const checkCount = new Set(pts.map((x) => x.at.slice(0, 16))).size;
  const prices = pts.map((x) => x.priceCents);
  const min = Math.min(...prices); const max = Math.max(...prices); const range = Math.max(1, max - min);
  const y = (c: number) => 44 - ((c - min) / range) * 34 + 4;
  const coords = pts.map((x, i) => `${(i / Math.max(1, pts.length - 1)) * 260 + 10},${y(x.priceCents)}`).join(" ");
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3">
      <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><TrendingDown className="h-4 w-4" aria-hidden /> {t("hist.title")} · {t("hist.points", { n: String(checkCount) })}</p>
      {pts.length >= 2 && (
        <div className="relative mt-1.5 h-16" aria-hidden>
          <svg viewBox="0 0 280 52" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <polyline points={coords} fill="none" stroke="#7cb518" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {pts.map((x, i) => { const cx = (i / Math.max(1, pts.length - 1)) * 260 + 10; const cy = y(x.priceCents); return <line key={i} x1={cx} y1={cy - 3} x2={cx} y2={cy + 3} stroke="#7cb518" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />; })}
          </svg>
        </div>
      )}
      <p className="mt-1.5 text-xs text-[var(--dim)]">
        {hist.data?.averageCents != null ? `${t("hist.avg", { amount: fmt(hist.data.averageCents) })} · ` : ""}{hist.data?.bestCents != null ? `${t("hist.best", { amount: fmt(hist.data.bestCents) })} · ` : ""}<span className="font-bold text-[var(--text)]">{t(`hist.good.${hist.data?.verdict ?? "unknown"}`)}</span>
      </p>
    </div>
  );
}

// ---------------------------------------------------------- Shop: scan & links
function ScanPanel({ go }: { go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [barcode, setBarcode] = useState("");
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const search = useMutation({
    mutationFn: async (args: { q: string; url?: string }) => api.runDealSearch({ query: args.q, language: localeOf(getLang()), forceFresh: true, ...(args.url ? { inputUrl: args.url } : {}) }),
    onSuccess: () => { queryClient.invalidateQueries(); setMsg(null); go("deals"); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  async function onPhoto(file: File) {
    setPhotoBusy(true); setMsg(null);
    try {
      const { dataBase64, mimeType } = await fileToBase64(file);
      const res = await api.scanReceiptImage({ dataBase64, mimeType });
      if (res.name) search.mutate({ q: res.name });
      else setMsg(res.summary || t("deal.noPrice"));
    } catch { setMsg(t("common.error")); } finally { setPhotoBusy(false); }
  }
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("shop.scanTitle")}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("shop.scanBody")}</p>
      <div className="mt-4 grid gap-3">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (barcode.trim().length >= 6) search.mutate({ q: barcode.trim() }); }}>
          <label className="sr-only" htmlFor="scan-barcode">{t("shop.barcode")}</label>
          <input id="scan-barcode" {...FIELDS.runDealSearch.query} inputMode="numeric" className={`${inputCls} min-w-0 flex-1`} placeholder={t("shop.barcodePh")} value={barcode} onChange={(e) => setBarcode(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={search.isPending}><Search className="h-4 w-4" aria-hidden /> {t("shop.barcodeGo")}</button>
        </form>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const u = link.trim(); if (!/^https:\/\//i.test(u)) { setMsg(t("shop.linkPh")); return; } let q = u; try { const slug = new URL(u).pathname.split("/").filter(Boolean).pop() ?? ""; q = decodeURIComponent(slug).replace(/[-_]+/g, " ").replace(/\d{5,}.*$/, "").trim() || u; } catch { /* keep url */ } search.mutate({ q: q.slice(0, 200), url: u }); }}>
          <label className="sr-only" htmlFor="scan-link">{t("shop.linkPh")}</label>
          <input id="scan-link" className={`${inputCls} min-w-0 flex-1`} placeholder={t("shop.linkPh")} value={link} onChange={(e) => setLink(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={search.isPending}><ArrowRight className="h-4 w-4" aria-hidden /> {t("shop.linkGo")}</button>
        </form>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)] transition-transform active:scale-95">
          <Camera className="h-4 w-4" aria-hidden /> {photoBusy ? t("common.loading") : t("shop.photoGo")}
          <input type="file" accept="image/*" className="sr-only" aria-label={t("shop.photo")} onChange={(e) => { const f = e.target.files?.[0]; if (f) void onPhoto(f); e.target.value = ""; }} />
        </label>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[var(--surface-2)] px-4 text-sm font-bold text-[var(--text)] transition-transform active:scale-95" onClick={async () => {
          try {
            const txt = (await navigator.clipboard.readText()).trim();
            if (/^https:\/\//i.test(txt)) { setLink(txt); setMsg(null); }
            else setMsg(t("shop.pasteFail"));
          } catch { setMsg(t("shop.pasteFail")); }
        }}>
          <Copy className="h-4 w-4" aria-hidden /> {t("shop.pasteLink")}
        </button>
        {msg && <p role="status" className="text-sm text-[var(--dim)]">{msg}</p>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------- Negotiate Hub
type HubThreadSel = { kind: "room"; id: number } | { kind: "seller"; id: number } | null;

// ------------------------------------------------------------ Messages
// One Discord-style home for every conversation Owlget touches:
// a channel sidebar (Selling inbox, Negotiating, Channels, Direct
// messages) and one chat pane with presence and reactions. Selling
// threads are the seller inbox (one per listing, buyer replies are
// logged there); Negotiating holds the buyer-side seller chats from
// negotiation packs; channels and DMs are Owlget rooms. Colour-coded
// categories keep buying and selling unmistakable.
const HUB_KIND_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  buyer: { bg: "bg-gradient-to-br from-[#c8f169] to-[#7cb518]", fg: "text-[#20300a]", label: "#" },
  group: { bg: "bg-gradient-to-br from-[#67c7ff] to-[#2563eb]", fg: "text-white", label: "#" },
  household: { bg: "bg-gradient-to-br from-[#ff9ec4] to-[#e14389]", fg: "text-white", label: "#" },
  community: { bg: "bg-gradient-to-br from-[#ffc46b] to-[#f97316]", fg: "text-white", label: "#" },
  dm: { bg: "bg-gradient-to-br from-[#5a342e] to-[#251a2d]", fg: "text-[#cdf463]", label: "@" },
  seller: { bg: "bg-gradient-to-br from-[#ff9d87] to-[#e1435f]", fg: "text-white", label: "€" },
};

// ------------------------------------------------ Company logos (Messages)
// Every company conversation in Messages — a retailer Owlget is
// negotiating with, or a marketplace one of the user's listings is
// sold on — carries that company's genuine logo: the same Wikimedia
// Commons artwork as the homepage retailer strip, plus the
// marketplace marks in ./assets/logos (see DATA-PLAN.md). Two
// distinct elements on EVERY list row and chat header: the buyer/
// seller PERSON is the profile picture (initial disc), the company
// logo rides as a badge on its corner AND as a small white chip
// under the product name — in the closed list itself (seller rows,
// grouped draft negotiations) and in the opened pane. A negotiation
// whose label is a person still finds its company via the product
// URL's marketplace host. Unknown companies keep the letter avatar
// with no badge.
const COMPANY_LOGOS: { name: string; src: string; match: RegExp }[] = [
  { name: "Amazon", src: amazonLogo, match: /amazon/ },
  { name: "MediaMarkt", src: mediamarktLogo, match: /media\s?markt/ },
  { name: "Saturn", src: saturnLogo, match: /saturn/ },
  { name: "OTTO", src: ottoLogo, match: /\botto\b/ },
  { name: "eBay", src: ebayLogo, match: /ebay/ },
  { name: "Zalando", src: zalandoLogo, match: /zalando/ },
  { name: "IKEA", src: ikeaMonoLogo, match: /ikea/ },
  // Every shop in the server's per-country search lists (COUNTRY_
  // DOMAINS) carries its exact brand logo too — digitec, bol, Fnac,
  // Allegro, Currys, Best Buy, noon and the rest are real comparison
  // sources for non-German markets, never bare text. (Media Expert
  // sits before the generic "expert" entry below so the Polish
  // retailer's own logo wins over the German expert chain's.)
  { name: "digitec", src: digitecLogo, match: /digitec/ },
  { name: "microspot.ch", src: microspotLogo, match: /microspot/ },
  { name: "bol.com", src: bolLogo, match: /\bbol\b/ },
  { name: "wehkamp", src: wehkampLogo, match: /wehkamp/ },
  { name: "Fnac", src: fnacLogo, match: /fnac/ },
  { name: "Darty", src: dartyLogo, match: /darty/ },
  { name: "Cdiscount", src: cdiscountLogo, match: /cdiscount/ },
  { name: "Boulanger", src: boulangerLogo, match: /boulanger/ },
  { name: "LDLC", src: ldlcLogo, match: /ldlc/ },
  { name: "PcComponentes", src: pccomponentesLogo, match: /pccomponentes/ },
  { name: "El Corte Inglés", src: elcorteinglesLogo, match: /corte\s?ingl/ },
  { name: "MediaWorld", src: mediaworldLogo, match: /media\s?world/ },
  { name: "Unieuro", src: unieuroLogo, match: /unieuro/ },
  { name: "Monclick", src: monclickLogo, match: /monclick/ },
  { name: "Allegro", src: allegroLogo, match: /allegro/ },
  { name: "Media Expert", src: mediaexpertLogo, match: /media\s?expert/ },
  { name: "x-kom", src: xkomLogo, match: /x-kom|xkom/ },
  { name: "RTV Euro AGD", src: euroagdLogo, match: /rtv|euro\.com/ },
  { name: "Currys", src: currysLogo, match: /currys/ },
  { name: "Argos", src: argosLogo, match: /argos/ },
  { name: "John Lewis", src: johnlewisLogo, match: /john\s?lewis/ },
  { name: "Harvey Norman", src: harveynormanLogo, match: /harvey\s?norman/ },
  { name: "Best Buy", src: bestbuyLogo, match: /best\s?buy/ },
  { name: "Walmart", src: walmartLogo, match: /walmart/ },
  { name: "Target", src: targetLogo, match: /target/ },
  { name: "Hepsiburada", src: hepsiburadaLogo, match: /hepsiburada/ },
  { name: "Trendyol", src: trendyolLogo, match: /trendyol/ },
  { name: "Teknosa", src: teknosaLogo, match: /teknosa/ },
  { name: "noon", src: noonLogo, match: /noon/ },
  { name: "Sharaf DG", src: sharafdgLogo, match: /sharaf/ },
  { name: "Carrefour", src: carrefourLogo, match: /carrefour/ },
  { name: "eXtra", src: extraLogo, match: /^extra$/ },
  { name: "Jarir", src: jarirLogo, match: /jarir/ },
  { name: "Jumia", src: jumiaLogo, match: /jumia/ },
  { name: "Shpock", src: shpockLogo, match: /shpock/ },
  { name: "Back Market", src: backmarketLogo, match: /back\s?market/ },
  { name: "refurbed", src: refurbedLogo, match: /refurbed/ },
  // Every comparison site the deal search can return (the server's
  // canonical RETAILER_DOMAINS list) carries its exact brand logo —
  // a price from one of these sites is never shown as bare text.
  { name: "idealo", src: idealoLogo, match: /idealo/ },
  { name: "Geizhals", src: geizhalsLogo, match: /geizhals/ },
  { name: "Galaxus", src: galaxusLogo, match: /galaxus/ },
  { name: "Kaufland", src: kauflandLogo, match: /kaufland/ },
  { name: "Alternate", src: alternateLogo, match: /alternate/ },
  { name: "Cyberport", src: cyberportLogo, match: /cyberport/ },
  { name: "Sony Store", src: sonyLogo, match: /sony/ },
  { name: "Coolblue", src: coolblueLogo, match: /coolblue/ },
  { name: "notebooksbilliger.de", src: notebooksbilligerLogo, match: /notebooksbilliger/ },
  { name: "expert", src: expertLogo, match: /\bexpert\b/ },
  { name: "EURONICS", src: euronicsLogo, match: /euronics/ },
  { name: "CHECK24", src: check24Logo, match: /check24/ },
  { name: "billiger.de", src: billigerLogo, match: /billiger/ },
  { name: "Conrad", src: conradLogo, match: /conrad/ },
  { name: "reichelt", src: reicheltLogo, match: /reichelt/ },
  { name: "Mindfactory", src: mindfactoryLogo, match: /mindfactory/ },
  { name: "Caseking", src: casekingLogo, match: /caseking/ },
  { name: "Alibaba", src: alibabaLogo, match: /alibaba/ },
  { name: "AliExpress", src: aliexpressLogo, match: /aliexpress/ },
  { name: "Kleinanzeigen", src: kleinanzeigenLogo, match: /kleinanzeigen/ },
  { name: "Vinted", src: vintedLogo, match: /vinted/ },
  { name: "Facebook Marketplace", src: facebookLogo, match: /facebook|marketplace/ },
  { name: "Etsy", src: etsyLogo, match: /etsy/ },
  { name: "Shopify", src: shopifyLogo, match: /shopify/ },
  { name: "WooCommerce", src: woocommerceLogo, match: /woocommerce/ },
  { name: "Depop", src: depopLogo, match: /depop/ },
  { name: "Wallapop", src: wallapopLogo, match: /wallapop/ },
  { name: "Marktplaats", src: marktplaatsLogo, match: /marktplaats/ },
  { name: "willhaben", src: willhabenLogo, match: /willhaben/ },
  // Car marketplaces + auctions (Motors): exact brand artwork from
  // Wikimedia Commons (see DATA-PLAN). IAAI, Manheim, CarGurus,
  // Gumtree, Subito, Dubizzle and Otomoto have no verified Commons
  // logo file — they render as name text, never a substitute mark.
  { name: "mobile.de", src: mobiledeLogo, match: /mobile\.de/ },
  { name: "AutoScout24", src: autoscout24Logo, match: /autoscout24/ },
  { name: "Copart", src: copartLogo, match: /copart/ },
  { name: "AutoTrader", src: autotraderLogo, match: /autotrader/ },
  { name: "Cars.com", src: carscomLogo, match: /cars\.com/ },
  { name: "Leboncoin", src: leboncoinLogo, match: /leboncoin/ },
  { name: "OLX", src: olxLogo, match: /\bolx\b/ },
  { name: "Cars24", src: cars24Logo, match: /cars24/ },
];

function companyLogo(name: string | null | undefined): { name: string; src: string } | null {
  if (!name) return null;
  // Case-insensitive: platform/retailer labels arrive capitalised
  // ("eBay", "OTTO", "MediaMarkt", "Vinted") while the match
  // patterns are lowercase — without this, most real names missed
  // and the logos silently never showed.
  const lower = name.toLowerCase();
  const hit = COMPANY_LOGOS.find((c) => c.match.test(lower));
  return hit ? { name: hit.name, src: hit.src } : null;
}

// Fallback for rows whose label is a person, not a company: a draft
// negotiation with a marketplace seller still belongs to a company —
// the marketplace in its product URL (ebay.de, kleinanzeigen.de, …).
function companyLogoFromUrl(url: string | null | undefined): { name: string; src: string } | null {
  if (!url) return null;
  try { return companyLogo(new URL(url).hostname); } catch { return null; }
}

// The company logo as a small badge on the corner of a PERSON's
// profile picture: the buyer/seller stays the avatar (their initial
// disc), the company mark rides on top — two distinct elements, and
// the same logo repeats as a chip under the product name.
function LogoBadge({ logo, size = 20 }: { logo: { name: string; src: string }; size?: number }) {
  return (
    <span className="absolute -end-1 -top-1 z-10 flex items-center justify-center overflow-hidden rounded-[6px] bg-white shadow ring-1 ring-black/10" style={{ width: size, height: size }} aria-hidden>
      <img src={logo.src} alt="" className="max-h-[68%] w-auto max-w-[86%] object-contain" />
    </span>
  );
}

// The small company logo shown under a product name: white pill with
// the real wordmark and the company name.
function CompanyChipLogo({ logo }: { logo: { name: string; src: string } }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white py-1 pe-2.5 ps-2 shadow-sm ring-1 ring-black/5">
      <img src={logo.src} alt="" className="h-3.5 w-auto max-w-16 shrink-0 object-contain" aria-hidden />
      <span className="truncate text-[11px] font-black text-[#171321]">{logo.name}</span>
    </span>
  );
}

function CompanyChip({ name }: { name: string | null | undefined }) {
  const logo = companyLogo(name);
  if (!logo) return null;
  return <CompanyChipLogo logo={logo} />;
}

// The retailer's exact brand logo on a small white tile, for inline
// use next to a retailer name in price comparisons, offer rows,
// chat results and negotiation cards — everywhere a price is shown
// with a shop's name, the shop's real logo rides beside it. Unknown
// retailers render nothing (the name text alone stays honest).
function RetailerLogo({ name }: { name: string | null | undefined }) {
  const logo = companyLogo(name);
  if (!logo) return null;
  return (
    <span className="mr-1.5 inline-flex h-6 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white align-middle shadow-sm ring-1 ring-black/10">
      <img src={logo.src} alt={logo.name} className="max-h-[74%] w-auto max-w-[88%] object-contain" loading="lazy" />
    </span>
  );
}

// ------------------------------------------------ Preview rows (Messages)
// With no conversations yet, the hub is four empty sections and the
// company logos + profile pictures above are invisible — exactly
// what Omar reported ("where is the logos in messages"). So an empty
// hub shows PREVIEW rows carrying the exact row treatment: the
// person's profile picture (initial disc) with the company logo
// badged on its corner, and the same logo as a chip under the
// product name. They are labelled examples — never stored, never
// clickable, never the user's own chats — and the first real thread
// or negotiation replaces them.
function PreviewChatRow({ title, product, platform, discCls }: { title: string; product: string; platform: string; discCls: string }) {
  const logo = companyLogo(platform);
  return (
    <div className="flex min-h-14 w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-2 ring-1 ring-dashed ring-[var(--border)]">
      <span className="relative shrink-0">
        <span className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-black shadow-md ring-1 ring-white/25 ${discCls}`}>{title.charAt(0).toUpperCase()}</span>
        {logo && <LogoBadge logo={logo} />}
        <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full bg-[#9a8fa3] ring-2 ring-[var(--bg)]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{title}</span>
        <span className="block truncate text-xs text-[var(--dim)]">{product}</span>
        {logo && <span className="mt-1 block"><CompanyChipLogo logo={logo} /></span>}
      </span>
      <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-[var(--dim)] ring-1 ring-[var(--border)]">{t("msg.previewTag")}</span>
    </div>
  );
}

// Sidebar timestamp: clock time today, short date before that.
function hubTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString(localeOf(getLang()), { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(localeOf(getLang()), { day: "numeric", month: "short" });
}

function NegotiateHub({ go }: { go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [sel, setSel] = useState<HubThreadSel>(null);
  const [q, setQ] = useState("");
  const [rail, setRail] = useState<"all" | "seller" | "neg" | "channels" | "dm">("all");
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}), refetchInterval: 5000 });
  const negs = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  // Seller threads belong to a listing; the listing's marketplaces
  // give the thread its company logos (avatar tile + name chips).
  const listings = useQuery({ queryKey: ["listings"], queryFn: () => api.listListings({}) });
  const platformsByListing = new Map<number, string[]>();
  for (const l of listings.data?.listings ?? []) {
    const live = l.channels.filter((c) => c.status !== "not_listed").map((c) => platformName(c.platform));
    platformsByListing.set(l.id, live.length > 0 ? live : l.channels.map((c) => platformName(c.platform)));
  }
  const [roomTitle, setRoomTitle] = useState("");
  const [roomKind, setRoomKind] = useState<"buyer" | "group" | "household" | "community" | "dm">("buyer");
  const create = useMutation({
    mutationFn: async () => api.createThread({ kind: roomKind, title: roomTitle.trim() }),
    onSuccess: (r) => { setRoomTitle(""); queryClient.invalidateQueries({ queryKey: ["threads"] }); setSel({ kind: "room", id: r.id }); },
  });
  const allThreads = threads.data?.threads ?? [];
  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());
  // Dedupe: the same conversation can exist as several rows (one
  // draft pack per deal search). The sidebar shows ONE row per
  // conversation — threads keyed by kind + title + product,
  // negotiations grouped by retailer + product — with the merged
  // count on the row, so nothing repeats down the list.
  const normKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const dedupeThreads = (list: typeof allThreads) => {
    const seen = new Map<string, (typeof allThreads)[number]>();
    for (const th of list) {
      const k = `${th.kind}|${normKey(th.title)}|${normKey(th.productName ?? "")}`;
      const prev = seen.get(k);
      if (!prev) seen.set(k, th);
      else seen.set(k, { ...prev, unreadCount: prev.unreadCount + th.unreadCount });
    }
    return [...seen.values()];
  };
  const sellerThreads = dedupeThreads(allThreads.filter((th) => th.kind === "seller" && match(`${th.title} ${th.productName ?? ""}`)));
  const dmThreads = dedupeThreads(allThreads.filter((th) => th.kind === "dm" && match(th.title)));
  const channels = dedupeThreads(allThreads.filter((th) => th.kind !== "seller" && th.kind !== "dm" && match(th.title)));
  const negGroups = (() => {
    type NegRow = NonNullable<typeof negs.data>["negotiations"][number];
    const map = new Map<string, { rep: NegRow; count: number }>();
    for (const n of (negs.data?.negotiations ?? []).filter((x) => match(`${x.retailer} ${x.productName}`))) {
      const k = `${normKey(n.retailer)}|${normKey(dealTitle(n.productName))}`;
      const g = map.get(k);
      if (g) g.count += 1;
      else map.set(k, { rep: n, count: 1 });
    }
    return [...map.values()];
  })();
  const totalUnread = allThreads.reduce((n, th) => n + th.unreadCount, 0);
  const sellerUnread = sellerThreads.reduce((n, th) => n + th.unreadCount, 0);
  const dmUnread = dmThreads.reduce((n, th) => n + th.unreadCount, 0);
  // Preview rows: each section that is empty (and not filtered away
  // by a search) shows labelled examples, so the buyer/seller
  // profile pictures and the company logos are visible even before
  // the first real conversation exists in THAT section — an account
  // can have negotiations but no buyer chats yet, and vice versa.
  const showSellerPreview = !q && !threads.isLoading && sellerThreads.length === 0;
  const showNegPreview = !q && !negs.isLoading && negGroups.length === 0;
  const showPreview = showSellerPreview || showNegPreview;

  // Filter pills: one per conversation world (all, selling,
  // negotiating, channels, DMs). The old Discord-style orb rail is
  // gone — the worlds are plain labelled pills above the list, so
  // the hub reads as a normal, calm inbox.
  const railPill = (id: typeof rail, label: string, badge = 0) => (
    <button key={id} type="button" onClick={() => { setRail(id); setSel(null); }} aria-pressed={rail === id} className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${rail === id ? "bg-[#cdf463] text-black shadow-[0_8px_20px_rgba(205,244,99,0.3)]" : "bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>
      {label}
      {badge > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff7a59] px-1 text-[10px] font-black text-black">{badge}</span>}
    </button>
  );

  const threadRow = (th: (typeof allThreads)[number]) => {
    const style = HUB_KIND_STYLE[th.kind] ?? HUB_KIND_STYLE.buyer!;
    const active = sel?.kind === "room" && sel.id === th.id;
    const unread = th.unreadCount > 0;
    const preview = th.lastText ?? (th.kind === "seller" ? (th.productName ?? t("msg.sellerInbox")) : t(`hub.kind.${th.kind}`));
    // A seller thread wears its marketplace's logo as its profile
    // picture (first live channel of the listing it belongs to) and
    // the same logos as chips under the product name — in the list
    // itself, not only once the conversation is opened. A thread
    // titled with a company name wears that logo directly.
    const sellerPlatforms = th.kind === "seller" && th.listingId != null ? (platformsByListing.get(th.listingId) ?? []) : [];
    const sellerChips = sellerPlatforms.filter((p) => companyLogo(p)).slice(0, 2);
    const sellerLogoName = sellerPlatforms.find((p) => companyLogo(p)) ?? (companyLogo(th.title) ? th.title : null);
    const sellerLogo = sellerLogoName ? companyLogo(sellerLogoName) : null;
    // Any other row (buyer/group/household/community/DM) whose title
    // names a company gets the same treatment: badge on the avatar
    // and the logo chip under the name. Rows with no known company
    // keep the plain person/channel avatar — no invented logos.
    const rowChips = sellerChips.length > 0 ? sellerChips : sellerLogo ? [sellerLogo.name] : [];
    return (
      <button key={th.id} type="button" onClick={() => setSel({ kind: "room", id: th.id })} aria-current={active ? "true" : undefined} aria-label={`${t("hub.open")}: ${th.title}`} className={`flex min-h-14 w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-2 text-left transition-all active:scale-[0.99] ${active ? "bg-[#cdf463] text-black shadow-[0_12px_28px_rgba(205,244,99,0.25)] ring-1 ring-black/10" : "hover:bg-[var(--surface-2)]"}`}>
        <span className="relative shrink-0">
          <span className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-black shadow-md ring-1 ring-white/25 ${style.bg} ${style.fg}`}>
            {th.kind === "dm" || th.kind === "seller" ? th.title.charAt(0).toUpperCase() : <Hash className="h-5 w-5" aria-hidden />}
          </span>
          {sellerLogo && <LogoBadge logo={sellerLogo} />}
          <span className={`absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-[var(--bg)] ${th.kind === "seller" ? "bg-[#9a8fa3]" : "bg-[#7cb518]"}`} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm ${unread ? "font-black" : "font-bold"}`}>{th.title}</span>
          <span className={`block truncate text-xs ${active ? "text-black/65" : "text-[var(--dim)]"} ${unread && !active ? "font-semibold text-[var(--text)]" : ""}`}>{preview}</span>
          {rowChips.length > 0 && (
            <span className="mt-1 flex flex-wrap gap-1">
              {rowChips.map((p) => <CompanyChip key={p} name={p} />)}
            </span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          {th.lastAt && <span className={`text-[11px] font-semibold tabular-nums ${active ? "text-black/55" : "text-[var(--dim)]"}`}>{hubTime(th.lastAt)}</span>}
          {unread && <span className="rounded-full bg-[#ff7a59] px-2 py-0.5 text-[11px] font-black text-black shadow">{th.unreadCount}</span>}
        </span>
      </button>
    );
  };

  const sectionLabel = (text: string, color: string, count: number) => (
    <h4 className="mt-6 flex min-w-0 items-center gap-2 px-1 text-[11px] font-black uppercase tracking-[0.14em] text-[var(--dim)]">
      <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} aria-hidden /> <span className="min-w-0 flex-1 truncate">{text}</span>
      {count > 0 && <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-black tabular-nums text-[var(--text)] ring-1 ring-[var(--border)]">{count}</span>}
    </h4>
  );

  return (
    <div className="msg-shell w-full min-w-0 max-w-full overflow-hidden rounded-[24px] p-2.5 shadow-[var(--shadow-card)] ring-1 ring-[var(--border)] sm:p-3">
    <div className="grid min-w-0 items-start gap-3 lg:h-[760px] lg:max-h-[calc(100vh-120px)] lg:min-h-[560px] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-stretch">
      <aside className={`${sel ? "hidden lg:block" : ""} msg-glass msg-scroll min-w-0 overflow-x-hidden rounded-[26px] p-4 lg:h-full lg:overflow-y-auto`} aria-label={t("msg.title")}>
        <div className="flex min-w-0 items-center gap-2.5 px-1">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#cdf463] to-[#ff7a59] text-black shadow-lg"><MessagesSquare className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-extrabold leading-tight text-[var(--text)]">{t("msg.title")}</h3>
            <p className="line-clamp-2 text-xs leading-snug text-[var(--dim)]">{t("msg.sub")}</p>
          </div>
          {totalUnread > 0 && <span className="shrink-0 rounded-full bg-[#ff7a59] px-2.5 py-1 text-xs font-bold text-black shadow">{totalUnread}</span>}
        </div>
        <label className="sr-only" htmlFor="hub-search">{t("hub.searchPh")}</label>
        <input id="hub-search" className={`${inputCls} mt-3`} placeholder={t("hub.searchPh")} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={t("msg.title")}>
          {railPill("all", t("msg.all"), totalUnread)}
          {railPill("seller", t("msg.catSellingShort"), sellerUnread)}
          {railPill("neg", t("msg.catNegotiatingShort"))}
          {railPill("channels", t("msg.catChannels"))}
          {railPill("dm", t("msg.catDmsShort"), dmUnread)}
        </div>

        {(rail === "all" || rail === "seller") && (<>
        {sectionLabel(t("msg.catSelling"), "bg-[#ff7a59]", sellerThreads.length)}
        <div className="mt-2 grid gap-1.5">
          {sellerThreads.length === 0 && (showSellerPreview ? (
            <>
              <PreviewChatRow title="Jonas K." product="Sony WH-1000XM5 headphones" platform="eBay" discCls="bg-gradient-to-br from-[#ff9d87] to-[#e1435f] text-white" />
              <PreviewChatRow title="Marta L." product="Nike Air Force 1 · EU 42" platform="Vinted" discCls="bg-gradient-to-br from-[#67c7ff] to-[#2563eb] text-white" />
            </>
          ) : (
            <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noSellerThreads")}</p>
          ))}
          {sellerThreads.map(threadRow)}
        </div>
        </>)}

        {(rail === "all" || rail === "neg") && (<>
        {sectionLabel(t("msg.catNegotiating"), "bg-[#cdf463]", negGroups.length)}
        <div className="mt-2 grid min-w-0 gap-1.5">
          {negGroups.length === 0 && (showNegPreview ? (
            <>
              <PreviewChatRow title="eBay seller" product="Dyson V15 Detect Absolute" platform="eBay" discCls="bg-gradient-to-br from-[#ff9d87] to-[#e1435f] text-white" />
              <PreviewChatRow title="Kleinanzeigen seller" product="Kindle Paperwhite · 16 GB" platform="Kleinanzeigen" discCls="bg-gradient-to-br from-[#ffc46b] to-[#f97316] text-white" />
            </>
          ) : (
            <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noNegotiations")}</p>
          ))}
          {negGroups.map(({ rep: n, count }) => {
            const active = sel?.kind === "seller" && sel.id === n.id;
            // The row's company: the retailer's own name first, then
            // the marketplace in the product URL (draft packs from a
            // marketplace seller are labelled with the seller, not
            // the platform — the logo still has to show in the list).
            const negLogo = companyLogo(n.retailer) ?? companyLogoFromUrl(n.productUrl);
            return (
              <button key={n.id} type="button" onClick={() => setSel({ kind: "seller", id: n.id })} aria-current={active ? "true" : undefined} aria-label={`${t("hub.open")}: ${n.retailer} · ${dealTitle(n.productName)}`} className={`flex min-h-14 w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-2 text-left transition-all active:scale-[0.99] ${active ? "bg-[#cdf463] text-black shadow-[0_12px_28px_rgba(205,244,99,0.25)] ring-1 ring-black/10" : "hover:bg-[var(--surface-2)]"}`}>
                <span className="relative shrink-0">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#ff9d87] to-[#e1435f] font-display text-sm font-black text-white shadow-md ring-1 ring-white/25">{n.retailer.charAt(0).toUpperCase()}</span>
                  {negLogo && <LogoBadge logo={negLogo} />}
                  <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full bg-[#f5b04c] ring-2 ring-[var(--bg)]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{n.retailer} · {dealTitle(n.productName)}</span>
                  {negLogo && <span className="mt-1 block"><CompanyChipLogo logo={negLogo} /></span>}
                  <span className={`mt-0.5 block truncate text-xs ${active ? "text-black/65" : "text-[var(--dim)]"}`}>{n.status}{n.sellerOfferCents != null ? ` · ${fmt(n.sellerOfferCents)}` : ""}{count > 1 ? ` · ×${count}` : ""}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${active ? "bg-black/85 text-white" : n.status === "accepted" || n.status === "bought" ? "bg-[#cdf463] text-black" : n.status === "rejected" ? "bg-[#fecaca] text-black" : "bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>{n.status}</span>
              </button>
            );
          })}
        </div>
        </>)}

        {(rail === "all" || rail === "channels") && (<>
        {sectionLabel(t("msg.catChannels"), "bg-[#7cb518]", channels.length)}
        <div className="mt-2 grid gap-1.5">
          {channels.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("hub.empty")}</p>}
          {channels.map(threadRow)}
        </div>
        </>)}

        {(rail === "all" || rail === "dm") && (<>
        {sectionLabel(t("msg.catDms"), "bg-[#e3d7ff]", dmThreads.length)}
        <div className="mt-2 grid gap-1.5">
          {dmThreads.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noDms")}</p>}
          {dmThreads.map(threadRow)}
        </div>
        </>)}

        {showPreview && <p className="mt-4 px-1 text-xs leading-relaxed text-[var(--dim)]">{t("msg.previewNote")}</p>}

        <form className="mt-5 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 ring-1 ring-[var(--border)]" onSubmit={(e) => { e.preventDefault(); if (roomTitle.trim()) create.mutate(); }}>
          <span className="text-sm font-bold text-[var(--text)]">{t("msg.newChannel")}</span>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="hub-room-title">{t("hub.roomTitle")}</label>
            <input id="hub-room-title" {...FIELDS.createThread.title} className={`${inputCls} min-w-0 flex-1`} placeholder={t("hub.roomTitle")} value={roomTitle} onChange={(e) => setRoomTitle(e.target.value)} />
            <label className="sr-only" htmlFor="hub-room-kind">{t("hub.kind.buyer")}</label>
            <select id="hub-room-kind" className={inputCls} value={roomKind} onChange={(e) => setRoomKind(e.target.value as typeof roomKind)}>
              <option value="buyer">{t("hub.kind.buyer")}</option>
              <option value="group">{t("hub.kind.group")}</option>
              <option value="household">{t("hub.kind.household")}</option>
              <option value="community">{t("hub.kind.community")}</option>
              <option value="dm">{t("hub.kind.dm")}</option>
            </select>
            <button type="submit" className={btnPrimary} disabled={create.isPending || !roomTitle.trim()}><Plus className="h-4 w-4" aria-hidden /> {t("hub.create")}</button>
          </div>
        </form>
        <p className="mt-3 px-1 text-xs leading-relaxed text-[var(--dim)]">{t("hub.safety")}</p>
      </aside>

      <div className={`min-w-0 ${sel ? "" : "hidden lg:block"} lg:h-full`}>
        {sel?.kind === "room" && <HubRoom threadId={sel.id} onBack={() => setSel(null)} />}
        {sel?.kind === "seller" && <NegotiationPane negId={sel.id} onBack={() => setSel(null)} go={go} />}
        {!sel && (
          <section className="msg-glass flex h-full min-h-[420px] flex-col items-center justify-center rounded-[26px] p-8 text-center lg:min-h-0">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#cdf463] text-black shadow-[0_14px_30px_rgba(205,244,99,0.35)]"><MessagesSquare className="h-7 w-7" aria-hidden /></span>
            <p className="font-display mt-3 text-lg font-extrabold text-[var(--text)]">{t("msg.pick")}</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--dim)]">{t("msg.pickSub")}</p>
          </section>
        )}
      </div>
    </div>
    </div>
  );
}

function NegotiationPane({ negId, onBack, go }: { negId: number; onBack: () => void; go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const negs = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  const n = negs.data?.negotiations.find((x) => x.id === negId);
  const nLogo = n ? (companyLogo(n.retailer) ?? companyLogoFromUrl(n.productUrl)) : null;
  const [replyText, setReplyText] = useState("");
  const [counter, setCounter] = useState<{ text: string; cents: number | null } | null>(null);
  const [sendNote, setSendNote] = useState<string | null>(null);
  const [paneErr, setPaneErr] = useState<string | null>(null);
  const logReply = useMutation({
    mutationFn: async () => api.logSellerReply({ id: negId, text: replyText.trim() }),
    onSuccess: (r) => {
      setReplyText("");
      setPaneErr(null);
      if (r.draft) setCounter({ text: r.draft, cents: r.suggestedCounterCents });
      queryClient.invalidateQueries({ queryKey: ["negotiations"] });
    },
    onError: (e) => setPaneErr(e instanceof Error ? e.message : t("common.error")),
  });
  const approveCounter = useMutation({
    mutationFn: async () => api.sendNegotiationMessage({ negotiationId: negId, message: counter!.text }),
    onSuccess: (r) => { setSendNote(r.note); setCounter(null); queryClient.invalidateQueries({ queryKey: ["negotiations"] }); },
    onError: (e) => setPaneErr(e instanceof Error ? e.message : t("common.error")),
  });
  return (
    <section className="msg-glass msg-scroll h-full overflow-y-auto overflow-x-hidden rounded-[26px] p-5">
      <button type="button" className={btnGhost} onClick={onBack}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("hub.back")}</button>
      {n && (
        <div className="mt-3 grid min-w-0 gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="relative shrink-0">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#ff9d87] to-[#e1435f] font-display text-sm font-black text-white shadow-md ring-1 ring-white/25">{n.retailer.charAt(0).toUpperCase()}</span>
              {nLogo && <LogoBadge logo={nLogo} />}
              <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full bg-[#f5b04c] ring-2 ring-[var(--bg)]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display truncate text-xl font-extrabold text-[var(--text)]">{n.retailer} — {dealTitle(n.productName)}</h3>
              {nLogo && <span className="mt-1.5 block"><CompanyChipLogo logo={nLogo} /></span>}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]"><span className="h-2 w-2 rounded-full bg-[#f5b04c]" aria-hidden /> {t("msg.external")}</span>
          </div>
          <p className="text-sm text-[var(--dim)]">{t("hub.status", { status: n.status })}{n.sellerOfferCents != null ? ` · ${fmt(n.sellerOfferCents)}` : ""}</p>
          <p className="rounded-2xl bg-[#fde68a]/40 px-3 py-2 text-sm text-[var(--text)]">{t("hub.externalNote")}</p>
          <div className="grid gap-1.5" aria-live="polite">
            {n.log.map((l, i) => (
              <div key={i} className={`msg-in max-w-[88%] rounded-[22px] px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[80%] ${l.who === "seller" ? "rounded-es-md bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-[var(--border)]" : "msg-bubble-me ms-auto rounded-ee-md text-white"}`}>
                <p>{l.text}</p>
                {l.priceCents != null && <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#cdf463] px-2.5 py-1 text-xs font-black text-black"><Tag className="h-3.5 w-3.5" aria-hidden /> {fmt(l.priceCents)}</p>}
              </div>
            ))}
          </div>
          {counter && (
            <div className="rounded-[20px] bg-[#cdf463]/25 p-3.5">
              <p className="flex flex-wrap items-center gap-2 font-display text-base font-extrabold text-[var(--text)]">
                <Sparkles className="h-4 w-4" aria-hidden /> {t("msg.autoCounter")}
                {counter.cents != null && <span className="rounded-full bg-[var(--text)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--bg)]">{fmt(counter.cents)}</span>}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text)]">{counter.text}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" className={btnPrimary} disabled={approveCounter.isPending} onClick={() => approveCounter.mutate()}>
                  <Send className="h-4 w-4" aria-hidden /> {approveCounter.isPending ? t("chat.negSending") : t("chat.negApprove")}
                </button>
                <button type="button" className={btnGhost} onClick={() => setCounter(null)}>{t("common.cancel")}</button>
              </div>
              <p className="mt-1.5 text-xs text-[var(--dim)]">{t("chat.negApproveHint")}</p>
            </div>
          )}
          {sendNote && <p className="rounded-2xl bg-[#cdf463]/25 px-3 py-2 text-sm text-[var(--text)]" role="status"><span className="font-bold">{t("chat.negApproved")}</span> {sendNote}</p>}
          <form className="grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 ring-1 ring-[var(--border)]" onSubmit={(e) => { e.preventDefault(); if (replyText.trim().length >= 2) logReply.mutate(); }}>
            <label className="text-sm font-bold text-[var(--text)]" htmlFor={`neg-reply-${negId}`}>{t("msg.logReply")}</label>
            <textarea id={`neg-reply-${negId}`} {...FIELDS.logSellerReply.text} rows={2} className={`${inputCls} w-full`} placeholder={t("neg.logReplyPh")} value={replyText} onChange={(e) => setReplyText(e.target.value)} />
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className={btnGhost} disabled={logReply.isPending || replyText.trim().length < 2}>
                <Sparkles className="h-4 w-4" aria-hidden /> {logReply.isPending ? t("msg.countering") : t("msg.logReplyBtn")}
              </button>
              <span className="text-xs text-[var(--dim)]">{t("hub.pasteReply")}</span>
            </div>
            {paneErr && <p className="text-xs font-bold text-[var(--danger)]" role="alert">{paneErr}</p>}
          </form>
          <button type="button" className={btnGhost} onClick={() => go("deals")}>{t("sec.shop")}</button>
        </div>
      )}
    </section>
  );
}

function HubRoom({ threadId, onBack }: { threadId: number; onBack: () => void }) {
  useLang();
  const queryClient = useQueryClient();
  const msgs = useQuery({ queryKey: ["thread-msgs", threadId], queryFn: () => api.listThreadMessages({ threadId }), refetchInterval: 4000 });
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  const thread = threads.data?.threads.find((x) => x.id === threadId);
  // A seller thread wears the logos of the marketplaces its listing
  // is on: logo tile as the profile picture, small chips under the
  // product name.
  const listings = useQuery({ queryKey: ["listings"], queryFn: () => api.listListings({}) });
  const threadPlatforms = (() => {
    if (thread?.kind !== "seller" || thread.listingId == null) return [] as string[];
    const l = listings.data?.listings.find((x) => x.id === thread.listingId);
    if (!l) return [] as string[];
    const live = l.channels.filter((c) => c.status !== "not_listed").map((c) => platformName(c.platform));
    return live.length > 0 ? live : l.channels.map((c) => platformName(c.platform));
  })();
  const threadLogo = threadPlatforms.map((p) => companyLogo(p)).find((x) => x) ?? companyLogo(thread?.title);
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [theirPrice, setTheirPrice] = useState("");
  const [suggestion, setSuggestion] = useState<{ cents: number; message: string } | null>(null);
  const [asBuyer, setAsBuyer] = useState(false);
  const [openReactId, setOpenReactId] = useState<number | null>(null);
  const send = useMutation({
    mutationFn: async (args: { text: string; offerKind?: "offer" | "counter" | "accept" | "decline" }) => {
      const cents = amount.trim() ? parseEurToCents(amount) : null;
      return api.sendThreadMessage({ threadId, text: args.text, ...(asBuyer ? { asWho: "them" as const } : {}), ...(cents != null && args.offerKind && !asBuyer ? { offerCents: cents, offerKind: args.offerKind } : {}) });
    },
    onSuccess: () => { setText(""); setAmount(""); queryClient.invalidateQueries({ queryKey: ["thread-msgs", threadId] }); queryClient.invalidateQueries({ queryKey: ["threads"] }); },
  });
  const react = useMutation({
    mutationFn: async (args: { messageId: number; emoji: string }) => api.toggleThreadReaction({ messageId: args.messageId, emoji: args.emoji }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["thread-msgs", threadId] }); },
  });
  const flags = useMutation({
    mutationFn: async (f: { blocked?: boolean; reported?: boolean }) => api.setThreadFlags({ threadId, ...f }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["threads"] }),
  });
  const suggest = useMutation({
    mutationFn: async () => api.suggestThreadCounter({ productName: thread?.productName || thread?.title || "Product", theirPriceCents: parseEurToCents(theirPrice) ?? 0 }),
    onSuccess: (r) => setSuggestion({ cents: r.suggestedCents, message: r.message }),
  });
  const blocked = thread?.blocked === true;
  const roomStyle = HUB_KIND_STYLE[thread?.kind ?? "buyer"] ?? HUB_KIND_STYLE.buyer!;
  const listRef = useRef<HTMLDivElement>(null);
  const msgCount = msgs.data?.messages.length ?? 0;
  // Keep the newest message in view as the thread loads and as new
  // messages land (the 4s poll included).
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgCount, threadId]);

  // The message stream, clean messenger style: a day divider whenever the
  // calendar day changes, a sender avatar on incoming bubbles, and
  // offers as bright price pills inside the bubble (amber offer,
  // violet counter, lime accept, pink decline) so a negotiation
  // reads at a glance.
  const messageRows: ReactNode[] = [];
  {
    let lastDay = "";
    for (const m of msgs.data?.messages ?? []) {
      const day = new Date(m.at).toDateString();
      if (day !== lastDay) {
        lastDay = day;
        const dayLabel = day === new Date().toDateString() ? t("msg.today")
          : day === new Date(Date.now() - 86400000).toDateString() ? t("msg.yesterday")
          : new Date(m.at).toLocaleDateString(localeOf(getLang()), { day: "numeric", month: "long" });
        messageRows.push(
          <div key={`day-${day}`} className="my-2 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[var(--dim)] ring-1 ring-[var(--border)]">{dayLabel}</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>,
        );
      }
      const offerCls = m.offerKind === "accept" ? "bg-[#cdf463] text-black"
        : m.offerKind === "decline" ? "bg-[#ff9d87] text-black"
        : m.offerKind === "counter" ? "bg-[#e3d7ff] text-black"
        : "bg-[#f5b04c] text-black";
      const senderName = m.who === "me" ? t("msg.you") : thread?.kind === "dm" || thread?.kind === "seller" ? (thread?.title ?? "Owlget") : "Owlget";
      messageRows.push(
        <div key={m.id} className={`msg-in flex max-w-[88%] items-end gap-2 sm:max-w-[78%] ${m.who === "me" ? "ms-auto flex-row-reverse" : ""}`}>
          {m.who !== "me" && (
            <span className="relative shrink-0">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full font-display text-[11px] font-black shadow-md ring-1 ring-white/25 ${roomStyle.bg} ${roomStyle.fg}`} aria-hidden>
                {thread?.kind === "dm" || thread?.kind === "seller" ? (thread?.title.charAt(0).toUpperCase() ?? "O") : <OwlMark size={18} beak="#171321" />}
              </span>
              {threadLogo && <LogoBadge logo={threadLogo} size={16} />}
            </span>
          )}
          <div className={`flex min-w-0 flex-col ${m.who === "me" ? "items-end" : "items-start"}`}>
            {m.who !== "me" && (
              <p className="mb-1 flex items-baseline gap-2 px-1 text-[11px] font-semibold tabular-nums text-[var(--dim)]">
                <span className="font-display text-xs font-extrabold tracking-tight text-[var(--text)]">{senderName}</span>
                {new Date(m.at).toLocaleTimeString(localeOf(getLang()), { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
            <div className={`rounded-[22px] px-4 py-2.5 text-sm leading-relaxed ${m.who === "me" ? "msg-bubble-me rounded-ee-md text-white" : "rounded-es-md bg-[var(--surface-2)] text-[var(--text)] shadow-sm ring-1 ring-[var(--border)] backdrop-blur"}`}>
              <p>{m.text}</p>
              {m.offerCents != null && (
                <div className={`mt-2 flex min-w-44 items-center gap-3 rounded-2xl px-3 py-2.5 ring-1 ${m.who === "me" ? "bg-black/25 ring-white/25" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${offerCls}`}><Tag className="h-4 w-4" aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-black uppercase tracking-[0.12em] opacity-75">{t(`hub.kindLabel.${m.offerKind ?? "offer"}`)}</span>
                    <span className="font-display block text-lg font-black leading-tight">{fmt(m.offerCents)}</span>
                  </span>
                </div>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {m.reactions.map((r) => (
                <button key={r.emoji} type="button" onClick={() => react.mutate({ messageId: m.id, emoji: r.emoji })} aria-pressed={r.mine} aria-label={`${t("msg.react")}: ${r.emoji}`} className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2 text-xs font-bold shadow-sm transition-transform active:scale-95 ${r.mine ? "bg-[#cdf463] text-black ring-1 ring-black/20" : "bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>
                  <span aria-hidden>{r.emoji}</span> {r.count}
                </button>
              ))}
              <button type="button" onClick={() => setOpenReactId(openReactId === m.id ? null : m.id)} aria-expanded={openReactId === m.id} aria-label={t("msg.react")} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-[var(--border)] transition-transform active:scale-95">
                <Smile className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {openReactId === m.id && (
              <div className="mt-1 flex gap-1 rounded-full bg-[var(--surface)] p-1 shadow-xl ring-1 ring-[var(--border)]" role="group" aria-label={t("msg.react")}>
                {["👍", "❤️", "🔥", "👏", "👀"].map((emoji) => (
                  <button key={emoji} type="button" onClick={() => { react.mutate({ messageId: m.id, emoji }); setOpenReactId(null); }} aria-label={`${t("msg.react")}: ${emoji}`} className="flex h-9 w-9 items-center justify-center rounded-full text-lg transition-transform hover:scale-110 active:scale-95">
                    <span aria-hidden>{emoji}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>,
      );
    }
  }
  return (
    <section className="msg-glass flex h-full min-w-0 flex-col overflow-hidden rounded-[26px]">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5 sm:px-5">
        <button type="button" className={btnGhost} onClick={onBack}><ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("hub.back")}</button>
        <span className="relative shrink-0">
          <span className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-black shadow-md ring-1 ring-white/25 ${roomStyle.bg} ${roomStyle.fg}`}>
            {thread?.kind === "dm" || thread?.kind === "seller" ? (thread?.title.charAt(0).toUpperCase() ?? "O") : <Hash className="h-5 w-5" aria-hidden />}
          </span>
          {threadLogo && <LogoBadge logo={threadLogo} />}
          <span className={`absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-[var(--bg)] ${thread?.kind === "seller" ? "bg-[#9a8fa3]" : "bg-[#7cb518]"}`} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display truncate text-lg font-extrabold leading-tight text-[var(--text)]">{thread?.title ?? ""}</h3>
          <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[var(--dim)]"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${thread?.kind === "seller" ? "bg-[#9a8fa3]" : "bg-[#7cb518]"}`} aria-hidden />{thread?.kind === "seller" ? t("msg.external") : thread ? `${t(`hub.kind.${thread.kind}`)} · ${t("msg.online")}` : ""}</p>
          {threadPlatforms.length > 0 && (
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {threadPlatforms.map((p) => <CompanyChip key={p} name={p} />)}
            </span>
          )}
        </div>
        <button type="button" className={btnGhost} onClick={() => flags.mutate({ reported: true })}>{t("hub.report")}</button>
        <button type="button" className={btnGhost} onClick={() => flags.mutate({ blocked: !blocked })}>{blocked ? t("hub.unblock") : t("hub.block")}</button>
      </div>
      <div className="px-4 pt-3 sm:px-5">
      {flags.isSuccess && <p role="status" className="text-sm text-[var(--dim)]">{t("hub.reported")}</p>}
      {thread?.productName && (
        <p className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#cdf463]/20 via-[var(--surface-2)] to-[#ff7a59]/15 px-3.5 py-2.5 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]">
          <Tag className="h-4 w-4 shrink-0 text-[#7cb518]" aria-hidden /> <span className="min-w-0 flex-1 truncate">{dealTitle(thread.productName)}</span>
          {thread && <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ring-1 ring-[var(--border)]">{t(`hub.kind.${thread.kind}`)}</span>}
        </p>
      )}
      </div>
      <div ref={listRef} className="msg-scroll mx-4 mt-3 grid min-h-0 flex-1 content-start gap-1.5 overflow-y-auto overflow-x-hidden scroll-smooth py-1 pe-1 sm:mx-5" aria-live="polite">
        {messageRows}
        {(msgs.data?.messages ?? []).length === 0 && <p className="py-8 text-center text-sm text-[var(--dim)]">{t("msg.emptyRoom")}</p>}
      </div>
      {blocked && <p role="alert" className="mx-4 mt-3 text-sm font-bold text-[var(--danger)] sm:mx-5">{t("hub.blocked")}</p>}
      <div className="msg-dock m-3 mt-3 grid gap-2.5 rounded-[24px] p-3 sm:m-4 sm:mt-3">
        {thread?.kind === "seller" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{t("msg.logAs")}</span>
            <div className="flex rounded-full bg-[var(--surface)] p-0.5 ring-1 ring-[var(--border)]" role="group" aria-label={t("msg.logAs")}>
              <button type="button" aria-pressed={!asBuyer} onClick={() => setAsBuyer(false)} className={`min-h-9 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${!asBuyer ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--dim)]"}`}>{t("msg.logMine")}</button>
              <button type="button" aria-pressed={asBuyer} onClick={() => setAsBuyer(true)} className={`min-h-9 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${asBuyer ? "bg-[#ff7a59] text-black" : "text-[var(--dim)]"}`}>{t("msg.logBuyer")}</button>
            </div>
            <span className="text-xs text-[var(--dim)]">{t("msg.logBuyerHint")}</span>
          </div>
        )}
        {thread?.kind !== "dm" && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="hub-their-price">{t("hub.theirPrice")}</label>
          <input id="hub-their-price" inputMode="decimal" className={`${inputCls} w-36`} placeholder={t("hub.theirPrice")} value={theirPrice} onChange={(e) => setTheirPrice(e.target.value)} />
          <button type="button" className={btnGhost} disabled={suggest.isPending || parseEurToCents(theirPrice) == null} onClick={() => suggest.mutate()}><Sparkles className="h-4 w-4" aria-hidden /> {suggest.isPending ? t("hub.suggesting") : t("hub.suggest")}</button>
        </div>
        )}
        {suggestion && thread?.kind !== "dm" && (
          <div className="rounded-2xl bg-[#cdf463]/15 px-3 py-2 text-sm text-[var(--text)] ring-1 ring-[#cdf463]/30">
            <p className="font-bold">{t("hub.suggestion", { amount: fmt(suggestion.cents) })}</p>
            <p className="mt-0.5">{suggestion.message}</p>
            <button type="button" className={`${btnGhost} mt-2`} onClick={() => { setText(suggestion.message); setAmount(dispMajor(suggestion.cents)); }}>{t("hub.useSuggestion")}</button>
          </div>
        )}
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !blocked) send.mutate({ text: text.trim() }); }}>
          <label className="sr-only" htmlFor="hub-compose">{t("hub.typePh")}</label>
          <textarea id="hub-compose" {...FIELDS.sendThreadMessage.text} rows={2} className={`${inputCls} w-full rounded-[18px] bg-[var(--surface-2)] shadow-none ring-1 ring-[var(--border)]`} placeholder={t("hub.typePh")} value={text} onChange={(e) => setText(e.target.value)} disabled={blocked} />
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor="hub-amount">{t("hub.offerPh")}</label>
            <input id="hub-amount" inputMode="decimal" className={`${inputCls} w-24 rounded-full bg-[var(--surface-2)] shadow-none ring-1 ring-[var(--border)]`} placeholder={t("hub.offerPh")} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={blocked} />
            <button type="button" className="min-h-9 rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-bold text-[var(--text)] ring-1 ring-[var(--border)] transition-transform active:scale-95 disabled:opacity-40" disabled={blocked || !amount.trim()} onClick={() => send.mutate({ text: text.trim() || t("hub.makeOffer"), offerKind: "offer" })}>{t("hub.makeOffer")}</button>
            <button type="button" className="min-h-9 rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-bold text-[var(--text)] ring-1 ring-[var(--border)] transition-transform active:scale-95 disabled:opacity-40" disabled={blocked || !amount.trim()} onClick={() => send.mutate({ text: text.trim() || t("hub.counter"), offerKind: "counter" })}>{t("hub.counter")}</button>
            <button type="button" className="min-h-9 rounded-full bg-[#cdf463] px-3.5 text-[13px] font-black text-black ring-1 ring-black/10 transition-transform active:scale-95 disabled:opacity-40" disabled={blocked} onClick={() => send.mutate({ text: text.trim() || t("hub.accept"), offerKind: "accept" })}>{t("hub.accept")}</button>
            <button type="button" className="min-h-9 rounded-full bg-[#ff9d87] px-3.5 text-[13px] font-black text-black ring-1 ring-black/10 transition-transform active:scale-95 disabled:opacity-40" disabled={blocked} onClick={() => send.mutate({ text: text.trim() || t("hub.decline"), offerKind: "decline" })}>{t("hub.decline")}</button>
            <button type="submit" aria-label={t("hub.send")} className="msg-send-glow ms-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black ring-1 ring-black/10 transition-transform hover:scale-105 active:scale-95 disabled:opacity-40" disabled={blocked || !text.trim() || send.isPending}><Send className="h-5 w-5" aria-hidden /></button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ShopView({ go, start = "deals" }: { go: (t: Tab) => void; start?: string }) {
  useLang();
  const [sub, setSub] = useState(start);
  const shopTabs = [
    { id: "deals", label: t("shop.tab.deals"), icon: <Tag className="h-3.5 w-3.5" aria-hidden /> },
    { id: "wishlist", label: t("shop.tab.wishlist"), icon: <Heart className="h-3.5 w-3.5" aria-hidden /> },
    { id: "scan", label: t("shop.tab.scan"), icon: <Camera className="h-3.5 w-3.5" aria-hidden /> },
  ];
  return (
    <div className="grid min-w-0 gap-3 [&>*]:min-w-0">
      <SectionHero
        badge={t("deals.ask.badge")}
        title={t("feat.compare.t")}
        sub={t("feat.compare.c")}
        gradient="bg-gradient-to-br from-[#3d2320] via-[#472335] to-[#5a342e]"
        tone="brand"
        icon={<Tag className="h-6 w-6" aria-hidden />}
        panel="hunt"
      />
      <SubTabs value={sub} onChange={setSub} activeCls="bg-[#cdf463] text-black" tabs={shopTabs} />
      {sub === "deals" && <DealsView />}
      {sub === "wishlist" && <WishlistView />}
      {sub === "scan" && <ScanPanel go={go} />}
    </div>
  );
}

// ------------------------------------------------------------- Negotiate
// Messages is its own top section now (it used to be a sub-tab inside
// Shop, so the two sections showed literally the same screen). It
// opens with its own blue hero and the conversation hub underneath.
function MessagesView({ go }: { go: (t: Tab) => void }) {
  useLang();
  return (
    <div className="grid gap-3">
      <SectionHero
        badge={t("shop.tab.hub")}
        title={t("msg.heroT")}
        sub={t("msg.heroS")}
        gradient="bg-gradient-to-br from-[#2b1e35] via-[#3d2320] to-[#5a342e]"
        tone="brand"
        icon={<MessagesSquare className="h-6 w-6" aria-hidden />}
        panel="negotiate"
      />
      <NegotiateHub go={go} />
    </div>
  );
}

// ---------------------------------------------------------- Sell channels
// The seller hub: one listing tracked across every channel that has
// a VERIFIED route to sell — each with its exact brand logo (never
// bare text) and its honest status, in three kinds:
// - "live": eBay — a working API connection in Owlget today (the
//   owner's own eBay developer app + OAuth, see ConnectedAccounts).
// - "partner": a real partner programme exists and approval/contact
//   is the missing step — Kleinanzeigen via clasify Business (the
//   Kleinanzeigen-coordinated partner; needs a Kleinanzeigen PRO
//   package + clasify Pro), Vinted Pro Integrations (official API,
//   allowlisted Pro businesses only), Facebook Marketplace Partner
//   Program (approved partners publish via Meta's Product Item /
//   Seller APIs; no personal-seller API), Amazon Seller via SP-API
//   (Amazon-approved developer profile, Professional account).
// - "api": a public API for the seller's OWN shop/store, credentials
//   brought by the seller — Etsy Open API v3, Shopify Admin API,
//   WooCommerce REST API.
// Honest by design: no channel counts as connected until its real
// connect flow says so — until then the user lists on the channel
// itself, pastes the link, and the numbers are entered/imported by
// the user; Owlget never invents a view, a sale or a cent of revenue.
// Depop, Wallapop, Marktplaats and willhaben stay removed: no
// verified partner or API route was found for them.
type SellChannelKind = "live" | "partner" | "api";
type SellPlatformId = "ebay" | "kleinanzeigen" | "vinted" | "facebook" | "etsy" | "shopify" | "woocommerce" | "amazon";
const SELL_PLATFORMS: {
  id: SellPlatformId;
  name: string;
  home: string;
  kind: SellChannelKind;
  bodyKey: string;
  applyUrl?: string;
  applyKey?: string;
}[] = [
  { id: "ebay", name: "eBay", home: "https://www.ebay.de", kind: "live", bodyKey: "conn.ebayBody" },
  { id: "kleinanzeigen", name: "Kleinanzeigen", home: "https://www.kleinanzeigen.de", kind: "partner", bodyKey: "conn.body.kleinanzeigen", applyUrl: "https://clasify.com/en/business/kleinanzeigen-api", applyKey: "conn.applyClasify" },
  { id: "vinted", name: "Vinted", home: "https://www.vinted.de", kind: "partner", bodyKey: "conn.body.vinted", applyUrl: "https://pro-docs.svc.vinted.com", applyKey: "conn.docs" },
  { id: "facebook", name: "Facebook Marketplace", home: "https://www.facebook.com/marketplace", kind: "partner", bodyKey: "conn.body.facebook", applyUrl: "https://developers.facebook.com/docs/marketplace/partnerships", applyKey: "conn.applyPartner" },
  { id: "etsy", name: "Etsy", home: "https://www.etsy.com", kind: "api", bodyKey: "conn.body.etsy", applyUrl: "https://developers.etsy.com/documentation/tutorials/listings/", applyKey: "conn.docs" },
  { id: "shopify", name: "Shopify", home: "https://www.shopify.com", kind: "api", bodyKey: "conn.body.shopify" },
  { id: "woocommerce", name: "WooCommerce", home: "https://woocommerce.com", kind: "api", bodyKey: "conn.body.woocommerce", applyUrl: "https://woocommerce.github.io/woocommerce-rest-api-docs/", applyKey: "conn.docs" },
  { id: "amazon", name: "Amazon Seller", home: "https://www.amazon.de", kind: "partner", bodyKey: "conn.body.amazon", applyUrl: "https://developer-docs.amazon/sp-api/docs/onboarding-overview", applyKey: "conn.applySpApi" },
];
type Listing = ApiResponse<typeof api, "listListings">["listings"][number];
type ListingChannel = Listing["channels"][number];

// Car sell channels: the car marketplaces, kept OUT of the main
// 8-channel board (that board's shape is locked) and offered in the
// Sell-your-car section instead. Same honesty rules: partner status
// only — no marketplace seller API is connected, so the user lists
// on the channel itself and pastes the link; Owlget tracks it.
const CAR_SELL_CHANNELS: {
  id: "mobilede" | "autoscout24" | "kleinanzeigen" | "ebaymotors";
  name: string;
  home: string;
  kind: SellChannelKind;
  bodyKey: string;
  applyUrl?: string;
  applyKey?: string;
}[] = [
  { id: "mobilede", name: "mobile.de", home: "https://www.mobile.de", kind: "partner", bodyKey: "conn.body.mobilede" },
  { id: "autoscout24", name: "AutoScout24", home: "https://www.autoscout24.de", kind: "partner", bodyKey: "conn.body.autoscout24" },
  { id: "kleinanzeigen", name: "Kleinanzeigen", home: "https://www.kleinanzeigen.de", kind: "partner", bodyKey: "conn.body.kleinanzeigen" },
  { id: "ebaymotors", name: "eBay Motors", home: "https://www.ebay.de", kind: "partner", bodyKey: "conn.body.ebaymotors" },
];

function sellPlatformMeta(id: string) {
  return SELL_PLATFORMS.find((p) => p.id === id) ?? CAR_SELL_CHANNELS.find((p) => p.id === id);
}

function channelKindKey(kind: SellChannelKind): string {
  return kind === "live" ? "sell.chan.live" : kind === "partner" ? "sell.chan.partner" : "sell.chan.api";
}

// eBay's "Live API" label is earned, not printed: the channel only
// reads Live once getConnectedAccounts says the OAuth connection is
// actually there — until then every eBay label says setup is needed
// (the Connected accounts board below carries the connect flow).
function useEbayConnected(): boolean {
  const q = useQuery({ queryKey: ["connected-accounts"], queryFn: () => api.getConnectedAccounts({}) });
  return q.data?.accounts.find((a) => a.platform === "ebay")?.state === "connected";
}

function ebayKindLabel(connected: boolean): string {
  return connected ? t("sell.chan.live") : t("sell.chan.liveSetup");
}

// The channel's exact brand logo on a white tile — the ONLY way a
// sell channel is ever labelled in the picker, the channel board and
// listing rows (a name alone is never the label; it rides beside the
// logo for accessibility and search).
function ChannelLogo({ name, tile = "h-8 w-14" }: { name: string; tile?: string }) {
  const logo = companyLogo(name);
  if (!logo) return null;
  return (
    <span className={`inline-flex ${tile} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-black/10`}>
      <img src={logo.src} alt={logo.name} className="max-h-[76%] w-auto max-w-[88%] object-contain" loading="lazy" />
    </span>
  );
}

// Listings created before the cleanup can still sit on the removed
// platforms: their rows keep the platform's name and its "Open"
// link so nothing already tracked breaks — they just can't be
// picked for new listings any more.
const LEGACY_SELL_PLATFORMS: Record<string, { name: string; home: string }> = {
  depop: { name: "Depop", home: "https://www.depop.com" },
  wallapop: { name: "Wallapop", home: "https://es.wallapop.com" },
  marktplaats: { name: "Marktplaats", home: "https://www.marktplaats.nl" },
  willhaben: { name: "willhaben", home: "https://www.willhaben.at" },
};

function platformName(id: string): string {
  if (id === "other") return "Other";
  return SELL_PLATFORMS.find((p) => p.id === id)?.name ?? CAR_SELL_CHANNELS.find((p) => p.id === id)?.name ?? LEGACY_SELL_PLATFORMS[id]?.name ?? id;
}

function platformHome(id: string): string | undefined {
  return SELL_PLATFORMS.find((p) => p.id === id)?.home ?? CAR_SELL_CHANNELS.find((p) => p.id === id)?.home ?? LEGACY_SELL_PLATFORMS[id]?.home;
}

// Sell your car: a valuation from LIVE comparable listings (the same
// verified car search, purpose "value" — nothing is stored), an
// honest trade-in range under it, and the car sell channels with a
// one-tap listing that lands in the tracked listings board below.
function SellCarSection() {
  useLang();
  const queryClient = useQueryClient();
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [km, setKm] = useState("");
  const [condition, setCondition] = useState("good");
  const [asking, setAsking] = useState("");
  const [channels, setChannels] = useState<("mobilede" | "autoscout24" | "kleinanzeigen" | "ebaymotors")[]>(["mobilede", "autoscout24"]);
  const [err, setErr] = useState<string | null>(null);
  const [listed, setListed] = useState(false);
  const value = useMutation({
    mutationFn: () =>
      api.runCarSearch({
        make: make.trim(),
        model: model.trim(),
        ...(year.trim().length === 4 ? { yearFrom: Number(year) - 1, yearTo: Number(year) + 1 } : {}),
        purpose: "value",
        language: localeOf(getLang()),
      }),
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const offers = value.data?.deal.offers ?? [];
  const prices = offers.map((o) => o.priceCents).sort((a, b) => a - b);
  const median = prices.length > 0 ? prices[Math.floor(prices.length / 2)]! : null;
  const kmN = Number(km.replace(/[^\d]/g, ""));
  const kmFactor = !kmN ? 1 : kmN <= 80000 ? 1 : kmN <= 150000 ? 0.95 : 0.88;
  const condFactor = condition === "good" ? 1 : condition === "fair" ? 0.92 : 0.8;
  const estC = median != null ? Math.round(median * kmFactor * condFactor) : null;
  const create = useMutation({
    mutationFn: () =>
      api.createListing({
        title: `${make.trim()} ${model.trim()} ${year.trim()}`.trim(),
        askingPriceCents: parseEurToCents(asking) ?? estC ?? 0,
        platforms: channels,
      }),
    onSuccess: () => {
      setListed(true);
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const submitValue = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!make.trim()) { setErr(t("car.errMake")); return; }
    value.mutate();
  };
  const submitList = () => {
    setErr(null);
    if (!make.trim()) { setErr(t("car.errMake")); return; }
    if (channels.length === 0) { setErr(t("sell.errPlatform")); return; }
    if ((parseEurToCents(asking) ?? estC ?? 0) <= 0) { setErr(t("sell.errPrice")); return; }
    create.mutate();
  };
  return (
    <section aria-label={t("car.sell.title")} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]">
        <Car className="h-5 w-5" aria-hidden /> {t("car.sell.title")}
      </h3>
      <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={submitValue}>
        <Field label={t("car.make")}>
          <input aria-label={t("car.make")} {...FIELDS.runCarSearch.make} className={inputCls} value={make} onChange={(e) => setMake(e.target.value)} list="car-makes-sell" autoComplete="off" />
          <datalist id="car-makes-sell">{CAR_MAKES.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        <Field label={t("car.model")}>
          <input aria-label={t("car.model")} {...FIELDS.runCarSearch.model} className={inputCls} value={model} onChange={(e) => setModel(e.target.value)} autoComplete="off" />
        </Field>
        <Field label={t("car.sell.year")}>
          <input aria-label={t("car.sell.year")} className={inputCls} inputMode="numeric" placeholder="2019" value={year} onChange={(e) => setYear(e.target.value.replace(/[^\d]/g, "").slice(0, 4))} />
        </Field>
        <Field label={t("car.pp.mileage")}>
          <input aria-label={t("car.pp.mileage")} className={inputCls} inputMode="numeric" placeholder="120000" value={km} onChange={(e) => setKm(e.target.value)} />
        </Field>
        <Field label={t("car.sell.condition")}>
          <select aria-label={t("car.sell.condition")} className={inputCls} value={condition} onChange={(e) => setCondition(e.target.value)}>
            <option value="good">{t("car.sell.condGood")}</option>
            <option value="fair">{t("car.sell.condFair")}</option>
            <option value="poor">{t("car.sell.condPoor")}</option>
          </select>
        </Field>
        <div className="flex items-end">
          <button type="submit" className={btnPrimary} disabled={value.isPending}>
            <Calculator className="h-4 w-4" aria-hidden /> {value.isPending ? t("car.searching") : t("car.sell.valueBtn")}
          </button>
        </div>
      </form>
      {value.isSuccess && prices.length === 0 && (
        <p role="status" className="mt-3 rounded-[20px] bg-[var(--surface-2)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">{t("car.sell.noData")}</p>
      )}
      {value.isSuccess && prices.length > 0 && median != null && estC != null && (
        <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3.5">
          <dl className="grid gap-1.5 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.sell.range")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(prices[0]!)} – {fmt(prices[prices.length - 1]!)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.sell.median")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(median)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.sell.estimate")}</dt><dd className="font-display text-lg font-extrabold text-[var(--text)]">{fmt(estC)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--dim)]">{t("car.sell.tradeIn")}</dt><dd className="font-semibold text-[var(--text)]">{fmt(Math.round(estC * 0.8))} – {fmt(Math.round(estC * 0.9))}</dd></div>
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t("car.sell.basis", { n: String(prices.length) })} {t("car.sell.tradeInNote")} {t("car.sell.note")}</p>
        </div>
      )}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {CAR_SELL_CHANNELS.map((p) => {
          const on = channels.includes(p.id);
          return (
            <div key={p.id} className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
              <div className="flex items-center gap-2.5">
                <ChannelLogo name={p.name} />
                <span className="text-sm font-bold text-[var(--text)]">{p.name}</span>
                <span className="ms-auto rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)]">{t(channelKindKey(p.kind))}</span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--dim)]">{t(p.bodyKey)}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <label className="flex min-h-9 items-center gap-2 text-sm font-medium text-[var(--text)]">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[#7cb518]"
                    checked={on}
                    aria-label={p.name}
                    onChange={() => setChannels((prev) => (on ? prev.filter((c) => c !== p.id) : [...prev, p.id]))}
                  />
                  {t("car.sell.listOn")}
                </label>
                <a href={p.home} target="_blank" rel="noreferrer" className="ms-auto inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--surface)] px-3 text-[13px] font-bold text-[var(--text)]">
                  {t("sell.openPlatform")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
                </a>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label={t("sell.askingPrice")}>
          <input aria-label={t("sell.askingPrice")} className={inputCls} inputMode="decimal" value={asking} onChange={(e) => setAsking(e.target.value)} placeholder={estC != null ? String(Math.round(estC / 100)) : "0.00"} />
        </Field>
        <button type="button" className={btnPrimary} disabled={create.isPending} onClick={submitList}>
          <Plus className="h-4 w-4" aria-hidden /> {t("car.sell.listBtn")}
        </button>
      </div>
      {listed && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{t("car.sell.listed")}</p>}
      {err && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{err}</p>}
    </section>
  );
}

function SellView({ go, ask }: { go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const ebayConnected = useEbayConnected();
  const data = useQuery({ queryKey: ["listings"], queryFn: () => api.listListings({}) });
  const owned = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  const [selThread, setSelThread] = useState<number | null>(null);
  const [ownedPick, setOwnedPick] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [platforms, setPlatforms] = useState<SellPlatformId[]>(["ebay"]);
  const [formErr, setFormErr] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: async () => {
      const ownedId = ownedPick ? Number(ownedPick) : null;
      return api.createListing({
        title: title.trim(),
        askingPriceCents: parseEurToCents(price) ?? 0,
        ...(ownedId != null && Number.isFinite(ownedId) ? { ownedItemId: ownedId } : {}),
        platforms,
      });
    },
    onSuccess: () => { setTitle(""); setPrice(""); setOwnedPick(""); queryClient.invalidateQueries({ queryKey: ["listings"] }); },
    onError: (e) => setFormErr(e instanceof Error ? e.message : t("common.error")),
  });
  const openInbox = useMutation({
    mutationFn: async (listing: Listing) => {
      const existing = (threads.data?.threads ?? []).find((th) => th.kind === "seller" && th.listingId === listing.id);
      if (existing) return existing.id;
      const r = await api.createThread({ kind: "seller", title: listing.title, productName: listing.title, listingId: listing.id });
      return r.id;
    },
    onSuccess: (id) => { queryClient.invalidateQueries({ queryKey: ["threads"] }); setSelThread(id); },
  });

  if (selThread != null) {
    return (
      <div className="grid gap-4">
        <button type="button" className={btnGhost} onClick={() => setSelThread(null)}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("sell.back")}</button>
        <div className="msg-shell rounded-[24px] p-2.5 shadow-[var(--shadow-card)] ring-1 ring-[var(--border)] sm:p-3">
          <HubRoom threadId={selThread} onBack={() => setSelThread(null)} />
        </div>
      </div>
    );
  }

  const totals = data.data?.totals;
  const statCards = totals ? [
    { label: t("sell.statViews"), value: String(totals.views), icon: <Search className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]" },
    { label: t("sell.statMessages"), value: String(totals.messages), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#ff9d87]" },
    { label: t("sell.statSales"), value: String(totals.sales), icon: <CheckCircle2 className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]" },
    { label: t("sell.statRevenue"), value: fmt(totals.revenueCents), icon: <HandCoins className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]" },
    { label: t("sell.statConversion"), value: totals.conversionPct != null ? `${totals.conversionPct}%` : "—", icon: <TrendingUp className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]" },
  ] : [];

  return (
    <div className="grid gap-3">
      <SectionHero
        badge={t("sec.sell")}
        title={t("sell.title")}
        sub={t("sell.sub")}
        gradient="bg-gradient-to-br from-[#ff7a59] via-[#e5484d] to-[#7c2d4e]"
        icon={<Tag className="h-6 w-6" aria-hidden />}
        panel="resell"
        ask={ask}
        chips={[
          { label: t("sell.chipList"), icon: <Plus className="h-3.5 w-3.5" aria-hidden />, onClick: () => document.getElementById("sell-create")?.scrollIntoView({ behavior: "smooth", block: "center" }) },
          { label: t("sell.chipMessages"), icon: <MessagesSquare className="h-3.5 w-3.5" aria-hidden />, onClick: () => go("messages") },
        ]}
      />

      {totals && (
        <section aria-label={t("sell.statsTitle")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((s, i) => (
            <div key={s.label} className={`rounded-[18px] p-3 text-[#171321] shadow-[var(--shadow-card)] ${s.bg} ${i === 4 ? "col-span-2 sm:col-span-1" : ""}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">{s.icon}</span>
              <p className="font-display mt-1.5 text-[21px] font-black leading-none">{s.value}</p>
              <p className="mt-1 text-xs font-bold opacity-70">{s.label}</p>
            </div>
          ))}
        </section>
      )}
      <p className="-mt-1 px-1 text-xs leading-relaxed text-[var(--dim)]">{t("sell.statsNote")}</p>

      <ConnectedAccounts />

      <SellCarSection />

      <section id="sell-create" className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><Plus className="h-5 w-5" aria-hidden /> {t("sell.createTitle")}</h3>
        <form className="mt-3 grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          setFormErr(null);
          if (!title.trim()) { setFormErr(t("sell.errTitle")); return; }
          if (parseEurToCents(price) == null) { setFormErr(t("sell.errPrice")); return; }
          if (platforms.length === 0) { setFormErr(t("sell.errPlatform")); return; }
          create.mutate();
        }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("sell.fromLibrary")}>
              <select aria-label={t("sell.fromLibrary")} className={inputCls} value={ownedPick} onChange={(e) => {
                setOwnedPick(e.target.value);
                const item = (owned.data?.items ?? []).find((i) => i.id === Number(e.target.value));
                if (item) { setTitle(item.name); if (!price) setPrice(dispMajor(item.pricePaidCents)); }
              }}>
                <option value="">{t("sell.manualItem")}</option>
                {(owned.data?.items ?? []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </Field>
            <Field label={t("sell.itemTitle")}>
              <input aria-label={t("sell.itemTitle")} {...FIELDS.createListing.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("sell.itemTitlePh")} />
            </Field>
            <Field label={t("sell.askingPrice")}>
              <input aria-label={t("sell.askingPrice")} inputMode="decimal" className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />
            </Field>
            <div className="sm:col-span-2">
              <span className={labelCls}>{t("sell.platforms")}</span>
              <div className="mt-1 grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                {SELL_PLATFORMS.map((p) => {
                  const on = platforms.includes(p.id);
                  const kindLabel = p.id === "ebay" ? ebayKindLabel(ebayConnected) : t(channelKindKey(p.kind));
                  return (
                    <button key={p.id} type="button" aria-pressed={on} aria-label={`${p.name} — ${kindLabel}`} onClick={() => setPlatforms(on ? platforms.filter((x) => x !== p.id) : [...platforms, p.id])} className={`flex min-h-12 items-center gap-2 rounded-2xl px-2.5 py-1.5 text-left ring-2 transition-transform active:scale-95 ${on ? "bg-[var(--surface-2)] ring-[var(--lime)]" : "bg-[var(--surface-2)] ring-transparent opacity-75"}`}>
                      <ChannelLogo name={p.name} tile="h-7 w-12" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-bold leading-tight text-[var(--text)]">{p.name}</span>
                        <span className="block text-[11px] font-bold leading-tight text-[var(--dim)]">{kindLabel}</span>
                      </span>
                      {on && <Check className="ms-auto h-4 w-4 shrink-0 text-[var(--text)]" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {formErr && <p className="text-sm font-bold text-[var(--danger)]" role="alert">{formErr}</p>}
          <div>
            <button type="submit" className={btnPrimary} disabled={create.isPending}><Tag className="h-4 w-4" aria-hidden /> {create.isPending ? t("sell.creating") : t("sell.create")}</button>
          </div>
        </form>
      </section>

      <section aria-label={t("sell.listingsTitle")} className="grid gap-3">
        <h3 className="font-display px-1 text-xl font-extrabold text-[var(--text)]">{t("sell.listingsTitle")}</h3>
        {(data.data?.listings ?? []).length === 0 && !data.isPending && (
          <p className="rounded-[24px] bg-[var(--surface)] p-5 text-sm text-[var(--dim)] shadow-[var(--shadow-card)]">{t("sell.empty")}</p>
        )}
        {(data.data?.listings ?? []).map((l) => (
          <ListingCard key={l.id} listing={l} onOpenInbox={() => openInbox.mutate(l)} />
        ))}
      </section>
    </div>
  );
}

function ListingCard({ listing, onOpenInbox }: { listing: Listing; onOpenInbox: () => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [soldPrice, setSoldPrice] = useState("");
  const [soldPlatform, setSoldPlatform] = useState<string>("ebay");
  const [note, setNote] = useState<string | null>(null);
  const setStatus = useMutation({
    mutationFn: async (args: { status: "draft" | "live" | "sold" | "ended" }) => api.setListingStatus({
      listingId: listing.id, status: args.status,
      ...(args.status === "sold" ? { soldPriceCents: parseEurToCents(soldPrice) ?? listing.askingPriceCents, soldPlatform } : {}),
    }),
    onSuccess: () => { setNote(t("sell.saved")); queryClient.invalidateQueries({ queryKey: ["listings"] }); queryClient.invalidateQueries({ queryKey: ["owned"] }); },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  const del = useMutation({
    mutationFn: async () => api.deleteListing({ listingId: listing.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["listings"] }),
  });
  const statusChip = listing.status === "sold" ? "bg-[#cdf463] text-black" : listing.status === "live" ? "bg-[#7cb518] text-white" : listing.status === "ended" ? "bg-[var(--surface-2)] text-[var(--dim)]" : "bg-[#fdeeda] text-black";
  return (
    <article className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-3">
        {(() => {
          const photo = deckPhoto(listing.title);
          return photo ? (
            <img src={photo.img} alt={t(photo.altKey)} className="h-11 w-11 shrink-0 rounded-2xl object-cover ring-1 ring-black/5" loading="lazy" />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff9d87] font-display text-base font-black text-black">{listing.title.charAt(0).toUpperCase()}</span>
          );
        })()}
        <div className="min-w-0 flex-1">
          <h4 className="font-display truncate text-lg font-extrabold text-[var(--text)]">{listing.title}</h4>
          <p className="text-sm text-[var(--dim)]">{t("sell.askingPrice")}: <span className="font-bold text-[var(--text)]">{fmt(listing.askingPriceCents)}</span>
            {listing.status === "sold" && listing.soldPriceCents != null && <> · {t("sell.soldFor")} <span className="font-bold text-[var(--text)]">{fmt(listing.soldPriceCents)}</span>{listing.soldPlatform ? ` · ${platformName(listing.soldPlatform)}` : ""}</>}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusChip}`}>{t(`sell.status.${listing.status}`)}</span>
      </div>

      <div className="mt-4 grid gap-2">
        {listing.channels.map((c) => <ChannelRow key={c.id} channel={c} />)}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={btnPrimary} onClick={onOpenInbox}><MessagesSquare className="h-4 w-4" aria-hidden /> {t("sell.inbox")}</button>
        {listing.status !== "sold" && listing.status !== "ended" && (
          <>
            <label className="sr-only" htmlFor={`sold-price-${listing.id}`}>{t("sell.soldPrice")}</label>
            <input id={`sold-price-${listing.id}`} inputMode="decimal" className={`${inputCls} w-28`} placeholder={t("sell.soldPrice")} value={soldPrice} onChange={(e) => setSoldPrice(e.target.value)} />
            <label className="sr-only" htmlFor={`sold-platform-${listing.id}`}>{t("sell.soldPlatform")}</label>
            <select id={`sold-platform-${listing.id}`} className={inputCls} value={soldPlatform} onChange={(e) => setSoldPlatform(e.target.value)}>
              {SELL_PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" className={btnGhost} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: "sold" })}><Check className="h-4 w-4" aria-hidden /> {t("sell.markSold")}</button>
            <button type="button" className={btnGhost} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: "ended" })}>{t("sell.endListing")}</button>
          </>
        )}
        {listing.status === "ended" && <button type="button" className={btnGhost} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: "live" })}>{t("sell.relist")}</button>}
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[var(--danger)]" disabled={del.isPending} onClick={() => del.mutate()} aria-label={`${t("sell.delete")}: ${listing.title}`}><Trash2 className="h-4 w-4" aria-hidden /> {t("sell.delete")}</button>
      </div>
      {note && <p className="mt-2 text-sm text-[var(--dim)]" role="status">{note}</p>}
    </article>
  );
}

function ChannelRow({ channel }: { channel: ListingChannel }) {
  useLang();
  const ebayConnected = useEbayConnected();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState(channel.url ?? "");
  const [status, setStatus] = useState(channel.status);
  const [views, setViews] = useState(String(channel.views));
  const [watchers, setWatchers] = useState(String(channel.watchers));
  const [inquiries, setInquiries] = useState(String(channel.inquiries));
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: async () => api.updateListingChannel({
      channelId: channel.id,
      url: url.trim() ? url.trim() : null,
      status: status as "not_listed" | "listed" | "sold",
      views: Math.max(0, Number(views) || 0),
      watchers: Math.max(0, Number(watchers) || 0),
      inquiries: Math.max(0, Number(inquiries) || 0),
    }),
    onSuccess: () => { setSaved(true); queryClient.invalidateQueries({ queryKey: ["listings"] }); },
  });
  const home = platformHome(channel.platform);
  const numField = (label: string, value: string, set: (v: string) => void, id: string) => (
    <span className="flex items-center gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-[var(--dim)]">{label}</label>
      <input id={id} inputMode="numeric" className="min-h-10 w-20 rounded-xl bg-[var(--surface)] px-2.5 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]" value={value} onChange={(e) => { set(e.target.value.replace(/[^0-9]/g, "")); setSaved(false); }} />
    </span>
  );
  return (
    <div className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display inline-flex items-center text-sm font-extrabold text-[var(--text)]"><RetailerLogo name={platformName(channel.platform)} />{platformName(channel.platform)}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${status === "listed" ? "bg-[#cdf463] text-black" : status === "sold" ? "bg-[#7cb518] text-white" : "bg-[var(--surface)] text-[var(--dim)]"}`}>{t(`sell.chanStatus.${status}`)}</span>
        <span className="ms-auto flex items-center gap-2">
          {home && <a href={home} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]">{t("sell.openPlatform")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden /></a>}
          {url.trim() && <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-full bg-[var(--text)] px-3 text-xs font-bold text-[var(--bg)]">{t("sell.viewListing")}</a>}
        </span>
      </div>
      {(() => {
        const meta = sellPlatformMeta(channel.platform);
        if (!meta) return null;
        return (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-[var(--dim)]">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${meta.kind === "live" && ebayConnected ? "bg-[#cdf463] text-black" : "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>{meta.id === "ebay" ? ebayKindLabel(ebayConnected) : t(channelKindKey(meta.kind))}</span>
            <span>{t(meta.bodyKey)}</span>
            {meta.applyUrl && <a href={meta.applyUrl} target="_blank" rel="noreferrer" className="font-bold text-[var(--text)] underline decoration-[#cdf463] underline-offset-2">{t(meta.applyKey ?? "conn.docs")}</a>}
          </p>
        );
      })()}
      <div className="mt-2.5 flex flex-wrap items-end gap-2">
        <label className="sr-only" htmlFor={`chan-url-${channel.id}`}>{t("sell.listingUrl")}</label>
        <input id={`chan-url-${channel.id}`} {...FIELDS.updateListingChannel.url} className="min-h-10 min-w-44 flex-1 rounded-xl bg-[var(--surface)] px-3 text-sm text-[var(--text)] ring-1 ring-[var(--border)]" placeholder={t("sell.listingUrlPh")} value={url} onChange={(e) => { setUrl(e.target.value); setSaved(false); }} />
        <label className="sr-only" htmlFor={`chan-status-${channel.id}`}>{t("sell.chanStatusLabel")}</label>
        <select id={`chan-status-${channel.id}`} className="min-h-10 rounded-xl bg-[var(--surface)] px-2.5 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]" value={status} onChange={(e) => { setStatus(e.target.value as ListingChannel["status"]); setSaved(false); }}>
          <option value="not_listed">{t("sell.chanStatus.not_listed")}</option>
          <option value="listed">{t("sell.chanStatus.listed")}</option>
          <option value="sold">{t("sell.chanStatus.sold")}</option>
        </select>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
        {numField(t("sell.statViews"), views, setViews, `chan-views-${channel.id}`)}
        {numField(t("sell.watchers"), watchers, setWatchers, `chan-watchers-${channel.id}`)}
        {numField(t("sell.inquiries"), inquiries, setInquiries, `chan-inq-${channel.id}`)}
        <button type="button" className="ms-auto inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--text)] px-4 text-[13px] font-bold text-[var(--bg)] transition-transform active:scale-95 disabled:opacity-50" disabled={save.isPending} onClick={() => save.mutate()}>
          {saved && !save.isPending ? <><Check className="h-4 w-4" aria-hidden /> {t("sell.saved")}</> : t("sell.saveChannel")}
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------- Connected marketplace accounts
// The honest connection board for all eight verified sell channels.
// eBay has a real OAuth flow the owner completes with their own free
// eBay developer app (credentials and tokens stay server-side; only
// a masked client id is ever shown). The other seven render from
// getConnectedAccounts with their verified status — partner-ready
// (clasify for Kleinanzeigen, Vinted Pro Integrations, Facebook
// Marketplace Partner Program, Amazon SP-API) or own-shop API
// (Etsy, Shopify, WooCommerce) — each with its exact logo, what the
// route requires, and its real contact/docs link. No row ever
// pretends to be connected.
function ConnectedAccounts() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["connected-accounts"], queryFn: () => api.getConnectedAccounts({}) });
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [ruName, setRuName] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["connected-accounts"] });
  const saveCreds = useMutation({
    mutationFn: async () => api.saveEbayCredentials({ clientId: clientId.trim(), clientSecret: clientSecret.trim(), ruName: ruName.trim() }),
    onSuccess: () => { setNote(t("conn.saved")); setClientSecret(""); refresh(); },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  const authUrl = useMutation({
    mutationFn: async () => api.getEbayAuthorizeUrl({}),
    onSuccess: (r) => {
      if (r.url) { window.open(r.url, "_blank", "noopener"); setNote(t("conn.ebayOpened")); }
      else setNote(r.note ?? t("common.error"));
    },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  const connect = useMutation({
    mutationFn: async () => api.connectEbayWithCode({ code: code.trim() }),
    onSuccess: (r) => { setNote(r.ok ? t("conn.ebayConnected") : (r.note ?? t("common.error"))); if (r.ok) { setCode(""); refresh(); } },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  const disconnect = useMutation({
    mutationFn: async () => api.removeEbayCredentials({}),
    onSuccess: () => { setNote(t("conn.disconnected")); refresh(); },
    onError: (e) => setNote(e instanceof Error ? e.message : t("common.error")),
  });
  const ebay = data.data?.accounts.find((a) => a.platform === "ebay");
  const otherAccounts = (data.data?.accounts ?? []).filter((a) => a.platform !== "ebay");
  const stateChip = (state: string) => state === "connected"
    ? <span className="rounded-full bg-[#cdf463] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("conn.state.connected")}</span>
    : state === "ready"
      ? <span className="rounded-full bg-[#fdeeda] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("conn.state.ready")}</span>
      : state === "partner_gated"
        ? <span className="rounded-full bg-[#fdeeda] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("sell.chan.partner")}</span>
        : state === "api_available"
          ? <span className="rounded-full bg-[#e3d7ff] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("conn.state.apiAvailable")}</span>
          : state === "no_api"
            ? <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]">{t("conn.state.noApi")}</span>
            : <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]">{t("conn.state.none")}</span>;
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]" aria-label={t("conn.title")}>
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><Plug className="h-5 w-5" aria-hidden /> {t("conn.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("conn.sub")}</p>
      {note && <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-bold text-[var(--text)]" role="status">{note}</p>}

      <div className="mt-4 rounded-[22px] bg-[var(--surface-2)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ChannelLogo name="eBay" />
          <span className="font-display text-base font-extrabold text-[var(--text)]">eBay</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${ebay?.state === "connected" ? "bg-[#cdf463] text-black" : "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>{ebayKindLabel(ebay?.state === "connected")}</span>
          {ebay?.clientIdMasked && <span className="text-xs font-bold text-[var(--dim)]">{t("conn.appKey")} {ebay.clientIdMasked}</span>}
          <span className="ms-auto">{ebay && stateChip(ebay.state)}</span>
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">{t("conn.ebayBody")}</p>
        {ebay?.state === "not_configured" && (
          <form className="mt-3 grid gap-2 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (clientId.trim() && clientSecret.trim() && ruName.trim()) saveCreds.mutate(); }}>
            <Field label={t("conn.clientId")}><input aria-label={t("conn.clientId")} {...FIELDS.saveEbayCredentials.clientId} className={inputCls} value={clientId} onChange={(e) => setClientId(e.target.value)} autoComplete="off" /></Field>
            <Field label={t("conn.clientSecret")}><input aria-label={t("conn.clientSecret")} {...FIELDS.saveEbayCredentials.clientSecret} type="password" className={inputCls} value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoComplete="off" /></Field>
            <Field label={t("conn.ruName")}><input aria-label={t("conn.ruName")} {...FIELDS.saveEbayCredentials.ruName} className={inputCls} value={ruName} onChange={(e) => setRuName(e.target.value)} autoComplete="off" /></Field>
            <div className="sm:col-span-3"><button type="submit" className={btnPrimary} disabled={saveCreds.isPending || !clientId.trim() || !clientSecret.trim() || !ruName.trim()}>{t("conn.saveKeys")}</button></div>
          </form>
        )}
        {ebay?.state === "ready" && (
          <div className="mt-3 grid gap-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={authUrl.isPending} onClick={() => authUrl.mutate()}>{t("conn.connectEbay")}</button>
              <button type="button" className={btnGhost} disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>{t("conn.removeKeys")}</button>
            </div>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) connect.mutate(); }}>
              <label className="sr-only" htmlFor="ebay-code">{t("conn.codePh")}</label>
              <input id="ebay-code" {...FIELDS.connectEbayWithCode.code} className={`${inputCls} min-w-0 flex-1`} placeholder={t("conn.codePh")} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
              <button type="submit" className={btnGhost} disabled={connect.isPending || !code.trim()}>{t("conn.finishConnect")}</button>
            </form>
          </div>
        )}
        {ebay?.state === "connected" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><CheckCircle2 className="h-4 w-4 text-[#7cb518]" aria-hidden /> {t("conn.ebayLive")}</span>
            <button type="button" className={btnGhost} disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>{t("conn.disconnect")}</button>
          </div>
        )}
      </div>

      {/* The other seven verified channels: each card carries the
          channel's exact logo, its honest status chip (partner-ready
          or own-shop API), what the route actually requires, and the
          real contact/docs link where one exists. None of them is
          shown as connected — approval or the seller's own shop
          credentials are the missing step, and the card says so. */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {otherAccounts.map((a) => {
          const meta = sellPlatformMeta(a.platform);
          if (!meta) return null;
          return (
            <div key={a.platform} className="rounded-[22px] bg-[var(--surface-2)] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <ChannelLogo name={meta.name} />
                <span className="font-display min-w-0 truncate text-base font-extrabold text-[var(--text)]">{meta.name}</span>
                <span className="ms-auto">{stateChip(a.state)}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t(meta.bodyKey)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={meta.home} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]">{t("conn.openSite")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden /></a>
                {meta.applyUrl && <a href={meta.applyUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--text)] px-3 text-xs font-bold text-[var(--bg)]">{t(meta.applyKey ?? "conn.docs")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden /></a>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 px-1 text-xs leading-relaxed text-[var(--dim)]">{t("conn.channelsNote")}</p>
    </section>
  );
}

// ---------------------------------------------------------- Together section
function TogetherView({ ask }: { ask: (text: string) => void }) {
  useLang();
  const [sub, setSub] = useState("lists");
  const togetherTabs = [
    { id: "lists", label: t("together.tab.lists"), icon: <ListChecks className="h-3.5 w-3.5" aria-hidden /> },
    { id: "groups", label: t("together.tab.groups"), icon: <Users className="h-3.5 w-3.5" aria-hidden /> },
    { id: "household", label: t("together.tab.household"), icon: <Home className="h-3.5 w-3.5" aria-hidden /> },
    { id: "gifts", label: t("together.tab.gifts"), icon: <Gift className="h-3.5 w-3.5" aria-hidden /> },
  ];
  return (
    <div className="grid gap-3">
      <SectionHero
        badge={t("sec.together")}
        title={t("feat.together.t")}
        sub={t("feat.together.c")}
        gradient="bg-gradient-to-br from-[#ffb59d] via-[#e3d7ff] to-[#e3d7ff]"
        darkText
        icon={<Users className="h-6 w-6" aria-hidden />}
        ask={ask}
      />
      <SubTabs value={sub} onChange={setSub} activeCls="bg-[#ff9d87] text-black" tabs={togetherTabs} />
      {sub === "lists" && <ListsView />}
      {sub === "groups" && <GroupBuysSection />}
      {sub === "household" && <HouseholdPanel />}
      {sub === "gifts" && <GiftPlanner ask={ask} />}
    </div>
  );
}

function HouseholdPanel() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["household"], queryFn: () => api.getHousehold({}) });
  const [members, setMembers] = useState<{ name: string; role: string }[] | null>(null);
  const list = members ?? data.data?.members ?? [];
  const save = useMutation({ mutationFn: async () => api.saveHousehold({ members: list.filter((m) => m.name.trim()) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["household"] }) });
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Users className="h-5 w-5" aria-hidden /> {t("house.title")}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("house.body")}</p>
      <div className="mt-3 grid gap-2">
        {list.length === 0 && <p className="text-sm text-[var(--dim)]">{t("house.empty")}</p>}
        {list.map((m, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor={`house-name-${i}`}>{t("house.name")}</label>
            <input id={`house-name-${i}`} className={`${inputCls} min-w-0 flex-1`} placeholder={t("house.name")} value={m.name} onChange={(e) => setMembers(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <label className="sr-only" htmlFor={`house-role-${i}`}>{t("house.role")}</label>
            <input id={`house-role-${i}`} className={`${inputCls} min-w-0 flex-1`} placeholder={t("house.role")} value={m.role} onChange={(e) => setMembers(list.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
            <button type="button" className="inline-flex min-h-11 items-center text-xs font-bold text-[var(--danger)]" onClick={() => setMembers(list.filter((_, j) => j !== i))} aria-label={`${t("loy.delete")}: ${m.name}`}>{t("loy.delete")}</button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => setMembers([...list, { name: "", role: "member" }])}><Plus className="h-4 w-4" aria-hidden /> {t("house.add")}</button>
        <button type="button" className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate()}>{t("house.save")}</button>
      </div>
      {save.isSuccess && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{t("profile.saved")}</p>}
    </section>
  );
}

function GiftPlanner({ ask }: { ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["gift-plans"], queryFn: () => api.listGiftPlans({}) });
  const [person, setPerson] = useState(""); const [occasion, setOccasion] = useState(""); const [date, setDate] = useState("");
  const [budget, setBudget] = useState(""); const [idea, setIdea] = useState("");
  const [pErr, setPErr] = useState<string | null>(null);
  const save = useMutation({ mutationFn: async () => api.saveGiftPlan({ person: person.trim(), occasion: occasion.trim(), date, ...(budget.trim() && parseEurToCents(budget) != null ? { budgetCents: parseEurToCents(budget)! } : {}), ...(idea.trim() ? { idea: idea.trim() } : {}) }), onSuccess: () => { setPerson(""); setOccasion(""); queryClient.invalidateQueries({ queryKey: ["gift-plans"] }); } });
  const del = useMutation({ mutationFn: async (id: number) => api.deleteGiftPlan({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gift-plans"] }) });
  return (
    <section className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Gift className="h-5 w-5" aria-hidden /> {t("gifts.title")}</h3>
      <div className="mt-3 grid gap-2">
        {(data.data?.plans ?? []).map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-[var(--surface-2)] p-3.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-[var(--text)]">{g.person} · {g.occasion} · {fmtDate(g.date)}</span>
              <span className="block text-xs text-[var(--dim)]">{g.budgetCents != null ? fmt(g.budgetCents) : ""}{g.idea ? ` · ${g.idea}` : ""}</span>
            </span>
            <button type="button" className={btnGhost} onClick={() => ask(`${g.idea || g.occasion} gift for ${g.person}${g.budgetCents != null ? ` under ${Math.round(g.budgetCents / 100)}` : ""}`)}><Search className="h-4 w-4" aria-hidden /> {t("gifts.find")}</button>
            <button type="button" className="inline-flex min-h-9 items-center text-xs font-bold text-[var(--danger)]" onClick={() => del.mutate(g.id)} aria-label={`${t("gifts.delete")}: ${g.person}`}>{t("gifts.delete")}</button>
          </div>
        ))}
        {(data.data?.plans ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("gifts.empty")}</p>}
      </div>
      <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!person.trim() || !occasion.trim() || !date) { setPErr(t("gifts.empty")); return; } setPErr(null); save.mutate(); }}>
        <Field label={t("gifts.person")}><input aria-label={t("gifts.person")} {...FIELDS.saveGiftPlan.person} className={inputCls} value={person} onChange={(e) => setPerson(e.target.value)} /></Field>
        <Field label={t("gifts.occasion")}><input aria-label={t("gifts.occasion")} {...FIELDS.saveGiftPlan.occasion} className={inputCls} value={occasion} onChange={(e) => setOccasion(e.target.value)} /></Field>
        <Field label={t("gifts.date")}><input aria-label={t("gifts.date")} type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={t("gifts.budget")}><input aria-label={t("gifts.budget")} inputMode="decimal" className={inputCls} value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
        <Field label={t("gifts.idea")}><input aria-label={t("gifts.idea")} className={inputCls} value={idea} onChange={(e) => setIdea(e.target.value)} /></Field>
        <FormError message={pErr} />
                <div className="flex items-end"><button type="submit" className={btnPrimary} disabled={save.isPending}>{t("gifts.save")}</button></div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------- Notifications centre
function NotificationsBell({ go }: { go: (t: Tab) => void }) {
  useLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Portal + viewport-clamped fixed positioning, same as the language
  // picker: the panel always lands fully on screen, LTR and RTL.
  const panelStyle = useAnchoredPanel(open, btnRef, 340);
  usePopoverDismiss(open, () => setOpen(false), [rootRef, panelRef]);
  const ownedQ = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const remQ = useQuery({ queryKey: ["reminders"], queryFn: () => api.listReminders({}) });
  const loyalty = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  const soon60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  const soon7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const soon2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  // Every alert carries its own icon, colour and a second line of
  // context (what it cost → what it costs now, or the exact date
  // and days left), so the bell reads as information, not noise.
  const items: { icon: ReactNode; tint: string; text: string; sub: string; tab: Tab }[] = [];
  for (const o of ownedQ.data?.items ?? []) {
    if (o.protectionStatus === "drop_found" && o.protectionBestCents != null) items.push({ icon: <TrendingDown className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#cdf463] text-black", text: t("notif.drop", { name: o.name, amount: fmt(o.pricePaidCents - o.protectionBestCents) }), sub: `${fmt(o.pricePaidCents)} → ${fmt(o.protectionBestCents)}${o.protectionRetailer ? ` · ${o.protectionRetailer}` : ""}`, tab: "library" });
    if (o.warrantyEndDate && o.warrantyEndDate >= todayStr() && o.warrantyEndDate <= soon60) items.push({ icon: <ShieldCheck className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#fde8cf] text-[#9a6206]", text: t("notif.warranty", { name: o.name, date: fmtDate(o.warrantyEndDate) }), sub: dueLabel(o.warrantyEndDate), tab: "library" });
    if (o.returnBy && o.orderStatus !== "returned" && o.returnBy >= todayStr() && o.returnBy <= soon7) items.push({ icon: <RotateCcw className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#ffb59d] text-[#171321]", text: t("notif.return", { name: o.name, date: fmtDate(o.returnBy) }), sub: dueLabel(o.returnBy), tab: "library" });
    if (o.deliveryEta && o.orderStatus !== "delivered" && o.orderStatus !== "returned" && o.deliveryEta >= todayStr() && o.deliveryEta <= soon2) items.push({ icon: <Truck className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#e3d7ff] text-[#171321]", text: t("notif.eta", { name: o.name, date: fmtDate(o.deliveryEta) }), sub: dueLabel(o.deliveryEta), tab: "library" });
  }
  const wishHits = (wishQ.data?.items ?? []).filter((w) => w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents);
  for (const w of wishHits) items.push({ icon: <Heart className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#ff9d87] text-[#171321]", text: t("notif.wishTarget", { name: w.name, amount: fmt(w.currentPriceCents) }), sub: w.retailer ?? catLabel(w.category), tab: "deals" });
  for (const g of loyalty.data?.giftCards ?? []) if (g.expiryDate && g.expiryDate >= todayStr() && g.expiryDate <= soon60) items.push({ icon: <Ticket className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#ffe9a8] text-[#171321]", text: t("notif.expiry", { name: g.store, date: fmtDate(g.expiryDate) }), sub: `${fmt(g.balanceCents)} · ${dueLabel(g.expiryDate)}`, tab: "library" });
  // Autopilot files a reminder row for the same target hit the wishlist
  // alert above already reports ("{name} hit your target price"), so
  // the bell showed every price hit twice (full-site test, 9 Dec 2026).
  // A reminder whose title names an at-target wishlist item is the
  // duplicate — skip it here; the reminder itself still lives in Own.
  const hitNames = wishHits.map((w) => w.name.trim().toLowerCase()).filter((n) => n.length >= 3);
  for (const r of remQ.data?.reminders ?? []) {
    if (r.done || r.dueDate > new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)) continue;
    if (hitNames.some((n) => r.title.toLowerCase().includes(n))) continue;
    items.push({ icon: <Bell className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#e3d7ff] text-[#171321]", text: t("notif.reminder", { title: r.title, date: fmtDate(r.dueDate) }), sub: dueLabel(r.dueDate), tab: "library" });
  }
  const unread = (threads.data?.threads ?? []).reduce((n, th) => n + th.unreadCount, 0);
  if (unread > 0) items.push({ icon: <MessagesSquare className="h-4.5 w-4.5" aria-hidden />, tint: "bg-[#ff9d87] text-[#171321]", text: t("notif.unread", { n: String(unread) }), sub: t("msg.sub"), tab: "messages" });
  return (
    <div className="relative" ref={rootRef}>
      <button ref={btnRef} type="button" onClick={() => setOpen((v) => !v)} aria-label={t("notif.title")} aria-expanded={open} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[var(--header-chip)] text-[var(--header-text)] transition-transform active:scale-95">
        <Bell className="h-5 w-5" aria-hidden />
        {items.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-black text-white">{items.length}</span>}
      </button>
      {open && panelStyle && createPortal(
        <div ref={panelRef} style={panelStyle} className="max-h-[calc(100dvh-120px)] overflow-y-auto rounded-[24px] bg-[var(--surface)] p-3 text-[var(--text)] shadow-2xl ring-1 ring-[var(--border)]">
          <p className="px-1 pb-2 font-display text-base font-extrabold">{t("notif.title")}</p>
          {items.length === 0 ? <p className="px-1 pb-1 text-sm text-[var(--dim)]">{t("notif.empty")}</p> : (
            <div className="grid max-h-[50vh] gap-1 overflow-y-auto">
              {items.slice(0, 12).map((it, i) => (
                <button key={i} type="button" className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5 text-left transition-transform active:scale-[0.99]" onClick={() => { setOpen(false); go(it.tab); }}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm ${it.tint}`}>{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-snug text-[var(--text)]">{it.text}</span>
                    {it.sub && <span className="block truncate text-xs font-medium text-[var(--dim)]">{it.sub}</span>}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
                </button>
              ))}
            </div>
          )}
        </div>, document.body)}
    </div>
  );
}

// ---------------------------------------------------------- Roadmap (private, owner only)
const ROADMAP: { phase: string; phaseDe: string; target: string; targetDe: string; items: [string, string][] }[] = [
  { phase: "Phase 0 — Name, domain, business, legal", phaseDe: "Phase 0 — Name, Domain, Gewerbe, Recht", target: "Final name cleared (EUIPO/TMview), domain bought, business registered", targetDe: "Finaler Name geprüft (EUIPO/TMview), Domain gekauft, Gewerbe angemeldet", items: [["Pick the final name (Baskento is the leading candidate) and run a formal EUIPO/TMview clearance search", "Finalen Namen wählen (Baskento ist der Top-Kandidat) und formale EUIPO/TMview-Recherche machen"], ["Buy the domain (.com + .de) and set up business email", "Domain kaufen (.com + .de) und Geschäfts-E-Mail einrichten"], ["Register the business (Gewerbe), tax number, imprint + privacy policy", "Gewerbe anmelden, Steuernummer, Impressum + Datenschutzerklärung"], ["Trademark filing once the name is cleared", "Markenanmeldung, sobald der Name freigegeben ist"]] },
  { phase: "Phase 1 — Launch the MVP + 100 testers", phaseDe: "Phase 1 — MVP starten + 100 Tester", target: "100 testers, 30 weekly active, first € saved stories", targetDe: "100 Tester, 30 wöchentlich aktiv, erste Spar-Erfolgsgeschichten", items: [["Move Owlget to your own domain/hosting", "Owlget auf eigene Domain/Hosting umziehen"], ["Recruit 100 testers (friends, family, communities)", "100 Tester gewinnen (Freunde, Familie, Communities)"], ["Collect 10 real 'Owlget saved me €X' stories with screenshots", "10 echte „Owlget hat mir X € gespart“-Geschichten mit Screenshots sammeln"], ["Fix the top 10 tester complaints", "Die 10 wichtigsten Tester-Beschwerden beheben"]] },
  { phase: "Phase 2 — Affiliate + eBay APIs, first revenue", phaseDe: "Phase 2 — Affiliate + eBay APIs, erste Einnahmen", target: "€500/month affiliate revenue, eBay messaging live", targetDe: "500 €/Monat Affiliate-Einnahmen, eBay-Nachrichten live", items: [["Join Awin + retailer programs (OTTO, Conrad, MediaMarkt/Saturn networks)", "Awin + Händlerprogramme beitreten (OTTO, Conrad, MediaMarkt/Saturn-Netzwerke)"], ["Amazon Associates: reach 10 qualifying sales in 30 days to unlock the Product API", "Amazon Associates: 10 qualifizierende Verkäufe in 30 Tagen für die Product API"], ["eBay developer app: user-connected accounts for real seller messaging", "eBay-Developer-App: Nutzerkonten verbinden für echte Verkäufer-Nachrichten"], ["Receipt email forwarding address live", "Weiterleitungs-Adresse für Rechnungen live"]] },
  { phase: "Phase 3 — Retention, Premium, Stripe", phaseDe: "Phase 3 — Bindung, Premium, Stripe", target: "1,000 users, 100 paying (€499/mo), churn < 8%", targetDe: "1.000 Nutzer, 100 zahlende (499 €/Monat), Churn < 8 %", items: [["Stripe billing for Premium €4.99/month", "Stripe-Abrechnung für Premium 4,99 €/Monat"], ["Weekly savings digest + price-drop push/email alerts", "Wöchentlicher Spar-Report + Preisalarm per Push/E-Mail"], ["Referral program: invite friends, both save", "Empfehlungsprogramm: Freunde einladen, beide sparen"], ["Owlget Card partner talks start (licensed banking partner)", "Gespräche mit Karten-Partner starten (lizenzierter Bankpartner)"]] },
  { phase: "Phase 4 — Growth: content, referrals, partnerships", phaseDe: "Phase 4 — Wachstum: Content, Empfehlungen, Partnerschaften", target: "10,000 users, 1,000 paying (€4,990/mo)", targetDe: "10.000 Nutzer, 1.000 zahlende (4.990 €/Monat)", items: [["Short-form video: 'Owlget haggled €X for me' series", "Kurzvideos: Serie „Owlget hat X € für mich verhandelt“"], ["Retailer partnerships: 3 direct deals with group-buy offers", "Händler-Partnerschaften: 3 Direkt-Deals mit Gruppenkauf-Angeboten"], ["Browser extension: price check on any shop page", "Browser-Erweiterung: Preischeck auf jeder Shop-Seite"], ["Press + product launches (Product Hunt etc.)", "Presse + Launches (Product Hunt etc.)"]] },
  { phase: "Phase 5 — Scale: countries, card, team", phaseDe: "Phase 5 — Skalieren: Länder, Karte, Team", target: "50,000 users, 5,000 paying (€24,950/mo ≈ €300k/yr)", targetDe: "50.000 Nutzer, 5.000 zahlende (24.950 €/Monat ≈ 300 Tsd. €/Jahr)", items: [["Launch AT/CH + NL with local retailers and currencies", "Start in AT/CH + NL mit lokalen Händlern und Währungen"], ["Owlget Card live with banking partner", "Owlget Card live mit Bankpartner"], ["First hires: support + partnerships", "Erste Mitarbeiter: Support + Partnerschaften"], ["Native iOS/Android apps", "Native iOS/Android Apps"]] },
  { phase: "Phase 6 — Raise or exit", phaseDe: "Phase 6 — Finanzierung oder Exit", target: "20,000 paying users ≈ €1.2M/yr Premium alone — raise a seed round or sell", targetDe: "20.000 zahlende Nutzer ≈ 1,2 Mio. €/Jahr nur Premium — Seed-Runde oder Verkauf", items: [["Prepare metrics pack: growth, retention, revenue per user", "Kennzahlen-Paket vorbereiten: Wachstum, Bindung, Umsatz pro Nutzer"], ["Choose: raise seed to scale Europe, or run profitably, or sell", "Entscheiden: Seed für Europa-Skalierung, profitabel weiterführen oder verkaufen"], ["Keep the loop: find cheaper → negotiate → protect → own", "Die Schleife behalten: günstiger finden → verhandeln → schützen → besitzen"]] },
];

function RoadmapView() {
  const lang = useLang();
  const de = lang === "de";
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["roadmap"], queryFn: () => api.getRoadmapState({}) });
  const checked = new Set(state.data?.checked ?? []);
  const total = ROADMAP.reduce((n, ph) => n + ph.items.length, 0);
  const toggle = (id: string) => {
    const next = new Set(checked); if (next.has(id)) next.delete(id); else next.add(id);
    void api.saveRoadmapState({ checked: [...next] }).then(() => queryClient.invalidateQueries({ queryKey: ["roadmap"] })).catch(() => undefined);
  };
  return (
    <div className="grid gap-4">
      <section className="hero-surface relative overflow-hidden rounded-[28px] p-5 text-[var(--hero-text)] shadow-[var(--shadow-card)]">
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative">
        <h3 className="font-display text-xl font-extrabold">{t("road.title")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--hero-sub)]">{t("road.intro")}</p>
        <p className="mt-3 font-display text-lg font-black text-[var(--accent)]">{t("road.math")}</p>
        <p className="mt-1 text-sm text-[var(--hero-sub)]">{t("road.progress", { done: String(checked.size), total: String(total) })}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--header-chip)]" role="progressbar" aria-valuenow={checked.size} aria-valuemin={0} aria-valuemax={total}><div className="h-full rounded-full bg-[#cdf463]" style={{ width: `${total ? (checked.size / total) * 100 : 0}%` }} /></div>
        </div>
      </section>
      {ROADMAP.map((ph, pi) => (
        <section key={pi} className="rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
          <h4 className="font-display flex items-center gap-3 text-base font-extrabold text-[var(--text)]"><span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-black text-black shadow-sm" style={{ backgroundColor: HERO_PASTELS[pi % HERO_PASTELS.length] }}>{pi}</span>{de ? ph.phaseDe : ph.phase}</h4>
          <p className="mt-0.5 text-sm font-bold text-[#7cb518]">{t("road.target")}: {de ? ph.targetDe : ph.target}</p>
          <div className="mt-2 grid gap-1">
            {ph.items.map((item, ii) => {
              const id = `p${pi}i${ii}`;
              const on = checked.has(id);
              return (
                <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-3 py-2">
                  <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#7cb518]" checked={on} onChange={() => toggle(id)} aria-label={de ? item[1] : item[0]} />
                  <span className={`text-sm ${on ? "text-[var(--dim)] line-through" : "text-[var(--text)]"}`}>{de ? item[1] : item[0]}</span>
                </label>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const lang = useLang();
  const [tab, setTab] = useState<Tab>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoPage, setInfoPage] = useState<InfoPage>("about");
  const [seed, setSeed] = useState<{ text: string; nonce: number }>({ text: "", nonce: 0 });
  // Consent & storage choice: shown on first visit, reopenable any
  // time from the footer's "Privacy choices" link. `consentHidden`
  // only covers the detour to read the Privacy policy first.
  const [consent, setConsent] = useState<ConsentChoice>(() => readConsent());
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentHidden, setConsentHidden] = useState(false);
  // The first-visit notice must NEVER cover the hero: on the home
  // page it stays unmounted until the visitor has scrolled past the
  // first screen (the hero fold); on any other page, and whenever it
  // is reopened from the footer, it shows immediately.
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    if (pastHero) return;
    const onScroll = () => { if (window.scrollY > window.innerHeight * 0.85) setPastHero(true); };
    // Wheel / touch-drag are the visitor's own scroll gestures: they
    // count as "leaving the hero" even on browsers whose compositor
    // delays or swallows the scroll event itself.
    const onGesture = () => setPastHero(true);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onGesture, { passive: true });
    window.addEventListener("touchmove", onGesture, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onGesture);
      window.removeEventListener("touchmove", onGesture);
    };
  }, [pastHero]);
  const chooseConsent = (optional: boolean) => {
    saveConsentChoice(optional);
    setConsent({ decided: true, optional });
    setConsentOpen(false);
    setConsentHidden(false);
  };
  const dash = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.getDashboard({}),
  });
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });
  const fxQuery = useQuery({ queryKey: ["fx-rates"], queryFn: () => api.getFxRates({}), staleTime: 12 * 3600 * 1000 });
  useEffect(() => { if (fxQuery.data) setFxRates(fxQuery.data.rates, fxQuery.data.date); }, [fxQuery.data]);
  const profileQuery = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile({}) });
  // Instant hydration: warm every personal-data cache on app open so
  // switching sections never waits on the network, and run one
  // quota-bounded Autopilot refresh per session (stale wishlist
  // prices + price-protection checks) when Autopilot is on.
  const hydratedOnce = useRef(false);
  useEffect(() => {
    if (hydratedOnce.current) return;
    hydratedOnce.current = true;
    void queryClient.prefetchQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({ limit: 30 }) });
    void queryClient.prefetchQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
    void queryClient.prefetchQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
    void queryClient.prefetchQuery({ queryKey: ["lists"], queryFn: () => api.listSharedLists({}) });
    void queryClient.prefetchQuery({ queryKey: ["reminders"], queryFn: () => api.listReminders({}) });
    void queryClient.prefetchQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
    void queryClient.prefetchQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
    void queryClient.prefetchQuery({ queryKey: ["group-buys"], queryFn: () => api.listGroupBuys({}) });
    void api
      .autopilotRefresh({})
      .then((r) => { if (r.ran && (r.wishlistChecked > 0 || r.protectionChecked > 0)) queryClient.invalidateQueries(); })
      .catch(() => {});
    // Misprice cleanup is automatic: the server also purges on every
    // deals/wishlist read, and this silent on-open pass rewrites any
    // stored misprices for good — no manual "clean up" tap needed.
    void api
      .purgeImplausiblePrices({})
      .then((r) => { if (r.offersRemoved > 0 || r.wishlistCleared > 0) queryClient.invalidateQueries(); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [profile, setProfile] = useState<Profile>(() => {
    try {
      const saved = window.localStorage.getItem("modo-theme");
      return { ...DEFAULT_PROFILE, theme: saved === "light" ? "light" : "dark" };
    } catch { return DEFAULT_PROFILE; }
  });
  useEffect(() => {
    if (profileQuery.data?.profile) setProfile(profileQuery.data.profile);
  }, [profileQuery.data]);
  // Language: profile is the durable source; localStorage gives an
  // instant first paint. Browser language is the first-run default.
  const profileLangApplied = useRef(false);
  useEffect(() => {
    if (profileQuery.data?.profile && !profileLangApplied.current) {
      profileLangApplied.current = true;
      const pl = langFromLocale(profileQuery.data.profile.language);
      setLang(pl);
      setCurrency(profileQuery.data.profile.currency || "EUR");
    }
  }, [profileQuery.data]);
  useEffect(() => { initLang(); }, []);
  useEffect(() => { installErrorCapture(); }, []);
  function changeLanguage(next: typeof lang) {
    setLang(next);
    persistProfile({ ...profile, language: localeOf(next) });
  }
  const theme = profile.theme;
  useEffect(() => {
    try { window.localStorage.setItem("modo-theme", theme); } catch { /* private mode */ }
    // Mirror the theme onto <html> as well as the app root div:
    // portalled surfaces (the site-tour dialog) render outside the
    // app div, and they must inherit the same theme tokens instead of
    // falling back to the :root (dark) defaults.
    try { document.documentElement.dataset.theme = theme; } catch { /* no document */ }
  }, [theme]);

  function persistProfile(next: Profile) {
    setProfile(next);
    setCurrency(next.currency || "EUR");
    try { window.localStorage.setItem("modo-country", next.country || ""); window.localStorage.setItem("modo-currency", next.currency || "EUR"); } catch { /* private mode */ }
    void api.updateProfile(next).then(() => queryClient.invalidateQueries({ queryKey: ["profile"] })).catch(() => {});
  }
  function changeCountry(code: string) {
    const c = countryOf(code);
    if (!c) { persistProfile({ ...profile, country: code }); return; }
    // Country sets currency + suggests its language (the user can
    // override both afterwards); deal search follows the country too.
    persistProfile({ ...profile, country: code, currency: c.currency, language: localeOf(c.lang) });
    setLang(c.lang);
  }
  function toggleTheme() {
    persistProfile({ ...profile, theme: theme === "dark" ? "light" : "dark" });
  }

  // Navigation must land at the TOP of the new page with its heading
  // visible. Scrolling inside the click handler is too early — React has
  // not swapped the page yet, and the browser can drag the view back to
  // the clicked footer link. So: scroll after the render commits (double
  // rAF + a timeout backstop), then move focus to the page heading.
  const mainRef = useRef<HTMLElement | null>(null);
  const navMounted = useRef(false);
  function scrollToPageTop() {
    // Belt and braces: the window, the document scroller, and every
    // scrollable ancestor of <main> (scrollIntoView walks them all) —
    // whichever one actually scrolls this page ends up at the top.
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const se = document.scrollingElement;
    if (se && se.scrollTop !== 0) se.scrollTop = 0;
    mainRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }
  useEffect(() => {
    if (!navMounted.current) {
      navMounted.current = true;
      return;
    }
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        scrollToPageTop();
        const heading = mainRef.current?.querySelector<HTMLElement>("h1, h2");
        if (heading) {
          if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      });
    });
    const timer = window.setTimeout(scrollToPageTop, 90);
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [tab, infoPage]);

  function go(t: Tab) {
    const samePage = t === tab;
    setTab(t);
    setMenuOpen(false);
    if (samePage) {
      // State won't change, so the effect above won't run — scroll now,
      // after this tap's render settles.
      requestAnimationFrame(() => requestAnimationFrame(scrollToPageTop));
    }
  }

  // Social sign-in return: the provider redirects back with the token in
  // the URL fragment (state = "modo-<provider>"). Exchange it for a Owlget
  // session, then scrub the fragment from the address bar.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes("token")) return;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const state = params.get("state") ?? "";
    const providerRaw = state.startsWith("modo-") ? state.slice(5) : "";
    const provider: "google" | "facebook" | "apple" | null =
      providerRaw === "google" || providerRaw === "facebook" || providerRaw === "apple" ? providerRaw : null;
    const token = provider === "facebook" ? params.get("access_token") : params.get("id_token");
    if (!provider || !token) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    void api
      .signInWithOAuthToken({ provider, token })
      .then((res) => {
        if (res.ok && res.token) {
          try { window.localStorage.setItem("modo-session", res.token); } catch { /* private mode */ }
          queryClient.invalidateQueries({ queryKey: ["account"] });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function goInfo(p: InfoPage) {
    setInfoPage(p);
    go("info");
  }
  function ask(text: string) {
    if (text.trim()) setSeed((s) => ({ text, nonce: s.nonce + 1 }));
    go("chat");
  }

  const footerCols: { title: string; links: { label: string; action: () => void }[] }[] = [
    {
      title: t("prof.home"),
      links: [
        { label: t("footer.profile"), action: () => go("profile") },
        { label: t("footer.signin"), action: () => go("profile") },
        ...(accessQ.data?.signedIn && accessQ.data?.isOwner ? [{ label: t("admin.title"), action: () => go("admin") }] : []),
        { label: t("premium.title"), action: () => go("premium") },
      ],
    },
    {
      title: t("footer.product"),
      links: [
        { label: t("sec.shop"), action: () => go("deals") },
        { label: t("shop.tab.hub"), action: () => go("messages") },
        { label: t("nav.chat"), action: () => ask("") },
        { label: t("sec.own"), action: () => go("library") },
        { label: t("sec.sell"), action: () => go("sell") },
        { label: t("sec.together"), action: () => go("lists") },
      ],
    },
    {
      title: t("footer.company"),
      links: [
        { label: t("footer.about"), action: () => goInfo("about") },
        { label: t("footer.careers"), action: () => goInfo("careers") },
        { label: t("footer.contact"), action: () => goInfo("contact") },
      ],
    },
    {
      title: t("footer.resources"),
      links: [
        { label: t("footer.help"), action: () => goInfo("help") },
        { label: t("info.trust.title"), action: () => goInfo("trust") },
        { label: t("footer.privacy"), action: () => goInfo("privacy") },
        { label: t("consent.choices"), action: () => { setConsentHidden(false); setConsentOpen(true); } },
        { label: t("footer.terms"), action: () => goInfo("terms") },
        { label: t("footer.affiliate"), action: () => goInfo("affiliate") },
        { label: t("footer.imprint"), action: () => goInfo("imprint") },
        { label: t("footer.status"), action: () => goInfo("status") },
      ],
    },
  ];
  const voicePrefs: VoicePrefs = { voiceOn: profile.voiceOn, voiceRate: profile.voiceRate };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]" data-theme={theme} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <SafeAreaTopScrim backgroundColor={theme === "dark" ? "#1d1220" : "#f6e8da"} />
      {/* One themed header on every page, home included: the dark /
          light toggle flips the header, the hero and every section
          together via the theme tokens — no per-page overrides. */}
      <header
        className="sticky top-0 z-30 bg-[var(--header-bg)] text-[var(--header-text)] shadow-[0_10px_30px_rgba(0,0,0,0.18)]"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-nowrap items-center gap-1 px-4 py-3 min-[400px]:gap-1.5 sm:gap-3 sm:px-6 lg:px-10">
          <button type="button" onClick={() => go("home")} aria-label={t("header.homeAria")} className="owlget-logo font-display flex shrink-0 items-center gap-1.5 text-[20px] leading-none min-[400px]:gap-2 min-[400px]:text-[22px] sm:text-[30px]">
            <OwlMark size={24} className="shrink-0 sm:hidden" />
            <OwlMark size={30} className="hidden shrink-0 sm:block" />
            <span>OWLGET<span className="text-[#ff7a59]">.</span></span>
          </button>
          {/* Below lg: search is a single icon button — never a wide
              bar or full-width row. Tapping it opens Ask Owlget, where
              the actual search happens. mx-auto centres it in the space
              between the logo and the right-hand cluster (bell,
              profile, menu), so it sits in the middle of the bar. The
              full pill only appears from lg up: between sm and lg the
              pill was squeezed so narrow its nowrap label spilled out
              over the neighbouring controls. */}
          <button
            type="button"
            onClick={() => ask("")}
            aria-label={t("header.searchAria")}
            title={t("header.search")}
            className="mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--header-chip)] text-[var(--header-text)] ring-1 ring-[var(--border)] transition-transform hover:opacity-85 active:scale-95 lg:hidden"
          >
            <Search className="h-5 w-5" aria-hidden />
          </button>
          {/* Desktop/web search pill — row 1 carries ONLY logo, this
              pill and the right-hand cluster (bell, theme, profile,
              menu). The section nav (Find deals / Negotiate / …) used
              to sit in this same row from 2xl up: logo + pill + five
              long nav labels + language picker + cluster is wider
              than the 1280px container at EVERY desktop width, so the
              flex row shrank the pill and its nowrap label overflowed
              on top of the nav (Omar's live report). The nav now has
              its own second row below, so nothing in this row ever
              competes with the pill: at lg it keeps ≥ ~380px, at xl
              (with the picker) ≥ ~500px — the full label
              ("Search or paste a product link", ~270px) always fits,
              never truncated, never overlapping. */}
          <button
            type="button"
            onClick={() => ask("")}
            aria-label={t("header.searchAria")}
            className="ml-1 hidden min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-[var(--header-chip)] px-4 text-left text-sm font-normal text-[var(--header-dim)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.99] lg:flex lg:max-w-xl"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden />
            {/* The full label at every width — Omar: the search pill
                never shows a shortened or cut-off label. */}
            <span className="min-w-0 whitespace-nowrap">{t("header.search")}</span>
          </button>
          {/* Header language picker only from xl up: below that the
              crowded header squeezed the search pill until its label
              truncated (full-site test, 9 Dec 2026). The picker stays
              one tap away in the menu and in the footer at lg widths. */}
          <div className="ml-auto hidden shrink-0 xl:block">
            <LanguagePicker surface="header" value={lang} onChange={changeLanguage} />
          </div>
          <NotificationsBell go={go} />
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? t("header.light") : t("header.dark")} className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--header-chip)] ring-1 ring-[var(--border)] sm:flex">
            {theme === "dark" ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
          </button>
          {/* Profile: on mobile a compact circular avatar-only button
              (44px, fully inside the viewport, one clean ring) — the
              old pill with its coral ring-2 and "Profile" text was
              wider than the space left at 390px and clipped off the
              right edge. From sm up it becomes the labelled pill. */}
          <button type="button" onClick={() => go("profile")} aria-label={t("header.profileAria")} aria-current={tab === "profile" ? "page" : undefined} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 transition-transform active:scale-95 sm:h-auto sm:w-auto sm:gap-2 sm:py-1 sm:pe-3.5 sm:ps-1 ${tab === "profile" ? "bg-[var(--header-text)] text-[var(--header-bg)] ring-transparent" : "bg-[var(--header-chip)] ring-[var(--border)]"}`}>
            <AvatarDisplay avatar={profile.avatar} avatarColor={profile.avatarColor} name={profile.name} customUrl={null} sizeCls="h-9 w-9 sm:h-10 sm:w-10" textCls="text-sm" />
            <span className="hidden text-sm font-extrabold sm:inline">{t("header.profile")}</span>
          </button>
          {/* Hamburger menu: LAST in the bar, at the far end after the
              profile button (Omar's order: logo, search in the middle,
              bell, profile, menu). Same 44px target as every other
              header button so the whole row stays aligned; in RTL the
              flex row mirrors and it lands at the far left instead. */}
          <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label={menuOpen ? t("header.closeMenu") : t("header.menu")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--header-chip)]">
            {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
        {/* Desktop section nav — its OWN row under the main bar, so
            Find deals / Negotiate / My products / Sell my stuff /
            Shop together can never overlap or squeeze the search
            pill above (the live-desktop overlap Omar reported). The
            row is full-width inside the same container, labels stay
            nowrap, and the row may wrap to a second line in long
            languages rather than ever colliding with anything. */}
        <nav aria-label={t("nav.sections")} className="hidden border-t border-[var(--border)] lg:block">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-1 px-4 pb-2.5 pt-1.5 sm:px-6 lg:px-10">
            {tabsList().slice(2, 7).map((t) => (
              <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)} className={`whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-bold transition-transform active:scale-95 ${tab === t.id ? (NAV_ACTIVE[t.id] ?? "bg-[var(--header-text)] text-[var(--header-bg)]") : "text-[var(--header-dim)] hover:text-[var(--header-text)]"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </nav>
        {menuOpen && (
          // The menu lives inside the STICKY header: without its own
          // height cap + scroll, a long menu (all sections + theme +
          // language + country) grows past the phone's screen and
          // its lower items sit unreachable under the page — the
          // mobile "menu overlaps / can't tap" failure. Capped to
          // the viewport below the bar, it scrolls internally and
          // every item stays tappable.
          <nav aria-label={t("nav.menuAria")} className="max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain border-t border-[var(--border)] bg-[var(--header-bg)] px-4 pb-5 pt-2 sm:px-6 lg:px-10">
            <ul className="mx-auto grid w-full max-w-7xl gap-1 sm:grid-cols-2">
              {tabsList().map((t) => (
                <li key={t.id}>
                  <button type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-bold ${tab === t.id ? "bg-[var(--header-text)] text-[var(--header-bg)]" : "hover:bg-[var(--header-chip)]"}`}>
                    {t.icon} {t.label}
                  </button>
                </li>
              ))}
            </ul>
            {dash.data && dash.data.totalSavedCents > 0 && (
              <p className="mx-auto mt-3 w-full max-w-7xl rounded-2xl bg-[#cdf463] px-4 py-3 text-sm font-bold text-black">
                <HandCoins className="mr-1 inline h-4 w-4" aria-hidden /> {t("header.saved", { amount: fmt(dash.data.totalSavedCents) })}
              </p>
            )}
            <div className="mx-auto mt-3 flex w-full max-w-7xl flex-wrap items-center gap-3 px-1">
              <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? t("header.light") : t("header.dark")} className="flex min-h-11 items-center gap-2 rounded-full bg-[var(--header-chip)] px-3.5 text-sm font-bold ring-1 ring-[var(--border)] transition-transform active:scale-95 sm:hidden">
                {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
                {theme === "dark" ? t("header.light") : t("header.dark")}
              </button>
              <span className="flex items-center gap-2 text-sm font-bold">
                <Globe className="h-4 w-4" aria-hidden /> {t("header.language")}
              </span>
              <div className="sm:max-w-xs sm:flex-1">
                <LanguagePicker surface="header" dropUp value={lang} onChange={changeLanguage} />
              </div>
              <span className="flex items-center gap-2 text-sm font-bold">
                <MapPin className="h-4 w-4" aria-hidden /> {t("profile.country")}
              </span>
              <div className="sm:max-w-xs sm:flex-1">
                <CountryPicker surface="header" value={profile.country || "DE"} onChange={changeCountry} />
              </div>
            </div>
          </nav>
        )}
      </header>

      {tab === "chat" ? (
        <main ref={mainRef} className="h-[calc(100dvh-68px)] scroll-mt-[76px] lg:h-[calc(100dvh-121px)] lg:scroll-mt-[129px]">
          <ChatBoundary><ChatView seed={seed} go={go} prefs={voicePrefs} onPrefs={(p) => persistProfile({ ...profile, voiceOn: p.voiceOn, voiceRate: p.voiceRate })} displayName={profile.name.trim() || "there"} avatar={profile.avatar} avatarColor={profile.avatarColor} customUrl={null} /></ChatBoundary>
        </main>
      ) : (
      <main ref={mainRef} className={tab === "home" ? "w-full scroll-mt-[76px] lg:scroll-mt-[129px]" : "mx-auto w-full max-w-7xl scroll-mt-[76px] px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-10 lg:scroll-mt-[129px]"}>
        <div key={`${tab}-${infoPage}`} className="animate-page">
          <ViewBoundary key={`${tab}-${infoPage}`}>
          {tab === "home" && <ReferenceHome go={go} ask={ask} info={goInfo} />}
          {tab === "deals" && <ShopView go={go} />}
          {tab === "wishlist" && <ShopView go={go} start="wishlist" />}
          {tab === "messages" && <MessagesView go={go} />}
          {tab === "library" && <LibraryView ask={ask} />}
          {tab === "sell" && <SellView go={go} ask={ask} />}
          {tab === "lists" && <TogetherView ask={ask} />}
          {tab === "profile" && <ProfileView profile={profile} onSaved={setProfile} go={go} ask={ask} onLanguage={(loc) => { setLang(langFromLocale(loc)); persistProfile({ ...profile, language: loc }); }} />}
          {tab === "admin" && <AdminView go={go} profile={profile} onProfile={persistProfile} />}
          {tab === "premium" && <PremiumPage go={go} />}
          {tab === "info" && <InfoView page={infoPage} go={go} ask={ask} />}
          </ViewBoundary>
        </div>
      </main>
      )}

      {/* The footer follows the theme tokens on EVERY tab, home
          included — it used to force a dark-plum palette inline on
          the home tab only, so the bottom of the homepage stayed
          dark in light mode while the rest of the page flipped. */}
      {tab !== "chat" && (
      <footer
        className="bg-[var(--footer-bg)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-10 text-[var(--footer-text)] sm:pt-12"
      >
        <Reveal>
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
          <p className="owlget-logo font-display flex items-center gap-3 text-[30px] leading-none sm:text-[36px]"><OwlMark size={34} className="shrink-0" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
          <p className="mt-3 text-[15px] font-semibold text-[var(--footer-dim)]">{t("footer.slogan")}</p>
          <div className="mt-8 grid grid-cols-2 gap-8 sm:grid-cols-4">
            {footerCols.map((col) => (
              <nav key={col.title} aria-label={t("footer.aria", { title: col.title })}>
                <h2 className="font-display text-lg font-extrabold">{col.title}</h2>
                <ul className="mt-3 grid gap-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <button type="button" onClick={l.action} className="text-[15px] text-[var(--footer-dim)] hover:text-[var(--footer-text)]">{l.label}</button>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <h2 className="font-display mt-10 text-lg font-extrabold">{t("app.get")}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StoreBadges onClick={() => goInfo("app")} heightCls="h-11" />
          </div>
          <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label={t("social.follow")}>
            {SOCIALS.map(({ name, site, href, Icon }) => (
              <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={t("social.open", { name, site })} className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--header-chip)] text-[var(--footer-text)] ring-1 ring-[var(--border)] transition hover:opacity-80 active:scale-95">
                <Icon className="h-5 w-5 shrink-0" />
              </a>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Globe className="h-4 w-4" aria-hidden /> {t("header.language")}
            </span>
            <LanguagePicker surface="header" dropUp value={lang} onChange={changeLanguage} />
          </div>
          <p className="mt-8 border-t border-[var(--border)] pt-5 text-sm text-[var(--footer-dim)]">{t("footer.tag")}</p>
        </div>
        </Reveal>
      </footer>
      )}

      {tab !== "chat" && (
        <nav aria-label={t("nav.sections")} className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-safe backdrop-blur lg:hidden">
          <div className="mx-auto grid max-w-md grid-cols-5">
            {([
              { id: "home" as Tab, label: t("nav.home"), icon: <Home className="h-5 w-5" aria-hidden />, activeCls: "text-[var(--text)]" },
              { id: "deals" as Tab, label: t("sec.shop"), icon: <Bot className="h-5 w-5" aria-hidden />, activeCls: "text-[#7cb518]" },
              { id: "chat" as Tab, label: t("nav.chat"), icon: <MessageCircle className="h-6 w-6" aria-hidden />, activeCls: "text-[var(--text)]" },
              { id: "library" as Tab, label: t("sec.own"), icon: <LibraryBig className="h-5 w-5" aria-hidden />, activeCls: "text-[#7c5cd6]" },
              { id: "profile" as Tab, label: t("header.profile"), icon: <User className="h-5 w-5" aria-hidden />, activeCls: "text-[var(--text)]" },
            ]).map((b) => (
              <button key={b.id} type="button" aria-current={tab === b.id ? "page" : undefined} onClick={() => (b.id === "chat" ? ask("") : go(b.id))} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${b.id === "chat" ? "text-[var(--text)]" : tab === b.id ? b.activeCls : "text-[var(--dim)]"}`}>
                {b.id === "chat" ? <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#cdf463] text-black shadow-lg ring-4 ring-[var(--surface)]">{b.icon}</span> : b.icon}
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}

      {((!consent.decided && !consentHidden && (pastHero || tab !== "home")) || consentOpen) && (
        <ConsentNotice
          onChoose={chooseConsent}
          onPrivacy={() => { setConsentOpen(false); setConsentHidden(true); goInfo("privacy"); }}
          status={consent.decided ? t(consent.optional ? "consent.statusOptional" : "consent.statusEssential") : undefined}
        />
      )}

    </div>
  );
}
