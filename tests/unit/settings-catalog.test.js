import test from "node:test";
import assert from "node:assert/strict";
import { SETTINGS_CATEGORIES, filterSettingsCategories, getSettingsCategory } from "../../src/settings/catalog.js";

test("settings catalog contains the eight documented categories in order", () => {
  assert.deepEqual(SETTINGS_CATEGORIES.map(category => category.name), ["Appearance", "Apps", "Permissions", "Storage", "Notifications", "Security & Privacy", "System", "About"]);
});

test("settings search matches category names, descriptions and grouped settings", () => {
  assert.equal(filterSettingsCategories(SETTINGS_CATEGORIES, "wallpaper")[0].id, "appearance");
  assert.equal(filterSettingsCategories(SETTINGS_CATEGORIES, "backup")[0].id, "storage");
  assert.equal(filterSettingsCategories(SETTINGS_CATEGORIES, "privacy")[0].id, "security");
});

test("settings search is case-insensitive and returns all categories for an empty query", () => {
  assert.equal(filterSettingsCategories(SETTINGS_CATEGORIES, "APPS")[0].id, "apps");
  assert.equal(filterSettingsCategories().length, 8);
});

test("unknown settings categories return null", () => {
  assert.equal(getSettingsCategory("unknown"), null);
  assert.equal(getSettingsCategory("appearance").name, "Appearance");
});
