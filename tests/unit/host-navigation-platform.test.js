import test from 'node:test';
import assert from 'node:assert/strict';

import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';
import { createHostNavigationPlatform } from '../../src/core/host-navigation-platform.js';
import { createUiHostAdapter } from '../../src/core/ui-host-adapter.js';

function fixture(options = {}) {
  const authority = createCapabilityAuthority();
  const context = authority.createContext({
    appId: 'com.sharpos.shell',
    appVersion: '1.0.0',
    runtimeId: 'runtime_shell_001',
    grantedCapabilities: ['navigation.open'],
  });
  const calls = [];
  const runtimeManager = {
    foregroundAppId: null,
    async start(appId) {
      calls.push(['start', appId]);
      this.foregroundAppId = appId;
      return { appId, state: 'running' };
    },
    async pause(appId) {
      calls.push(['pause', appId]);
      this.foregroundAppId = null;
      return { appId, state: 'paused' };
    },
  };
  const platform = createHostNavigationPlatform({
    capabilityAuthority: authority,
    runtimeManager,
    ...options,
  });
  return { authority, context, calls, platform, runtimeManager };
}

test('routes the UI adapter navigation facade through validation and the host coordinator', async () => {
  const { context, platform } = fixture();
  const host = createUiHostAdapter({
    navigation: platform.createFacade(context),
    preferences: {
      getSnapshot: () => ({ schemaVersion: 1, revision: 0, values: {} }),
      set: async () => ({ schemaVersion: 1, revision: 1, values: {} }),
      subscribe: () => () => {},
    },
  });

  const result = await host.navigation.open('settings.root');
  assert.deepEqual(result.current, { routeId: 'settings.root', params: {} });
  assert.equal(platform.getSnapshot().current.routeId, 'settings.root');
  assert.equal(platform.getSnapshot().historyDepth, 1);
});

test('launches a mini-app through the runtime manager', async () => {
  const { context, platform, calls } = fixture();
  const navigation = platform.createFacade(context);

  await navigation.open('mini-app.launch', { appId: 'com.sharpos.notes' });
  assert.deepEqual(calls, [['start', 'com.sharpos.notes']]);
  assert.deepEqual(platform.getSnapshot().current, {
    routeId: 'mini-app.launch',
    params: { appId: 'com.sharpos.notes' },
  });
});

test('rejects unregistered route IDs before coordinator dispatch', async () => {
  const { context, platform } = fixture();
  const navigation = platform.createFacade(context);
  await assert.rejects(navigation.open('admin.root'), { code: 'ROUTE_NOT_FOUND' });
  assert.equal(platform.getSnapshot().historyDepth, 0);
});

test('revokes the facade context when its host runtime cleanup runs', async () => {
  const { context, platform } = fixture();
  const cleanup = [];
  const navigation = platform.createFacade(context, {
    registerCleanup: (handler) => cleanup.push(handler),
  });

  await navigation.open('settings.root');
  for (const handler of cleanup.reverse()) await handler();

  await assert.rejects(navigation.open('home.dashboard'), { code: 'RUNTIME_INACTIVE' });
});

test('exposes only the versioned navigation service contract', () => {
  const { platform } = fixture();
  assert.deepEqual(platform.describeServices(), [{
    name: 'navigation.service',
    version: 1,
    methods: ['open'],
  }]);
  assert.equal('coordinator' in platform, false);
  assert.equal('capabilityAuthority' in platform, false);
});
