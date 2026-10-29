import { supabase } from "@/lib/supabase";
import { Order, OrderItem } from "@/types";
import { DatabaseError } from "@/lib/exceptions";

interface DbOrderItem {
  id: string;
  order_id: string;
  product_slug: string;
  qty: number;
  price: number;
}

interface DbOrder {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  address: string;
  city: string;
  postal_code: string;
  phone: string;
  total_amount: number;
  status:
    | "pending"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "return_requested"
    | "returned"
    | "refunded";
  created_at: string;
  order_items?: DbOrderItem[];
}

// Helpers for localStorage fallback persistence
const getLocalOrders = (): Order[] => {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem("root-orders");
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error("Failed to parse orders from localStorage", e);
    return [];
  }
};

const saveLocalOrders = (orders: Order[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("root-orders", JSON.stringify(orders));
  } catch (e) {
    console.error("Failed to save orders to localStorage", e);
  }
};

export const orderRepository = {
  async createOrder(
    order: Omit<Order, "id" | "createdAt" | "status">,
    items: OrderItem[],
  ): Promise<Order> {
    const orderId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const status = "pending" as const;

    // Create tracking details and timeline
    const trackingNumber = "RT" + Math.floor(100000000 + Math.random() * 900000000) + "IN";
    const carrier = "Delhivery Safe Skincare Division";
    const trackingTimeline = [
      {
        status: "Ordered",
        date: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        description: "Formulation order placed and confirmed.",
      },
    ];

    const newOrder: Order = {
      ...order,
      id: orderId,
      createdAt,
      status,
      trackingNumber,
      carrier,
      trackingTimeline,
      refundStatus: "none",
      items: items.map((item) => ({ ...item, orderId })),
    };

    // Save to local storage cache immediately so user always sees it
    const local = getLocalOrders();
    local.unshift(newOrder);
    saveLocalOrders(local);

    try {
      // 1. Try to insert order record into Supabase
      const { data: dbOrder, error: orderError } = await supabase
        .from("orders")
        .insert({
          id: orderId,
          user_id: order.userId || null,
          email: order.email,
          full_name: order.fullName,
          address: order.address,
          city: order.city,
          postal_code: order.postalCode,
          phone: order.phone,
          total_amount: order.totalAmount,
          status,
          created_at: createdAt,
        })
        .select()
        .single();

      if (orderError) {
        // Log but don't fail, we already saved to local storage
        console.warn(
          "[Order Repository] Failed to store order in Supabase table:",
          orderError.message,
        );
      } else {
        // 2. Try to insert order items into Supabase
        const dbItemsToInsert = items.map((item) => ({
          id: crypto.randomUUID(),
          order_id: orderId,
          product_slug: item.productSlug,
          qty: item.qty,
          price: item.price,
        }));

        const { error: itemsError } = await supabase.from("order_items").insert(dbItemsToInsert);
        if (itemsError) {
          console.error("[Order Repository] Failed to store order items in Supabase:", itemsError);
        } else {
          console.info(
            "[Order Repository] Successfully stored order and items in Supabase:",
            orderId,
          );
        }
      }
    } catch (error) {
      console.warn("[Order Repository] Database capture failed. Storing order locally:", error);
    }

    return newOrder;
  },

  async getOrdersByUserId(userId: string | null): Promise<Order[]> {
    const local = getLocalOrders();
    const userLocal = userId ? local.filter((o) => o.userId === userId) : local;

    if (!userId) {
      return userLocal;
    }

    try {
      const { data: dbOrders, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `,
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw new DatabaseError("Failed to fetch user orders from database", error);
      }

      if (dbOrders && dbOrders.length > 0) {
        // Merge Supabase orders with local orders (preserving extended attributes like tracking/refunds)
        const mappedDbOrders: Order[] = (dbOrders as unknown as DbOrder[]).map((o: DbOrder) => {
          const matchingLocal = local.find((l) => l.id === o.id);
          return {
            id: o.id,
            userId: o.user_id,
            email: o.email,
            fullName: o.full_name,
            address: o.address,
            city: o.city,
            postalCode: o.postal_code,
            phone: o.phone,
            totalAmount: o.total_amount,
            status: o.status,
            createdAt: o.created_at,
            // Fallbacks for tracking
            trackingNumber:
              matchingLocal?.trackingNumber ||
              "RT" + Math.floor(100000000 + Math.random() * 900000000) + "IN",
            carrier: matchingLocal?.carrier || "Delhivery Safe Skincare Division",
            trackingTimeline: matchingLocal?.trackingTimeline || [
              {
                status: "Ordered",
                date: new Date(o.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }),
                description: "Formulation order placed and confirmed.",
              },
            ],
            returnReason: matchingLocal?.returnReason,
            returnDetails: matchingLocal?.returnDetails,
            refundStatus: matchingLocal?.refundStatus || "none",
            refundAmount: matchingLocal?.refundAmount,
            items: (o.order_items || []).map((i: DbOrderItem) => ({
              id: i.id,
              orderId: i.order_id,
              productSlug: i.product_slug,
              qty: i.qty,
              price: i.price,
            })),
          };
        });

        // Add any local-only orders that aren't in Supabase yet
        const dbIds = new Set(mappedDbOrders.map((o) => o.id));
        const localOnly = userLocal.filter((o) => !dbIds.has(o.id));
        const finalOrders = [...mappedDbOrders, ...localOnly];

        // Sync them to local storage to keep them up to date
        saveLocalOrders([...finalOrders, ...local.filter((o) => o.userId !== userId)]);
        return finalOrders;
      }
    } catch (error) {
      console.warn("[Order Repository] Database offline or error. Returning local orders:", error);
    }

    return userLocal;
  },

  async getOrderById(orderId: string): Promise<Order | null> {
    const local = getLocalOrders();
    const foundLocal = local.find((o) => o.id === orderId);

    try {
      const { data: dbOrder, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `,
        )
        .eq("id", orderId)
        .single();

      if (!error && dbOrder) {
        const o = dbOrder as unknown as DbOrder;
        return {
          id: o.id,
          userId: o.user_id,
          email: o.email,
          fullName: o.full_name,
          address: o.address,
          city: o.city,
          postalCode: o.postal_code,
          phone: o.phone,
          totalAmount: o.total_amount,
          status: o.status,
          createdAt: o.created_at,
          // Preserve custom statuses from localStorage
          trackingNumber:
            foundLocal?.trackingNumber ||
            "RT" + Math.floor(100000000 + Math.random() * 900000000) + "IN",
          carrier: foundLocal?.carrier || "Delhivery Safe Skincare Division",
          trackingTimeline: foundLocal?.trackingTimeline || [
            {
              status: "Ordered",
              date: new Date(o.created_at).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
              description: "Formulation order placed and confirmed.",
            },
          ],
          returnReason: foundLocal?.returnReason,
          returnDetails: foundLocal?.returnDetails,
          refundStatus: foundLocal?.refundStatus || "none",
          refundAmount: foundLocal?.refundAmount,
          items: (o.order_items || []).map((i: DbOrderItem) => ({
            id: i.id,
            orderId: i.order_id,
            productSlug: i.product_slug,
            qty: i.qty,
            price: i.price,
          })),
        };
      }
    } catch (e) {
      console.warn("[Order Repository] DB error fetching order, using local storage:", e);
    }

    return foundLocal || null;
  },

  async updateOrder(orderId: string, updates: Partial<Order>): Promise<Order | null> {
    const local = getLocalOrders();
    const index = local.findIndex((o) => o.id === orderId);

    if (index === -1) {
      return null;
    }

    const updatedOrder: Order = {
      ...local[index],
      ...updates,
    };

    local[index] = updatedOrder;
    saveLocalOrders(local);

    try {
      // Also try to update status in Supabase if the table column matches
      if (updates.status) {
        await supabase.from("orders").update({ status: updates.status }).eq("id", orderId);
      }
    } catch (e) {
      console.warn("[Order Repository] DB sync fail during order update:", e);
    }

    return updatedOrder;
  },
};

export default orderRepository;
