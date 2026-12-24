import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostRouteCatalogue, HOST_ROUTE_IDS } from '../../src/core/route-catalogue.js';

test('registers the five approved stable v1 route IDs', () => {
  const routes = createHostRouteCatalogue();
  assert.deepEqual(routes.map((route) => route.id), [
    'home.dashboard',
    'app-library.root',
    'recent-apps.root',
    'settings.root',
    'mini-app.launch',
  ]);
  assert.equal(Object.isFrozen(routes), true);
  assert.equal(routes.every(Object.isFrozen), true);
});

test('validates host routes without parameters', () => {
  const routes = createHostRouteCatalogue();
  for (const id of [
    HOST_ROUTE_IDS.HOME,
    HOST_ROUTE_IDS.APP_LIBRARY,
    HOST_ROUTE_IDS.RECENT_APPS,
    HOST_ROUTE_IDS.SETTINGS,
  ]) {
    assert.equal(routes.find((route) => route.id === id).validateParams({}), true);
    assert.equal(routes.find((route) => route.id === id).validateParams({ extra: true }), false);
  }
});

test('validates mini-app launch IDs and rejects extra or malformed parameters', () => {
  const route = createHostRouteCatalogue().find((item) => item.id === HOST_ROUTE_IDS.MINI_APP_LAUNCH);
  assert.equal(route.validateParams({ appId: 'com.sharpos.notes' }), true);
  assert.equal(route.validateParams({ appId: 'NOT-AN-ID' }), false);
  assert.equal(route.validateParams({ appId: 'com.sharpos.notes', extra: true }), false);
  assert.equal(route.validateParams({}), false);
});

test("accepts only the eight exact Settings category IDs", () => {
  const settings = createHostRouteCatalogue().find((route) => route.id === HOST_ROUTE_IDS.SETTINGS);
  for (const categoryId of ["appearance", "apps", "permissions", "storage", "notifications", "security", "system", "about"]) {
    assert.equal(settings.validateParams({ categoryId }), true);
  }
  for (const params of [
    { categoryId: "Appearance" },
    { categoryId: "unknown" },
    { categoryId: "appearance", extra: true },
    { categoryId: 1 },
  ]) assert.equal(settings.validateParams(params), false);
});
