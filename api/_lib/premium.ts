// Stripe Premium: Checkout Session + entitlement stored in settings.
// No Stripe SDK and no key values in source. Webhook signature is
// verified here so api/stripe-webhook.ts and the confirm action share it.

import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import * as schema from "./schema.js";
import type { Db } from "./db.js";

const KEY = "premium_entitlements_json";

export type PremiumEntitlement = {
  userId: number;
  status: "active" | "inactive";
  customerId: string | null;
  subscriptionId: string | null;
  currentPeriodEnd: string | null;
};

export function publicOrigin(): string {
  const explicit = process.env.OWLGET_PUBLIC_URL?.trim().replace(/\/$/, "");
  if (explicit) return explicit;
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(/^https?:\/\//, "");
  if (prod) return `https://${prod}`;
  return "https://owlget.vercel.app";
}

export async function stripeRequest(
  secret: string,
  method: "GET" | "POST",
  path: string,
  body?: URLSearchParams,
): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secret}`,
      ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    ...(body ? { body: body.toString() } : {}),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = json.error as { message?: string } | undefined;
    throw new Error(err?.message || `Stripe returned ${res.status}.`);
  }
  return json;
}

export async function readEntitlements(db: Db): Promise<Record<string, PremiumEntitlement>> {
  const rows = await db.select().from(schema.settings).where(eq(schema.settings.key, KEY));
  if (!rows[0]) return {};
  try {
    const parsed = JSON.parse(rows[0].value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, PremiumEntitlement>;
  } catch {
    return {};
  }
}

export async function saveEntitlement(db: Db, ent: PremiumEntitlement): Promise<void> {
  const all = await readEntitlements(db);
  all[String(ent.userId)] = ent;
  const value = JSON.stringify(all);
  const existing = await db.select().from(schema.settings).where(eq(schema.settings.key, KEY));
  if (existing[0]) await db.update(schema.settings).set({ value }).where(eq(schema.settings.key, KEY));
  else await db.insert(schema.settings).values({ key: KEY, value });
}

export function entitlementFromSession(userId: number, session: Record<string, unknown>, active: boolean): PremiumEntitlement {
  const sub = session.subscription;
  const cust = session.customer;
  return {
    userId,
    status: active ? "active" : "inactive",
    customerId: typeof cust === "string" ? cust : null,
    subscriptionId: typeof sub === "string" ? sub : null,
    currentPeriodEnd: null,
  };
}

export function verifyStripeSignature(raw: string, header: string | null | undefined, secret: string): boolean {
  if (!header || !secret) return false;
  const items = header.split(",").map((p) => p.trim());
  const t = items.find((p) => p.startsWith("t="))?.slice(2);
  if (!t) return false;
  const age = Math.abs(Date.now() / 1000 - Number(t));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  const sigs = items.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const a = Buffer.from(expected);
  return sigs.some((sig) => {
    try {
      const b = Buffer.from(sig);
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

export function priceLabel(price: Record<string, unknown>): string | null {
  const amount = typeof price.unit_amount === "number" ? price.unit_amount : null;
  if (amount == null) return null;
  const currency = typeof price.currency === "string" ? price.currency.toUpperCase() : "EUR";
  const major = (amount / 100).toFixed(2);
  const rec = price.recurring as { interval?: string } | null | undefined;
  const interval = rec?.interval === "year" ? "yr" : rec?.interval === "month" ? "mo" : rec?.interval === "week" ? "wk" : "";
  const symbol = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency === "GBP" ? "£" : `${currency} `;
  return interval ? `${symbol}${major}/${interval}` : `${symbol}${major}`;
}
