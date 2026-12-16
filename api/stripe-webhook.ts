// Stripe webhook. Register this URL in Stripe → Developers → Webhooks:
//   https://owlget.vercel.app/api/stripe-webhook
// Events: checkout.session.completed, customer.subscription.updated,
// customer.subscription.deleted.
// Requires STRIPE_WEBHOOK_SECRET (whsec_…). Without it this endpoint
// refuses the event — Checkout can still grant Premium when the buyer
// returns, via confirmPremiumCheckout.

import { getDb, ensureSchema } from "./_lib/db.js";
import { entitlementFromSession, readEntitlements, saveEntitlement, verifyStripeSignature, type PremiumEntitlement } from "./_lib/premium.js";

export const config = { api: { bodyParser: false } };

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  on?: (event: string, cb: (chunk: Buffer) => void) => void;
}
interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

function header(req: VercelReq, name: string): string | null {
  const h = req.headers ?? {};
  const v = h[name] ?? h[name.toLowerCase()];
  if (Array.isArray(v)) return v[0] ?? null;
  return typeof v === "string" ? v : null;
}

async function rawBody(req: VercelReq): Promise<string> {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    if (!req.on) return resolve();
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve());
    req.on("error", reject);
  });
  return Buffer.concat(chunks).toString("utf8");
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only." });
    return;
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set. Register https://owlget.vercel.app/api/stripe-webhook in Stripe and add the whsec_ value in Vercel.");
    res.status(503).json({
      error: "STRIPE_WEBHOOK_SECRET is not set. Add it in Vercel, then register https://owlget.vercel.app/api/stripe-webhook in Stripe.",
    });
    return;
  }
  const raw = await rawBody(req);
  if (!verifyStripeSignature(raw, header(req, "stripe-signature"), secret)) {
    res.status(400).json({ error: "Invalid Stripe signature." });
    return;
  }
  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(raw) as typeof event;
  } catch {
    res.status(400).json({ error: "Invalid JSON." });
    return;
  }
  const obj = event.data?.object ?? {};
  await ensureSchema();
  const db = getDb();
  const type = event.type ?? "";
  if (type === "checkout.session.completed") {
    const ref = obj.client_reference_id;
    const userId = typeof ref === "string" ? Number(ref) : NaN;
    const paid = obj.payment_status === "paid" || obj.status === "complete";
    if (Number.isInteger(userId) && userId > 0 && paid) {
      await saveEntitlement(db, entitlementFromSession(userId, obj, true));
    }
  } else if (type === "customer.subscription.deleted" || type === "customer.subscription.updated") {
    const subId = typeof obj.id === "string" ? obj.id : null;
    const status = typeof obj.status === "string" ? obj.status : "";
    const active = status === "active" || status === "trialing";
    if (subId) {
      const all = await readEntitlements(db);
      const hit = Object.values(all).find((e) => e.subscriptionId === subId);
      if (hit) {
        const next: PremiumEntitlement = { ...hit, status: active ? "active" : "inactive" };
        const end = obj.current_period_end;
        if (typeof end === "number") next.currentPeriodEnd = new Date(end * 1000).toISOString();
        await saveEntitlement(db, next);
      }
    }
  }
  res.status(200).json({ received: true });
}
