import test from 'node:test';
import assert from 'node:assert/strict';

import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';
import { createHostNavigationBridge } from '../../src/core/host-navigation-bridge.js';
import { createUiHostAdapter } from '../../src/core/ui-host-adapter.js';
import { createHostRuntime } from '../../src/core/host-runtime.js';

function createAdapterNavigation(open) {
  return {
    open,
    back: async () => ({ handled: false }),
    getSnapshot: () => ({ current: { routeId: 'notes.list', params: {} }, canGoBack: false }),
    subscribe: () => () => {},
  };
}
function createAdapterPreferences() {
  return {
    getSnapshot: () => ({ schemaVersion: 1, revision: 0, values: {} }),
    set: async () => ({ schemaVersion: 1, revision: 1, values: {} }),
    subscribe: () => () => {},
  };
}

function createContext(authority, grants = ['navigation.open']) {
  return authority.createContext({
    appId: 'com.sharpos.notes',
    appVersion: '1.0.0',
    runtimeId: 'runtime_notes_123',
    grantedCapabilities: grants,
  });
}

test('routes UI adapter navigation through the host registry and authorized navigation service', async () => {
  const authority = createCapabilityAuthority();
  const context = createContext(authority);
  const dispatched = [];
  const bridge = createHostNavigationBridge({
    capabilityAuthority: authority,
    routes: [{ id: 'notes.list' }],
    dispatch: async (request) => dispatched.push(request),
  });
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => createUiHostAdapter({
      navigation: createAdapterNavigation(bridge.createFacade(context, { registerCleanup }).open),
      preferences: createAdapterPreferences(),
    }),
  });

  const host = await runtime.ready;
  const result = await host.navigation.open('notes.list', { filter: 'pinned' });

  assert.deepEqual(result, { status: 'accepted', routeId: 'notes.list' });
  assert.equal(dispatched.length, 1);
  assert.equal(dispatched[0].caller.appId, 'com.sharpos.notes');
  assert.deepEqual(JSON.parse(JSON.stringify(dispatched[0].params)), { filter: 'pinned' });
  assert.deepEqual(bridge.describeServices().map(({ name, version, methods }) => ({
    name, version, methods,
  })), [{
    name: 'navigation.service',
    version: 1,
    methods: ['open'],
  }]);

  await runtime.destroy();
  await assert.rejects(host.navigation.open('notes.list'), {
    code: 'HOST_DISPOSED',
  });
});

test('keeps runtime identity and grants inside the host bridge', async () => {
  const authority = createCapabilityAuthority();
  const context = createContext(authority);
  const bridge = createHostNavigationBridge({
    capabilityAuthority: authority,
    routes: [{ id: 'notes.list' }],
    dispatch: async () => {},
  });
  const facade = bridge.createFacade(context);

  assert.deepEqual(Object.keys(facade), ['open']);
  assert.equal(Object.isFrozen(facade), true);
  assert.equal('registry' in bridge, false);
  assert.equal('capabilityAuthority' in bridge, false);
});

test('enforces capability revocation after the UI adapter has been issued', async () => {
  const authority = createCapabilityAuthority();
  const context = createContext(authority);
  const bridge = createHostNavigationBridge({
    capabilityAuthority: authority,
    routes: [{ id: 'notes.list' }],
    dispatch: async () => {},
  });
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => createUiHostAdapter({
      navigation: createAdapterNavigation(bridge.createFacade(context, { registerCleanup }).open),
      preferences: createAdapterPreferences(),
    }),
  });

  const host = await runtime.ready;
  authority.revokeCapability(context, 'navigation.open');

  await assert.rejects(host.navigation.open('notes.list'), {
    code: 'CAPABILITY_DENIED',
  });
  await runtime.destroy();
});

test('rejects a forged context before exposing navigation to the UI', () => {
  const authority = createCapabilityAuthority();
  const bridge = createHostNavigationBridge({
    capabilityAuthority: authority,
    routes: [{ id: 'notes.list' }],
    dispatch: async () => {},
  });

  assert.throws(
    () => bridge.createFacade({ app: { id: 'com.attacker', version: '1.0.0' } }),
    { code: 'INVALID_RUNTIME_CONTEXT' },
  );
});


test('rejects invalid lifecycle cleanup registration', () => {
  const authority = createCapabilityAuthority();
  const context = createContext(authority);
  const bridge = createHostNavigationBridge({
    capabilityAuthority: authority,
    routes: [{ id: 'notes.list' }],
    dispatch: async () => {},
  });

  assert.throws(
    () => bridge.createFacade(context, { registerCleanup: true }),
    TypeError,
  );
});
