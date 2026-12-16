// Live FAILs 2026-12-12: hero CTAs wrapped narrow on phones, bottom-nav
// Chat stayed lime-green on every screen, Products/Cars toggle clipped.
// Source-level regression pins (no headless browser in this package).
import { describe, test, expect } from "bun:test";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");

describe("hero CTA narrow wrap", () => {
  test("CTA labels stay on one line", () => {
    expect(app).toContain("whitespace-nowrap rounded-full bg-[#cdf463] px-6");
    expect(app).toContain("whitespace-nowrap rounded-full px-4 text-[15px] font-bold");
  });
});

describe("Chat nav always green", () => {
  test("chat is not forced active on every screen", () => {
    expect(app).not.toContain("nav-chat-pill");
    expect(app).not.toContain('b.id === "chat" ? "text-[var(--text)]"');
    expect(app).toContain('tab === b.id ? "nav-active-pill text-[var(--text)]" : "text-[var(--dim)]"');
  });
});

describe("Products/Cars toggle clip", () => {
  test("Find deals uses a wrapping category grid, not a clipped two-cell toggle", () => {
    expect(app).toContain('aria-label={t("deals.cat.aria")}');
    expect(app).not.toContain('ds-segmented flex w-fit');
  });
});
