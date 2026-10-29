import { createClient, SupabaseClient } from "@supabase/supabase-js";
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
      const isAdmin = cleanEmail === "admin@trulyroot.com" || cleanEmail.includes("admin");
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
      const isAdmin = cleanEmail === "admin@trulyroot.com" || cleanEmail.includes("admin");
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
      return { data: { provider, url: `${window.location.origin}/account` }, error: null };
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
      order: () => chain,
      single: () => {
        const session = getStoredMockSession();
        if (table === "profiles" && session?.user) {
          const userEmail = session.user.email || "";
          const isAdmin =
            userEmail.toLowerCase() === "admin@trulyroot.com" ||
            userEmail.toLowerCase().includes("admin");
          return Promise.resolve({
            data: {
              id: session.user.id,
              email: userEmail,
              full_name:
                session.user.user_metadata?.full_name ||
                (isAdmin ? "Root Administrator" : userEmail.split("@")[0]),
              role: isAdmin ? "admin" : "customer",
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

if (isConfigured) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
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

export const supabase = supabaseClient;
export { isConfigured };
export default supabase;
