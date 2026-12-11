// SSRF guard: user/store-supplied URLs fetched server-side (scanned
// link, offer links, UCP profile + MCP endpoint, checkout
// continue_url) must be public https only.
import { describe, test, expect } from "bun:test";
import { isPublicHttpsUrl } from "../api/_lib/actions.js";

describe("isPublicHttpsUrl", () => {
  test("public retailer / MCP URLs pass", () => {
    for (const u of [
      "https://www.mediamarkt.de/de/product/_sony-123.html",
      "https://mcp.shop.com/",
      "https://www.kleinanzeigen.de/s-anzeige/x/1-216-1",
      "https://8.8.8.8/product",
    ]) expect(isPublicHttpsUrl(u)).toBe(true);
  });
  test("metadata / loopback / private / encoded forms blocked", () => {
    for (const u of [
      "https://169.254.169.254/latest/meta-data/",
      "https://127.0.0.1/admin",
      "https://2130706433/admin",
      "https://0x7f000001/admin",
      "https://10.0.0.5/",
      "https://172.16.0.1/",
      "https://192.168.1.1/",
      "https://100.64.0.1/",
      "https://[::1]/",
      "https://[::ffff:127.0.0.1]/",
      "https://[fe80::1]/",
      "https://[fd00::1]/",
      "https://localhost./",
      "https://printer.local/",
      "https://intranet/",
      "http://www.mediamarkt.de/",
      "https://user:pass@www.mediamarkt.de/",
      "javascript:alert(1)",
      "",
      null,
      undefined,
    ]) expect(isPublicHttpsUrl(u as never)).toBe(false);
  });
});
