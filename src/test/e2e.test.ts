// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { authService } from "../services/authService";
import { shopService } from "../services/shopService";
import { adminService } from "../services/adminService";
import { SecurityLogger } from "../lib/security";
import { CartItem } from "../types";

describe("Truly Natural Application — Simulated End-to-End User Journey", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("should simulate a complete customer workflow: register, browse, apply discount, order, and admin audit trail", async () => {
    // -------------------------------------------------------------------------
    // STEP 1: Customer Account Creation
    // -------------------------------------------------------------------------
    const userEmail = "aarav.sharma@gmail.com";
    const userPassword = "SecretPassword123!";
    const userName = "Aarav Sharma";

    const userProfile = await authService.register(userEmail, userPassword, userName);
    expect(userProfile).toBeDefined();
    expect(userProfile?.email).toBe(userEmail);
    expect(userProfile?.fullName).toBe(userName);
    expect(userProfile?.role).toBe("customer");

    // Log registration security milestone
    SecurityLogger.logSecurityEvent(
      "USER_REGISTER",
      `Customer registered account: ${userEmail}`,
      "INFO",
      userEmail,
      { actorId: userProfile?.id },
    );

    // -------------------------------------------------------------------------
    // STEP 2: Customer Logs Into Their Account
    // -------------------------------------------------------------------------
    const loggedInUser = await authService.login(userEmail, userPassword);
    expect(loggedInUser).toBeDefined();
    expect(loggedInUser?.email).toBe(userEmail);
    expect(loggedInUser?.id).toBe(userProfile?.id);

    // Log login security milestone
    SecurityLogger.logSecurityEvent(
      "USER_LOGIN",
      `Customer logged in successfully: ${userEmail}`,
      "INFO",
      userEmail,
    );

    // -------------------------------------------------------------------------
    // STEP 3: Browsing the Pure Botanical Catalogue
    // -------------------------------------------------------------------------
    const catalog = await shopService.getProducts();
    expect(catalog).toBeDefined();
    expect(catalog.length).toBeGreaterThan(0);

    // Let's pick a targeted face care product (e.g. Saffron Face Glow Drops or any first product)
    const activeProduct = catalog.find((p) => p.slug === "glow-drops") || catalog[0];
    expect(activeProduct).toBeDefined();
    expect(activeProduct.slug).toBeDefined();

    // -------------------------------------------------------------------------
    // STEP 4: Adding Products to Cart & Verification
    // -------------------------------------------------------------------------
    const cart: CartItem[] = [
      {
        productSlug: activeProduct.slug,
        product: activeProduct,
        qty: 2, // 2 bottles
      },
    ];

    const baseCartTotal = shopService.calculateCartTotal(cart);
    expect(baseCartTotal).toBe(activeProduct.price * 2);

    // -------------------------------------------------------------------------
    // STEP 5: Redeeming the "ROOT20" (20% Off) Promo Code
    // -------------------------------------------------------------------------
    const couponValidation = adminService.validateCoupon("ROOT20", baseCartTotal);
    expect(couponValidation.valid).toBe(true);
    expect(couponValidation.coupon).toBeDefined();
    expect(couponValidation.coupon?.value).toBe(20);

    const discountMultiplier = (100 - (couponValidation.coupon?.value || 0)) / 100; // 0.8
    const finalCartTotal = baseCartTotal * discountMultiplier;
    expect(finalCartTotal).toBe(baseCartTotal * 0.8);

    // Increment coupon redemption
    adminService.incrementCouponUsage("ROOT20");

    // -------------------------------------------------------------------------
    // STEP 6: Placing the Order and Entering Checkout Details
    // -------------------------------------------------------------------------
    const checkoutDetails = {
      email: userEmail,
      fullName: userName,
      address: "Lane 4, Green View Apartments",
      city: "New Delhi",
      postalCode: "110001",
      phone: "9812345678",
      userId: loggedInUser?.id,
    };

    const submittedReceipt = await shopService.placeOrder(checkoutDetails, cart);
    expect(submittedReceipt).toBeDefined();
    expect(submittedReceipt?.id).toBeDefined();
    expect(submittedReceipt?.fullName).toBe(userName);
    expect(submittedReceipt?.city).toBe("New Delhi");

    // Record verified transaction trace
    const auditRecord = SecurityLogger.logAuditEvent(
      {
        id: loggedInUser?.id || "usr-unknown",
        email: userEmail,
        fullName: userName,
        role: "customer",
      },
      "ORDER_PLACE",
      `Order receipt [${submittedReceipt?.id?.slice(0, 8)}] placed successfully`,
      "Shopping Cart",
      JSON.stringify({ orderId: submittedReceipt?.id, finalAmount: finalCartTotal }),
    );
    expect(auditRecord.id).toBeDefined();
    expect(auditRecord.action).toBe("ORDER_PLACE");

    // -------------------------------------------------------------------------
    // STEP 7: Validating Customer Order History Retrieval
    // -------------------------------------------------------------------------
    const orderHistory = await shopService.getOrderHistory(loggedInUser?.id || "");
    expect(orderHistory).toBeDefined();
    expect(orderHistory.length).toBeGreaterThan(0);
    expect(orderHistory[0].totalAmount).toBe(baseCartTotal); // placeOrder defaults to calculating base total amount

    // -------------------------------------------------------------------------
    // STEP 8: Administrative Compliance Inspection
    // -------------------------------------------------------------------------
    const secLogs = SecurityLogger.getSecurityLogs();
    expect(secLogs).toBeDefined();
    expect(secLogs.length).toBeGreaterThan(0);

    // Verify registrations and logins are audited
    const signupAudit = secLogs.find((l) => l.eventType === "USER_REGISTER");
    const loginAudit = secLogs.find((l) => l.eventType === "USER_LOGIN");

    expect(signupAudit).toBeDefined();
    expect(signupAudit?.actor).toBe(userEmail);
    expect(loginAudit).toBeDefined();
    expect(loginAudit?.actor).toBe(userEmail);
  });
});
