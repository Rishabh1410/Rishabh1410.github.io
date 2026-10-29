import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/store/shop";
import { supabase } from "@/lib/supabase";

export function useCartSync() {
  const { user } = useAuth();
  const items = useCart((s) => s.items);
  const setItems = useCart((s) => s.setItems);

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

      // Load initial state: if logged in, load logged in cart
      if (user) {
        const userCartKey = `root-cart-${user.id}`;
        const userSaved = localStorage.getItem(userCartKey);
        if (userSaved) {
          try {
            setItems(JSON.parse(userSaved));
          } catch (e) {
            console.error("Failed to parse user cart", e);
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
        const userCartKey = `root-cart-${currentUser}`;
        const userSaved = localStorage.getItem(userCartKey);
        let userItems: typeof items = [];

        if (userSaved) {
          try {
            userItems = JSON.parse(userSaved);
          } catch (e) {
            console.error("Failed to parse user cart", e);
          }
        }

        // Merge guest cart items into user's logged-in cart
        const merged = [...userItems];
        guestItems.forEach((g) => {
          const existing = merged.find((u) => u.slug === g.slug);
          if (existing) {
            existing.qty += g.qty;
          } else {
            merged.push(g);
          }
        });

        // Set store's current active items to merged
        setItems(merged);

        // Save back to user's persistent cart
        localStorage.setItem(userCartKey, JSON.stringify(merged));

        // Try to sync with Supabase profiles under "cart" if possible
        syncWithSupabase(currentUser, merged);

        // Clear guest cart state from localStorage so next logout is clean
        localStorage.setItem("root-cart-guest", "[]");
      } else {
        // User LOGGED OUT
        if (prevUser) {
          // Save the previous user's cart
          localStorage.setItem(`root-cart-${prevUser}`, JSON.stringify(items));
        }
        // Revert active cart items to guest cart (which was cleared, or load what is currently in root-cart-guest)
        const guestSaved = localStorage.getItem("root-cart-guest");
        let guestItems: typeof items = [];
        if (guestSaved) {
          try {
            guestItems = JSON.parse(guestSaved);
          } catch (e) {
            console.error("Failed to parse guest cart", e);
          }
        }
        setItems(guestItems);
      }

      lastUserRef.current = currentUser;
    } else {
      // Same user (either guest or logged in)
      if (currentUser) {
        // Logged in user: save change to persistent user cart
        localStorage.setItem(`root-cart-${currentUser}`, JSON.stringify(items));
        syncWithSupabase(currentUser, items);
      } else {
        // Guest user: save change to guest cart cache so we can restore on logout
        localStorage.setItem("root-cart-guest", JSON.stringify(items));
      }
    }
  }, [user, items, setItems]);
}

async function syncWithSupabase(userId: string, items: { slug: string; qty: number }[]) {
  try {
    // Safe update on profiles table if the profiles table has a cart column.
    // Wrap in try-catch so it works even if the Supabase column doesn't exist yet.
    await supabase
      .from("profiles")
      .update({
        cart: items,
      } as unknown as Record<string, unknown>)
      .eq("id", userId);
  } catch (err) {
    console.warn("[Cart Sync] Supabase profiles.cart sync not available:", err);
  }
}
