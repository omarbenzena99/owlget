// Live FAILs 2026-12-12: hero CTAs wrapped narrow on phones, bottom-nav
// Chat stayed lime-green on every screen, Products/Cars toggle clipped.
// Source-level regression pins (no headless browser in this package).
import { describe, test, expect } from "bun:test";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");

describe("hero CTA narrow wrap", () => {
  test("CTAs stack full-width on phones, row from sm", () => {
    expect(app).toContain(
      'className="hero-in mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3"',
    );
    // Both buttons full-width + nowrap on mobile: no orphan narrow wrap,
    // no label breaking inside the pill.
    expect(app).toContain('min-h-[50px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-black');
    expect(app).toContain('min-h-[50px] w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-5');
  });
});

describe("Chat nav always green", () => {
  test("no unconditional lime chat pill; chat uses the shared active logic", () => {
    expect(app).not.toContain("nav-chat-pill");
    expect(app).not.toContain('b.id === "chat" ? "text-[var(--text)]"');
    expect(app).toContain('${tab === b.id ? b.activeCls : "text-[var(--dim)]"}');
  });
});

describe("Products/Cars toggle clip", () => {
  test("toggle is full-width with equal shrinkable cells on phones", () => {
    expect(app).toContain(
      'className="ds-segmented flex w-full max-w-full bg-[var(--surface)] p-1',
    );
    expect(app).not.toContain('ds-segmented flex w-fit');
    const cells = app.match(/min-h-10 min-w-0 flex-1 items-center justify-center gap-1\.5 whitespace-nowrap/g) ?? [];
    expect(cells.length).toBe(2);
  });
});
