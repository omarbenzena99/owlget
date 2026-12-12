# Hosted checkout worker — free options, honest ranking (checked 2026-12-12)

The local worker (`../run.mjs`) needs a machine that is awake when a
job arrives, can run Chromium, and keeps a **persistent per-retailer
browser profile** (cookies) between runs. That profile requirement —
plus RAM for Chromium (≥1 GB realistically, 2 GB+ comfortable) —
kills most "free hosting". Free tiers change often; figures below
are from provider docs/pricing as reported Dec 2026, re-verify at
signup. Nothing here was deployed; no accounts created, no spend.

## Ranked

| # | Host | Free terms (Dec 2026) | Persistent profile | Chromium | Always-on | Verdict |
|---|------|----------------------|--------------------|----------|-----------|---------|
| 1 | **Oracle Cloud Always Free** | Ampere A1 ARM **2 OCPU / 12 GB total** (cut Jun 2026 from 4/24 — old guides lie), 200 GB block storage, 10 TB egress, life of account, home region only. Card for identity; un-upgraded account cannot be charged. | ✅ real VM disk | ✅ | ✅ (idle reclaim risk, below) | **Best free host. Only true free persistent VM with enough RAM.** |
| 2 | Northflank Sandbox | Up to $20/mo resources, 2 services/2 jobs/1 DB, "always on, no sleeping", volumes. Payment method reportedly required despite "no card" marketing; sandbox = testing, not production. | ✅ volume | ⚠️ small compute plans (0.5 vCPU/1 GB ≈ $12) fit credit but Chromium is tight | ✅ | Good test host; ToS/production + card caveats. |
| 3 | Fly.io Free (relaunched Nov 2026) | $5/mo usage with card on file, ≤3 shared-CPU Machines, volumes ≤5 GB. **Cliff:** exceed $5 → moved to pay-as-you-go and the whole month bills from $0. 512 MB Machine ≈ $3.69/mo + volume/egress. | ✅ volume | ⚠️ 512 MB–1 GB RAM is marginal | ✅ if sized inside $5 | Workable, but bill-cliff + RAM risk. Older sources say "no free tier" — verify in dashboard. |
| 4 | Google Cloud e2-micro | 1 VM/mo, 2 shared vCPU, **1 GB RAM**, 30 GB disk, US regions only (us-west1/central1/east1), billing account required. Public IPv4 ≈ $3.65/mo → **not truly $0** with a public IP. | ✅ | ⚠️ 1 GB tight, US IP for DE retailers | ✅ | Only if Oracle capacity fails; expect small bill. |
| 5 | Railway Free | $5 trial/30 days, then Free = $1/mo credit (one Dec source claims $5 — verify), **0.5 GB RAM cap**, 0.5 GB volume, sleeps when idle. | ⚠️ tiny volume | ❌ 512 MB cap → OOM likely | ❌ sleeps | No. |
| 6 | Render Free | 512 MB / 0.1 CPU, 750 h/mo, **spins down after 15 min idle** (~1 min wake), **no persistent disk** on free. | ❌ wiped | ❌ | ❌ | No — profile lost every spin-down. |
| 7 | Koyeb Free | 512 MB / 0.1 vCPU, Frankfurt or DC, scales to zero after 1 h, **no volumes**. | ❌ | ❌ | ❌ | No. |
| 8 | Hugging Face Spaces | CPU Basic 2 vCPU/16 GB is "free" hardware, but **Docker/Gradio Spaces now need PRO $9/mo**; free hardware sleeps when unused, 50 GB disk non-persistent. | ❌ | — | ❌ | No longer free for Docker. |
| 9 | GitHub Actions | Public repo: unlimited standard-runner minutes; private Free: 2,000 min/mo. 6 h/job cap, ephemeral VM. | ❌ (cache/artifacts would mean storing retailer cookies in CI — never do this) | ✅ per run | ❌ batch only | Guest-checkout experiments only. CI is not hosting; using it as a worker risks ToS/account. |
| 10 | Cloudflare Browser Run | Workers Free: **10 browser-minutes/day**, 3 concurrent, 60 s idle timeout (keep-alive ≤20 min), no documented profile/login persistence. | ❌ | managed | ❌ | Demo-scale only. |
| 11 | Deno Deploy | Free 1M req, scale-to-zero ~30 s, no filesystem/Chromium; reported shutdown ~Apr 2027 after Cloudflare acquisition. | ❌ | ❌ | ❌ | No. |

## The two honest blockers (any host)

