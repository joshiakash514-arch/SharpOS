import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostNavigationCoordinator } from '../../src/core/host-navigation-coordinator.js';
import { HOST_ROUTE_IDS } from '../../src/core/route-catalogue.js';

function fixture(overrides = {}) {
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
  const coordinator = createHostNavigationCoordinator({
    runtimeManager,
    ...overrides,
  });
  return { coordinator, runtimeManager, calls };
}

test('starts at Home and exposes an immutable route snapshot', () => {
  const { coordinator } = fixture();
  const snapshot = coordinator.getSnapshot();
  assert.equal(snapshot.current.routeId, HOST_ROUTE_IDS.HOME);
  assert.equal(snapshot.canGoBack, false);
  assert.equal(Object.isFrozen(snapshot.current), true);
});

test('navigates among host surfaces and records host-owned history', async () => {
  const { coordinator } = fixture();
  await coordinator.navigate(HOST_ROUTE_IDS.APP_LIBRARY);
  await coordinator.navigate(HOST_ROUTE_IDS.RECENT_APPS);
  assert.deepEqual(coordinator.getHistory().map((route) => route.routeId), [
    HOST_ROUTE_IDS.HOME,
    HOST_ROUTE_IDS.APP_LIBRARY,
  ]);
  const result = await coordinator.back();
  assert.equal(result.routeId, HOST_ROUTE_IDS.APP_LIBRARY);
  assert.equal(coordinator.getSnapshot().historyDepth, 1);
});

test('pauses the foreground app when navigating to a host surface and resumes it on Back', async () => {
  const { coordinator, runtimeManager, calls } = fixture();
  await coordinator.navigate(HOST_ROUTE_IDS.MINI_APP_LAUNCH, { appId: 'com.sharpos.notes' });
  await coordinator.navigate(HOST_ROUTE_IDS.SETTINGS);
  assert.equal(runtimeManager.foregroundAppId, null);
  assert.deepEqual(calls, [
    ['start', 'com.sharpos.notes'],
    ['pause', 'com.sharpos.notes'],
  ]);
  await coordinator.back();
  assert.equal(runtimeManager.foregroundAppId, 'com.sharpos.notes');
  assert.deepEqual(calls.at(-1), ['start', 'com.sharpos.notes']);
});

test('switches between mini-apps through the runtime manager and restores prior app on Back', async () => {
  const { coordinator, calls } = fixture();
  await coordinator.navigate(HOST_ROUTE_IDS.MINI_APP_LAUNCH, { appId: 'com.sharpos.notes' });
  await coordinator.navigate(HOST_ROUTE_IDS.MINI_APP_LAUNCH, { appId: 'com.sharpos.files' });
  await coordinator.back();
  assert.deepEqual(calls, [
    ['start', 'com.sharpos.notes'],
    ['start', 'com.sharpos.files'],
    ['start', 'com.sharpos.notes'],
  ]);
});

test('rejects unknown routes and invalid parameters without changing history', async () => {
  const { coordinator } = fixture();
  await assert.rejects(coordinator.navigate('https://example.com'), { code: 'ROUTE_NOT_FOUND' });
  await assert.rejects(
    coordinator.navigate(HOST_ROUTE_IDS.MINI_APP_LAUNCH, { appId: '../escape' }),
    { code: 'INVALID_ARGUMENT' },
  );
  assert.equal(coordinator.getSnapshot().current.routeId, HOST_ROUTE_IDS.HOME);
  assert.equal(coordinator.getSnapshot().historyDepth, 0);
});

test('does not add duplicate history entries for the current route', async () => {
  const { coordinator } = fixture();
  await coordinator.navigate(HOST_ROUTE_IDS.HOME);
  assert.equal(coordinator.getSnapshot().historyDepth, 0);
});

test('Android Back handlers run in the required order and may consume Back', async () => {
  const calls = [];
  const { coordinator } = fixture({
    backHandlers: {
      dismissOverlay: async () => { calls.push('overlay'); return true; },
      exitSubmode: async () => { calls.push('submode'); return true; },
      handleMiniAppBack: async () => { calls.push('mini-app'); return true; },
    },
  });
  const result = await coordinator.back();
  assert.deepEqual(calls, ['overlay']);
  assert.deepEqual(result, { status: 'handled', reason: 'overlay' });
});

test('falls through when a Back handler fails or exceeds its timeout', async () => {
  const { coordinator } = fixture({
    backHandlerTimeoutMs: 5,
    backHandlers: {
      dismissOverlay: async () => { throw new Error('overlay failure'); },
      exitSubmode: () => new Promise(() => {}),
    },
  });
  const result = await coordinator.back();
  assert.equal(result.status, 'at-root');
});

test('aborts a timed-out Back handler before falling through to host history', async () => {
  let receivedSignal;
  const { coordinator } = fixture({
    backHandlerTimeoutMs: 5,
    backHandlers: {
      dismissOverlay: ({ signal }) => {
        receivedSignal = signal;
        return new Promise(() => {});
      },
    },
  });

  const result = await coordinator.back();
  assert.equal(result.status, 'at-root');
  assert.equal(receivedSignal.aborted, true);
});

test('reports root Back without silently exiting the host', async () => {
  const { coordinator } = fixture();
  assert.deepEqual(await coordinator.back(), {
    status: 'at-root',
    routeId: HOST_ROUTE_IDS.HOME,
  });
});

test('serializes concurrent navigation requests', async () => {
  const { coordinator } = fixture();
  await Promise.all([
    coordinator.navigate(HOST_ROUTE_IDS.APP_LIBRARY),
    coordinator.navigate(HOST_ROUTE_IDS.SETTINGS),
  ]);
  assert.equal(coordinator.getSnapshot().current.routeId, HOST_ROUTE_IDS.SETTINGS);
  assert.equal(coordinator.getSnapshot().historyDepth, 2);
});

test('does not publish a route or add history if runtime activation fails', async () => {
  const { coordinator } = fixture({
    runtimeManager: {
      foregroundAppId: null,
      async start() { throw new Error('app unavailable'); },
      async pause() {},
    },
  });
  await assert.rejects(
    coordinator.navigate(HOST_ROUTE_IDS.MINI_APP_LAUNCH, { appId: 'com.sharpos.missing' }),
    /app unavailable/,
  );
  assert.equal(coordinator.getSnapshot().current.routeId, HOST_ROUTE_IDS.HOME);
  assert.equal(coordinator.getSnapshot().historyDepth, 0);
});
