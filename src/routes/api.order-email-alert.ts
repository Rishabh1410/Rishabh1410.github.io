import { createFileRoute } from "@tanstack/react-router";
import { COMPANY_DETAILS } from "@/lib/constants";

interface EmailVaultSecrets {
  resendApiKey?: string;
  brevoApiKey?: string;
  emailWebhookUrl?: string;
}

interface PublicContactEmailConfig {
  email?: string;
  notificationEmail?: string;
  emailNotificationsEnabled?: boolean;
  emailSenderAddress?: string;
}

async function fetchEmailVaultSecrets(): Promise<EmailVaultSecrets> {
  const supabaseUrl = process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env?.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return {};

  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/private_settings?key=eq.email_secrets&select=content`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });
    if (!res.ok) return {};
    const rows = (await res.json()) as { content?: EmailVaultSecrets }[];
    return rows?.[0]?.content || {};
  } catch {
    return {};
  }
}

async function fetchPublicEmailContactConfig(): Promise<PublicContactEmailConfig> {
  const supabaseUrl = process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL;
  const anonKey = process.env?.SUPABASE_ANON_KEY || process.env?.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return {};

  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/homepage_content?key=eq.contact_settings&select=content`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
    });
    if (!res.ok) return {};
    const rows = (await res.json()) as { content?: PublicContactEmailConfig }[];
    return rows?.[0]?.content || {};
  } catch {
    return {};
  }
}

async function handleEmailAlertRequest(request: Request): Promise<Response> {
  try {
    const payload = (await request.json().catch(() => null)) as {
      to?: string;
      fromEmail?: string;
      resendApiKey?: string;
      brevoApiKey?: string;
      webhookUrl?: string;
      subject?: string;
      html?: string;
      text?: string;
      eventType?: string;
      order?: Record<string, unknown>;
      items?: unknown[];
      customerWhatsappUrl?: string | null;
    } | null;

    if (!payload || !payload.subject || (!payload.html && !payload.text)) {
      return Response.json(
        { ok: false, error: "Missing email subject or content payload" },
        { status: 400 },
      );
    }

    const [vaultSecrets, publicConfig] = await Promise.all([
      fetchEmailVaultSecrets(),
      fetchPublicEmailContactConfig(),
    ]);

    if (publicConfig.emailNotificationsEnabled === false && !payload.to) {
      return Response.json({ ok: false, error: "Order email notifications are disabled." });
    }

    const recipientEmail = String(
      payload.to ||
        process.env?.ORDER_NOTIFICATION_EMAIL ||
        publicConfig.notificationEmail ||
        publicConfig.email ||
        COMPANY_DETAILS.supportEmail,
    ).trim();

    const senderEmail = String(
      payload.fromEmail ||
        process.env?.ORDER_EMAIL_FROM ||
        publicConfig.emailSenderAddress ||
        "",
    ).trim();

    const resendKey = String(
      payload.resendApiKey || process.env?.RESEND_API_KEY || vaultSecrets.resendApiKey || "",
    ).trim();

    const brevoKey = String(
      payload.brevoApiKey || process.env?.BREVO_API_KEY || vaultSecrets.brevoApiKey || "",
    ).trim();

    const webhookUrl = String(
      payload.webhookUrl ||
        process.env?.ORDER_EMAIL_WEBHOOK_URL ||
        vaultSecrets.emailWebhookUrl ||
        "",
    ).trim();

    const customerReplyEmail =
      typeof payload.order?.email === "string" ? payload.order.email.trim() : "";

    const errors: string[] = [];

    // 1. Custom Email Webhook / Free Google Apps Script Gmail Mailer
    if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            to: recipientEmail,
            from: senderEmail || recipientEmail,
            replyTo: customerReplyEmail || undefined,
            subject: payload.subject,
            html: payload.html,
            text: payload.text,
            eventType: payload.eventType || "order_updated",
            order: payload.order || null,
            items: payload.items || [],
            customerWhatsappUrl: payload.customerWhatsappUrl || null,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          return Response.json({ ok: true, provider: "webhook", to: recipientEmail });
        }
        errors.push(`Webhook HTTP ${res.status}`);
      } catch (err) {
        errors.push(`Webhook error: ${err instanceof Error ? err.message : "unknown"}`);
      } finally {
        clearTimeout(timer);
      }
    }

    // 2. Resend REST API (Free tier: 100 emails/day)
    if (resendKey && recipientEmail) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            Authorization: `Bearer ${resendKey}`,
          },
          body: JSON.stringify({
            from: senderEmail || `${COMPANY_DETAILS.brandName} Orders <onboarding@resend.dev>`,
            to: [recipientEmail],
            ...(customerReplyEmail ? { reply_to: customerReplyEmail } : {}),
            subject: payload.subject,
            html: payload.html,
            text: payload.text,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          return Response.json({ ok: true, provider: "resend", to: recipientEmail });
        }
        const errBody = await res.text().catch(() => "");
        errors.push(`Resend HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 140)}` : ""}`);
      } catch (err) {
        errors.push(`Resend error: ${err instanceof Error ? err.message : "unknown"}`);
      } finally {
        clearTimeout(timer);
      }
    }

    // 3. Brevo REST API (Free tier: 300 emails/day, works with verified Gmail)
    if (brevoKey && recipientEmail) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "api-key": brevoKey,
          },
          body: JSON.stringify({
            sender: {
              name: `${COMPANY_DETAILS.brandName} Orders`,
              email: senderEmail || recipientEmail,
            },
            to: [{ email: recipientEmail }],
            ...(customerReplyEmail ? { replyTo: { email: customerReplyEmail } } : {}),
            subject: payload.subject,
            htmlContent: payload.html,
            textContent: payload.text,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          return Response.json({ ok: true, provider: "brevo", to: recipientEmail });
        }
        const errBody = await res.text().catch(() => "");
        errors.push(`Brevo HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 140)}` : ""}`);
      } catch (err) {
        errors.push(`Brevo error: ${err instanceof Error ? err.message : "unknown"}`);
      } finally {
        clearTimeout(timer);
      }
    }

    return Response.json(
      {
        ok: false,
        error:
          errors.join("; ") ||
          "No email provider configured (set Resend API Key, Brevo API Key, or Email Webhook in Admin -> Contact & Settings).",
      },
      { status: errors.length > 0 ? 502 : 200 },
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Server email alert failure" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/order-email-alert")({
  server: {
    handlers: {
      GET: () => Response.json({ ok: true, service: "order-email-alert" }),
      POST: async ({ request }) => handleEmailAlertRequest(request),
    },
  },
});
