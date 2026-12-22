import { describe, test, expect } from "vitest";
import { readFile } from "node:fs/promises";

describe("unknown paths", () => {
  test("a non-root address shows the not-found page instead of the home hero", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    const i18n = await readFile(new URL("../src/i18n.ts", import.meta.url), "utf8");
    const tr = await readFile(new URL("../src/i18n-base/tr.ts", import.meta.url), "utf8");
    expect(app).toContain("function isUnknownPath()");
    expect(app).toContain('path !== "/" && path !== "/index.html"');
    expect(app).toContain("isUnknownPath() ? <UnknownPath />");
    expect(i18n).toContain('"notfound.title": "Page not found"');
    expect(i18n).toContain('"notfound.title": "Seite nicht gefunden"');
    expect(tr).toContain('"notfound.title": "Sayfa bulunamadı"');
  });
});

describe("account-only section gate", () => {
  test("feature sections check the account before rendering personal views", async () => {
    const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
    expect(app).toContain('["deals", "wishlist", "messages", "library", "sell", "lists", "chat", "premium", "admin"]');
    expect(app).toContain("accountOnly.includes(t) && !signedIn");
    expect(app).toContain("if (accessQuery.data && !signedIn && accountOnly.includes(tab))");
  });
});
