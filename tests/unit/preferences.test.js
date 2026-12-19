import test from "node:test";
import assert from "node:assert/strict";
import { readThemePreference, writeThemePreference } from "../../src/services/preferences.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test("theme preference defaults to dark when no value is saved", () => {
  assert.equal(readThemePreference(createStorage()), "dark");
});

test("theme preference accepts a saved light or dark value", () => {
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "light" })), "light");
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "dark" })), "dark");
});

test("invalid saved theme values fall back to dark", () => {
  assert.equal(readThemePreference(createStorage({ "sharpos-theme": "system" })), "dark");
});

test("valid theme preferences can be saved", () => {
  const storage = createStorage();
  assert.equal(writeThemePreference("light", storage), true);
  assert.equal(readThemePreference(storage), "light");
});

test("invalid theme preferences are rejected without writing", () => {
  const storage = createStorage();
  assert.equal(writeThemePreference("system", storage), false);
  assert.equal(readThemePreference(storage), "dark");
});

test("storage failures fall back safely", () => {
  const brokenStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("storage unavailable"); }
  };
  assert.equal(readThemePreference(brokenStorage), "dark");
  assert.equal(writeThemePreference("light", brokenStorage), false);
});
