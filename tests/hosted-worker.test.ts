// Hosted checkout worker: auth, sensitive-field refusal, idempotency,
// single-concurrency queue, payment-stop status passthrough, restart
// recovery (running jobs are never auto-rerun). Uses a fake runner —
// no browser, no retailer, no network beyond loopback.
import { describe, test, expect, beforeAll, afterAll } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore plain .mjs worker core, no types
import { bearerOk, findSensitiveKey, validateSubmission, recoverRecords } from "../worker/hosted/queue-core.mjs";
// @ts-ignore plain .mjs worker core, no types
import { jobFromHandoff } from "../worker/checkout-core.mjs";

const job = jobFromHandoff({
  retailer: "MediaMarkt", productTitle: "Sony WH-1000XM5",
  startUrl: "https://www.mediamarkt.de/product/sony-xm5",
  priceCents: 17799, deliveryCents: 399, quantity: 1,
});
const TOKEN = "t".repeat(40);

describe("hosted worker core", () => {
  test("bearer auth is exact; sensitive keys refused anywhere", () => {
    expect(bearerOk(`Bearer ${TOKEN}`, TOKEN)).toBe(true);
    expect(bearerOk("Bearer wrong", TOKEN)).toBe(false);
    expect(bearerOk(undefined, TOKEN)).toBe(false);
    expect(findSensitiveKey({ job: { cardNumber: "x" } })).toBe("job.cardNumber");
    expect(findSensitiveKey({ a: [{ password: "x" }] })).toBe("a.0.password");
    expect(findSensitiveKey(job)).toBeNull();
  });
  test("submission needs idempotency key + valid stopAt payment job", () => {
    expect(validateSubmission({ job }, undefined).join()).toContain("idempotency");
    expect(validateSubmission({ job, idempotencyKey: "key-12345" }, undefined)).toEqual([]);
    expect(validateSubmission({ job: { ...job, stopAt: "order" }, idempotencyKey: "key-12345" }, undefined))
      .toContain("stopAt_must_be_payment");
    expect(validateSubmission({ job: { ...job, cvv: "123" }, idempotencyKey: "key-12345" }, undefined).join())
      .toContain("sensitive_field_refused");
  });
  test("restart: running becomes interrupted, never rerun", () => {
    const out = recoverRecords([{ status: "running" }, { status: "queued" }, { status: "blocked" }]);
    expect(out.map((r: any) => r.status)).toEqual(["interrupted", "queued", "blocked"]);
  });
});

describe("hosted worker server (fake runner)", () => {
  let proc: ChildProcess, base: string, dataDir: string;
  beforeAll(async () => {
    dataDir = await mkdtemp(path.join(tmpdir(), "owlget-hosted-"));
    const fake = path.join(dataDir, "fake-runner.mjs");
    await writeFile(fake, `
      import { writeFile } from "node:fs/promises";
      await writeFile("owlget-checkout-status.json", JSON.stringify({
        status: "ready_for_payment", blocker: "payment", visibleTotalCents: 18198,
        steps: [{ name: "open_product" }, { name: "ready_for_payment" }],
      }));`);
    const port = 18787 + Math.floor(Math.random() * 500);
    base = `http://127.0.0.1:${port}`;
    const here = fileURLToPath(new URL(".", import.meta.url));
    proc = spawn(process.execPath, [path.join(here, "..", "worker", "hosted", "server.mjs")], {
      env: { ...process.env, PORT: String(port), OWLGET_WORKER_TOKEN: TOKEN,
             OWLGET_DATA_DIR: dataDir, OWLGET_WORKER_RUNNER: fake },
      stdio: "ignore",
    });
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch(`${base}/healthz`)).ok) break; } catch { /* retry */ }
      await new Promise((r) => setTimeout(r, 100));
    }
  });
  afterAll(() => { proc?.kill(); });

  const auth = { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" };

  test("health open, jobs require auth, card fields refused", async () => {
    expect((await fetch(`${base}/healthz`)).status).toBe(200);
    expect((await fetch(`${base}/jobs`, { method: "POST", body: "{}" })).status).toBe(401);
    const bad = await fetch(`${base}/jobs`, { method: "POST", headers: auth,
      body: JSON.stringify({ idempotencyKey: "key-card-1", job: { ...job, cardNumber: "4111" } }) });
    expect(bad.status).toBe(422);
  });

  test("submit -> ready_for_payment, dedupe by idempotency key, payload dropped", async () => {
    const res = await fetch(`${base}/jobs`, { method: "POST", headers: auth,
      body: JSON.stringify({ idempotencyKey: "key-job-0001", job }) });
    expect(res.status).toBe(202);
    const { id } = await res.json() as any;
    let rec: any;
    for (let i = 0; i < 50; i++) {
      rec = await (await fetch(`${base}/jobs/${id}`, { headers: auth })).json();
      if (rec.status === "ready_for_payment") break;
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(rec.status).toBe("ready_for_payment");
    expect(rec.blocker).toBe("payment");
    expect(rec.visibleTotalCents).toBe(18198);
    expect(rec.stopAt).toBe("payment");
    expect(rec.job).toBeUndefined();
    const again = await (await fetch(`${base}/jobs`, { method: "POST", headers: auth,
      body: JSON.stringify({ idempotencyKey: "key-job-0001", job }) })).json() as any;
    expect(again.deduped).toBe(true);
    expect(again.id).toBe(id);
    const state = JSON.parse(await readFile(path.join(dataDir, "state.json"), "utf8"));
    expect(JSON.stringify(state)).not.toContain("mediamarkt.de/product");
  });
});
