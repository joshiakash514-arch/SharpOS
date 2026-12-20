import test from "node:test";
import assert from "node:assert/strict";
import { createNavigationController } from "../../src/navigation/navigation-controller.js";

test("navigation starts at Home and validates route destinations", () => {
  const navigation = createNavigationController();
  assert.deepEqual(navigation.getCurrent(), { route: "home", settingsCategory: null });
  assert.equal(navigation.navigate("unknown"), false);
  assert.equal(navigation.getDepth(), 1);
});

test("top-level navigation keeps a back stack and avoids duplicate current routes", () => {
  const navigation = createNavigationController();
  assert.equal(navigation.navigate("library"), true);
  assert.equal(navigation.navigate("library"), false);
  assert.equal(navigation.navigate("settings"), true);
  assert.deepEqual(navigation.getCurrent(), { route: "settings", settingsCategory: null });
  assert.equal(navigation.back(), true);
  assert.deepEqual(navigation.getCurrent(), { route: "library", settingsCategory: null });
});

test("settings category is a nested destination and Back returns to its parent", () => {
  const navigation = createNavigationController();
  navigation.navigate("settings");
  assert.equal(navigation.openSettingsCategory("appearance"), true);
  assert.deepEqual(navigation.getCurrent(), { route: "settings", settingsCategory: "appearance" });
  assert.equal(navigation.back(), true);
  assert.deepEqual(navigation.getCurrent(), { route: "settings", settingsCategory: null });
});

test("unknown settings categories are rejected and Home is the root", () => {
  const navigation = createNavigationController();
  assert.equal(navigation.openSettingsCategory("unknown"), false);
  assert.equal(navigation.back(), false);
  assert.equal(navigation.canGoBack(), false);
});

test("navigation snapshots restore Back and Forward destinations safely", () => {
  const navigation = createNavigationController();
  navigation.navigate("library");
  const librarySnapshot = navigation.getSnapshot();
  navigation.navigate("settings");
  assert.equal(navigation.restore(librarySnapshot), true);
  assert.deepEqual(navigation.getCurrent(), { route: "library", settingsCategory: null });
  assert.equal(navigation.restore([{ route: "unknown", settingsCategory: null }]), false);
});

test("selecting Home from any destination resets the stack to the launcher root", () => {
  const navigation = createNavigationController();
  navigation.navigate("library");
  navigation.navigate("settings");
  navigation.openSettingsCategory("appearance");
  assert.equal(navigation.navigate("home"), true);
  assert.deepEqual(navigation.getSnapshot(), [{ route: "home", settingsCategory: null }]);
  assert.equal(navigation.canGoBack(), false);
  assert.equal(navigation.navigate("home"), false);
});
