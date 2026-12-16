# Owlget — standalone Vercel package (FULL app: frontend + real backend)

Repo target: **github.com/Omarbenzena99/owlget** (public — no secrets in the
repo, ever; keys belong in Vercel Environment Variables, see `.env.example`).

This is the complete Owlget app for Vercel: the exact same frontend as the
Muse app **plus the real backend**, ported 2026-12-09. The earlier
frontend-only export (localStorage stub, honest "not connected" answers) is
gone — the stub file is deleted and the client talks to the real API.

## How the backend port works

| Muse piece | Vercel replacement |
| --- | --- |
| `@hatch/space-sdk` action client | `src/api.ts` — plain `fetch` POST `{ action, args }` to `/api/actions`, session token attached exactly as before |
| Typed actions (`server/src/actions.ts`, 149 actions) | `api/_lib/actions.ts` — the **same file**, only 4 import lines changed (`./sdk.js`, `./privileged.js`, `./schema.js`, `./push.js` shims/copies in `api/_lib/`) |
| Muse runtime `ctx` (SQLite db, inference, web search, env) | `api/_lib/runtime.ts` — Drizzle over Postgres, Gemini→Groq inference, Tavily web search, `process.env` for the privileged env reads |
| SQLite schema + migrations 0001–0009 | `api/_lib/schema.ts` (Postgres dialect, same tables/columns) + idempotent DDL in `drizzle-pg/0001_postgres_schema.sql`, auto-applied on cold start |
| Server-side validation | The dispatcher (`api/actions.ts`) validates every request against the action's own Zod schema before the handler runs |
| Accounts / sessions | Unchanged code: PBKDF2 password hashes, SHA-256-hashed session tokens, 30-day expiry, **per-user isolation** (migration 0009 scoping), owner-gated key/export/reset actions |

**Env keys are server-side only.** An env key wins over a key saved in the
app (the in-app AI-connections page keeps working, owner-gated, with masked
last-4 display). `getAiConnections` / `getProductionConfig` and
`GET /api/actions` report only booleans/masked forms — never a key value.

**Graceful errors:** a missing `DATABASE_URL` or provider key produces a
plain-language error in the UI ("set X in Vercel → Settings → Environment
Variables"), and AI features degrade exactly as in the Muse app (deterministic
fallbacks, honest "no offers found" verdicts — never invented prices).

## Deploy (the whole flow)

1. **Database (one-time, free):** create a Neon project (neon.tech, free
   tier) → copy its pooled connection string.
2. **Vercel → Project → Settings → Environment Variables** (Production):
   `DATABASE_URL` (from step 1), `GEMINI_API_KEY`, `TAVILY_API_KEY`,
   `GROQ_API_KEY`, `AUTH_SECRET` (long random string), optionally
   `CARTESIA_API_KEY` / `ELEVENLABS_API_KEY` / OAuth client IDs. Optional free integrations: `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` + `VAPID_SUBJECT` for Web Push alerts (or generate the pair in Admin → Push alerts — no env needed), `AWIN_PUBLISHER_ID` + `AWIN_FEED_API_KEY` for Awin retailer feeds, `EBAY_CLIENT_ID` + `EBAY_CLIENT_SECRET` + `EBAY_RUNAME` (+ optional `EBAY_CAMPAIGN_ID` for Partner Network tracked links) — each also saveable in Admin → Retailer APIs, and each inert/honest until Omar's own free accounts exist.
   Omar's existing free keys from the Muse app can be reused; they must be
   pasted into Vercel by hand — they are never in this repo.
