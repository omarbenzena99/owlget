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
Map as MapIcon,
MapPin,
LifeBuoy,
Mail,
Pause,
Pencil,
Plane,
Gift,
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
Search,
Send,
Settings,
ShieldCheck,
Smile,
SkipBack,
SkipForward,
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
VolumeX,
Wallet,
Wrench,
X,
Share2,
Download,
UserPlus
} from "lucide-react";
import headphonesImg from "./assets/headphones.webp";
import espressoImg from "./assets/espresso.webp";
import sneakersImg from "./assets/sneakers.webp";
import laptopImg from "./assets/laptop.webp";
import companionImg from "./assets/companion.webp";
import amazonLogo from "./assets/logos/amazon.svg";
import mediamarktLogo from "./assets/logos/mediamarkt.svg";
import saturnLogo from "./assets/logos/saturn.svg";
import ottoLogo from "./assets/logos/otto.svg";
import ebayLogo from "./assets/logos/ebay.svg";
import zalandoLogo from "./assets/logos/zalando.svg";
import appStoreBadge from "./assets/app-store-badge.svg";
import googlePlayBadge from "./assets/google-play-badge.png";
import { SafeAreaTopScrim, fileToBase64 } from "./lib/compat";
import { actionFields } from "./lib/fields";
import { api, type ApiResponse } from "./api";
import { LANGS, displayMajorToEurCents, eurCentsToDisplayMajor, fmtDateLoc, fmtEurOriginal, fmtMoney, getCurrency, getLang, initLang, isRtl, langFromLocale, localeOf, setCurrency, setFxRates, setLang, t, useLang, type Lang } from "./i18n";
import type { Actions } from "../server/src/actions-types";

const FIELDS = actionFields<typeof Actions>();

