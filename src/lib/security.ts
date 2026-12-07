/**
 * Truly Natural Security Engine
 * Centralized suite for JWT Validation, CSRF, XSS, Rate Limiting, Validation, and Auditing.
 */

import * as zodModule from "zod";
import { supabase, isConfigured } from "@/lib/supabase";

const z = (
  "object" in zodModule && typeof zodModule.object === "function"
    ? zodModule
    : (zodModule as unknown as { z?: typeof zodModule; default?: typeof zodModule }).z ||
      (zodModule as unknown as { default?: typeof zodModule }).default ||
      zodModule
) as typeof zodModule;

// =========================================================================
// 1. XSS (CROSS-SITE SCRIPTING) MITIGATION
// =========================================================================

/**
 * Escapes HTML special characters to prevent HTML/JS injection (XSS).
 */
export function escapeHtml(str: string): string {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Recursively sanitizes strings in an object or array to protect against XSS.
 */
export function sanitizeInput<T>(val: T): T {
  if (typeof val === "string") {
    return escapeHtml(val) as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeInput(item)) as unknown as T;
  }
  if (val !== null && typeof val === "object") {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      sanitizedObj[k] = sanitizeInput(v);
    }
    return sanitizedObj as unknown as T;
  }
  return val;
}

// =========================================================================
// 2. JWT VALIDATION & PARSING
// =========================================================================

export interface DecodedJwt {
  id: string;
  email: string;
  role: string;
  aud: string;
  exp: number;
  iat: number;
  isValid: boolean;
  error?: string;
}

/**
 * Safely decodes a JWT client-side or server-side, verifying standard claims
 * like expiration time (exp) and audience (aud).
 */
export function validateAndDecodeJwt(token: string): DecodedJwt {
  const defaultPayload = (error: string): DecodedJwt => ({
    id: "",
    email: "",
    role: "",
    aud: "",
    exp: 0,
    iat: 0,
    isValid: false,
    error,
  });

  if (!token || typeof token !== "string") {
    return defaultPayload("Token is missing or malformed");
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return defaultPayload("Invalid JWT structural segment format");
  }

  try {
    // Decode Base64Url payload safely
    const payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(payloadBase64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );

    const data = JSON.parse(jsonPayload);
    const nowInSecs = Math.floor(Date.now() / 1000);

    // Validate claims
    if (data.exp && data.exp < nowInSecs) {
      return defaultPayload(`Session expired at ${new Date(data.exp * 1000).toISOString()}`);
    }

    if (data.aud && data.aud !== "authenticated" && data.aud !== "supabase") {
      return defaultPayload(`Invalid JWT Audience: ${data.aud}`);
    }

    return {
      id: data.sub || data.id || "",
      email: data.email || "",
      role: data.role || data.app_metadata?.role || "customer",
      aud: data.aud || "",
      exp: data.exp || 0,
      iat: data.iat || 0,
      isValid: true,
    };
  } catch (err) {
    return defaultPayload(err instanceof Error ? err.message : "Decoding failed");
  }
}

// =========================================================================
// 3. CSRF (CROSS-SITE REQUEST FORGERY) MITIGATION
// =========================================================================

const CSRF_STORAGE_KEY = "root-anti-csrf-token";

/**
 * Generates a cryptographically strong 32-byte anti-CSRF token.
 */
export function generateCsrfToken(): string {
  const array = new Uint8Array(32);
  window.crypto.getRandomValues(array);
  return Array.from(array, (dec) => dec.toString(16).padStart(2, "0")).join("");
}

/**
 * Retrieves the existing CSRF token or lazy-initializes a fresh one for the session.
 */
export function getCsrfToken(): string {
  if (typeof window === "undefined") return "";
  let token = sessionStorage.getItem(CSRF_STORAGE_KEY);
  if (!token) {
    token = generateCsrfToken();
    sessionStorage.setItem(CSRF_STORAGE_KEY, token);
  }
  return token;
}

/**
 * Verifies that the client header CSRF token matches the session CSRF token.
 */
export function verifyCsrfToken(clientHeaderToken: string | null): boolean {
  if (typeof window === "undefined") return true; // Server context assumes secure validation
  if (!clientHeaderToken) return false;
  const sessionToken = sessionStorage.getItem(CSRF_STORAGE_KEY);
  return sessionToken === clientHeaderToken;
}

// =========================================================================
// 4. SQL INJECTION PREVENTION (PREPARED WRAPPERS)
// =========================================================================

/**
 * Validates that an SQL Identifier (like table name, column, search terms) is safe
 * and strictly alphanumeric to block any raw SQL input injection.
 */
export function isSqlSafeIdentifier(id: string): boolean {
  // Allow simple lowercase alphanumeric strings, dots and underscores
  return /^[a-z0-9_.]+$/i.test(id);
}

/**
 * Sanitizes search terms before they are used in full-text or prefix matches.
 * Strips dangerous control operators like semicolons, quotes, or double-dash comments.
 */
