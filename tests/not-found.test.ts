import { describe, test, expect } from "bun:test";
import { readFile } from "node:fs/promises";

describe("unknown paths", () => {
  test("a non-root address shows the not-found page instead of the hero", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    const i18n = await readFile(new URL("../src/i18n.ts", import.meta.url), "utf8");
    expect(app).toContain("function isUnknownPath()");
    expect(app).toContain('path !== "/" && path !== "/index.html"');
    expect(app).toContain("isUnknownPath() ? <UnknownPath />");
    expect(i18n).toContain('"notfound.title": "Page not found"');
    expect(i18n).toContain('"notfound.title": "Sayfa bulunamadı"');
    expect(i18n).toContain('"notfound.title": "Seite nicht gefunden"');
  });
});

describe("library guest gate", () => {
  test("the signed-out return happens after the form hooks", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    const start = app.indexOf("function LibraryView");
    const slice = app.slice(start, start + 4500);
    const state = slice.indexOf("const [showForm, setShowForm]");
    const gate = slice.indexOf("if (signedOut)");
    expect(state).toBeGreaterThan(0);
    expect(gate).toBeGreaterThan(state);
  });
});
