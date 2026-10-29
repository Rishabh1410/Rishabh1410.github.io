import {
  Coupon,
  Testimonial,
  InstagramTile,
  FeaturedReel,
  ContactMessage,
  NewsletterSubscriber,
  UserProfile,
  HomepageMedia,
  FeaturedVideo,
  InstagramConfig,
  HomepageSectionVisibility,
  ContactSettings,
} from "@/types";
import { ASSETS, testimonials as defaultTestimonials } from "@/data/products";

// Helper keys for local storage
const KEYS = {
  COUPONS: "root-admin-coupons",
  TESTIMONIALS: "root-admin-testimonials",
  INSTAGRAM: "root-admin-instagram",
  REEL: "root-admin-reel",
  CONTACTS: "root-admin-contacts",
  SUBSCRIBERS: "root-admin-subscribers",
  USERS: "root-admin-users",
  HOMEPAGE_MEDIA: "root-admin-homepage-media",
  VIDEOS: "root-admin-videos",
  INSTAGRAM_CONFIG: "root-admin-instagram-config",
  SECTION_VISIBILITY: "root-admin-section-visibility",
  CONTACT_SETTINGS: "root-admin-contact-settings",
};

// Initial Seed Data
const DEFAULT_COUPONS: Coupon[] = [
  { code: "ROOT20", type: "percentage", value: 20, isActive: true, usageCount: 42, maxUses: 100 },
  {
    code: "SINCERE500",
    type: "flat",
    value: 500,
    isActive: true,
    usageCount: 18,
    minOrderAmount: 2000,
  },
  { code: "GLOW10", type: "percentage", value: 10, isActive: false, usageCount: 154 },
];

const DEFAULT_TESTIMONIALS: Testimonial[] = defaultTestimonials.map((t, idx) => ({
  id: `t-${idx}`,
  quote: t.quote,
  name: t.name,
  city: t.city,
  isPublished: true,
  rating: 5,
  createdAt: new Date(Date.now() - idx * 24 * 60 * 60 * 1000).toISOString(),
}));

const DEFAULT_INSTAGRAM: InstagramTile[] = [
  {
    id: "insta-1",
    imageUrl: ASSETS.glowFacePack,
    likesCount: 485,
    caption: "Glow Face Pack: stone-ground multani mitti and sandalwood. Fresh batch completed.",
    linkUrl: "https://instagram.com",
  },
  {
    id: "insta-2",
    imageUrl: ASSETS.glowDrops,
    likesCount: 624,
    caption: "Cold-pressed saffron drops. Lightweight hydration for Indian summers.",
    linkUrl: "https://instagram.com",
  },
  {
    id: "insta-3",
    imageUrl: ASSETS.collection,
    likesCount: 312,
    caption: "Slow beauty is about patience. Crafted in small batches, from roots we know.",
    linkUrl: "https://instagram.com",
  },
  {
    id: "insta-4",
    imageUrl: ASSETS.herbalShampoo,
    likesCount: 518,
    caption: "Infusing hibiscus, amla and bhringraj. Our signature hair cleansing ritual.",
    linkUrl: "https://instagram.com",
  },
  {
    id: "insta-5",
    imageUrl: ASSETS.collection,
    likesCount: 410,
    caption: "Sustainable glass amber jars — designed to preserve the pure botanical formulation.",
    linkUrl: "https://instagram.com",
  },
  {
    id: "insta-6",
    imageUrl: ASSETS.glowFacePack,
    likesCount: 395,
    caption: "A quiet moment of purification. Elevate your weekly face care routine.",
    linkUrl: "https://instagram.com",
  },
];

export const DEFAULT_REEL: FeaturedReel = {
  videoUrl: "https://cdn.coverr.co/videos/coverr-natural-skincare-oils-being-poured-4396/1080p.mp4",
  posterUrl: ASSETS.collection,
  title: "Glow Drops Production Film",
  duration: "03:12",
};

const DEFAULT_CONTACTS: ContactMessage[] = [
  {
    id: "msg-1",
    name: "Aarav Sharma",
    email: "aarav.sharma@gmail.com",
    subject: "Shelf life query for Glow Drops",
    message:
      "Hello! I recently purchased the Glow Drops and absolutely love them. Just wanted to double check if the shelf life is strictly 6 months or can it be extended if kept in a mini skincare fridge? Thanks!",
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4h ago
    isRead: false,
  },
  {
    id: "msg-2",
    name: "Kiara Sen",
    email: "kiara.sen@yahoo.co.in",
    subject: "Glow Face Pack availability in retail stores",
    message:
      "Is there any store in Bandra West where I can buy your products directly? I need the Glow Face Pack urgently before traveling.",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1d ago
    isRead: true,
    replyText:
      "Hi Kiara, currently we sell exclusively online to ensure the freshest small-batch formulations reach you directly. We offer expedited shipping within Mumbai which usually takes 24 hours!",
    repliedAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
  },
];

