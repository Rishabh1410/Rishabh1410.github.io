// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  escapeHtml,
  sanitizeInput,
  validateAndDecodeJwt,
  generateCsrfToken,
  getCsrfToken,
  verifyCsrfToken,
  isSqlSafeIdentifier,
  sanitizeSearchTerm,
  rateLimit,
} from "../lib/security";

describe("Truly Natural Security Engine — Unit Tests", () => {
  describe("XSS (Cross-Site Scripting) Mitigation", () => {
    it("should escape HTML control characters to safe entities", () => {
      const payload = `<script>alert("XSS & Injection");</script>`;
      const expected = `&lt;script&gt;alert(&quot;XSS &amp; Injection&quot;);&lt;&#x2F;script&gt;`;
      expect(escapeHtml(payload)).toBe(expected);
    });

    it("should recursively sanitize strings inside nested objects", () => {
      const complexObject = {
        title: "Pure Glow Pack",
        injection: "foo <script>bad()</script> bar",
        meta: {
          tagline: "Love & Care",
          nestedInjection: "><img src=x onerror=alert(1)>",
        },
        tags: ["natural", "organic", "<b>bold</b>"],
      };

      const sanitized = sanitizeInput(complexObject);

      expect(sanitized.title).toBe("Pure Glow Pack");
      expect(sanitized.injection).toBe("foo &lt;script&gt;bad()&lt;&#x2F;script&gt; bar");
      expect(sanitized.meta.tagline).toBe("Love &amp; Care");
      expect(sanitized.meta.nestedInjection).toBe("&gt;&lt;img src=x onerror=alert(1)&gt;");
      expect(sanitized.tags[2]).toBe("&lt;b&gt;bold&lt;&#x2F;b&gt;");
    });
  });

  describe("SQL Injection Prevention", () => {
    it("should validate and allow strict alphanumeric identifiers", () => {
      expect(isSqlSafeIdentifier("products")).toBe(true);
      expect(isSqlSafeIdentifier("user_profiles.email")).toBe(true);
      expect(isSqlSafeIdentifier("products; drop table users;--")).toBe(false);
      expect(isSqlSafeIdentifier("products' OR '1'='1")).toBe(false);
    });

    it("should filter out dangerous control characters from search terms", () => {
      const dirtyTerm = "herbal shampoo'; DROP TABLE orders; --";
      const cleanTerm = sanitizeSearchTerm(dirtyTerm);
      expect(cleanTerm).toBe("herbal shampoo DROP TABLE orders");
      expect(cleanTerm).not.toContain("'");
      expect(cleanTerm).not.toContain(";");
    });
  });

  describe("Anti-CSRF Security Tokens", () => {
    beforeEach(() => {
      sessionStorage.clear();
    });

    it("should generate cryptographically strong tokens", () => {
      const t1 = generateCsrfToken();
      const t2 = generateCsrfToken();
      expect(t1).toHaveLength(64); // 32 bytes hex encoded
      expect(t2).toHaveLength(64);
      expect(t1).not.toBe(t2);
    });

    it("should lazily initialize and retrieve the session CSRF token", () => {
      const token = getCsrfToken();
      expect(token).toBeDefined();
      expect(token).toHaveLength(64);
      // Calling getCsrfToken again should return the exact same token for this session
      expect(getCsrfToken()).toBe(token);
    });

    it("should verify correct matching client headers against session", () => {
      const token = getCsrfToken();
      expect(verifyCsrfToken(token)).toBe(true);
      expect(verifyCsrfToken("invalid-csrf-token")).toBe(false);
      expect(verifyCsrfToken(null)).toBe(false);
    });
  });

  describe("Sliding Window Action Rate Limiter", () => {
    it("should allow initial rate-limited requests", () => {
      const userKey = "usr-test-limiter";
      const res = rateLimit(userKey, 5, 60); // 5 actions per 60 secs
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(4);
    });

    it("should correctly block requests exceeding configured window thresholds", () => {
      const userKey = "usr-spam-limiter";
      // Perform 3 actions (limit = 3)
      const r1 = rateLimit(userKey, 3, 10);
      const r2 = rateLimit(userKey, 3, 10);
      const r3 = rateLimit(userKey, 3, 10);
      const r4 = rateLimit(userKey, 3, 10); // Exceeded

      expect(r1.allowed).toBe(true);
      expect(r1.remaining).toBe(2);
      expect(r2.allowed).toBe(true);
      expect(r3.allowed).toBe(true);
      expect(r3.remaining).toBe(0);

      expect(r4.allowed).toBe(false);
      expect(r4.remaining).toBe(0);
    });
  });

  describe("JWT Structure Verification", () => {
    it("should decline missing or structural malformations", () => {
      const r1 = validateAndDecodeJwt("");
      const r2 = validateAndDecodeJwt("incomplete_jwt");
      expect(r1.isValid).toBe(false);
      expect(r1.error).toContain("Token is missing");
      expect(r2.isValid).toBe(false);
      expect(r2.error).toContain("Invalid JWT");
    });

    it("should successfully decode and validate mock JWT properties", () => {
      // Build a base64 encoded mock payload
      const mockPayload = {
        sub: "usr-admin-test",
        email: "root.truly@gmail.com",
        role: "admin",
        aud: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 3600, // Valid 1 hour
        iat: Math.floor(Date.now() / 1000),
      };

      const headerB64 = window.btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
      const payloadB64 = window.btoa(JSON.stringify(mockPayload));
      const mockToken = `${headerB64}.${payloadB64}.signature_placeholder`;

      const decoded = validateAndDecodeJwt(mockToken);
      expect(decoded.isValid).toBe(true);
      expect(decoded.id).toBe("usr-admin-test");
      expect(decoded.email).toBe("root.truly@gmail.com");
      expect(decoded.role).toBe("admin");
    });

    it("should catch and flag expired session JWTs", () => {
      const expiredPayload = {
        sub: "usr-expired",
        email: "user@gmail.com",
        role: "customer",
        aud: "authenticated",
        exp: Math.floor(Date.now() / 1000) - 1000, // Expired 1000s ago
      };

      const headerB64 = window.btoa(JSON.stringify({ alg: "HS256" }));
      const payloadB64 = window.btoa(JSON.stringify(expiredPayload));
      const mockToken = `${headerB64}.${payloadB64}.signature_placeholder`;

      const decoded = validateAndDecodeJwt(mockToken);
      expect(decoded.isValid).toBe(false);
      expect(decoded.error).toContain("Session expired");
    });
  });
});
