// Admin route chunk — owner-only panels (AI/retailer connections,
// push setup, OAuth setup, readiness, error/voice logs, AI router
// test, site check, legal details, launch checklist). Split out of
// App.tsx and loaded with React.lazy only when the admin tab opens,
// so customers never download it in the entry bundle. Code moved
// verbatim; shared primitives live in ../lib/shared.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bell, Check, CheckCircle2, CircleAlert,
  ClipboardCheck, Download, Mail, Mic, Play, Plug, RefreshCw,
  ShieldCheck, Sparkles, Trash2, X,
} from "lucide-react";
import { api, type ApiResponse } from "../api";
import { getLang, localeOf, t, useLang } from "../i18n";
import {
  ERROR_LOG_KEY, FIELDS, Field, HERO_PASTELS, OwlMark, btnGhost, btnPrimary, fmt,
  Toggle, inputCls, optionalStorageAllowed, readClientErrors,
  useAdminData, type ClientError,
} from "../lib/shared";
import type { OAuthProvider, Profile, Tab } from "../App";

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
          spellCheck={false}
          autoCapitalize="off"
          className="min-h-[52px] min-w-0 flex-1 rounded-2xl border-[1.5px] border-solid border-[var(--input-border)] bg-[var(--input-bg)] px-4 text-base text-[var(--text)] placeholder:text-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-[#cdf463]"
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
        <Field label={t("conn.clientSecret")}><input aria-label={t("conn.clientSecret")} {...FIELDS.saveEbayCredentials.clientSecret} type="password" spellCheck={false} autoCapitalize="off" className={inputCls} value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoComplete="off" /></Field>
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
        <Field label={t("rapi.amazon.secretKey")}><input aria-label={t("rapi.amazon.secretKey")} {...FIELDS.saveAmazonPaapiCredentials.secretKey} type="password" spellCheck={false} autoCapitalize="off" className={inputCls} value={secretKey} onChange={(e) => setSecretKey(e.target.value)} autoComplete="off" /></Field>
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
        <Field label={t("rapi.awin.feedKey")}><input aria-label={t("rapi.awin.feedKey")} {...FIELDS.saveAwinCredentials.feedApiKey} type="password" spellCheck={false} autoCapitalize="off" className={inputCls} value={feedApiKey} onChange={(e) => setFeedApiKey(e.target.value)} autoComplete="off" /></Field>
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
            <Field label={t("pushAdmin.privateKey")}><input aria-label={t("pushAdmin.privateKey")} {...FIELDS.saveVapidKeys.privateKey} type="password" spellCheck={false} autoCapitalize="off" className={inputCls} value={privateKey} onChange={(e) => setPrivateKey(e.target.value)} autoComplete="off" /></Field>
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

