import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { ADMIN_EMAIL } from "@/lib/constants";
import { SupabaseSession } from "@/types";

// Safe Environment Variable Retrieval
const supabaseUrl =
  (typeof process !== "undefined" ? process.env?.SUPABASE_URL : undefined) ||
  (import.meta.env?.VITE_SUPABASE_URL as string) ||
  "";

const supabaseAnonKey =
  (typeof process !== "undefined" ? process.env?.SUPABASE_ANON_KEY : undefined) ||
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string) ||
  "";

const isTestEnv =
  typeof process !== "undefined" &&
  (process.env?.NODE_ENV === "test" || Boolean(process.env?.VITEST));

const isConfigured =
  !isTestEnv &&
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl !== "PLACEHOLDER" &&
  supabaseAnonKey !== "PLACEHOLDER" &&
  !supabaseUrl.includes("your-supabase-project") &&
  !supabaseUrl.includes("your-project") &&
  !supabaseUrl.includes("/rest/v1") &&
  supabaseUrl.trim() !== "";

// Fallback Mock Storage Key
const MOCK_STORAGE_KEY = "root_auth_supabase_session";

function getStoredMockSession(): SupabaseSession | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const stored = localStorage.getItem(MOCK_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Purge legacy hardcoded demo placeholder
        if (parsed?.user?.email === "user@example.com") {
          localStorage.removeItem(MOCK_STORAGE_KEY);
          return null;
        }
        return parsed;
      }
    }
  } catch (e) {
    console.warn("[Supabase Mock] Could not read stored session:", e);
  }
  return null;
}

function saveStoredMockSession(session: SupabaseSession | null): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      if (session) {
        localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(MOCK_STORAGE_KEY);
      }
    }
  } catch (e) {
    console.warn("[Supabase Mock] Could not save stored session:", e);
  }
}

const mockAuthListeners = new Set<(event: string, session: SupabaseSession | null) => void>();

function notifyMockAuthListeners(event: string, session: SupabaseSession | null) {
  mockAuthListeners.forEach((listener) => {
    try {
      listener(event, session);
    } catch (err) {
      console.error("[Supabase Mock] Listener notification error:", err);
    }
  });
}