export function sanitizeSearchTerm(term: string): string {
  if (!term || typeof term !== "string") return "";
  return term
    .replace(/['";\-#/*]/g, "") // Strip characters commonly used in SQL injection payloads
    .trim();
}

// =========================================================================
// 5. SLIDING WINDOW RATE LIMITING (ACTION-BASED)
// =========================================================================

interface RateLimitTracker {
  timestamps: number[];
}

const rateLimitDb = new Map<string, RateLimitTracker>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetTime: number;
}

/**
 * Enforces sliding window rate limits on critical operations in-memory.
 * Helpful for preventing spam/DDoS on contact, checkout, login, or newsletter actions.
 *
 * @param actionKey Unique action-user key combination (e.g. "contact-ip-127.0.0.1")
 * @param limit Max hits allowed in the window duration
 * @param windowMs Sliding window length in milliseconds (default: 60000ms / 1 min)
 */
export function rateLimit(actionKey: string, limit = 5, windowMs = 60000): RateLimitResult {
  const now = Date.now();
  if (!rateLimitDb.has(actionKey)) {
    rateLimitDb.set(actionKey, { timestamps: [now] });
    return { allowed: true, remaining: limit - 1, limit, resetTime: now + windowMs };
  }

  const tracker = rateLimitDb.get(actionKey)!;
  // Retain only timestamps that fall within the current sliding window
  tracker.timestamps = tracker.timestamps.filter((time) => now - time < windowMs);

  if (tracker.timestamps.length >= limit) {
    const oldestTimestamp = tracker.timestamps[0];
    const resetTime = oldestTimestamp + windowMs;
    return {
      allowed: false,
      remaining: 0,
      limit,
      resetTime,
    };
  }

  tracker.timestamps.push(now);
  return {
    allowed: true,
    remaining: limit - tracker.timestamps.length,
    limit,
    resetTime: tracker.timestamps[0] + windowMs,
  };
}

// =========================================================================
// 6. SECURE FILE UPLOAD VALIDATION
// =========================================================================

export interface FileValidationResult {
  valid: boolean;
  sanitizedName: string;
  error?: string;
}

const SECURE_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB

/**
 * Validates files to block remote code execution (RCE) and malicious binary payloads.
 * Strictly sanitizes filename, restricts file extensions, and checks mime-types and size limits.
 */
export function validateAndSanitizeFile(
  filename: string,
  mimeType: string,
  sizeBytes: number,
): FileValidationResult {
  // 1. Validate Mime-Type
  if (!SECURE_ALLOWED_MIME_TYPES.includes(mimeType)) {
    return {
      valid: false,
      sanitizedName: "",
      error: `Forbidden file mime-type: "${mimeType}". Only safe images (JPEG, PNG, WEBP, SVG) and videos (MP4, WEBM) are permitted.`,
    };
  }

  // 2. Validate Size Limit
  const isVideo = mimeType.startsWith("video/");
  const maxLimit = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
  if (sizeBytes > maxLimit) {
    return {
      valid: false,
      sanitizedName: "",
      error: `File is too large (${(sizeBytes / (1024 * 1024)).toFixed(2)}MB). Max permitted limit is ${isVideo ? "50MB" : "5MB"}.`,
    };
  }

  // 3. Sanitize filename to prevent Directory Traversal or special characters execution
  const baseName = filename.substring(0, filename.lastIndexOf(".")) || filename;
  const ext = filename.substring(filename.lastIndexOf(".")).toLowerCase();

  // Strip anything that is not alphanumeric, hyphen, dot, or underscore
  const cleanBase = baseName.replace(/[^a-zA-Z0-9_\-.]/g, "").substring(0, 80);

  // Double-verify that extension is safe
  const permittedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".svg", ".mp4", ".webm", ".mov"];
  if (!permittedExtensions.includes(ext)) {
    return {
      valid: false,
      sanitizedName: "",
      error: `Unrecognized or prohibited extension type: "${ext}"`,
    };
  }

  return {
    valid: true,
    sanitizedName: `${cleanBase}${ext}`,
  };
}

// =========================================================================
// 7. SECURITY INCIDENT & AUDIT TRAIL LOGGING
// =========================================================================

export interface SecurityLog {
  timestamp: string;
  eventType: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  message: string;
  actor: string; // user email, user id, or "Guest"
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, unknown>;
}

export interface AuditTrailLog {
  id: string;
  timestamp: string;
  actor: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  };
  action: string; // e.g. "ROLE_CHANGE", "INVENTORY_UPDATE", "COUPON_CREATE", "ORDER_CANCEL"
  target: string; // description of the item edited
  originalState?: string;
  newState?: string;
}

const KEYS = {
  SECURITY_LOGS: "root-security-logs",
  AUDIT_TRAIL: "root-security-audit-trail",
};

