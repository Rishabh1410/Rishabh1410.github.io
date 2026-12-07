import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Order } from "@/types";
import { COMPANY_DETAILS, STATES } from "@/lib/constants";
import { OrderInvoiceView, OrderEmailPreview, InvoiceItem } from "@/components/orders";
import { CheckCircle, Truck, Phone, FileText, Mail, MessageCircle } from "lucide-react";

interface CheckoutSuccessViewProps {
  order: Order;
  selectedState: string;
  snapshot: {
    items: InvoiceItem[];
    subtotal: number;
    discountAmount: number;
    shippingCost: number;
    taxAmount: number;
  } | null;
  whatsappUrl: string | null;
  whatsappAutoSent: boolean;
}

export function CheckoutSuccessView({
  order,
  selectedState,
  snapshot,
  whatsappUrl,
  whatsappAutoSent,
}: CheckoutSuccessViewProps) {
  const [viewingInvoice, setViewingInvoice] = useState(false);
  const [viewingEmailPreview, setViewingEmailPreview] = useState(false);

  const expectedDelivery = new Date();
  expectedDelivery.setDate(expectedDelivery.getDate() + 4);
  const dateFormatted = expectedDelivery.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const displaySubtotal = snapshot?.subtotal ?? order.subtotal ?? order.totalAmount ?? 0;
  const displayDiscount = snapshot?.discountAmount ?? order.discountAmount ?? 0;
  const displayTax = snapshot?.taxAmount ?? order.taxAmount ?? 0;
  const displayShipping = snapshot?.shippingCost ?? order.shippingCost ?? 0;
  const stateLabel =
    order.state || STATES.find((s) => s.code === selectedState)?.name || selectedState || "India";

  return (
    <div className="pt-32 pb-32 bg-ink min-h-screen">
      <div className="mx-auto max-w-[900px] px-6">
        <div className="text-center mb-16 space-y-6">
          <CheckCircle className="w-16 h-16 text-emerald mx-auto stroke-[1.1]" />
          <div className="space-y-2">
            <p className="eyebrow text-emerald">Ritual Confirmed</p>
            <h1 className="font-display text-5xl text-bone leading-tight">
              Your formulations are secured.
            </h1>
            <p className="text-bone/55 text-xs tracking-wide">
              ORDER ID:{" "}
              <span className="font-mono text-bone font-medium">
                {String(order.id || "").toUpperCase()}
              </span>
            </p>
          </div>
        </div>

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
              <p className="text-bone text-sm font-mono">
                {order.carrier || COMPANY_DETAILS.defaultCarrier}
              </p>
            </div>
            <div>
              <p className="eyebrow text-bone/45 mb-1">Tracking Code</p>
              <p className="text-sm font-mono text-emerald font-semibold">
                {order.trackingNumber || "Generating"}
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 py-2">
            <div>
              <p className="eyebrow text-bone/45 mb-2">Delivery Address</p>
              <div className="text-xs text-bone/70 space-y-1">
                <p className="font-semibold text-bone text-sm mb-1">{order.fullName}</p>
                <p>{order.address}</p>
                <p>
                  {order.city}, {stateLabel} - {order.postalCode}
                </p>
                <p className="flex items-center gap-1.5 mt-2 text-bone/45">
                  <Phone className="w-3.5 h-3.5" />
                  {order.phone}
                </p>
              </div>
            </div>

            <div>
              <p className="eyebrow text-bone/45 mb-2">Checkout Summary (COD)</p>
              <div className="space-y-2 text-xs text-bone/70">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{displaySubtotal.toLocaleString("en-IN")}</span>
                </div>
                {displayDiscount > 0 && (
                  <div className="flex justify-between text-emerald">
                    <span>Discount ({order.couponCode || "COUPON"})</span>
                    <span>- ₹{displayDiscount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span>₹{displayTax.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>{displayShipping === 0 ? "Complimentary" : `₹${displayShipping}`}</span>
                </div>
                <div className="hairline my-2" />
                <div className="flex justify-between text-bone font-medium text-sm">
                  <span>Amount Due on Delivery (COD)</span>
                  <span>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-hairline pt-8 grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setViewingInvoice((v) => !v)}
              className="flex items-center justify-center gap-2 px-6 py-4 border border-hairline hover:border-bone text-[11px] uppercase tracking-widest text-bone transition-all"
            >
              <FileText className="w-4 h-4 text-bone/50" />
              <span>{viewingInvoice ? "Hide PDF Invoice" : "Generate Invoice Receipt"}</span>
            </button>

            <button
              type="button"
              onClick={() => setViewingEmailPreview((v) => !v)}
              className="flex items-center justify-center gap-2 px-6 py-4 border border-hairline hover:border-bone text-[11px] uppercase tracking-widest text-bone transition-all"
            >
              <Mail className="w-4 h-4 text-bone/50" />
              <span>
                {viewingEmailPreview ? "Hide Email Confirmation" : "Preview Confirmation Email"}
              </span>
            </button>
          </div>
        </div>

        {viewingInvoice && (
          <div className="mb-10">
            <OrderInvoiceView order={order} items={snapshot?.items} />
          </div>
        )}

        {viewingEmailPreview && (
          <div className="mb-10">
            <OrderEmailPreview order={order} items={snapshot?.items} />
          </div>
        )}

        {(whatsappUrl || whatsappAutoSent) && (
          <div className="mb-8 border border-emerald/40 bg-emerald/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-emerald shrink-0 mt-0.5" />
              <div>
                <p className="eyebrow text-emerald">
                  {whatsappAutoSent ? "WhatsApp Alert Dispatched" : "WhatsApp Order Dispatch"}
                </p>
                <p className="text-xs text-bone/80 mt-1">
                  {whatsappAutoSent
                    ? "Our team has received an automatic WhatsApp alert for your order. You can also open a direct chat below."
                    : "Tap below to send your confirmed order details directly to our WhatsApp desk for priority packaging."}
                </p>
              </div>
            </div>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-5 py-3 bg-emerald hover:bg-forest text-bone text-[11px] tracking-widest uppercase font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Order on WhatsApp
              </a>
            )}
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
