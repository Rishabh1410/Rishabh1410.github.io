import { useState, useEffect } from "react";
import { adminService, DEFAULT_SECTION_VISIBILITY } from "@/services/adminService";
import { HomepageSectionVisibility } from "@/types";

/**
 * Reusable hook to access and subscribe to homepage section visibility toggles.
 * SSR-safe, synchronizing across storage and window events.
 */
export function useSectionVisibility(): HomepageSectionVisibility {
  const [visibility, setVisibility] = useState<HomepageSectionVisibility>(
    DEFAULT_SECTION_VISIBILITY,
  );

  useEffect(() => {
    setVisibility(adminService.getSectionVisibility());

    const handleSync = () => {
      setVisibility(adminService.getSectionVisibility());
    };

    window.addEventListener("root-visibility-change", handleSync);
    window.addEventListener("storage", handleSync);

    return () => {
      window.removeEventListener("root-visibility-change", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  return visibility;
}
