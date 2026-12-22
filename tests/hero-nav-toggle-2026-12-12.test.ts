// Regression coverage for the current homepage search and existing navigation controls.
import { describe, test, expect } from "vitest";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");

describe("homepage search", () => {
  test("the hero exposes a labelled input and submits its query to chat", () => {
    expect(app.includes('id="home-search"')).toBe(true);
    expect(/function submitSearch\(event: FormEvent<HTMLFormElement>\)[\s\S]*?ask\(query\.trim\(\)\)/.test(app)).toBe(true);
    expect(/onSubmit=\{submitSearch\}/.test(app)).toBe(true);
  });
});

describe("Chat nav active state", () => {
  test("chat is not forced active on every screen", () => {
    expect(app.includes('aria-current={tab === b.id ? "page" : undefined}')).toBe(true);
    expect(app.includes('${(tab as Tab) === b.id ? "bg-[var(--sec-chat)]')).toBe(true);
    expect(app.includes('tab === b.id ? "text-[var(--text)]" : "text-[var(--dim)]"')).toBe(true);
  });
});

describe("Products/Cars toggle clip", () => {
  test("Find deals uses a wrapping category grid, not a clipped two-cell toggle", () => {
    expect(app.includes('aria-label={t("deals.cat.aria")}')).toBe(true);
    expect(app.includes("ds-segmented flex w-fit")).toBe(false);
  });
});
