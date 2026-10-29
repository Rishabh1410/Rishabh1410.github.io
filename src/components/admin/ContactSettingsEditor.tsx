import { useState } from "react";
import { adminService } from "@/services/adminService";
import { ContactSettings } from "@/types";
import { showToast } from "@/lib/toast";

export function ContactSettingsEditor() {
  const [settings, setSettings] = useState<ContactSettings>(adminService.getContactSettings());

  const handleSave = () => {
    adminService.saveContactSettings(settings);
    showToast.success("Contact settings updated successfully!");
  };

  return (
    <div className="bg-bone p-6 rounded-lg shadow-sm border border-hairline">
      <h2 className="text-xl font-display text-ink mb-6">Contact Information</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink">Email</label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            className="w-full p-2 border border-hairline rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink">Instagram URL</label>
          <input
            type="url"
            value={settings.instagramUrl}
            onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
            className="w-full p-2 border border-hairline rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink">Phone</label>
          <input
            type="text"
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            className="w-full p-2 border border-hairline rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink">Address</label>
          <textarea
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            className="w-full p-2 border border-hairline rounded"
          />
        </div>
        <button
          onClick={handleSave}
          className="bg-ink text-bone px-4 py-2 rounded hover:bg-ink/90 transition-colors"
        >
          Save Settings
        </button>
      </div>
    </div>
  );
}
