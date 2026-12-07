import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function handleWhatsappOrderAlert(request: Request): Promise<Response> {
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

    const phone = String(payload.phone || process.env?.WHATSAPP_ADMIN_PHONE || "").replace(/\D/g, "");
    const apiKey = String(payload.apiKey || process.env?.CALLMEBOT_API_KEY || "").trim();
    const webhookUrl = String(
      payload.webhookUrl || process.env?.WHATSAPP_WEBHOOK_URL || "",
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

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function addCacheHeaders(request: Request, response: Response): Response {
  if (response.status !== 200) return response;

  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();

  const isStaticAsset =
    path.endsWith(".js") ||
    path.endsWith(".css") ||
    path.endsWith(".png") ||
    path.endsWith(".jpg") ||
    path.endsWith(".jpeg") ||
    path.endsWith(".webp") ||
    path.endsWith(".svg") ||
    path.endsWith(".ico") ||
    path.endsWith(".woff") ||
    path.endsWith(".woff2") ||
    path.endsWith(".ttf");

  if (isStaticAsset) {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/whatsapp-order-alert" && request.method === "POST") {
        return await handleWhatsappOrderAlert(request);
      }

      const handler = await getServerEntry();
      const rawResponse = await handler.fetch(request, env, ctx);
      const cachedResponse = addCacheHeaders(request, rawResponse);
      return await normalizeCatastrophicSsrResponse(cachedResponse);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
