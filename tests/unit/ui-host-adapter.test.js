import test from "node:test";
import assert from "node:assert/strict";
import { createUiHostAdapter } from "../../src/core/ui-host-adapter.js";

function services() {
  const events = [];
  const navigation = {
    open: async () => ({ accepted: true }),
    back: async () => ({ handled: false }),
    getSnapshot: () => ({ current: { routeId: "home.dashboard", params: {} }, canGoBack: false }),
    subscribe: (listener) => { events.push(listener); return () => events.splice(events.indexOf(listener), 1); },
  };
  const preferences = {
    getSnapshot: () => ({ schemaVersion: 1, revision: 0, values: { "appearance.theme": "sakura" } }),
    set: async () => ({ schemaVersion: 1, revision: 1, values: { "appearance.theme": "monochrome" } }),
    subscribe: () => () => {},
  };
  return { navigation, preferences, events };
}

test("exposes the exact immutable Contract v2 adapter surface", () => {
  const input = services();
  const adapter = createUiHostAdapter(input);
  assert.deepEqual(Object.keys(adapter).sort(), ["availability", "contractVersion", "navigation", "preferences"]);
  assert.equal(adapter.contractVersion, "1.0.0");
  assert.deepEqual(adapter.availability, { navigation: { available: true }, preferences: { available: true } });
  assert.deepEqual(Object.keys(adapter.navigation).sort(), ["back", "getSnapshot", "open", "subscribe"]);
  assert.deepEqual(Object.keys(adapter.preferences).sort(), ["getSnapshot", "set", "subscribe"]);
  assert.equal(Object.isFrozen(adapter), true);
  assert.equal(Object.isFrozen(adapter.availability.navigation), true);
  assert.equal(Object.isFrozen(adapter.navigation), true);
  assert.equal(Object.isFrozen(adapter.preferences), true);
  assert.equal(adapter.navigation.getSnapshot().current.routeId, "home.dashboard");
});

test("keeps facades present and rejects calls when a service is unavailable", async () => {
  const input = services();
  const adapter = createUiHostAdapter({ ...input, availability: { navigation: false, preferences: true } });
  await assert.rejects(adapter.navigation.open("home.dashboard"), { code: "SERVICE_UNAVAILABLE" });
  assert.equal(typeof adapter.navigation.back, "function");
});

test("unsubscribes active listeners on registered host cleanup", () => {
  const input = services();
  let cleanup;
  const adapter = createUiHostAdapter({ ...input, registerCleanup: (fn) => { cleanup = fn; } });
  const unsubscribe = adapter.navigation.subscribe(() => {});
  assert.equal(input.events.length, 1);
  cleanup();
  assert.equal(input.events.length, 0);
  unsubscribe();
  assert.equal(Object.isFrozen(adapter), true);
});

test("rejects incomplete adapter services", () => {
  assert.throws(() => createUiHostAdapter(), TypeError);
  assert.throws(() => createUiHostAdapter({ navigation: { open() {} }, preferences: {} }), TypeError);
});