type Deal = ApiResponse<typeof api, "listDealRequests">["deals"][number];
type WishItem = ApiResponse<typeof api, "listWishlist">["items"][number];
type OwnedItem = ApiResponse<typeof api, "listOwned">["items"][number];
type Money = ApiResponse<typeof api, "listMoney">;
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
    mutationFn: async () => {
      const budgetCents = budget.trim() ? parseEurToCents(budget) : null;
      return api.runDealSearch({
        query: query.trim(),
        language: localeOf(getLang()),
        paymentMode: payMode,
        ...(payMode === "installments" && payTerm != null ? { termMonths: payTerm } : {}),
        ...(url.trim() ? { inputUrl: url.trim() } : {}),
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
    mutationFn: async (d: Deal) => api.addWishlistItem({ name: d.query, category: "Other", ...(d.budgetCents != null ? { targetPriceCents: d.budgetCents } : {}) }),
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
    run.mutate();
  }

  return (
    <section
      aria-label={t("deal.askAria")}
      className="relative overflow-hidden rounded-[36px] bg-[var(--deal-hero-bg)] p-6 text-[var(--hero-text)] shadow-[0_24px_60px_rgba(0,0,0,0.25)] sm:p-8"
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#cdf463]/20" />
      <div aria-hidden className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-[#ff9d87]/20" />
      <div className="relative">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#fdeeda] px-3.5 py-1.5 text-xs font-bold tracking-wide text-black">
        <Sparkles className="h-3.5 w-3.5" aria-hidden /> {t("deals.ask.badge")}
      </div>
      <h2 className="font-display mt-4 max-w-lg text-[32px] font-black leading-[0.95] tracking-tight sm:text-5xl">
        {t("deals.ask.title").split("\n").map((line, i) => (<span key={i}>{line}{i === 0 && <br />}</span>))}
      </h2>
      <p className="mt-3 max-w-md text-[15px] font-medium leading-relaxed text-[var(--hero-sub)]">
        {t("deals.ask.sub")}
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-3">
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
            <button type="button" className={btnGhost} disabled={run.isPending} onClick={() => { setQuery(lastDeal.query); if (lastDeal.budgetCents != null) setBudget(dispMajor(lastDeal.budgetCents)); }}>
              <RefreshCw className="h-4 w-4" aria-hidden /> {t("deal.retry")}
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
  { code: "TR", currency: "TRY", lang: "tr" }, { code: "AE", currency: "AED", lang: "ar" },
  { code: "SA", currency: "SAR", lang: "ar" }, { code: "EG", currency: "EGP", lang: "ar" },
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

function LoyaltyHint() {
  useLang();
  const loyalty = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const total = loyalty.data?.totalPointsValueCents ?? 0;
  if (total <= 0) return null;
  return <p className="mt-3 rounded-2xl bg-[#e3d7ff]/50 px-3 py-2 text-sm font-medium text-[var(--text)]">{t("loy.usePoints", { amount: fmt(total) })}</p>;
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
// can be saved into the coupon wallet (Loyalty & cards).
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
                  {r.retailer} · {t("coupon.checked", { when: new Date(r.checkedAt).toLocaleString(localeOf(getLang()), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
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
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const best = deal.offers[0];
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
        productName: deal.query,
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
        productName: deal.query,
        creatorName:
          queryClient.getQueryData<ApiResponse<typeof api, "getProfile">>(["profile"])?.profile?.name?.trim() || "Omar",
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
  const profilePay = queryClient.getQueryData<ApiResponse<typeof api, "getProfile">>(["profile"])?.profile;
  const [payMode, setPayMode] = useState<"cash" | "installments">(profilePay?.payMode ?? "cash");
  const [payTerm, setPayTerm] = useState<number | null>(profilePay?.payTermMonths ?? 12);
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

  return (
    <article className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
            {deal.query}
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
              ? t("deal.status.approved")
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

      {deal.offers.length > 0 && (
        <div className="mt-4"><PayToggle mode={payMode} term={payTerm} onChange={(m, tm) => { setPayMode(m); setPayTerm(tm); }} /></div>
      )}
      {displayOffers.length > 0 ? (
        <div className="mt-3 overflow-hidden rounded-[24px] bg-[var(--surface-2)] p-2">
          <table className="w-full text-sm">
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
                  className="border-t border-black/5 dark:border-white/10"
                >
                  <td className="px-3 py-2 font-medium text-[var(--text)]">
                    {offerHref(o) ? (
                      <a
                        href={offerHref(o)!}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-[var(--accent)] underline-offset-2"
                      >
                        {o.retailer}
                        {o.urlKind === "search" && <span className="ml-1.5 rounded-full bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dim)]">{t("offer.search")}</span>}
                      </a>
                    ) : (
                      o.retailer
                    )}
                    {i === 0 && (
                      <span className="ml-2 rounded-full bg-[var(--lime)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-lime)]">
                        {t("deal.cheapest")}
                      </span>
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
                      {o.stock === "in_stock" && <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--dim)]">{t("offer.inStock")}</span>}
                      {o.stock === "low" && <span className="rounded-full bg-[#fde68a] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.lowStock")}</span>}
                      {o.stock === "out" && <span className="rounded-full bg-[#fecaca] px-2 py-0.5 text-[11px] font-bold text-black">{t("offer.outStock")}</span>}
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
                      <button
                        type="button"
                        className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 text-[11px] font-bold text-[var(--text)]"
                        disabled={negotiateOffer.isPending}
                        onClick={() => negotiateOffer.mutate(o)}
                      >
                        <MessagesSquare className="h-3 w-3" aria-hidden /> {t("deals.negotiate")}
                      </button>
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

      <CouponFinder deal={deal} />

      <VerdictCard deal={deal} />

      {riskyOffers.length > 0 && (
        <div className="mt-3 rounded-[24px] bg-[#fff1f2] p-3 dark:bg-[#3f1d24]" role="alert">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><ShieldCheck className="h-4 w-4" aria-hidden /> {t("trust.riskySection")}</p>
          <ul className="mt-2 grid gap-1.5">
            {riskyOffers.map((o, i) => (
              <li key={`risky-${o.retailer}-${i}`} className="text-sm text-[var(--text)]">
                {offerHref(o) ? (<a href={offerHref(o)!} target="_blank" rel="noreferrer" className="font-semibold underline decoration-[var(--danger)] underline-offset-2">{o.retailer} — {fmt(o.totalCents)}</a>) : (<span className="font-semibold">{o.retailer} — {fmt(o.totalCents)}</span>)}
                <span className="block text-xs text-[var(--dim)]">{t("trust.risky")} {(o.trustReasons ?? []).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <PriceHistoryCard query={deal.query} />
      <LoyaltyHint />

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
        {deal.status === "report" && best && (
          <>
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setStatus.mutate("approved")}
              disabled={setStatus.isPending}
            >
              <Check className="h-4 w-4" aria-hidden /> {t("deal.approve")}
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => negotiate.mutate()}
              disabled={negotiate.isPending}
            >
              <MessagesSquare className="h-4 w-4" aria-hidden />
              {negotiate.isPending ? t("deal.drafting") : t("deal.negotiate")}
            </button>
          </>
        )}
        {deal.status !== "bought" && best && (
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
        {deal.status !== "bought" && best && (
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
      {showBuy && best && <BuyForm deal={deal} onClose={() => setShowBuy(false)} />}
    </article>
  );
}

function BuyForm({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [offerIdx, setOfferIdx] = useState(0);
  const [name, setName] = useState(deal.query);
  const [category, setCategory] = useState("Tech");
  const [purchaseDate, setPurchaseDate] = useState(todayStr());
  const [warrantyEnd, setWarrantyEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const offer = deal.offers[offerIdx] ?? deal.offers[0];

  const buy = useMutation({
    mutationFn: async () => {
      if (!offer) throw new Error(t("err.pickOffer"));
      return api.approveDealPurchase({
        dealId: deal.id,
        retailer: offer.retailer,
        priceCents: offer.priceCents,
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
          value={offerIdx}
          onChange={(e) => setOfferIdx(Number(e.target.value))}
        >
          {deal.offers.map((o, i) => (
            <option key={i} value={i}>
              {o.retailer} — {fmt(o.priceCents)}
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
          onChange={(e) => setName(e.target.value)}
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

function DealsView() {
  useLang();
  const deals = useQuery({
    queryKey: ["deals"],
    queryFn: () => api.listDealRequests({ limit: 30 }),
  });
  return (
    <div className="grid gap-4">
      <AskOwlget onDone={() => {}} />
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
      <form
        className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5"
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
          <div>
            <button type="submit" className={btnPrimary} disabled={add.isPending}>
              <Plus className="h-4 w-4" aria-hidden />
              {add.isPending ? t("wish.adding") : t("wish.add")}
            </button>
          </div>
        </div>
      </form>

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
        <div>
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
      setNotes("");
      queryClient.invalidateQueries();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("err.addProduct")),
  });

  return (
    <div className="grid gap-4">
      <SectionHero
        badge={t("sec.own")}
        title={t("feat.products.t")}
        sub={t("feat.products.c")}
        gradient="bg-gradient-to-br from-[#e3d7ff] via-[#ffd9e8] to-[#fdeeda]"
        darkText
        icon={<LibraryBig className="h-6 w-6" aria-hidden />}
        photos={[
          { src: laptopImg, alt: t("prod.laptopAlt") },
          { src: espressoImg, alt: t("prod.espressoAlt") },
          { src: headphonesImg, alt: t("prod.headphonesAlt") },
        ]}
        ask={ask}
        chips={[
          { label: t("lib.add"), icon: <Plus className="h-3.5 w-3.5" aria-hidden />, onClick: () => setShowForm(true) },
          { label: t("chat.chip3"), icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden />, onClick: () => ask(t("chat.chip3")) },
          { label: t("chat.chip6"), icon: <LibraryBig className="h-3.5 w-3.5" aria-hidden />, onClick: () => ask(t("chat.chip6")) },
        ]}
      />
      <section className="rounded-[24px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <p className="flex items-center gap-2 font-display text-base font-extrabold text-[var(--text)]"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#cdf463] text-black"><ShieldCheck className="h-5 w-5" aria-hidden /></span> {t("own.insuranceTitle")}</p>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("own.insuranceBody")}</p>
      </section>
      <div className="flex items-center justify-between gap-3">
        <p className="max-w-md text-sm text-[var(--dim)]">
          {t("lib.intro")}
        </p>
        <button
          type="button"
          className={btnPrimary}
          aria-expanded={showForm}
          onClick={() => setShowForm((s) => !s)}
        >
          <Plus className="h-4 w-4" aria-hidden /> {t("lib.add")}
        </button>
      </div>

      <div className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="font-display flex items-center gap-2 text-base font-extrabold text-[var(--text)]"><Camera className="h-5 w-5" aria-hidden /> {t("lib.scanTitle")}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">{t("lib.scanBody")}</p>
        <label className={`${btnGhost} mt-3 cursor-pointer`}>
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
        {scanMsg && <p role="status" className="mt-3 text-sm font-medium text-[var(--text)]">{scanMsg}</p>}
      </div>

      <ReceiptInbox />

      {showForm && (
        <form
          className="grid gap-3 rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5 sm:grid-cols-2"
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
        replaceRetailer: best != null ? (dealRes.deal.offers.find((o) => o.priceCents === best)?.retailer ?? null) : null,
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
    <div className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <p className="font-display flex items-center gap-2 text-base font-extrabold text-[var(--text)]"><Package className="h-5 w-5" aria-hidden /> {t("receipt.title")}</p>
      <p className="mt-1 text-sm text-[var(--dim)]">{t("receipt.body")}</p>
      <label htmlFor="receipt-text" className="sr-only">{t("receipt.title")}</label>
      <textarea
        id="receipt-text"
        {...FIELDS.parseReceiptText.text}
        className={`${inputCls} mt-3`}
        rows={4}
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
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-[17px] font-bold tracking-tight text-[var(--text)]">{item.name}</h3>
          <p className="text-xs text-[var(--dim)]">
            {catLabel(item.category)}
            {item.retailer ? ` · ${item.retailer}` : ""} · {t("lib.bought")} {fmtDate(item.purchaseDate)} ·{" "}
            {fmt(item.pricePaidCents)}
          </p>
        </div>
        {warrantyState && (
          <span
            className={
              warrantyState === "expired"
                ? "rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--dim)]"
                : warrantyState === "ending"
                  ? "rounded-full bg-[#fde8cf] px-2.5 py-1 text-xs font-bold text-[var(--amber)]"
                  : "rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]"
            }
          >
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            {warrantyState === "expired"
              ? t("lib.warrantyExpired")
              : t("lib.warrantyChip", { label: dueLabel(item.warrantyEndDate!).toLowerCase() })}
          </span>
        )}
      </div>

      <button
        type="button"
        className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-[var(--accent)]"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {t("lib.passport")}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && !editing && (
        <dl className="mt-2 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-4 text-sm sm:grid-cols-2">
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
            <dd className="text-[var(--text)]">{item.serialNumber ?? "—"}</dd>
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

      {!editing && (
        <>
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
  const [notes, setNotes] = useState(item.notes ?? "");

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
        notes: notes.trim() ? notes.trim() : null,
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

// --------------------------------------------------------------------- Money
function monthlyEquivalent(amountCents: number, cycle: string): number {
  if (cycle === "monthly") return amountCents;
  if (cycle === "yearly") return Math.round(amountCents / 12);
  return Math.round((amountCents * 52) / 12);
}

function MoneyView({ dashboard }: { dashboard?: ApiResponse<typeof api, "getDashboard"> }) {
  useLang();
  const queryClient = useQueryClient();
  const money = useQuery({ queryKey: ["money"], queryFn: () => api.listMoney({}) });
  const data: Money | undefined = money.data;

  const [budgetInput, setBudgetInput] = useState("");
  const [budgetMsg, setBudgetMsg] = useState<string | null>(null);
  const setBudget = useMutation({
    mutationFn: (cents: number | null) => api.setMonthlyBudget({ budgetCents: cents }),
    onSuccess: () => {
      setBudgetMsg(t("money.budgetSaved"));
      queryClient.invalidateQueries();
    },
    onError: (e) => setBudgetMsg(e instanceof Error ? e.message : t("money.errSave")),
  });

  const spend = dashboard?.monthSpendCents ?? 0;
  const budget = data?.monthlyBudgetCents ?? dashboard?.monthlyBudgetCents ?? null;
  const pct = budget ? Math.min(100, Math.round((spend / budget) * 100)) : 0;
  const subMonthly = data
    ? data.subscriptions
        .filter((s) => s.active)
        .reduce((sum, s) => sum + monthlyEquivalent(s.amountCents, s.cycle), 0)
    : 0;

  return (
    <div className="grid gap-4">
      <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
          <PiggyBank className="h-5 w-5 text-[var(--accent)]" aria-hidden />
          {t("money.title")}
        </h2>
        <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-2">
          <div>
            <p className="text-xs text-[var(--dim)]">{t("money.spent")}</p>
            <p className="font-display text-3xl font-extrabold text-[var(--text)]">{fmt(spend)}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--dim)]">{t("money.budget")}</p>
            <p className="font-display text-xl font-semibold text-[var(--text)]">
              {budget != null ? fmt(budget) : t("money.notSet")}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--dim)]">{t("money.subsAdd")}</p>
            <p className="font-display text-xl font-semibold text-[var(--text)]">
              {fmt(subMonthly)}<span className="text-sm font-medium text-[var(--dim)]">{t("money.perMo")}</span>
            </p>
          </div>
        </div>
        {dashboard && (
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { label: t("money.totalSaved"), value: fmt(dashboard.totalSavedCents) },
              { label: t("money.protPending"), value: fmt(dashboard.protectionPendingCents) },
              { label: t("money.protReceived"), value: fmt(dashboard.protectionReceivedCents) },
              { label: t("money.negSaved"), value: fmt(dashboard.negotiatedSavingsCents) },
              { label: t("money.resaleReceived"), value: fmt(dashboard.resaleReceivedCents) },
              { label: t("money.activeStuff"), value: t("money.activeStuffVal", { negs: String(dashboard.activeNegotiations), groups: String(dashboard.activeGroupBuys) }) },
            ].map((s, i) => (
              <div key={s.label} className={`rounded-2xl px-3 py-2.5 text-[#171321] shadow-sm ${["bg-[#e3d7ff]", "bg-[#fdeeda]", "bg-[#ffd9e8]", "bg-[#d3ecff]", "bg-[#cdf463]", "bg-[#ffe3d3]"][i % 6]}`}>
                <dd className="font-display text-lg font-extrabold">{s.value}</dd>
                <dt className="text-xs font-semibold text-[#171321]/60">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
        {budget != null && (
          <div className="mt-4">
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-2)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("money.budgetAria")}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: spend > budget ? "var(--danger)" : "var(--accent)",
                }}
              />
            </div>
            <p className="mt-1 text-xs text-[var(--dim)]">
              {spend > budget
                ? t("money.over", { amount: fmt(spend - budget) })
                : t("money.left", { amount: fmt(budget - spend) })}
            </p>
          </div>
        )}
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const cents = parseEurToCents(budgetInput);
            if (cents == null) {
              setBudgetMsg(t("money.budgetErr"));
              return;
            }
            setBudget.mutate(cents);
          }}
        >
          <div className="min-w-44 flex-1">
            <label htmlFor="budget-input" className={labelCls}>
              {t("money.setBudget")}
            </label>
            <input
              id="budget-input"
              className={inputCls}
              inputMode="decimal"
              placeholder={budget != null ? String(budget / 100) : "e.g. 1200"}
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
          </div>
          <button type="submit" className={btnPrimary} disabled={setBudget.isPending}>
            {t("money.saveBudget")}
          </button>
          {budget != null && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => setBudget.mutate(null)}
              disabled={setBudget.isPending}
            >
              {t("money.clear")}
            </button>
          )}
        </form>
        {budgetMsg && <p className="mt-2 text-sm text-[var(--dim)]">{budgetMsg}</p>}
      </section>

      <SubscriptionsPanel money={data} loading={money.isPending} />
      <ExpensesPanel money={data} loading={money.isPending} />
    </div>
  );
}

function SubscriptionsPanel({ money, loading }: { money?: Money; loading: boolean }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [cycle, setCycle] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [renewal, setRenewal] = useState(todayStr());
  const [category, setCategory] = useState("Other");
  const [error, setError] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: async () =>
      api.addSubscription({
        name: name.trim(),
        amountCents: parseEurToCents(amount) ?? 0,
        cycle,
        nextRenewalDate: renewal,
        category,
      }),
    onSuccess: () => {
      setName("");
      setAmount("");
      queryClient.invalidateQueries();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("sub.errAdd")),
  });
  const update = useMutation({
    mutationFn: (args: Parameters<typeof api.updateSubscription>[0]) =>
      api.updateSubscription(args),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteSubscription({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  return (
    <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
        <Wallet className="h-5 w-5 text-[var(--accent)]" aria-hidden />
        {t("sub.title")}
      </h2>
      {loading && <p className="mt-2 text-sm text-[var(--dim)]">{t("common.loading")}</p>}
      {money && money.subscriptions.length === 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]">
          {t("sub.empty")}
        </p>
      )}
      <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
        {money?.subscriptions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-40 flex-1">
              <p className={`font-medium ${s.active ? "text-[var(--text)]" : "text-[var(--dim)] line-through"}`}>
                {s.name}
              </p>
              <p className="text-xs text-[var(--dim)]">
                {catLabel(s.category)} · {t("sub.renews", { date: fmtDate(s.nextRenewalDate), label: dueLabel(s.nextRenewalDate).toLowerCase() })}
              </p>
            </div>
            <p className="font-display text-[17px] font-bold tracking-tight text-[var(--text)]">
              {fmt(s.amountCents)}
              <span className="text-xs font-medium text-[var(--dim)]">
                /{s.cycle === "monthly" ? t("sub.perMo") : s.cycle === "yearly" ? t("sub.perYr") : t("sub.perWk")}
              </span>
            </p>
            <button
              type="button"
              className={btnGhost}
              aria-label={t("sub.toggleAria", { action: s.active ? t("sub.pause") : t("sub.resume"), name: s.name })}
              onClick={() =>
                update.mutate({
                  id: s.id,
                  name: s.name,
                  amountCents: s.amountCents,
                  cycle: s.cycle as "weekly" | "monthly" | "yearly",
                  nextRenewalDate: s.nextRenewalDate,
                  category: s.category,
                  active: !s.active,
                })
              }
            >
              {s.active ? t("sub.pause") : t("sub.resume")}
            </button>
            <button
              type="button"
              className={btnGhost}
              aria-label={t("sub.removeAria", { name: s.name })}
              onClick={() => remove.mutate(s.id)}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 grid gap-3 border-t border-black/5 dark:border-white/10 pt-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          if (!name.trim()) {
            setError(t("sub.errName"));
            return;
          }
          if (parseEurToCents(amount) == null) {
            setError(t("sub.errAmount"));
            return;
          }
          add.mutate();
        }}
      >
        <Field label={t("sub.name")}>
          <input aria-label={t("sub.nameAria")} {...FIELDS.addSubscription.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("sub.phName")} />
        </Field>
        <Field label={t("sub.amount")}>
          <input aria-label={t("sub.amountAria")} className={inputCls} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="12.99" />
        </Field>
        <div>
          <label htmlFor="sub-cycle" className={labelCls}>
            {t("sub.cycle")}
          </label>
          <select id="sub-cycle" className={inputCls} value={cycle} onChange={(e) => setCycle(e.target.value as typeof cycle)}>
            <option value="weekly">{t("sub.cycleWeekly")}</option>
            <option value="monthly">{t("sub.cycleMonthly")}</option>
            <option value="yearly">{t("sub.cycleYearly")}</option>
          </select>
        </div>
        <Field label={t("sub.nextRenewal")}>
          <input aria-label={t("sub.renewalAria")} type="date" className={inputCls} value={renewal} onChange={(e) => setRenewal(e.target.value)} />
        </Field>
        <CategorySelect id="sub-cat" label={t("wish.category")} value={category} onChange={setCategory} />
        <div className="flex items-end">
          <button type="submit" className={btnPrimary} disabled={add.isPending}>
            <Plus className="h-4 w-4" aria-hidden /> {t("sub.add")}
          </button>
        </div>
        <div className="sm:col-span-2">
          <FormError message={error} />
        </div>
      </form>
    </section>
  );
}

function ExpensesPanel({ money, loading }: { money?: Money; loading: boolean }) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [date, setDate] = useState(todayStr());
  const [error, setError] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: async () =>
      api.addExpense({
        label: label.trim(),
        amountCents: parseEurToCents(amount) ?? 0,
        category,
        date,
      }),
    onSuccess: () => {
      setLabel("");
      setAmount("");
      queryClient.invalidateQueries();
    },
    onError: (e) => setError(e instanceof Error ? e.message : t("exp.errAdd")),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteExpense({ id }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  return (
    <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
        <HandCoins className="h-5 w-5 text-[var(--accent)]" aria-hidden />
        {t("exp.title")}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t("exp.intro")}
      </p>
      {loading && <p className="mt-2 text-sm text-[var(--dim)]">{t("common.loading")}</p>}
      {money && money.expenses.length === 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]">{t("exp.empty")}</p>
      )}
      <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
        {money?.expenses.map((e) => (
          <li key={e.id} className="flex items-center gap-3 py-2.5">
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--text)]">{e.label}</p>
              <p className="text-xs text-[var(--dim)]">
                {catLabel(e.category)} · {fmtDate(e.date)}
              </p>
            </div>
            <p className="text-sm font-semibold text-[var(--text)]">{fmt(e.amountCents)}</p>
            <button
              type="button"
              className={btnGhost}
              aria-label={t("exp.deleteAria", { label: e.label })}
              onClick={() => remove.mutate(e.id)}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 grid gap-3 border-t border-black/5 dark:border-white/10 pt-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          if (!label.trim()) {
            setError(t("exp.errWhat"));
            return;
          }
          if (parseEurToCents(amount) == null) {
            setError(t("exp.errAmount"));
            return;
          }
          add.mutate();
        }}
      >
        <Field label={t("exp.label")}>
          <input aria-label={t("exp.labelAria")} {...FIELDS.addExpense.label} className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("exp.phLabel")} />
        </Field>
        <Field label={t("exp.amount")}>
          <input aria-label={t("exp.amountAria")} className={inputCls} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="45" />
        </Field>
        <CategorySelect id="exp-cat" label={t("wish.category")} value={category} onChange={setCategory} />
        <Field label={t("exp.date")}>
          <input aria-label={t("exp.dateAria")} type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <FormError message={error} />
          <button type="submit" className={btnPrimary} disabled={add.isPending}>
            <Plus className="h-4 w-4" aria-hidden /> {t("exp.log")}
          </button>
        </div>
      </form>
    </section>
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
        className="flex flex-wrap items-end gap-2 rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5"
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
    <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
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
    <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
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
      {!compact && (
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
        </form>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------- Plan
function PlanView() {
  useLang();
  const phases = [1, 2, 3, 4, 5].map((n) => ({
    title: t(`plan.p${n}.title`),
    points: t(`plan.p${n}.points`).split("\n"),
  }));
  return (
    <div className="grid gap-4">
      <section className="relative overflow-hidden rounded-[36px] bg-[var(--plan-bg)] p-7 text-[var(--plan-text)] shadow-[0_24px_60px_rgba(23,18,33,0.25)] sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative">
        <p className="inline-flex rounded-full bg-[#FFB3C7] px-3.5 py-1.5 text-xs font-bold tracking-wide text-black">
          {t("plan.badge")}
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold leading-snug sm:text-3xl">
          {t("plan.hero")}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-80">
          {t("plan.intro")}
        </p>
        </div>
      </section>
      {phases.map((phase, i) => (
        <section
          key={phase.title}
          className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5"
        >
          <h3 className="font-display flex items-center gap-3 text-[17px] font-bold tracking-tight text-[var(--text)]">
            <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-black text-black shadow-sm" style={{ backgroundColor: HERO_PASTELS[i % HERO_PASTELS.length] }}>{i + 1}</span>
            {phase.title}
          </h3>
          <ul className="mt-2 grid gap-1.5">
            {phase.points.map((p) => (
              <li key={p} className="flex gap-2 text-sm leading-relaxed text-[var(--text)]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="rounded-[28px] bg-[var(--surface)] shadow-[0_16px_40px_rgba(23,18,33,0.06)] border border-black/[0.03] p-5">
        <h3 className="font-display text-[17px] font-bold tracking-tight text-[var(--text)]">
          {t("plan.nextTitle")}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          {t("plan.nextBody")}
        </p>
      </section>
    </div>
  );
}

// ------------------------------------------------------- Voice (one voice)
// Owlget has ONE voice — a warm, natural AI voice in the feel of
// ChatGPT's voice, generated by Gemini TTS on Omar's connected free
// Gemini key (or the optional Chirp upgrade if he ever adds it). It is
// the same voice for every reply and every language.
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
let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;
// Decoded-audio cache: bytes, not base64 strings; tiny and bounded.
const voiceAudioCache = new Map<string, { buf: Uint8Array; mime: string }>();
const VOICE_CACHE_MAX_ENTRIES = 8;
const VOICE_CACHE_MAX_BYTES = 400_000;
let speechRunId = 0;
let activeSpeechKey = "";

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
      const cacheKey = `${lang}|${rate.toFixed(2)}|${sentence}`;
      const hitEntry = voiceAudioCache.get(cacheKey);
      if (hitEntry) return hitEntry;
      try {
        const res = await api.synthesizeSpeech({ text: sentence, language: lang, rate });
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
      const cacheKey = `${lang}|${rate.toFixed(2)}|${sentence}`;
      if (!voiceAudioCache.has(cacheKey) && !preparingShown) { preparingShown = true; onPreparing?.(); }
      const entry = await fetches.get(i)!;
      if (run !== speechRunId) return;
      if (!entry) {
        // AI voice unavailable: stay silent. The server already sent
        // an honest note via onNote; never substitute another voice.
        activeSpeechKey = "";
        onDone?.();
        return;
      }
      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => { if (!settled) { settled = true; resolve(); } };
        try {
          const blob = new Blob([entry.buf], { type: entry.mime });
          const objUrl = URL.createObjectURL(blob);
          releaseCurrentAudio();
          currentObjectUrl = objUrl;
          const audio = new Audio(objUrl);
          audio.playbackRate = rate;
          try { audio.preservesPitch = true; } catch { /* older browsers */ }
          currentAudio = audio;
          audio.onended = done;
          audio.onerror = done;
          // Hard cap per chunk so a stuck audio element can never
          // wedge the player (or the page) forever.
          window.setTimeout(done, 30_000);
          void audio.play().catch(() => done());
        } catch {
          done();
        }
      });
      releaseCurrentAudio();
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
  { name: "Saturn", src: saturnLogo },
  { name: "OTTO", src: ottoLogo },
  { name: "eBay", src: ebayLogo },
  { name: "Zalando", src: zalandoLogo },
];

function RetailerMarquee({ onRetailer }: { onRetailer?: (name: string) => void }) {
  useLang();
  // One slim white bar, one logo row. The logos in the scrolling track
  // are themselves the tappable retailer searches (the duplicated loop
  // copy is decorative only, so there is exactly one row of controls).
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
      className="marquee overflow-x-auto rounded-full bg-white py-1.5 ring-1 ring-black/5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
type Tab = "home" | "chat" | "deals" | "wishlist" | "library" | "sell" | "money" | "loyalty" | "lists" | "plan" | "profile" | "connections" | "premium" | "info";
type InfoPage = "features" | "about" | "careers" | "contact" | "help" | "trust" | "privacy" | "terms" | "app" | "affiliate" | "imprint" | "deploy";

const HERO_PRODUCTS = [
  { brand: "SONY", nameKey: "prod.headphones", name: "Wireless headphones", img: headphonesImg, altKey: "prod.headphonesAlt" },
  { brand: "DE'LONGHI", nameKey: "prod.espresso", name: "Espresso machine", img: espressoImg, altKey: "prod.espressoAlt" },
  { brand: "ADIDAS", nameKey: "", name: "Stan Smith", img: sneakersImg, altKey: "prod.sneakersAlt" },
  { brand: "DELL", nameKey: "prod.laptop", name: "XPS laptop", img: laptopImg, altKey: "prod.laptopAlt" },
];

const SAVINGS = [
  { nameKey: "prod.espresso", discount: "-18%", img: espressoImg, altKey: "prod.espressoAlt", promptKey: "save.promptEspresso" },
  { nameKey: "prod.headphones", discount: "-24%", img: headphonesImg, altKey: "prod.headphonesAlt", promptKey: "save.promptHeadphones" },
  { nameKey: "save.sneakers", discount: "-15%", img: sneakersImg, altKey: "prod.sneakersAlt", promptKey: "save.promptSneakers" },
  { nameKey: "save.laptop", discount: "-20%", img: laptopImg, altKey: "prod.laptopAlt", promptKey: "save.promptLaptop" },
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
function CountUpMoney({ cents }: { cents: number | null }) {
  const target = cents != null && cents > 0 ? cents : 28640;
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
          const p = Math.min(1, (now - t0) / dur);
          setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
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
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}
const SOCIALS: { name: string; site: string; href: string; Icon: ComponentType<{ className?: string }> }[] = [
  { name: "Facebook", site: "facebook.com", href: "https://www.facebook.com/people/Owlget/61597209968194/", Icon: FacebookIcon },
  { name: "Instagram", site: "instagram.com", href: "https://www.instagram.com/owlgetapp", Icon: InstagramIcon },
  { name: "TikTok", site: "tiktok.com", href: "https://www.tiktok.com/@owlgetapp", Icon: TikTokIcon },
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
// proportionally at any size and the Dynamic Island is always a correctly
// proportioned, centred black pill sitting inside the screen.
function IPhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative w-full [container-type:inline-size]">
      <div
        className="relative rounded-[18.5cqw] p-[1.2cqw] shadow-[0_35px_70px_rgba(0,0,0,0.5)]"
        style={{ backgroundImage: "linear-gradient(150deg,#636369,#17171a 35%,#45454c 75%,#0c0c0e)" }}
      >
        <div aria-hidden className="absolute -left-[0.8cqw] top-[36cqw] h-[11cqw] w-[1.2cqw] rounded-l-md bg-[#55555c]" />
        <div aria-hidden className="absolute -left-[0.8cqw] top-[52cqw] h-[19cqw] w-[1.2cqw] rounded-l-md bg-[#55555c]" />
        <div aria-hidden className="absolute -left-[0.8cqw] top-[74cqw] h-[19cqw] w-[1.2cqw] rounded-l-md bg-[#55555c]" />
        <div aria-hidden className="absolute -right-[0.8cqw] top-[60cqw] h-[30cqw] w-[1.2cqw] rounded-r-md bg-[#55555c]" />
        <div className="rounded-[17.3cqw] bg-black p-[2.8cqw]">
          <div className="relative overflow-hidden rounded-[14.5cqw] bg-white text-[#171321]">
            <div aria-hidden className="absolute left-1/2 top-[3.4cqw] z-20 flex h-[8.2cqw] w-[36cqw] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-[3cqw]">
              <span className="block h-[2.6cqw] w-[2.6cqw] rounded-full bg-[#1d2a45] shadow-[inset_0_0_2px_1px_rgba(90,130,210,0.8)]" />
            </div>
            <div className="relative z-10 flex items-center justify-between pl-[11cqw] pr-[9cqw] pt-[4.6cqw] text-[4.6cqw] font-bold leading-none text-black">
              <span>9:41</span>
              <StatusBarIcons />
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function PhoneMockup({ savedCents }: { savedCents: number | null }) {
  return (
    <div className="relative mx-auto w-[196px] max-w-[64vw] shrink-0 px-1 py-2 sm:w-[248px] sm:max-w-none md:w-[264px] lg:w-[330px] xl:w-[360px]">
      <div aria-hidden className="absolute -inset-3 sm:-inset-6">
        <div className="h-full w-full rounded-[56px] bg-[#cdf463] rotate-6 sm:rounded-[70px]" />
      </div>
      <div className="relative">
        <div className="rotate-[5deg]">
        <IPhoneFrame>
          <div className="px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3">
            <div className="flex items-center justify-between">
              <p className="owlget-logo font-display flex items-center gap-1.5 text-[17px] tracking-tight sm:text-[21px]"><OwlMark size={18} beak="#b8e62e" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
              <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ff9d87] font-display text-[11px] font-black text-black sm:h-7 sm:w-7 sm:text-[12px]">O</span>
            </div>
            <p className="font-display mt-2.5 text-[16px] font-extrabold leading-tight sm:mt-3 sm:text-[19px]">{t("home.greeting")},<br />Omar</p>
            <div className="mt-2.5 rounded-[18px] bg-[#e3d7ff] p-3 sm:mt-3 sm:rounded-[20px] sm:p-3.5">
              <p className="text-[12px] font-semibold sm:text-[13px]">{t("hero.youSaved")}</p>
              <p className="font-display text-[21px] font-black leading-none sm:text-[26px]">
                <CountUpMoney cents={savedCents} />
                <span className="ml-1.5 inline-block -translate-y-1 rounded-full bg-[#cdf463] px-1.5 py-0.5 align-middle text-[11px] font-bold sm:ml-2 sm:px-2 sm:text-[12px]">↑12%</span>
              </p>
              <p className="text-[12px] sm:text-[13px]">{t("hero.savedMonth")}</p>
            </div>
            <div className="mt-2.5 flex items-center gap-2 sm:mt-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#e8f0fe] text-[12px] sm:h-7 sm:w-7 sm:text-[13px]" aria-hidden>↘</span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold leading-tight sm:text-[13px]">{t("hero.priceDrop")}</p>
                <p className="truncate text-[11px] text-black/60 sm:text-[12px]">{t("home.coffee")} · €449</p>
              </div>
              <span className="rounded-full bg-[#ffe3e0] px-1.5 py-0.5 text-[11px] font-bold text-[#c93a22] sm:px-2 sm:text-[12px]">-18%</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-black/40" aria-hidden />
            </div>
            <div className="mt-2.5 border-t border-black/5 pt-2.5 sm:mt-3 sm:pt-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-black/40 sm:text-[10px]">{t("hero.trackedForYou")}</p>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] sm:text-[12px]">
                <span className="truncate font-semibold">{t("prod.headphones")}</span>
                <span className="shrink-0 font-bold">€212 <span className="text-[#c93a22]">−15%</span></span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-[12px]">
                <span className="truncate font-semibold">{t("prod.espresso")}</span>
                <span className="shrink-0 font-bold">€449 <span className="text-[#c93a22]">−18%</span></span>
              </div>
            </div>
            <div aria-hidden className="mt-3 flex items-center justify-around border-t border-black/5 pt-2 text-black/30 sm:mt-4 sm:pt-2.5">
              <Home className="h-[18px] w-[18px] text-black sm:h-5 sm:w-5" />
              <Tag className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              <LibraryBig className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              <Wallet className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            </div>
          </div>
        </IPhoneFrame>
        </div>
      </div>
      <span className="absolute -right-2 -top-2 z-10 rotate-6 rounded-2xl bg-[#ff8fb2] px-2.5 py-1 font-display text-[17px] font-black text-black shadow-lg sm:-right-4 sm:-top-3 sm:px-3 sm:py-1.5 sm:text-[22px]">-18%</span>
    </div>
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
  const [dismissed, setDismissed] = useState(() => {
    try { return window.localStorage.getItem("modo-onboarding-dismissed") === "1"; } catch { return false; }
  });
  if (dismissed || !dash.data) return null;
  const anyKey = (conns.data?.providers ?? []).some((p) => p.connected);
  const items: { label: string; optional?: boolean; done: boolean; action: () => void }[] = [
    { label: t("onboard.key"), optional: true, done: anyKey, action: () => go("connections") },
    { label: t("onboard.deal"), done: dash.data.dealCount > 0, action: () => ask("") },
    { label: t("onboard.track"), done: dash.data.wishlistCount > 0, action: () => go("wishlist") },
    { label: t("onboard.receipt"), done: dash.data.ownedCount > 0, action: () => go("deals") },
    { label: t("onboard.country"), done: profile.country.trim() !== "", action: () => go("profile") },
  ];
  const doneCount = items.filter((i) => i.done).length;
  if (doneCount === items.length) return null;
  return (
    <section aria-label={t("home.checklist")} className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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

// ------------------------------------------------------------ Support
// One calm support section for the homepage: help centre guides, quick
// answers, the honest how-Owlget-makes-money page, contact, and a wide
// Ask Owlget card. Every card opens a real page or the chat — nothing
// here is decorative.
function SupportSection({ ask, info }: { ask: (text: string) => void; info: (p: InfoPage) => void }) {
  useLang();
  const cards: { icon: ReactNode; bg: string; title: string; copy: string; action: () => void }[] = [
    { icon: <LifeBuoy className="h-6 w-6" aria-hidden />, bg: "bg-[#fdeeda] text-[#171321]", title: t("footer.help"), copy: t("support.help.c"), action: () => info("help") },
    { icon: <MessageCircle className="h-6 w-6" aria-hidden />, bg: "bg-[#e3d7ff] text-[#171321]", title: t("support.faq.t"), copy: t("support.faq.c"), action: () => info("help") },
    { icon: <HandCoins className="h-6 w-6" aria-hidden />, bg: "bg-[#cdf463] text-[#171321]", title: t("support.money.t"), copy: t("support.money.c"), action: () => info("affiliate") },
    { icon: <Mail className="h-6 w-6" aria-hidden />, bg: "bg-[#d3ecff] text-[#171321]", title: t("info.contact.title"), copy: t("support.contact.c"), action: () => info("contact") },
  ];
  return (
    <section aria-label={t("support.title")}>
      <Reveal>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-black/5">
            <LifeBuoy className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[26px] font-black leading-tight tracking-tight text-[var(--text)] sm:text-4xl">{t("support.title")}</h2>
            <p className="text-[15px] text-[var(--dim)]">{t("support.sub")}</p>
          </div>
        </div>
      </Reveal>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {cards.map((c, i) => (
          <Reveal key={c.title} delay={i * 70}>
            <button type="button" onClick={c.action} aria-label={c.title} className={`lift flex h-full w-full items-start gap-4 rounded-[28px] p-5 text-left shadow-[0_16px_36px_rgba(23,18,33,0.14)] ring-1 ring-black/5 sm:p-6 ${c.bg}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/70 shadow-sm">{c.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="font-display block text-lg font-extrabold tracking-tight">{c.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed opacity-80">{c.copy}</span>
              </span>
              <ChevronRight className="mt-1 h-5 w-5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden />
            </button>
          </Reveal>
        ))}
      </div>
      <Reveal delay={140}>
        <button type="button" onClick={() => ask("")} className="lift mt-3 flex w-full items-center gap-4 rounded-[28px] bg-[var(--plan-bg)] p-5 text-left text-[var(--plan-text)] shadow-[var(--shadow-card)] sm:p-6" aria-label={t("info.openChat")}>
          <OwlMark size={34} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="font-display block text-lg font-extrabold tracking-tight">{t("info.openChat")}</span>
            <span className="mt-0.5 block text-[15px] leading-relaxed opacity-75">{t("support.chat.c")}</span>
          </span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black shadow">
            <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </span>
        </button>
      </Reveal>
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
  priceCents: number | null;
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

const DECK_BGS = ["bg-[#fdeeda]", "bg-[#e3d7ff]", "bg-[#d3ecff]", "bg-[#ffd9e8]"];

function SwipeDeck({ go, ask }: { go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const dealsQ = useQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const [session, setSession] = useState<DeckSession | null>(() => {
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
      if (d.bestPriceCents == null) continue;
      const best = d.offers.find((o) => o.priceCents === d.bestPriceCents) ?? d.offers[0];
      out.push({
        key: `deal-${d.id}`, kind: "deal", title: d.query,
        sub: best ? t("swipe.bestAt", { retailer: best.retailer }) : "",
        priceCents: d.bestPriceCents,
        note: d.budgetCents != null && d.budgetCents > d.bestPriceCents ? `−${fmt(d.budgetCents - d.bestPriceCents)}` : null,
        img: null, alt: "", bg: bg(), badge: null, dealId: d.id,
      });
    }
    for (const w of wishQ.data?.items ?? []) {
      const atTarget = w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents;
      out.push({
        key: `wish-${w.id}`, kind: "wish", title: w.name,
        sub: w.retailer ?? catLabel(w.category),
        priceCents: w.currentPriceCents ?? w.targetPriceCents,
        note: atTarget ? t("swipe.atTarget") : w.targetPriceCents != null ? t("swipe.target", { amount: fmt(w.targetPriceCents) }) : null,
        img: null, alt: "", bg: bg(), badge: null, wishId: w.id,
      });
    }
    for (const s of SAVINGS) {
      out.push({
        key: `ex-${s.nameKey}`, kind: "example", title: t(s.nameKey),
        sub: t("swipe.example"), priceCents: null, note: null,
        img: s.img, alt: t(s.altKey), bg: "bg-white", badge: s.discount, promptKey: s.promptKey,
      });
    }
    return out;
  }, [dealsQ.data, wishQ.data]);

  const persist = (next: DeckSession) => {
    setSession(next);
    try { window.localStorage.setItem(DECK_STORE_KEY, JSON.stringify(next)); } catch { /* private mode */ }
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
      window.localStorage.setItem(DECK_STREAK_KEY, JSON.stringify({ last: session.date, streak: next }));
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
        const best = deal?.offers.find((o) => o.priceCents === deal.bestPriceCents) ?? deal?.offers[0];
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
    }, reduce ? 30 : 240);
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

  const renderCard = (card: DeckCard, top: boolean) => (
    <article className="flex h-full flex-col overflow-hidden rounded-[32px] bg-[var(--surface)] text-left shadow-[var(--shadow-card)] ring-1 ring-black/5">
      <div className={`relative min-h-0 flex-1 ${card.img ? "bg-white" : card.bg}`}>
        {card.img ? (
          <img src={card.img} alt={top ? card.alt : ""} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        ) : (
          <div aria-hidden className="flex h-full flex-col items-center justify-center gap-4 p-6 text-[#171321]">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/5">
              <Tag className="h-9 w-9" />
            </span>
            <OwlMark size={40} beak="#7cb518" />
          </div>
        )}
        {card.badge && <span className="absolute end-4 top-4 rounded-full bg-[#ff9d87] px-3 py-1.5 font-display text-sm font-black text-[#171321] shadow">{card.badge}</span>}
        {card.kind === "example" && <span className="absolute start-4 top-4 rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white">{t("swipe.example")}</span>}
      </div>
      <div className="p-5">
        <h3 className="font-display line-clamp-2 text-[22px] font-extrabold leading-tight tracking-tight text-[var(--text)]">{card.title}</h3>
        {card.sub && <p className="mt-1 truncate text-sm font-medium text-[var(--dim)]">{card.sub}</p>}
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          {card.priceCents != null
            ? <p className="font-display text-[30px] font-black leading-none tabular-nums text-[var(--text)]">{fmt(card.priceCents)}</p>
            : <span aria-hidden className="font-display text-[30px] font-black leading-none text-[var(--dim)]">· · ·</span>}
          {card.note && <span className="rounded-full bg-[#cdf463] px-3 py-1.5 text-sm font-extrabold text-black">{card.note}</span>}
        </div>
      </div>
    </article>
  );

  const x = leaving !== 0 ? leaving * 480 : dragX;
  const behind = remainingKeys.slice(1, 3).map((k) => byKey.get(k)).filter((c): c is DeckCard => c != null);

  return (
    <section aria-label={t("swipe.title")}>
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display max-w-md text-[30px] font-black leading-[1.02] tracking-tight text-[var(--text)] sm:text-5xl">{t("swipe.title")}</h2>
            <p className="mt-3 max-w-md text-[16px] leading-relaxed text-[var(--dim)]">{t("swipe.sub")}</p>
          </div>
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#cdf463] px-3 text-sm font-extrabold text-black">
                <Sparkles className="h-4 w-4" aria-hidden /> {t("swipe.streak", { n: String(streak) })}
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

      <Reveal delay={70}>
        <div className="relative mx-auto mt-6 h-[440px] w-full max-w-md sm:h-[480px]">
          {behind.map((card, i) => (
            <div key={card.key} aria-hidden className="absolute inset-0" style={{ transform: `translateY(${(i + 1) * 12}px) scale(${1 - (i + 1) * 0.045})`, zIndex: 2 - i }}>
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
                transform: `translateX(${x}px) rotate(${x / 18}deg)`,
                opacity: leaving !== 0 ? 0 : 1,
                transition: dragRef.current ? "none" : "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
                cursor: "grab",
              }}
            >
              {renderCard(current, true)}
              {x > 24 && (
                <span aria-hidden style={{ opacity: Math.min(1, x / 90) }} className="absolute start-5 top-5 z-20 -rotate-12 rounded-2xl bg-[#cdf463] px-4 py-2 font-display text-lg font-black text-black shadow-xl ring-2 ring-black/10">
                  {t("swipe.yes")}
                </span>
              )}
              {x < -24 && (
                <span aria-hidden style={{ opacity: Math.min(1, Math.abs(x) / 90) }} className="absolute end-5 top-5 z-20 rotate-12 rounded-2xl bg-[#ff9d87] px-4 py-2 font-display text-lg font-black text-[#171321] shadow-xl ring-2 ring-black/10">
                  {t("swipe.no")}
                </span>
              )}
            </div>
          ) : complete ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 rounded-[32px] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-card)] ring-1 ring-black/5">
              <OwlMark size={52} beak="#b8e62e" />
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">{t("swipe.done")}</h3>
              <p className="max-w-xs text-[15px] leading-relaxed text-[var(--dim)]">{t("swipe.doneSub")}</p>
              {streak > 0 && (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#cdf463] px-3 text-sm font-extrabold text-black">
                  <Sparkles className="h-4 w-4" aria-hidden /> {t("swipe.streak", { n: String(streak) })}
                </span>
              )}
              <button type="button" onClick={() => ask("")} className="mt-2 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-black px-6 font-display text-base font-extrabold text-white shadow-lg transition-transform active:scale-[0.98]">
                {t("swipe.find")} <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
            </div>
          ) : (
            <div aria-hidden className="h-full animate-pulse rounded-[32px] bg-[var(--surface)] shadow-[var(--shadow-card)] ring-1 ring-black/5" />
          )}
        </div>
      </Reveal>

      {current && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button type="button" onClick={() => decide(-1)} aria-label={t("swipe.noAria", { name: current.title })} className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--danger)] shadow-[var(--shadow-card)] ring-1 ring-black/5 transition-transform hover:scale-105 active:scale-95">
            <X className="h-8 w-8" aria-hidden />
          </button>
          <button type="button" onClick={undo} disabled={doneCount === 0} aria-label={t("swipe.undo")} className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)] shadow-[var(--shadow-card)] ring-1 ring-black/5 transition-transform active:scale-95 disabled:opacity-40">
            <RotateCcw className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" onClick={() => decide(1)} aria-label={t("swipe.yesAria", { name: current.title })} className="flex h-16 w-16 items-center justify-center rounded-full bg-[#cdf463] text-black shadow-[var(--shadow-card)] ring-1 ring-black/10 transition-transform hover:scale-105 active:scale-95">
            <Heart className="h-8 w-8 fill-black" aria-hidden />
          </button>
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

// ---------------------------------------------------------- Autopilot feed
// "Give Owlget the intent once" made visible: a live status feed of
// what autopilot has done lately (compared, negotiated, caught a
// price drop, recorded a sale, a warranty coming up) plus the alert
// counts that need the user — price alerts at target and refunds
// waiting. Everything comes from getAutopilotFeed over real rows;
// with nothing to report, the card simply isn't there.
function AutopilotCard({ go }: { go: (t: Tab) => void }) {
  useLang();
  const feed = useQuery({ queryKey: ["autopilot-feed"], queryFn: () => api.getAutopilotFeed({}), refetchInterval: 30000 });
  const d = feed.data;
  if (!d || (d.events.length === 0 && d.alerts.priceAlerts === 0 && d.alerts.protectionDrops === 0 && d.alerts.activeListings === 0)) return null;
  const iconFor = (kind: string) => kind === "negotiation" ? <MessagesSquare className="h-4 w-4" aria-hidden />
    : kind === "protection_drop" ? <TrendingDown className="h-4 w-4" aria-hidden />
    : kind === "sold" ? <Tag className="h-4 w-4" aria-hidden />
    : kind === "warranty" ? <ShieldCheck className="h-4 w-4" aria-hidden />
    : <Search className="h-4 w-4" aria-hidden />;
  const lineFor = (e: (typeof d.events)[number]): string => {
    switch (e.kind) {
      case "deal": return e.amountCents != null ? t("auto.ev.dealPriced", { name: e.name, amount: fmt(e.amountCents) }) : t("auto.ev.deal", { name: e.name });
      case "negotiation": return t("auto.ev.negotiation", { name: e.name, status: e.status ?? "" });
      case "protection_drop": return t("auto.ev.drop", { name: e.name, amount: e.amountCents != null ? fmt(e.amountCents) : "" });
      case "sold": return t("auto.ev.sold", { name: e.name, amount: e.amountCents != null ? fmt(e.amountCents) : "" });
      case "warranty": return t("auto.ev.warranty", { name: e.name, date: e.status ? fmtDate(e.status) : "" });
      default: return e.name;
    }
  };
  return (
    <Reveal>
      <section aria-label={t("auto.title")} className="min-w-0 max-w-full overflow-hidden rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#171321] text-[#cdf463]"><Bot className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-extrabold leading-tight text-[var(--text)]">{t("auto.title")}</h2>
            <p className="text-xs text-[var(--dim)]">{t("auto.sub")}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold ${d.autopilotOn ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>
            <span className={`h-2 w-2 rounded-full ${d.autopilotOn ? "bg-[#171321] animate-pulse" : "bg-[var(--dim)]"}`} aria-hidden /> {d.autopilotOn ? t("auto.on") : t("auto.off")}
          </span>
        </div>
        {(d.alerts.priceAlerts > 0 || d.alerts.protectionDrops > 0 || d.alerts.activeListings > 0 || d.alerts.watching > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {d.alerts.priceAlerts > 0 && <button type="button" onClick={() => go("deals")} className="rounded-full bg-[#cdf463] px-3 py-1.5 text-xs font-extrabold text-black transition-transform active:scale-95">{t("auto.alertPrices", { n: String(d.alerts.priceAlerts) })}</button>}
            {d.alerts.protectionDrops > 0 && <button type="button" onClick={() => go("library")} className="rounded-full bg-[#ff9d87] px-3 py-1.5 text-xs font-extrabold text-black transition-transform active:scale-95">{t("auto.alertDrops", { n: String(d.alerts.protectionDrops) })}</button>}
            {d.alerts.activeListings > 0 && <button type="button" onClick={() => go("sell")} className="rounded-full bg-[#ffb3c7] px-3 py-1.5 text-xs font-extrabold text-black transition-transform active:scale-95">{t("auto.alertListings", { n: String(d.alerts.activeListings) })}</button>}
            {d.alerts.watching > 0 && <span className="rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-xs font-bold text-[var(--dim)]">{t("auto.alertWatching", { n: String(d.alerts.watching) })}</span>}
          </div>
        )}
        <ul className="mt-3 flex min-w-0 flex-col gap-1.5">
          {d.events.slice(0, 5).map((e, i) => (
            <li key={`${e.kind}-${i}`} className="flex w-full min-w-0 items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)]">{iconFor(e.kind)}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{lineFor(e)}</span>
              <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-[var(--dim)]">{fmtDate(e.at.slice(0, 10))}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => go("profile")} className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-[var(--dim)] transition-transform active:scale-95">
          <Settings className="h-4 w-4" aria-hidden /> {t("auto.manage")}
        </button>
      </section>
    </Reveal>
  );
}

function ReferenceHome({ go, ask, info }: { go: (t: Tab) => void; ask: (text: string) => void; info: (p: InfoPage) => void }) {
  useLang();
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const [tourOpen, setTourOpen] = useState(false);

  const features: { title: string; copy: string; bg: string; icon: ReactNode; tab: Tab; wide?: boolean; img: string; altKey: string }[] = [
    { title: t("feat.compare.t"), copy: t("feat.compare.c"), bg: "bg-[#fdeeda] text-[#171321]", icon: <Tag className="h-7 w-7" aria-hidden />, tab: "deals", img: headphonesImg, altKey: "prod.headphonesAlt" },
    { title: t("feat.track.t"), copy: t("feat.track.c"), bg: "bg-[#e3d7ff] text-[#171321]", icon: <TrendingUp className="h-7 w-7" aria-hidden />, tab: "wishlist", img: espressoImg, altKey: "prod.espressoAlt" },
    { title: t("feat.negotiate.t"), copy: t("feat.negotiate.c"), bg: "bg-[#ffd9e8] text-[#171321]", icon: <MessagesSquare className="h-7 w-7" aria-hidden />, tab: "deals", img: sneakersImg, altKey: "prod.sneakersAlt" },
    { title: t("feat.protect.t"), copy: t("feat.protect.c"), bg: "bg-[#d3ecff] text-[#171321]", icon: <ShieldCheck className="h-7 w-7" aria-hidden />, tab: "library", img: laptopImg, altKey: "prod.laptopAlt" },
  ];

  return (
    <div className="grid min-w-0 gap-10 sm:gap-14 [&>*]:min-w-0">
      {/* ---------------------------------------------------------- Hero */}
      <section aria-label={t("home.heroAria")} className="hero-surface relative overflow-hidden rounded-[36px] bg-[var(--hero-bg)] px-5 pb-10 pt-7 text-[var(--hero-text)] shadow-[var(--shadow-card)] ring-1 ring-black/10 sm:px-8 sm:pb-12 sm:pt-9 lg:px-12 lg:pb-16 lg:pt-12">
        <div className="mx-auto max-w-7xl">
          <span className="hero-in inline-block rounded-full bg-[#fdeeda] px-4 py-2 text-sm font-bold text-[#171321] ring-1 ring-black/10">{t("hero.badge")}</span>
          <h1 className="font-display mt-5 max-w-2xl text-[40px] font-black leading-[0.98] tracking-tight sm:mt-6 sm:text-[76px] lg:max-w-4xl lg:text-[100px] xl:text-[112px]">
            {t("hero.title").split("\n").map((line, i) => (<span key={i} className="hero-in block" style={{ "--hero-delay": `${90 + i * 90}ms` } as CSSProperties}>{line}</span>))}
          </h1>
          <p className="hero-in mt-5 max-w-xl text-lg leading-relaxed text-[var(--hero-sub)] lg:max-w-2xl lg:text-xl" style={{ "--hero-delay": "380ms" } as CSSProperties}>
            {t("hero.sub")}
          </p>
          <div className="hero-in mt-7 flex flex-wrap gap-3" style={{ "--hero-delay": "470ms" } as CSSProperties}>
            <button type="button" onClick={() => ask("")} className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-black px-7 text-base font-bold text-white shadow-xl transition-transform active:scale-[0.98]">
              {t("hero.start")} <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" onClick={() => setTourOpen(true)} className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#cdf463] px-7 text-base font-extrabold text-black shadow-xl ring-2 ring-black/10 transition-transform active:scale-[0.98]" aria-label={t("tour.open")}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-white"><Play className="h-4 w-4 fill-white" aria-hidden /></span>
              {t("hero.how")}
            </button>
          </div>
          <div className="mt-10 flex flex-col items-center gap-8 md:flex-row md:items-start">
            <div className="grid w-full max-w-md grid-cols-2 gap-3 lg:max-w-xl lg:gap-4">
              {HERO_PRODUCTS.map((p, i) => {
                const displayName = p.nameKey ? t(p.nameKey) : p.name;
                return (
                  <button key={p.brand} type="button" onClick={() => ask(t("hero.findPrompt", { name: displayName }))} className="hero-in rounded-[24px] bg-white p-3 text-center shadow-lg transition-transform active:scale-[0.98]" style={{ "--hero-delay": `${650 + i * 70}ms` } as CSSProperties} aria-label={t("hero.findAria", { name: displayName })}>
                    <img src={p.img} alt={t(p.altKey)} className="mx-auto aspect-[3/2] w-full rounded-[16px] object-cover" loading="lazy" />
                    <span className="mt-2 block text-[11px] font-bold tracking-[0.14em] text-black/45">{p.brand}</span>
                    <span className="block text-sm font-bold text-[#171321]">{displayName}</span>
                  </button>
                );
              })}
            </div>
            <div className="hero-in shrink-0" style={{ "--hero-delay": "650ms" } as CSSProperties}>
              <PhoneMockup savedCents={dash.data?.totalSavedCents ?? null} />
            </div>
          </div>

          <HowItWorksTour open={tourOpen} onClose={() => setTourOpen(false)} />
        </div>
      </section>

      {/* Retailer strip: one thin white bar of real brand logos,
          sitting directly under the hero card with clean spacing
          (the grid gap separates the sections — no overlap), scrolling
          right → left. Tapping a logo asks Owlget about that retailer. */}
      <div className="relative z-10">
        <RetailerMarquee onRetailer={(name) => ask(`${t("save.promptHeadphones")} — ${name}`)} />
      </div>

      {/* The four things Owlget does that nobody else does — the
          positioning, as four tappable pillars straight into the
          sections that prove them. */}
      <Reveal>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4" role="list" aria-label={t("pillar.aria")}>
          {[
            { label: t("pillar.buy"), sub: t("pillar.buySub"), bg: "bg-[#cdf463]", icon: <Search className="h-5 w-5" aria-hidden />, onClick: () => go("deals") },
            { label: t("pillar.negotiate"), sub: t("pillar.negotiateSub"), bg: "bg-[#e3d7ff]", icon: <MessagesSquare className="h-5 w-5" aria-hidden />, onClick: () => go("deals") },
            { label: t("pillar.own"), sub: t("pillar.ownSub"), bg: "bg-[#d3ecff]", icon: <LibraryBig className="h-5 w-5" aria-hidden />, onClick: () => go("library") },
            { label: t("pillar.sell"), sub: t("pillar.sellSub"), bg: "bg-[#ffb3c7]", icon: <Tag className="h-5 w-5" aria-hidden />, onClick: () => go("sell") },
          ].map((p) => (
            <button key={p.label} type="button" role="listitem" onClick={p.onClick} className={`lift rounded-[24px] p-4 text-left text-[#171321] shadow-[var(--shadow-card)] ${p.bg}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70">{p.icon}</span>
              <span className="font-display mt-2.5 block text-lg font-black leading-tight">{p.label}</span>
              <span className="mt-0.5 block text-[13px] font-medium leading-snug opacity-70">{p.sub}</span>
            </button>
          ))}
        </div>
      </Reveal>

      <AutopilotCard go={go} />

      {/* Swipe deck: the one interactive centrepiece under the hero —
          yes/no deal cards, Tinder-style. Everything else that used to
          sit here (checklist, savings playground, widget grid) is gone
          from the homepage; the checklist now lives in Profile. */}
      <SwipeDeck go={go} ask={ask} />

      {/* ------------------------------------------------------ Features */}
      <section id="features" aria-label={t("features.title")} className="scroll-mt-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display max-w-md text-[30px] font-black leading-[1.02] tracking-tight text-[var(--text)] sm:text-5xl lg:max-w-xl lg:text-6xl">{t("features.title")}</h2>
            <button type="button" onClick={() => info("features")} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-current px-5 text-sm font-bold text-[var(--text)]">
              {t("features.explore")} <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </Reveal>
        <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 70} className={f.wide ? "sm:col-span-2" : ""}>
              <button type="button" onClick={() => go(f.tab)} className={`lift block h-full w-full rounded-[28px] p-4 text-left shadow-[0_16px_36px_rgba(23,18,33,0.14)] ring-1 ring-black/5 sm:p-5 ${f.bg}`}>
                <img src={f.img} alt={t(f.altKey)} className="aspect-[16/8] w-full rounded-[20px] object-cover" loading="lazy" />
                <span className="block px-1 pb-1 pt-4 sm:px-2 sm:pt-5">
                  {f.icon}
                  <span className="font-display mt-3 block text-[20px] font-extrabold leading-tight tracking-tight sm:text-[22px] lg:text-2xl">{f.title}</span>
                  <span className="mt-1 block max-w-sm text-[15px] leading-relaxed opacity-80">{f.copy}</span>
                  <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow">
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------- Companion */}
      <Reveal className="mt-8 sm:mt-12">
      <section aria-label={t("companion.title")} className="relative rounded-[36px] bg-[#cdf463] text-[#171321] shadow-[0_24px_55px_rgba(0,0,0,0.28)]">
        <div className="grid sm:grid-cols-[1fr_300px] sm:items-center lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px]">
          <div className="relative order-1 px-5 sm:order-2 sm:px-0">
            {/* The photo lives in a cream photo card that breaks out of
                the top of the lime box: a coral layer peeks from behind,
                the card itself tilts a constant -2deg (see .pop-card in
                theme.css) over a big soft shadow, and a pink sticker
                seals the corner. The card's own frame makes the photo's
                baked-in green read as a photograph, and the fixed 3:4
                crop keeps his head, hands and phone in frame. Negative
                margins do the pop-out; the Reveal above carries extra
                top margin so the card never touches the section above,
                and nothing here can push the page sideways. */}
            <div className="relative mx-auto -mt-12 w-[232px] max-w-[74vw] sm:-mb-3 sm:-mt-14 sm:me-9 sm:w-full sm:max-w-[282px] lg:max-w-[330px]">
              <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-[26px] bg-[#ff9d87]" />
              <div className="pop-card relative rounded-[26px] bg-[#fff8f1] p-2.5 shadow-[0_30px_60px_rgba(23,18,33,0.38)] ring-1 ring-black/10">
                <img src={companionImg} alt="Young man with curly hair in a black hoodie holding a pink phone" className="aspect-[3/4] w-full rounded-[18px] object-cover object-top" loading="lazy" />
                <span aria-hidden className="absolute -start-3.5 -top-3.5 flex h-11 w-11 -rotate-12 items-center justify-center rounded-full bg-[#ff8fb2] shadow-lg ring-4 ring-[#cdf463]">
                  <Heart className="h-5 w-5 fill-[#171321] text-[#171321]" />
                </span>
              </div>
            </div>
          </div>
          <div className="order-2 p-5 pt-7 sm:order-1 sm:py-10 sm:pe-2 sm:ps-10">
            <span className="inline-block rounded-full bg-[#fdf6e9] px-4 py-1.5 text-sm font-bold">{t("companion.badge")}</span>
            <h2 className="font-display mt-5 max-w-lg text-[34px] font-black leading-[1.0] tracking-tight sm:text-6xl lg:max-w-2xl lg:text-7xl">{t("companion.title")}</h2>
            <ul className="mt-6 grid gap-3 text-[17px] font-medium">
              <li className="flex items-center gap-3"><CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden /> {t("companion.1")}</li>
              <li className="flex items-center gap-3"><CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden /> {t("companion.2")}</li>
              <li className="flex items-center gap-3"><CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden /> {t("companion.3")}</li>
            </ul>
            <button type="button" onClick={() => go("profile")} className="mt-8 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-black px-7 text-base font-bold text-white shadow-xl transition-transform active:scale-[0.98]">
              {t("companion.cta")} <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      </section>
      </Reveal>

      {/* ------------------------------------------------------- App card */}
      <Reveal>
      <section aria-label={t("info.app.title")} className="app-surface relative overflow-hidden rounded-[36px] bg-[var(--app-bg)] p-5 text-[var(--app-text)] sm:p-10">
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-[30px] font-black leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">{t("app.title").split("\n").map((line, i) => (<span key={i}>{line}{i === 0 && <br />}</span>))}</h2>
          <p className="mt-3 text-[16px] text-[var(--app-sub)] sm:text-[17px]">{t("app.sub")}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <StoreBadges onClick={() => info("app")} heightCls="h-12" />
          </div>
        </div>
        <div aria-hidden className="relative z-0 mx-auto mt-8 w-[148px] max-w-[48vw] rotate-[6deg] sm:absolute sm:-bottom-24 sm:right-10 sm:mt-0 sm:w-48 sm:max-w-none lg:w-60">
          <IPhoneFrame>
            <div className="px-3 pb-3 pt-2.5 sm:px-3.5 sm:pb-4 sm:pt-3">
              <p className="owlget-logo font-display flex items-center gap-1.5 text-[15px] sm:text-[19px]"><OwlMark size={16} beak="#b8e62e" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
              <div className="mt-2 rounded-[16px] bg-[#e3d7ff] p-2.5 sm:mt-2.5 sm:rounded-[18px] sm:p-3">
                <p className="text-[9px] font-bold text-black/50 sm:text-[10px]">Owlget · {t("home.justNow")}</p>
                <p className="font-display mt-0.5 text-[12px] font-extrabold leading-tight sm:text-[14px]">{t("home.priceDropNotif", { name: t("home.coffee") })}</p>
                <p className="mt-1 text-[11px] font-bold text-[#c93a22] sm:text-[12px]">€449 · −18%</p>
              </div>
              <div className="mt-2 rounded-[16px] bg-[#f3e7dd] p-2.5 sm:mt-2.5 sm:rounded-[18px] sm:p-3">
                <p className="text-[9px] font-bold text-black/50 sm:text-[10px]">{t("home.warranty")}</p>
                <p className="mt-0.5 text-[11px] font-semibold leading-snug sm:text-[12px]">{t("home.warrantyBody", { date: new Date("2027-03-01T00:00:00").toLocaleDateString(localeOf(getLang()), { month: "short", year: "numeric" }) })}</p>
              </div>
              <div aria-hidden className="mt-3 flex items-center justify-around border-t border-black/5 pt-2 text-black/30 sm:mt-3.5 sm:pt-2.5">
                <Home className="h-4 w-4 text-black" />
                <Tag className="h-4 w-4" />
                <LibraryBig className="h-4 w-4" />
                <Wallet className="h-4 w-4" />
              </div>
            </div>
          </IPhoneFrame>
        </div>
      </section>
      </Reveal>

      {/* -------------------------------------------------------- Support */}
      <SupportSection ask={ask} info={info} />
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
  // The one-tap buy flow: a message carrying a buy payload renders
  // the single approval card (total / seller / delivery). buyDone is
  // set once the user approved and the order was filed.
  buy?: { dealId: number; retailer: string; totalCents: number; delivery: string | null; productName: string };
  buyDone?: boolean;
};

// Marketplace sellers (people, not corporate retailers) are the ones
// Owlget actually negotiates with — eBay, Kleinanzeigen, Vinted,
// Facebook Marketplace, Depop, Wallapop, Marktplaats, willhaben and
// resale shops. Corporate retailers get a price-match ask instead.
export const MARKETPLACE_RE = /ebay|kleinanzeigen|facebook|vinted|depop|wallapop|marktplaats|willhaben|back\s?market|refurbed|momox|rebuy|shpock/i;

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

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function ChatDealActions({ deal }: { deal: Deal }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const approve = useMutation({
    mutationFn: () => api.setDealStatus({ dealId: deal.id, status: "approved" as const }),
    onSuccess: () => { setMsg(t("deal.status.approved")); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  const track = useMutation({
    mutationFn: () => api.addWishlistItem({ name: deal.query, category: "Other", ...(deal.budgetCents != null ? { targetPriceCents: deal.budgetCents } : {}) }),
    onSuccess: () => { setMsg(t("wish.addTitle")); queryClient.invalidateQueries(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : t("common.error")),
  });
  return (
    <>
      <button type="button" className={btnGhost} disabled={approve.isPending} onClick={() => approve.mutate()}>{t("chat.approve")}</button>
      <button type="button" className={btnGhost} disabled={track.isPending} onClick={() => track.mutate()}>{t("chat.track")}</button>
      {msg && <span className="text-xs font-bold text-[var(--dim)]" role="status">{msg}</span>}
    </>
  );
}

// ------------------------------------------- Buy approval card (chat)
// The whole buy flow in one card: the verified best offer's total,
// the seller, and the delivery — one Approve tap files the order in
// Own (tracking + 30-day price protection + passport), and checkout
// is an honest handoff to the retailer's own page, because no
// connected checkout exists for retail shops. Owlget never charges
// anything itself.
function BuyApprovalCard({ msg, onBought }: { msg: ChatMsg; onBought: (res: ApiResponse<typeof api, "buyDealForMe">) => void }) {
  useLang();
  const [res, setRes] = useState<ApiResponse<typeof api, "buyDealForMe"> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const buyMut = useMutation({
    mutationFn: async () => api.buyDealForMe({ dealId: msg.buy!.dealId }),
    onSuccess: (r) => {
      setRes(r);
      onBought(r);
      if (r.checkoutUrl) window.open(r.checkoutUrl, "_blank", "noopener");
    },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const b = msg.buy!;
  if (res) {
    return (
      <div className="mt-3 rounded-[20px] bg-[#cdf463]/25 p-3.5 text-[var(--text)]">
        <p className="flex items-center gap-2 font-display text-base font-extrabold"><CheckCircle2 className="h-5 w-5 text-[#7cb518]" aria-hidden /> {t("chat.buyDoneTitle")}</p>
        <p className="mt-1 text-sm leading-relaxed">{t("chat.buyDoneBody", { retailer: res.retailer, total: fmt(res.totalCents), date: fmtDate(res.protectionUntil) })}</p>
        {res.checkoutUrl && (
          <a href={res.checkoutUrl} target="_blank" rel="noreferrer" className="mt-2.5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#171321] px-4 text-sm font-bold text-white transition-transform active:scale-95">
            {t("chat.buyFinish")} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </a>
        )}
      </div>
    );
  }
  if (msg.buyDone) {
    return <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#cdf463]/25 px-3 py-1.5 text-xs font-bold text-[var(--text)]"><Check className="h-3.5 w-3.5" aria-hidden /> {t("chat.buyFiled")}</p>;
  }
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3.5 text-[var(--text)]">
      <p className="font-display text-base font-extrabold">{t("chat.buyCardTitle")}</p>
      <dl className="mt-2 grid gap-1.5 text-sm">
        <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("chat.buyProduct")}</dt><dd className="min-w-0 truncate text-right font-bold">{b.productName}</dd></div>
        <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("chat.buySeller")}</dt><dd className="text-right font-bold">{b.retailer}</dd></div>
        <div className="flex items-baseline justify-between gap-3"><dt className="text-[var(--dim)]">{t("chat.buyDelivery")}</dt><dd className="text-right font-bold">{b.delivery ?? t("chat.buyDeliveryStd")}</dd></div>
        <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-1.5"><dt className="font-bold">{t("chat.buyTotal")}</dt><dd className="font-display text-lg font-black">{fmt(b.totalCents)}</dd></div>
      </dl>
      <button type="button" className={`${btnPrimary} mt-3 w-full justify-center`} disabled={buyMut.isPending} onClick={() => buyMut.mutate()}>
        <CreditCard className="h-4 w-4" aria-hidden /> {buyMut.isPending ? t("chat.buyWorking") : t("chat.buyApprove")}
      </button>
      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t("chat.buyHandoff")}</p>
      {err && <p className="mt-1.5 text-xs font-bold text-[var(--danger)]" role="alert">{err}</p>}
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
type LiveState = "listening" | "thinking" | "speaking" | "muted";

function LiveVoiceOrb({ onClose, onUtterance, speaking, busy, latestReply, onInterrupt }: {
  onClose: () => void;
  onUtterance: (text: string) => void;
  speaking: boolean;
  busy: boolean;
  latestReply: string;
  onInterrupt: () => void;
}) {
  useLang();
  const [liveState, setLiveState] = useState<LiveState>("listening");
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
        if (blob.size === 0 || !speechSeenRef.current) { if (!closedRef.current && !mutedRef.current && stateRef.current === "listening") startRecorderTurn(); return; }
        setStateBoth("thinking");
        try {
          const file = new File([blob], "voice.webm", { type: blob.type });
          const { dataBase64, mimeType } = await fileToBase64(file);
          const res = await api.transcribeAudio({ dataBase64, mimeType, durationSeconds: 4 });
          if (res.text) { submitUtterance(res.text); return; }
          if (!closedRef.current && !mutedRef.current) { setStateBoth("listening"); startRecorderTurn(); }
        } catch {
          if (!closedRef.current && !mutedRef.current) { setStateBoth("listening"); startRecorderTurn(); }
        }
      };
      recRef.current = rec;
      rec.start();
    } catch { /* recorder unavailable — SR path or nothing */ }
  };

  const startListening = () => {
    if (closedRef.current || mutedRef.current || speakingRef.current || busyRef.current) return;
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
            if (r.isFinal) { if (transcript.trim()) { submitUtterance(transcript); return; } }
            else interim += transcript;
          }
          if (interim) setCaption(interim);
        };
        rec.onerror = (ev) => {
          recogRef.current = null;
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setNote(t("chat.vn.blocked"));
            return;
          }
          // Transient errors: quietly reopen below via onend.
        };
        rec.onend = () => {
          recogRef.current = null;
          if (!closedRef.current && !mutedRef.current && !speakingRef.current && !busyRef.current && stateRef.current === "listening") {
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
  useEffect(() => {
    let cancelled = false;
    let lastPaint = 0;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (cancelled) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        streamRef.current = stream;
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
        if (!cancelled) setNote(t("chat.vn.blocked"));
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const orbScale = liveState === "listening" ? 1 + level * 0.22 : 1;
  const stateLabel = liveState === "listening" ? t("live.listening") : liveState === "thinking" ? t("live.thinking") : liveState === "speaking" ? t("live.speaking") : t("live.muted");
  const replyCaption = stripUserEcho(latestReply, youSaid);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0a0612] text-white" role="dialog" aria-modal="true" aria-label={t("live.title")}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 45% at 50% 38%, rgba(124,92,214,0.28), transparent 70%), radial-gradient(45% 35% at 50% 85%, rgba(205,244,99,0.10), transparent 70%)" }} />
      <div className="relative flex items-center justify-between px-4 pt-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold ring-1 ring-white/15">
          <span className={`h-2 w-2 rounded-full ${liveState === "muted" ? "bg-[#ff8a9a]" : "bg-[#cdf463] animate-pulse"}`} aria-hidden />
          {stateLabel}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-bold text-white/60"><OwlMark size={16} beak="#cdf463" /> {t("live.title")}</span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-6">
        <div className="relative flex items-center justify-center">
          <div aria-hidden className={`absolute h-72 w-72 rounded-full bg-[#7c5cd6]/30 blur-3xl transition-transform duration-150 ${liveState === "speaking" ? "live-orb-glow" : ""}`} style={{ transform: `scale(${1 + level * 0.35})` }} />
          <div aria-hidden className={`absolute h-56 w-56 rounded-full bg-[#cdf463]/15 blur-2xl ${liveState === "thinking" ? "live-orb-breathe" : ""}`} />
          <button
            type="button"
            onClick={() => { if (speaking) { onInterrupt(); startListeningRef.current(); } }}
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
        <p className="mt-1 text-center text-sm text-white/55">{speaking ? t("live.tapInterrupt") : liveState === "listening" ? t("live.justTalk") : ""}</p>

        <div className="mt-6 w-full max-w-md space-y-2 text-center" aria-live="polite">
          {(caption || youSaid) && (
            <p className="rounded-3xl bg-white/8 px-4 py-2.5 text-[15px] leading-relaxed text-white/90 ring-1 ring-white/10">
              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-widest text-[#cdf463]">{t("live.you")}</span>
              {caption || youSaid}
            </p>
          )}
          {replyCaption && liveState !== "listening" && (
            <p className="rounded-3xl bg-white/8 px-4 py-2.5 text-[15px] leading-relaxed text-white/90 ring-1 ring-white/10">
              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-widest text-[#ffb59d]">Owlget</span>
              {replyCaption.length > 220 ? `${replyCaption.slice(0, 220)}…` : replyCaption}
            </p>
          )}
          {note && <p className="text-sm font-bold text-[#ff8a9a]" role="alert">{note}</p>}
        </div>
      </div>

      <div className="relative flex items-center justify-center gap-5 px-6 pb-safe pt-2" style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}>
        <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? t("live.unmute") : t("live.mute")} className={`flex h-14 w-14 items-center justify-center rounded-full ring-1 transition-transform active:scale-95 ${muted ? "bg-[#ff8a9a] text-black ring-transparent" : "bg-white/10 text-white ring-white/20"}`}>
          {muted ? <MicOff className="h-6 w-6" aria-hidden /> : <Mic className="h-6 w-6" aria-hidden />}
        </button>
        <button type="button" onClick={endSession} aria-label={t("live.end")} className="flex h-14 min-w-32 items-center justify-center gap-2 rounded-full bg-[#e5484d] px-6 font-display text-base font-extrabold text-white shadow-lg transition-transform active:scale-95">
          <X className="h-5 w-5" aria-hidden /> {t("live.end")}
        </button>
        <span className="flex h-14 w-14 items-center justify-center" aria-hidden>
          <Captions className="h-6 w-6 text-[#cdf463]" />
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
  const [listening, setListening] = useState(false);
  const voiceOn = prefs.voiceOn;
  const [speaking, setSpeaking] = useState(false);
  const [preparingVoice, setPreparingVoice] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [voiceFailedText, setVoiceFailedText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const idRef = useRef(1);
  const restoredScroll = useRef(false);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastSeed = useRef(0);
  // The user's most recent message — the voice must never read it
  // back (see stripUserEcho). Live voice mode: while the orb session
  // is open, replies are always spoken (that is the point of the
  // mode), still only Owlget's own words.
  const lastUserRef = useRef("");
  const [liveOn, setLiveOn] = useState(false);
  const liveRef = useRef(false);
  useEffect(() => { liveRef.current = liveOn; if (!liveOn) stopSmartSpeech(); }, [liveOn]);

  const voiceSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  const latestReply = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]!;
      if (m.role === "assistant") return m.text;
    }
    return "";
  }, [messages]);

  // Continue ids after any restored history, persist every change, and
  // restore the scroll position once after a reload/remount.
  useEffect(() => {
    const maxId = messages.reduce((mx, m) => Math.max(mx, m.id), 0);
    if (idRef.current <= maxId) idRef.current = maxId + 1;
    try {
      const slim = messages.slice(-50).map((m) => ({ ...m, deal: m.deal ? { ...m.deal, offers: m.deal.offers.slice(0, 8) } : undefined }));
      const json = JSON.stringify(slim);
      if (json.length < 700_000) window.localStorage.setItem("modo-chat-v1", json);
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
        const d = await api.getDashboard({});
        if (topic === "savings") return t("chat.ans.savings", { amount: fmt(d.totalSavedCents), deals: d.boughtDealCount > 1 ? t("chat.ans.savingsDeals", { n: String(d.boughtDealCount) }) : d.boughtDealCount === 1 ? t("chat.ans.savingsDealOne") : "" });
        const moneyVars = { spent: fmt(d.monthSpendCents), budgetPart: d.monthlyBudgetCents != null ? t("chat.ans.moneyBudget", { budget: fmt(d.monthlyBudgetCents) }) : t("chat.ans.moneyNoBudget"), subs: fmt(d.subscriptionMonthlyCents), n: String(d.activeSubscriptions) };
        return d.activeSubscriptions === 1 ? t("chat.ans.moneyOne", moneyVars) : t("chat.ans.money", moneyVars);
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
    if (!text || busy) return;
    setInput("");
    push("user", text);
    setBusy(true);
    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));
      const plan = await api.modoChat({ message: text, history, language: localeOf(getLang()) });
      if (plan.intent === "deal_search" && plan.product) {
        push("assistant", plan.reply || t("chat.ans.searching", { product: plan.product }));
        const { deal } = await api.runDealSearch({
          query: plan.product,
          language: localeOf(getLang()),
          ...(plan.paymentMode ? { paymentMode: plan.paymentMode } : {}),
          ...(plan.budgetCents != null ? { budgetCents: plan.budgetCents } : {}),
        });
        queryClient.invalidateQueries();
        push(
          "assistant",
          deal.offers.length > 0
            ? `${deal.verdict} ${t("chat.ans.foundTail", { price: fmt(deal.bestPriceCents), retailer: deal.offers[0]?.retailer ?? "" })}`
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
          const { negotiation: pack } = await api.createNegotiation({
            productName: orderItem.name,
            retailer: orderItem.retailer ?? "Seller",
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
        } else {
          const { deals } = await api.listDealRequests({ limit: 10 });
          // Marketplace sellers first — they're the ones who can
          // actually say yes to an offer. Corporate retailers are the
          // fallback and get a price-match ask, not a haggle.
          const target =
            deals.find((d) => d.offers.length > 0 && wanted && d.query.toLowerCase().includes(wanted) && d.offers.some((o) => MARKETPLACE_RE.test(o.retailer))) ??
            deals.find((d) => d.offers.length > 0 && wanted && d.query.toLowerCase().includes(wanted)) ??
            deals.find((d) => d.offers.length > 0 && d.offers.some((o) => MARKETPLACE_RE.test(o.retailer))) ??
            deals.find((d) => d.offers.length > 0);
          if (!target) {
            push("assistant", t("chat.ans.negNone"));
          } else {
            const bestOffer = target.offers.find((o) => MARKETPLACE_RE.test(o.retailer)) ?? target.offers[0]!;
            const { negotiation: pack } = await api.createNegotiation({
              productName: target.query,
              retailer: bestOffer.retailer,
              dealRequestId: target.id,
              ...(plan.budgetCents != null ? { targetPriceCents: plan.budgetCents } : target.budgetCents != null ? { targetPriceCents: target.budgetCents } : {}),
            });
            queryClient.invalidateQueries();
            const opener = pack.log.find((l) => l.kind === "draft_opener");
            const packText = t("chat.ans.negPack", {
              retailer: pack.retailer,
              opening: pack.openingCents != null ? fmt(pack.openingCents) : "—",
              landing: pack.landingLowCents != null && pack.landingHighCents != null ? `${fmt(pack.landingLowCents)} – ${fmt(pack.landingHighCents)}` : "—",
              best: pack.bestVerifiedCents != null ? fmt(pack.bestVerifiedCents) : "—",
            });
            push(
              "assistant",
              MARKETPLACE_RE.test(pack.retailer) ? packText : `${packText} ${t("chat.ans.negCorporate")}`,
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
      setBusy(false);
    }
  }

  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const mediaStartRef = useRef(0);
  const [transcribing, setTranscribing] = useState(false);
  const aiConnChat = useQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
  const groqConnected = aiConnChat.data?.providers.find((p) => p.id === "groq")?.connected === true;

  // Voice input via Groq Whisper when connected: record with
  // MediaRecorder, transcribe on the server, send the transcript.
  // Falls back to browser speech recognition on any problem.
  async function toggleMicGroq() {
    if (listening) {
      mediaRecRef.current?.stop();
      setListening(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaChunksRef.current = [];
      mediaStartRef.current = Date.now();
      rec.ondataavailable = (e) => { if (e.data.size > 0) mediaChunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(mediaChunksRef.current, { type: rec.mimeType || "audio/webm" });
        const durationSeconds = Math.max(1, Math.round((Date.now() - mediaStartRef.current) / 1000));
        if (blob.size === 0) { setVoiceNote(t("chat.vn.noAudio")); return; }
        setTranscribing(true);
        try {
          const file = new File([blob], "voice.webm", { type: blob.type });
          const { dataBase64, mimeType } = await fileToBase64(file);
          const res = await api.transcribeAudio({ dataBase64, mimeType, durationSeconds });
          if (res.text) {
            setVoiceNote(null);
            void send(res.text);
          } else {
            setVoiceNote(res.note ?? t("chat.vn.failed"));
          }
        } catch {
          setVoiceNote(t("chat.vn.failed"));
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecRef.current = rec;
      setVoiceNote(null);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNote(t("chat.vn.blocked"));
    }
  }

  function toggleMic() {
    if (groqConnected && typeof window !== "undefined" && "MediaRecorder" in window && typeof navigator.mediaDevices?.getUserMedia === "function") {
      void toggleMicGroq();
      return;
    }
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    if (!voiceSupported) {
      setVoiceNote(t("chat.vn.unsupported"));
      return;
    }
    try {
      const Ctor = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
        ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
      if (!Ctor) {
        setVoiceNote(t("chat.vn.unsupported"));
        return;
      }
      const rec = new Ctor();
      rec.lang = localeOf(getLang());
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e) => {
        const transcript = e.results[0]?.[0]?.transcript ?? "";
        if (transcript.trim()) void send(transcript);
      };
      rec.onend = () => setListening(false);
      rec.onerror = (e) => {
        setListening(false);
        setVoiceNote(
          e.error === "not-allowed"
            ? t("chat.vn.blocked")
            : t("chat.vn.failedRetry"),
        );
      };
      recogRef.current = rec;
      setVoiceNote(null);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNote(t("chat.vn.notStarted"));
    }
  }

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
          <button type="button" onClick={() => { stopSpeaking(); setLiveOn(true); }} aria-label={t("live.open")} title={t("live.open")} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-[0_8px_24px_rgba(124,92,214,0.5)] ring-1 ring-white/30 transition-transform active:scale-95" style={{ background: "radial-gradient(circle at 32% 28%, #ffb59d 0%, #ff7a59 38%, #7c5cd6 85%)" }}>
            <Mic className="h-5 w-5" aria-hidden />
            <span aria-hidden className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#cdf463] ring-2 ring-[var(--surface)]" />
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
                <button type="button" onClick={() => go("connections")} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)]">
                  <Sparkles className="h-4 w-4" aria-hidden /> {t("chat.aiManage")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div ref={listRef} onScroll={(e) => { try { window.sessionStorage.setItem("modo-chat-scroll", String(e.currentTarget.scrollTop)); } catch { /* ignore */ } }} className="mx-auto w-full max-w-3xl flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
        {messages.length <= 1 && (
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] p-5 text-white shadow-[var(--shadow-card)]">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/20" />
            <div aria-hidden className="pointer-events-none absolute -bottom-14 right-24 h-32 w-32 rounded-full bg-[#ff9d87]/20" />
            <div className="relative">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><OwlMark size={26} beak="#3d2320" /></span>
              <p className="font-display mt-3 text-2xl font-black leading-tight">{t("chat.title")}</p>
              <p className="mt-1 text-sm font-medium text-white/80">{t("chat.sub")}</p>
              <div className="mt-4 grid grid-cols-2 gap-2" aria-label={t("chat.suggestAria")}>
                {[
                  { text: t("chat.chip1"), icon: <Search className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]" },
                  { text: t("chat.chip2"), icon: <TrendingDown className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]" },
                  { text: t("chat.chip3"), icon: <ShieldCheck className="h-5 w-5" aria-hidden />, bg: "bg-[#ffd9e8]" },
                  { text: t("chat.chip4"), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]" },
                  { text: t("chat.chip5"), icon: <PiggyBank className="h-5 w-5" aria-hidden />, bg: "bg-[#d3ecff]" },
                  { text: t("chat.chip6"), icon: <LibraryBig className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb59d]" },
                ].map((c) => (
                  <button key={c.text} type="button" disabled={busy} onClick={() => void send(c.text)} className={`flex flex-col gap-2.5 rounded-[20px] p-3.5 text-left text-[#171321] shadow-md transition-transform active:scale-[0.97] disabled:opacity-50 ${c.bg}`}>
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
                          <a href={offerHref(o)!} target="_blank" rel="noreferrer" className="font-bold text-[var(--text)] underline decoration-[#cdf463] underline-offset-2">{o.retailer}{o.urlKind === "search" && <span className="ml-1.5 rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dim)]">{t("offer.search")}</span>}</a>
                        ) : (
                          <span className="font-bold">{o.retailer}</span>
                        )}
                        {i === 0 && <span className="ml-2 rounded-full bg-[#cdf463] px-2 py-0.5 text-[11px] font-bold text-black">{t("chat.cheapest")}</span>}
                        {o.note && <span className="block truncate text-xs text-[var(--dim)]">{o.note}</span>}
                      </span>
                      <span className="font-display text-base font-extrabold">{fmt(o.priceCents)}</span>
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
                    const o = m.deal!.offers.reduce((a, b) => ((a.totalCents || a.priceCents) <= (b.totalCents || b.priceCents) ? a : b));
                    push("assistant", t("chat.buyPrompt", { name: m.deal!.query }), { buy: { dealId: m.deal!.id, retailer: o.retailer, totalCents: o.totalCents || o.priceCents, delivery: o.deliveryTime ?? null, productName: m.deal!.query } });
                  }}>
                    <CreditCard className="h-4 w-4" aria-hidden /> {t("chat.buyCta")}
                  </button>
                </div>
              )}
              {m.buy && (
                <BuyApprovalCard
                  msg={m}
                  onBought={(r) => {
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
        {listening && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-[#ff9d87]" role="status"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#ff9d87]" aria-hidden /> {t("chat.listening")}</p>}
        {transcribing && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-[var(--dim)]" role="status"><RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> {t("chat.transcribing")}</p>}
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
          <button type="button" onClick={toggleMic} aria-pressed={listening} aria-label={listening ? t("chat.micStop") : t("chat.mic")} className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${listening ? "bg-[#ff9d87] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
            <Mic className="h-6 w-6" aria-hidden />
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
  name: "Omar", email: "", avatar: "", avatarColor: "#ff9d87", country: "", currency: "EUR",
  language: "en-GB", monthlyBudgetCents: null, notifyPriceDrops: true,
  notifyWarranty: true, notifyRenewals: true, theme: "dark", voiceOn: false,
  voiceName: "", voiceRate: 1,
  autopilot: true, autoPriceChecks: true, autoNegotiation: true,
  autoProtection: true, autoReceipts: true, autoReminders: true,
  autoDealRefresh: true,
  payMode: "cash", payTermMonths: 12,
};
const AVATAR_COLORS = ["#ff9d87", "#cdf463", "#e3d7ff", "#ffb3c7", "#7dd3fc", "#f5b04c", "#5a342e", "#171321"];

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
  ["#ffb3c7", "#2a1620", "#d94f30", "#171321"],
  ["#f5b04c", "#241016", "#241016", "#fff8f1"],
  ["#3d2320", "#cdf463", "#ff7a59", "#cdf463", "#150e18"],
  ["#5a342e", "#fff8f1", "#ff9d87", "#cdf463", "#3d2320"],
  ["#d3f8e2", "#123524", "#ff7a59", "#123524"],
  ["#fdeeda", "#5a342e", "#ff7a59", "#7cb518"],
  ["#171321", "#cdf463", "#ff7a59", "#cdf463"],
  ["#ffffff", "#171321", "#ff7a59", "#b8e62e"],
  ["#0f4c5c", "#fff8f1", "#ffb3c7", "#cdf463"],
  ["#32233d", "#e3d7ff", "#ff7a59", "#cdf463"],
  ["#ff9d87", "#241016", "#241016", "#fff8f1", "#f5b04c"],
  ["#7dd3fc", "#171321", "#ff7a59", "#171321", "#e3d7ff"],
  ["#1b4332", "#d3f8e2", "#f5b04c", "#cdf463"],
  ["#880e4f", "#fce4ec", "#ffb3c7", "#cdf463"],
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
  const chirpConnected = aiConn.data?.providers.find((p) => p.id === "google_tts")?.connected === true;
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
              : chirpConnected
                ? t("voice.statusChirp")
                : geminiConnected
                  ? t("voice.statusGemini")
                  : t("voice.statusNone")}
        </span>
      </div>
      {!cartesiaConnected && !elevenConnected && (
        <p className="rounded-2xl bg-[#cdf463]/25 px-3 py-2 text-sm font-medium text-[var(--text)]" role="status">{t("voice.betterHint")}</p>
      )}
      {geminiConnected && !chirpConnected && !cartesiaConnected && !elevenConnected && (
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
type AiProviderId = "gemini" | "google_tts" | "groq" | "tavily" | "cartesia" | "elevenlabs" | "cloudflare";
type AiProviderStatus = ApiResponse<typeof api, "getAiConnections">["providers"][number];

const AI_PROVIDER_META: {
  id: AiProviderId;
  // Dictionary prefix under ai.* holding this provider's name, powers,
  // free-tier note, setup steps and key-link label (translated).
  keyPrefix: "gemini" | "chirp" | "groq" | "tavily" | "cartesia" | "eleven" | "cloudflare";
  keyUrl: string;
  optional?: boolean;
  recommended?: boolean;
}[] = [
  { id: "cartesia", keyPrefix: "cartesia", keyUrl: "https://play.cartesia.ai/", recommended: true },
  { id: "elevenlabs", keyPrefix: "eleven", keyUrl: "https://elevenlabs.io/app/settings/api-keys" },
  { id: "gemini", keyPrefix: "gemini", keyUrl: "https://aistudio.google.com/apikey" },
  { id: "google_tts", keyPrefix: "chirp", keyUrl: "https://console.cloud.google.com", optional: true },
  { id: "groq", keyPrefix: "groq", keyUrl: "https://console.groq.com/keys" },
  { id: "tavily", keyPrefix: "tavily", keyUrl: "https://app.tavily.com" },
  { id: "cloudflare", keyPrefix: "cloudflare", keyUrl: "https://dash.cloudflare.com", optional: true },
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
        { label: t("ai.u.chirp"), used: conn.data.usage.voiceChars, limit: conn.data.limits.voiceChars, suffix: t("ai.u.chirpSuffix"), warn: t("ai.u.warnChirp") },
        { label: t("ai.u.cartesia"), used: conn.data.usage.cartesiaChars ?? 0, limit: conn.data.limits.cartesiaChars ?? 20000, suffix: t("ai.u.cartesiaSuffix"), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.eleven"), used: conn.data.usage.elevenChars ?? 0, limit: conn.data.limits.elevenChars ?? 10000, suffix: t("ai.u.elevenSuffix"), warn: t("ai.u.warnGeneric") },
        { label: t("ai.u.groq"), used: conn.data.usage.transcriptionMinutes, limit: conn.data.limits.transcriptionMinutes, suffix: t("ai.u.groqSuffix"), warn: t("ai.u.warnGeneric") },
      ]
    : [];
  const numLoc = localeOf(getLang());
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" aria-label={t("ai.title")}>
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
    const inside = (target: EventTarget | null) => {
      const node = target as Node | null;
      return !!node && refs.some((r) => r.current?.contains(node));
    };
    const onDown = (e: PointerEvent) => { if (!inside(e.target)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const onScroll = (e: Event) => { if (!inside(e.target)) onClose(); };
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
    <article className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-lg font-extrabold text-[var(--text)]">{n.productName}</h4>
          <p className="text-sm text-[var(--dim)]">{n.retailer}{n.groupBuyId ? ` · ${t("neg.groupLeverage")}` : ""}</p>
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
        <div className="mt-3 grid gap-1.5">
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
  const create = useMutation({
    mutationFn: async () => api.createNegotiation({
      productName: product.trim(),
      retailer: retailer.trim(),
      ...(parseEurToCents(target) != null ? { targetPriceCents: parseEurToCents(target)! } : {}),
    }),
    onSuccess: () => { setProduct(""); setRetailer(""); setTarget(""); setMsg(null); queryClient.invalidateQueries(); },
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
      <form className="grid gap-3 rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (product.trim().length >= 2 && retailer.trim()) create.mutate(); }}>
        <Field label={t("form.productName")}><input aria-label={t("form.productName")} {...FIELDS.createNegotiation.productName} className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} placeholder={t("neg.productPh")} /></Field>
        <Field label={t("neg.seller")}><input aria-label={t("neg.seller")} {...FIELDS.createNegotiation.retailer} className={inputCls} value={retailer} onChange={(e) => setRetailer(e.target.value)} placeholder={t("neg.sellerPh")} /></Field>
        <Field label={t("neg.target")}><input aria-label={t("neg.target")} className={inputCls} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="180" /></Field>
        <div className="sm:col-span-3">
          <button type="submit" className={btnPrimary} disabled={create.isPending || product.trim().length < 2 || !retailer.trim()}>
            <Sparkles className="h-4 w-4" aria-hidden /> {create.isPending ? t("neg.preparing") : t("neg.prepare")}
          </button>
        </div>
      </form>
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
      const best = deal.offers[0];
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
    <article className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
      productName: d.query,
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
      <div className="grid gap-3 rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
                  <Users className="h-4 w-4" aria-hidden /> {d.query}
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
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#171321] via-[#3d2320] to-[#5a342e] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.25)]">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><Crown className="h-6 w-6" aria-hidden /></span>
          <h2 className="font-display mt-3 text-3xl font-black tracking-tight">{t("premium.title")}</h2>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-white/85">{t("premium.intro")}</p>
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" aria-label={t("auth.setupTitle")}>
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
function AiConnectionsPage({ go }: { go: (t: Tab) => void }) {
  useLang();
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <button type="button" onClick={() => go("profile")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("conn.back")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("conn.back")}
      </button>
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#cdf463]/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#cdf463] text-black shadow-lg"><Plug className="h-6 w-6" aria-hidden /></span>
          <h2 className="font-display text-3xl font-black tracking-tight">{t("nav.connections")}</h2>
        </div>
      </div>
      <AiConnections />
      <OAuthSetupSection />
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" aria-label={t("auth.title")}>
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
      <section aria-label={t("share.cardBtn")} className="rounded-[28px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] p-5 text-white shadow-[var(--shadow-card)]">
        <p className="owlget-logo font-display flex items-center gap-2 text-xl leading-none"><OwlMark size={22} className="shrink-0" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
        <p className="font-display mt-4 text-4xl font-black tracking-tight text-[#cdf463]">{savedCents != null ? fmt(savedCents) : "—"}</p>
        <p className="mt-1 text-sm font-semibold text-white/75">{t("share.cardBody")}</p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#cdf463] px-5 text-sm font-extrabold text-black transition-transform active:scale-95"
          onClick={() => { if (savedCents != null) void shareText("Owlget", t("home.shareText", { amount: fmt(savedCents) })); }}
        >
          <Share2 className="h-4 w-4" aria-hidden /> {t("share.cardBtn")}
        </button>
      </section>
      <section aria-label={t("share.inviteTitle")} className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
    <section aria-label={t("ref.title")} className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <p className="flex items-center gap-2 font-display text-lg font-extrabold text-[var(--text)]"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e3d7ff] text-black"><UserPlus className="h-5 w-5" aria-hidden /></span> {t("ref.title")}</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t("ref.body")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {canShare && (
          <button type="button" onClick={() => { void navigator.share({ title: "OWLGET.", text }).catch(() => undefined); }} className={`${btnCls} bg-[#171321] text-white`}>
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
    <section aria-label={t("share.title")} className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] p-5 text-white shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="owlget-logo font-display flex items-center gap-2 text-lg leading-none"><OwlMark size={22} beak="#b8e62e" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
        <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">{t("footer.slogan")}</span>
      </div>
      <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-white/60">{t("share.title")}</p>
      <p className="font-display mt-1 text-[42px] font-black leading-none tabular-nums">{fmt(savedCents)}</p>
      <p className="mt-2 text-sm font-medium text-white/75">{t("share.sub", { deals: String(dealCount), owned: String(ownedCount) })}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {canShare && (
          <button type="button" onClick={share} className={`${btnCls} bg-[#cdf463] text-black shadow-lg`}>
            <Share2 className="h-4 w-4" aria-hidden /> {t("share.cta")}
          </button>
        )}
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp — ${t("share.cta")}`} className={`${btnCls} bg-white/10 text-white ring-1 ring-white/25`}>
          <WhatsAppIcon className="h-5 w-5" /> WhatsApp
        </a>
        <button type="button" onClick={copy} className={`${btnCls} bg-white/10 text-white ring-1 ring-white/25`}>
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
  const [exportMsg, setExportMsg] = useState<string | null>(null);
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
  const [purgeMsg, setPurgeMsg] = useState<string | null>(null);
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

  const initial = (form.name.trim() || "O").charAt(0).toUpperCase();

  const [screen, setScreen] = useState<"hub" | "edit" | "roadmap">("hub");
  const accessQ = useQuery({ queryKey: ["access"], queryFn: () => api.getAccessInfo({}) });
  const dashQ = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const loyQ = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const wishQ = useQuery({ queryKey: ["wishlist"], queryFn: () => api.listWishlist({}) });
  const ownedQ = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const dealsQ = useQuery({ queryKey: ["deals"], queryFn: () => api.listDealRequests({}) });
  const threadsQ = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  const extrasQ = useQuery({ queryKey: ["money-extras"], queryFn: () => api.listMoneyExtras({}) });
  if (screen === "roadmap") {
    return (
      <div className="grid gap-4">
        <div><button type="button" className={btnGhost} onClick={() => setScreen("hub")}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("prof.back")}</button></div>
        <RoadmapView />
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
    const goal = extrasQ.data?.goals[0];
    const budget = d?.monthlyBudgetCents ?? null;
    const spendPct = budget != null && budget > 0 ? Math.min(1, (d?.monthSpendCents ?? 0) / budget) : 0;
    const ringC = 2 * Math.PI * 26;
    const quick: { label: string; icon: ReactNode; action: () => void; bg: string }[] = [
      { label: t("prof.qaAsk"), icon: <MessageCircle className="h-6 w-6" aria-hidden />, action: () => ask(""), bg: "bg-[#cdf463]" },
      { label: t("prof.qaScan"), icon: <Camera className="h-6 w-6" aria-hidden />, action: () => go("deals"), bg: "bg-[#e3d7ff]" },
      { label: t("prof.qaDeals"), icon: <Tag className="h-6 w-6" aria-hidden />, action: () => go("deals"), bg: "bg-[#fdeeda]" },
      { label: t("prof.qaNego"), icon: <MessagesSquare className="h-6 w-6" aria-hidden />, action: () => go("deals"), bg: "bg-[#ffd9e8]" },
    ];
    const liveCards: { label: string; value: string; sub: string; icon: ReactNode; bg: string; action: () => void; badge?: string }[] = [
      { label: t("wid.drops"), value: drops.length ? String(drops.length) : "—", sub: drops.length ? drops.slice(0, 2).map((w) => w.name).join(", ") : t("wid.teach.wish"), icon: <TrendingDown className="h-5 w-5" aria-hidden />, bg: "bg-[#d3ecff]", action: () => go("wishlist") },
      { label: t("wid.protection"), value: fmt(d?.protectionPendingCents ?? 0), sub: t("prof.watchingN", { n: String(watching) }), icon: <ShieldCheck className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]", action: () => go("library") },
      { label: t("wid.negotiations"), value: String(d?.activeNegotiations ?? 0), sub: t("wid.negotiationsBody"), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#ffd9e8]", action: () => go("deals"), ...(unread > 0 ? { badge: t("prof.unread", { n: String(unread) }) } : {}) },
      { label: t("wid.loyalty"), value: loyQ.data ? fmt(loyQ.data.totalPointsValueCents) : "—", sub: t("loy.title"), icon: <Plane className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]", action: () => go("loyalty") },
      { label: t("wid.gift"), value: loyQ.data ? fmt(loyQ.data.giftTotalCents) : "—", sub: t("gift.title"), icon: <Gift className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]", action: () => go("loyalty") },
      { label: t("wid.streak"), value: goal ? `${Math.min(100, Math.round((goal.savedCents / Math.max(1, goal.targetCents)) * 100))}%` : "—", sub: goal ? `${goal.name} · ${t("prof.goalOf", { saved: fmt(goal.savedCents), target: fmt(goal.targetCents) })}` : t("wid.teach.generic"), icon: <PiggyBank className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb59d]", action: () => go("money") },
    ];
    type Act = { icon: ReactNode; title: string; sub: string; at: number; action: () => void };
    const acts: Act[] = [
      ...(dealsQ.data?.deals ?? []).map((dl): Act => ({ icon: <Tag className="h-4 w-4" aria-hidden />, title: dl.query, sub: fmtDate(new Date(dl.createdAt).toISOString().slice(0, 10)), at: new Date(dl.createdAt).getTime(), action: () => go("deals") })),
      ...(ownedQ.data?.items ?? []).map((o): Act => ({ icon: <PackageCheck className="h-4 w-4" aria-hidden />, title: o.name, sub: fmtDate(o.purchaseDate), at: new Date(o.createdAt).getTime(), action: () => go("library") })),
      ...(wishQ.data?.items ?? []).map((w): Act => ({ icon: <Heart className="h-4 w-4" aria-hidden />, title: w.name, sub: fmtDate(new Date(w.createdAt).toISOString().slice(0, 10)), at: new Date(w.createdAt).getTime(), action: () => go("wishlist") })),
    ].sort((a, b) => b.at - a.at).slice(0, 6);
    const rows: { label: string; icon: ReactNode; action: () => void; bg: string }[] = [
      { label: t("prof.edit"), icon: <Pencil className="h-5 w-5" aria-hidden />, action: () => setScreen("edit"), bg: "bg-[#e3d7ff]" },
      { label: t("prof.loyalty"), icon: <Plane className="h-5 w-5" aria-hidden />, action: () => go("loyalty"), bg: "bg-[#d3ecff]" },
      { label: t("prof.gift"), icon: <Gift className="h-5 w-5" aria-hidden />, action: () => go("loyalty"), bg: "bg-[#fdeeda]" },
      { label: t("prof.card"), icon: <CreditCard className="h-5 w-5" aria-hidden />, action: () => go("loyalty"), bg: "bg-[#cdf463]" },
      // The roadmap is the owner's private business tool: it is only
      // offered to the owner (anonymous owner session or owner account).
      ...(accessQ.data && accessQ.data.signedIn && !accessQ.data.isOwner ? [] : [{ label: t("prof.roadmap"), icon: <MapIcon className="h-5 w-5" aria-hidden />, action: () => setScreen("roadmap"), bg: "bg-[#ffd9e8]" }]),
      { label: t("prof.connectionsRow"), icon: <Plug className="h-5 w-5" aria-hidden />, action: () => go("connections"), bg: "bg-[#ffb59d]" },
      { label: t("prof.premiumRow"), icon: <Crown className="h-5 w-5" aria-hidden />, action: () => go("premium"), bg: "bg-[#ffe9a8]" },
    ];
    return (
      <div className="mx-auto grid w-full max-w-3xl gap-4">
        {/* Greeting */}
        <div className="flex items-center gap-3.5 px-1">
          <AvatarDisplay avatar={form.avatar} avatarColor={form.avatarColor} name={form.name} customUrl={null} sizeCls="h-12 w-12" textCls="text-xl" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--dim)]">{greet},</p>
            <h2 className="font-display truncate text-[26px] font-black leading-tight text-[var(--text)]">{firstName}</h2>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-[var(--dim)]" aria-hidden><OwlMark size={22} beak="#b8e62e" /></span>
        </div>

        {/* Get-started checklist lives here now, not on the homepage —
            it renders nothing once every step is done or dismissed. */}
        <OnboardingChecklist go={go} ask={ask} profile={profile} />

        {/* Balance hero */}
        <section aria-label={t("prof.statSaved")} className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] p-5 text-white shadow-[var(--shadow-card)] sm:p-6">
          <p className="text-xs font-extrabold uppercase tracking-widest text-white/60">{t("prof.statSaved")}</p>
          <p className="font-display mt-1 text-[42px] font-black leading-none tabular-nums"><CountUpMoney cents={d ? d.totalSavedCents : null} /></p>
          <svg viewBox="0 0 260 56" className="mt-3 w-full" aria-hidden="true" preserveAspectRatio="none" style={{ height: 56 }}>
            <polyline points={sparkPts} fill="none" stroke="#cdf463" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="mt-3 flex flex-wrap gap-2">
            {(d?.protectionPendingCents ?? 0) > 0 && <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">{t("wid.protection")}: {fmt(d!.protectionPendingCents)}</span>}
            {(d?.negotiatedSavingsCents ?? 0) > 0 && <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">{t("wid.negotiations")}: {fmt(d!.negotiatedSavingsCents)}</span>}
            {(d?.protectionReceivedCents ?? 0) > 0 && <span className="rounded-full bg-[#cdf463] px-3 py-1.5 text-xs font-extrabold text-black">{t("wid.protection")}: {fmt(d!.protectionReceivedCents)}</span>}
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">{t("prof.statDeals")}: {d?.dealCount ?? 0} · {t("prof.statOwned")}: {d?.ownedCount ?? 0}</span>
          </div>
        </section>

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
              <button key={c.label} type="button" onClick={c.action} aria-label={c.label} className={`relative w-40 shrink-0 snap-start rounded-[24px] p-4 text-left text-[#171321] shadow-[0_14px_30px_rgba(23,18,33,0.12)] ring-1 ring-black/5 transition-transform active:scale-[0.97] ${c.bg}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">{c.icon}</span>
                  {c.badge && <span className="rounded-full bg-[#171321] px-2 py-0.5 text-[10px] font-extrabold text-white">{c.badge}</span>}
                </span>
                <span className="mt-3 block text-[11px] font-extrabold uppercase tracking-wider opacity-60">{c.label}</span>
                <span className="font-display block truncate text-[22px] font-black leading-tight">{c.value}</span>
                <span className="mt-0.5 line-clamp-2 block text-xs font-medium opacity-75">{c.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Budget ring + subscriptions */}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => go("money")} aria-label={t("wid.budget")} className="flex items-center gap-3 rounded-[24px] bg-[var(--surface)] p-4 text-left shadow-[var(--shadow-card)] transition-transform active:scale-[0.98]">
            <span className="relative h-16 w-16 shrink-0">
              <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
                <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface-2)" strokeWidth="7" />
                <circle cx="32" cy="32" r="26" fill="none" stroke="#7cb518" strokeWidth="7" strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - spendPct)} className="transition-all duration-700" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-black text-[var(--text)]">{Math.round(spendPct * 100)}%</span>
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--dim)]">{t("wid.budget")}</span>
              <span className="font-display block truncate text-lg font-black text-[var(--text)]">{fmt(d?.monthSpendCents ?? 0)}</span>
              <span className="line-clamp-2 block text-xs text-[var(--dim)]">{budget != null ? t("prof.budgetLeft", { amount: fmt(Math.max(0, budget - (d?.monthSpendCents ?? 0))), total: fmt(budget) }) : t("prof.noBudget")}</span>
            </span>
          </button>
          <button type="button" onClick={() => go("money")} aria-label={t("wid.subs")} className="rounded-[24px] bg-[var(--surface)] p-4 text-left shadow-[var(--shadow-card)] transition-transform active:scale-[0.98]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)]"><Wallet className="h-5 w-5" aria-hidden /></span>
            <span className="mt-2.5 block text-[11px] font-extrabold uppercase tracking-wider text-[var(--dim)]">{t("wid.subs")}</span>
            <span className="font-display block truncate text-lg font-black text-[var(--text)]">{fmt(d?.subscriptionMonthlyCents ?? 0)}<span className="text-xs font-bold text-[var(--dim)]">/mo</span></span>
            <span className="block text-xs text-[var(--dim)]">{d?.activeSubscriptions ?? 0} × {t("wid.subs")}</span>
          </button>
        </div>

        {/* Recent activity */}
        <section aria-label={t("prof.activity")} className="overflow-hidden rounded-[28px] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <h3 className="font-display px-4 pb-1 pt-4 text-base font-extrabold text-[var(--text)]">{t("prof.activity")}</h3>
          {acts.length === 0 && <p className="px-4 pb-4 pt-1 text-sm text-[var(--dim)]">{t("prof.activityEmpty")}</p>}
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

        <section className="overflow-hidden rounded-[28px] bg-[var(--surface)] shadow-[var(--shadow-card)]">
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
      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-4">
          <AvatarDisplay avatar={form.avatar} avatarColor={form.avatarColor} name={form.name} customUrl={null} sizeCls="h-16 w-16" textCls="text-2xl" />
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">{form.name.trim() || t("profile.title")}</h2>
            <p className="text-sm text-[var(--dim)]">{form.email.trim() || t("profile.noEmail")} · {t("profile.stored")}</p>
          </div>
        </div>
      </section>

      <AccountSection profile={profile} onProfileSync={onSaved} />

      <form className="grid gap-4 rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) { setMsg(t("profile.errName")); return; } if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setMsg(t("profile.errEmail")); return; } if (budget.trim() && parseEurToCents(budget) == null) { setMsg(t("profile.errBudget")); return; } save.mutate(); }}>
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("profile.details")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("profile.name")}><input aria-label={t("profile.nameAria")} {...FIELDS.updateProfile.name} className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("profile.phName")} /></Field>
          <Field label={t("profile.email")}><input aria-label={t("profile.emailAria")} {...FIELDS.updateProfile.email} type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></Field>
          <Field label={t("profile.country")}><input aria-label={t("profile.countryAria")} {...FIELDS.updateProfile.country} className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder={t("profile.phCountry")} /></Field>
          <div>
            <label htmlFor="profile-currency" className={labelCls}>{t("profile.currency")}</label>
            <select id="profile-currency" className={inputCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              <option value="EUR">{t("cur.EUR")}</option><option value="GBP">{t("cur.GBP")}</option><option value="USD">{t("cur.USD")}</option><option value="CHF">{t("cur.CHF")}</option>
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
          <Field label={t("profile.budgetGoal")}><input aria-label={t("profile.budgetAria")} className={inputCls} inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 1200" /></Field>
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
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("profile.voice")}</h3>
        <VoiceSettings prefs={{ voiceOn: form.voiceOn, voiceRate: form.voiceRate }} onChange={(p) => setForm({ ...form, voiceOn: p.voiceOn, voiceRate: p.voiceRate })} />
        <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("auto.title")}</h3>
        <p className="-mt-2 text-sm text-[var(--dim)]">{t("auto.intro")}</p>
        <div className="grid gap-2">
          <Toggle label={t("auto.master")} hint={t("auto.masterHint")} checked={form.autopilot} onChange={(v) => setForm({ ...form, autopilot: v })} />
          {form.autopilot && (
            <>
              <Toggle label={t("auto.priceChecks")} hint={t("auto.priceChecksHint")} checked={form.autoPriceChecks} onChange={(v) => setForm({ ...form, autoPriceChecks: v })} />
              <Toggle label={t("auto.negotiation")} hint={t("auto.negotiationHint")} checked={form.autoNegotiation} onChange={(v) => setForm({ ...form, autoNegotiation: v })} />
              <Toggle label={t("auto.protection")} hint={t("auto.protectionHint")} checked={form.autoProtection} onChange={(v) => setForm({ ...form, autoProtection: v })} />
              <Toggle label={t("auto.receipts")} hint={t("auto.receiptsHint")} checked={form.autoReceipts} onChange={(v) => setForm({ ...form, autoReceipts: v })} />
              <Toggle label={t("auto.reminders")} hint={t("auto.remindersHint")} checked={form.autoReminders} onChange={(v) => setForm({ ...form, autoReminders: v })} />
              <Toggle label={t("auto.dealRefresh")} hint={t("auto.dealRefreshHint")} checked={form.autoDealRefresh} onChange={(v) => setForm({ ...form, autoDealRefresh: v })} />
            </>
          )}
        </div>
        <p className="text-xs leading-relaxed text-[var(--dim)]">{t("auto.limits")}</p>
        {msg && <p role="status" className="text-sm font-medium text-[var(--text)]">{msg}</p>}
        <div><button type="submit" className={btnPrimary} disabled={save.isPending}>{save.isPending ? t("profile.saving") : t("profile.save")}</button></div>
      </form>

      <section className="grid gap-2 rounded-[28px] bg-[var(--surface)] p-3 shadow-[var(--shadow-card)]">
        <button type="button" onClick={() => go("connections")} className="flex min-h-14 items-center gap-3 rounded-[20px] px-3 text-left transition-colors hover:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)]"><Sparkles className="h-5 w-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[var(--text)]">{t("nav.connections")}</span>
            <span className="block truncate text-xs text-[var(--dim)]">{t("profile.connHint")}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
        </button>
        <button type="button" onClick={() => go("premium")} className="flex min-h-14 items-center gap-3 rounded-[20px] px-3 text-left transition-colors hover:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#cdf463] text-black"><Crown className="h-5 w-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[var(--text)]">{t("premium.title")}</span>
            <span className="block truncate text-xs text-[var(--dim)]">{t("profile.premiumHint")}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--dim)] rtl:rotate-180" aria-hidden />
        </button>
      </section>

      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Download className="h-5 w-5" aria-hidden /> {t("data.title")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("data.body")}</p>
        <button type="button" className={`${btnGhost} mt-3`} onClick={() => exportData.mutate()} disabled={exportData.isPending}>
          <Download className="h-4 w-4" aria-hidden /> {exportData.isPending ? t("data.exporting") : t("data.export")}
        </button>
        {exportMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{exportMsg}</p>}
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t("data.purgeBody")}</p>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => purge.mutate()} disabled={purge.isPending}>
            <Sparkles className="h-4 w-4" aria-hidden /> {purge.isPending ? t("data.purging") : t("data.purge")}
          </button>
          {purgeMsg && <p role="status" className="mt-2 text-sm font-medium text-[var(--text)]">{purgeMsg}</p>}
        </div>
      </section>

      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
const INFO_ART: Record<InfoPage, { gradient: string; darkText?: boolean; icon: ReactNode }> = {
  features: { gradient: "bg-gradient-to-br from-[#ffd9e8] to-[#e3d7ff]", darkText: true, icon: <Sparkles className="h-6 w-6" aria-hidden /> },
  about: { gradient: "bg-gradient-to-br from-[#3d2320] to-[#5a342e]", icon: <OwlMark size={26} beak="#cdf463" /> },
  careers: { gradient: "bg-gradient-to-br from-[#e3d7ff] to-[#d3ecff]", darkText: true, icon: <Users className="h-6 w-6" aria-hidden /> },
  contact: { gradient: "bg-gradient-to-br from-[#ff9d87] to-[#ffb3c7]", darkText: true, icon: <Mail className="h-6 w-6" aria-hidden /> },
  help: { gradient: "bg-gradient-to-br from-[#cdf463] to-[#b8e62e]", darkText: true, icon: <LifeBuoy className="h-6 w-6" aria-hidden /> },
  trust: { gradient: "bg-gradient-to-br from-[#d3ecff] to-[#e3d7ff]", darkText: true, icon: <ShieldCheck className="h-6 w-6" aria-hidden /> },
  privacy: { gradient: "bg-gradient-to-br from-[#d3ecff] to-[#cdf463]", darkText: true, icon: <ShieldCheck className="h-6 w-6" aria-hidden /> },
  terms: { gradient: "bg-gradient-to-br from-[#fdeeda] to-[#ffd9e8]", darkText: true, icon: <ListChecks className="h-6 w-6" aria-hidden /> },
  app: { gradient: "bg-gradient-to-br from-[#171321] to-[#3d2320]", icon: <Download className="h-6 w-6" aria-hidden /> },
  affiliate: { gradient: "bg-gradient-to-br from-[#f5b04c] to-[#ff9d87]", darkText: true, icon: <HandCoins className="h-6 w-6" aria-hidden /> },
  imprint: { gradient: "bg-gradient-to-br from-[#fdeeda] to-[#e3d7ff]", darkText: true, icon: <Mail className="h-6 w-6" aria-hidden /> },
  deploy: { gradient: "bg-gradient-to-br from-[#171321] to-[#2a1620]", icon: <Sparkles className="h-6 w-6" aria-hidden /> },
};

function InfoView({ page, go, ask }: { page: InfoPage; go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const title = t(`info.${page}.title`);
  const body = t(`info.${page}.body`).split("\n");
  const art = INFO_ART[page];
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <button type="button" onClick={() => go("home")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)]" aria-label={t("info.back")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t("info.back")}
      </button>
      <div className={`relative overflow-hidden rounded-[28px] ${art.gradient} ${art.darkText ? "text-[#171321]" : "text-white"} p-6 shadow-[0_24px_60px_rgba(0,0,0,0.22)]`}>
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative flex items-center gap-3.5">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg ${art.darkText ? "bg-[#171321] text-white" : "bg-[#cdf463] text-black"}`}>{art.icon}</span>
          <h2 className="font-display text-3xl font-black tracking-tight">{title}</h2>
        </div>
      </div>
      <article className="rounded-[28px] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="mt-4 grid gap-3">
          {body.map((p, i) => p.startsWith("## ")
            ? (<h3 key={`${i}-${p.slice(3, 24)}`} className="font-display mt-2 text-lg font-extrabold tracking-tight text-[var(--text)]">{p.slice(3)}</h3>)
            : (<p key={`${i}-${p.slice(0, 32)}`} className="text-[15px] leading-relaxed text-[var(--text)]">{p}</p>))}
        </div>
        {page === "features" && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => go("deals")}>{t("feat.compare.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("wishlist")}>{t("feat.track.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("library")}>{t("feat.products.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("money")}>{t("feat.money.t")}</button>
            <button type="button" className={btnGhost} onClick={() => go("lists")}>{t("feat.together.t")}</button>
            <button type="button" className={btnGhost} onClick={() => ask("")}>{t("chat.title")}</button>
          </div>
        )}
        {page === "contact" && (
          <div className="mt-5"><button type="button" className={btnPrimary} onClick={() => ask("")}>{t("info.openChat")}</button></div>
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
    { id: "library", label: t("sec.own"), icon: <LibraryBig className="h-4 w-4" aria-hidden /> },
    { id: "sell", label: t("sec.sell"), icon: <Tag className="h-4 w-4" aria-hidden /> },
    { id: "money", label: t("sec.money"), icon: <Wallet className="h-4 w-4" aria-hidden /> },
    { id: "loyalty", label: t("sec.loyalty"), icon: <Plane className="h-4 w-4" aria-hidden /> },
    { id: "lists", label: t("sec.together"), icon: <ListChecks className="h-4 w-4" aria-hidden /> },
    { id: "plan", label: t("nav.plan"), icon: <MapIcon className="h-4 w-4" aria-hidden /> },
    { id: "profile", label: t("nav.profile"), icon: <User className="h-4 w-4" aria-hidden /> },
  ];
}

// ---------------------------------------------------------- Section helpers
// Each top section owns one brand colour: it tints the active header
// nav pill, the section's sub-tab pill and its hero accents, so moving
// between sections feels like walking through one colourful app.
export const NAV_ACTIVE: Partial<Record<Tab, string>> = {
  deals: "bg-[#cdf463] text-black",
  library: "bg-[#e3d7ff] text-black",
  sell: "bg-[#ffb3c7] text-black",
  money: "bg-[#7cb518] text-white",
  loyalty: "bg-[#ff9d87] text-black",
  lists: "bg-[#ffb3c7] text-black",
};

// Every top section opens with the same kind of banner: a vivid
// brand-palette gradient, a big display headline, real product
// photography where the section has it, tappable action chips and —
// on the personal sections — a live "Ask Owlget" text box that hands
// the typed request straight to the chat. Fixed brand colours (like
// the home hero), so it looks identical in dark and light mode, and
// the entrance reuses the site's one .hero-in fade-rise sequence.
export const HERO_PASTELS = ["#cdf463", "#e3d7ff", "#ffd9e8", "#fdeeda", "#d3ecff", "#ffb59d"];

function SectionHero({
  badge, title, sub, gradient, darkText = false, icon, photos, ask, chips, children,
}: {
  badge: string;
  title: string;
  sub: string;
  gradient: string;
  darkText?: boolean;
  icon: ReactNode;
  photos?: { src: string; alt: string }[];
  ask?: (text: string) => void;
  chips?: { label: string; icon?: ReactNode; onClick: () => void }[];
  children?: ReactNode;
}) {
  useLang();
  const [text, setText] = useState("");
  const askId = `hero-ask-${badge.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  const ink = darkText ? "text-[#171321]" : "text-white";
  const subInk = darkText ? "text-[#171321]/70" : "text-white/85";
  const tilts = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];
  return (
    <section className={`relative overflow-hidden rounded-[32px] ${gradient} ${ink} shadow-[0_24px_60px_rgba(0,0,0,0.22)]`}>
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/15" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-black/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-10 right-3 opacity-[0.09]"><OwlMark size={108} beak="#cdf463" /></span>
      <div className="relative p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className={`hero-in flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg ${darkText ? "bg-[#171321] text-white" : "bg-[#cdf463] text-black"}`}>{icon}</span>
          <div className="min-w-0">
            <p className={`hero-in inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest ${darkText ? "bg-[#171321] text-white" : "bg-white/15 text-white ring-1 ring-white/25"}`} style={{ "--hero-delay": "50ms" } as CSSProperties}>{badge}</p>
            <h2 className="hero-in font-display mt-2 text-[30px] font-black leading-[1.02] tracking-tight sm:text-4xl" style={{ "--hero-delay": "120ms" } as CSSProperties}>{title}</h2>
            <p className={`hero-in mt-1.5 line-clamp-3 max-w-lg text-[15px] font-medium leading-relaxed ${subInk}`} style={{ "--hero-delay": "200ms" } as CSSProperties}>{sub}</p>
          </div>
        </div>
        {photos && photos.length > 0 && (
          <div className="hero-in mt-5 flex gap-2.5" style={{ "--hero-delay": "280ms" } as CSSProperties}>
            {photos.map((p, i) => (
              <img key={p.alt} src={p.src} alt={p.alt} loading="lazy" className={`h-20 min-w-0 flex-1 rounded-2xl object-cover shadow-lg ring-1 ring-white/40 transition-transform duration-500 hover:rotate-0 sm:h-24 ${tilts[i % tilts.length]}`} />
            ))}
          </div>
        )}
        {children}
        {ask && (
          <form
            className="hero-in mt-5 flex max-w-xl items-center gap-2"
            style={{ "--hero-delay": "340ms" } as CSSProperties}
            onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text.trim()); }}
          >
            <label htmlFor={askId} className="sr-only">{t("hero.ask")}</label>
            <input
              id={askId}
              className="min-h-[50px] min-w-0 flex-1 rounded-full border-0 bg-white px-5 text-base font-medium text-black shadow-[0_10px_24px_rgba(0,0,0,0.15)] placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
              placeholder={t("hero.ask")}
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" disabled={!text.trim()} aria-label={t("chat.send")} className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-[#171321] text-white shadow-lg transition-transform active:scale-95 disabled:opacity-40">
              <Send className="h-5 w-5" aria-hidden />
            </button>
          </form>
        )}
        {chips && chips.length > 0 && (
          <div className="hero-in mt-4 flex flex-wrap gap-2" style={{ "--hero-delay": "410ms" } as CSSProperties}>
            {chips.map((c) => (
              <button key={c.label} type="button" onClick={c.onClick} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold shadow-sm transition-transform active:scale-95 ${darkText ? "bg-[#171321]/10 text-[#171321] ring-1 ring-[#171321]/15 hover:bg-[#171321]/15" : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"}`}>
                {c.icon} {c.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function SubTabs({ tabs, value, onChange, activeCls }: { tabs: { id: string; label: string }[]; value: string; onChange: (id: string) => void; activeCls?: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
      {tabs.map((tb) => (
        <button key={tb.id} type="button" role="tab" aria-selected={value === tb.id} onClick={() => onChange(tb.id)} className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold shadow-sm transition-transform active:scale-95 ${value === tb.id ? (activeCls ?? "bg-[var(--text)] text-[var(--bg)]") : "bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>{tb.label}</button>
      ))}
    </div>
  );
}

export function PriceHistoryCard({ query }: { query: string }) {
  useLang();
  const hist = useQuery({ queryKey: ["price-history", query], queryFn: () => api.getPriceHistory({ query }) });
  const pts = hist.data?.points ?? [];
  if (hist.isPending || pts.length === 0) return null;
  const prices = pts.map((x) => x.priceCents);
  const min = Math.min(...prices); const max = Math.max(...prices); const range = Math.max(1, max - min);
  const coords = pts.map((x, i) => `${(i / Math.max(1, pts.length - 1)) * 260 + 10},${44 - ((x.priceCents - min) / range) * 34 + 4}`).join(" ");
  return (
    <div className="mt-3 rounded-[20px] bg-[var(--surface-2)] p-3">
      <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]"><TrendingDown className="h-4 w-4" aria-hidden /> {t("hist.title")} · {t("hist.points", { n: String(pts.length) })}</p>
      <svg viewBox="0 0 280 52" className="mt-1 w-full" role="img" aria-label={t("hist.title")}>
        <polyline points={coords} fill="none" stroke="#7cb518" strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((x, i) => (<circle key={i} cx={(i / Math.max(1, pts.length - 1)) * 260 + 10} cy={44 - ((x.priceCents - min) / range) * 34 + 4} r="3" fill="#7cb518" />))}
      </svg>
      <p className="text-xs text-[var(--dim)]">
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
    mutationFn: async (args: { q: string; url?: string }) => api.runDealSearch({ query: args.q, language: localeOf(getLang()), ...(args.url ? { inputUrl: args.url } : {}) }),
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
const HUB_KIND_STYLE: Record<string, { bg: string; label: string }> = {
  buyer: { bg: "bg-[#cdf463]", label: "#" },
  group: { bg: "bg-[#d3ecff]", label: "#" },
  household: { bg: "bg-[#ffd9e8]", label: "#" },
  community: { bg: "bg-[#fdeeda]", label: "#" },
  dm: { bg: "bg-[#e3d7ff]", label: "@" },
  seller: { bg: "bg-[#ffb3c7]", label: "€" },
};

function NegotiateHub({ go }: { go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const [sel, setSel] = useState<HubThreadSel>(null);
  const [q, setQ] = useState("");
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}), refetchInterval: 5000 });
  const negs = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  const [roomTitle, setRoomTitle] = useState("");
  const [roomKind, setRoomKind] = useState<"buyer" | "group" | "household" | "community" | "dm">("buyer");
  const create = useMutation({
    mutationFn: async () => api.createThread({ kind: roomKind, title: roomTitle.trim() }),
    onSuccess: (r) => { setRoomTitle(""); queryClient.invalidateQueries({ queryKey: ["threads"] }); setSel({ kind: "room", id: r.id }); },
  });
  const allThreads = threads.data?.threads ?? [];
  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());
  const sellerThreads = allThreads.filter((th) => th.kind === "seller" && match(`${th.title} ${th.productName ?? ""}`));
  const dmThreads = allThreads.filter((th) => th.kind === "dm" && match(th.title));
  const channels = allThreads.filter((th) => th.kind !== "seller" && th.kind !== "dm" && match(th.title));
  const sellerList = (negs.data?.negotiations ?? []).filter((n) => match(`${n.retailer} ${n.productName}`));
  const totalUnread = allThreads.reduce((n, th) => n + th.unreadCount, 0);

  const threadRow = (th: (typeof allThreads)[number]) => {
    const style = HUB_KIND_STYLE[th.kind] ?? HUB_KIND_STYLE.buyer!;
    const active = sel?.kind === "room" && sel.id === th.id;
    return (
      <button key={th.id} type="button" onClick={() => setSel({ kind: "room", id: th.id })} aria-current={active ? "true" : undefined} aria-label={`${t("hub.open")}: ${th.title}`} className={`flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 text-left transition-all active:scale-[0.99] ${active ? "bg-[var(--text)] text-[var(--bg)] shadow-md" : "bg-[var(--surface-2)] hover:brightness-105"}`}>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-black text-black ${style.bg}`}>{th.kind === "dm" || th.kind === "seller" ? th.title.charAt(0).toUpperCase() : style.label}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{th.title}</span>
          <span className={`block truncate text-xs ${active ? "opacity-70" : "text-[var(--dim)]"}`}>{th.kind === "seller" ? (th.productName ?? t("msg.sellerInbox")) : t(`hub.kind.${th.kind}`)}{th.lastText ? ` · ${th.lastText}` : ""}</span>
        </span>
        {th.unreadCount > 0 && <span className="shrink-0 rounded-full bg-[var(--danger)] px-2 py-0.5 text-[11px] font-bold text-white">{th.unreadCount}</span>}
        <ChevronRight className={`h-4 w-4 shrink-0 rtl:rotate-180 ${active ? "opacity-70" : "text-[var(--dim)]"}`} aria-hidden />
      </button>
    );
  };

  const sectionLabel = (text: string, color: string) => (
    <h4 className="mt-5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-[var(--dim)]">
      <span className={`h-2 w-2 rounded-full ${color}`} aria-hidden /> {text}
    </h4>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[330px_minmax(0,1fr)]">
      <aside className={`${sel ? "hidden lg:block" : ""} rounded-[28px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]`} aria-label={t("msg.title")}>
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#171321] text-[#cdf463]"><MessagesSquare className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-extrabold leading-tight text-[var(--text)]">{t("msg.title")}</h3>
            <p className="truncate text-xs text-[var(--dim)]">{t("msg.sub")}</p>
          </div>
          {totalUnread > 0 && <span className="rounded-full bg-[var(--danger)] px-2.5 py-1 text-xs font-bold text-white">{totalUnread}</span>}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-full bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)]">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute h-full w-full animate-ping rounded-full bg-[#7cb518] opacity-60" aria-hidden /><span className="h-2.5 w-2.5 rounded-full bg-[#7cb518]" aria-hidden /></span>
          {t("msg.presence")}
        </div>
        <label className="sr-only" htmlFor="hub-search">{t("hub.searchPh")}</label>
        <input id="hub-search" className={`${inputCls} mt-3`} placeholder={t("hub.searchPh")} value={q} onChange={(e) => setQ(e.target.value)} />

        {sectionLabel(t("msg.catSelling"), "bg-[#ff7a59]")}
        <div className="mt-2 grid gap-1.5">
          {sellerThreads.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noSellerThreads")}</p>}
          {sellerThreads.map(threadRow)}
        </div>

        {sectionLabel(t("msg.catNegotiating"), "bg-[#7c5cd6]")}
        <div className="mt-2 grid gap-1.5">
          {sellerList.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noNegotiations")}</p>}
          {sellerList.map((n) => {
            const active = sel?.kind === "seller" && sel.id === n.id;
            return (
              <button key={n.id} type="button" onClick={() => setSel({ kind: "seller", id: n.id })} aria-current={active ? "true" : undefined} aria-label={`${t("hub.open")}: ${n.retailer}`} className={`flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 text-left transition-all active:scale-[0.99] ${active ? "bg-[var(--text)] text-[var(--bg)] shadow-md" : "bg-[var(--surface-2)] hover:brightness-105"}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3d7ff] font-display text-sm font-black text-black">{n.retailer.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{n.retailer} · {n.productName}</span>
                  <span className={`block truncate text-xs ${active ? "opacity-70" : "text-[var(--dim)]"}`}>{n.status}{n.sellerOfferCents != null ? ` · ${fmt(n.sellerOfferCents)}` : ""}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${n.status === "accepted" || n.status === "bought" ? "bg-[#cdf463] text-black" : n.status === "rejected" ? "bg-[#fecaca] text-black" : "bg-[var(--surface)] text-[var(--dim)]"}`}>{n.status}</span>
              </button>
            );
          })}
        </div>

        {sectionLabel(t("msg.catChannels"), "bg-[#7cb518]")}
        <div className="mt-2 grid gap-1.5">
          {channels.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("hub.empty")}</p>}
          {channels.map(threadRow)}
        </div>

        {sectionLabel(t("msg.catDms"), "bg-[#e3d7ff]")}
        <div className="mt-2 grid gap-1.5">
          {dmThreads.length === 0 && <p className="px-1 text-sm text-[var(--dim)]">{t("msg.noDms")}</p>}
          {dmThreads.map(threadRow)}
        </div>

        <form className="mt-5 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3" onSubmit={(e) => { e.preventDefault(); if (roomTitle.trim()) create.mutate(); }}>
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

      <div className={sel ? "" : "hidden lg:block"}>
        {sel?.kind === "room" && <HubRoom threadId={sel.id} onBack={() => setSel(null)} />}
        {sel?.kind === "seller" && <NegotiationPane negId={sel.id} onBack={() => setSel(null)} go={go} />}
        {!sel && (
          <section className="flex min-h-64 flex-col items-center justify-center rounded-[28px] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-card)]">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#cdf463] text-black"><MessagesSquare className="h-7 w-7" aria-hidden /></span>
            <p className="font-display mt-3 text-lg font-extrabold text-[var(--text)]">{t("msg.pick")}</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--dim)]">{t("msg.pickSub")}</p>
          </section>
        )}
      </div>
    </div>
  );
}

function NegotiationPane({ negId, onBack, go }: { negId: number; onBack: () => void; go: (t: Tab) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const negs = useQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
  const n = negs.data?.negotiations.find((x) => x.id === negId);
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <button type="button" className={btnGhost} onClick={onBack}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("hub.back")}</button>
      {n && (
        <div className="mt-3 grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e3d7ff] font-display text-sm font-black text-black">{n.retailer.charAt(0).toUpperCase()}</span>
            <h3 className="font-display min-w-0 flex-1 truncate text-xl font-extrabold text-[var(--text)]">{n.retailer} — {n.productName}</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]"><span className="h-2 w-2 rounded-full bg-[#f5b04c]" aria-hidden /> {t("msg.external")}</span>
          </div>
          <p className="text-sm text-[var(--dim)]">{t("hub.status", { status: n.status })}{n.sellerOfferCents != null ? ` · ${fmt(n.sellerOfferCents)}` : ""}</p>
          <p className="rounded-2xl bg-[#fde68a]/40 px-3 py-2 text-sm text-[var(--text)]">{t("hub.externalNote")}</p>
          <div className="grid gap-2" aria-live="polite">
            {n.log.map((l, i) => (
              <div key={i} className={`max-w-[85%] rounded-[20px] px-3.5 py-2.5 text-sm ${l.who === "seller" ? "bg-[var(--surface-2)] text-[var(--text)]" : "ms-auto bg-[#171321] text-white"}`}>
                <p>{l.text}</p>
                {l.priceCents != null && <p className="mt-1 text-xs font-bold">{fmt(l.priceCents)}</p>}
              </div>
            ))}
          </div>
          {counter && (
            <div className="rounded-[20px] bg-[#cdf463]/25 p-3.5">
              <p className="flex flex-wrap items-center gap-2 font-display text-base font-extrabold text-[var(--text)]">
                <Sparkles className="h-4 w-4" aria-hidden /> {t("msg.autoCounter")}
                {counter.cents != null && <span className="rounded-full bg-[#171321] px-2.5 py-0.5 text-xs font-extrabold text-white">{fmt(counter.cents)}</span>}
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
          <form className="grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3" onSubmit={(e) => { e.preventDefault(); if (replyText.trim().length >= 2) logReply.mutate(); }}>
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
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnGhost} onClick={onBack}><ArrowLeft className="h-4 w-4" aria-hidden /> {t("hub.back")}</button>
        <h3 className="font-display min-w-0 flex-1 truncate text-lg font-extrabold text-[var(--text)]">{thread?.title ?? ""}</h3>
        <button type="button" className={btnGhost} onClick={() => flags.mutate({ reported: true })}>{t("hub.report")}</button>
        <button type="button" className={btnGhost} onClick={() => flags.mutate({ blocked: !blocked })}>{blocked ? t("hub.unblock") : t("hub.block")}</button>
      </div>
      {flags.isSuccess && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{t("hub.reported")}</p>}
      {thread?.productName && <p className="mt-2 rounded-2xl bg-[var(--surface-2)] px-3 py-2 text-sm font-bold text-[var(--text)]">{thread.productName}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-label={t("msg.members")}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--text)]"><span className="h-2 w-2 rounded-full bg-[#7cb518]" aria-hidden /> Owlget · {t("msg.online")}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--text)]"><span className="h-2 w-2 rounded-full bg-[#7cb518]" aria-hidden /> {t("msg.you")} · {t("msg.online")}</span>
        {thread?.kind === "seller" && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb3c7]/50 px-2.5 py-1 text-xs font-bold text-[var(--text)]"><span className="h-2 w-2 rounded-full bg-[#9a8fa3]" aria-hidden /> {thread.title} · {t("msg.external")}</span>}
      </div>
      <div className="mt-3 grid max-h-[46vh] gap-2 overflow-y-auto pe-1" aria-live="polite">
        {(msgs.data?.messages ?? []).map((m) => (
          <div key={m.id} className={`flex max-w-[85%] flex-col ${m.who === "me" ? "ms-auto items-end" : "items-start"}`}>
            <div className={`rounded-[20px] px-3.5 py-2.5 text-sm ${m.who === "me" ? "bg-[#171321] text-white" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
              <p>{m.text}</p>
              {m.offerCents != null && <p className="mt-1 text-xs font-bold">{t("hub.offerLine", { kind: t(`hub.kindLabel.${m.offerKind ?? "offer"}`), amount: fmt(m.offerCents) })}</p>}
              <p className="mt-0.5 text-[10px] opacity-60">{new Date(m.at).toLocaleTimeString(localeOf(getLang()), { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {m.reactions.map((r) => (
                <button key={r.emoji} type="button" onClick={() => react.mutate({ messageId: m.id, emoji: r.emoji })} aria-pressed={r.mine} aria-label={`${t("msg.react")}: ${r.emoji}`} className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2 text-xs font-bold transition-transform active:scale-95 ${r.mine ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
                  <span aria-hidden>{r.emoji}</span> {r.count}
                </button>
              ))}
              <button type="button" onClick={() => setOpenReactId(openReactId === m.id ? null : m.id)} aria-expanded={openReactId === m.id} aria-label={t("msg.react")} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)] transition-transform active:scale-95">
                <Smile className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {openReactId === m.id && (
              <div className="mt-1 flex gap-1 rounded-full bg-[var(--surface)] p-1 shadow-[var(--shadow-card)] ring-1 ring-[var(--border)]" role="group" aria-label={t("msg.react")}>
                {["👍", "❤️", "🔥", "👏", "👀"].map((emoji) => (
                  <button key={emoji} type="button" onClick={() => { react.mutate({ messageId: m.id, emoji }); setOpenReactId(null); }} aria-label={`${t("msg.react")}: ${emoji}`} className="flex h-9 w-9 items-center justify-center rounded-full text-lg transition-transform hover:scale-110 active:scale-95">
                    <span aria-hidden>{emoji}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {(msgs.data?.messages ?? []).length === 0 && <p className="text-sm text-[var(--dim)]">{t("hub.empty")}</p>}
      </div>
      {blocked && <p role="alert" className="mt-3 text-sm font-bold text-[var(--danger)]">{t("hub.blocked")}</p>}
      <div className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3">
        {thread?.kind === "seller" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{t("msg.logAs")}</span>
            <div className="flex rounded-full bg-[var(--surface)] p-0.5 ring-1 ring-[var(--border)]" role="group" aria-label={t("msg.logAs")}>
              <button type="button" aria-pressed={!asBuyer} onClick={() => setAsBuyer(false)} className={`min-h-9 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${!asBuyer ? "bg-[#171321] text-white" : "text-[var(--dim)]"}`}>{t("msg.logMine")}</button>
              <button type="button" aria-pressed={asBuyer} onClick={() => setAsBuyer(true)} className={`min-h-9 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${asBuyer ? "bg-[#ff7a59] text-black" : "text-[var(--dim)]"}`}>{t("msg.logBuyer")}</button>
            </div>
            <span className="text-xs text-[var(--dim)]">{t("msg.logBuyerHint")}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="hub-their-price">{t("hub.theirPrice")}</label>
          <input id="hub-their-price" inputMode="decimal" className={`${inputCls} w-36`} placeholder={t("hub.theirPrice")} value={theirPrice} onChange={(e) => setTheirPrice(e.target.value)} />
          <button type="button" className={btnGhost} disabled={suggest.isPending || parseEurToCents(theirPrice) == null} onClick={() => suggest.mutate()}><Sparkles className="h-4 w-4" aria-hidden /> {suggest.isPending ? t("hub.suggesting") : t("hub.suggest")}</button>
        </div>
        {suggestion && (
          <div className="rounded-2xl bg-[#cdf463]/30 px-3 py-2 text-sm text-[var(--text)]">
            <p className="font-bold">{t("hub.suggestion", { amount: fmt(suggestion.cents) })}</p>
            <p className="mt-0.5">{suggestion.message}</p>
            <button type="button" className={`${btnGhost} mt-2`} onClick={() => { setText(suggestion.message); setAmount(dispMajor(suggestion.cents)); }}>{t("hub.useSuggestion")}</button>
          </div>
        )}
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !blocked) send.mutate({ text: text.trim() }); }}>
          <label className="sr-only" htmlFor="hub-compose">{t("hub.typePh")}</label>
          <textarea id="hub-compose" {...FIELDS.sendThreadMessage.text} rows={2} className={`${inputCls} w-full`} placeholder={t("hub.typePh")} value={text} onChange={(e) => setText(e.target.value)} disabled={blocked} />
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="hub-amount">{t("hub.offerPh")}</label>
            <input id="hub-amount" inputMode="decimal" className={`${inputCls} w-28`} placeholder={t("hub.offerPh")} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={blocked} />
            <button type="button" className={btnGhost} disabled={blocked || !amount.trim()} onClick={() => send.mutate({ text: text.trim() || t("hub.makeOffer"), offerKind: "offer" })}>{t("hub.makeOffer")}</button>
            <button type="button" className={btnGhost} disabled={blocked || !amount.trim()} onClick={() => send.mutate({ text: text.trim() || t("hub.counter"), offerKind: "counter" })}>{t("hub.counter")}</button>
            <button type="button" className={btnGhost} disabled={blocked} onClick={() => send.mutate({ text: text.trim() || t("hub.accept"), offerKind: "accept" })}>{t("hub.accept")}</button>
            <button type="button" className={btnGhost} disabled={blocked} onClick={() => send.mutate({ text: text.trim() || t("hub.decline"), offerKind: "decline" })}>{t("hub.decline")}</button>
            <button type="submit" className={btnPrimary} disabled={blocked || !text.trim() || send.isPending}><Send className="h-4 w-4" aria-hidden /> {t("hub.send")}</button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ShopView({ go }: { go: (t: Tab) => void }) {
  useLang();
  const [sub, setSub] = useState("deals");
  const shopTabs = [
    { id: "deals", label: t("shop.tab.deals"), icon: <Tag className="h-3.5 w-3.5" aria-hidden /> },
    { id: "wishlist", label: t("shop.tab.wishlist"), icon: <Heart className="h-3.5 w-3.5" aria-hidden /> },
    { id: "scan", label: t("shop.tab.scan"), icon: <Camera className="h-3.5 w-3.5" aria-hidden /> },
    { id: "hub", label: t("shop.tab.hub"), icon: <MessagesSquare className="h-3.5 w-3.5" aria-hidden /> },
  ];
  return (
    <div className="grid gap-4">
      <SectionHero
        badge={t("deals.ask.badge")}
        title={t("feat.compare.t")}
        sub={t("feat.compare.c")}
        gradient="bg-gradient-to-br from-[#3d2320] via-[#472335] to-[#5a342e]"
        icon={<Tag className="h-6 w-6" aria-hidden />}
        photos={[
          { src: headphonesImg, alt: t("prod.headphonesAlt") },
          { src: espressoImg, alt: t("prod.espressoAlt") },
          { src: sneakersImg, alt: t("prod.sneakersAlt") },
          { src: laptopImg, alt: t("prod.laptopAlt") },
        ]}
        chips={shopTabs.map((tb) => ({ label: tb.label, icon: tb.icon, onClick: () => setSub(tb.id) }))}
      />
      <SubTabs value={sub} onChange={setSub} activeCls="bg-[#cdf463] text-black" tabs={shopTabs} />
      {sub === "deals" && <DealsView />}
      {sub === "wishlist" && <WishlistView />}
      {sub === "scan" && <ScanPanel go={go} />}
      {sub === "hub" && <NegotiateHub go={go} />}
    </div>
  );
}

// ---------------------------------------------------------- Sell everywhere
// The seller hub: list one thing on every marketplace at once, keep
// every buyer conversation in Messages, and see views, messages,
// sales, revenue and conversion for ALL platforms in one place.
// Honest by design: no marketplace account is connected until its
// real connect flow says so (see ConnectedAccounts) — until then the
// numbers are entered/imported by the user, and Owlget never invents
// a view, a sale or a cent of revenue.
const SELL_PLATFORMS = [
  { id: "ebay", name: "eBay", home: "https://www.ebay.de" },
  { id: "kleinanzeigen", name: "Kleinanzeigen", home: "https://www.kleinanzeigen.de" },
  { id: "facebook", name: "Facebook Marketplace", home: "https://www.facebook.com/marketplace" },
  { id: "vinted", name: "Vinted", home: "https://www.vinted.de" },
  { id: "depop", name: "Depop", home: "https://www.depop.com" },
  { id: "wallapop", name: "Wallapop", home: "https://es.wallapop.com" },
  { id: "marktplaats", name: "Marktplaats", home: "https://www.marktplaats.nl" },
  { id: "willhaben", name: "willhaben", home: "https://www.willhaben.at" },
  { id: "other", name: "Other", home: "" },
] as const;
type SellPlatformId = (typeof SELL_PLATFORMS)[number]["id"];
type Listing = ApiResponse<typeof api, "listListings">["listings"][number];
type ListingChannel = Listing["channels"][number];

function platformName(id: string): string {
  return SELL_PLATFORMS.find((p) => p.id === id)?.name ?? id;
}

function SellView({ go, ask }: { go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["listings"], queryFn: () => api.listListings({}) });
  const owned = useQuery({ queryKey: ["owned"], queryFn: () => api.listOwned({}) });
  const threads = useQuery({ queryKey: ["threads"], queryFn: () => api.listThreads({}) });
  const [selThread, setSelThread] = useState<number | null>(null);
  const [ownedPick, setOwnedPick] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [platforms, setPlatforms] = useState<SellPlatformId[]>(["ebay", "kleinanzeigen"]);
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
        <HubRoom threadId={selThread} onBack={() => setSelThread(null)} />
      </div>
    );
  }

  const totals = data.data?.totals;
  const statCards = totals ? [
    { label: t("sell.statViews"), value: String(totals.views), icon: <Search className="h-5 w-5" aria-hidden />, bg: "bg-[#d3ecff]" },
    { label: t("sell.statMessages"), value: String(totals.messages), icon: <MessagesSquare className="h-5 w-5" aria-hidden />, bg: "bg-[#ffb3c7]" },
    { label: t("sell.statSales"), value: String(totals.sales), icon: <CheckCircle2 className="h-5 w-5" aria-hidden />, bg: "bg-[#cdf463]" },
    { label: t("sell.statRevenue"), value: fmt(totals.revenueCents), icon: <HandCoins className="h-5 w-5" aria-hidden />, bg: "bg-[#fdeeda]" },
    { label: t("sell.statConversion"), value: totals.conversionPct != null ? `${totals.conversionPct}%` : "—", icon: <TrendingUp className="h-5 w-5" aria-hidden />, bg: "bg-[#e3d7ff]" },
  ] : [];

  return (
    <div className="grid gap-4">
      <SectionHero
        badge={t("sec.sell")}
        title={t("sell.title")}
        sub={t("sell.sub")}
        gradient="bg-gradient-to-br from-[#ff7a59] via-[#e5484d] to-[#7c2d4e]"
        icon={<Tag className="h-6 w-6" aria-hidden />}
        photos={[
          { src: sneakersImg, alt: t("prod.sneakersAlt") },
          { src: headphonesImg, alt: t("prod.headphonesAlt") },
          { src: laptopImg, alt: t("prod.laptopAlt") },
        ]}
        ask={ask}
        chips={[
          { label: t("sell.chipList"), icon: <Plus className="h-3.5 w-3.5" aria-hidden />, onClick: () => document.getElementById("sell-create")?.scrollIntoView({ behavior: "smooth", block: "center" }) },
          { label: t("sell.chipMessages"), icon: <MessagesSquare className="h-3.5 w-3.5" aria-hidden />, onClick: () => go("deals") },
        ]}
      />

      {totals && (
        <section aria-label={t("sell.statsTitle")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((s, i) => (
            <div key={s.label} className={`rounded-[22px] p-4 text-[#171321] shadow-[var(--shadow-card)] ${s.bg} ${i === 4 ? "col-span-2 sm:col-span-1" : ""}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">{s.icon}</span>
              <p className="font-display mt-2 text-[26px] font-black leading-none">{s.value}</p>
              <p className="mt-1 text-xs font-bold opacity-70">{s.label}</p>
            </div>
          ))}
        </section>
      )}
      <p className="-mt-1 px-1 text-xs leading-relaxed text-[var(--dim)]">{t("sell.statsNote")}</p>

      <ConnectedAccounts />

      <section id="sell-create" className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
            <div>
              <span className={labelCls}>{t("sell.platforms")}</span>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {SELL_PLATFORMS.map((p) => {
                  const on = platforms.includes(p.id);
                  return (
                    <button key={p.id} type="button" aria-pressed={on} onClick={() => setPlatforms(on ? platforms.filter((x) => x !== p.id) : [...platforms, p.id])} className={`min-h-10 rounded-full px-3.5 text-[13px] font-bold transition-transform active:scale-95 ${on ? "bg-[#171321] text-white" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>
                      {p.name}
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
    <article className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ffb3c7] font-display text-base font-black text-black">{listing.title.charAt(0).toUpperCase()}</span>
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
  const home = SELL_PLATFORMS.find((p) => p.id === channel.platform)?.home;
  const numField = (label: string, value: string, set: (v: string) => void, id: string) => (
    <span className="flex items-center gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-[var(--dim)]">{label}</label>
      <input id={id} inputMode="numeric" className="min-h-10 w-20 rounded-xl bg-[var(--surface)] px-2.5 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]" value={value} onChange={(e) => { set(e.target.value.replace(/[^0-9]/g, "")); setSaved(false); }} />
    </span>
  );
  return (
    <div className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-sm font-extrabold text-[var(--text)]">{platformName(channel.platform)}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${status === "listed" ? "bg-[#cdf463] text-black" : status === "sold" ? "bg-[#7cb518] text-white" : "bg-[var(--surface)] text-[var(--dim)]"}`}>{t(`sell.chanStatus.${status}`)}</span>
        <span className="ms-auto flex items-center gap-2">
          {home && <a href={home} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]">{t("sell.openPlatform")} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden /></a>}
          {url.trim() && <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-full bg-[#171321] px-3 text-xs font-bold text-white">{t("sell.viewListing")}</a>}
        </span>
      </div>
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
        <button type="button" className="ms-auto inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#171321] px-4 text-[13px] font-bold text-white transition-transform active:scale-95 disabled:opacity-50" disabled={save.isPending} onClick={() => save.mutate()}>
          {saved && !save.isPending ? <><Check className="h-4 w-4" aria-hidden /> {t("sell.saved")}</> : t("sell.saveChannel")}
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------- Connected marketplace accounts
// The honest connection board. eBay has a real OAuth flow the owner
// completes with their own free eBay developer app (credentials and
// tokens stay server-side; only a masked client id is ever shown).
// Amazon and Facebook Marketplace are partner-gated, Kleinanzeigen
// and Vinted publish no public seller API — those rows say so and
// stay manual. No row ever pretends to be connected.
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
  const others = (data.data?.accounts ?? []).filter((a) => a.platform !== "ebay");
  const stateChip = (state: string) => state === "connected"
    ? <span className="rounded-full bg-[#cdf463] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("conn.state.connected")}</span>
    : state === "ready"
      ? <span className="rounded-full bg-[#fdeeda] px-2.5 py-1 text-[11px] font-extrabold text-black">{t("conn.state.ready")}</span>
      : state === "partner_gated"
        ? <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]">{t("conn.state.partner")}</span>
        : state === "no_api"
          ? <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]">{t("conn.state.noApi")}</span>
          : <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]">{t("conn.state.none")}</span>;
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]" aria-label={t("conn.title")}>
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><Plug className="h-5 w-5" aria-hidden /> {t("conn.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("conn.sub")}</p>
      {note && <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-bold text-[var(--text)]" role="status">{note}</p>}

      <div className="mt-4 rounded-[22px] bg-[var(--surface-2)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-base font-extrabold text-[var(--text)]">eBay</span>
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

      <div className="mt-3 grid gap-2">
        {others.map((a) => (
          <div key={a.platform} className="flex flex-wrap items-center gap-2 rounded-[20px] bg-[var(--surface-2)] px-4 py-3">
            <span className="font-display text-sm font-extrabold text-[var(--text)]">{platformName(a.platform)}</span>
            <span className="min-w-0 flex-1 text-xs text-[var(--dim)]">{a.state === "partner_gated" ? t("conn.partnerBody") : t("conn.noApiBody")}</span>
            {stateChip(a.state)}
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------- Money section
function MoneySection({ dashboard, ask }: { dashboard?: ApiResponse<typeof api, "getDashboard">; ask: (text: string) => void }) {
  useLang();
  // Decluttered on purpose: Owlget is about buying smarter, not
  // budgeting depth. The overview (spending, subscriptions, savings)
  // is the page; installment plans, contracts and savings goals are
  // still here, one tap down under "More money tools".
  const [toolsOpen, setToolsOpen] = useState(false);
  return (
    <div className="grid gap-4">
      <SectionHero
        badge={t("sec.money")}
        title={t("feat.money.t")}
        sub={t("feat.money.c")}
        gradient="bg-gradient-to-br from-[#cdf463] via-[#b8e62e] to-[#7cb518]"
        darkText
        icon={<PiggyBank className="h-6 w-6" aria-hidden />}
        ask={ask}
      >
        {dashboard && dashboard.totalSavedCents > 0 && (
          <p className="hero-in mt-4 inline-flex items-center gap-2 rounded-full bg-[#171321] px-4 py-2 text-sm font-bold text-white shadow-lg" style={{ "--hero-delay": "270ms" } as CSSProperties}>
            <HandCoins className="h-4 w-4 text-[#cdf463]" aria-hidden /> {t("money.totalSaved")}: <CountUpMoney cents={dashboard.totalSavedCents} />
          </p>
        )}
      </SectionHero>
      <MoneyView dashboard={dashboard} />
      <RemindersSection />
      <button type="button" onClick={() => setToolsOpen((o) => !o)} aria-expanded={toolsOpen} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--surface)] px-5 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.99]">
        <Wallet className="h-4 w-4" aria-hidden /> {t("money.moreTools")} <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {toolsOpen && (
        <div className="grid gap-4">
          <PlansPanel />
          <ContractsPanel />
          <GoalsPanel />
        </div>
      )}
    </div>
  );
}

function PlansPanel() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["money-extras"], queryFn: () => api.listMoneyExtras({}) });
  const [name, setName] = useState(""); const [retailer, setRetailer] = useState(""); const [monthly, setMonthly] = useState("");
  const [term, setTerm] = useState("12"); const [paid, setPaid] = useState("0"); const [start, setStart] = useState(todayStr());
  const [err, setErr] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async () => api.saveInstallmentPlan({ name: name.trim(), ...(retailer.trim() ? { retailer: retailer.trim() } : {}), monthlyCents: parseEurToCents(monthly) ?? 0, termMonths: Number(term) || 12, paidMonths: Number(paid) || 0, startDate: start }),
    onSuccess: () => { setName(""); setMonthly(""); queryClient.invalidateQueries({ queryKey: ["money-extras"] }); },
    onError: (e) => setErr(e instanceof Error ? e.message : t("common.error")),
  });
  const del = useMutation({ mutationFn: async (id: number) => api.deleteInstallmentPlan({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["money-extras"] }) });
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("plans.title")}</h3>
      {data.data && data.data.plans.length > 0 && <p className="mt-1 text-sm font-bold text-[var(--text)]">{t("plans.monthlyTotal")}: {fmt(data.data.monthlyTotalCents)}</p>}
      <div className="mt-3 grid gap-2">
        {(data.data?.plans ?? []).map((pl) => {
          const pct = pl.termMonths > 0 ? Math.min(100, Math.round((pl.paidMonths / pl.termMonths) * 100)) : 0;
          return (
            <div key={pl.id} className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold text-[var(--text)]">{pl.name}{pl.retailer ? ` · ${pl.retailer}` : ""}</span>
                <span className="text-sm font-bold text-[var(--text)]">{fmt(pl.monthlyCents)}/mo</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={pl.name}><div className="h-full rounded-full bg-[#7cb518]" style={{ width: `${Math.max(2, pct)}%` }} /></div>
              <p className="mt-1.5 text-xs text-[var(--dim)]">{t("plans.progress", { paid: String(pl.paidMonths), term: String(pl.termMonths) })} · {t("plans.remaining", { amount: fmt(pl.remainingCents) })} · {t("plans.payoff", { date: fmtDate(pl.payoffDate) })}</p>
              <button type="button" className="mt-1 text-xs font-bold text-[var(--danger)]" onClick={() => del.mutate(pl.id)} aria-label={`${t("plans.delete")}: ${pl.name}`}>{t("plans.delete")}</button>
            </div>
          );
        })}
        {(data.data?.plans ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("plans.empty")}</p>}
      </div>
      <form className="mt-4 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setErr(null); if (!name.trim() || parseEurToCents(monthly) == null) { setErr(t("plans.empty")); return; } save.mutate(); }}>
        <span className="font-bold text-[var(--text)] sm:col-span-2">{t("plans.add")}</span>
        <Field label={t("plans.name")}><input aria-label={t("plans.name")} {...FIELDS.saveInstallmentPlan.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t("plans.retailer")}><input aria-label={t("plans.retailer")} className={inputCls} value={retailer} onChange={(e) => setRetailer(e.target.value)} /></Field>
        <Field label={t("plans.monthly")}><input aria-label={t("plans.monthly")} inputMode="decimal" className={inputCls} value={monthly} onChange={(e) => setMonthly(e.target.value)} /></Field>
        <Field label={t("plans.term")}><input aria-label={t("plans.term")} {...FIELDS.saveInstallmentPlan.termMonths} inputMode="numeric" className={inputCls} value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
        <Field label={t("plans.paid")}><input aria-label={t("plans.paid")} {...FIELDS.saveInstallmentPlan.paidMonths} inputMode="numeric" className={inputCls} value={paid} onChange={(e) => setPaid(e.target.value)} /></Field>
        <Field label={t("plans.start")}><input aria-label={t("plans.start")} type="date" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <FormError message={err} />
        <div className="sm:col-span-2"><button type="submit" className={btnPrimary} disabled={save.isPending}>{t("plans.save")}</button></div>
      </form>
    </section>
  );
}

function ContractsPanel() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["money-extras"], queryFn: () => api.listMoneyExtras({}) });
  const [name, setName] = useState(""); const [provider, setProvider] = useState(""); const [monthly, setMonthly] = useState("");
  const [kind, setKind] = useState<"phone" | "internet" | "energy" | "insurance" | "other">("phone");
  const [renewal, setRenewal] = useState(""); const [cancelBy, setCancelBy] = useState("");
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const save = useMutation({
    mutationFn: async () => api.saveContract({ name: name.trim(), kind, ...(provider.trim() ? { provider: provider.trim() } : {}), ...(monthly.trim() && parseEurToCents(monthly) != null ? { monthlyCents: parseEurToCents(monthly)! } : {}), ...(renewal ? { renewalDate: renewal } : {}), ...(cancelBy ? { cancelByDate: cancelBy } : {}) }),
    onSuccess: () => { setName(""); setMonthly(""); queryClient.invalidateQueries({ queryKey: ["money-extras"] }); },
  });
  const del = useMutation({ mutationFn: async (id: number) => api.deleteContract({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["money-extras"] }) });
  const draft = useMutation({
    mutationFn: async (id: number) => api.draftContractNegotiation({ id }),
    onSuccess: (r, id) => setDrafts((d) => ({ ...d, [id]: r.message })),
  });
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("contracts.title")}</h3>
      <div className="mt-3 grid gap-2">
        {(data.data?.contracts ?? []).map((c) => (
          <div key={c.id} className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-[var(--text)]">{c.name}{c.provider ? ` · ${c.provider}` : ""}</span>
              {c.monthlyCents != null && <span className="text-sm font-bold text-[var(--text)]">{fmt(c.monthlyCents)}/mo</span>}
            </div>
            <p className="mt-0.5 text-xs text-[var(--dim)]">{t(`contracts.kind.${c.kind}`)}{c.renewalDate ? ` · ${t("contracts.renewsSoon", { date: fmtDate(c.renewalDate), cancel: c.cancelByDate ? fmtDate(c.cancelByDate) : "—" })}` : ""}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} disabled={draft.isPending} onClick={() => draft.mutate(c.id)}><MessagesSquare className="h-4 w-4" aria-hidden /> {draft.isPending ? t("contracts.drafting") : t("contracts.draft")}</button>
              <button type="button" className="inline-flex min-h-9 items-center text-xs font-bold text-[var(--danger)]" onClick={() => del.mutate(c.id)} aria-label={`${t("contracts.delete")}: ${c.name}`}>{t("contracts.delete")}</button>
            </div>
            {drafts[c.id] && <p className="mt-2 rounded-2xl bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">{drafts[c.id]}</p>}
          </div>
        ))}
        {(data.data?.contracts ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("contracts.empty")}</p>}
      </div>
      <form className="mt-4 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate(); }}>
        <span className="font-bold text-[var(--text)] sm:col-span-2">{t("contracts.add")}</span>
        <Field label={t("contracts.name")}><input aria-label={t("contracts.name")} {...FIELDS.saveContract.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t("contracts.provider")}><input aria-label={t("contracts.provider")} className={inputCls} value={provider} onChange={(e) => setProvider(e.target.value)} /></Field>
        <div><label htmlFor="contract-kind" className={labelCls}>{t("loy.kind")}</label>
          <select id="contract-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            {(["phone", "internet", "energy", "insurance", "other"] as const).map((k) => (<option key={k} value={k}>{t(`contracts.kind.${k}`)}</option>))}
          </select></div>
        <Field label={t("contracts.monthly")}><input aria-label={t("contracts.monthly")} inputMode="decimal" className={inputCls} value={monthly} onChange={(e) => setMonthly(e.target.value)} /></Field>
        <Field label={t("contracts.renewal")}><input aria-label={t("contracts.renewal")} type="date" className={inputCls} value={renewal} onChange={(e) => setRenewal(e.target.value)} /></Field>
        <Field label={t("contracts.cancelBy")}><input aria-label={t("contracts.cancelBy")} type="date" className={inputCls} value={cancelBy} onChange={(e) => setCancelBy(e.target.value)} /></Field>
        <div className="sm:col-span-2"><button type="submit" className={btnPrimary} disabled={save.isPending || !name.trim()}>{t("contracts.add")}</button></div>
      </form>
    </section>
  );
}

function GoalsPanel() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["money-extras"], queryFn: () => api.listMoneyExtras({}) });
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.getDashboard({}) });
  const [name, setName] = useState(""); const [target, setTarget] = useState(""); const [saved, setSaved] = useState("");
  const save = useMutation({
    mutationFn: async () => api.saveSavingsGoal({ name: name.trim(), targetCents: parseEurToCents(target) ?? 0, savedCents: saved.trim() ? (parseEurToCents(saved) ?? 0) : (dash.data?.totalSavedCents ?? 0) }),
    onSuccess: () => { setName(""); setTarget(""); queryClient.invalidateQueries({ queryKey: ["money-extras"] }); },
  });
  const del = useMutation({ mutationFn: async (id: number) => api.deleteSavingsGoal({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["money-extras"] }) });
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h3 className="font-display text-lg font-extrabold text-[var(--text)]">{t("goals.title")}</h3>
      <div className="mt-3 grid gap-2">
        {(data.data?.goals ?? []).map((g) => {
          const pct = g.targetCents > 0 ? Math.min(100, Math.round((g.savedCents / g.targetCents) * 100)) : 0;
          return (
            <div key={g.id} className="rounded-[20px] bg-[var(--surface-2)] p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-bold text-[var(--text)]">{g.name}</span><span className="text-sm text-[var(--dim)]">{fmt(g.savedCents)} {t("goals.of", { amount: fmt(g.targetCents) })} · {pct}%</span></div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={g.name}><div className="h-full rounded-full bg-[#cdf463]" style={{ width: `${Math.max(2, pct)}%` }} /></div>
              <button type="button" className="mt-1.5 text-xs font-bold text-[var(--danger)]" onClick={() => del.mutate(g.id)} aria-label={`${t("goals.delete")}: ${g.name}`}>{t("goals.delete")}</button>
            </div>
          );
        })}
        {(data.data?.goals ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("goals.empty")}</p>}
      </div>
      <form className="mt-4 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (name.trim() && parseEurToCents(target) != null) save.mutate(); }}>
        <Field label={t("goals.name")}><input aria-label={t("goals.name")} {...FIELDS.saveSavingsGoal.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t("goals.target")}><input aria-label={t("goals.target")} inputMode="decimal" className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <Field label={t("goals.saved")}><input aria-label={t("goals.saved")} inputMode="decimal" className={inputCls} value={saved} onChange={(e) => setSaved(e.target.value)} placeholder={dash.data ? dispMajor(dash.data.totalSavedCents) : ""} /></Field>
        <div className="sm:col-span-3"><button type="submit" className={btnPrimary} disabled={save.isPending}>{t("goals.save")}</button></div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------- Loyalty & cards
function LoyaltyPage({ go, ask }: { go: (t: Tab) => void; ask: (text: string) => void }) {
  useLang();
  // Waitlist-first: the Owlget Card and automatic loyalty sync launch
  // with partners, so this page leads with the waitlist. The wallets
  // Omar already keeps (miles, gift cards, coupons) stay one tap down
  // — nothing he saved is taken away, it just stops shouting.
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletTab, setWalletTab] = useState("miles");
  return (
    <div className="grid gap-4">
      <SectionHero
        badge={t("sec.loyalty")}
        title={t("loy.title")}
        sub={t("loy.intro")}
        gradient="bg-gradient-to-br from-[#ff9d87] via-[#ffb3c7] to-[#fdeeda]"
        darkText
        icon={<Plane className="h-6 w-6" aria-hidden />}
        ask={ask}
      />
      <OwlgetCardView go={go} />
      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Sparkles className="h-5 w-5" aria-hidden /> {t("loy.waitlistTitle")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("loy.waitlistBody")}</p>
      </section>
      <button type="button" onClick={() => setWalletOpen((o) => !o)} aria-expanded={walletOpen} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--surface)] px-5 text-sm font-bold text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.99]">
        <Gift className="h-4 w-4" aria-hidden /> {t("loy.yourWallet")} <ChevronDown className={`h-4 w-4 transition-transform ${walletOpen ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {walletOpen && (
        <div className="grid gap-4">
          <SubTabs value={walletTab} onChange={setWalletTab} activeCls="bg-[#ff9d87] text-black" tabs={[
            { id: "miles", label: t("prof.loyalty") },
            { id: "gift", label: t("gift.title") },
          ]} />
          {walletTab === "miles" && <LoyaltyWallet />}
          {walletTab === "gift" && <GiftWallet />}
        </div>
      )}
    </div>
  );
}

const LOYALTY_PROGRAMS = ["Miles & More", "Emirates Skywards", "Qatar Privilege Club", "Turkish Miles&Smiles", "Flying Blue", "Avios (British Airways)", "Payback", "DeutschlandCard", "IKEA Family", "MediaMarkt Club", "Lufthansa Miles & More", "Marriott Bonvoy", "Hilton Honors", "Amazon Points", "Other"];

function LoyaltyWallet() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const [program, setProgram] = useState(LOYALTY_PROGRAMS[0]!); const [kind, setKind] = useState<"airline" | "hotel" | "retail" | "cashback" | "other">("airline");
  const [member, setMember] = useState(""); const [points, setPoints] = useState(""); const [value, setValue] = useState(""); const [expiry, setExpiry] = useState("");
  const [paste, setPaste] = useState(""); const [pasteMsg, setPasteMsg] = useState<string | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const save = useMutation({
    mutationFn: async () => api.saveLoyaltyAccount({ ...(editId != null ? { id: editId } : {}), program, kind, ...(member.trim() ? { memberNumber: member.trim() } : {}), points: Number(points.replace(/[^0-9]/g, "")) || 0, ...(value.trim() && parseEurToCents(value) != null ? { valueCents: parseEurToCents(value)! } : {}), ...(expiry ? { expiryDate: expiry } : {}) }),
    onSuccess: () => { setEditId(null); setPoints(""); setValue(""); setMember(""); queryClient.invalidateQueries({ queryKey: ["loyalty"] }); },
  });
  const del = useMutation({ mutationFn: async (id: number) => api.deleteLoyaltyAccount({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  const extract = useMutation({
    mutationFn: async () => api.extractLoyaltyFromText({ text: paste }),
    onSuccess: (r) => {
      if (!r.found) { setPasteMsg(t("loy.notFound")); return; }
      if (r.program) setProgram(LOYALTY_PROGRAMS.includes(r.program) ? r.program : "Other");
      if (r.points != null) setPoints(String(r.points));
      if (r.valueCents != null) setValue(dispMajor(r.valueCents));
      if (r.expiryDate) setExpiry(r.expiryDate);
      setPasteMsg(t("loy.extracted"));
    },
  });
  const soon = (d: string | null) => d != null && d >= todayStr() && d <= new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]"><Plane className="h-5 w-5" aria-hidden /> {t("loy.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t("loy.intro")}</p>
      {data.data && <p className="mt-3 font-display text-2xl font-black text-[var(--text)]">{t("loy.total")}: {fmt(data.data.totalPointsValueCents)}</p>}
      <div className="mt-3 grid gap-2">
        {(data.data?.accounts ?? []).map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-[var(--surface-2)] p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3d7ff] font-display text-sm font-black text-black">{a.program.charAt(0)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-[var(--text)]">{a.program} · {a.points.toLocaleString(localeOf(getLang()))}</span>
              <span className="block text-xs text-[var(--dim)]">{t(`loy.kind.${a.kind}`)}{a.memberMasked ? ` · ${a.memberMasked}` : ""}{a.valueCents != null ? ` · ≈ ${fmt(a.valueCents)}` : ""}{a.expiryDate ? ` · ${t("loy.expiring", { date: fmtDate(a.expiryDate) })}` : ""}</span>
              {soon(a.expiryDate) && <span className="mt-0.5 inline-block rounded-full bg-[#fde68a] px-2 py-0.5 text-[11px] font-bold text-black">{t("loy.expiring", { date: fmtDate(a.expiryDate) })}</span>}
            </span>
            <button type="button" className={btnGhost} onClick={() => { setEditId(a.id); setProgram(LOYALTY_PROGRAMS.includes(a.program) ? a.program : "Other"); setKind((["airline", "hotel", "retail", "cashback", "other"] as const).includes(a.kind as never) ? (a.kind as typeof kind) : "other"); setPoints(String(a.points)); setValue(a.valueCents != null ? dispMajor(a.valueCents) : ""); setExpiry(a.expiryDate ?? ""); setMember(""); }}>{t("loy.edit")}</button>
            <button type="button" className="inline-flex min-h-9 items-center text-xs font-bold text-[var(--danger)]" onClick={() => del.mutate(a.id)} aria-label={`${t("loy.delete")}: ${a.program}`}>{t("loy.delete")}</button>
          </div>
        ))}
        {(data.data?.accounts ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("loy.empty")}</p>}
      </div>
      <div className="mt-4 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3">
        <span className="text-sm font-bold text-[var(--text)]">{t("loy.paste")}</span>
        <label className="sr-only" htmlFor="loy-paste">{t("loy.paste")}</label>
        <textarea id="loy-paste" {...FIELDS.extractLoyaltyFromText.text} rows={3} className={`${inputCls} w-full`} placeholder={t("loy.pastePh")} value={paste} onChange={(e) => setPaste(e.target.value)} />
        <div><button type="button" className={btnGhost} disabled={extract.isPending || paste.trim().length < 10} onClick={() => extract.mutate()}>{extract.isPending ? t("loy.extracting") : t("loy.extract")}</button></div>
        {pasteMsg && <p role="status" className="text-sm text-[var(--dim)]">{pasteMsg}</p>}
      </div>
      <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (points.trim()) save.mutate(); }}>
        <span className="font-bold text-[var(--text)] sm:col-span-2">{t("loy.add")}</span>
        <div><label htmlFor="loy-program" className={labelCls}>{t("loy.program")}</label>
          <select id="loy-program" className={inputCls} value={program} onChange={(e) => setProgram(e.target.value)}>{LOYALTY_PROGRAMS.map((pr) => (<option key={pr} value={pr}>{pr}</option>))}</select></div>
        <div><label htmlFor="loy-kind" className={labelCls}>{t("loy.kind")}</label>
          <select id="loy-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{(["airline", "hotel", "retail", "cashback", "other"] as const).map((k) => (<option key={k} value={k}>{t(`loy.kind.${k}`)}</option>))}</select></div>
        <Field label={t("loy.member")}><input aria-label={t("loy.member")} className={inputCls} value={member} onChange={(e) => setMember(e.target.value)} /></Field>
        <Field label={t("loy.points")}><input aria-label={t("loy.points")} inputMode="numeric" className={inputCls} value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
        <Field label={t("loy.value")}><input aria-label={t("loy.value")} inputMode="decimal" className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        <Field label={t("loy.expiry")}><input aria-label={t("loy.expiry")} type="date" className={inputCls} value={expiry} onChange={(e) => setExpiry(e.target.value)} /></Field>
        <div className="sm:col-span-2"><button type="submit" className={btnPrimary} disabled={save.isPending || !points.trim()}>{t("loy.save")}</button></div>
      </form>
    </section>
  );
}

function GiftWallet() {
  useLang();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["loyalty"], queryFn: () => api.listLoyalty({}) });
  const [store, setStore] = useState(""); const [balance, setBalance] = useState(""); const [hint, setHint] = useState(""); const [gExpiry, setGExpiry] = useState("");
  const [cTitle, setCTitle] = useState(""); const [cStore, setCStore] = useState(""); const [cCode, setCCode] = useState(""); const [cDisc, setCDisc] = useState(""); const [cExpiry, setCExpiry] = useState("");
  const [gErr, setGErr] = useState<string | null>(null);
  const saveCard = useMutation({ mutationFn: async () => api.saveGiftCard({ store: store.trim(), balanceCents: parseEurToCents(balance) ?? 0, ...(hint.trim() ? { codeHint: hint.trim() } : {}), ...(gExpiry ? { expiryDate: gExpiry } : {}) }), onSuccess: () => { setStore(""); setBalance(""); queryClient.invalidateQueries({ queryKey: ["loyalty"] }); } });
  const delCard = useMutation({ mutationFn: async (id: number) => api.deleteGiftCard({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  const saveCoupon = useMutation({ mutationFn: async () => api.saveCoupon({ title: cTitle.trim(), ...(cStore.trim() ? { store: cStore.trim() } : {}), ...(cCode.trim() ? { code: cCode.trim() } : {}), ...(cDisc.trim() ? { discountText: cDisc.trim() } : {}), ...(cExpiry ? { expiryDate: cExpiry } : {}) }), onSuccess: () => { setCTitle(""); queryClient.invalidateQueries({ queryKey: ["loyalty"] }); } });
  const delCoupon = useMutation({ mutationFn: async (id: number) => api.deleteCoupon({ id }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  const markUsed = useMutation({ mutationFn: async (c: { id: number; title: string }) => api.saveCoupon({ id: c.id, title: c.title, used: true }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["loyalty"] }) });
  return (
    <div className="grid gap-4">
      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <h3 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Gift className="h-5 w-5" aria-hidden /> {t("gift.cards")}</h3>
        {data.data && <p className="mt-1 text-sm font-bold text-[var(--text)]">{t("gift.total")}: {fmt(data.data.giftTotalCents)}</p>}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(data.data?.giftCards ?? []).map((g) => (
            <div key={g.id} className="rounded-[20px] bg-gradient-to-br from-[#3d2320] to-[#5a342e] p-4 text-white">
              <p className="font-display text-base font-extrabold">{g.store}</p>
              <p className="mt-1 font-display text-2xl font-black">{fmt(g.balanceCents)}</p>
              <p className="mt-1 text-xs text-white/70">{g.codeHint ? `•••• ${g.codeHint}` : ""}{g.expiryDate ? ` · ${t("gift.expiring", { date: fmtDate(g.expiryDate) })}` : ""}</p>
              <button type="button" className="mt-2 text-xs font-bold text-[#ffb3c7]" onClick={() => delCard.mutate(g.id)} aria-label={`${t("loy.delete")}: ${g.store}`}>{t("loy.delete")}</button>
            </div>
          ))}
          {(data.data?.giftCards ?? []).length === 0 && !data.isPending && <p className="text-sm text-[var(--dim)]">{t("gift.emptyCards")}</p>}
        </div>
        <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!store.trim() || parseEurToCents(balance) == null) { setGErr(t("gift.emptyCards")); return; } setGErr(null); saveCard.mutate(); }}>
          <Field label={t("gift.store")}><input aria-label={t("gift.store")} {...FIELDS.saveGiftCard.store} className={inputCls} value={store} onChange={(e) => setStore(e.target.value)} /></Field>
          <Field label={t("gift.balance")}><input aria-label={t("gift.balance")} inputMode="decimal" className={inputCls} value={balance} onChange={(e) => setBalance(e.target.value)} /></Field>
          <Field label={t("gift.codeHint")}><input aria-label={t("gift.codeHint")} className={inputCls} value={hint} onChange={(e) => setHint(e.target.value)} /></Field>
          <Field label={t("loy.expiry")}><input aria-label={t("loy.expiry")} type="date" className={inputCls} value={gExpiry} onChange={(e) => setGExpiry(e.target.value)} /></Field>
          <FormError message={gErr} />
                    <div className="sm:col-span-2"><button type="submit" className={btnPrimary} disabled={saveCard.isPending}>{t("gift.addCard")}</button></div>
        </form>
      </section>
      <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
        <form className="mt-3 grid gap-2 rounded-[20px] bg-[var(--surface-2)] p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!cTitle.trim()) { setGErr(t("gift.emptyCoupons")); return; } setGErr(null); saveCoupon.mutate(); }}>
          <Field label={t("gift.couponTitle")}><input aria-label={t("gift.couponTitle")} {...FIELDS.saveCoupon.title} className={inputCls} value={cTitle} onChange={(e) => setCTitle(e.target.value)} /></Field>
          <Field label={t("gift.store")}><input aria-label={t("gift.store")} className={inputCls} value={cStore} onChange={(e) => setCStore(e.target.value)} /></Field>
          <Field label={t("gift.discount")}><input aria-label={t("gift.discount")} className={inputCls} value={cDisc} onChange={(e) => setCDisc(e.target.value)} /></Field>
          <Field label={t("gift.code")}><input aria-label={t("gift.code")} className={inputCls} value={cCode} onChange={(e) => setCCode(e.target.value)} /></Field>
          <Field label={t("loy.expiry")}><input aria-label={t("loy.expiry")} type="date" className={inputCls} value={cExpiry} onChange={(e) => setCExpiry(e.target.value)} /></Field>
          <div className="flex items-end"><button type="submit" className={btnPrimary} disabled={saveCoupon.isPending}>{t("gift.addCoupon")}</button></div>
        </form>
      </section>
    </div>
  );
}

function OwlgetCardView({ go }: { go: (t: Tab) => void }) {
  useLang();
  const profile = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile({}) });
  const email0 = profile.data?.profile?.email ?? "";
  const [email, setEmail] = useState("");
  useEffect(() => { if (email0 && !email) setEmail(email0); }, [email0]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = useQuery({ queryKey: ["card-waitlist", email], queryFn: () => api.getCardWaitlist(email ? { email } : {}), enabled: email.includes("@") });
  const join = useMutation({ mutationFn: async () => api.joinCardWaitlist({ email: email.trim() }), onSuccess: () => status.refetch() });
  return (
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <h3 className="font-display text-xl font-extrabold text-[var(--text)]">{t("card.title")}</h3>
      <div className="relative mt-4 aspect-[8/5] max-w-sm overflow-hidden rounded-[24px] bg-gradient-to-br from-[#171321] via-[#3d2320] to-[#5a342e] p-5 text-white shadow-xl">
        <p className="owlget-logo font-display flex items-center gap-2 text-2xl"><OwlMark size={26} className="shrink-0" beak="#cdf463" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
        <p className="mt-6 font-display text-lg font-bold tracking-[0.2em] text-white/85">•••• •••• •••• ••••</p>
        <p className="absolute bottom-5 left-5 text-xs font-bold uppercase tracking-widest text-white/60">Concept card</p>
        <span className="absolute bottom-5 right-5 rounded-full bg-[#cdf463] px-3 py-1 text-[11px] font-black text-black">COMING LATER</span>
      </div>
      <p className="mt-4 max-w-lg text-sm font-bold leading-relaxed text-[var(--text)]">{t("card.concept")}</p>
      <ul className="mt-3 grid gap-2">
        {[t("card.b1"), t("card.b2"), t("card.b3")].map((b) => (
          <li key={b} className="flex items-center gap-2 text-sm text-[var(--text)]"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#7cb518]" aria-hidden /> {b}</li>
        ))}
      </ul>
      {status.data?.joined ? (
        <p role="status" className="mt-4 rounded-2xl bg-[#cdf463]/30 px-3 py-2 text-sm font-bold text-[var(--text)]">{t("card.joined", { n: String(status.data.count) })}</p>
      ) : (
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) join.mutate(); }}>
          <label className="sr-only" htmlFor="card-email">{t("card.emailPh")}</label>
          <input id="card-email" {...FIELDS.joinCardWaitlist.email} type="email" className={`${inputCls} min-w-0 flex-1`} placeholder={t("card.emailPh")} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={join.isPending}><CreditCard className="h-4 w-4" aria-hidden /> {t("card.join")}</button>
        </form>
      )}
      <button type="button" className={`${btnGhost} mt-3`} onClick={() => go("premium")}>{t("prof.premiumRow")}</button>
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
    <div className="grid gap-4">
      <SectionHero
        badge={t("sec.together")}
        title={t("feat.together.t")}
        sub={t("feat.together.c")}
        gradient="bg-gradient-to-br from-[#ffd9e8] via-[#e3d7ff] to-[#d3ecff]"
        darkText
        icon={<Users className="h-6 w-6" aria-hidden />}
        ask={ask}
        chips={togetherTabs.map((tb) => ({ label: tb.label, icon: tb.icon, onClick: () => setSub(tb.id) }))}
      />
      <SubTabs value={sub} onChange={setSub} activeCls="bg-[#ffb3c7] text-black" tabs={togetherTabs} />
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
    <section className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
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
  const items: { text: string; tab: Tab }[] = [];
  for (const o of ownedQ.data?.items ?? []) {
    if (o.protectionStatus === "drop_found" && o.protectionBestCents != null) items.push({ text: t("notif.drop", { name: o.name, amount: fmt(o.pricePaidCents - o.protectionBestCents) }), tab: "library" });
    if (o.warrantyEndDate && o.warrantyEndDate >= todayStr() && o.warrantyEndDate <= soon60) items.push({ text: t("notif.warranty", { name: o.name, date: fmtDate(o.warrantyEndDate) }), tab: "library" });
    if (o.returnBy && o.orderStatus !== "returned" && o.returnBy >= todayStr() && o.returnBy <= soon7) items.push({ text: t("notif.return", { name: o.name, date: fmtDate(o.returnBy) }), tab: "library" });
    if (o.deliveryEta && o.orderStatus !== "delivered" && o.orderStatus !== "returned" && o.deliveryEta >= todayStr() && o.deliveryEta <= soon2) items.push({ text: t("notif.eta", { name: o.name, date: fmtDate(o.deliveryEta) }), tab: "library" });
  }
  for (const w of wishQ.data?.items ?? []) if (w.targetPriceCents != null && w.currentPriceCents != null && w.currentPriceCents <= w.targetPriceCents) items.push({ text: t("notif.target", { name: w.name, amount: fmt(w.currentPriceCents) }), tab: "deals" });
  for (const a of loyalty.data?.accounts ?? []) if (a.expiryDate && a.expiryDate >= todayStr() && a.expiryDate <= soon60) items.push({ text: t("notif.points", { program: a.program, date: fmtDate(a.expiryDate) }), tab: "loyalty" });
  for (const g of loyalty.data?.giftCards ?? []) if (g.expiryDate && g.expiryDate >= todayStr() && g.expiryDate <= soon60) items.push({ text: t("notif.gift", { store: g.store, date: fmtDate(g.expiryDate) }), tab: "loyalty" });
  for (const r of remQ.data?.reminders ?? []) if (!r.done && r.dueDate <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)) items.push({ text: t("notif.reminder", { title: r.title, date: fmtDate(r.dueDate) }), tab: "money" });
  const unread = (threads.data?.threads ?? []).reduce((n, th) => n + th.unreadCount, 0);
  if (unread > 0) items.push({ text: t("notif.unread", { n: String(unread) }), tab: "deals" });
  return (
    <div className="relative" ref={rootRef}>
      <button ref={btnRef} type="button" onClick={() => setOpen((v) => !v)} aria-label={t("notif.title")} aria-expanded={open} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[var(--header-chip)] text-[var(--header-text)] transition-transform active:scale-95">
        <Bell className="h-5 w-5" aria-hidden />
        {items.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-black text-white">{items.length}</span>}
      </button>
      {open && panelStyle && createPortal(
        <div ref={panelRef} style={panelStyle} className="rounded-[24px] bg-[var(--surface)] p-3 text-[var(--text)] shadow-2xl ring-1 ring-[var(--border)]">
          <p className="px-1 pb-2 font-display text-base font-extrabold">{t("notif.title")}</p>
          {items.length === 0 ? <p className="px-1 pb-1 text-sm text-[var(--dim)]">{t("notif.empty")}</p> : (
            <div className="grid max-h-[50vh] gap-1 overflow-y-auto">
              {items.slice(0, 12).map((it, i) => (
                <button key={i} type="button" className="rounded-2xl bg-[var(--surface-2)] px-3 py-2.5 text-left text-sm font-medium transition-transform active:scale-[0.99]" onClick={() => { setOpen(false); go(it.tab); }}>{it.text}</button>
              ))}
            </div>
          )}
        </div>, document.body)}
    </div>
  );
}

// ---------------------------------------------------------- How it works (animated tour)
// A video-style player: six captioned chapters that auto-advance every
// 7 seconds (0:42 total), segmented progress bars that fill as the
// current chapter plays, play/pause, previous/next, restart, a
// captions toggle and Esc/backdrop close. Each chapter carries a real
// graphic — product photos, animated price bars, a price-drop chart —
// so it feels like a film, not a slideshow of text.
const TOUR_SCENES = [1, 2, 3, 4, 5, 6] as const;
const TOUR_SECONDS = 7;
function tourClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
function HowItWorksTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  useLang();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [cc, setCc] = useState(true);
  const [finished, setFinished] = useState(false);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useEffect(() => { if (open) { setScene(0); setFinished(false); setCc(true); setPlaying(!reduced); } }, [open, reduced]);
  useEffect(() => {
    if (!open || !playing || reduced) return;
    const id = window.setTimeout(() => {
      if (scene < TOUR_SCENES.length - 1) setScene(scene + 1);
      else { setPlaying(false); setFinished(true); }
    }, TOUR_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [open, playing, scene, reduced]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const n = TOUR_SCENES[scene]!;
  const elapsed = scene * TOUR_SECONDS;
  const total = TOUR_SCENES.length * TOUR_SECONDS;
  const jump = (i: number) => { setScene(Math.max(0, Math.min(TOUR_SCENES.length - 1, i))); setFinished(false); setPlaying(false); };
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-3 pb-safe sm:items-center" role="dialog" aria-modal="true" aria-label={t("tour.title")} onClick={onClose}>
      <div className="w-full max-w-lg rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl sm:p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><OwlMark size={22} beak="#b8e62e" /> {t("tour.title")}</p>
          <button type="button" onClick={onClose} aria-label={t("tour.close")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text)] transition-transform active:scale-95"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="relative mt-3 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3d2320] to-[#2a1620] text-white">
          <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5" aria-hidden>
            {TOUR_SCENES.map((c, i) => (
              <span key={c} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                {i < scene || finished ? <span className="block h-full w-full rounded-full bg-[#cdf463]" /> : i === scene ? <span key={`fill-${scene}`} className="tour-fill block h-full w-full rounded-full bg-[#cdf463]" style={{ animationPlayState: playing && !reduced ? "running" : "paused" }} /> : null}
              </span>
            ))}
          </div>
          <div className="flex min-h-[340px] flex-col p-5 pt-8 sm:min-h-[360px]">
            <div key={n} className={reduced ? "" : "animate-page"}>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-white/60">{t("tour.chapter", { n: String(n), total: "6" })}</p>
              <p className="mt-1.5 font-display text-[26px] font-black leading-tight">{t(`tour.s${n}t`)}</p>
              <div className="mt-4">
                {n === 1 && (
                  <div className="grid gap-3">
                    <p className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-black/60"><MessageCircle className="h-4 w-4 shrink-0 text-black" aria-hidden /> {t("hero.ask")}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[{ img: headphonesImg, alt: "prod.headphonesAlt" }, { img: sneakersImg, alt: "prod.sneakersAlt" }, { img: espressoImg, alt: "prod.espressoAlt" }].map((p) => (
                        <img key={p.alt} src={p.img} alt={t(p.alt)} className="h-20 w-full rounded-2xl object-cover ring-1 ring-white/20 sm:h-24" loading="lazy" />
                      ))}
                    </div>
                  </div>
                )}
                {n === 2 && (
                  <div className="grid gap-2.5 text-sm font-bold">
                    <div>
                      <div className="flex items-center justify-between gap-2"><span className="rounded-lg bg-white/15 px-2 py-0.5 text-xs">Galaxus</span><span>{fmt(25900)}</span></div>
                      <div className="mt-1 h-3.5 w-full rounded-full bg-white/15"><div className="h-full w-full rounded-full bg-white/50" /></div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2"><span className="rounded-lg bg-[#cdf463] px-2 py-0.5 text-xs text-black">Owlget · Alternate</span><span className="text-[#cdf463]">{fmt(22900)}</span></div>
                      <div className="mt-1 h-3.5 w-full rounded-full bg-white/15"><div className="tour-bar h-full rounded-full bg-[#cdf463]" style={{ width: "88%" }} /></div>
                    </div>
                    <p className="rounded-xl bg-white px-3 py-2 text-black">{t("calc.cash")}: {fmt(22900)} · {t("calc.inst")}: {fmt(1916)}/mo × 12</p>
                  </div>
                )}
                {n === 3 && (<div className="grid gap-2 text-sm"><p className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-black">{t("nego.exampleOpen")}</p><p className="ms-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#cdf463] px-3.5 py-2.5 font-semibold text-black">{t("nego.exampleCounter")}</p><p className="ms-auto rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white/85">−{fmt(1500)}</p></div>)}
                {n === 4 && (
                  <div>
                    <svg viewBox="0 0 300 110" className="w-full" role="img" aria-label={t("tour.s4t")}>
                      <polyline points="0,25 50,30 100,28 150,45 200,60 250,82 300,95" fill="none" stroke="#cdf463" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="300" cy="95" r="6" fill="#cdf463" />
                      <line x1="0" y1="25" x2="300" y2="25" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" strokeDasharray="5 5" />
                    </svg>
                    <p className="mt-1 flex items-baseline gap-2"><span className="font-display text-3xl font-black text-[#cdf463]">+{fmt(3000)}</span><span className="text-sm text-white/75">{fmt(25900)} → {fmt(22900)}</span></p>
                  </div>
                )}
                {n === 5 && (
                  <div className="flex items-center gap-3 rounded-2xl bg-white p-3 text-black">
                    <img src={espressoImg} alt={t("prod.espressoAlt")} className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                    <div className="min-w-0 text-sm">
                      <p className="font-display text-base font-extrabold leading-tight">{t("lib.passport")}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-black/60"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden /> {t("lib.warrantyEnds")} · Mar 2027</p>
                      <p className="flex items-center gap-1.5 text-black/60"><PackageCheck className="h-4 w-4 shrink-0" aria-hidden /> {t("tour.s5t")}</p>
                    </div>
                  </div>
                )}
                {n === 6 && (<div className="grid grid-cols-2 gap-2 text-sm"><span className="rounded-2xl bg-[#cdf463] px-3.5 py-3 font-display text-lg font-black text-black">{fmt(4820)}<span className="block text-[11px] font-bold uppercase tracking-wide text-black/55">{t("prof.statSaved")}</span></span><span className="rounded-2xl bg-white px-3.5 py-3 font-bold text-black">{t("wid.drops")}<span className="mt-1 block font-display text-lg font-black">−18%</span></span><span className="rounded-2xl bg-white/15 px-3.5 py-3 font-bold text-white">{t("nav.money")}</span><span dir="ltr" className="flex items-center gap-2 rounded-2xl bg-white/15 px-3.5 py-3 font-bold text-white"><OwlMark size={18} beak="#cdf463" /> OWLGET.</span></div>)}
              </div>
            </div>
            <div className="mt-auto pt-4">
              {cc && <p aria-live="polite" className="rounded-xl bg-black/55 px-3.5 py-2.5 text-center text-sm font-medium leading-relaxed text-white">{t(`tour.s${n}c`)}</p>}
              <div className="mt-3 flex items-center gap-1.5">
                <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-transform active:scale-95 disabled:opacity-40" aria-label={t("tour.prev")} disabled={scene === 0} onClick={() => jump(scene - 1)}><SkipBack className="h-5 w-5" aria-hidden /></button>
                {finished ? (
                  <button type="button" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#cdf463] font-display text-base font-extrabold text-black transition-transform active:scale-[0.98]" aria-label={t("tour.restart")} onClick={() => { setScene(0); setFinished(false); setPlaying(!reduced); }}><RotateCcw className="h-5 w-5" aria-hidden /> {t("tour.restart")}</button>
                ) : (
                  <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition-transform active:scale-95" aria-label={playing ? t("tour.pause") : t("tour.play")} onClick={() => setPlaying((v) => !v)}>{playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5 fill-black" aria-hidden />}</button>
                )}
                <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-transform active:scale-95 disabled:opacity-40" aria-label={t("tour.next")} disabled={scene === TOUR_SCENES.length - 1} onClick={() => jump(scene + 1)}><SkipForward className="h-5 w-5" aria-hidden /></button>
                <span className="ml-1 text-xs font-semibold tabular-nums text-white/70">{tourClock(elapsed)} / {tourClock(total)}</span>
                <button type="button" className={`ml-auto flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95 ${cc ? "bg-[#cdf463] text-black" : "bg-white/15 text-white"}`} aria-label={t("tour.cc")} aria-pressed={cc} onClick={() => setCc((v) => !v)}><Captions className="h-5 w-5" aria-hidden /></button>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={t("tour.chapters")}>
          {TOUR_SCENES.map((c, i) => (
            <button key={c} type="button" onClick={() => jump(i)} aria-current={i === scene} className={`min-h-9 rounded-full px-3 text-xs font-bold transition-transform active:scale-95 ${i === scene ? "bg-[#cdf463] text-black" : "bg-[var(--surface-2)] text-[var(--text)]"}`}>{t(`tour.s${c}t`)}</button>
          ))}
        </div>
        <p className="mt-2.5 text-center text-xs text-[var(--dim)]">{t("tour.soundNote")}</p>
        {reduced && (
          <div className="mt-3 grid gap-2">
            {TOUR_SCENES.map((c) => (<p key={c} className="text-sm text-[var(--text)]"><span className="font-bold">{t(`tour.s${c}t`)}.</span> {t(`tour.s${c}c`)}</p>))}
          </div>
        )}
      </div>
    </div>
  , document.body);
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
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#171321] to-[#3d2320] p-5 text-white shadow-[var(--shadow-card)]">
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#cdf463" /></span>
        <div className="relative">
        <h3 className="font-display text-xl font-extrabold">{t("road.title")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-white/75">{t("road.intro")}</p>
        <p className="mt-3 font-display text-lg font-black text-[#cdf463]">{t("road.math")}</p>
        <p className="mt-1 text-sm text-white/75">{t("road.progress", { done: String(checked.size), total: String(total) })}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={checked.size} aria-valuemin={0} aria-valuemax={total}><div className="h-full rounded-full bg-[#cdf463]" style={{ width: `${total ? (checked.size / total) * 100 : 0}%` }} /></div>
        </div>
      </section>
      {ROADMAP.map((ph, pi) => (
        <section key={pi} className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <h4 className="font-display flex items-center gap-3 text-base font-extrabold text-[var(--text)]"><span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-black text-black shadow-sm" style={{ backgroundColor: HERO_PASTELS[pi % HERO_PASTELS.length] }}>{pi}</span>{de ? ph.phaseDe : ph.phase}</h4>
          <p className="mt-0.5 text-sm font-bold text-[#7cb518]">{t("road.target")}: {de ? ph.targetDe : ph.target}</p>
          <div className="mt-3 grid gap-1.5">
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
  const dash = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.getDashboard({}),
  });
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
    void queryClient.prefetchQuery({ queryKey: ["money"], queryFn: () => api.listMoney({}) });
    void queryClient.prefetchQuery({ queryKey: ["lists"], queryFn: () => api.listSharedLists({}) });
    void queryClient.prefetchQuery({ queryKey: ["reminders"], queryFn: () => api.listReminders({}) });
    void queryClient.prefetchQuery({ queryKey: ["ai-connections"], queryFn: () => api.getAiConnections({}) });
    void queryClient.prefetchQuery({ queryKey: ["negotiations"], queryFn: () => api.listNegotiations({}) });
    void queryClient.prefetchQuery({ queryKey: ["group-buys"], queryFn: () => api.listGroupBuys({}) });
    void api
      .autopilotRefresh({})
      .then((r) => { if (r.ran && (r.wishlistChecked > 0 || r.protectionChecked > 0)) queryClient.invalidateQueries(); })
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
  function changeLanguage(next: typeof lang) {
    setLang(next);
    persistProfile({ ...profile, language: localeOf(next) });
  }
  const theme = profile.theme;
  useEffect(() => {
    try { window.localStorage.setItem("modo-theme", theme); } catch { /* private mode */ }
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
        { label: t("nav.connections"), action: () => go("connections") },
        { label: t("premium.title"), action: () => go("premium") },
      ],
    },
    {
      title: t("footer.product"),
      links: [
        { label: t("footer.shop"), action: () => go("deals") },
        { label: t("footer.money"), action: () => go("money") },
        { label: t("footer.owned"), action: () => go("library") },
        { label: t("footer.deals"), action: () => go("deals") },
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
        { label: t("footer.terms"), action: () => goInfo("terms") },
        { label: t("footer.affiliate"), action: () => goInfo("affiliate") },
        { label: t("info.deploy.title"), action: () => goInfo("deploy") },
        { label: t("footer.imprint"), action: () => goInfo("imprint") },
      ],
    },
  ];
  const voicePrefs: VoicePrefs = { voiceOn: profile.voiceOn, voiceRate: profile.voiceRate };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]" data-theme={theme} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <SafeAreaTopScrim backgroundColor={theme === "dark" ? "#1d1220" : "#f6e8da"} />
      <header className="sticky top-0 z-30 bg-[var(--header-bg)] text-[var(--header-text)] shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
        <div className="mx-auto flex w-full max-w-7xl flex-nowrap items-center gap-1 px-4 py-3 min-[400px]:gap-1.5 sm:gap-3 sm:px-6 lg:px-10">
          <button type="button" onClick={() => go("home")} aria-label={t("header.homeAria")} className="owlget-logo font-display flex shrink-0 items-center gap-1.5 text-[20px] leading-none min-[400px]:gap-2 min-[400px]:text-[22px] sm:text-[30px]">
            <OwlMark size={24} className="shrink-0 sm:hidden" />
            <OwlMark size={30} className="hidden shrink-0 sm:block" />
            <span>OWLGET<span className="text-[#ff7a59]">.</span></span>
          </button>
          {/* Mobile: search is a single icon button — never a wide bar
              or full-width row. Tapping it opens Ask Owlget, where the
              actual search happens. mx-auto centres it in the space
              between the logo and the right-hand cluster (bell,
              profile, menu), so it sits in the middle of the bar. */}
          <button
            type="button"
            onClick={() => ask("")}
            aria-label={t("header.searchAria")}
            title={t("header.search")}
            className="mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--header-chip)] text-[var(--header-text)] ring-1 ring-[var(--border)] transition-transform hover:opacity-85 active:scale-95 sm:hidden"
          >
            <Search className="h-5 w-5" aria-hidden />
          </button>
          {/* Desktop/web: the normal search pill, as before. */}
          <button
            type="button"
            onClick={() => ask("")}
            aria-label={t("header.searchAria")}
            className="ml-1 hidden min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-[var(--header-chip)] px-4 text-left text-sm font-normal text-[var(--header-dim)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.99] sm:flex lg:max-w-xs"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 truncate">{t("header.search")}</span>
          </button>
          <nav aria-label={t("nav.sections")} className="ml-auto hidden items-center gap-1 lg:flex">
            {tabsList().slice(2, 7).map((t) => (
              <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)} className={`rounded-full px-3.5 py-2 text-sm font-bold transition-transform active:scale-95 ${tab === t.id ? (NAV_ACTIVE[t.id] ?? "bg-[var(--header-text)] text-[var(--header-bg)]") : "text-[var(--header-dim)] hover:text-[var(--header-text)]"}`}>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="hidden shrink-0 sm:block">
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
        {menuOpen && (
          <nav aria-label={t("nav.menuAria")} className="border-t border-[var(--border)] bg-[var(--header-bg)] px-4 pb-5 pt-2 sm:px-6 lg:px-10">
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
        <main ref={mainRef} className="h-[calc(100dvh-68px)] scroll-mt-[76px]">
          <ChatBoundary><ChatView seed={seed} go={go} prefs={voicePrefs} onPrefs={(p) => persistProfile({ ...profile, voiceOn: p.voiceOn, voiceRate: p.voiceRate })} displayName={profile.name.trim() || "there"} avatar={profile.avatar} avatarColor={profile.avatarColor} customUrl={null} /></ChatBoundary>
        </main>
      ) : (
      <main ref={mainRef} className="mx-auto w-full max-w-7xl scroll-mt-[76px] px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-10">
        <div key={`${tab}-${infoPage}`} className="animate-page">
          {tab === "home" && <ReferenceHome go={go} ask={ask} info={goInfo} />}
          {tab === "deals" && <ShopView go={go} />}
          {tab === "wishlist" && <ShopView go={go} />}
          {tab === "library" && <LibraryView ask={ask} />}
          {tab === "sell" && <SellView go={go} ask={ask} />}
          {tab === "money" && <MoneySection dashboard={dash.data} ask={ask} />}
          {tab === "loyalty" && <LoyaltyPage go={go} ask={ask} />}
          {tab === "lists" && <TogetherView ask={ask} />}
          {tab === "plan" && <PlanView />}
          {tab === "profile" && <ProfileView profile={profile} onSaved={setProfile} go={go} ask={ask} onLanguage={(loc) => { setLang(langFromLocale(loc)); persistProfile({ ...profile, language: loc }); }} />}
          {tab === "connections" && <AiConnectionsPage go={go} />}
          {tab === "premium" && <PremiumPage go={go} />}
          {tab === "info" && <InfoView page={infoPage} go={go} ask={ask} />}
        </div>
      </main>
      )}

      {tab !== "chat" && (
      <footer className="bg-[var(--footer-bg)] pb-28 pt-10 text-[var(--footer-text)] sm:pt-12">
        <Reveal>
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
          <p className="owlget-logo font-display flex items-center gap-3 text-[38px] leading-none sm:text-[46px]"><OwlMark size={42} className="shrink-0" /><span>OWLGET<span className="text-[#ff7a59]">.</span></span></p>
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

    </div>
  );
}
