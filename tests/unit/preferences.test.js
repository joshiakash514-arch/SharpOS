import test from "node:test";
import assert from "node:assert/strict";
import { readThemePreference, writeThemePreference } from "../../src/services/browser-preview-preferences.js";
function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem(key) { return values.has(key) ? values.get(key) : null; }, setItem(key, value) { values.set(key, String(value)); } };
}
test("theme preference defaults to Sakura", () => assert.equal(readThemePreference(createStorage()), "sakura"));
test("theme preference accepts Sakura and monochrome", () => {
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "sakura" })), "sakura");
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "monochrome" })), "monochrome");
});
test("legacy dark preference migrates to Sakura", () => assert.equal(readThemePreference(createStorage({ "sharpos-theme": "dark" })), "sakura"));
test("legacy light and invalid values fall back to Sakura", () => {
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "light" })), "sakura");
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "system" })), "sakura");
});
test("valid themes can be saved", () => {
  const storage = createStorage();
  assert.equal(writeThemePreference("monochrome", storage), true);
  assert.equal(readThemePreference(storage), "monochrome");
  assert.equal(writeThemePreference("sakura", storage), true);
  assert.equal(readThemePreference(storage), "sakura");
});
test("invalid themes are rejected without writing", () => {
  const storage = createStorage();
  assert.equal(writeThemePreference("light", storage), false);
  assert.equal(writeThemePreference("dark", storage), false);
  assert.equal(readThemePreference(storage), "sakura");
});
test("storage failures fall back safely", () => {
  const brokenStorage = { getItem() { throw new Error("storage unavailable"); }, setItem() { throw new Error("storage unavailable"); } };
  assert.equal(readThemePreference(brokenStorage), "sakura");
  assert.equal(writeThemePreference("sakura", brokenStorage), false);
});
