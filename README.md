# Owlget — Vercel / GitHub release package

Repo: **github.com/Omarbenzena99/owlget** (public — so: no secrets in the repo, ever.
Keys live only in Vercel Environment Variables; see `.env.example`.)

This package is an export of the **exact same files** as the main Owlget app
(no separate showcase, no redesign): `client-src/` is the React client source,
`server-src/` the typed server actions + schema + privileged host functions,
`drizzle/` the SQL migrations (0001–0009). The production hardening below is
already implemented in these files and verified in the Muse app.

## What is already hardened in this code

1. **Per-user data isolation** — every user-owned table carries `user_id`
   (migration `0009_per_user_data_isolation.sql`). Actions accept the signed-in
   session token (the client attaches it automatically) and scope every list,
   insert, update and delete: the owner account sees the legacy rows
   (`user_id = 0`) plus its own; any other account sees only its own rows.
   Per-user settings (profile, budget, household) use `u:<id>:…` keys.
   Verified with a two-account test: account B's wishlist item is invisible to
   the owner account, to account C and to anonymous calls; B's data export
   contains only B's account and rows.
2. **Owner gate** — API-key save/remove/test, OAuth client-ID setup, roadmap
   read/write, full-data reset and the production-config report reject any
   signed-in non-owner account ("Owner only"). A non-owner's reset deletes
   only their own rows + account. The Profile UI hides the Roadmap row for
   non-owner accounts.
3. **Price sanity** — category price bands (e.g. PlayStation 5 €280–€1,300,
   Sony WH-1000XM5 €110–€900, espresso machines €60–€2,500) plus a median
   outlier rule (drop < 45% or > 260% of the median offer) are applied:
   in live search results, on read of every saved report (so the swipe deck
   can never show a misprice), and by the `purgeImplausiblePrices` action
   (Profile → Your data → "Clean up misprices") which rewrites stored
   reports and clears implausible wishlist prices. Sandbox verification:
   the €18.18 XM5, €34.81 PS5 and €2,807.71 espresso offers were purged;
   legitimate offers (€229 XM5, €59.95 sneakers, €875 PS5) were untouched.
4. **Server env keys** — `GEMINI_API_KEY`, `TAVILY_API_KEY`, `GROQ_API_KEY`,
   `CARTESIA_API_KEY`, `ELEVENLABS_API_KEY` (plus `DATABASE_URL`,
   `AUTH_SECRET`, and the OAuth client IDs) are read on the host via the
   privileged `readEnv` function (`server-src/privileged.ts`) and win over
   keys saved in the app. AI Connections shows "Provided by the server
   environment" for env-sourced keys. `getProductionConfig` reports which
   env vars are present (booleans only). Existing monthly/daily free-tier
   quotas remain, and per-action rate limits were added (deal search 12/min,
   chat 20/min, TTS 40/min, scan 10/min, auth 10/min, …).
5. **Voice** — unchanged rule: AI voice only (Cartesia → ElevenLabs → Chirp →
   Gemini). The device/browser voice is never used, not even as a fallback.
6. **Social sign-in** — Google/Facebook/Apple buttons render **only** when
   that provider's client ID is configured (saved by the owner or via env
   var). No configured ID → no button.
7. **Honest surfaces** — Premium (€4.99/mo) and the Owlget Card remain
   waitlists (no payment taken), the legal/info pages ship as-is, and deal
   reports keep their affiliate disclosure.

## Deploy steps (Omar)

1. Push this package's contents to `Omarbenzena99/owlget` (keep the repo
   layout: `client/src`, `server/src`, `drizzle/` — rename the `*-src`
   folders back to `src` inside `client/` and `server/`).
2. Vercel → Add New Project → Import `owlget` → set the Environment
   Variables from `.env.example` (Production + Preview).
3. Database: create a free Neon (or Supabase) project, put its connection
   string in `DATABASE_URL`, and run the drizzle migrations in order.
4. Set a long random `AUTH_SECRET`.
5. Deploy → open the `*.vercel.app` URL → sign in with the owner account →
   Profile → AI connections: keys should show as env-provided →
   `getProductionConfig` (owner) should report all booleans true.
6. Later: buy `owlget.com` (Vercel → Domains) and point it at the project.

## Remaining production blockers (honest list)

- **Runtime port**: the Muse space runtime (SQLite + typed actions) is the
  source of truth today. The Vercel port must map the action layer onto
  Vercel Functions + the Postgres `DATABASE_URL`; the schemas, scoping
  rules and env contract in this package carry over unchanged, but the
  port itself is a separate build step — it is NOT done by copying files.
- **Anonymous = owner** inside Muse (the artifact is private to Omar).
  A public deployment must require a session for data actions; the scope
  logic already supports it (pass the token, reject when absent).
- **Group buys / shared lists** are collaborative by design: joining by
  code crosses accounts intentionally; a joined group created by another
  account does not yet appear in the joiner's own list view.
- **Chat data answers** are composed by the client from the scoped list
  actions, so they inherit isolation; the chat intent classifier itself
  reads no user rows.
- **Domain, trademark clearance and social handles** for "Owlget" are not
  yet secured; Premium/Card have no billing behind them (waitlists only).