1. **Payment takeover gap.** Locally, the worker leaves the browser
   open at payment for Omar. Hosted/headless, there is no browser to
   hand over: the basket lives in the hosted profile's session, so
   opening the checkout URL on a phone usually shows an empty basket
   / logged-out session. Real options, none free-and-clean:
   (a) private remote desktop (noVNC over Tailscale) into the hosted
   browser and pay there — card typed into a cloud VM session;
   trust + retailer bot-flag risk, single-user only;
   (b) worker prepares, Omar re-does basket on phone (hosted value
   ≈ price/total verification only);
   (c) Shopify/UCP stores already bypass this — real checkout link.
   **Do not promise phone-only "approve once, tap pay" for arbitrary
   retailers until (a) is built and Omar accepts its trust model.**
2. **Profile custody + datacenter IP.** Hosted profiles store live
   retailer login cookies on that server; whoever compromises it (or
   the worker token) can act as Omar at those retailers. Datacenter
   IPs also trigger CAPTCHA/bot checks far more than a home IP, and
   the worker correctly stops at CAPTCHA — expect more blocks than
   local. Retailer ToS on automation varies; own account, human
   pace, one job at a time (enforced), stop at every guardrail.

Safety preserved in hosted mode: same `run.mjs` hard stops (never
card/IBAN/password/OTP/CAPTCHA/final-pay), domain lock, approved-cap
total check, 2 h approval expiry re-checked at run start, sensitive
fields refused at submission, job payload deleted after run,
screenshots never served, interrupted jobs never auto-rerun
(double-basket risk), single concurrency, loopback-only port.

## Omar-only steps — best free host (Oracle Always Free)

1. Sign up at Oracle Cloud (card for identity verification; **do not
   upgrade to Pay As You Go** — staying Always Free is what makes
   charging impossible). Pick home region carefully: it cannot be
   changed; Frankfurt (eu-frankfurt-1) if offered.
2. Create instance: shape **VM.Standard.A1.Flex, 2 OCPU / 12 GB**
   (not the old 4/24), Ubuntu 24.04 ARM, boot volume ≤100 GB (200 GB
   total pool). "Out of capacity" is common — retry at off-hours /
   another availability domain; do not accept a paid shape.
   Idle-reclaim rule: instances under 20% CPU+network+memory (95th
   pct, 7 days) may be reclaimed — the worker + healthchecks are
   real use, but keep the compose volume backed up (`docker run
   --rm -v owlget-data:/data -v $PWD:/backup alpine tar czf
   /backup/owlget-data.tgz /data`) and accept a 10-minute rebuild.
3. SSH in, install Docker + compose plugin, copy this `worker/`
   folder up, then:
   `cp hosted/.env.example .env` → set `OWLGET_WORKER_TOKEN`
   (`openssl rand -hex 32`) and optional free Gemini/Groq key →
   `docker compose up -d --build` → `curl localhost:8787/healthz`.
   First build is also the first real Docker build test (no Docker
   on the dev box) — report any build error before proceeding.
4. Install Tailscale on the VM + phone; reach the worker only via
   the tailnet (`tailscale serve` / direct tailnet IP). Do **not**
   open 8787 in Oracle security lists or iptables.
5. One-time per retailer: sign-in still needs a human in that
   profile (headful/noVNC session over Tailscale) — the worker
   never types passwords. Until that takeover path exists, hosted
   jobs are guest-checkout / already-logged-in only.
6. Submit a job: `curl -H "Authorization: Bearer $TOKEN" -H
   'content-type: application/json' -d '{"idempotencyKey":"...","job":{...}}'
   http://<tailnet-host>:8787/jobs`, poll `GET /jobs/<id>`.

## What is built (this package, undeployed)

- `hosted/server.mjs` — loopback queue server (auth, idempotency,
  cancel-queued, health, timeout/kill, state persistence, restart
  recovery), runs existing `run.mjs --headless` unchanged.
- `hosted/queue-core.mjs` — pure auth/sensitive-field/validation logic.
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`,
  `hosted/.env.example` — non-root, cap-dropped, 1 GB shm for
  Chromium, persistent `/data` volume, healthcheck, log rotation.
- `tests/hosted-worker.test.ts` — core + live-server tests with a
  fake runner (no browser/retailer).

Not built (needs Omar decision/host): Owlget→worker polling wiring
in the Vercel API (token storage, per-user routing — single-user
only until profile custody is solved), noVNC takeover, Docker build
verification, any deployment.
