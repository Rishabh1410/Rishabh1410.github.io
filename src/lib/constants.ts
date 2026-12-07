/**
 * Centralized Application Constants
 * Non-secret configuration defaults and env-configurable metadata.
 */

export interface IndianState {
  code: string;
  name: string;
}

export const INDIAN_STATES: IndianState[] = [
  { code: "MH", name: "Maharashtra" },
  { code: "DL", name: "Delhi" },
  { code: "KA", name: "Karnataka" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "GJ", name: "Gujarat" },
  { code: "WB", name: "West Bengal" },
  { code: "KL", name: "Kerala" },
];

export const STATES = INDIAN_STATES;

export const TAX_RATES = {
  GST: 0.18,
  CGST_SPLIT: 0.09,
  SGST_SPLIT: 0.09,
} as const;

export const SHIPPING_RATES = {
  FREE_THRESHOLD: 1500,
  STANDARD: 99,
  EXPRESS: 250,
} as const;

export const ADMIN_EMAIL = "root.truly@gmail.com" as const;

const env = (key: string, fallback = ""): string => {
  const viteVal =
    typeof import.meta !== "undefined"
      ? (import.meta.env as Record<string, string | undefined> | undefined)?.[key]
      : undefined;
  const nodeVal = typeof process !== "undefined" ? process.env?.[key] : undefined;
  return (viteVal || nodeVal || fallback).trim();
};

export const COMPANY_DETAILS = {
  brandName: env("VITE_BRAND_NAME", "Root"),
  legalName: env("VITE_COMPANY_LEGAL_NAME", "Root — Truly Natural"),
  tagline: "Pure. Gentle. Honest. Truly Natural.",
  gstin: env("VITE_COMPANY_GSTIN", ""),
  facilityName: env("VITE_FACILITY_NAME", "Root Botanical Studio"),
  facilityAddress: env("VITE_FACILITY_ADDRESS", "Small-Batch Botanical Formulation"),
  facilityCity: env("VITE_FACILITY_CITY", "India"),
  supportEmail: env("VITE_SUPPORT_EMAIL", ADMIN_EMAIL),
  supportPhone: env("VITE_SUPPORT_PHONE", ""),
  instagramHandle: env("VITE_INSTAGRAM_HANDLE", "@trulyroot"),
  instagramUrl: env("VITE_INSTAGRAM_URL", "https://instagram.com"),
  defaultCarrier: env("VITE_DEFAULT_CARRIER", "Standard Courier"),
  origin: "Handcrafted in small batches · India",
} as const;

export const STORAGE_KEYS = {
  CART: "root-cart",
  WISHLIST: "root-wishlist",
  GUEST_ADDRESS: "root-guest-address",
  AUTH_TOKEN: "root_auth_token",
  ADMIN_SETTINGS: "root-admin-contact-settings",
  SECTION_VISIBILITY: "root-admin-section-visibility",
  HOMEPAGE_MEDIA: "root-admin-homepage-media",
} as const;
