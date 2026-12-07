import { ContactSettings, Order } from "@/types";
import { COMPANY_DETAILS } from "@/lib/constants";
import {
  buildCustomerWhatsappUrl,
  normalizeWhatsappNumber,
  WhatsappOrderItemInput,
} from "@/lib/whatsapp";

export type OrderEmailEventType =
  | "order_placed"
  | "return_requested"
  | "cancelled"
  | "order_updated";

export interface BuildOrderEmailParams {
  eventType: OrderEmailEventType;
  order: Partial<Order>;
  items?: WhatsappOrderItemInput[];
  previousStatus?: string;
  customerPhoneOverride?: string;
  brandName?: string;
}

export interface BuiltOrderEmail {
  subject: string;
  html: string;
  text: string;
  eventLabel: string;
  customerWhatsappDigits: string;
  customerWhatsappUrl: string | null;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function humanizeToken(value?: string): string {
  if (!value) return "—";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Determine the event type from an updated order's status/refund changes. */
export function inferOrderChangeEventType(
  order: Partial<Order>,
  previousStatus?: string,
): OrderEmailEventType {
  if (order.status === "return_requested" || order.refundStatus === "requested") {
    return "return_requested";
  }
  if (order.status === "cancelled" && previousStatus !== "cancelled") {
    return "cancelled";
  }
  return "order_updated";
}

/** Build an event-aware pre-filled wa.me link targeting the customer's WhatsApp number. */
export function buildEventCustomerWhatsappUrl(
  rawPhone: string | undefined | null,
  order: Partial<Order>,
  eventType: OrderEmailEventType,
): string | null {
  const digits = normalizeWhatsappNumber(rawPhone);
  if (!digits) return null;

  if (eventType === "order_updated") {
    return buildCustomerWhatsappUrl(digits, order);
  }

  const shortRef = String(order.id || "ORDER").slice(0, 8).toUpperCase();
  const totalAmount = Number(order.totalAmount ?? 0);
  const name = order.fullName || "Customer";

  let message = "";
  if (eventType === "order_placed") {
    const paymentMethod = String(order.paymentMethod || "cod").toUpperCase();
    message = [
      `Hello ${name},`,
      `Thank you for ordering from ${COMPANY_DETAILS.brandName} — Truly Natural!`,
      `Your order *#${shortRef}* (${formatInr(totalAmount)}, ${paymentMethod}) has been received and is being prepared in small batches.`,
      `Reply here anytime if you need delivery assistance.`,
    ].join("\n");
  } else if (eventType === "return_requested") {
    const reasonText = order.returnReason ? ` (${humanizeToken(order.returnReason)})` : "";
    message = [
      `Hello ${name},`,
      `We received your return request${reasonText} for order *#${shortRef}* (${formatInr(totalAmount)}).`,
      `Our care team is reviewing it now — please let us know your preferred pickup time or any photos if helpful.`,
    ].join("\n");
  } else {
    message = [
      `Hello ${name},`,
      `Update on your ${COMPANY_DETAILS.brandName} order *#${shortRef}*: your cancellation and refund status (${humanizeToken(order.refundStatus || "processed")}) have been logged.`,
      `Reach out anytime if you need further help.`,
    ].join("\n");
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Construct full HTML + plain-text email alert with full order details & direct WhatsApp customer CTA. */
export function buildOrderNotificationEmail({
  eventType,
  order,
  items,
  previousStatus,
  customerPhoneOverride,
  brandName = COMPANY_DETAILS.brandName,
}: BuildOrderEmailParams): BuiltOrderEmail {
  const shortRef = String(order.id || "ORDER").slice(0, 8).toUpperCase();
  const rawPhone = (order.phone || customerPhoneOverride || "").trim();
  const customerWhatsappDigits = normalizeWhatsappNumber(rawPhone);
  const customerWhatsappUrl = buildEventCustomerWhatsappUrl(
    customerWhatsappDigits || rawPhone,
    order,
    eventType,
  );
  const formattedWhatsappDisplay = customerWhatsappDigits
    ? `+${customerWhatsappDigits}`
    : rawPhone || "Not provided by customer";

  const eventMeta: Record<
    OrderEmailEventType,
    { label: string; headline: string; badgeBg: string; badgeColor: string }
  > = {
    order_placed: {
      label: "NEW ORDER PLACED",
      headline: `New Order #${shortRef} Received`,
      badgeBg: "#166534",
      badgeColor: "#dcfce7",
    },
    return_requested: {
      label: "RETURN REQUESTED",
      headline: `Return Request Raised for Order #${shortRef}`,
      badgeBg: "#92400e",
      badgeColor: "#fef3c7",
    },
    cancelled: {
      label: "ORDER CANCELLED",
      headline: `Order #${shortRef} Was Cancelled`,
      badgeBg: "#991b1b",
      badgeColor: "#fee2e2",
    },
    order_updated: {
      label: `STATUS: ${String(order.status || "updated").replace(/_/g, " ").toUpperCase()}`,
      headline: `Order #${shortRef} Updated`,
      badgeBg: "#1e3a5f",
      badgeColor: "#e0f2fe",
    },
  };

  const meta = eventMeta[eventType];
  const resolvedItems: { name: string; qty: number; price: number }[] =
    items && items.length > 0
      ? items.map((i) => ({
          name: i.name || humanizeToken(i.productSlug || "Product"),
          qty: Number(i.qty || 1),
          price: Number(i.price || 0),
        }))
      : (order.items || []).map((i) => ({
          name: humanizeToken(i.productSlug),
          qty: Number(i.qty || 1),
          price: Number(i.price || 0),
        }));

  const totalAmount = Number(order.totalAmount ?? 0);
  const subtotal = Number(order.subtotal ?? totalAmount);
  const discountAmount = Number(order.discountAmount ?? 0);
  const shippingCost = Number(order.shippingCost ?? 0);
  const taxAmount = Number(order.taxAmount ?? 0);

  const subject = `[${brandName}] ${meta.label} · #${shortRef} (${order.fullName || "Customer"} · ${formatInr(totalAmount)})`;

  const itemsRowsHtml =
    resolvedItems.length > 0
      ? resolvedItems
          .map(
            (item) => `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #262626;color:#f5f0e8;font-size:13px;">
              ${escapeHtml(item.name)} <span style="color:#a3a3a3;">&times; ${item.qty}</span>
            </td>
            <td align="right" style="padding:10px 0;border-bottom:1px solid #262626;color:#f5f0e8;font-size:13px;font-family:monospace;">
              ${escapeHtml(formatInr(item.price * item.qty))}
            </td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="2" style="padding:10px 0;color:#a3a3a3;font-size:13px;">Items recorded in order dashboard</td></tr>`;

  const returnSectionHtml =
    order.status === "return_requested" ||
    order.returnReason ||
    order.returnDetails ||
    (order.refundStatus && order.refundStatus !== "none")
      ? `
        <div style="margin:20px 0;padding:16px;background-color:#1c1917;border:1px solid #d97706;">
          <p style="margin:0 0 8px 0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#fbbf24;font-weight:700;">
            Return &amp; Refund Details
          </p>
          <p style="margin:4px 0;color:#f5f0e8;font-size:13px;">
            <strong>Refund Status:</strong> ${escapeHtml(humanizeToken(order.refundStatus || "requested"))}
          </p>
          ${
            order.returnReason
              ? `<p style="margin:4px 0;color:#f5f0e8;font-size:13px;"><strong>Reason:</strong> ${escapeHtml(humanizeToken(order.returnReason))}</p>`
              : ""
          }
          ${
            order.returnDetails
              ? `<p style="margin:4px 0;color:#d6d3d1;font-size:13px;"><strong>Customer Note:</strong> ${escapeHtml(order.returnDetails)}</p>`
              : ""
          }
          ${
            order.refundAmount !== undefined
              ? `<p style="margin:4px 0;color:#f5f0e8;font-size:13px;"><strong>Refund Amount:</strong> ${escapeHtml(formatInr(order.refundAmount))}</p>`
              : ""
          }
        </div>`
      : "";

  const whatsappButtonHtml = customerWhatsappUrl
    ? `
      <div style="margin:24px 0;">
        <a href="${escapeHtml(customerWhatsappUrl)}" target="_blank" rel="noopener noreferrer"
           style="display:inline-block;padding:14px 24px;background-color:#25D366;color:#052e16;font-weight:700;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;border-radius:4px;">
          Message Customer on WhatsApp (${escapeHtml(formattedWhatsappDisplay)}) &rarr;
        </a>
        ${
          order.email
            ? `<a href="mailto:${escapeHtml(order.email)}?subject=${encodeURIComponent(`Regarding your ${brandName} Order #${shortRef}`)}"
                  style="display:inline-block;margin-left:10px;padding:14px 18px;border:1px solid #525252;color:#f5f0e8;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;border-radius:4px;">
                Reply via Email
              </a>`
            : ""
        }
      </div>`
    : `
      <div style="margin:20px 0;padding:12px 14px;background-color:#171717;border:1px solid #404040;color:#a3a3a3;font-size:12px;">
        Customer did not provide a WhatsApp/phone number on this order or profile yet.
        ${
          order.email
            ? `<div style="margin-top:10px;"><a href="mailto:${escapeHtml(order.email)}?subject=${encodeURIComponent(`Regarding your ${brandName} Order #${shortRef}`)}" style="color:#4ade80;text-decoration:underline;">Email customer (${escapeHtml(order.email)})</a></div>`
            : ""
        }
      </div>`;

  const timelineHtml =
    Array.isArray(order.trackingTimeline) && order.trackingTimeline.length > 0
      ? `
        <div style="margin-top:22px;padding-top:16px;border-top:1px solid #262626;">
          <p style="margin:0 0 10px 0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#a3a3a3;">
            Recent Order Activity
          </p>
          ${order.trackingTimeline
            .slice(-5)
            .reverse()
            .map(
              (entry) => `
            <p style="margin:4px 0;font-size:12px;color:#d6d3d1;">
              <strong style="color:#4ade80;">${escapeHtml(entry.status)}</strong>
              <span style="color:#737373;">(${escapeHtml(entry.date)})</span> — ${escapeHtml(entry.description)}
            </p>`,
            )
            .join("")}
        </div>`
      : "";

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:24px;background-color:#0b0b0b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f5f0e8;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background-color:#121212;border:1px solid #262626;">
    <tr>
      <td style="padding:28px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #262626;padding-bottom:16px;margin-bottom:20px;">
          <div>
            <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#a3a3a3;">${escapeHtml(brandName)} · Order Alert</p>
            <h1 style="margin:6px 0 0 0;font-size:22px;color:#f5f0e8;font-weight:600;">${escapeHtml(meta.headline)}</h1>
          </div>
          <span style="display:inline-block;padding:6px 12px;background-color:${meta.badgeBg};color:${meta.badgeColor};font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;border-radius:3px;">
            ${escapeHtml(meta.label)}
          </span>
        </div>

        ${
          previousStatus && previousStatus !== order.status
            ? `<p style="margin:0 0 16px 0;font-size:13px;color:#a3a3a3;">Status changed from <strong style="color:#f5f0e8;">${escapeHtml(humanizeToken(previousStatus))}</strong> to <strong style="color:#4ade80;">${escapeHtml(humanizeToken(order.status))}</strong>.</p>`
            : ""
        }

        ${whatsappButtonHtml}

        <!-- Customer Details Card -->
        <div style="background-color:#171717;border:1px solid #262626;padding:16px;margin-bottom:20px;">
          <p style="margin:0 0 10px 0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#4ade80;font-weight:700;">
            Customer &amp; Delivery Details
          </p>
          <p style="margin:4px 0;font-size:13px;color:#f5f0e8;"><strong>Name:</strong> ${escapeHtml(order.fullName || "Customer")}</p>
          <p style="margin:4px 0;font-size:13px;color:#f5f0e8;"><strong>Email:</strong> ${escapeHtml(order.email || "Not provided")}</p>
          <p style="margin:4px 0;font-size:13px;color:#f5f0e8;"><strong>Customer WhatsApp / Phone:</strong> <span style="font-family:monospace;color:#4ade80;">${escapeHtml(formattedWhatsappDisplay)}</span></p>
          <p style="margin:8px 0 0 0;font-size:13px;color:#d6d3d1;">
            <strong>Delivery Address:</strong><br/>
            ${escapeHtml(order.address || "")}, ${escapeHtml(order.city || "")}${order.state ? `, ${escapeHtml(order.state)}` : ""} ${order.postalCode ? `- ${escapeHtml(order.postalCode)}` : ""}
          </p>
        </div>

        ${returnSectionHtml}

        <!-- Full Order Breakdown -->
        <p style="margin:0 0 8px 0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#a3a3a3;">
          Order Items &amp; Summary (#${escapeHtml(shortRef)})
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #262626;">
          ${itemsRowsHtml}
        </table>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;font-size:13px;color:#d6d3d1;">
          <tr>
            <td style="padding:4px 0;">Subtotal</td>
            <td align="right" style="padding:4px 0;font-family:monospace;">${escapeHtml(formatInr(subtotal))}</td>
          </tr>
          ${
            discountAmount > 0
              ? `<tr>
                  <td style="padding:4px 0;color:#4ade80;">Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</td>
                  <td align="right" style="padding:4px 0;font-family:monospace;color:#4ade80;">-${escapeHtml(formatInr(discountAmount))}</td>
                </tr>`
              : ""
          }
          <tr>
            <td style="padding:4px 0;">Shipping</td>
            <td align="right" style="padding:4px 0;font-family:monospace;">${shippingCost > 0 ? escapeHtml(formatInr(shippingCost)) : "Free"}</td>
          </tr>
          ${
            taxAmount > 0
              ? `<tr>
                  <td style="padding:4px 0;">Tax / GST</td>
                  <td align="right" style="padding:4px 0;font-family:monospace;">${escapeHtml(formatInr(taxAmount))}</td>
                </tr>`
              : ""
          }
          <tr>
            <td style="padding:10px 0 4px 0;border-top:1px solid #262626;font-size:15px;font-weight:700;color:#f5f0e8;">Total Amount</td>
            <td align="right" style="padding:10px 0 4px 0;border-top:1px solid #262626;font-size:15px;font-weight:700;color:#4ade80;font-family:monospace;">${escapeHtml(formatInr(totalAmount))}</td>
          </tr>
        </table>

        <div style="margin-top:16px;padding:12px 14px;background-color:#171717;border:1px solid #262626;font-size:12px;color:#d6d3d1;">
          <p style="margin:3px 0;"><strong>Order Status:</strong> ${escapeHtml(humanizeToken(order.status || "pending"))}</p>
          <p style="margin:3px 0;"><strong>Payment:</strong> ${escapeHtml(String(order.paymentMethod || "cod").toUpperCase())} (${escapeHtml(humanizeToken(order.paymentStatus || "pending"))})</p>
          ${order.carrier ? `<p style="margin:3px 0;"><strong>Carrier:</strong> ${escapeHtml(order.carrier)}</p>` : ""}
          ${order.trackingNumber ? `<p style="margin:3px 0;"><strong>Tracking No:</strong> <span style="font-family:monospace;">${escapeHtml(order.trackingNumber)}</span></p>` : ""}
        </div>

        ${timelineHtml}
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${meta.headline} (${meta.label})`,
    `Order Ref: #${shortRef}`,
    previousStatus && previousStatus !== order.status
      ? `Status Change: ${humanizeToken(previousStatus)} -> ${humanizeToken(order.status)}`
      : "",
    "",
    `Customer: ${order.fullName || "Customer"}`,
    `Email: ${order.email || "Not provided"}`,
    `WhatsApp / Phone: ${formattedWhatsappDisplay}`,
    customerWhatsappUrl ? `Direct WhatsApp Link: ${customerWhatsappUrl}` : "",
    `Delivery Address: ${order.address || ""}, ${order.city || ""}${order.state ? `, ${order.state}` : ""} - ${order.postalCode || ""}`,
    "",
    "Items:",
    ...(resolvedItems.length > 0
      ? resolvedItems.map(
          (item, i) => `${i + 1}. ${item.name} x${item.qty} - ${formatInr(item.price * item.qty)}`,
        )
      : ["See admin dashboard"]),
    "",
    `Total Amount: ${formatInr(totalAmount)} (${String(order.paymentMethod || "cod").toUpperCase()} / ${humanizeToken(order.paymentStatus || "pending")})`,
    order.returnReason ? `Return Reason: ${humanizeToken(order.returnReason)}` : "",
    order.returnDetails ? `Return Note: ${order.returnDetails}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    subject,
    html,
    text,
    eventLabel: meta.label,
    customerWhatsappDigits,
    customerWhatsappUrl,
  };
}

/** Send an automated rich HTML order notification email through /api/order-email-alert. */
export async function dispatchOrderEmailNotification(params: {
  eventType: OrderEmailEventType;
  order: Partial<Order>;
  items?: WhatsappOrderItemInput[];
  previousStatus?: string;
  customerPhoneOverride?: string;
  settings?: ContactSettings | null;
}): Promise<{ sent: boolean; provider?: string; error?: string }> {
  if (typeof window === "undefined") {
    return { sent: false };
  }

  const settings = params.settings;
  if (settings && settings.emailNotificationsEnabled === false) {
    return { sent: false };
  }

  const built = buildOrderNotificationEmail({
    eventType: params.eventType,
    order: params.order,
    items: params.items,
    previousStatus: params.previousStatus,
    customerPhoneOverride: params.customerPhoneOverride,
    brandName: settings?.brandName || COMPANY_DETAILS.brandName,
  });

  try {
    const res = await fetch("/api/order-email-alert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        to: settings?.notificationEmail?.trim() || settings?.email?.trim() || "",
        fromEmail: settings?.emailSenderAddress?.trim() || "",
        resendApiKey: settings?.resendApiKey?.trim() || "",
        brevoApiKey: settings?.brevoApiKey?.trim() || "",
        webhookUrl: settings?.emailWebhookUrl?.trim() || "",
        subject: built.subject,
        html: built.html,
        text: built.text,
        eventType: params.eventType,
        order: params.order,
        items: params.items || [],
        customerWhatsappUrl: built.customerWhatsappUrl,
      }),
    });
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; provider?: string; error?: string }
      | null;
    if (!res.ok || !data?.ok) {
      return { sent: false, error: data?.error || "Email dispatch skipped or failed" };
    }
    return { sent: true, provider: data.provider };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
