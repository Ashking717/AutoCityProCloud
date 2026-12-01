"use client";

import { useEffect } from "react";
import { getStoredAppearanceMode, resolveAppearanceIsDark, useAppearanceMode } from "@/lib/theme/appearanceMode";
import { isVisualThemeKey, VISUAL_THEME_STORAGE_KEY } from "@/lib/theme/visualThemes";

export default function VisualThemeProvider() {
  const { isDark } = useAppearanceMode();

  useEffect(() => {
    // Resolve storage directly on mount as the hook hydrates from its server snapshot.
    const dark = resolveAppearanceIsDark(getStoredAppearanceMode());
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.appearance = dark ? "dark" : "light";
  }, [isDark]);

  useEffect(() => {
    const syncAccent = () => {
      let theme = null;
      try {
        theme = window.localStorage.getItem(VISUAL_THEME_STORAGE_KEY);
      } catch {
        // The default palette is also available without browser storage.
      }
      document.documentElement.dataset.visualTheme = isVisualThemeKey(theme) ? theme : "original";
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--ac-action").trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", accent);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === VISUAL_THEME_STORAGE_KEY || event.key === null) syncAccent();
    };
    syncAccent();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("autocity-theme-change", syncAccent);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("autocity-theme-change", syncAccent);
    };
  }, []);
  return null;
}
