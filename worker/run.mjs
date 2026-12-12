#!/usr/bin/env node
// Owlget checkout worker — free, runs on YOUR computer.
//   npm install   (in this folder; Stagehand v4 + zod, MIT/open source)
//   export GEMINI_API_KEY=<your free key>   # only for AI fallback steps
//   node run.mjs job.json [--profile ./profiles] [--headless]
//
// Approve once in Owlget → save the worker job JSON → run this.
// It opens the exact product in a persistent per-retailer browser
// profile (sign in once yourself; cookies persist), adds the exact
// quantity, walks basket → checkout, fills a LOCAL address profile if
// you provide one (OWLGET_ADDRESS_FILE, never uploaded), verifies the
// visible total against your approved cap, and STOPS at payment with
// the browser left open for you. It never places an order and never
// types card/password/OTP or solves CAPTCHA.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { validateJob, classifyBlocker, isAllowedHost, parseMoneyCents, verifyTotal, BUTTON_PATTERNS, isFinalPayLabel, stagehandInstruction, hostOf } from "./checkout-core.mjs";

const args = process.argv.slice(2);
const jobPath = args.find((a) => !a.startsWith("--"));
const headless = args.includes("--headless");
const profileRoot = (() => { const i = args.indexOf("--profile"); return i >= 0 ? args[i + 1] : "./profiles"; })();
if (!jobPath) { console.error("Usage: node run.mjs job.json [--profile ./profiles] [--headless]"); process.exit(2); }

const job = JSON.parse(await readFile(jobPath, "utf8"));
const errors = validateJob(job);
if (errors.length) { console.error(JSON.stringify({ status: "invalid_job", errors })); process.exit(2); }

const { localBrowser, Stagehand } = await import("@browserbasehq/stagehand").catch(() => {
  console.error("Stagehand not installed. Run: npm install  (in the worker folder)");
  process.exit(2);
});

const hostKey = createHash("sha256").update(hostOf(job.startUrl)).digest("hex").slice(0, 12);
const userDataDir = path.resolve(profileRoot, hostKey);
await mkdir(userDataDir, { recursive: true });

const browser = await localBrowser.launch({ userDataDir, headless });
const model = process.env.GEMINI_API_KEY
  ? { modelName: "google/gemini-2.5-flash", apiKey: process.env.GEMINI_API_KEY }
  : process.env.GROQ_API_KEY
    ? { modelName: "groq/llama-3.3-70b-versatile", apiKey: process.env.GROQ_API_KEY }
    : null;
const stagehand = model ? await Stagehand.create({ browser, model }) : null;
const [page] = await browser.context.pages();

const result = { status: "started", retailer: job.retailer, productTitle: job.productTitle, quantity: job.quantity, steps: [], blocker: null, finalUrl: null, visibleTotalCents: null };
const step = (name, detail = "") => { result.steps.push({ name, detail, at: new Date().toISOString() }); console.log(`• ${name}${detail ? " — " + detail : ""}`); };

