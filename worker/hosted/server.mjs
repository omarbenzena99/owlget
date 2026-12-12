#!/usr/bin/env node
// Owlget hosted checkout worker — smallest safe hosted form.
//
//   OWLGET_WORKER_TOKEN=<32+ chars> node hosted/server.mjs
//
// Binds 127.0.0.1 by default (put Tailscale / a private tunnel in
// front; never expose this port publicly). One job at a time (a
// persistent browser profile must never be driven concurrently).
// Each job runs the existing local worker (../run.mjs --headless) in
// its own directory; all of run.mjs's hard stops apply unchanged:
// no payment/card/IBAN, no password/OTP, no CAPTCHA solving, no
// final pay/place-order click, domain lock, approved-cap total check.
//
// Endpoints:
//   GET  /healthz        unauthenticated, minimal (for host healthchecks)
//   POST /jobs           Bearer auth; { idempotencyKey, job } -> 202 {id}
//   GET  /jobs/:id       Bearer auth; status only (no payload/screenshot)
//   POST /jobs/:id/cancel  Bearer auth; queued jobs only
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateJob } from "../checkout-core.mjs";
import { bearerOk, validateSubmission, jobOf, keyOf, publicRecord, recoverRecords } from "./queue-core.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const TOKEN = process.env.OWLGET_WORKER_TOKEN || "";
const DATA = path.resolve(process.env.OWLGET_DATA_DIR || path.join(here, "data"));
const PROFILES = path.resolve(process.env.OWLGET_PROFILE_DIR || path.join(DATA, "profiles"));
const RUNNER = process.env.OWLGET_WORKER_RUNNER || path.join(here, "..", "run.mjs");
const TIMEOUT_MS = Math.min(Number(process.env.OWLGET_JOB_TIMEOUT_MS || 600_000), 1_800_000);
const MAX_BODY = 32 * 1024;

if (TOKEN.length < 32) {
  console.error("Refusing to start: OWLGET_WORKER_TOKEN must be set to 32+ random characters.");
  process.exit(2);
}

await mkdir(path.join(DATA, "jobs"), { recursive: true });
await mkdir(PROFILES, { recursive: true });

const stateFile = path.join(DATA, "state.json");
let records = [];
try { records = recoverRecords(JSON.parse(await readFile(stateFile, "utf8"))); } catch { records = []; }
async function persist() {
  const tmp = `${stateFile}.tmp`;
  await writeFile(tmp, JSON.stringify(records, null, 2), { mode: 0o600 });
  await rename(tmp, stateFile);
}
await persist();

let running = null;
async function pump() {
  if (running) return;
  const rec = records.find((r) => r.status === "queued");
  if (!rec) return;
  running = rec;
  rec.status = "running"; rec.startedAt = new Date().toISOString();
  await persist();
  try {
    // Re-validate at run time: an approval that expired while queued
    // (validateJob enforces the 2h window) must not run.
    const errs = validateJob(rec.job);
    if (errs.length) throw Object.assign(new Error(errs.join(",")), { blocker: "approval_expired" });
    const dir = path.join(DATA, "jobs", rec.id);
    await mkdir(dir, { recursive: true });
    const jobPath = path.join(dir, "job.json");
    await writeFile(jobPath, JSON.stringify(rec.job), { mode: 0o600 });
    const env = { PATH: process.env.PATH, HOME: process.env.HOME || DATA };
    for (const k of ["GEMINI_API_KEY", "GROQ_API_KEY", "OWLGET_ADDRESS_FILE", "CHROME_PATH"]) {
      if (process.env[k]) env[k] = process.env[k];
    }
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, [RUNNER, jobPath, "--headless", "--profile", PROFILES],
        { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
      let out = "";
      child.stdout.on("data", (d) => { out = (out + d).slice(-8000); });
      child.stderr.on("data", (d) => { out = (out + d).slice(-8000); });
      const kill = setTimeout(() => { child.kill("SIGTERM"); setTimeout(() => child.kill("SIGKILL"), 5000).unref(); }, TIMEOUT_MS);
      child.on("error", () => { clearTimeout(kill); resolve(-1); });
      child.on("close", (c) => { clearTimeout(kill); rec.logTail = out.slice(-2000); resolve(c); });
    });
    let result = null;
    try { result = JSON.parse(await readFile(path.join(dir, "owlget-checkout-status.json"), "utf8")); } catch { /* no status file */ }
    if (result) {
      rec.status = result.status === "ready_for_payment" ? "ready_for_payment"
        : result.status === "blocked" ? "blocked" : "failed";
      rec.blocker = result.blocker ?? null;
      rec.visibleTotalCents = result.visibleTotalCents ?? null;
      rec.steps = (result.steps ?? []).map((s) => s.name);
      rec.error = result.error ?? null;
    } else {
      rec.status = "failed"; rec.error = `runner_exit_${code}_no_status`;
    }
  } catch (e) {
    rec.status = e.blocker ? "blocked" : "failed";
    rec.blocker = e.blocker ?? null; rec.error = String(e.message ?? e);
  } finally {
    rec.finishedAt = new Date().toISOString();
    delete rec.job; // payload not retained after the run
    running = null;
    await persist();
    pump();
  }
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/healthz") {
    return send(res, 200, { ok: true, queued: records.filter((r) => r.status === "queued").length, running: !!running, stopAt: "payment" });
  }
  if (!bearerOk(req.headers.authorization, TOKEN)) return send(res, 401, { error: "unauthorized" });

  if (req.method === "POST" && url.pathname === "/jobs") {
    let raw = "";
    for await (const chunk of req) { raw += chunk; if (raw.length > MAX_BODY) return send(res, 413, { error: "body_too_large" }); }
    let body; try { body = JSON.parse(raw); } catch { return send(res, 400, { error: "invalid_json" }); }
    const key = keyOf(body, req.headers["idempotency-key"]);
    const errors = validateSubmission(body, req.headers["idempotency-key"]);
    if (errors.length) return send(res, 422, { error: "invalid_job", errors });
    const existing = records.find((r) => r.idempotencyKey === key);
    if (existing) return send(res, 200, { ...publicRecord(existing), deduped: true });
    const job = jobOf(body);
    const rec = {
      id: randomUUID(), idempotencyKey: key, status: "queued", job,
      retailer: job.retailer, productTitle: job.productTitle, quantity: job.quantity,
      createdAt: new Date().toISOString(),
    };
    records.push(rec); await persist(); pump();
    return send(res, 202, publicRecord(rec));
  }

  const m = url.pathname.match(/^\/jobs\/([\w-]+)(\/cancel)?$/);
  if (m) {
    const rec = records.find((r) => r.id === m[1]);
    if (!rec) return send(res, 404, { error: "not_found" });
    if (req.method === "GET" && !m[2]) return send(res, 200, publicRecord(rec));
    if (req.method === "POST" && m[2]) {
      if (rec.status !== "queued") return send(res, 409, { error: `cannot_cancel_${rec.status}` });
      rec.status = "cancelled"; rec.finishedAt = new Date().toISOString(); delete rec.job;
      await persist(); return send(res, 200, publicRecord(rec));
    }
  }
  return send(res, 404, { error: "not_found" });
});

server.listen(PORT, HOST, () => console.log(`owlget hosted worker on http://${HOST}:${PORT} (stops at payment)`));
pump(); // resume queued (never interrupted/running) jobs after restart
