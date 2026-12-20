// Admin route chunk — owner-only panels (push setup, OAuth setup,
// legal details, autopilot, data tools; checks/roadmap collapsed).
// API connections live in Profile > API (simple Connect list). Split out of
// App.tsx and loaded with React.lazy only when the admin tab opens,
// so customers never download it in the entry bundle. Code moved
// verbatim; shared primitives live in ../lib/shared.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
ArrowLeft, Bell, Check, CircleAlert,
ClipboardCheck, Download, Mail, Mic, Play, Plug, RefreshCw,
ShieldCheck, Sparkles, Trash2, X
} from "lucide-react";
import { api } from "../api";
import { localeOf, t, useLang } from "../i18n";
import {
ERROR_LOG_KEY, FIELDS, Field, HERO_PASTELS, OwlMark, btnGhost, btnPrimary, fmt,
Toggle, inputCls, optionalStorageAllowed, readClientErrors,
useAdminData, type ClientError,
} from "../lib/shared";
import type { OAuthProvider, Profile, Tab } from "../App";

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
  const saveFbApproved = useMutation({
    mutationFn: async (approved: boolean) => await api.saveOAuthConfig({ provider: "facebook", clientId: "", facebookApproved: approved }),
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
            {p.id === "facebook" && (
              <label className="mt-3 flex min-h-11 items-start gap-2.5 text-sm font-medium text-[var(--text)]">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#7cb518]"
                  checked={oauthCfg.data?.facebookLoginApproved === true}
                  disabled={saveFbApproved.isPending || oauthCfg.isPending}
                  onChange={(e) => saveFbApproved.mutate(e.target.checked)}
                  aria-label={t("admin.fbApproved")}
                />
                <span>{t("admin.fbApproved")}<span className="block text-xs font-normal leading-relaxed text-[var(--dim)]">{t("admin.fbApprovedHint")}</span></span>
              </label>
            )}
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

function SiteCheckReport() {
  const lang = useLang();
  const de = lang === "de";
  const adminData = useAdminData();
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
        {!adminData && <li className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-bold text-[var(--dim)]" role="status">{t("common.loading")}</li>}
        {(adminData?.SITE_CHECK ?? []).map((f, i) => (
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
    { label: t("launch.live.payments"), done: false /* Stripe keys alone enable no checkout — Premium is waitlist-only until a real Checkout/webhook flow exists */ },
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
export default function AdminView({ go, profile, onProfile }: { go: (t: Tab) => void; profile: Profile; onProfile: (p: Profile) => void }) {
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
      <div className="flat-top sec-top rounded-[24px] p-4 text-[var(--hero-text)] sm:p-5" style={{ "--sec-accent": "var(--sec-deals)" } as CSSProperties}>
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#37232d" /></span>
        <div className="relative flex items-center gap-3.5">
          <span className="icon-disc h-11 w-11 bg-white/75 text-black ring-1 ring-black/10"><Plug className="h-5 w-5" aria-hidden /></span>
          <h2 className="font-display text-3xl font-black tracking-tight">{t("admin.title")}</h2>
        </div>
        {d && (
          <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statSaved")}: {fmt(d.totalSavedCents)}</span>
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statDeals")}: {d.dealCount}</span>
            <span className="rounded-full bg-[var(--header-chip)] px-3 py-1.5 ring-1 ring-[var(--border)]">{t("prof.statOwned")}: {d.ownedCount}</span>
            {wlQ.data && wlQ.data.count > 0 && <span className="rounded-full bg-[#171321] px-3 py-1.5 text-white">{t("premium.count", { n: String(wlQ.data.count) })}</span>}
          </div>
        )}
      </div>

      <PushAdminCard />
      <OAuthSetupSection />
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

      <details className="grid gap-4 rounded-[22px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
        <summary className="flex min-h-11 cursor-pointer items-center font-display text-lg font-extrabold text-[var(--text)]">Checks &amp; roadmap</summary>
        <div className="mt-3 grid gap-4">
          <ProductionReadiness />
          <LaunchChecklist />
          <SiteCheckReport />
          <ErrorLogPanel />
          <VoiceLogPanel />
          <AiRouterTestPanel />
          <RoadmapView />
        </div>
      </details>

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


// Roadmap (owner-only, rendered inside AdminView above).
function RoadmapView() {
  const lang = useLang();
  const de = lang === "de";
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["roadmap"], queryFn: () => api.getRoadmapState({}) });
  const checked = new Set(state.data?.checked ?? []);
  const adminData = useAdminData();
  const roadmap = adminData?.ROADMAP ?? [];
  const total = roadmap.reduce((n, ph) => n + ph.items.length, 0);
  const toggle = (id: string) => {
    const next = new Set(checked); if (next.has(id)) next.delete(id); else next.add(id);
    void api.saveRoadmapState({ checked: [...next] }).then(() => queryClient.invalidateQueries({ queryKey: ["roadmap"] })).catch(() => undefined);
  };
  return (
    <div className="grid gap-4">
      <section className="flat-top sec-top rounded-[24px] p-4 text-[var(--hero-text)] sm:p-5" style={{ "--sec-accent": "var(--sec-deals)" } as CSSProperties}>
        <span aria-hidden className="pointer-events-none absolute -bottom-7 right-3 opacity-[0.13]"><OwlMark size={104} beak="#37232d" /></span>
        <div className="relative">
        <h3 className="font-display text-xl font-extrabold">{t("road.title")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--hero-sub)]">{t("road.intro")}</p>
        <p className="mt-3 font-display text-lg font-black">{t("road.math")}</p>
        <p className="mt-1 text-sm text-[var(--hero-sub)]">{t("road.progress", { done: String(checked.size), total: String(total) })}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--header-chip)]" role="progressbar" aria-valuenow={checked.size} aria-valuemin={0} aria-valuemax={total}><div className="h-full rounded-full bg-[var(--hero-text)]" style={{ width: `${total ? (checked.size / total) * 100 : 0}%` }} /></div>
        </div>
      </section>
      {!adminData && <p className="rounded-[22px] bg-[var(--surface)] p-4 text-sm font-bold text-[var(--dim)] shadow-[var(--shadow-card)]" role="status">{t("common.loading")}</p>}
      {roadmap.map((ph, pi) => (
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