async function pageText() {
  try { return await page.evaluate(() => document.body?.innerText?.slice(0, 20000) ?? ""); } catch { return ""; }
}
async function guard(stage) {
  const url = page.url();
  if (!isAllowedHost(job.startUrl, url)) { result.blocker = "domain_escape"; throw new Error(`Left ${hostOf(job.startUrl)} → ${hostOf(url)}`); }
  const blocker = classifyBlocker(await pageText(), url);
  // Address is fillable from the local profile; payment/login/captcha stop.
  if (blocker && blocker !== "address") { result.blocker = blocker; step("blocked", `${stage}: ${blocker}`); return blocker; }
  return null;
}
async function clickByLabel(pattern, stage) {
  const candidates = await page.evaluate((src) => {
    const re = new RegExp(src, "i");
    const els = [...document.querySelectorAll("button,a,[role=button],input[type=submit]")];
    return els.map((el, i) => ({ i, label: (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().slice(0, 120) }))
      .filter((c) => re.test(c.label));
  }, pattern.source).catch(() => []);
  for (const c of candidates) {
    if (isFinalPayLabel(c.label)) continue; // never the final pay/order button
    const ok = await page.evaluate((i) => {
      const els = [...document.querySelectorAll("button,a,[role=button],input[type=submit]")];
      const el = els[i]; if (!el) return false;
      el.scrollIntoView({ block: "center" }); el.click(); return true;
    }, c.i).catch(() => false);
    if (ok) { step(stage, c.label); await page.waitForTimeout(1500); return true; }
  }
  return false;
}
async function aiFallback(stepName) {
  if (!stagehand) { step("ai_unavailable", "no GEMINI_API_KEY/GROQ_API_KEY — deterministic steps only"); return false; }
  await stagehand.act(stagehandInstruction(job, stepName));
  await page.waitForTimeout(1500);
  step(`ai_${stepName}`);
  return true;
}
async function setQuantity() {
  if (job.quantity <= 1) return;
  const done = await page.evaluate((qty) => {
    const sel = document.querySelector("select[name*=quant i],select[id*=quant i],select[name*=menge i]");
    if (sel) { sel.value = String(qty); sel.dispatchEvent(new Event("change", { bubbles: true })); return true; }
    const input = document.querySelector("input[name*=quant i],input[id*=quant i],input[name*=menge i]");
    if (input) { input.value = String(qty); input.dispatchEvent(new Event("change", { bubbles: true })); return true; }
    return false;
  }, job.quantity).catch(() => false);
  step("quantity", done ? String(job.quantity) : "selector not found — verify in basket");
}
async function fillLocalAddress() {
  const file = process.env.OWLGET_ADDRESS_FILE;
  if (!file) return false;
  const addr = JSON.parse(await readFile(file, "utf8")); // local only, never uploaded
  const fields = { name: /name/i, street: /street|straße|strasse/i, city: /city|stadt|ort/i, postcode: /post|zip|plz/i, email: /e-?mail/i, phone: /phone|telefon/i };
  let filled = 0;
  for (const [key, re] of Object.entries(fields)) {
    if (!addr[key]) continue;
    const ok = await page.evaluate(({ src, value }) => {
      const r = new RegExp(src, "i");
      const el = [...document.querySelectorAll("input")].find((i) => r.test(`${i.name} ${i.id} ${i.placeholder} ${i.autocomplete}`) && !/card|pass|iban|cvc|cvv/i.test(`${i.name} ${i.id}`));
      if (!el) return false;
      el.focus(); el.value = value; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }, { src: re.source, value: String(addr[key]) }).catch(() => false);
    if (ok) filled++;
  }
  step("address_filled_local", `${filled} fields`);
  return filled > 0;
}

try {
  step("open_product", job.startUrl);
  await page.goto(job.startUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(1500);
  if (await guard("product")) throw new Error(`blocked:${result.blocker}`);
  await clickByLabel(BUTTON_PATTERNS.cookieAccept, "cookie_accept").catch(() => false);
  await setQuantity();
  if (!(await clickByLabel(BUTTON_PATTERNS.addToBasket, "add_to_basket"))) {
    if (!(await aiFallback("add"))) { result.blocker = "variant_required"; throw new Error("blocked:add_button_not_found"); }
  }
  if (await guard("after_add")) throw new Error(`blocked:${result.blocker}`);
  await clickByLabel(BUTTON_PATTERNS.goToBasket, "go_to_basket").catch(() => false);
  if (!(await clickByLabel(BUTTON_PATTERNS.checkout, "checkout"))) await aiFallback("checkout");
  const checkoutBlocker = await guard("checkout");
  if (checkoutBlocker && checkoutBlocker !== "payment") throw new Error(`blocked:${result.blocker}`); // payment page = goal: verify total below, then hand back
  await clickByLabel(BUTTON_PATTERNS.guestCheckout, "guest_checkout").catch(() => false);
  if (classifyBlocker(await pageText(), page.url()) === "address") {
    if (!(await fillLocalAddress())) { result.blocker = "address"; throw new Error("blocked:address — set OWLGET_ADDRESS_FILE or fill it yourself"); }
    await clickByLabel(BUTTON_PATTERNS.checkout, "continue_after_address").catch(() => false);
  }
  const total = parseMoneyCents(await pageText());
  result.visibleTotalCents = total;
  const verdict = verifyTotal(job, total);
  step("total_check", JSON.stringify(verdict));
  if (!verdict.ok) { result.blocker = "price_mismatch"; throw new Error("blocked:price_mismatch — visible total above your approved cap"); }
  result.status = "ready_for_payment";
  result.blocker = "payment";
  step("ready_for_payment", "browser left open — you confirm payment yourself");
} catch (e) {
  result.status = result.blocker ? "blocked" : "failed";
  result.error = String(e?.message ?? e);
  step(result.status, result.error);
} finally {
  result.finalUrl = page.url();
  try { await page.screenshot({ path: "owlget-checkout-status.png" }); } catch { /* screenshot optional */ }
  await writeFile("owlget-checkout-status.json", JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  if (headless || result.status === "failed") { await stagehand?.close().catch(() => {}); await browser.close().catch(() => {}); }
  // Headful + ready/blocked: leave the browser open at payment/login
  // for the user; the process stays attached until they close it.
}
