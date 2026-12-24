import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostPlatform } from '../../src/core/host-platform.js';

function fixture(overrides = {}) {
  const events = [];
  let runtimeSequence = 0;
  const platform = createHostPlatform({
    builtInApps: [{
      manifest: {
        manifestVersion: 1,
        id: 'com.sharpos.notes',
        name: 'Notes',
        version: '1.0.0',
        description: 'Built-in notes test app.',
        entry: 'index.js',
        icon: 'icon.svg',
        capabilities: [],
      },
      bundleFiles: ['index.js', 'icon.svg'],
    }],
    resolveCapabilities: () => [],
    createRuntime: async ({ app }) => ({
      onStart: async () => events.push(`${app.id}:start`),
      onPause: async () => events.push(`${app.id}:pause`),
      onResume: async () => events.push(`${app.id}:resume`),
      onStop: async () => events.push(`${app.id}:stop`),
      onDestroy: async () => events.push(`${app.id}:destroy`),
    }),
    createRuntimeId: () => `host_runtime_${String(++runtimeSequence).padStart(4, '0')}`,
    ...overrides,
  });
  return { platform, events };
}

test('composes the registry, runtime manager, navigation platform, and UI adapter', async () => {
  const { platform, events } = fixture();

  assert.equal(platform.uiHost.navigation.open instanceof Function, true);
  assert.equal(platform.listMiniApps().length, 1);
  assert.equal(platform.getNavigationSnapshot().current.routeId, 'home.dashboard');

  await platform.uiHost.navigation.open('mini-app.launch', { appId: 'com.sharpos.notes' });
  assert.equal(platform.getMiniAppSnapshot('com.sharpos.notes').state, 'running');
  assert.deepEqual(events, ['com.sharpos.notes:start']);

  await platform.uiHost.navigation.open('settings.root');
  assert.equal(platform.getMiniAppSnapshot('com.sharpos.notes').state, 'paused');
  assert.deepEqual(events, ['com.sharpos.notes:start', 'com.sharpos.notes:pause']);

  await platform.back();
  assert.equal(platform.getMiniAppSnapshot('com.sharpos.notes').state, 'running');
  assert.deepEqual(events, [
    'com.sharpos.notes:start',
    'com.sharpos.notes:pause',
    'com.sharpos.notes:resume',
  ]);
});

test('rejects a mini-app launch when its ID is not in the host registry', async () => {
  const { platform } = fixture();

  await assert.rejects(
    platform.uiHost.navigation.open('mini-app.launch', { appId: 'com.sharpos.missing' }),
    { code: 'APP_UNAVAILABLE' },
  );
  assert.equal(platform.getNavigationSnapshot().current.routeId, 'home.dashboard');
  assert.equal(platform.getNavigationSnapshot().historyDepth, 0);
});

test('teardown stops all mini-apps and revokes the retained host navigation facade', async () => {
  const { platform, events } = fixture();

  await platform.uiHost.navigation.open('mini-app.launch', { appId: 'com.sharpos.notes' });
  await platform.destroy();
  await platform.destroy();

  assert.equal(platform.getMiniAppSnapshot('com.sharpos.notes').state, 'stopped');
  assert.deepEqual(events, [
    'com.sharpos.notes:start',
    'com.sharpos.notes:stop',
    'com.sharpos.notes:destroy',
  ]);
  await assert.rejects(
    platform.uiHost.navigation.open('home.dashboard'),
    { code: 'RUNTIME_INACTIVE' },
  );
});

test('requires host-owned runtime factories', () => {
  assert.throws(() => createHostPlatform(), {
    name: 'TypeError',
    message: 'A trusted built-in mini-app runtime factory is required.',
  });
});

test("exposes Contract v2 preferences and host-owned Settings category navigation", async () => {
  const { platform } = fixture();
  const host = platform.uiHost;
  assert.equal(host.contractVersion, "1.0.0");
  assert.deepEqual(host.preferences.getSnapshot(), {
    schemaVersion: 1,
    revision: 0,
    values: { "appearance.theme": "sakura" },
  });
  const changed = await host.preferences.set("appearance.theme", "monochrome", { expectedRevision: 0 });
  assert.equal(changed.revision, 1);
  await assert.rejects(
    host.preferences.set("appearance.theme", "sakura", { expectedRevision: 0 }),
    { code: "REVISION_CONFLICT" },
  );

  await host.navigation.open("settings.root");
  await host.navigation.open("settings.root", { categoryId: "appearance" });
  await host.navigation.open("settings.root", { categoryId: "security" });
  assert.deepEqual(host.navigation.getSnapshot(), {
    current: { routeId: "settings.root", params: { categoryId: "security" } },
    canGoBack: true,
  });
  const back = await host.navigation.back();
  assert.equal(back.handled, true);
  assert.deepEqual(back.snapshot, {
    current: { routeId: "settings.root", params: {} },
    canGoBack: true,
  });
  await platform.destroy();
  assert.throws(() => host.preferences.getSnapshot(), { code: "HOST_DISPOSED" });
  await assert.rejects(host.navigation.back(), { code: "HOST_DISPOSED" });
});

test("delivers navigation subscription snapshots asynchronously and supports idempotent unsubscribe", async () => {
  const { platform } = fixture();
  const received = [];
  const unsubscribe = platform.uiHost.navigation.subscribe((snapshot) => received.push(snapshot.current.routeId));
  assert.deepEqual(received, []);
  await platform.uiHost.navigation.open("settings.root");
  await Promise.resolve();
  assert.deepEqual(received, ["home.dashboard", "settings.root"]);
  unsubscribe();
  unsubscribe();
  await platform.uiHost.navigation.open("home.dashboard");
  await Promise.resolve();
  assert.deepEqual(received, ["home.dashboard", "settings.root"]);
  await platform.destroy();
});
