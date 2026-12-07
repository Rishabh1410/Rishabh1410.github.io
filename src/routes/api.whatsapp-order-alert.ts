import { createFileRoute } from "@tanstack/react-router";

interface WhatsappVaultSecrets {
  whatsappCallmebotKey?: string;
  whatsappWebhookUrl?: string;
}

async function fetchServerWhatsappSecrets(): Promise<WhatsappVaultSecrets> {
  const supabaseUrl = process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env?.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return {};

  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/private_settings?key=eq.whatsapp_secrets&select=content`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });
    if (!res.ok) return {};
    const rows = (await res.json()) as { content?: WhatsappVaultSecrets }[];
    return rows?.[0]?.content || {};
  } catch {
    return {};
  }
}

async function handleAlertRequest(request: Request): Promise<Response> {
  try {
    const payload = (await request.json().catch(() => null)) as {
      phone?: string;
      apiKey?: string;
      webhookUrl?: string;
      message?: string;
      order?: Record<string, unknown>;
      items?: unknown[];
    } | null;

    if (!payload || !payload.message) {
      return Response.json({ ok: false, error: "Missing order message payload" }, { status: 400 });
    }

    const vaultSecrets = await fetchServerWhatsappSecrets();
    const phone = String(payload.phone || process.env?.WHATSAPP_ADMIN_PHONE || "").replace(/\D/g, "");
    const apiKey = String(
      payload.apiKey || process.env?.CALLMEBOT_API_KEY || vaultSecrets.whatsappCallmebotKey || "",
    ).trim();
    const webhookUrl = String(
      payload.webhookUrl || process.env?.WHATSAPP_WEBHOOK_URL || vaultSecrets.whatsappWebhookUrl || "",
    ).trim();

    const channels: string[] = [];
    const errors: string[] = [];

    if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            event: "order.created",
            targetNumber: phone,
            message: payload.message,
            order: payload.order || null,
            items: payload.items || [],
            timestamp: new Date().toISOString(),
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          channels.push("webhook");
        } else {
          errors.push(`Webhook HTTP ${res.status}`);
        }
      } catch (err) {
        errors.push(`Webhook error: ${err instanceof Error ? err.message : "unknown"}`);
      } finally {
        clearTimeout(timer);
      }
    }

    if (phone && apiKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const endpoint = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(payload.message)}&apikey=${encodeURIComponent(apiKey)}`;
        const res = await fetch(endpoint, { signal: controller.signal });
        if (res.ok) {
          channels.push("callmebot");
        } else {
          errors.push(`CallMeBot HTTP ${res.status}`);
        }
      } catch (err) {
        errors.push(`CallMeBot error: ${err instanceof Error ? err.message : "unknown"}`);
      } finally {
        clearTimeout(timer);
      }
    }

    if (channels.length === 0) {
      return Response.json(
        {
          ok: false,
          channels,
          error:
            errors.join("; ") ||
            "No automated WhatsApp webhook or CallMeBot API key configured; client wa.me link active.",
        },
        { status: errors.length > 0 ? 502 : 200 },
      );
    }

    return Response.json({ ok: true, channels });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Server alert failure" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/whatsapp-order-alert")({
  server: {
    handlers: {
      GET: () => Response.json({ ok: true, service: "whatsapp-order-alert" }),
      POST: async ({ request }) => handleAlertRequest(request),
    },
  },
});
