import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useWishlist } from "@/store/shop";
import { supabase, isConfigured } from "@/lib/supabase";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let wishlistColumnSupported = true;

export function useWishlistSync() {
  const { user } = useAuth();
  const items = useWishlist((s) => s.items);
  const setItems = useWishlist((s) => s.setItems);

  // Track last seen user state
  const lastUserRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    // If auth state is still loading, wait
    if (lastUserRef.current === undefined) {
      if (user !== null) {
        lastUserRef.current = user.id;
      } else {
        lastUserRef.current = null;
      }

      // Load initial state: if logged in, load logged in wishlist
      if (user) {
        const userWishlistKey = `root-wishlist-${user.id}`;
        const userSaved = localStorage.getItem(userWishlistKey);
        if (userSaved) {
          try {
            setItems(JSON.parse(userSaved));
          } catch (e) {
            console.error("Failed to parse user wishlist", e);
          }
        }
      }
      return;
    }

    const prevUser = lastUserRef.current;
    const currentUser = user ? user.id : null;

    if (prevUser !== currentUser) {
      // Auth state changed!
      if (currentUser) {
        // User LOGGED IN
        const guestItems = [...items];
        const userWishlistKey = `root-wishlist-${currentUser}`;
        const userSaved = localStorage.getItem(userWishlistKey);
        let userItems: string[] = [];

        if (userSaved) {
          try {
            userItems = JSON.parse(userSaved);
          } catch (e) {
            console.error("Failed to parse user wishlist", e);
          }
        }

        // Hydrate wishlist from Supabase profiles.wishlist cleanly across devices
        fetchSupabaseWishlist(currentUser).then((remoteWishlist) => {
          const base = remoteWishlist && remoteWishlist.length > 0 ? remoteWishlist : userItems;
          const merged = Array.from(new Set([...base, ...guestItems])).filter(Boolean);
          setItems(merged);
          localStorage.setItem(userWishlistKey, JSON.stringify(merged));
          syncWithSupabase(currentUser, merged);
        });

        // Clear guest wishlist state from localStorage so next logout is clean
        localStorage.setItem("root-wishlist-guest", "[]");
      } else {
        // User LOGGED OUT
        if (prevUser) {
          // Save the previous user's wishlist
          localStorage.setItem(`root-wishlist-${prevUser}`, JSON.stringify(items));
        }
        // Revert active wishlist items to guest wishlist (which was cleared, or load what is currently in root-wishlist-guest)
        const guestSaved = localStorage.getItem("root-wishlist-guest");
        let guestItems: string[] = [];
        if (guestSaved) {
          try {
            guestItems = JSON.parse(guestSaved);
          } catch (e) {
            console.error("Failed to parse guest wishlist", e);
          }
        }
        setItems(guestItems);
      }

      lastUserRef.current = currentUser;
    } else {
      // Same user (either guest or logged in)
      if (currentUser) {
        // Logged in user: save change to persistent user wishlist
        localStorage.setItem(`root-wishlist-${currentUser}`, JSON.stringify(items));
        syncWithSupabase(currentUser, items);
      } else {
        // Guest user: save change to guest wishlist cache so we can restore on logout
        localStorage.setItem("root-wishlist-guest", JSON.stringify(items));
      }
    }
  }, [user, items, setItems]);
}

async function fetchSupabaseWishlist(userId: string): Promise<string[] | null> {
  if (!isConfigured || !wishlistColumnSupported || !UUID_RE.test(userId)) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("wishlist")
      .eq("id", userId)
      .maybeSingle();
    if (error) {
      if (error.message?.includes("wishlist")) wishlistColumnSupported = false;
      return null;
    }
    const raw = (data as Record<string, unknown> | null)?.wishlist;
    if (!Array.isArray(raw)) return null;
    return raw.filter((slug): slug is string => typeof slug === "string" && slug.length > 0);
  } catch {
    return null;
  }
}

async function syncWithSupabase(userId: string, items: string[]) {
  if (!isConfigured || !wishlistColumnSupported || !UUID_RE.test(userId)) return;
  try {
    const { error } = await supabase
      .from("profiles")
      .update({
        wishlist: items,
      } as unknown as Record<string, unknown>)
      .eq("id", userId);
    if (error && error.message?.includes("wishlist")) {
      wishlistColumnSupported = false;
    }
  } catch (err) {
    console.warn("[Wishlist Sync] Supabase profiles.wishlist sync not available:", err);
  }
}
