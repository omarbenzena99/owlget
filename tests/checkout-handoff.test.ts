// Buy-it-for-me handoff: the approve link must be a real basket or
// checkout URL where the shop publishes one, and the product page
// everywhere else. Nothing here places an order.
import { describe, test, expect } from "bun:test";
import { checkoutHandoff, type CheckoutHandoff } from "../api/_lib/actions.js";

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

function hand(over: Record<string, unknown>, qty = 1): CheckoutHandoff {
  return checkoutHandoff(offer(over) as never, qty);
}

describe("checkout handoff", () => {
  test("amazon product page becomes a cart-add URL with ASIN and quantity", () => {
    const h = hand({
      retailer: "Amazon",
      url: "https://www.amazon.de/dp/B0CX23V2ZK?th=1",
    }, 2);
    expect(h.level).toBe("basket");
    expect(h.kind).toBe("amazon_cart");
    expect(h.url).toBe("https://www.amazon.de/gp/aws/cart/add.html?ASIN.1=B0CX23V2ZK&Quantity.1=2");
  });

  test("shopify variant becomes a cart permalink", () => {
    const h = hand({
      retailer: "Example Shop",
      shopDomain: "example.myshopify.com",
      shopVariantId: "70881412",
      url: "https://example.myshopify.com/products/headphones",
    }, 3);
    expect(h.level).toBe("basket");
    expect(h.kind).toBe("shopify_cart");
    expect(h.url).toBe("https://example.myshopify.com/cart/70881412:3");
  });

  test("ebay item page becomes Buy It Now checkout", () => {
    const h = hand({
      retailer: "eBay",
      url: "https://www.ebay.de/itm/Sony-WH-1000XM5/256789012345",
    });
    expect(h.level).toBe("checkout");
    expect(h.kind).toBe("ebay_bin");
    expect(h.url).toBe("https://www.ebay.de/bin/purchase?item=256789012345&quantity=1");
  });

  test("ebay auction stays on the item page", () => {
    const url = "https://www.ebay.de/itm/256789012345";
    const h = hand({ retailer: "eBay", url, note: "Auction listing" });
    expect(h.level).toBe("product");
    expect(h.url).toBe(url);
  });

  test("woocommerce add-to-cart id is preserved with quantity", () => {
    const h = hand({
      retailer: "Local Shop",
      url: "https://shop.example/product/headphones/?add-to-cart=55",
    }, 2);
    expect(h.level).toBe("basket");
    expect(h.kind).toBe("woo_cart");
    expect(h.url).toContain("add-to-cart=55");
    expect(h.url).toContain("quantity=2");
  });

  test("mediamarkt has no basket link — product page, honestly", () => {
    const url = "https://www.mediamarkt.de/de/product/_sony-wh-1000xm5-123.html";
    const h = hand({ retailer: "MediaMarkt", url });
    expect(h.level).toBe("product");
    expect(h.kind).toBe("product");
    expect(h.url).toBe(url);
  });
});
