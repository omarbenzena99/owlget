// Shared UI primitives + small on-device helpers used by both the
// main bundle (App.tsx) and lazy route chunks (views/AdminView.tsx).
// Moved verbatim out of App.tsx for the Admin route split; keeping
// them here avoids a circular App <-> AdminView runtime import.
import { useEffect, useState, type ReactNode } from "react";
import { actionFields } from "./fields" with { type: "macro" };
import { fmtMoney } from "../i18n";
import type { Actions } from "../../server/src/actions-types";

export const FIELDS = actionFields<typeof Actions>();

export function fmt(cents: number | null | undefined): string {
  return fmtMoney(cents);
}

export const inputCls =
  "min-h-12 w-full min-w-0 rounded-[var(--radius-control)] border-0 bg-[var(--surface-2)] px-4 py-3 text-base text-[var(--text)] placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]";
export const labelCls = "mb-1.5 block text-[13px] font-bold text-[var(--text)]";
export const btnPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--accent)] px-6 py-3 text-sm font-bold tracking-tight text-[var(--on-accent)] shadow-[var(--shadow-raised)] ring-1 ring-black/10 transition-[transform,background-color,box-shadow] duration-[var(--motion-fast)] active:scale-[0.98] disabled:opacity-50";
export const btnLime =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--brand-lime)] px-6 py-3 text-[15px] font-bold tracking-tight text-[#24102e] shadow-[var(--shadow-raised)] transition-[transform,background-color,box-shadow] duration-[var(--motion-fast)] active:scale-[0.98] disabled:opacity-50 min-h-12 w-full sm:w-auto";
export const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] border-0 bg-[var(--surface-2)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] ring-1 ring-[var(--border)] transition-transform active:scale-[0.98] disabled:opacity-50";

export function Field({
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
export function OwlMark({ size = 26, beak = "var(--lime)", className = "" }: { size?: number; beak?: string; className?: string }) {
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


// Error visibility (launch checklist): the app records its own
// crashes and unhandled promise failures on THIS device (capped ring
// buffer in localStorage, newest first) and the owner reads them in
// Admin below — so a dead-button class of bug is visible without
// waiting for a user to report it. Nothing is transmitted anywhere;
// an external reporter (e.g. Sentry) can forward these later.
export type ClientError = { at: number; message: string; source: "error" | "promise" | "manual" };
export const ERROR_LOG_KEY = "owlget-errors-v1";
export const ERROR_LOG_CAP = 25;
export function readClientErrors(): ClientError[] {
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
export function recordClientError(message: string, source: ClientError["source"]) {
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
export function installErrorCapture() {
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

export type ConsentChoice = { decided: boolean; optional: boolean };
const CONSENT_KEY = "owlget-consent-v1";
function optionalStoreKeys(): string[] {
  return ["modo-chat-v1",
    "modo-last-deal-v1", "owlget-deck-v1", "owlget-deck-streak", ERROR_LOG_KEY, "modo-onboarding-dismissed"];
}
export function readConsent(): ConsentChoice {
  // Read from every store the choice was written to: localStorage is
  // partitioned/reset in some webviews (viewport or language switch
  // remounting in a fresh storage partition re-showed the banner),
  // so the cookie + session copies keep a decided choice decided.
  const raws: (string | null)[] = [];
  try { raws.push(window.localStorage.getItem(CONSENT_KEY)); } catch { /* ignore */ }
  try { raws.push(window.sessionStorage.getItem(CONSENT_KEY)); } catch { /* ignore */ }
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_KEY}=([^;]*)`));
    raws.push(m?.[1] ? decodeURIComponent(m[1]) : null);
  } catch { /* ignore */ }
  for (const raw of raws) {
    if (!raw) continue;
    try {
      const p = JSON.parse(raw) as { optional?: unknown };
      if (typeof p.optional === "boolean") return { decided: true, optional: p.optional };
    } catch { /* try next store */ }
  }
  return { decided: false, optional: true };
}
export function optionalStorageAllowed(): boolean {
  const c = readConsent();
  return !c.decided || c.optional;
}
export function saveConsentChoice(optional: boolean) {
  const raw = JSON.stringify({ optional, at: Date.now() });
  try { window.localStorage.setItem(CONSENT_KEY, raw); } catch { /* ignore */ }
  try { window.sessionStorage.setItem(CONSENT_KEY, raw); } catch { /* ignore */ }
  try { document.cookie = `${CONSENT_KEY}=${encodeURIComponent(raw)}; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax`; } catch { /* ignore */ }
  if (!optional) {
    for (const k of optionalStoreKeys()) { try { window.localStorage.removeItem(k); } catch { /* ignore */ } }
  }
}

export type AdminData = typeof import("../admin-data");
let adminDataCache: AdminData | null = null;
export function useAdminData(): AdminData | null {
  const [data, setData] = useState<AdminData | null>(adminDataCache);
  useEffect(() => {
    if (adminDataCache) { setData(adminDataCache); return; }
    let live = true;
    import("../admin-data").then(
      (m) => { adminDataCache = m; if (live) setData(m); },
      () => { /* chunk failed: loading line stays, retry on remount */ },
    );
    return () => { live = false; };
  }, []);
  return data;
}


export function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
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

export const HERO_PASTELS = ["#cdf463", "#e3d7ff", "#ffb59d", "#fdeeda", "#e3d7ff", "#ffb59d"];
