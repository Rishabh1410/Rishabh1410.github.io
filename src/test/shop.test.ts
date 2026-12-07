// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { shopService } from "../services/shopService";
import { adminService } from "../services/adminService";
import { orderRepository } from "../repositories/orderRepository";
import { normalizeWhatsappNumber, buildOrderWhatsappUrl } from "../lib/whatsapp";
import {
  buildOrderNotificationEmail,
  inferOrderChangeEventType,
} from "../lib/orderEmail";
import { resolveVideoSource } from "../lib/videoUtils";
import { CartItem, Product } from "../types";

describe("Truly Natural Shop & Order Pipeline — Integration Tests", () => {
  const mockProduct1: Product = {
    slug: "glow-drops",
    name: "Saffron Glow Drops",
    tagline: "Cold-pressed facial elixir",
    size: "15 ml",
    short: "Cold-pressed facial elixir",
    directions: ["Apply 2-3 drops"],
    shelfLife: "12 months",
    category: "face",
    price: 1200,
    image: "/assets/glow-drops.jpg",
    ingredients: ["Saffron", "Sandalwood"],
    benefits: ["Brightening", "Hydration"],
    howToUse: ["Apply 2-3 drops daily"],
    stock: 25,
  };

  const mockProduct2: Product = {
    slug: "herbal-shampoo",
    name: "Hibiscus Cleansing Shampoo",
    tagline: "Small-batch restorative hair cleanse",
    size: "200 ml",
    short: "Small-batch restorative hair cleanse",
    directions: ["Massage into wet scalp"],
    shelfLife: "12 months",
    category: "hair",
    price: 850,
    image: "/assets/herbal-shampoo.jpg",
    ingredients: ["Hibiscus", "Bhringraj"],
    benefits: ["Volumizing", "Anti-dandruff"],
    howToUse: ["Lather onto wet scalp"],
    stock: 5, // low stock alert threshold
  };

  beforeEach(() => {
    localStorage.clear();
  });

  describe("Products & Cart Total Integration", () => {
    it("should fetch products list successfully", async () => {
      const products = await shopService.getProducts();
      expect(products).toBeDefined();
      expect(products.length).toBeGreaterThan(0);
      expect(products[0]).toHaveProperty("slug");
    });

    it("should calculate correct accumulated basket total of various quantities", () => {
      const cartItems: CartItem[] = [
        { productSlug: mockProduct1.slug, product: mockProduct1, qty: 2 },
        { productSlug: mockProduct2.slug, product: mockProduct2, qty: 3 },
      ];

      const expectedTotal = 1200 * 2 + 850 * 3; // 2400 + 2550 = 4950
      const total = shopService.calculateCartTotal(cartItems);
      expect(total).toBe(expectedTotal);
    });

    it("should return zero when cart is empty", () => {
      expect(shopService.calculateCartTotal([])).toBe(0);
    });
  });

  describe("Coupon Discount Gateway & Redemptions", () => {
    it("should successfully validate active percentage-off coupons", () => {
      // Seed default coupons first
      const coupons = adminService.getCoupons();
      expect(coupons.length).toBeGreaterThan(0);

      // Validate ROOT20 coupon
      const validation = adminService.validateCoupon("ROOT20", 1500);
      expect(validation.valid).toBe(true);
      expect(validation.coupon).toBeDefined();
      expect(validation.coupon?.value).toBe(20);
      expect(validation.coupon?.type).toBe("percentage");
    });

    it("should reject coupons when order total is below minimum threshold requirement", () => {
      // SINCERE500 requires minimum 2000
      const validation = adminService.validateCoupon("SINCERE500", 1200);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("Minimum order");
    });

    it("should reject expired or deactivated coupon codes", () => {
      // GLOW10 is inactive by default in seed data
      const validation = adminService.validateCoupon("GLOW10", 2500);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("invalid or has expired");
    });

    it("should block coupons exceeding max use limits", () => {
      // Seed a custom fully utilized coupon
      const exhaustedCoupon = {
        code: "OVERUSED",
        type: "flat" as const,
        value: 100,
        isActive: true,
        usageCount: 50,
        maxUses: 50,
      };
      adminService.saveCoupon(exhaustedCoupon);

      const validation = adminService.validateCoupon("OVERUSED", 1000);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("maximum use limit");
    });

    it("should accurately increment coupon usage limits upon successful checkout", () => {
      const initialCoupons = adminService.getCoupons();
      const code = "ROOT20";
      const matching = initialCoupons.find((c) => c.code === code);
      const initialCount = matching ? matching.usageCount : 0;

      adminService.incrementCouponUsage(code);

      const updatedCoupons = adminService.getCoupons();
      const updatedMatching = updatedCoupons.find((c) => c.code === code);
      expect(updatedMatching?.usageCount).toBe(initialCount + 1);
    });
  });

  describe("Checkout Order Submission Pipeline", () => {
    it("should place order successfully and return receipt", async () => {
      const checkoutDetails = {
        email: "test.customer@gmail.com",
        fullName: "Test Customer",
        address: "102 Botanical Towers",
        city: "Mumbai",
        postalCode: "400001",
        phone: "9876543210",
        userId: "usr-test-12",
      };

      const cartItems: CartItem[] = [
        { productSlug: mockProduct1.slug, product: mockProduct1, qty: 1 },
      ];

      const result = await shopService.placeOrder(checkoutDetails, cartItems);
      expect(result).toBeDefined();
      expect(result?.id).toBeDefined();
      expect(result?.totalAmount).toBe(1200);
      expect(result?.fullName).toBe("Test Customer");
      expect(result?.city).toBe("Mumbai");
    });

    it("should deny placing orders when cart is empty", async () => {
      const checkoutDetails = {
        email: "test.customer@gmail.com",
        fullName: "Test Customer",
        address: "102 Botanical Towers",
        city: "Mumbai",
        postalCode: "400001",
        phone: "9876543210",
      };

      const result = await shopService.placeOrder(checkoutDetails, []);
      expect(result).toBeNull();
    });

    it("should expose COD orders in admin getAllOrders and append timeline on status update", async () => {
      const created = await orderRepository.createOrder(
        {
          email: "cod.buyer@gmail.com",
          fullName: "COD Buyer",
          address: "14 Pali Hill",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400050",
          phone: "9876500000",
          paymentMethod: "cod",
          paymentStatus: "pending",
          totalAmount: 1450,
        },
        [{ productSlug: "glow-drops", qty: 1, price: 1450 }],
      );

      expect(created.paymentMethod).toBe("cod");

      const allOrders = await orderRepository.getAllOrders();
      const found = allOrders.find((o) => o.id === created.id);
      expect(found).toBeDefined();
      expect(found?.state).toBe("Maharashtra");

      const updated = await orderRepository.updateOrder(created.id, {
        status: "shipped",
        paymentStatus: "collected",
      });
      expect(updated?.status).toBe("shipped");
      expect(updated?.paymentStatus).toBe("collected");
      expect(updated?.trackingTimeline?.some((t) => t.status === "Dispatched")).toBe(true);
    });

    it("should allow delegating/revoking admin role while locking root.truly@gmail.com as permanent admin", () => {
      const users = adminService.getUsers();
      const owner = users.find((u) => u.email === "root.truly@gmail.com");
      expect(owner?.role).toBe("admin");

      // Permanent owner cannot be revoked
      if (owner) {
        const demoted = adminService.updateUserRole(owner.id, "customer");
        expect(demoted).toBeNull();
      }

      // Collaborators can be promoted to admin and revoked back to customer
      const collaborator = users.find((u) => u.email !== "root.truly@gmail.com");
      expect(collaborator).toBeDefined();
      if (collaborator) {
        const promoted = adminService.updateUserRole(collaborator.id, "admin");
        expect(promoted?.role).toBe("admin");
        const revoked = adminService.updateUserRole(collaborator.id, "customer");
        expect(revoked?.role).toBe("customer");
      }
    });

    it("should save and read SaleConfig and product compareAtPrice/saleBadge", async () => {
      const savedSale = adminService.saveSaleConfig({
        enabled: true,
        bannerText: "FESTIVE SALE · 20% OFF",
        ctaText: "Shop Now",
        ctaLink: "/shop",
      });
      expect(savedSale.enabled).toBe(true);
      expect(adminService.getSaleConfig().bannerText).toBe("FESTIVE SALE · 20% OFF");

      const updated = await shopService.updateProduct("glow-drops", {
        compareAtPrice: 1800,
        price: 1450,
        saleBadge: "FESTIVE OFFER",
      });
      expect(updated?.compareAtPrice).toBe(1800);
      expect(updated?.saleBadge).toBe("FESTIVE OFFER");
    });

    it("should save WhatsApp order settings and build wa.me order notification URLs", () => {
      const saved = adminService.saveContactSettings({
        email: "care@trulyroot.com",
        instagramUrl: "https://instagram.com/trulyroot",
        phone: "+91 9876543210",
        address: "Alibag",
        whatsappNumber: "98765 43210",
        whatsappOrdersEnabled: true,
      });
      expect(saved.whatsappOrdersEnabled).toBe(true);
      expect(normalizeWhatsappNumber(saved.whatsappNumber)).toBe("919876543210");

      const waUrl = buildOrderWhatsappUrl(
        saved.whatsappNumber,
        {
          id: "order-abc12345",
          email: "buyer@gmail.com",
          fullName: "Meera Rao",
          address: "10 Marine Drive",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400020",
          phone: "9820012345",
          totalAmount: 1450,
          paymentMethod: "cod",
          paymentStatus: "pending",
          status: "pending",
          createdAt: new Date().toISOString(),
        },
        [{ name: "Glow Drops", qty: 1, price: 1450 }],
      );
      expect(waUrl).toContain("https://wa.me/919876543210?text=");
      expect(waUrl).toContain("ORDER-AB");
      expect(waUrl).toContain("Meera%20Rao");

      // Null safety checks
      expect(normalizeWhatsappNumber(null)).toBe("");
      expect(normalizeWhatsappNumber(undefined)).toBe("");
      expect(buildOrderWhatsappUrl(null, null, null)).toBeNull();
    });

    it("should generate full HTML order placed & return request emails with customer WhatsApp button", () => {
      const sampleOrder = {
        id: "ord-99887766",
        fullName: "Neha Kapoor",
        email: "neha@gmail.com",
        phone: "9811122334",
        address: "22 Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400050",
        totalAmount: 1900,
        subtotal: 1900,
        paymentMethod: "cod" as const,
        paymentStatus: "pending" as const,
        status: "pending" as const,
        createdAt: new Date().toISOString(),
      };

      const placedEmail = buildOrderNotificationEmail({
        eventType: "order_placed",
        order: sampleOrder,
        items: [{ name: "Herbal Hair Oil", qty: 2, price: 950 }],
      });
      expect(placedEmail.subject).toContain("NEW ORDER PLACED");
      expect(placedEmail.subject).toContain("ORD-9988");
      expect(placedEmail.customerWhatsappDigits).toBe("919811122334");
      expect(placedEmail.customerWhatsappUrl).toContain("https://wa.me/919811122334?text=");
      expect(placedEmail.html).toContain("Message Customer on WhatsApp (+919811122334)");
      expect(placedEmail.html).toContain("Herbal Hair Oil");

      const returnOrder = {
        ...sampleOrder,
        phone: "",
        status: "return_requested" as const,
        refundStatus: "requested" as const,
        returnReason: "damaged_package",
        returnDetails: "Outer seal arrived loose.",
      };
      expect(inferOrderChangeEventType(returnOrder, "delivered")).toBe("return_requested");
      const returnEmail = buildOrderNotificationEmail({
        eventType: "return_requested",
        order: returnOrder,
        previousStatus: "delivered",
        customerPhoneOverride: "+91 98111 22334",
      });
      expect(returnEmail.subject).toContain("RETURN REQUESTED");
      expect(returnEmail.html).toContain("Damaged Package");
      expect(returnEmail.html).toContain("Outer seal arrived loose.");
      expect(returnEmail.customerWhatsappUrl).toContain("https://wa.me/919811122334?text=");
    });

    it("should resolve YouTube, Vimeo, Stream, and MP4 video URLs and persist brand media & Instagram config", () => {
      expect(resolveVideoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.kind).toBe("embed");
      expect(resolveVideoSource("https://youtu.be/dQw4w9WgXcQ")?.src).toContain("youtube.com/embed/dQw4w9WgXcQ");
      expect(resolveVideoSource("https://vimeo.com/123456789")?.src).toContain("player.vimeo.com/video/123456789");
      expect(resolveVideoSource("https://cdn.example.com/reel.mp4")?.kind).toBe("native");
      expect(resolveVideoSource(null)).toBeNull();

      const savedMedia = adminService.saveHomepageMedia({
        logoUrl: "https://cdn.example.com/logo.webp",
        heroType: "video",
        heroUrl: "https://youtu.be/dQw4w9WgXcQ",
        heroPosterUrl: "/assets/root-collection.jpg",
        heroTitle: "Live Brand Sync",
      });
      expect(adminService.getHomepageMedia().logoUrl).toBe("https://cdn.example.com/logo.webp");
      expect(savedMedia.heroType).toBe("video");

      const insta = adminService.saveInstagramConfig({
        useApi: true,
        username: "root_official",
        accessToken: "ig-token-123",
        userId: "998877",
        autoRefresh: true,
      });
      expect(adminService.getInstagramConfig().username).toBe("root_official");
      expect(insta.accessToken).toBe("ig-token-123");
    });

    it("should manage manual admin permission allowlist with delete option and protect permanent owner", async () => {
      // Initially only the permanent owner appears in the manual permissions list (no customer emails)
      const initial = adminService.getAdminPermissions();
      expect(initial.map((e) => e.email)).toEqual(["root.truly@gmail.com"]);

      // Permanent owner cannot be revoked or deleted
      const revokeOwner = await adminService.setAdminPermissionRole("root.truly@gmail.com", "revoked");
      expect(revokeOwner.entry).toBeNull();
      const deleteOwner = await adminService.deleteAdminPermission("root.truly@gmail.com");
      expect(deleteOwner.ok).toBe(false);

      // Manually grant a new email
      const added = await adminService.addAdminPermission("partner.manager@gmail.com");
      expect(added.error).toBeUndefined();
      expect(added.entry?.email).toBe("partner.manager@gmail.com");
      expect(added.entry?.role).toBe("admin");
      expect(adminService.getAdminPermissions().length).toBe(2);

      // Revoke and re-grant
      const revoked = await adminService.setAdminPermissionRole("partner.manager@gmail.com", "revoked");
      expect(revoked.entry?.role).toBe("revoked");
      const regranted = await adminService.setAdminPermissionRole("partner.manager@gmail.com", "admin");
      expect(regranted.entry?.role).toBe("admin");

      // Delete manually added email
      const deleted = await adminService.deleteAdminPermission("partner.manager@gmail.com");
      expect(deleted.ok).toBe(true);
      expect(adminService.getAdminPermissions().map((e) => e.email)).toEqual(["root.truly@gmail.com"]);
    });

    it("should save, read, and reset written HomepageCopy live", () => {
      const defaults = adminService.getHomepageCopy();
      expect(defaults.heroTitleAccent).toBe("Honest.");

      const saved = adminService.saveHomepageCopy({
        ...defaults,
        heroTitleAccent: "Botanical.",
        storyTitleAccent: "earth.",
      });
      expect(saved.heroTitleAccent).toBe("Botanical.");
      expect(adminService.getHomepageCopy().storyTitleAccent).toBe("earth.");

      const reset = adminService.resetHomepageCopy();
      expect(reset.heroTitleAccent).toBe("Honest.");
    });
  });
});
