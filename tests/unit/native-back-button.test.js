import test from 'node:test';
import assert from 'node:assert/strict';

import { registerNativeBackButton } from '../../src/core/native-back-button.js';

const flushMicrotasks = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

test('does not register a native Back listener on web', () => {
  let registered = false;
  const dispose = registerNativeBackButton({
    isNativePlatform: false,
    addListener: () => { registered = true; },
    exitApp() {},
    onBack() { return false; },
  });

  dispose();
  assert.equal(registered, false);
});

test('awaits the host Back handler and does not exit when it handles Back', async () => {
  let callback;
  let exits = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: (event, listener) => {
      assert.equal(event, 'backButton');
      callback = listener;
      return { remove() {} };
    },
    exitApp() { exits += 1; },
    async onBack() {
      await Promise.resolve();
      return true;
    },
  });

  await flushMicrotasks();
  await callback();
  assert.equal(exits, 0);
  dispose();
});

test('exits the app when the host Back handler reports an unhandled root Back', async () => {
  let callback;
  let exits = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: (_event, listener) => {
      callback = listener;
      return { remove() {} };
    },
    exitApp() { exits += 1; },
    async onBack() { return false; },
  });

  await flushMicrotasks();
  await callback();
  assert.equal(exits, 1);
  dispose();
});

test('reports handler errors without exiting unexpectedly', async () => {
  let callback;
  let exits = 0;
  const errors = [];
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: (_event, listener) => {
      callback = listener;
      return { remove() {} };
    },
    exitApp() { exits += 1; },
    onBack() { throw new Error('navigation failed'); },
    onError(error) { errors.push(error.message); },
  });

  await flushMicrotasks();
  await callback();
  assert.deepEqual(errors, ['navigation failed']);
  assert.equal(exits, 0);
  dispose();
});

test('removes the native listener on dispose and makes disposal idempotent', async () => {
  let removals = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: () => ({ remove() { removals += 1; } }),
    exitApp() {},
    onBack() { return true; },
  });

  await flushMicrotasks();
  dispose();
  dispose();
  assert.equal(removals, 1);
});

test('removes a listener whose async registration completes after disposal', async () => {
  let resolveRegistration;
  let removals = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: () => new Promise(resolve => { resolveRegistration = resolve; }),
    exitApp() {},
    onBack() { return true; },
  });

  await flushMicrotasks();
  dispose();
  resolveRegistration({ remove() { removals += 1; } });
  await flushMicrotasks();

  assert.equal(removals, 1);
});

test('reports native listener registration failures', async () => {
  const errors = [];
  registerNativeBackButton({
    isNativePlatform: true,
    addListener: async () => { throw new Error('plugin unavailable'); },
    exitApp() {},
    onBack() { return true; },
    onError(error) { errors.push(error.message); },
  });

  await flushMicrotasks();
  assert.deepEqual(errors, ['plugin unavailable']);
});

test('rejects incomplete native adapters', () => {
  assert.throws(
    () => registerNativeBackButton({ isNativePlatform: true }),
    /addListener must be a function/,
  );
});
