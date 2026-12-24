import test from 'node:test';
import assert from 'node:assert/strict';

import { createHostRuntime } from '../../src/core/host-runtime.js';
import { createUiHostAdapter } from '../../src/core/ui-host-adapter.js';

function createTestAdapter() {
  return createUiHostAdapter({
    navigation: {
      open: async () => true,
      back: async () => ({ handled: false }),
      getSnapshot: () => ({ current: { routeId: 'home.dashboard', params: {} }, canGoBack: false }),
      subscribe: () => () => {},
    },
    preferences: {
      getSnapshot: () => ({ schemaVersion: 1, revision: 0, values: {} }),
      set: async () => ({ schemaVersion: 1, revision: 1, values: {} }),
      subscribe: () => () => {},
    },
  });
}

test('exposes the UI adapter only after host initialization succeeds', async () => {
  let finishInitialization;
  const runtime = createHostRuntime({
    initialize: () => new Promise((resolve) => { finishInitialization = resolve; }),
  });

  assert.equal(runtime.state, 'starting');
  await Promise.resolve();
  finishInitialization(createTestAdapter());

  const host = await runtime.ready;
  assert.equal(runtime.state, 'ready');
  assert.equal(typeof host.navigation.open, 'function');
  assert.equal(Object.isFrozen(host), true);
});

test('runs registered cleanup handlers in reverse order exactly once', async () => {
  const calls = [];
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => {
      registerCleanup(() => calls.push('first'));
      registerCleanup(async () => calls.push('second'));
      return createUiHostAdapter({ navigation: { open: async () => true } });
    },
  });

  await runtime.ready;
  await runtime.destroy();
  await runtime.destroy();

  assert.deepEqual(calls, ['second', 'first']);
  assert.equal(runtime.state, 'stopped');
});

test('cleans up partially initialized resources when startup fails', async () => {
  const calls = [];
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => {
      registerCleanup(() => calls.push('released'));
      throw new Error('initialization failed');
    },
  });

  await assert.rejects(runtime.ready, /initialization failed/);
  assert.deepEqual(calls, ['released']);
  assert.equal(runtime.state, 'failed');
});

test('cancels startup and cleans up if destroy is requested while initializing', async () => {
  const calls = [];
  let finishInitialization;
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => {
      registerCleanup(() => calls.push('released'));
      return new Promise((resolve) => { finishInitialization = resolve; });
    },
  });

  // Let the scheduled initializer start before requesting shutdown. Otherwise
  // destroy() can run before initialize() has assigned finishInitialization.
  await Promise.resolve();
  const destroying = runtime.destroy();
  finishInitialization(createUiHostAdapter({ navigation: { open: async () => true } }));

  await destroying;
  await assert.rejects(runtime.ready, { code: 'STARTUP_CANCELLED' });
  assert.deepEqual(calls, ['released']);
  assert.equal(runtime.state, 'stopped');
});

test('rejects invalid initializers and non-object UI adapters', async () => {
  assert.throws(() => createHostRuntime(), TypeError);

  const runtime = createHostRuntime({ initialize: () => null });
  await assert.rejects(runtime.ready, TypeError);
  assert.equal(runtime.state, 'failed');
});

test('rejects cleanup registration after initialization has completed', async () => {
  let registerCleanup;
  const runtime = createHostRuntime({
    initialize: (context) => {
      registerCleanup = context.registerCleanup;
      return createUiHostAdapter({ navigation: { open: async () => true } });
    },
  });

  await runtime.ready;
  assert.throws(() => registerCleanup(() => {}), TypeError);
  await runtime.destroy();
});

test('reports cleanup failures while still completing shutdown', async () => {
  const runtime = createHostRuntime({
    initialize: ({ registerCleanup }) => {
      registerCleanup(() => { throw new Error('cleanup failed'); });
      return createUiHostAdapter({ navigation: { open: async () => true } });
    },
  });

  await runtime.ready;
  await assert.rejects(runtime.destroy(), AggregateError);
  assert.equal(runtime.state, 'stopped');
});
