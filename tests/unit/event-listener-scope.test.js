import test from "node:test";
import assert from "node:assert/strict";
import { createEventListenerScope } from "../../src/utils/event-listener-scope.js";

test("listener scope removes registrations from multiple targets on dispose", () => {
  const root = new EventTarget();
  const host = new EventTarget();
  const scope = createEventListenerScope();
  let calls = 0;

  scope.add(root, "click", () => { calls += 1; });
  scope.add(host, "keydown", () => { calls += 1; });
  root.dispatchEvent(new Event("click"));
  host.dispatchEvent(new Event("keydown"));
  assert.equal(calls, 2);

  scope.dispose();
  scope.dispose();
  root.dispatchEvent(new Event("click"));
  host.dispatchEvent(new Event("keydown"));
  assert.equal(calls, 2);
  assert.equal(scope.add(root, "click", () => { calls += 1; }), false);
});
