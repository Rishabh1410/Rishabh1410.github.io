import { useState, useEffect } from "react";
import { adminService, DEFAULT_CONTACT_SETTINGS } from "@/services/adminService";
import { ContactSettings } from "@/types";

/**
 * Reusable hook to access and subscribe to administrative contact settings.
 * Safe for SSR hydration, syncing with localStorage and custom broadcast events.
 */
export function useContactSettings(): ContactSettings {
  const [settings, setSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);

  useEffect(() => {
    // Sync actual stored settings once mounted on client
    setSettings(adminService.getContactSettings());

    const handleSync = (e?: Event) => {
      const customEvent = e as CustomEvent<ContactSettings> | undefined;
      if (customEvent?.detail) {
        setSettings(customEvent.detail);
      } else {
        setSettings(adminService.getContactSettings());
      }
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener("root-settings-change", handleSync);

    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("root-settings-change", handleSync);
    };
  }, []);

  return settings;
}