// Simple Mock Client for Graceful Error Prevention & Local Development
const mockSupabase = {
  auth: {
    signUp: async ({
      email,
      options,
    }: {
      email: string;
      password?: string;
      options?: { data?: { full_name?: string } };
    }) => {
      console.warn("[Supabase Mock] signUp called for email:", email);
      const cleanEmail = (email || "").trim().toLowerCase();
      const isAdmin = cleanEmail === ADMIN_EMAIL;
      const fullName =
        options?.data?.full_name || (isAdmin ? "Root Administrator" : cleanEmail.split("@")[0]);

      const user = {
        id: `mock-usr-${Date.now()}`,
        email: cleanEmail,
        user_metadata: { full_name: fullName },
        role: isAdmin ? "admin" : "authenticated",
        aud: "authenticated",
        created_at: new Date().toISOString(),
      };
      const session: SupabaseSession = {
        access_token: `mock-jwt-token-${Date.now()}`,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: `mock-refresh-${Date.now()}`,
        user,
      };
      saveStoredMockSession(session);
      notifyMockAuthListeners("SIGNED_IN", session);
      return { data: { user, session }, error: null };
    },
    signInWithPassword: async ({ email }: { email: string; password?: string }) => {
      console.warn("[Supabase Mock] signInWithPassword called for email:", email);
      const cleanEmail = (email || "").trim().toLowerCase();
      const isAdmin = cleanEmail === ADMIN_EMAIL;
      const existing = getStoredMockSession();
      const isSameUser = existing?.user?.email?.toLowerCase() === cleanEmail;
      const fullName =
        isSameUser && existing?.user?.user_metadata?.full_name
          ? existing.user.user_metadata.full_name
          : isAdmin
            ? "Root Administrator"
            : cleanEmail.split("@")[0];

      const user = {
        id: isSameUser && existing?.user?.id ? existing.user.id : "simulated-user-id",
        email: cleanEmail,
        user_metadata: { full_name: fullName },
        role: isAdmin ? "admin" : "authenticated",
        aud: "authenticated",
        created_at:
          isSameUser && existing?.user?.created_at
            ? existing.user.created_at
            : new Date().toISOString(),
      };
      const session: SupabaseSession = {
        access_token: `mock-jwt-token-${Date.now()}`,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: `mock-refresh-${Date.now()}`,
        user,
      };
      saveStoredMockSession(session);
      notifyMockAuthListeners("SIGNED_IN", session);
      return { data: { user, session }, error: null };
    },
    signInWithOAuth: async ({ provider, options }: { provider: string; options?: unknown }) => {
      console.warn(
        "[Supabase Mock] signInWithOAuth called for provider:",
        provider,
        "with options:",
        options,
      );
      const email = "google.user@gmail.com";
      const user = {
        id: "google-simulated-id",
        email,
        user_metadata: { full_name: "Google Authenticated User" },
        role: "authenticated",
        aud: "authenticated",
        created_at: new Date().toISOString(),
      };
      const session: SupabaseSession = {
        access_token: `mock-oauth-token-${Date.now()}`,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: `mock-refresh-${Date.now()}`,
        user,
      };
      saveStoredMockSession(session);
      notifyMockAuthListeners("SIGNED_IN", session);
      return { data: { provider, url: undefined }, error: null };
    },
    resetPasswordForEmail: async (email: string, options?: { redirectTo?: string }) => {
      console.warn(
        "[Supabase Mock] resetPasswordForEmail called for email:",
        email,
        "with options:",
        options,
      );
      return { data: {}, error: null };
    },
    updateUser: async (attributes: { password?: string; data?: unknown }) => {
      console.warn("[Supabase Mock] updateUser called with attributes:", attributes);
      const session = getStoredMockSession();
      if (session) {
        return { data: { user: session.user }, error: null };
      }
      return { data: { user: null }, error: null };
    },
    signOut: async () => {
      console.warn("[Supabase Mock] signOut called");
      saveStoredMockSession(null);
      notifyMockAuthListeners("SIGNED_OUT", null);
      return { error: null };
    },
    getSession: async () => {
      const session = getStoredMockSession();
      return { data: { session }, error: null };
    },
    onAuthStateChange: (callback: (event: string, session: SupabaseSession | null) => void) => {
      mockAuthListeners.add(callback);
      const current = getStoredMockSession();
      if (current) {
        setTimeout(() => callback("SIGNED_IN", current), 0);
      } else {
        setTimeout(() => callback("INITIAL_SESSION", null), 0);
      }
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              mockAuthListeners.delete(callback);
            },
          },
        },
      };
    },
  },
  from: (table: string) => {
    console.warn(`[Supabase Mock] Accessing table: "${table}"`);
    const chain = {
      select: () => chain,
      insert: (data: unknown) => {
        console.warn(`[Supabase Mock] Inserting data into "${table}":`, data);
        const arrayData = Array.isArray(data) ? data : [data];
        const singleData = Array.isArray(data) ? data[0] : data;
        const subChain = {
          ...chain,
          select: () => ({
            single: () => Promise.resolve({ data: singleData, error: null }),
            then: (onfulfilled: (res: { data: unknown[]; error: null }) => unknown) =>
              Promise.resolve(onfulfilled({ data: arrayData, error: null })),
          }),
          then: (onfulfilled: (res: { data: unknown; error: null }) => unknown) =>
            Promise.resolve(onfulfilled({ data, error: null })),
        };
        return subChain;
      },
      upsert: (data: unknown) => {
        console.warn(`[Supabase Mock] Upserting data into "${table}":`, data);
        const arrayData = Array.isArray(data) ? data : [data];
        const singleData = Array.isArray(data) ? data[0] : data;
        const subChain = {
          ...chain,
          select: () => ({
            single: () => Promise.resolve({ data: singleData, error: null }),
            then: (onfulfilled: (res: { data: unknown[]; error: null }) => unknown) =>
              Promise.resolve(onfulfilled({ data: arrayData, error: null })),
          }),
          then: (onfulfilled: (res: { data: unknown; error: null }) => unknown) =>
            Promise.resolve(onfulfilled({ data, error: null })),
        };
        return subChain;
      },
      update: (data: unknown) => {
        console.warn(`[Supabase Mock] Updating data in "${table}":`, data);
        const arrayData = Array.isArray(data) ? data : [data];
        const singleData = Array.isArray(data) ? data[0] : data;
        const subChain = {
          ...chain,
          select: () => ({
            single: () => Promise.resolve({ data: singleData, error: null }),
            then: (onfulfilled: (res: { data: unknown[]; error: null }) => unknown) =>
              Promise.resolve(onfulfilled({ data: arrayData, error: null })),
          }),
          then: (onfulfilled: (res: { data: unknown; error: null }) => unknown) =>
            Promise.resolve(onfulfilled({ data, error: null })),
        };
        return subChain;
      },
      delete: () => chain,
      eq: () => chain,
      ilike: () => chain,
      is: () => chain,
      order: () => chain,
      maybeSingle: () => chain.single(),
      single: () => {
        const session = getStoredMockSession();
        if (table === "profiles" && session?.user) {
          const userEmail = session.user.email || "";
          const isAdmin = userEmail.toLowerCase() === ADMIN_EMAIL;
          return Promise.resolve({
            data: {
              id: session.user.id,
              email: userEmail,
              full_name:
                session.user.user_metadata?.full_name ||
                (isAdmin ? "Root Administrator" : userEmail.split("@")[0]),
              role: isAdmin ? "admin" : "customer",
              created_at: session.user.created_at || new Date().toISOString(),
            },
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      },
      then: (onfulfilled: (res: { data: unknown[]; error: null }) => unknown) => {
        const mockData = table === "products" ? [] : [];
        return Promise.resolve(onfulfilled({ data: mockData, error: null }));
      },
    };
    return chain;
  },
  rpc: async (fnName: string, params?: Record<string, unknown>) => {
    console.warn(`[Supabase Mock] Calling RPC "${fnName}" with params:`, params);
    return { data: null, error: null };
  },
  storage: {
    from: (bucket: string) => {
      console.warn(`[Supabase Mock] Accessing storage bucket: "${bucket}"`);
      return {
        upload: async (path: string, file: unknown) => {
          console.warn(`[Supabase Mock] Uploading file to path "${path}"`);
          return { data: { path }, error: null };
        },
        getPublicUrl: (path: string) => {
          console.warn(`[Supabase Mock] Getting public URL for "${path}"`);
          return {
            data: {
              publicUrl: `https://mock-supabase.co/storage/v1/object/public/${bucket}/${path}`,
            },
          };
        },
      };
    },
  },
};

// Live or Mock Client selection
let supabaseClient: SupabaseClient | typeof mockSupabase;

const GLOBAL_SUPABASE_KEY = "__root_supabase_client__";

if (isConfigured) {
  try {
    const isBrowser = typeof window !== "undefined";
    const g = globalThis as Record<string, unknown>;
    if (isBrowser && g[GLOBAL_SUPABASE_KEY]) {
      supabaseClient = g[GLOBAL_SUPABASE_KEY] as SupabaseClient;
    } else {
      supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          detectSessionInUrl: isBrowser,
          persistSession: isBrowser,
          autoRefreshToken: isBrowser,
        },
      });
      if (isBrowser) {
        g[GLOBAL_SUPABASE_KEY] = supabaseClient;
      }
    }
  } catch (error) {
    console.error("Failed to initialize Live Supabase client. Falling back to mock client.", error);
    supabaseClient = mockSupabase;
  }
} else {
  console.warn(
    "Supabase credentials (SUPABASE_URL, SUPABASE_ANON_KEY) are missing or set as placeholders. Using Mock Supabase Client.",
  );
  supabaseClient = mockSupabase;
}

export const MEDIA_BUCKET = "root-media";
const MAX_MEDIA_UPLOAD_BYTES = 48 * 1024 * 1024; // Supabase free tier caps objects at 50 MB

/**
 * Upload an image or short (<48MB) MP4/WebM video asset to Supabase Storage bucket `root-media`.
 * Returns the public URL when successful, or `null` if unconfigured/unavailable/oversized.
 */
export async function uploadMediaToStorage(
  file: File | null | undefined,
  folder = "products",
): Promise<string | null> {
  if (!file || !isConfigured || typeof window === "undefined") return null;
  if (file.size <= 0 || file.size > MAX_MEDIA_UPLOAD_BYTES) return null;
  try {
    const safeExt = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8);
    const baseName = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 40);
    const objectPath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${baseName || "asset"}.${safeExt || "jpg"}`;

    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

    if (error || !data?.path) {
      return null;
    }

    const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(data.path);
    return pub?.publicUrl || null;
  } catch {
    return null;
  }
}

export const supabase = supabaseClient;
export { isConfigured };
export default supabase;
