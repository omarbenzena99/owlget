import { expect, test } from "@playwright/test";
import axe from "axe-core";

const sections = ["Find deals", "Negotiate", "My products", "Sell my stuff", "Shop together"];

test("signed-out homepage renders in both themes without horizontal overflow", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Owl get it for you." })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Ask Owlget anything…" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mobile apps coming soon" }).first()).toBeVisible();
  await expect(page.getByText("EXAMPLE")).toHaveCount(0);
  await expect(page.getByText("€286.40")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continue with Google" })).toHaveCount(0);
  const width = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth }));
  expect(width.page).toBeLessThanOrEqual(width.viewport + 1);

  await page.addScriptTag({ content: axe.source });
  const runAxe = async () => page.evaluate(async () => (window as unknown as { axe: { run: (el: Element, options: object) => Promise<{ violations: { id: string; impact: string; description: string }[] }> } }).axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
  const darkAudit = await runAxe();
  expect(darkAudit.violations, JSON.stringify(darkAudit.violations, null, 2)).toEqual([]);
  await page.screenshot({ path: `outputs/owlget-proof/${testInfo.project.name}-dark.png`, fullPage: true });
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect.poll(() => page.locator("html").getAttribute("data-theme")).toBe("light");
  const lightWidth = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth }));
  expect(lightWidth.page).toBeLessThanOrEqual(lightWidth.viewport + 1);

  const lightAudit = await runAxe();
  expect(lightAudit.violations, JSON.stringify(lightAudit.violations, null, 2)).toEqual([]);
  await page.screenshot({ path: `outputs/owlget-proof/${testInfo.project.name}-light.png`, fullPage: true });
});

for (const section of sections) {
  test(`signed-out ${section} opens account access`, async ({ page }) => {
    await page.goto("/");
    let control = page.getByRole("button", { name: section, exact: true }).first();
    if (!(await control.count())) {
      await page.getByRole("button", { name: /open menu/i }).click();
      control = page.getByRole("button", { name: section, exact: true }).first();
    }
    await control.click();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByRole("heading", { name: "Sign in to Owlget" })).toBeVisible();
    const facebook = page.getByRole("button", { name: /Continue with Facebook/ });
    if (await facebook.count()) await expect(facebook).toBeDisabled();
  });
}

test("unknown pathname shows a localized not-found page", async ({ page }) => {
  await page.goto("/not-a-real-owlget-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Owl get it for you." })).toHaveCount(0);
});
