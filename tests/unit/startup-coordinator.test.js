import test from 'node:test';
import assert from 'node:assert/strict';

import { createStartupCoordinator } from '../../src/core/startup-coordinator.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test('waits for both initialization and loading animation before entering Home', async () => {
  const initialization = deferred();
  const animation = deferred();
  const events = [];
  const coordinator = createStartupCoordinator({
    initialize: () => initialization.promise,
    playLoadingExperience: () => animation.promise,
    onReady: () => events.push('home'),
  });

  const starting = coordinator.start();
  await Promise.resolve();
  assert.deepEqual(events, []);
  assert.equal(coordinator.state, 'starting');

  initialization.resolve({ platform: true });
  await Promise.resolve();
  assert.deepEqual(events, []);

  animation.resolve();
  await starting;

  assert.deepEqual(events, ['home']);
  assert.equal(coordinator.state, 'ready');
});

test('holds startup when animation completes before initialization', async () => {
  const initialization = deferred();
  const animation = deferred();
  const events = [];
  const coordinator = createStartupCoordinator({
    initialize: () => initialization.promise,
    playLoadingExperience: () => animation.promise,
    onReady: () => events.push('home'),
  });

  const starting = coordinator.start();
  await Promise.resolve();
  animation.resolve();
  await Promise.resolve();
  assert.deepEqual(events, []);

  initialization.resolve({});
  await starting;
  assert.deepEqual(events, ['home']);
});

test('starts initialization and animation concurrently and transitions only once', async () => {
  const events = [];
  const coordinator = createStartupCoordinator({
    initialize: () => { events.push('initialize'); return {}; },
    playLoadingExperience: () => { events.push('animation'); },
    onReady: () => events.push('home'),
  });

  const first = coordinator.start();
  const second = coordinator.start();
  assert.equal(first, second);
  await first;

  assert.deepEqual(events, ['initialize', 'animation', 'home']);
  assert.equal(coordinator.attempt, 1);
});

test('reports initialization failure and supports a clean retry', async () => {
  let initializationCalls = 0;
  const errors = [];
  const ready = [];
  const coordinator = createStartupCoordinator({
    initialize: () => {
      initializationCalls += 1;
      if (initializationCalls === 1) throw new Error('storage unavailable');
      return { recovered: true };
    },
    playLoadingExperience: () => {},
    onReady: (context) => ready.push(context),
    onError: (error) => errors.push(error.message),
  });

  await assert.rejects(coordinator.start(), /storage unavailable/);
  assert.equal(coordinator.state, 'failed');
  assert.deepEqual(errors, ['storage unavailable']);

  await coordinator.retry();
  assert.equal(coordinator.state, 'ready');
  assert.deepEqual(ready, [{ recovered: true }]);
  assert.equal(coordinator.attempt, 2);
});

test('cancellation aborts both startup tasks and prevents a late completion from entering Home', async () => {
  const initialization = deferred();
  const animation = deferred();
  const events = [];
  let signal;
  const coordinator = createStartupCoordinator({
    initialize: ({ signal: startupSignal }) => {
      signal = startupSignal;
      return initialization.promise;
    },
    playLoadingExperience: () => animation.promise,
    onReady: () => events.push('home'),
  });

  const starting = coordinator.start();
  await Promise.resolve();
  coordinator.cancel();
  assert.equal(signal.aborted, true);
  initialization.resolve({});
  animation.resolve();

  const result = await starting;
  assert.equal(result.status, 'cancelled');
  assert.deepEqual(events, []);
  assert.equal(coordinator.state, 'cancelled');
  await assert.rejects(coordinator.start(), /cannot be restarted/);
});

test('aborts the remaining startup task when its peer fails', async () => {
  const loading = deferred();
  let signal;
  const coordinator = createStartupCoordinator({
    initialize: ({ signal: startupSignal }) => {
      signal = startupSignal;
      return new Promise(() => {});
    },
    playLoadingExperience: () => loading.promise,
    onReady: () => {},
  });

  const starting = coordinator.start();
  await Promise.resolve();
  loading.reject(new Error('renderer failed'));

  await assert.rejects(starting, /renderer failed/);
  assert.equal(signal.aborted, true);
  assert.equal(coordinator.state, 'failed');
});

test('rejects retry before a failed attempt and validates dependencies', async () => {
  assert.throws(() => createStartupCoordinator(), TypeError);

  const coordinator = createStartupCoordinator({
    initialize: () => ({}),
    playLoadingExperience: () => {},
    onReady: () => {},
  });

  await assert.rejects(coordinator.retry(), /only be retried after a failed attempt/);
});
