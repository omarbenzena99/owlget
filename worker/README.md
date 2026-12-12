# Owlget checkout worker (free, everywhere route)

Owlget's website cannot drive another shop's checkout cross-origin, past
its login/CAPTCHA/payment — no website can. This worker is the free
automatic route that works at **every** retailer:

1. Approve once in Owlget (exact item, quantity, approved total cap).
2. Save the **worker job JSON** Owlget gives you.
3. Run the worker on your own computer (or a free/self-hosted box):

```bash
cd worker
npm install
export GEMINI_API_KEY=<your free key>   # optional AI fallback; deterministic steps need no key
node run.mjs job.json
```

What it does automatically: opens the exact product in a persistent
per-retailer browser profile (sign in once yourself — cookies persist),
dismisses cookies, sets quantity, adds to basket, opens basket →
checkout, guest checkout where offered, fills your address from a
**local** file only (`OWLGET_ADDRESS_FILE=address.json`, never uploaded),
verifies the visible total against your approved cap, then **stops at
payment with the browser open** for your one confirmation.

Hard stops (never automated): payment/card/IBAN, passwords, one-time
codes, CAPTCHA solving, final pay/place-order click, leaving the
retailer's domain, totals above your approved cap, expired approvals
(2h), out-of-stock / variant choices it cannot verify.

Status + screenshot land in `owlget-checkout-status.json/.png`.
Shopify/UCP stores don't need this — Owlget creates those checkouts
directly. Paid checkout APIs (Zinc/Rye/CartAI) remain unused by design.

Hosted (free) route: see `hosted/HOSTED.md` — ranked free hosts
(Oracle Always Free first), queue server, Docker/compose, and the
honest payment-takeover gap. Nothing is deployed by default.
