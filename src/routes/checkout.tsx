import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { shopService } from "@/services/shopService";
import { useCart } from "@/store/shop";
import { Reveal } from "@/components/site/Reveal";
import { LinkButton } from "@/components/site/Button";
import { Product, Order, OrderItem } from "@/types";
import { showToast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { orderRepository } from "@/repositories/orderRepository";
import { STATES } from "@/lib/constants";
import { OrderInvoiceView, OrderEmailPreview } from "@/components/orders";
import {
  CheckCircle,
  CreditCard,
  Truck,
  FileText,
  Mail,
  ArrowRight,
  Lock,
  User,
  MapPin,
  Phone,
  ShoppingBag,
  Loader2,
  Sparkles,
  Percent,
  ChevronRight,
  ShieldCheck,
  Smartphone,
  Printer,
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

// Saved Addresses for Logged-In Users
const SAVED_ADDRESSES = [
  {
    id: "address-1",
    label: "Primary Residence (Mumbai)",
    fullName: "Rishabh Verma",
    address: "Flat 402, Sea Breeze Apartments, Carter Road, Bandra West",
    city: "Mumbai",
    state: "Maharashtra",
    postalCode: "400050",
    phone: "+91 98765 43210",
  },
  {
    id: "address-2",
    label: "Office Headquarters (Bengaluru)",
    fullName: "Rishabh Verma",
    address: "Level 4, Block C, Tech Park, Whitefield",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560066",
    phone: "+91 98765 01234",
  },
];

function Checkout() {
  const items = useCart((s) => s.items);
  const clearCart = useCart((s) => s.clear);
  const { user } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Checkout Page State (form -> processing -> confirmed)
  const [checkoutStep, setCheckoutStep] = useState<"form" | "processing" | "confirmed">("form");
  const [processingStatus, setProcessingStatus] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Address Inputs & Selection
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [selectedState, setSelectedState] = useState("MH");
  const [postalCode, setPostalCode] = useState("");

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<"card" | "upi">("card");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [upiId, setUpiId] = useState("");

  // Courier preference
  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">("standard");

  // Post-purchase interactive tools
  const [viewingInvoice, setViewingInvoice] = useState(false);
  const [viewingEmailPreview, setViewingEmailPreview] = useState(false);

  // Pre-load products
  useEffect(() => {
    shopService.getProducts().then((data) => {
      setProducts(data);
      setLoading(false);
    });

    // Populate guest or logged-in basic credentials
    if (user) {
      setEmail(user.email);
      setFullName(user.fullName || "");

      // Select first saved address by default if logged in
      if (SAVED_ADDRESSES.length > 0) {
        setSelectedAddressId(SAVED_ADDRESSES[0].id);
        const addr = SAVED_ADDRESSES[0];
        setFullName(addr.fullName);
        setAddress(addr.address);
        setCity(addr.city);
        setPostalCode(addr.postalCode);
        setPhone(addr.phone);
        const matchedState = STATES.find((s) => s.name === addr.state);
        if (matchedState) setSelectedState(matchedState.code);
      }
    } else {
      // Try to load guest address cache for convenience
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
    }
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
      const addr = SAVED_ADDRESSES.find((a) => a.id === id);
      if (addr) {
        setFullName(addr.fullName);
        setAddress(addr.address);
        setCity(addr.city);
        setPostalCode(addr.postalCode);
        setPhone(addr.phone);
        const matchedState = STATES.find((s) => s.name === addr.state);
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

  const shippingCost = useMemo(() => {
    if (subtotal === 0) return 0;
    if (shippingMethod === "express") return 250;
    return subtotal >= 1500 ? 0 : 99; // Free shipping over ₹1500
  }, [subtotal, shippingMethod]);

  const gstRate = 0.18; // 18% GST on Premium Cosmetics
  const cgstAmount = useMemo(() => Math.round((subtotal * gstRate) / 2), [subtotal]);
  const sgstAmount = useMemo(() => Math.round((subtotal * gstRate) / 2), [subtotal]);
  const calculatedTax = cgstAmount + sgstAmount;

  const finalTotal = subtotal + shippingCost + calculatedTax;

  // Checkout submission handler
  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !fullName || !address || !city || !postalCode || !phone) {
      showToast.error("Missing fields", "Please fill in all contact and shipping details.");
      return;
    }

    if (paymentMethod === "card" && (!cardNumber || !cardExpiry || !cardCvv)) {
      showToast.error("Payment incomplete", "Please enter your credit card credentials.");
      return;
    }

    if (paymentMethod === "upi" && !upiId) {
      showToast.error("UPI incomplete", "Please enter your UPI Virtual Payment Address.");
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

    // Begin simulated secure processing steps
    setCheckoutStep("processing");

    const steps = [
      "Verifying botanical reserve reserves...",
      "Allocating sterile batch lots...",
      "Configuring Delhivery Safe Skincare courier route...",
      "Settling secure SSL transaction channel...",
      "Finalizing order documentation...",
    ];

    let currentStep = 0;
    setProcessingStatus(steps[currentStep]);

    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < steps.length) {
        setProcessingStatus(steps[currentStep]);
      } else {
        clearInterval(interval);
        completeOrderPlacement();
      }
    }, 1200);
  };

  const completeOrderPlacement = async () => {
    try {
      const orderData = {
        userId: user?.id,
        email,
        fullName,
        address,
        city,
        postalCode,
        phone,
        totalAmount: finalTotal,
      };

      const orderItems: OrderItem[] = rows.map((r) => ({
        productSlug: r.slug,
        qty: r.qty,
        price: r.product.price,
      }));

      // Store in durable persistent system (LocalStorage & Supabase)
      const finalOrder = await orderRepository.createOrder(orderData, orderItems);

      // Update stock levels locally in memory/localStorage (simulated inventory decrement)
      for (const item of rows) {
        try {
          const currentStock = item.product.stock !== undefined ? item.product.stock : 20;
          const newStock = Math.max(0, currentStock - item.qty);
          await shopService.updateProduct(item.slug, { stock: newStock });
        } catch (stockErr) {
          console.warn("Stock decrement warning:", stockErr);
        }
      }

      setConfirmedOrder(finalOrder);
      setCheckoutStep("confirmed");
      clearCart(); // Wipe current cart
      showToast.success(
        "Skincare ritual secured",
        `Order placed successfully! Receipt code: ${finalOrder.id.slice(0, 8).toUpperCase()}`,
      );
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
    const expectedDelivery = new Date();
    expectedDelivery.setDate(expectedDelivery.getDate() + 4);
    const dateFormatted = expectedDelivery.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    return (
      <div className="pt-32 pb-32 bg-ink min-h-screen">
        <div className="mx-auto max-w-[900px] px-6">
          <div className="text-center mb-16 space-y-6">
            <CheckCircle className="w-16 h-16 text-emerald mx-auto stroke-[1.1] animate-bounce" />
            <div className="space-y-2">
              <p className="eyebrow text-emerald">Ritual Confirmed</p>
              <h1 className="font-display text-5xl text-bone leading-tight">
                Your formulations are secured.
              </h1>
              <p className="text-bone/55 text-xs tracking-wide">
                ORDER ID:{" "}
                <span className="font-mono text-bone font-medium">
                  {confirmedOrder.id.toUpperCase()}
                </span>
              </p>
            </div>
          </div>

          {/* Core Order Summary Panel */}
          <div className="bg-charcoal border border-hairline p-8 lg:p-12 space-y-8 mb-10">
            <div className="flex flex-col sm:flex-row justify-between border-b border-hairline pb-6 gap-4">
              <div>
                <p className="eyebrow text-bone/45 mb-1">Expected Delivery</p>
                <p className="text-emerald font-medium text-sm flex items-center gap-1.5">
                  <Truck className="w-4 h-4" />
                  {dateFormatted}
                </p>
              </div>
              <div>
                <p className="eyebrow text-bone/45 mb-1">Shipping Courier</p>
                <p className="text-bone text-sm font-mono">{confirmedOrder.carrier}</p>
              </div>
              <div>
                <p className="eyebrow text-bone/45 mb-1">Delhivery Code</p>
                <p className="text-bone text-sm font-mono text-emerald font-semibold">
                  {confirmedOrder.trackingNumber}
                </p>
              </div>
            </div>

            {/* Recipient Details */}
            <div className="grid md:grid-cols-2 gap-8 py-2">
              <div>
                <p className="eyebrow text-bone/45 mb-2">Delivery Address</p>
                <div className="text-xs text-bone/70 space-y-1">
                  <p className="font-semibold text-bone text-sm mb-1">{confirmedOrder.fullName}</p>
                  <p>{confirmedOrder.address}</p>
                  <p>
                    {confirmedOrder.city},{" "}
                    {STATES.find((s) => s.code === selectedState)?.name || "Maharashtra"} -{" "}
                    {confirmedOrder.postalCode}
                  </p>
                  <p className="flex items-center gap-1.5 mt-2 text-bone/45">
                    <Phone className="w-3.5 h-3.5" />
                    {confirmedOrder.phone}
                  </p>
                </div>
              </div>

              <div>
                <p className="eyebrow text-bone/45 mb-2">Checkout Summary</p>
                <div className="space-y-2 text-xs text-bone/70">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (18%)</span>
                    <span>₹{calculatedTax.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shippingCost === 0 ? "Complimentary" : `₹${shippingCost}`}</span>
                  </div>
                  <div className="hairline my-2" />
                  <div className="flex justify-between text-bone font-medium text-sm">
                    <span>Total Settled</span>
                    <span>₹{confirmedOrder.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Post-Purchase Interactivities Panel */}
            <div className="border-t border-hairline pt-8 grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setViewingInvoice(!viewingInvoice)}
                className="flex items-center justify-center gap-2 px-6 py-4 border border-hairline hover:border-bone text-[11px] uppercase tracking-widest text-bone transition-all"
              >
                <FileText className="w-4 h-4 text-bone/50" />
                <span>{viewingInvoice ? "Hide PDF Invoice" : "Generate Invoice Receipt"}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewingEmailPreview(!viewingEmailPreview)}
                className="flex items-center justify-center gap-2 px-6 py-4 border border-hairline hover:border-bone text-[11px] uppercase tracking-widest text-bone transition-all"
              >
                <Mail className="w-4 h-4 text-bone/50" />
                <span>
                  {viewingEmailPreview ? "Hide Email Confirmation" : "Preview Confirmation Email"}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Panel: Vector Skincare Invoice (Itemized Receipt) */}
          {viewingInvoice && (
            <div className="mb-10">
              <OrderInvoiceView
                order={confirmedOrder}
                items={rows.map((r) => ({
                  slug: r.slug,
                  name: r.product.name,
                  tagline: r.product.tagline,
                  size: r.product.size,
                  price: r.product.price,
                  qty: r.qty,
                }))}
              />
            </div>
          )}

          {/* Interactive Panel: Email Confirmation Mockup */}
          {viewingEmailPreview && (
            <div className="mb-10">
              <OrderEmailPreview
                order={confirmedOrder}
                items={rows.map((r) => ({
                  slug: r.slug,
                  name: r.product.name,
                  tagline: r.product.tagline,
                  size: r.product.size,
                  price: r.product.price,
                  qty: r.qty,
                }))}
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4 border-t border-hairline">
            <Link
              to="/account/orders"
              className="px-8 py-4 bg-emerald border border-emerald text-bone text-center text-[11px] tracking-widest uppercase font-medium hover:bg-forest hover:border-forest transition-colors"
            >
              Track Order in Dashboard
            </Link>

            <Link
              to="/shop"
              className="px-8 py-4 border border-hairline hover:border-bone text-bone text-center text-[11px] tracking-widest uppercase font-medium transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      </div>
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
            {/* Address Selection Section (Only for Logged in Users) */}
            {user && SAVED_ADDRESSES.length > 0 && (
              <section className="bg-charcoal/40 border border-hairline p-6 space-y-4">
                <p className="eyebrow text-emerald mb-2">Saved Addresses</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {SAVED_ADDRESSES.map((addr) => (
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

            {/* Payment Section */}
            <Section title="3. Financial Settlement (PREPAID)">
              <div className="bg-charcoal/50 border border-hairline p-6 space-y-6">
                {/* Payment Option Selector */}
                <div className="flex gap-4 border-b border-hairline/40 pb-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`flex-1 py-3 text-[10px] tracking-wider uppercase border font-medium flex items-center justify-center gap-2 transition-colors ${
                      paymentMethod === "card"
                        ? "bg-bone text-charcoal border-bone"
                        : "bg-transparent text-bone/65 border-hairline hover:border-bone/35"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Credit / Debit Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`flex-1 py-3 text-[10px] tracking-wider uppercase border font-medium flex items-center justify-center gap-2 transition-colors ${
                      paymentMethod === "upi"
                        ? "bg-bone text-charcoal border-bone"
                        : "bg-transparent text-bone/65 border-hairline hover:border-bone/35"
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>BHIM UPI / GPAY</span>
                  </button>
                </div>

                {paymentMethod === "card" ? (
                  <div className="space-y-4">
                    <label className="block">
                      <span className="eyebrow text-bone/45 block mb-1">Card Number</span>
                      <input
                        type="text"
                        maxLength={19}
                        placeholder="4111 2222 3333 4444"
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(
                            e.target.value
                              .replace(/\s?/g, "")
                              .replace(/(\d{4})/g, "$1 ")
                              .trim(),
                          )
                        }
                        className="w-full bg-ink/50 border border-hairline focus:border-emerald outline-none px-4 py-3 text-bone transition-colors font-mono text-sm"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-4">
                      <label className="block">
                        <span className="eyebrow text-bone/45 block mb-1">Expiration Date</span>
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="MM/YY"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full bg-ink/50 border border-hairline focus:border-emerald outline-none px-4 py-3 text-bone transition-colors font-mono text-sm"
                        />
                      </label>

                      <label className="block">
                        <span className="eyebrow text-bone/45 block mb-1">Security Code (CVV)</span>
                        <input
                          type="password"
                          maxLength={3}
                          placeholder="***"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full bg-ink/50 border border-hairline focus:border-emerald outline-none px-4 py-3 text-bone transition-colors font-mono text-sm"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <label className="block">
                      <span className="eyebrow text-bone/45 block mb-1">UPI ID (VPA)</span>
                      <input
                        type="text"
                        placeholder="rishabhverma@okaxis"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full bg-ink/50 border border-hairline focus:border-emerald outline-none px-4 py-3 text-bone transition-colors font-mono text-sm lowercase"
                      />
                    </label>
                    <p className="text-[10px] text-bone/45 italic leading-relaxed">
                      Accept the collect payment notification on your UPI app (Google Pay, PhonePe,
                      Paytm, or BHIM) to settle your compounding reservation.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 text-[10px] font-mono text-bone/45 pt-2 border-t border-hairline/30">
                  <ShieldCheck className="w-4 h-4 text-emerald" />
                  <span>
                    PREPAID ONLY: Sincere Micro-Batching requires upfront secure settlement.
                  </span>
                </div>
              </div>
            </Section>

            {/* Action Submit */}
            <button
              type="submit"
              className="w-full px-8 py-5 text-[11px] tracking-[0.24em] uppercase bg-bone text-charcoal border border-bone hover:bg-transparent hover:text-bone transition-all duration-500 font-semibold flex items-center justify-center gap-2"
            >
              <span>Commit Order Settlement</span>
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
                    <span>Standard {subtotal >= 1500 ? "(Free)" : "(₹99)"}</span>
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

              {/* Row Breakdowns */}
              <div className="space-y-3.5 text-xs text-bone/80 font-medium">
                <div className="flex justify-between">
                  <span className="text-bone/55">Skincare Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>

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
                  <span>Total Due</span>
                  <span className="text-emerald">₹{finalTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Secure transaction badge */}
              <div className="bg-ink/30 border border-hairline p-4 text-[10px] leading-relaxed text-bone/45 space-y-1 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-bone/60 uppercase tracking-widest text-[8px]">
                    SSL Encrypted Gateway
                  </p>
                  <p>
                    All sensitive payment credentials are tokenized directly over secure tunnels.
                    Your data is never cached on our servers.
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