const DEFAULT_SUBSCRIBERS: NewsletterSubscriber[] = [
  {
    email: "ananya.pillai@outlook.com",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    email: "rohit.v@gmail.com",
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    email: "meera.krishnan@gmail.com",
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const DEFAULT_USERS: UserProfile[] = [
  {
    id: "usr-admin",
    email: "admin@trulyroot.com",
    fullName: "Root Administrator",
    createdAt: new Date("2026-01-01").toISOString(),
    role: "admin",
  },
  {
    id: "usr-1",
    email: "aarav.sharma@gmail.com",
    fullName: "Aarav Sharma",
    createdAt: new Date("2026-03-12").toISOString(),
    role: "customer",
  },
  {
    id: "usr-2",
    email: "kiara.sen@yahoo.co.in",
    fullName: "Kiara Sen",
    createdAt: new Date("2026-04-18").toISOString(),
    role: "customer",
  },
  {
    id: "usr-3",
    email: "dev.patel@gmail.com",
    fullName: "Dev Patel",
    createdAt: new Date("2026-05-22").toISOString(),
    role: "customer",
  },
  {
    id: "usr-4",
    email: "ananya.pillai@outlook.com",
    fullName: "Ananya Pillai",
    createdAt: new Date("2026-06-01").toISOString(),
    role: "customer",
  },
];

export const DEFAULT_HOMEPAGE_MEDIA: HomepageMedia = {
  heroType: "image",
  heroUrl: ASSETS.glowFacePack,
  heroPosterUrl: ASSETS.collection,
  heroTitle: "The Glow Ritual",
  storyImageUrl: ASSETS.glowDrops,
  sustainabilityImageUrl: ASSETS.collection,
};

const DEFAULT_VIDEOS: FeaturedVideo[] = [
  {
    id: "vid-1",
    videoUrl:
      "https://cdn.coverr.co/videos/coverr-pouring-liquid-soap-or-skincare-oil-4401/1080p.mp4",
    posterUrl: ASSETS.glowDrops,
    title: "Cold-pressing Saffron Seeds",
    description: "Our signature process of extracting pure saffron crocus essences.",
    duration: "00:45",
    isPublished: true,
  },
  {
    id: "vid-2",
    videoUrl: "https://cdn.coverr.co/videos/coverr-mixing-a-clay-mask-4394/1080p.mp4",
    posterUrl: ASSETS.glowFacePack,
    title: "Stone-grinding Multani Mitti",
    description: "How our pure volcanic clay is prepared slowly over marble plates.",
    duration: "01:15",
    isPublished: true,
  },
  {
    id: "vid-3",
    videoUrl: "https://cdn.coverr.co/videos/coverr-skincare-bottle-on-display-4395/1080p.mp4",
    posterUrl: ASSETS.collection,
    title: "Amber Glass Sterilization",
    description: "Each bottle is cleaned and heat-sterilized to preserve raw bio-actives.",
    duration: "00:58",
    isPublished: true,
  },
];

const DEFAULT_INSTAGRAM_CONFIG: InstagramConfig = {
  useApi: false,
  accessToken: "",
  userId: "",
  username: "trulyroot",
  autoRefresh: false,
  lastSynced: "",
};

export const DEFAULT_SECTION_VISIBILITY: HomepageSectionVisibility = {
  hero: true,
  marquee: true,
  story: true,
  featured: true,
  ingredients: true,
  whyRoot: true,
  howToUse: true,
  film: true,
  videos: true,
  testimonials: true,
  sustainability: true,
  instagram: true,
  newsletter: true,
};

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  email: "hello@trulyroot.com",
  instagramUrl: "https://instagram.com",
  phone: "+91 9876543210",
  address: "Handcrafted in small batches · India",
};

// Service Methods
export const adminService = {
  // --- HELPERS ---
  get<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback;
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error("Failed to write admin data", e);
    }
  },

  // --- COUPONS ---
  getCoupons(): Coupon[] {
    return this.get<Coupon[]>(KEYS.COUPONS, DEFAULT_COUPONS);
  },

  saveCoupon(coupon: Coupon): Coupon {
    const list = this.getCoupons();
    const idx = list.findIndex((c) => c.code.toUpperCase() === coupon.code.toUpperCase());
    if (idx > -1) {
      list[idx] = coupon;
    } else {
      list.push(coupon);
    }
    this.set(KEYS.COUPONS, list);
    return coupon;
  },

  deleteCoupon(code: string): void {
    const list = this.getCoupons().filter((c) => c.code.toUpperCase() !== code.toUpperCase());
    this.set(KEYS.COUPONS, list);
  },

  validateCoupon(
    code: string,
    orderAmount: number,
  ): { valid: boolean; coupon?: Coupon; error?: string } {
    const list = this.getCoupons();
    const coupon = list.find((c) => c.code.toUpperCase() === code.toUpperCase() && c.isActive);
    if (!coupon) {
      return { valid: false, error: "Discount code is invalid or has expired." };
    }
    if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
      return {
        valid: false,
        error: `Minimum order of ₹${coupon.minOrderAmount} is required for this discount.`,
      };
    }
    if (coupon.maxUses && coupon.usageCount >= coupon.maxUses) {
      return { valid: false, error: "This coupon code has reached its maximum use limit." };
    }
    return { valid: true, coupon };
  },

  incrementCouponUsage(code: string): void {
    const list = this.getCoupons();
    const idx = list.findIndex((c) => c.code.toUpperCase() === code.toUpperCase());
    if (idx > -1) {
      list[idx].usageCount += 1;
      this.set(KEYS.COUPONS, list);
    }
  },

  // --- TESTIMONIALS ---
  getTestimonials(): Testimonial[] {
    return this.get<Testimonial[]>(KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
  },

  saveTestimonial(testimonial: Testimonial): Testimonial {
    const list = this.getTestimonials();
    const idx = list.findIndex((t) => t.id === testimonial.id);
    if (idx > -1) {
      list[idx] = testimonial;
    } else {
      list.push(testimonial);
    }
    this.set(KEYS.TESTIMONIALS, list);
    return testimonial;
  },

  deleteTestimonial(id: string): void {
    const list = this.getTestimonials().filter((t) => t.id !== id);
    this.set(KEYS.TESTIMONIALS, list);
  },

  // --- INSTAGRAM GALLERY ---
  getInstagramTiles(): InstagramTile[] {
    return this.get<InstagramTile[]>(KEYS.INSTAGRAM, DEFAULT_INSTAGRAM);
  },

  saveInstagramTile(tile: InstagramTile): InstagramTile {
    const list = this.getInstagramTiles();
    const idx = list.findIndex((t) => t.id === tile.id);
    if (idx > -1) {
      list[idx] = tile;
    } else {
      list.push(tile);
    }
    this.set(KEYS.INSTAGRAM, list);
    return tile;
  },

  deleteInstagramTile(id: string): void {
    const list = this.getInstagramTiles().filter((t) => t.id !== id);
    this.set(KEYS.INSTAGRAM, list);
  },

  // --- FEATURED REEL ---
  getFeaturedReel(): FeaturedReel {
    return this.get<FeaturedReel>(KEYS.REEL, DEFAULT_REEL);
  },

  saveFeaturedReel(reel: FeaturedReel): FeaturedReel {
    this.set(KEYS.REEL, reel);
    return reel;
  },

  // --- CONTACT MESSAGES ---
  getContactMessages(): ContactMessage[] {
    return this.get<ContactMessage[]>(KEYS.CONTACTS, DEFAULT_CONTACTS);
  },

  saveContactMessage(
    nameOrObj: string | { name: string; email: string; subject?: string; message: string },
    email?: string,
    subject?: string,
    message?: string,
  ): ContactMessage {
    let name: string;
    let msgEmail: string;
    let msgSubject: string;
    let msgBody: string;

    if (typeof nameOrObj === "object") {
      name = nameOrObj.name;
      msgEmail = nameOrObj.email;
      msgSubject = nameOrObj.subject || "Store Inquiry";
      msgBody = nameOrObj.message;
    } else {
      name = nameOrObj;
      msgEmail = email || "";
      msgSubject = subject || "Store Inquiry";
      msgBody = message || "";
    }

    const list = this.getContactMessages();
    const newMsg: ContactMessage = {
      id: `msg-${Date.now()}`,
      name,
      email: msgEmail,
      subject: msgSubject,
      message: msgBody,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    list.unshift(newMsg);
    this.set(KEYS.CONTACTS, list);
    return newMsg;
  },

  replyToMessage(id: string, replyText: string): ContactMessage | null {
    const list = this.getContactMessages();
    const idx = list.findIndex((m) => m.id === id);
    if (idx === -1) return null;

    list[idx].isRead = true;
    list[idx].replyText = replyText;
    list[idx].repliedAt = new Date().toISOString();

    this.set(KEYS.CONTACTS, list);
    return list[idx];
  },

  markMessageAsRead(id: string): void {
    const list = this.getContactMessages();
    const idx = list.findIndex((m) => m.id === id);
    if (idx > -1) {
      list[idx].isRead = true;
      this.set(KEYS.CONTACTS, list);
    }
  },

  // --- NEWSLETTER SUBSCRIBERS ---
  getNewsletterSubscribers(): NewsletterSubscriber[] {
    return this.get<NewsletterSubscriber[]>(KEYS.SUBSCRIBERS, DEFAULT_SUBSCRIBERS);
  },

  subscribeNewsletter(email: string, source: string = "footer"): boolean {
    const list = this.getNewsletterSubscribers();
    const exists = list.some((s) => s.email.toLowerCase() === email.toLowerCase());
    if (exists) return false;

    list.unshift({
      email,
      createdAt: new Date().toISOString(),
      source,
    });
    this.set(KEYS.SUBSCRIBERS, list);
    return true;
  },

  saveNewsletterSubscriber(email: string, source: string = "footer"): boolean {
    return this.subscribeNewsletter(email, source);
  },

  // --- HOMEPAGE MEDIA ---
  getHomepageMedia(): HomepageMedia {
    return this.get<HomepageMedia>(KEYS.HOMEPAGE_MEDIA, DEFAULT_HOMEPAGE_MEDIA);
  },

  saveHomepageMedia(media: HomepageMedia): HomepageMedia {
    this.set(KEYS.HOMEPAGE_MEDIA, media);
    return media;
  },

  // --- FEATURED VIDEOS ---
  getFeaturedVideos(): FeaturedVideo[] {
    return this.get<FeaturedVideo[]>(KEYS.VIDEOS, DEFAULT_VIDEOS);
  },

  saveFeaturedVideo(video: FeaturedVideo): FeaturedVideo {
    const list = this.getFeaturedVideos();
    const idx = list.findIndex((v) => v.id === video.id);
    if (idx > -1) {
      list[idx] = video;
    } else {
      list.push(video);
    }
    this.set(KEYS.VIDEOS, list);
    return video;
  },

  deleteFeaturedVideo(id: string): void {
    const list = this.getFeaturedVideos().filter((v) => v.id !== id);
    this.set(KEYS.VIDEOS, list);
  },

  // --- INSTAGRAM CONFIG ---
  getInstagramConfig(): InstagramConfig {
    return this.get<InstagramConfig>(KEYS.INSTAGRAM_CONFIG, DEFAULT_INSTAGRAM_CONFIG);
  },

  saveInstagramConfig(config: InstagramConfig): InstagramConfig {
    this.set(KEYS.INSTAGRAM_CONFIG, config);
    return config;
  },

  // --- ROLE PERMISSIONS ---
  getUsers(): UserProfile[] {
    return this.get<UserProfile[]>(KEYS.USERS, DEFAULT_USERS);
  },

  updateUserRole(id: string, role: "customer" | "admin"): UserProfile | null {
    const list = this.getUsers();
    const idx = list.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    list[idx].role = role;
    this.set(KEYS.USERS, list);
    return list[idx];
  },

  // --- HOMEPAGE SECTION VISIBILITY ---
  getSectionVisibility(): HomepageSectionVisibility {
    const saved = this.get<HomepageSectionVisibility>(
      KEYS.SECTION_VISIBILITY,
      DEFAULT_SECTION_VISIBILITY,
    );
    return { ...DEFAULT_SECTION_VISIBILITY, ...(saved || {}) };
  },

  saveSectionVisibility(visibility: HomepageSectionVisibility): HomepageSectionVisibility {
    this.set(KEYS.SECTION_VISIBILITY, visibility);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("root-visibility-change", { detail: visibility }));
    }
    return visibility;
  },

  // --- CONTACT SETTINGS ---
  getContactSettings(): ContactSettings {
    return this.get<ContactSettings>(KEYS.CONTACT_SETTINGS, DEFAULT_CONTACT_SETTINGS);
  },

  saveContactSettings(settings: ContactSettings): ContactSettings {
    this.set(KEYS.CONTACT_SETTINGS, settings);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("root-settings-change", { detail: settings }));
    }
    return settings;
  },

  toggleSectionVisibility(sectionKey: keyof HomepageSectionVisibility): HomepageSectionVisibility {
    const current = this.getSectionVisibility();
    const updated = {
      ...current,
      [sectionKey]: !current[sectionKey],
    };
    return this.saveSectionVisibility(updated);
  },

  setAllSectionsVisibility(isVisible: boolean): HomepageSectionVisibility {
    const updated: HomepageSectionVisibility = {
      hero: isVisible,
      marquee: isVisible,
      story: isVisible,
      featured: isVisible,
      ingredients: isVisible,
      whyRoot: isVisible,
      howToUse: isVisible,
      film: isVisible,
      videos: isVisible,
      testimonials: isVisible,
      sustainability: isVisible,
      instagram: isVisible,
      newsletter: isVisible,
    };
    return this.saveSectionVisibility(updated);
  },

  resetSectionVisibility(): HomepageSectionVisibility {
    return this.saveSectionVisibility(DEFAULT_SECTION_VISIBILITY);
  },
};
