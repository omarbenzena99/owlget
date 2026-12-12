// Hosted checkout worker — pure queue/auth/safety logic (no deps).
// The hosted worker only PREPARES a checkout and stops at payment,
// exactly like the local worker. It must never receive card, password,
// OTP, IBAN or cookie material: submissions carrying such keys are
// rejected outright, before validation or queueing.
import { createHash, timingSafeEqual } from "node:crypto";
import { validateJob } from "../checkout-core.mjs";

export const SENSITIVE_KEY = /card|credit|debit|cvv|cvc|iban|password|passwd|otp|one.?time|pin\b|cookie|session|secret|token|address/i;

export function findSensitiveKey(value, path = "") {
  if (!value || typeof value !== "object") return null;
  for (const [k, v] of Object.entries(value)) {
    const p = path ? `${path}.${k}` : k;
    if (SENSITIVE_KEY.test(k)) return p;
    const nested = findSensitiveKey(v, p);
    if (nested) return nested;
  }
  return null;
}

// Constant-time bearer check; hashes first so lengths never leak.
export function bearerOk(header, token) {
  if (!token || typeof header !== "string") return false;
  const given = header.replace(/^Bearer\s+/i, "");
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(token).digest();
  return timingSafeEqual(a, b);
}

export function validateSubmission(body, idempotencyKey) {
  const errors = [];
  if (!body || typeof body !== "object") return ["body_not_object"];
  const job = body.job ?? body;
  const sensitive = findSensitiveKey(job);
  if (sensitive) errors.push(`sensitive_field_refused:${sensitive}`);
  errors.push(...validateJob(job));
  const key = idempotencyKey || body.idempotencyKey;
  if (!key || typeof key !== "string" || key.length < 8 || key.length > 128) {
    errors.push("idempotency_key_8_to_128_chars_required");
  }
  return errors;
}

export function jobOf(body) { return body?.job ?? body; }
export function keyOf(body, headerKey) { return headerKey || body?.idempotencyKey; }

// Public view of a record: status only, never the job payload, start
// URL query string, screenshot, or anything typed into the retailer.
export function publicRecord(r) {
  return {
    id: r.id, status: r.status, retailer: r.retailer,
    productTitle: r.productTitle, quantity: r.quantity,
    blocker: r.blocker ?? null, visibleTotalCents: r.visibleTotalCents ?? null,
    steps: r.steps ?? [], error: r.error ?? null,
    createdAt: r.createdAt, startedAt: r.startedAt ?? null,
    finishedAt: r.finishedAt ?? null,
    stopAt: "payment",
    note: r.status === "ready_for_payment"
      ? "Prepared and stopped at payment. The hosted browser is closed; payment is never taken here. Take over in your own browser/profile session — see HOSTED.md payment-takeover gap."
      : undefined,
  };
}

// On restart a job that was running is NEVER auto-rerun: the basket
// may already exist, and re-running could double-add. It is marked
// interrupted for a human to re-approve.
export function recoverRecords(records) {
  return records.map((r) => r.status === "running"
    ? { ...r, status: "interrupted", error: "worker_restarted_mid_job_not_rerun", finishedAt: new Date().toISOString() }
    : r);
}