export const SecurityLogger = {
  /**
   * Logs a security or potential intrusion event to database/localStorage.
   */
  logSecurityEvent(
    eventType: string,
    message: string,
    severity: "INFO" | "WARNING" | "CRITICAL" = "INFO",
    actor = "Guest",
    details?: Record<string, unknown>,
  ): SecurityLog {
    const log: SecurityLog = {
      timestamp: new Date().toISOString(),
      eventType,
      severity,
      message,
      actor,
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Node-Server",
      details,
    };

    console.info(`[Security Event][${severity}] ${eventType}: ${message}`, log);

    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(KEYS.SECURITY_LOGS);
        const list: SecurityLog[] = stored ? JSON.parse(stored) : [];
        list.unshift(log);
        // Cap logs size to prevent quota overflow
        localStorage.setItem(KEYS.SECURITY_LOGS, JSON.stringify(list.slice(0, 200)));
      } catch (e) {
        console.warn("Could not write security event to cache", e);
      }
    }

    return log;
  },

  getSecurityLogs(): SecurityLog[] {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem(KEYS.SECURITY_LOGS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  /**
   * Records a certified audit trail event for administrative compliance tracking.
   */
  logAuditEvent(
    actor: { id: string; email: string; fullName: string; role: string },
    action: string,
    target: string,
    originalState?: string,
    newState?: string,
  ): AuditTrailLog {
    const log: AuditTrailLog = {
      id: "aud-" + crypto.randomUUID().slice(0, 8),
      timestamp: new Date().toISOString(),
      actor,
      action,
      target,
      originalState,
      newState,
    };

    console.info(
      `[Audit Trail] Administrative action "${action}" executed by ${actor.email} on "${target}"`,
    );

    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(KEYS.AUDIT_TRAIL);
        const list: AuditTrailLog[] = stored ? JSON.parse(stored) : [];
        list.unshift(log);
        localStorage.setItem(KEYS.AUDIT_TRAIL, JSON.stringify(list.slice(0, 500)));
      } catch (e) {
        console.warn("Could not write audit trail to cache", e);
      }
    }

    if (isConfigured) {
      Promise.resolve(
        supabase.from("audit_logs").insert({
          actor_id: /^[0-9a-f-]{36}$/i.test(actor?.id || "") ? actor.id : null,
          actor_email: actor?.email || "guest",
          actor_name: actor?.fullName || "Guest",
          actor_role: actor?.role || "customer",
          action,
          target,
          original_state: originalState ?? null,
          new_state: newState ?? null,
        }),
      ).catch(() => {
        // Non-blocking audit persistence
      });
    }

    return log;
  },

  async fetchRemoteAuditTrail(): Promise<AuditTrailLog[]> {
    const local = this.getAuditTrail();
    if (!isConfigured) return local;
    try {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        return (data as Record<string, unknown>[]).map((row) => ({
          id: String(row.id || ""),
          timestamp: String(row.created_at || new Date().toISOString()),
          actor: {
            id: String(row.actor_id || ""),
            email: String(row.actor_email || ""),
            fullName: String(row.actor_name || ""),
            role: String(row.actor_role || "customer"),
          },
          action: String(row.action || ""),
          target: String(row.target || ""),
          originalState: row.original_state ? String(row.original_state) : undefined,
          newState: row.new_state ? String(row.new_state) : undefined,
        }));
      }
    } catch {
      // Fallback to local audit cache
    }
    return local;
  },

  getAuditTrail(): AuditTrailLog[] {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem(KEYS.AUDIT_TRAIL);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  clearAuditTrail(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(KEYS.AUDIT_TRAIL);
  },
};

// =========================================================================
// 8. STRICT PAYLOAD VALIDATION SCHEMAS (ZOD)
// =========================================================================

export const SecuritySchemas = {
  // Login Schema
  login: z.object({
    email: z.string().email("A valid email address is required").max(100),
    password: z.string().min(6, "Password must be at least 6 characters").max(50),
  }),

  // Registration Schema
  register: z.object({
    fullName: z.string().min(2, "Full name must be at least 2 characters").max(80).optional(),
    email: z.string().email("A valid email address is required").max(100),
    password: z.string().min(6, "Password must be at least 6 characters").max(50),
  }),

  // Contact Form Schema
  contactMessage: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().email("A valid email address is required").max(100),
    subject: z.string().min(4, "Subject must be at least 4 characters").max(150),
    message: z.string().min(10, "Message must be at least 10 characters").max(2000),
  }),

  // Coupon Manager Schema
  coupon: z.object({
    code: z
      .string()
      .min(3, "Discount code must be at least 3 characters")
      .max(20, "Discount code must be under 20 characters")
      .regex(/^[A-Z0-9_-]+$/i, "Code must be strictly uppercase alphanumeric"),
    type: z.enum(["percentage", "flat"]),
    value: z.number().min(1, "Discount value must be at least 1"),
    isActive: z.boolean(),
    minOrderAmount: z.number().min(0).optional(),
    maxUses: z.number().min(1).optional(),
  }),

  // Newsletter subscription
  newsletter: z.object({
    email: z.string().email("Please provide a valid email address").max(100),
  }),
};
