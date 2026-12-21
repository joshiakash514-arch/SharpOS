import { APP_METADATA } from "../config/app.js";

const VALID_THEMES = new Set(["sakura", "monochrome"]);

/**
 * Browser-only preference adapter for the Product UI preview.
 * Production platform preferences must be supplied by the injected host.
 */
export function createBrowserPreviewPreferences(storage = globalThis.localStorage) {
  function getTheme() {
    try {
      const storedTheme = storage?.getItem(APP_METADATA.themeStorageKey);
      if (storedTheme === "dark") return "sakura";
      return VALID_THEMES.has(storedTheme) ? storedTheme : APP_METADATA.defaultTheme;
    } catch {
      return APP_METADATA.defaultTheme;
    }
  }

  function setTheme(theme) {
    if (!VALID_THEMES.has(theme)) return false;
    try {
      storage?.setItem(APP_METADATA.themeStorageKey, theme);
      return Boolean(storage);
    } catch {
      return false;
    }
  }

  return Object.freeze({ getTheme, setTheme });
}

const browserPreferences = createBrowserPreviewPreferences();

export function readThemePreference() {
  return browserPreferences.getTheme();
}

export function writeThemePreference(theme) {
  return browserPreferences.setTheme(theme);
}
