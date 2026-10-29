// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { shopService } from "../services/shopService";
import { adminService } from "../services/adminService";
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
  });
});
