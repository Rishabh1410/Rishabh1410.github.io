/**
 * Centralized Application Constants
 * Single source of truth for geography, taxes, shipping, company metadata, and storage keys.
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

export const COMPANY_DETAILS = {
  brandName: "Root",
  legalName: "Sincere Skincare Division Inc.",
  tagline: "Pure. Gentle. Honest. Truly Natural.",
  gstin: "27AACCR8102M1Z0",
  facilityName: "Root Botanical Reserves",
  facilityAddress: "Plot 89, MIDC Botanical Reserve Zone",
  facilityCity: "Alibag, Maharashtra - 402201",
  supportEmail: "care@trulyroot.com",
  supportPhone: "+91 98765 43210",
  instagramHandle: "@trulyroot",
  instagramUrl: "https://instagram.com/trulyroot",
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
