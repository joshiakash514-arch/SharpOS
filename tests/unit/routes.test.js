import test from "node:test";
import assert from "node:assert/strict";
import { APP_METADATA, ROUTES, isRouteId } from "../../src/config/app.js";

test("app metadata exposes the expected initial identity", () => {
  assert.equal(APP_METADATA.name, "SharpOS");
  assert.equal(APP_METADATA.defaultTheme, "sakura");
});

test("known host routes are registered", () => {
  assert.deepEqual(Object.keys(ROUTES), ["home", "library", "files", "recent", "settings"]);
  assert.equal(isRouteId("home"), true);
  assert.equal(isRouteId("settings"), true);
  assert.equal(isRouteId("files"), true);
});

test("unknown and invalid route identifiers are rejected", () => {
  assert.equal(isRouteId("not-a-route"), false);
  assert.equal(isRouteId(""), false);
  assert.equal(isRouteId(null), false);
  assert.equal(isRouteId({}), false);
});
