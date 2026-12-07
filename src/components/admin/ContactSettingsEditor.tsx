import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { ContactSettings } from "@/types";
import { showToast } from "@/lib/toast";
import { dispatchServerWhatsappAlert, normalizeWhatsappNumber } from "@/lib/whatsapp";
import { dispatchOrderEmailNotification } from "@/lib/orderEmail";
import {
  MessageCircle,
  Mail,
  Phone,
  Instagram,
  MapPin,
  Save,
  Webhook,
  KeyRound,
  Send,
  Loader2,
  Store,
} from "lucide-react";

/** Dark-themed admin panel for storefront contact, email order alerts & WhatsApp notifications. */
export function ContactSettingsEditor() {
  const [settings, setSettings] = useState<ContactSettings>(adminService.getContactSettings());
  const [saving, setSaving] = useState(false);
  const [testingWhatsapp, setTestingWhatsapp] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);

  useEffect(() => {
    setSettings(adminService.getContactSettings());
    adminService.loadPrivateSettingsAsync().then((secrets) => {
      setSettings((prev) => ({
        ...prev,
        whatsappCallmebotKey: secrets.whatsappCallmebotKey || prev.whatsappCallmebotKey || "",
        whatsappWebhookUrl: secrets.whatsappWebhookUrl || prev.whatsappWebhookUrl || "",
        resendApiKey: secrets.resendApiKey || prev.resendApiKey || "",
        brevoApiKey: secrets.brevoApiKey || prev.brevoApiKey || "",
        emailWebhookUrl: secrets.emailWebhookUrl || prev.emailWebhookUrl || "",
      }));
    });
  }, []);

  const normalizedWhatsapp = normalizeWhatsappNumber(settings.whatsappNumber);

  const handleWhatsappNumberChange = (value: string) => {
    const normalized = normalizeWhatsappNumber(value);
    setSettings((prev) => ({
      ...prev,
      whatsappNumber: value,
      // Auto-enable WhatsApp routing when admin enters a valid number so alerts never fail silently
      whatsappOrdersEnabled: normalized ? true : prev.whatsappOrdersEnabled,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settings.whatsappOrdersEnabled && !normalizedWhatsapp) {
      showToast.error(
        "Invalid WhatsApp Number",
        "Enter a valid WhatsApp number with country code (e.g. +91 9876543210).",
      );
      return;
    }

    const cleanSettings: ContactSettings = {
      ...settings,
      brandName: (settings.brandName || "").trim(),
      tagline: (settings.tagline || "").trim(),
      gstin: (settings.gstin || "").trim().toUpperCase(),
      defaultCarrier: (settings.defaultCarrier || "").trim(),
      email: (settings.email || "").trim(),
      phone: (settings.phone || "").trim(),
      instagramUrl: (settings.instagramUrl || "").trim(),
      address: (settings.address || "").trim(),
      whatsappNumber: (settings.whatsappNumber || "").trim(),
      whatsappOrdersEnabled: Boolean(settings.whatsappOrdersEnabled && normalizedWhatsapp),
      whatsappCallmebotKey: (settings.whatsappCallmebotKey || "").trim(),
      whatsappWebhookUrl: (settings.whatsappWebhookUrl || "").trim(),
      emailNotificationsEnabled: settings.emailNotificationsEnabled !== false,
      notificationEmail: (settings.notificationEmail || settings.email || "").trim(),
      emailSenderAddress: (settings.emailSenderAddress || "").trim(),
      resendApiKey: (settings.resendApiKey || "").trim(),
      brevoApiKey: (settings.brevoApiKey || "").trim(),
      emailWebhookUrl: (settings.emailWebhookUrl || "").trim(),
    };

    setSaving(true);
    try {
      const result = await adminService.saveContactSettingsAsync(cleanSettings);
      setSettings(cleanSettings);
      if (result.error) {
        showToast.warning(
          "Saved Locally (Supabase Warning)",
          `${result.error} — ensure you are signed in as Admin.`,
        );
      } else {
        showToast.success("Contact & WhatsApp Settings Saved", "Synced live to storefront & Supabase.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestWhatsapp = async () => {
    if (!normalizedWhatsapp) {
      showToast.error("Missing Number", "Enter your WhatsApp number first before testing.");
      return;
    }

    const testSettings: ContactSettings = {
      ...settings,
      whatsappOrdersEnabled: true,
      whatsappNumber: settings.whatsappNumber?.trim(),
    };

    setTestingWhatsapp(true);
    try {
      const sampleOrder = {
        id: `test-${Date.now().toString(36)}`,
        fullName: "Test Order Preview",
        phone: normalizedWhatsapp,
        email: settings.email || "root.truly@gmail.com",
        address: "Storefront Verification",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400001",
        paymentMethod: "cod" as const,
        paymentStatus: "pending" as const,
        totalAmount: 1450,
      };
      const result = await dispatchServerWhatsappAlert(
        sampleOrder,
        [{ name: "Glow Drops (15 ml)", qty: 1, price: 1450 }],
        testSettings,
      );

      if (result.sent) {
        showToast.success(
          "Test Alert Sent",
          `Dispatched via ${result.channels.join(" & ")} to +${normalizedWhatsapp}.`,
        );
      } else {
        const waTestUrl = `https://wa.me/${normalizedWhatsapp}?text=${encodeURIComponent(
          "*Test Order Alert — Root*\nWhatsApp routing is active and connected!",
        )}`;
        window.open(waTestUrl, "_blank", "noopener,noreferrer");
        showToast.info(
          "Opened wa.me Test Link",
          "For silent background pushes without customer interaction, add a CallMeBot API key or Webhook URL below.",
        );
      }
    } finally {
      setTestingWhatsapp(false);
    }
  };

  const handleTestEmail = async () => {
    const recipient = (settings.notificationEmail || settings.email || "").trim();
    if (!recipient) {
      showToast.error("Missing Recipient Email", "Enter an alert recipient email first.");
      return;
    }

    setTestingEmail(true);
    try {
      const sampleOrder = {
        id: `test-${Date.now().toString(36)}`,
        fullName: "Aarav Sharma (Test Customer)",
        phone: normalizedWhatsapp || "9876543210",
        email: recipient,
        address: "102 Marine Drive",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400020",
        paymentMethod: "cod" as const,
        paymentStatus: "pending" as const,
        status: "pending" as const,
        totalAmount: 1450,
      };
      const result = await dispatchOrderEmailNotification({
        eventType: "order_placed",
        order: sampleOrder,
        items: [{ name: "Glow Drops (15 ml)", qty: 1, price: 1450 }],
        settings: {
          ...settings,
          emailNotificationsEnabled: true,
          notificationEmail: recipient,
        },
      });
      if (result.sent) {
        showToast.success(
          "Test Order Email Sent",
          `Dispatched via ${result.provider || "email"} to ${recipient} with direct WhatsApp button.`,
        );
      } else {
        showToast.error(
          "Email Not Configured",
          result.error || "Add a Resend Key, Brevo Key, or Google Apps Script Webhook first.",
        );
      }
    } finally {
      setTestingEmail(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 animate-fade-in text-xs text-bone">
      <div className="border-b border-hairline pb-4">
        <h3 className="font-display text-xl text-bone">Contact & WhatsApp Order Settings</h3>
        <p className="text-[10px] text-bone/45 tracking-wider mt-1 uppercase font-mono">
          Manage footer/contact details and automated WhatsApp order alerts
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Brand & Storefront contact fields */}
        <div className="lg:col-span-6 bg-charcoal/40 border border-hairline p-6 space-y-5">
          <p className="eyebrow text-bone/60">Brand Identity & Public Contact</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-bone/70 mb-2">
                <Store className="w-3.5 h-3.5 text-emerald" /> Brand Name
              </label>
              <input
                type="text"
                value={settings.brandName || ""}
                onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                placeholder="Root"
                className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-bone/70 mb-2">
                Default Shipping Courier
              </label>
              <input
                type="text"
                value={settings.defaultCarrier || ""}
                onChange={(e) => setSettings({ ...settings, defaultCarrier: e.target.value })}
                placeholder="Standard Courier / Delhivery"
                className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-bone/70 mb-2">
                Footer Tagline
              </label>
              <input
                type="text"
                value={settings.tagline || ""}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                placeholder="Pure. Gentle. Honest. Truly Natural."
                className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-bone/70 mb-2">
                GSTIN (Tax Invoice)
              </label>
              <input
                type="text"
                value={settings.gstin || ""}
                onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                placeholder="Optional GST number"
                className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-bone/70 mb-2">
              <Mail className="w-3.5 h-3.5 text-emerald" /> Support Email
            </label>
            <input
              type="email"
              value={settings.email || ""}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              placeholder="root.truly@gmail.com"
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-bone/70 mb-2">
              <Phone className="w-3.5 h-3.5 text-emerald" /> Support Phone
            </label>
            <input
              type="text"
              value={settings.phone || ""}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              placeholder="+91 ..."
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-bone/70 mb-2">
              <Instagram className="w-3.5 h-3.5 text-emerald" /> Instagram URL
            </label>
            <input
              type="url"
              value={settings.instagramUrl || ""}
              onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/yourhandle"
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-bone/70 mb-2">
              <MapPin className="w-3.5 h-3.5 text-emerald" /> Studio / Return Address
            </label>
            <textarea
              rows={3}
              value={settings.address || ""}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              placeholder="Handcrafted in small batches · India"
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs"
            />
          </div>
        </div>

        {/* Right column: WhatsApp Orders Routing */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-charcoal/40 border border-emerald/25 p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald" />
                <p className="eyebrow text-emerald">WhatsApp Order Routing</p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(settings.whatsappOrdersEnabled)}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappOrdersEnabled: e.target.checked })
                  }
                  className="accent-emerald w-4 h-4"
                />
                <span className="text-[10px] uppercase tracking-wider font-semibold text-bone">
                  {settings.whatsappOrdersEnabled ? "Active" : "Disabled"}
                </span>
              </label>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-bone/70 mb-2">
                Single Destination WhatsApp Number (with Country Code)
              </label>
              <input
                type="tel"
                value={settings.whatsappNumber || ""}
                onChange={(e) => handleWhatsappNumberChange(e.target.value)}
                placeholder="10-digit mobile or +91 ..."
                className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
              />
              {normalizedWhatsapp ? (
                <p className="text-[10px] text-emerald font-mono mt-1.5">
                  Routing target: +{normalizedWhatsapp} (wa.me/{normalizedWhatsapp})
                </p>
              ) : (
                <p className="text-[10px] text-bone/45 mt-1.5">
                  10-digit Indian numbers default to +91 automatically.
                </p>
              )}
            </div>

            <div className="border-t border-hairline pt-4 space-y-4">
              <p className="text-[10px] uppercase tracking-wider text-emerald font-semibold">
                Silent Background Auto-Send (Admin-Only Private Vault)
              </p>
              <p className="text-[11px] text-bone/60 leading-relaxed">
                Standard <span className="font-mono text-bone">wa.me</span> links open WhatsApp on
                checkout. CallMeBot API keys and Webhooks below are stored inside{" "}
                <span className="font-mono text-emerald">private_settings</span> (accessible only to
                verified Admins, never exposed to public browsers).
              </p>

              <div>
                <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-bone/70 mb-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald" /> CallMeBot Free API Key (Optional)
                </label>
                <input
                  type="text"
                  value={settings.whatsappCallmebotKey || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappCallmebotKey: e.target.value })
                  }
                  placeholder="Paste CallMeBot API key for instant free pushes"
                  className="w-full px-3.5 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
                <p className="text-[10px] text-bone/45 mt-1">
                  Setup: message <span className="font-mono text-bone">I allow callmebot to send me messages</span> to CallMeBot (<span className="font-mono">+34 644 71 81 99</span>) on WhatsApp to get your free key.
                </p>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-bone/70 mb-1.5">
                  <Webhook className="w-3.5 h-3.5 text-emerald" /> Webhook URL (Optional: Make / Zapier / n8n)
                </label>
                <input
                  type="url"
                  value={settings.whatsappWebhookUrl || ""}
                  onChange={(e) => setSettings({ ...settings, whatsappWebhookUrl: e.target.value })}
                  placeholder="https://hook.eu2.make.com/..."
                  className="w-full px-3.5 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 px-5 bg-emerald hover:bg-forest disabled:opacity-50 text-bone text-[11px] tracking-[0.2em] uppercase font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Settings
              </button>

              <button
                type="button"
                disabled={testingWhatsapp || !normalizedWhatsapp}
                onClick={handleTestWhatsapp}
                className="px-4 py-3 border border-emerald/40 hover:bg-emerald/15 disabled:opacity-40 text-emerald text-[10px] tracking-widest uppercase font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {testingWhatsapp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Test WhatsApp
              </button>
            </div>
          </div>

          {/* Order Email Notifications Card */}
          <div className="bg-charcoal/40 border border-emerald/25 p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald" />
                <p className="eyebrow text-emerald">Order &amp; Return Email Notifications</p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={settings.emailNotificationsEnabled !== false}
                  onChange={(e) =>
                    setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })
                  }
                  className="accent-emerald w-4 h-4"
                />
                <span className="text-[10px] uppercase tracking-wider font-semibold text-bone">
                  {settings.emailNotificationsEnabled !== false ? "Active" : "Disabled"}
                </span>
              </label>
            </div>

            <p className="text-[11px] text-bone/65 leading-relaxed">
              Automatically emails you full order items, customer address, return reasons, customer
              WhatsApp number, and a clickable{" "}
              <span className="text-emerald font-semibold">Message Customer on WhatsApp</span>{" "}
              button whenever a new order is placed or an existing order changes (status update,
              cancellation, or return request).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-bone/70 mb-1.5">
                  Admin Alert Recipient Email
                </label>
                <input
                  type="email"
                  value={settings.notificationEmail || settings.email || ""}
                  onChange={(e) => setSettings({ ...settings, notificationEmail: e.target.value })}
                  placeholder="root.truly@gmail.com"
                  className="w-full px-3 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-bone/70 mb-1.5">
                  Sender From Email (Optional)
                </label>
                <input
                  type="email"
                  value={settings.emailSenderAddress || ""}
                  onChange={(e) => setSettings({ ...settings, emailSenderAddress: e.target.value })}
                  placeholder="orders@yourdomain.com"
                  className="w-full px-3 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>
            </div>

            <div className="border-t border-hairline pt-4 space-y-3">
              <p className="text-[10px] uppercase tracking-wider text-bone/70 font-semibold">
                Configure 1 Free Email Provider (Stored in Private Vault)
              </p>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-bone/65 mb-1">
                  Option 1: Resend API Key (Free · 100/day, zero DNS setup to your own email)
                </label>
                <input
                  type="password"
                  value={settings.resendApiKey || ""}
                  onChange={(e) => setSettings({ ...settings, resendApiKey: e.target.value })}
                  placeholder="re_..."
                  className="w-full px-3 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-bone/65 mb-1">
                  Option 2: Brevo API Key (Free · 300/day with Gmail sender)
                </label>
                <input
                  type="password"
                  value={settings.brevoApiKey || ""}
                  onChange={(e) => setSettings({ ...settings, brevoApiKey: e.target.value })}
                  placeholder="xkeysib-..."
                  className="w-full px-3 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-bone/65 mb-1">
                  Option 3: Google Apps Script / Make / Zapier Email Webhook (Free Gmail)
                </label>
                <input
                  type="url"
                  value={settings.emailWebhookUrl || ""}
                  onChange={(e) => setSettings({ ...settings, emailWebhookUrl: e.target.value })}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 bg-ink border border-hairline text-bone placeholder:text-bone/30 focus:border-emerald focus:outline-none text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 px-5 bg-emerald hover:bg-forest disabled:opacity-50 text-bone text-[10px] tracking-[0.2em] uppercase font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Email Settings
              </button>
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleTestEmail}
                className="px-4 py-2.5 border border-emerald/40 hover:bg-emerald/15 disabled:opacity-40 text-emerald text-[10px] tracking-widest uppercase font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {testingEmail ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Mail className="w-3.5 h-3.5" />
                )}
                Send Test Order Email
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
