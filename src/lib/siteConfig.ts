/**
 * Runtime site configuration & defensive null-safety helpers.
 * Deterministic across SSR and client hydration (avoids window.location mismatches during initial render).
 */

export function getSiteUrl(): string {
  const envUrl =
    (typeof import.meta !== "undefined" ? import.meta.env?.VITE_SITE_URL : undefined) ||
    (typeof process !== "undefined" ? process.env?.VITE_SITE_URL : undefined);

  if (envUrl && typeof envUrl === "string" && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, "");
  }

  return "";
}

export function safeString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function safeArray<T>(value: unknown, fallback: T[] = []): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback;
}
