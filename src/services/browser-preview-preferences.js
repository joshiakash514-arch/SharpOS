import { APP_METADATA } from "../config/app.js";

const VALID_THEMES = new Set(["sakura", "monochrome"]);

/**
 * Browser-only preference adapter for the Product UI preview.
 * Production platform preferences must be supplied by the injected host.
 */
export function createBrowserPreviewPreferences(storage) {
  function getTheme() {
    try {
      const target = storage ?? globalThis.localStorage;
      const storedTheme = target?.getItem(APP_METADATA.themeStorageKey);
      if (storedTheme === "dark") return "sakura";
      return VALID_THEMES.has(storedTheme) ? storedTheme : APP_METADATA.defaultTheme;
    } catch {
      return APP_METADATA.defaultTheme;
    }
  }

  function setTheme(theme) {
    if (!VALID_THEMES.has(theme)) return false;
    try {
      const target = storage ?? globalThis.localStorage;
      target?.setItem(APP_METADATA.themeStorageKey, theme);
      return Boolean(target);
    } catch {
      return false;
    }
  }

  return Object.freeze({ getTheme, setTheme });
}

const browserPreferences = createBrowserPreviewPreferences();

export function readThemePreference(storage) {
  if (storage === undefined) return browserPreferences.getTheme();
  return createBrowserPreviewPreferences(storage).getTheme();
}

export function writeThemePreference(theme, storage) {
  if (storage === undefined) return browserPreferences.setTheme(theme);
  return createBrowserPreviewPreferences(storage).setTheme(theme);
}
