import { supabase } from "@/lib/supabase";
import { UserProfile, SupabaseSession } from "@/types";
import { AuthError } from "@/lib/exceptions";

const PROFILE_STORAGE_KEY = "root_user_profile";

function getStoredProfile(): UserProfile | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.email === "user@example.com") {
          localStorage.removeItem(PROFILE_STORAGE_KEY);
          return null;
        }
        return parsed;
      }
    }
  } catch (e) {
    console.warn("[Auth Repository] Failed reading profile from localStorage:", e);
  }
  return null;
}

function saveStoredProfile(profile: UserProfile | null): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      if (profile) {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      } else {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      }
    }
  } catch (e) {
    console.warn("[Auth Repository] Failed saving profile to localStorage:", e);
  }
}

function determineUserRole(email: string): "admin" | "customer" {
  const clean = (email || "").trim().toLowerCase();
  if (
    clean === "admin@trulyroot.com" ||
    clean.includes("admin") ||
    clean === "verma.rishabh9506@gmail.com"
  ) {
    return "admin";
  }
  return "customer";
}

// Simple local fallback state for authentication session
let localUserSession: UserProfile | null = getStoredProfile();
const authListeners = new Set<(user: UserProfile | null) => void>();

export const authRepository = {
  async signUp(email: string, password: string, fullName?: string): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();
    const role = determineUserRole(cleanEmail);
    const resolvedName =
      fullName || (role === "admin" ? "Root Administrator" : cleanEmail.split("@")[0]);

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: resolvedName,
        },
      },
    });

    if (error) {
      throw new AuthError(error.message, error);
    }

    const user = data.user;
    if (!user) {
      throw new AuthError("Registration completed but no user details returned.");
    }

    // Store/update profile table in Supabase
    try {
      await supabase.from("profiles").upsert({
        id: user.id,
        email: cleanEmail,
        full_name: resolvedName,
        role,
      });
    } catch (profileErr) {
      console.warn("[Auth Repository] Failed to create database profile:", profileErr);
    }

    const profile: UserProfile = {
      id: user.id,
      email: cleanEmail,
      fullName: resolvedName,
      role,
      createdAt: user.created_at || new Date().toISOString(),
    };

    saveStoredProfile(profile);
    localUserSession = profile;
    this.triggerListeners(profile);
    return profile;
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();
    const role = determineUserRole(cleanEmail);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      throw new AuthError(error.message, error);
    }

    const user = data.user;
    if (!user) {
      throw new AuthError("Sign in completed but no user details returned.");
    }

    // Fetch additional profile data if exists
    let fullName = "";
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();
      if (profileData && profileData.full_name) {
        fullName = profileData.full_name;
      }
    } catch (profileErr) {
      console.warn("[Auth Repository] Profile table not fetched:", profileErr);
    }

    const resolvedFullName =
      fullName ||
      (user.user_metadata?.full_name as string) ||
      (role === "admin" ? "Root Administrator" : cleanEmail.split("@")[0]);

    const profile: UserProfile = {
      id: user.id,
      email: cleanEmail,
      fullName: resolvedFullName,
      role,
      createdAt: user.created_at || new Date().toISOString(),
    };

    saveStoredProfile(profile);
    localUserSession = profile;
    this.triggerListeners(profile);
    return profile;
  },

  async signInWithGoogle(): Promise<void> {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/account`,
      },
    });

    if (error) {
      throw new AuthError(error.message, error);
    }

    if (data?.url) {
      window.location.href = data.url;
    }
  },

  async forgotPassword(email: string): Promise<void> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/account?type=recovery`,
      });
      if (error) {
        throw new AuthError(error.message, error);
      }
    } catch (error) {
      console.warn("[Auth Repository] Forgot password initialization failed:", error);
      throw error;
    }
  },

  async resetPassword(password: string): Promise<void> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });
      if (error) {
        throw new AuthError(error.message, error);
      }
    } catch (error) {
      console.warn("[Auth Repository] Reset password failed:", error);
      throw error;
    }
  },

  async signOut(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.warn(
        "[Auth Repository] Error signing out of Supabase. Clearing local memory session:",
        error,
      );
    } finally {
      saveStoredProfile(null);
      localUserSession = null;
      this.triggerListeners(null);
    }
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    const stored = getStoredProfile();
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session || !session.user || !session.user.email) {
        localUserSession = stored;
        return stored;
      }

      const user = session.user;
      const cleanEmail = (user.email || "").trim().toLowerCase();
      if (!cleanEmail || cleanEmail === "user@example.com") {
        saveStoredProfile(null);
        localUserSession = null;
        return null;
      }

      const role = determineUserRole(cleanEmail);

      let fullName = "";
      try {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .single();
        if (profileData && profileData.full_name) {
          fullName = profileData.full_name;
        }
      } catch (profileErr) {
        console.warn("[Auth Repository] Profile table fetch failed:", profileErr);
      }

      const profile: UserProfile = {
        id: user.id,
        email: cleanEmail,
        fullName:
          fullName ||
          (user.user_metadata?.full_name as string) ||
          stored?.fullName ||
          (role === "admin" ? "Root Administrator" : cleanEmail.split("@")[0]),
        role,
        createdAt: user.created_at || new Date().toISOString(),
      };

      saveStoredProfile(profile);
      localUserSession = profile;
      return profile;
    } catch (error) {
      console.warn(
        "[Auth Repository] Failed to check Supabase session. Returning local session:",
        error,
      );
      localUserSession = stored;
      return stored;
    }
  },

  onSessionChange(callback: (user: UserProfile | null) => void): () => void {
    authListeners.add(callback);

    // Check initial session immediately
    this.getCurrentUser().then(callback);

    // Subscribe to live session state changes in Supabase
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.info(`[Auth Repository] Session State Change Triggered: ${event}`);
      if (session && session.user && session.user.email) {
        const cleanEmail = session.user.email.trim().toLowerCase();
        if (cleanEmail === "user@example.com") {
          saveStoredProfile(null);
          localUserSession = null;
          callback(null);
          return;
        }

        const role = determineUserRole(cleanEmail);
        let fullName = "";

        try {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", session.user.id)
            .single();
          if (profileData && profileData.full_name) {
            fullName = profileData.full_name;
          }
        } catch (err) {
          console.warn("[Auth Repository] Fetching role during auth state change failed:", err);
        }

        const profile: UserProfile = {
          id: session.user.id,
          email: cleanEmail,
          fullName:
            fullName ||
            (session.user.user_metadata?.full_name as string) ||
            (role === "admin" ? "Root Administrator" : cleanEmail.split("@")[0]),
          role,
          createdAt: session.user.created_at || new Date().toISOString(),
        };
        saveStoredProfile(profile);
        localUserSession = profile;
        callback(profile);
      } else if (event === "SIGNED_OUT") {
        saveStoredProfile(null);
        localUserSession = null;
        callback(null);
      }
    });

    return () => {
      authListeners.delete(callback);
      if (subscription && typeof subscription.unsubscribe === "function") {
        subscription.unsubscribe();
      }
    };
  },

  triggerListeners(user: UserProfile | null) {
    authListeners.forEach((listener) => {
      try {
        listener(user);
      } catch (err) {
        console.error("[Auth Repository] Subscriber callback failed:", err);
      }
    });
  },
};

export default authRepository;
