import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { shopService } from "@/services/shopService";
import { adminService } from "@/services/adminService";
import { productRepository } from "@/repositories/productRepository";
import { useCart } from "@/store/shop";
import { Reveal } from "@/components/site/Reveal";
import { LinkButton } from "@/components/site/Button";
import { Product, Order, OrderItem } from "@/types";
import { showToast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { buildOrderWhatsappUrl, dispatchServerWhatsappAlert } from "@/lib/whatsapp";
import { dispatchOrderEmailNotification } from "@/lib/orderEmail";
import { CheckoutSuccessView } from "@/components/checkout/CheckoutSuccessView";
import { orderRepository } from "@/repositories/orderRepository";
import { supabase, isConfigured } from "@/lib/supabase";
import { STATES, SHIPPING_RATES, TAX_RATES } from "@/lib/constants";
import { InvoiceItem } from "@/components/orders";
import {
  Banknote,
  ArrowRight,
  ShoppingBag,
  Loader2,
  Tag,
  Check,
  ShieldCheck,
  Smartphone,
  ChevronDown,
} from "lucide-react";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Root" },
      { name: "description", content: "Complete your Root order." },
    ],
  }),
  component: Checkout,
});

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
}

function getSavedAddressesForUser(userId: string): SavedAddress[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`root-saved-addresses-${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistSavedAddressesForUser(userId: string, list: SavedAddress[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`root-saved-addresses-${userId}`, JSON.stringify(list));
  } catch (e) {
    console.warn("Could not save address list:", e);
  }
}

function Checkout() {
  const items = useCart((s) => s.items);
  const couponCode = useCart((s) => s.couponCode);
  const setCouponCode = useCart((s) => s.setCouponCode);
  const shippingMethod = useCart((s) => s.shippingMethod);
  const setShippingMethod = useCart((s) => s.setShippingMethod);
  const clearCart = useCart((s) => s.clear);
  const { user } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  // Checkout Page State (form -> processing -> confirmed)
  const [checkoutStep, setCheckoutStep] = useState<"form" | "processing" | "confirmed">("form");
  const [processingStatus, setProcessingStatus] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedSnapshot, setConfirmedSnapshot] = useState<{
    items: InvoiceItem[];
    subtotal: number;
    discountAmount: number;
    shippingCost: number;
    taxAmount: number;
  } | null>(null);

  // Address Inputs & Selection
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [selectedState, setSelectedState] = useState("MH");
  const [postalCode, setPostalCode] = useState("");

  // Coupon input on Checkout
  const [couponInput, setCouponInput] = useState(couponCode || "");

  // Payment State: COD active now, UPI scheduled for next phase
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "upi">("cod");

  // Post-purchase interactive tools
  const [confirmedWhatsappUrl, setConfirmedWhatsappUrl] = useState<string | null>(null);
  const [whatsappAutoSent, setWhatsappAutoSent] = useState(false);

  // Pre-load products & saved addresses
  useEffect(() => {
    shopService.getProducts().then((data) => {
      setProducts(data);
      setLoading(false);
    });

    const loadUserAddresses = async () => {
      if (!user) {
        setSavedAddresses([]);
        try {
          const cached = localStorage.getItem("root-guest-address");
          if (cached) {
            const parsed = JSON.parse(cached);
            setFullName(parsed.fullName || "");
            setEmail(parsed.email || "");
            setPhone(parsed.phone || "");
            setAddress(parsed.address || "");
            setCity(parsed.city || "");
            setPostalCode(parsed.postalCode || "");
            setSelectedState(parsed.stateCode || "MH");
          }
        } catch (e) {
          console.warn("Could not load guest address cache:", e);
        }
        return;
      }

      setEmail(user.email);
      setFullName(user.fullName || "");

      let list = getSavedAddressesForUser(user.id);
      if (isConfigured) {
        try {
          const { data } = await supabase
            .from("addresses")
            .select("*")
            .eq("user_id", user.id)
            .is("deleted_at", null);
          if (data && data.length > 0) {
            list = (data as Record<string, unknown>[]).map((a, idx: number) => ({
              id: String(a.id || `sb-addr-${idx}`),
              label: a.is_default ? "Default Address" : `Saved Address ${idx + 1}`,
              fullName: user.fullName || user.email.split("@")[0],
              address: String(a.address_line1 || ""),
              city: String(a.city || ""),
              state: String(a.state || "Maharashtra"),
              postalCode: String(a.postal_code || ""),
              phone: String(a.phone || ""),
            }));
            persistSavedAddressesForUser(user.id, list);
          }
        } catch (err) {
          console.warn("[Checkout] Could not fetch Supabase addresses:", err);
        }
      }

      setSavedAddresses(list);
      if (list.length > 0) {
        const addr = list[0];
        setSelectedAddressId(addr.id);
        setFullName(addr.fullName);
        setAddress(addr.address);
        setCity(addr.city);
        setPostalCode(addr.postalCode);
        setPhone(addr.phone);
        const matchedState = STATES.find(
          (s) => s.name === addr.state || s.code === addr.state,
        );
        if (matchedState) setSelectedState(matchedState.code);
      }
    };

    loadUserAddresses();
  }, [user]);

  // Handle Address Selection Changes
  const handleAddressSelect = (id: string) => {
    setSelectedAddressId(id);
    if (id === "custom") {
      setFullName(user?.fullName || "");
      setAddress("");
      setCity("");
      setPostalCode("");
      setPhone("");
    } else {
      const addr = savedAddresses.find((a) => a.id === id);
      if (addr) {
        setFullName(addr.fullName);
        setAddress(addr.address);
        setCity(addr.city);
        setPostalCode(addr.postalCode);
        setPhone(addr.phone);
        const matchedState = STATES.find(
          (s) => s.name === addr.state || s.code === addr.state,
        );
        if (matchedState) setSelectedState(matchedState.code);
      }
    }
  };

  // Math Calculations
  const rows = useMemo(() => {
    return items
      .map((i) => ({ ...i, product: products.find((p) => p.slug === i.slug)! }))
      .filter((r) => r.product);
  }, [items, products]);

  const subtotal = useMemo(() => {
    return rows.reduce((sum, r) => sum + r.product.price * r.qty, 0);
  }, [rows]);

  const activeCoupon = useMemo(() => {
    if (!couponCode || subtotal === 0) return null;
    const res = adminService.validateCoupon(couponCode, subtotal);
    return res.valid && res.coupon ? res.coupon : null;
  }, [couponCode, subtotal]);

  const discountAmount = useMemo(() => {
    if (!activeCoupon || subtotal === 0) return 0;
    if (activeCoupon.type === "percentage") {
      return Math.round(subtotal * (activeCoupon.value / 100));
    }
    if (activeCoupon.type === "flat") {
      return Math.min(activeCoupon.value, subtotal);
    }
    return 0;
  }, [activeCoupon, subtotal]);

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  const shippingCost = useMemo(() => {
    if (subtotal === 0) return 0;
    if (shippingMethod === "express") return SHIPPING_RATES.EXPRESS;
    return discountedSubtotal >= SHIPPING_RATES.FREE_THRESHOLD ? 0 : SHIPPING_RATES.STANDARD;
  }, [subtotal, discountedSubtotal, shippingMethod]);

  const cgstAmount = useMemo(
    () => Math.round((discountedSubtotal * TAX_RATES.GST) / 2),
    [discountedSubtotal],
  );
  const sgstAmount = useMemo(
    () => Math.round((discountedSubtotal * TAX_RATES.GST) / 2),
    [discountedSubtotal],
  );
  const calculatedTax = cgstAmount + sgstAmount;

  const finalTotal = discountedSubtotal + shippingCost + calculatedTax;

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    const validation = adminService.validateCoupon(clean, subtotal);
    if (validation.valid && validation.coupon) {
      setCouponCode(validation.coupon.code);
      showToast.success("Coupon applied", `${validation.coupon.code} discount applied.`);
    } else {
      showToast.error("Invalid coupon", validation.error || "Code is invalid or expired.");
    }
  };

  // Checkout submission handler
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !fullName || !address || !city || !postalCode || !phone) {
      showToast.error("Missing fields", "Please fill in all contact and shipping details.");
      return;
    }

    if (paymentMethod === "upi") {
      showToast.info(
        "UPI Coming Soon",
        "UPI payment integration will be enabled soon. Please choose Cash on Delivery (COD) for now.",
      );
      return;
    }

    // Save guest address cache if guest checkout
    if (!user) {
      try {
        localStorage.setItem(
          "root-guest-address",
          JSON.stringify({
            fullName,
            email,
            phone,
            address,
            city,
            postalCode,
            stateCode: selectedState,
          }),
        );
      } catch (err) {
        console.error("Could not cache guest address", err);
      }
    }

    // Process order immediately without artificial timers so user activation is preserved cleanly
    setCheckoutStep("processing");
    setProcessingStatus("Finalizing your Cash on Delivery order...");
    await completeOrderPlacement();
  };

  const completeOrderPlacement = async () => {
    try {
      const stateName = STATES.find((s) => s.code === selectedState)?.name || selectedState;
      const orderData = {
        userId: user?.id,
        email: email.trim(),
        fullName: fullName.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName,
        postalCode: postalCode.trim(),
        phone: phone.trim(),
        subtotal,
        discountAmount,
        shippingCost,
        taxAmount: calculatedTax,
        couponCode: activeCoupon?.code,
        paymentMethod: "cod" as const,
        paymentStatus: "pending" as const,
        totalAmount: finalTotal,
      };

      const orderItems: OrderItem[] = rows.map((r) => ({
        productSlug: r.slug,
        qty: r.qty,
        price: r.product?.price ?? 0,
      }));

      const snapshotItems: InvoiceItem[] = rows.map((r) => ({
        slug: r.slug,
        name: r.product?.name || r.slug,
        tagline: r.product?.tagline || "",
        size: r.product?.size || "",
        price: r.product?.price ?? 0,
        qty: r.qty,
      }));

      // Store order + items + payment row cleanly in Supabase & local backup
      const finalOrder = await orderRepository.createOrder(orderData, orderItems);

      // Increment coupon usage if applied
      if (activeCoupon) {
        adminService.incrementCouponUsage(activeCoupon.code);
      }

      // Sync phone & address to Supabase for signed-in customer
      if (user) {
        if (isConfigured && phone.trim()) {
          Promise.resolve(
            supabase
              .from("profiles")
              .update({ phone: phone.trim(), full_name: fullName.trim() })
              .eq("id", user.id),
          ).catch(() => {});
        }

        if (selectedAddressId === "custom") {
          const newAddr: SavedAddress = {
            id: `addr-${Date.now()}`,
            label: `${city.trim()} (${postalCode.trim()})`,
            fullName: fullName.trim(),
            address: address.trim(),
            city: city.trim(),
            state: stateName,
            postalCode: postalCode.trim(),
            phone: phone.trim(),
          };
          const updated = [newAddr, ...savedAddresses].slice(0, 4);
          setSavedAddresses(updated);
          persistSavedAddressesForUser(user.id, updated);

          if (isConfigured) {
            try {
              await supabase.from("addresses").insert({
                user_id: user.id,
                address_line1: newAddr.address,
                city: newAddr.city,
                state: newAddr.state,
                postal_code: newAddr.postalCode,
                phone: newAddr.phone,
                is_default: updated.length === 1,
              });
            } catch (addrErr) {
              console.warn("[Checkout] Supabase address save note:", addrErr);
            }
          }
        }
      }

      // Decrement stock safely via RPC (no 406 Admin-RLS errors in Supabase logs)
      for (const item of rows) {
        try {
          await productRepository.decrementStock(item.slug, item.qty);
        } catch (stockErr) {
          console.warn("Stock decrement warning:", stockErr);
        }
      }

      // Read latest ContactSettings directly (including syncing if client opened /checkout straight away)
      let latestContact = adminService.getContactSettings();
      if (isConfigured && !latestContact.whatsappNumber) {
        await adminService.syncFromSupabase();
        latestContact = adminService.getContactSettings();
      }

      const whatsappEnabled =
        Boolean(latestContact.whatsappOrdersEnabled) || Boolean(latestContact.whatsappNumber?.trim());
      const whatsappUrl = whatsappEnabled
        ? buildOrderWhatsappUrl(latestContact.whatsappNumber, finalOrder, snapshotItems)
        : null;
      setConfirmedWhatsappUrl(whatsappUrl);

      const serverPush = whatsappEnabled
        ? await dispatchServerWhatsappAlert(finalOrder, snapshotItems, {
            ...latestContact,
            whatsappOrdersEnabled: whatsappEnabled,
          })
        : { sent: false, channels: [] };
      setWhatsappAutoSent(serverPush.sent);

      // Dispatch rich HTML order notification email with full details & direct customer WhatsApp CTA
      void dispatchOrderEmailNotification({
        eventType: "order_placed",
        order: finalOrder,
        items: snapshotItems,
        customerPhoneOverride: user?.phone || finalOrder.phone,
        settings: latestContact,
      });

      setConfirmedSnapshot({
        items: snapshotItems,
        subtotal,
        discountAmount,
        shippingCost,
        taxAmount: calculatedTax,
      });
      setConfirmedOrder(finalOrder);
      setCheckoutStep("confirmed");
      clearCart();
      showToast.success(
        "COD Order Confirmed",
        `Order placed successfully! Reference: ${finalOrder.id.slice(0, 8).toUpperCase()}`,
      );

      if (whatsappUrl && !serverPush.sent && typeof window !== "undefined") {
        try {
          window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        } catch {
          // Popup blocker safety: prominent WhatsApp button renders on confirmation view
        }
      }
    } catch (err) {
      console.error("Critical placement failure:", err);
      showToast.error(
        "Order Failure",
        "Our network encountered a bottleneck. Your bag is preserved.",
      );
      setCheckoutStep("form");
    }
  };

  if (loading) {
    return (
      <div className="pt-40 pb-40 text-center flex flex-col items-center justify-center min-h-[65vh] bg-ink">
        <Loader2 className="animate-spin text-bone/45 w-10 h-10 mb-4" />
        <p className="eyebrow animate-pulse">Establishing secure transaction gateways...</p>
      </div>
    );
  }

  // STEP 1: Processing Loader Screen
  if (checkoutStep === "processing") {
    return (
      <div className="pt-40 pb-40 text-center flex flex-col items-center justify-center min-h-screen bg-ink">
        <div className="relative w-20 h-20 mb-8 flex items-center justify-center">
          <Loader2 className="animate-spin text-emerald w-16 h-16 stroke-[1.2]" />
          <ShieldCheck className="w-6 h-6 text-bone absolute" />
        </div>
        <p className="eyebrow text-emerald mb-2 animate-pulse">Securing transaction</p>
        <p className="text-bone/85 text-sm font-mono max-w-sm italic h-12">{processingStatus}</p>
      </div>
    );
  }

  // STEP 2: Confirmed Successful Screen
  if (checkoutStep === "confirmed" && confirmedOrder) {
    return (
      <CheckoutSuccessView
        order={confirmedOrder}
        selectedState={selectedState}
        snapshot={confirmedSnapshot}
        whatsappUrl={confirmedWhatsappUrl}
        whatsappAutoSent={whatsappAutoSent}
      />
    );
  }

  // STEP 3: Base Checkout Form View
  return (
    <div className="pt-32 pb-32 bg-ink min-h-screen">
      {/* Header section */}
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-16">
        <Reveal>
          <div className="flex items-center gap-2 mb-6">
            <ShieldCheck className="w-4 h-4 text-emerald" />
            <p className="eyebrow">Secure Formulation Gate</p>
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4">
            <h1 className="font-display text-5xl md:text-7xl text-bone leading-[1.02]">
              Secure Checkout.
            </h1>
            <p className="text-[10px] tracking-widest uppercase text-bone/40">
              {user ? (
                <span className="text-emerald/90 flex items-center gap-1.5 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse"></span>
                  Authenticated: {user.email}
                </span>
              ) : (
                <span className="text-bone/50">
                  Guest checkout —{" "}
                  <Link to="/account" className="link-underline font-medium text-bone">
                    Sign in
                  </Link>{" "}
                  to apply saved profile addresses
                </span>
              )}
            </p>
          </div>
        </Reveal>
      </header>

      {rows.length === 0 ? (
        <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
          <div className="text-center py-20 max-w-md mx-auto border border-dashed border-hairline p-8 bg-charcoal/20">
            <ShoppingBag className="w-10 h-10 text-bone/25 mx-auto mb-6 stroke-[1.2]" />
            <p className="text-bone/65 text-sm mb-8 italic">
              Your shopping bag is empty. Add fresh skincare formulations from our reserve before
              passing through checkout.
            </p>
            <LinkButton to="/shop" variant="filled" className="text-xs">
              Explore the Catalog
            </LinkButton>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-16">
          {/* Main Shipping / Payment form */}
          <form onSubmit={handleCheckoutSubmit} className="lg:col-span-7 space-y-12">
            {/* Address Selection Section (Only for Logged in Users with Saved Addresses) */}
            {user && savedAddresses.length > 0 && (
              <section className="bg-charcoal/40 border border-hairline p-6 space-y-4">
                <p className="eyebrow text-emerald mb-2">Saved Addresses</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {savedAddresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`border p-4 block cursor-pointer transition-all ${
                        selectedAddressId === addr.id
                          ? "bg-ink/50 border-emerald text-bone"
                          : "border-hairline text-bone/65 hover:border-bone/35"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="radio"
                          name="saved-address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => handleAddressSelect(addr.id)}
                          className="accent-emerald"
                        />
                        <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-bone">
                          {addr.label}
                        </span>
                      </div>
                      <div className="text-xs space-y-1 pl-5">
                        <p className="font-medium text-bone/85">{addr.fullName}</p>
                        <p className="truncate">{addr.address}</p>
                        <p>
                          {addr.city}, {addr.state}
                        </p>
                      </div>
                    </label>
                  ))}
                  <label
                    className={`border p-4 block cursor-pointer transition-all ${
                      selectedAddressId === "custom"
                        ? "bg-ink/50 border-emerald text-bone"
                        : "border-hairline text-bone/65 hover:border-bone/35"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="radio"
                        name="saved-address"
                        checked={selectedAddressId === "custom"}
                        onChange={() => handleAddressSelect("custom")}
                        className="accent-emerald"
                      />
                      <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-bone">
                        Enter New Address
                      </span>
                    </div>
                    <div className="text-xs space-y-1 pl-5 text-bone/50 italic">
                      Type a custom delivery location below
                    </div>
                  </label>
                </div>
              </section>
            )}

            {/* Contact Details */}
            <Section title="1. Contact Coordinates">
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
                <label className="block">
                  <span className="eyebrow text-bone/55 block mb-2">Email Address *</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-bone/55 block mb-2">Phone Number *</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
                  />
                </label>
              </div>
            </Section>

            {/* Shipping Details */}
            <Section title="2. Shipping Destination">
              <div className="space-y-5">
                <label className="block">
                  <span className="eyebrow text-bone/55 block mb-2">Recipient's Full Name *</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Rishabh Verma"
                    className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-bone/55 block mb-2">Detailed Address *</span>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Apartment, building, street, colony details"
                    className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
                  />
                </label>

                <div className="grid sm:grid-cols-3 gap-6">
                  <label className="block">
                    <span className="eyebrow text-bone/55 block mb-2">City / Town *</span>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-bone/55 block mb-2">State *</span>
                    <div className="relative">
                      <select
                        value={selectedState}
                        onChange={(e) => setSelectedState(e.target.value)}
                        className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3.5 text-bone transition-colors appearance-none cursor-pointer"
                      >
                        {STATES.map((st) => (
                          <option key={st.code} value={st.code} className="bg-charcoal text-bone">
                            {st.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-bone/35 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </label>

                  <label className="block">
                    <span className="eyebrow text-bone/55 block mb-2">PIN Code *</span>
                    <input
                      type="text"
                      required
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="400050"
                      className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors font-mono"
                    />
                  </label>
                </div>
              </div>
            </Section>

            {/* Payment Section: COD active now, UPI scheduled for later */}
            <Section title="3. Payment Method">
              <div className="bg-charcoal/50 border border-hairline p-6 space-y-6">
                {/* Payment Option Selector */}
                <div className="flex gap-4 border-b border-hairline/40 pb-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`flex-1 py-3 text-[10px] tracking-wider uppercase border font-medium flex items-center justify-center gap-2 transition-colors ${
                      paymentMethod === "cod"
                        ? "bg-bone text-charcoal border-bone"
                        : "bg-transparent text-bone/65 border-hairline hover:border-bone/35"
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>Cash on Delivery (COD)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`flex-1 py-3 text-[10px] tracking-wider uppercase border font-medium flex items-center justify-center gap-2 transition-colors ${
                      paymentMethod === "upi"
                        ? "bg-bone text-charcoal border-bone"
                        : "bg-transparent text-bone/50 border-hairline hover:border-bone/35"
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>UPI (Coming Soon)</span>
                  </button>
                </div>

                {paymentMethod === "cod" ? (
                  <div className="space-y-3 bg-ink/40 border border-emerald/30 p-5">
                    <div className="flex items-center gap-2 text-emerald text-xs font-medium">
                      <Check className="w-4 h-4" />
                      <span>Cash on Delivery Selected — Zero Advance Fee</span>
                    </div>
                    <p className="text-xs text-bone/70 leading-relaxed">
                      Pay ₹{finalTotal.toLocaleString("en-IN")} in cash when your handcrafted
                      formulations arrive at your doorstep. Our courier partner confirms receipt
                      immediately upon delivery.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 bg-ink/40 border border-hairline p-5">
                    <p className="text-xs text-bone font-medium">
                      UPI Integration (Google Pay / PhonePe / BHIM) — Coming Soon
                    </p>
                    <p className="text-[11px] text-bone/60 leading-relaxed">
                      Direct UPI payment collection is scheduled for our next release. Please select{" "}
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("cod")}
                        className="text-emerald underline font-medium"
                      >
                        Cash on Delivery (COD)
                      </button>{" "}
                      to place your order right now.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 text-[10px] font-mono text-bone/45 pt-2 border-t border-hairline/30">
                  <ShieldCheck className="w-4 h-4 text-emerald" />
                  <span>
                    PAY AT DOORSTEP: Every small-batch order is packed fresh upon COD confirmation.
                  </span>
                </div>
              </div>
            </Section>

            {/* Action Submit */}
            <button
              type="submit"
              disabled={paymentMethod === "upi"}
              className={`w-full px-8 py-5 text-[11px] tracking-[0.24em] uppercase border transition-all duration-500 font-semibold flex items-center justify-center gap-2 ${
                paymentMethod === "upi"
                  ? "bg-bone/10 text-bone/40 border-hairline cursor-not-allowed"
                  : "bg-bone text-charcoal border-bone hover:bg-transparent hover:text-bone"
              }`}
            >
              <span>Place Cash on Delivery Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Right Side Sticky Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <div className="bg-charcoal p-10 border border-hairline space-y-8">
              <p className="eyebrow">Your Botanical Selections</p>

              <ul className="space-y-6 divide-y divide-hairline/30">
                {rows.map((r, i) => (
                  <li key={r.slug} className={`flex gap-4 ${i > 0 ? "pt-6" : ""}`}>
                    <div className="w-16 h-20 bg-ink overflow-hidden shrink-0 border border-hairline/50">
                      <img
                        src={r.product.image}
                        alt={r.product.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 text-xs">
                      <p className="text-bone font-medium text-sm leading-tight">
                        {r.product.name}
                      </p>
                      <p className="text-bone/55 italic mt-0.5">{r.product.tagline}</p>
                      <p className="text-[10px] text-bone/40 uppercase tracking-wider mt-2">
                        Qty {r.qty} • {r.product.size}
                      </p>
                    </div>
                    <p className="text-bone text-xs font-mono font-medium shrink-0 pt-1">
                      ₹{(r.product.price * r.qty).toLocaleString("en-IN")}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="hairline" />

              {/* Courier Mode Selection */}
              <div className="space-y-3">
                <p className="eyebrow text-[10px] text-bone/45">Courier Logistic Tier</p>
                <div className="grid grid-cols-2 gap-2 bg-ink/40 p-2 border border-hairline text-[10px]">
                  <label className="flex items-center gap-1.5 cursor-pointer text-bone/80">
                    <input
                      type="radio"
                      name="shipping-tier"
                      checked={shippingMethod === "standard"}
                      onChange={() => setShippingMethod("standard")}
                      className="accent-bone"
                    />
                    <span>Standard {discountedSubtotal >= 1500 ? "(Free)" : "(₹99)"}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-bone/80">
                    <input
                      type="radio"
                      name="shipping-tier"
                      checked={shippingMethod === "express"}
                      onChange={() => setShippingMethod("express")}
                      className="accent-bone"
                    />
                    <span>Express (₹250)</span>
                  </label>
                </div>
              </div>

              {/* Coupon Input on Checkout */}
              <div className="space-y-2">
                {!activeCoupon ? (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-bone/35 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="COUPON CODE"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="w-full bg-ink border border-hairline text-bone text-[11px] tracking-wider uppercase pl-9 pr-3 py-2 focus:outline-none focus:border-bone/50 placeholder:text-bone/25"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 border border-bone/60 hover:bg-bone hover:text-charcoal text-bone text-[10px] font-medium uppercase tracking-widest transition-all"
                    >
                      Apply
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-emerald/10 border border-emerald/25 px-3 py-2 text-xs text-emerald">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Check className="w-3.5 h-3.5" />
                      Active: {activeCoupon.code} (-₹{discountAmount.toLocaleString("en-IN")})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponCode(null);
                        setCouponInput("");
                      }}
                      className="text-emerald hover:text-emerald/70 uppercase tracking-wider text-[10px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Row Breakdowns */}
              <div className="space-y-3.5 text-xs text-bone/80 font-medium">
                <div className="flex justify-between">
                  <span className="text-bone/55">Skincare Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald">
                    <span>Discount ({activeCoupon?.code})</span>
                    <span>- ₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-bone/55">Estimated Tax (18% GST)</span>
                  <span>₹{calculatedTax.toLocaleString("en-IN")}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-bone/55">Skincare Shipping</span>
                  <span>{shippingCost === 0 ? "Complimentary" : `₹${shippingCost}`}</span>
                </div>

                <div className="hairline" />

                <div className="flex justify-between text-bone font-display text-2xl pt-2">
                  <span>Total (COD)</span>
                  <span className="text-emerald">₹{finalTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* COD verification badge */}
              <div className="bg-ink/30 border border-hairline p-4 text-[10px] leading-relaxed text-bone/45 space-y-1 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-bone/60 uppercase tracking-widest text-[8px]">
                    Verified COD Dispatch
                  </p>
                  <p>
                    No card or UPI details required right now. Pay safely in cash upon doorstep
                    delivery.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6">
      <h3 className="font-display text-xl text-bone border-b border-hairline/50 pb-3">{title}</h3>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
