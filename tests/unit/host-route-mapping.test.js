import test from "node:test";
import assert from "node:assert/strict";
import { HOST_ROUTE_IDS } from "../../src/core/route-catalogue.js";
import { mapHostRouteToUiRoute, mapUiRouteToHostRoute } from "../../src/navigation/host-route-mapping.js";

test("maps Product UI routes to stable Core route IDs", () => {
  assert.deepEqual(mapUiRouteToHostRoute("home"), { routeId: HOST_ROUTE_IDS.HOME, params: {} });
  assert.deepEqual(mapUiRouteToHostRoute("library"), { routeId: HOST_ROUTE_IDS.APP_LIBRARY, params: {} });
  assert.deepEqual(mapUiRouteToHostRoute("recent"), { routeId: HOST_ROUTE_IDS.RECENT_APPS, params: {} });
  assert.deepEqual(mapUiRouteToHostRoute("settings"), { routeId: HOST_ROUTE_IDS.SETTINGS, params: {} });
});

test("keeps Settings categories as validated settings.root parameters", () => {
  assert.deepEqual(mapUiRouteToHostRoute("settings", "appearance"), {
    routeId: HOST_ROUTE_IDS.SETTINGS, params: { categoryId: "appearance" }
  });
  assert.deepEqual(mapHostRouteToUiRoute({
    routeId: HOST_ROUTE_IDS.SETTINGS, params: { categoryId: "about" }
  }), { route: "settings", settingsCategory: "about" });
  assert.throws(() => mapUiRouteToHostRoute("settings", "unknown"), /category is invalid/);
  assert.throws(() => mapHostRouteToUiRoute({
    routeId: HOST_ROUTE_IDS.SETTINGS, params: { categoryId: "unknown" }
  }), /invalid Settings category/);
});

test("File Manager remains a local Product UI view, not a Core route", () => {
  assert.equal(mapUiRouteToHostRoute("files"), null);
});

test("rejects unknown route mappings", () => {
  assert.throws(() => mapUiRouteToHostRoute("ghost-route"), /not supported/);
  assert.throws(() => mapHostRouteToUiRoute({ routeId: "unknown.route", params: {} }), /not supported/);
});
