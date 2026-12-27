import test from "node:test";
import assert from "node:assert/strict";
import { registerNativeBackButton } from "../../src/platform/native-back-button.js";

const flushMicrotasks = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

test("does not register a native Back listener on web", () => {
  let registered = false;
  const dispose = registerNativeBackButton({
    isNativePlatform: false,
    addListener: () => { registered = true; },
    exitApp() {},
    onBack() { return false; }
  });

  dispose();
  assert.equal(registered, false);
});

test("routes Back to the app handler without exiting when handled", async () => {
  let callback;
  let exits = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: (event, listener) => {
      assert.equal(event, "backButton");
      callback = listener;
      return { remove() {} };
    },
    exitApp() { exits += 1; },
    onBack() { return true; }
  });

  await flushMicrotasks();
  callback();
  assert.equal(exits, 0);
  dispose();
});

test("exits the app when the Back handler has nothing to close", async () => {
  let callback;
  let exits = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: (_event, listener) => {
      callback = listener;
      return { remove() {} };
    },
    exitApp() { exits += 1; },
    onBack() { return false; }
  });

  await flushMicrotasks();
  callback();
  assert.equal(exits, 1);
  dispose();
});

test("removes the listener when the shell is disposed", async () => {
  let removals = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: () => ({ remove() { removals += 1; } }),
    exitApp() {},
    onBack() { return true; }
  });

  await flushMicrotasks();
  dispose();
  dispose();
  assert.equal(removals, 1);
});

test("removes a listener that registers after the shell is disposed", async () => {
  let resolveRegistration;
  let removals = 0;
  const dispose = registerNativeBackButton({
    isNativePlatform: true,
    addListener: () => new Promise(resolve => { resolveRegistration = resolve; }),
    exitApp() {},
    onBack() { return true; }
  });

  await flushMicrotasks();
  dispose();
  resolveRegistration({ remove() { removals += 1; } });
  await flushMicrotasks();

  assert.equal(removals, 1);
});
