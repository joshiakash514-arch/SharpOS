import { APP_METADATA } from "../config/app.js";
const VALID_THEMES = new Set(["sakura", "monochrome"]);
export function readThemePreference(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const storedTheme = target?.getItem(APP_METADATA.themeStorageKey);
    if (storedTheme === "dark") return "sakura";
    return VALID_THEMES.has(storedTheme) ? storedTheme : APP_METADATA.defaultTheme;
  } catch { return APP_METADATA.defaultTheme; }
}
export function writeThemePreference(theme, storage) {
  if (!VALID_THEMES.has(theme)) return false;
  try {
    const target = storage ?? globalThis.localStorage;
    target?.setItem(APP_METADATA.themeStorageKey, theme);
    return Boolean(target);
  } catch { return false; }
}
