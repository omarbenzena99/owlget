// Buy-it-for-me opens a basket only where Owlget has a verified
// product identifier. Otherwise it opens the exact verified product
// page. Nothing here creates an order or invents a retailer route.
import { describe, test, expect } from "vitest";
import { checkoutDeepLink, type Offer } from "../api/_lib/actions.js";

const offer = (over: Record<string, unknown>) => ({
  retailer: "Shop",
  priceCents: 10000,
  url: "https://shop.example/p/1",
  urlKind: "product" as const,
  note: null,
  totalCents: 10000,
  deliveryCents: 0,
  score: 1,
  sellerType: "retailer" as const,
  title: "Sony WH-1000XM5",
  ...over,
});

function hand(over: Record<string, unknown>, qty = 1): string {
  return checkoutDeepLink(offer(over) as unknown as Offer, qty);
}

describe("checkout handoff", () => {
  test("Amazon product page becomes a cart-add URL with ASIN and quantity", () => {
    const h = hand({
      retailer: "Amazon",
      url: "https://www.amazon.de/dp/B0CX23V2ZK?th=1",
    }, 2);
    expect(h).toBe("https://www.amazon.de/gp/aws/cart/add.html?ASIN.1=B0CX23V2ZK&Quantity.1=2");
  });

  test("Shopify listing without a verified agent checkout stays on the product page", () => {
    const h = hand({
      retailer: "Example Shop",
      shopDomain: "example.myshopify.com",
      shopVariantId: "70881412",
      url: "https://example.myshopify.com/products/headphones",
    }, 3);
    expect(h).toBe("https://example.myshopify.com/products/headphones");
  });

  test("eBay item page stays on the exact product page", () => {
    const h = hand({
      retailer: "eBay",
      url: "https://www.ebay.de/itm/Sony-WH-1000XM5/256789012345",
    });
    expect(h).toBe("https://www.ebay.de/itm/Sony-WH-1000XM5/256789012345");
  });

  test("ebay auction stays on the item page", () => {
    const url = "https://www.ebay.de/itm/256789012345";
    const h = hand({ retailer: "eBay", url, note: "Auction listing" });
    expect(h).toBe(url);
  });

  test("an unverified WooCommerce cart route is not fabricated", () => {
    const h = hand({
      retailer: "Local Shop",
      url: "https://shop.example/product/headphones/?add-to-cart=55",
    }, 2);
    expect(h).toBe("https://shop.example/product/headphones/?add-to-cart=55");
  });

  test("mediamarkt has no basket link — product page, honestly", () => {
    const url = "https://www.mediamarkt.de/de/product/_sony-wh-1000xm5-123.html";
    const h = hand({ retailer: "MediaMarkt", url });
    expect(h).toBe(url);
  });
});
