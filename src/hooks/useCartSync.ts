import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/store/shop";
import { supabase, isConfigured } from "@/lib/supabase";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let cartColumnSupported = true;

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

        // Hydrate cart from Supabase profiles.cart cleanly on login across devices
        fetchSupabaseCart(currentUser).then((remoteItems) => {
          const base = remoteItems && remoteItems.length > 0 ? remoteItems : userItems;
          const merged = [...base];
          guestItems.forEach((g) => {
            if (!g?.slug) return;
            const existing = merged.find((u) => u.slug === g.slug);
            if (existing) {
              existing.qty += Number(g.qty || 1);
            } else {
              merged.push({ slug: g.slug, qty: Number(g.qty || 1) });
            }
          });
          setItems(merged);
          localStorage.setItem(userCartKey, JSON.stringify(merged));
          syncWithSupabase(currentUser, merged);
        });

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

async function fetchSupabaseCart(userId: string): Promise<{ slug: string; qty: number }[] | null> {
  if (!isConfigured || !cartColumnSupported || !UUID_RE.test(userId)) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("cart")
      .eq("id", userId)
      .maybeSingle();
    if (error) {
      if (error.message?.includes("cart")) cartColumnSupported = false;
      return null;
    }
    const raw = (data as Record<string, unknown> | null)?.cart;
    if (!Array.isArray(raw)) return null;
    return raw.filter((item): item is { slug: string; qty: number } =>
      Boolean(item && typeof item === "object" && typeof (item as { slug?: unknown }).slug === "string"),
    );
  } catch {
    return null;
  }
}

async function syncWithSupabase(userId: string, items: { slug: string; qty: number }[]) {
  if (!isConfigured || !cartColumnSupported || !UUID_RE.test(userId)) return;
  try {
    const { error } = await supabase
      .from("profiles")
      .update({
        cart: items,
      } as unknown as Record<string, unknown>)
      .eq("id", userId);
    if (error && error.message?.includes("cart")) {
      cartColumnSupported = false;
    }
  } catch (err) {
    console.warn("[Cart Sync] Supabase profiles.cart sync not available:", err);
  }
}
