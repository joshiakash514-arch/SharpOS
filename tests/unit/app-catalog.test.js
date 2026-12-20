import test from "node:test";
import assert from "node:assert/strict";
import { APP_CATALOG, filterAppCatalog } from "../../src/apps/catalog.js";

test("first-party catalog contains unique app identities and accurate availability", () => {
  const ids = APP_CATALOG.map(app => app.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(APP_CATALOG.find(app => app.id === "file-manager").status, "demo");\n  assert.ok(APP_CATALOG.filter(app => app.id !== "file-manager").every(app => app.status === "planned"));
  assert.deepEqual(ids, ["file-manager", "theme-studio", "sakura-customizer"]);
});

test("catalog search matches names, descriptions, categories and tags", () => {
  assert.equal(filterAppCatalog(APP_CATALOG, { query: "storage" })[0].id, "file-manager");
  assert.equal(filterAppCatalog(APP_CATALOG, { query: "startup" })[0].id, "sakura-customizer");
  assert.equal(filterAppCatalog(APP_CATALOG, { query: "personalization" }).length, 2);
});

test("catalog category filter is applied with search", () => {
  const results = filterAppCatalog(APP_CATALOG, { query: "theme", category: "Personalization" });
  assert.deepEqual(results.map(app => app.id), ["theme-studio"]);
  assert.deepEqual(filterAppCatalog(APP_CATALOG, { category: "Unknown" }), []);
});

test("catalog sorting is stable and supports category grouping", async () => {
  const { sortAppCatalog } = await import("../../src/apps/catalog.js");
  assert.deepEqual(sortAppCatalog(APP_CATALOG).map(app => app.name), ["File Manager", "Sakura Customizer", "Theme Studio"]);
  assert.deepEqual(sortAppCatalog(APP_CATALOG, "category").map(app => app.id), ["sakura-customizer", "theme-studio", "file-manager"]);
});