3. Push the **contents of this folder** to `Omarbenzena99/owlget` (this
   folder's root is the repo root). Vercel auto-deploys: framework **Vite**,
   build `npm run build`, output `dist` (already in `vercel.json`); the
   `api/` functions deploy alongside.
4. First request auto-creates all tables (idempotent DDL). Verify:
   `GET https://owlget.vercel.app/api/actions` → `{ ok: true, actions: 149,
   database: true, envKeys: {…} }`, then register an account, run a deal
   search, and repeat the two-account isolation check on the live URL.

## Stripe Premium webhook

Checkout uses `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID`. Entitlement is
stored only after Stripe says the session is paid (`confirmPremiumCheckout`
on return, or the webhook).

`STRIPE_WEBHOOK_SECRET` is required for renewals and cancellations. In
Stripe → Developers → Webhooks, add:

`https://owlget.vercel.app/api/stripe-webhook`

Events: `checkout.session.completed`, `customer.subscription.updated`,
`customer.subscription.deleted`. Paste the `whsec_` value as
`STRIPE_WEBHOOK_SECRET`. If it is missing, `POST /api/stripe-webhook`
returns 503 and logs that the secret is not set. No secret belongs in
the repo.

Optional hardening: `OWLGET_REQUIRE_AUTH=1` makes all data actions require
a signed-in session on this public deployment (default off = the Muse app's
behaviour: anonymous calls use the owner scope, signed-in accounts are fully
isolated from each other).

## What works on Vercel now

Everything the Muse app does: homepage + all pages, 9 languages + RTL,
light/dark themes, real accounts (email + OAuth when client IDs are set),
wishlist, library/product passports, money, shared lists, reminders,
negotiations, group buys, Negotiate Hub, loyalty/gift cards/coupons,
Premium + Card waitlists, data export, the daily swipe deck — **and** the
live features: retailer deal search with source-verified prices, Ask Owlget
chat, AI voice (Gemini TTS, Cartesia/ElevenLabs when keyed), receipt-photo
scanning, price checks and price protection. All of it needs the env vars
above; without a given key, that feature answers honestly instead of faking
results.

## Verification (all run 2026-12-09, this package)

- `npm run build` — Vite production build succeeds.
- `npm run typecheck` — client typechecks clean against the REAL action
  types (the earlier untyped-client wart is fixed: `server/src/actions-types.ts`
  re-exports the ported actions, `src/api.ts` infers request/response types).
- `npm run typecheck:api` — the backend (`api/`, `tests/`) typechecks clean.
- `npm run test:backend` — 19 tests against a real Postgres engine
  (PGlite in-process): schema self-provisioning, register/sign-in/duplicate/
  wrong-password, **two-account isolation** (B cannot see or delete A's rows;
  B's reset wipes only B's data), owner gates, dispatcher validation +
  health endpoint, and honest no-key degradation (zero invented offers,
  speech note instead of fake audio, deterministic chat fallback).

## Upload checklist — every file that must be in the GitHub repo

The repo root is THIS folder's root. All 55 files below must be present;
Vercel builds the frontend (`npm run build` → `dist/`) and deploys
`api/actions.ts` as a Function. **Do not skip `api/_lib/`**: the
dispatcher imports `./_lib/actions.js`, `./_lib/runtime.js` and
`./_lib/db.js`, and those import the rest of `_lib` — without the folder
the Vercel build fails with "Cannot find module './_lib/…'". (That is
exactly what was missing on GitHub: `api/` contained only `actions.ts`.)

**ESM extensions are load-bearing**: this package is pure ESM
(`"type": "module"`), and Node's ESM loader — which runs the compiled
Function — rejects extensionless relative imports with
`ERR_MODULE_NOT_FOUND`, even though TypeScript's bundler resolution
accepted them (that was the follow-up "module not found _lib/actions"
failure after the folder itself was uploaded). Every relative import in
`api/` and `tests/` therefore carries its explicit `.js` extension, and
`tsconfig.api.json` uses NodeNext resolution so `typecheck:api`
enforces it. Verified in this package state: `npm run typecheck` +
`typecheck:api` clean, 19/19 backend tests pass, and the compiled
Function loads under plain Node ESM.

```
.env.example
.gitignore
README.md
api/actions.ts            ← the Function (dispatcher + health GET)
api/_lib/actions.ts       ← REQUIRED by api/actions.ts (149 actions)
api/_lib/runtime.ts       ← REQUIRED (createCtx)
api/_lib/db.ts            ← REQUIRED (Postgres pool + ensureSchema)
api/_lib/schema.ts        ← REQUIRED (Postgres schema)
api/_lib/ddl.ts           ← REQUIRED (idempotent table DDL)
api/_lib/sdk.ts           ← REQUIRED (defineAction/z shims)
api/_lib/privileged.ts    ← REQUIRED (env reads)
drizzle-pg/0001_postgres_schema.sql
drizzle/0001_initial.sql
drizzle/0002_modo_core_tables.sql
drizzle/0003_add_users_and_auth_sessions.sql
drizzle/0004_protection_negotiations_group_buys.sql
drizzle/0005_loyalty_giftcards_coupons.sql
drizzle/0006_price_history_plans_contracts_goals_gifts.sql
drizzle/0007_negotiate_hub_threads_messages.sql
drizzle/0008_delivery_returns_tracking.sql
drizzle/0009_per_user_data_isolation.sql
index.html
package.json
package-lock.json
server/src/actions-types.ts   ← REQUIRED (client imports the real action types from here)
server/src/actions.ts
server/src/privileged.ts
server/src/schema.ts
src/App.tsx
src/api.ts
src/assets/app-store-badge.svg
src/assets/companion.webp
src/assets/espresso.webp
src/assets/google-play-badge.png
src/assets/headphones.webp
src/assets/laptop.webp
src/assets/logos/amazon.svg
src/assets/logos/ebay.svg
src/assets/logos/mediamarkt.svg
src/assets/logos/otto.svg
src/assets/logos/saturn.svg
src/assets/logos/zalando.svg
src/assets/sneakers.webp
src/globals.d.ts
src/i18n.ts
src/lib/compat.tsx
src/lib/fields.ts
src/main.tsx
src/theme.css
tests/backend.test.ts
tests/bun-test.d.ts
tsconfig.api.json
tsconfig.json
vercel.json
vite.config.ts
```

NOT uploaded: `node_modules/` and `dist/` (Vercel installs and builds
both), and no `.env` file ever (keys live in Vercel Environment
Variables only).

**Delete from the GitHub repo root** (leftovers of the first
frontend-only export — nothing in the current package references them):
`client-src/`, `server-src/`, `client-index.html`.

## Layout

- `src/` — the app (App.tsx, i18n.ts, theme.css, assets/, lib/ shims)
- `api/actions.ts` — the single dispatching Vercel Function (+ health GET)
- `api/_lib/` — ported actions, Postgres schema, DDL, runtime ctx, SDK shims
- `drizzle-pg/0001_postgres_schema.sql` — the Postgres DDL (reference/manual)
- `server/src/` — the original Muse server source (reference; the port in
  `api/_lib/actions.ts` is generated from it — see the header of that file)
- `drizzle/` — the Muse app's SQLite migrations 0001–0009 (reference)
- `tests/backend.test.ts` — the backend verification suite

## History

- 2026-12-09 (earlier): frontend-only export with localStorage stub;
  click-feedback fix (global interaction layer in `theme.css`, boot
  watchdog in `index.html`, real social links) — all still in place.
- 2026-12-09: **backend port** (this state) — stub removed, real
  Vercel Functions + Postgres backend, env-key wiring, typed client,
  test suite. Launch readiness lives in `../owlget-launch-checklist.md`.
- 2026-12-09 (later): **`api/_lib` fix** — the GitHub repo's `api/`
  folder held only `actions.ts`; its seven `_lib` modules never got
  uploaded, so the Vercel Function could not resolve `./_lib/actions`,
  `./_lib/runtime` or `./_lib/db`. Package re-synced from the current
  Muse app (client `src/App.tsx`, server actions → `server/src/` +
  regenerated `api/_lib/actions.ts`, now 127 actions), fully
  re-verified (client + API typechecks clean, 19/19 backend tests,
  production build), `owlget-vercel.zip` rebuilt, and the complete
  55-file upload checklist added above.
