import test from "node:test";
import assert from "node:assert/strict";
import { coordinateStartup } from "../../src/startup/startup-coordinator.js";

test("startup waits for both initialization and animation", async () => {
  let finishInitialization;
  let finishAnimation;
  const initialize = () => new Promise(resolve => { finishInitialization = resolve; });
  const playAnimation = () => new Promise(resolve => { finishAnimation = resolve; });

  let completed = false;
  const startup = coordinateStartup({ initialize, playAnimation }).then(() => { completed = true; });
  await Promise.resolve();
  finishInitialization({ status: "ready" });
  await Promise.resolve();
  assert.equal(completed, false);
  finishAnimation();
  await startup;
  assert.equal(completed, true);
});

test("startup returns the initialization result", async () => {
  const result = await coordinateStartup({
    initialize: async () => ({ status: "ready" }),
    playAnimation: async () => undefined
  });
  assert.deepEqual(result, { status: "ready" });
});

test("startup rejects invalid task arguments", async () => {
  await assert.rejects(
    coordinateStartup({ initialize: null, playAnimation: async () => undefined }),
    TypeError
  );
});
