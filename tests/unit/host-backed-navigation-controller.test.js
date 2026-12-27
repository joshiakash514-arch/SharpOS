import test from "node:test";
import assert from "node:assert/strict";
import { HOST_ROUTE_IDS } from "../../src/core/route-catalogue.js";
import { createHostBackedNavigationController } from "../../src/navigation/host-backed-navigation-controller.js";

function createNavigation() {
  let current = { routeId: HOST_ROUTE_IDS.HOME, params: {} };
  const history = [];
  const listeners = new Set();
  const snapshot = () => ({ current, canGoBack: history.length > 0, historyDepth: history.length });
  const publish = () => { for (const listener of listeners) listener(snapshot()); };
  return {
    getSnapshot: snapshot,
    subscribe(listener) { listeners.add(listener); queueMicrotask(() => listener(snapshot())); return () => listeners.delete(listener); },
    async open(routeId, params = {}) {
      if (routeId !== current.routeId || JSON.stringify(params) !== JSON.stringify(current.params)) {
        const currentIsCategory = current.routeId === HOST_ROUTE_IDS.SETTINGS && Boolean(current.params.categoryId);
        const nextIsCategory = routeId === HOST_ROUTE_IDS.SETTINGS && Boolean(params.categoryId);
        if (!(routeId === HOST_ROUTE_IDS.SETTINGS && current.routeId === HOST_ROUTE_IDS.SETTINGS && (currentIsCategory || nextIsCategory))) history.push(current);
        current = { routeId, params };
        publish();
      }
      return snapshot();
    },
    async back() {
      if (!history.length) return { handled: false, snapshot: snapshot() };
      current = history.pop();
      publish();
      return { handled: true, snapshot: snapshot() };
    }
  };
}

test("Core owns navigation for Home, Library, Recent and Settings", async () => {
  const navigation = createNavigation();
  const controller = createHostBackedNavigationController(navigation);
  assert.deepEqual(controller.getCurrent(), { route: "home", settingsCategory: null });
  assert.equal(await controller.navigate("library"), true);
  assert.deepEqual(controller.getCurrent(), { route: "library", settingsCategory: null });
  assert.equal(await controller.navigate("recent"), true);
  assert.deepEqual(controller.getCurrent(), { route: "recent", settingsCategory: null });
  assert.equal(await controller.back(), true);
  assert.deepEqual(controller.getCurrent(), { route: "library", settingsCategory: null });
  controller.dispose();
});

test("Settings category navigation uses Core params and replaces category history", async () => {
  const navigation = createNavigation();
  const controller = createHostBackedNavigationController(navigation);
  await controller.navigate("settings");
  await controller.openSettingsCategory("appearance");
  assert.deepEqual(controller.getCurrent(), { route: "settings", settingsCategory: "appearance" });
  await controller.openSettingsCategory("security");
  assert.deepEqual(controller.getCurrent(), { route: "settings", settingsCategory: "security" });
  assert.equal(await controller.back(), true);
  assert.deepEqual(controller.getCurrent(), { route: "home", settingsCategory: null });
  controller.dispose();
});

test("File Manager stays local and its Back action does not consume Core history", async () => {
  const navigation = createNavigation();
  const controller = createHostBackedNavigationController(navigation);
  await controller.navigate("library");
  await controller.navigate("files");
  assert.deepEqual(controller.getCurrent(), { route: "files", settingsCategory: null });
  assert.equal(await controller.back(), true);
  assert.deepEqual(controller.getCurrent(), { route: "library", settingsCategory: null });
  assert.equal(await controller.back(), true);
  assert.deepEqual(controller.getCurrent(), { route: "home", settingsCategory: null });
  controller.dispose();
});

test("rejects navigation after controller disposal", async () => {
  const controller = createHostBackedNavigationController(createNavigation());
  controller.dispose();
  assert.equal(await controller.navigate("library"), false);
  assert.equal(await controller.back(), false);
});


test("an asynchronous initial subscription replay does not close File Manager", async () => {
  const navigation = createNavigation();
  const controller = createHostBackedNavigationController(navigation);

  assert.equal(await controller.navigate("files"), true);
  assert.deepEqual(controller.getCurrent(), { route: "files", settingsCategory: null });

  await new Promise(resolve => queueMicrotask(resolve));
  assert.deepEqual(controller.getCurrent(), { route: "files", settingsCategory: null });

  assert.equal(await controller.back(), true);
  assert.deepEqual(controller.getCurrent(), { route: "home", settingsCategory: null });
  controller.dispose();
});

test("host navigation changes close the local File Manager and notify once", async () => {
  const navigation = createNavigation();
  const changes = [];
  const controller = createHostBackedNavigationController(navigation, {
    onChange: current => changes.push(current)
  });

  await new Promise(resolve => queueMicrotask(resolve));
  changes.length = 0;
  await controller.navigate("files");
  assert.deepEqual(controller.getCurrent(), { route: "files", settingsCategory: null });

  await navigation.open(HOST_ROUTE_IDS.APP_LIBRARY);
  assert.deepEqual(controller.getCurrent(), { route: "library", settingsCategory: null });
  assert.equal(changes.length, 2);
  controller.dispose();
});
