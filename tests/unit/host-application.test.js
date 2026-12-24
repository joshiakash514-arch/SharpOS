import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostApplication } from '../../src/core/host-application.js';
import { createUiHostAdapter } from '../../src/core/ui-host-adapter.js';

function platformFixture(events) {
  const navigation = {
    open: async (routeId) => { events.push(`navigate:${routeId}`); return true; },
    back: async () => ({ handled: false }),
    getSnapshot: () => ({ current: { routeId: 'home.dashboard', params: {} }, canGoBack: false }),
    subscribe: () => () => {},
  };
  const preferences = {
    getSnapshot: () => ({ schemaVersion: 1, revision: 0, values: {} }),
    set: async () => ({ schemaVersion: 1, revision: 1, values: {} }),
    subscribe: () => () => {},
  };
  return {
    uiHost: createUiHostAdapter({ navigation, preferences }),
    destroy: async () => { events.push('platform:destroy'); },
  };
}

test('mounts the UI with the host adapter and tears down in reverse order', async () => {
  const events = [];
  const root = {};
  let receivedRoot;
  let receivedHost;
  let receivedCleanupRegistrar;

  const application = createHostApplication({
    root,
    createPlatform: async () => platformFixture(events),
    mountUi: (mountRoot, { host, registerCleanup }) => {
      receivedRoot = mountRoot;
      receivedHost = host;
      receivedCleanupRegistrar = registerCleanup;
      events.push('ui:mount');
      return () => { events.push('ui:destroy'); };
    },
  });

  assert.equal(application.state, 'starting');
  await application.ready;
  assert.equal(application.state, 'ready');
  assert.equal(receivedRoot, root);
  assert.equal(receivedHost.navigation instanceof Object, true);
  assert.equal(typeof receivedCleanupRegistrar, 'function');

  await receivedHost.navigation.open('home.dashboard');
  await application.destroy();
  await application.destroy();

  assert.deepEqual(events, [
    'ui:mount',
    'navigate:home.dashboard',
    'ui:destroy',
    'platform:destroy',
  ]);
  assert.equal(application.state, 'stopped');
});

test('rolls back partially mounted UI before destroying the platform', async () => {
  const events = [];
  const application = createHostApplication({
    root: {},
    createPlatform: async () => platformFixture(events),
    mountUi: (_root, { registerCleanup }) => {
      events.push('ui:begin');
      registerCleanup(() => { events.push('ui:rollback'); });
      events.push('ui:partial-mount');
      throw new Error('UI failed after partial mount');
    },
  });

  await assert.rejects(application.ready, /UI failed after partial mount/);
  assert.deepEqual(events, [
    'ui:begin',
    'ui:partial-mount',
    'ui:rollback',
    'platform:destroy',
  ]);
  assert.equal(application.state, 'failed');
});

test('cleans up the platform if UI mounting fails before registering rollback', async () => {
  const events = [];
  const application = createHostApplication({
    root: {},
    createPlatform: async () => platformFixture(events),
    mountUi: () => {
      events.push('ui:mount');
      throw new Error('UI failed to mount');
    },
  });

  await assert.rejects(application.ready, /UI failed to mount/);
  assert.deepEqual(events, ['ui:mount', 'platform:destroy']);
  assert.equal(application.state, 'failed');
});

test('rejects a UI mount function that does not return a disposer', async () => {
  const events = [];
  const application = createHostApplication({
    root: {},
    createPlatform: async () => platformFixture(events),
    mountUi: () => {
      events.push('ui:mount');
      return undefined;
    },
  });

  await assert.rejects(application.ready, /must return a cleanup function/);
  assert.deepEqual(events, ['ui:mount', 'platform:destroy']);
});

test('validates required host composition dependencies', () => {
  assert.throws(() => createHostApplication(), /root element is required/);
  assert.throws(() => createHostApplication({ root: {} }), /platform factory is required/);
  assert.throws(() => createHostApplication({
    root: {},
    createPlatform: () => platformFixture([]),
  }), /UI mount function is required/);
});

test('cleans up the platform if UI returns an invalid disposer', async () => {
  const events = [];
  const application = createHostApplication({
    root: {},
    createPlatform: async () => platformFixture(events),
    mountUi: () => {
      events.push('ui:mount');
      return {};
    },
  });

  await assert.rejects(application.ready, /must return a cleanup function/);
  assert.deepEqual(events, ['ui:mount', 'platform:destroy']);
});
