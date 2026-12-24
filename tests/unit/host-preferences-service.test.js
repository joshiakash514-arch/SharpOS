import test from "node:test";
import assert from "node:assert/strict";
import { createHostPreferencesService } from "../../src/core/services/host-preferences-service.js";

test("returns detached immutable schema-v1 snapshots", () => {
  const service = createHostPreferencesService();
  const first = service.getSnapshot();
  assert.deepEqual(first, { schemaVersion: 1, revision: 0, values: { "appearance.theme": "sakura" } });
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.values), true);
  assert.notEqual(service.getSnapshot(), first);
  service.dispose();
});

test("commits valid themes and enforces expected revisions atomically", async () => {
  const service = createHostPreferencesService();
  const updated = await service.set("appearance.theme", "monochrome", { expectedRevision: 0 });
  assert.equal(updated.revision, 1);
  assert.equal(updated.values["appearance.theme"], "monochrome");
  await assert.rejects(service.set("appearance.theme", "sakura", { expectedRevision: 0 }), { code: "REVISION_CONFLICT" });
  assert.deepEqual(service.getSnapshot(), updated);
  service.dispose();
});

test("rejects unknown keys, values, and malformed revision options", async () => {
  const service = createHostPreferencesService();
  await assert.rejects(service.set("unknown", true), { code: "INVALID_ARGUMENT" });
  await assert.rejects(service.set("appearance.theme", "Sakura"), { code: "INVALID_ARGUMENT" });
  await assert.rejects(service.set("appearance.theme", "sakura", { expectedRevision: -1 }), { code: "INVALID_ARGUMENT" });
  service.dispose();
});

test("delivers subscription snapshots asynchronously and suppresses them after unsubscribe", async () => {
  const service = createHostPreferencesService();
  const received = [];
  const unsubscribe = service.subscribe((value) => received.push(value.revision));
  assert.deepEqual(received, []);
  await service.set("appearance.theme", "monochrome");
  await Promise.resolve();
  assert.deepEqual(received, [0, 1]);
  unsubscribe();
  await service.set("appearance.theme", "sakura");
  await Promise.resolve();
  assert.deepEqual(received, [0, 1]);
  service.dispose();
});

test("rejects operations after disposal and disposes idempotently", async () => {
  const service = createHostPreferencesService();
  service.dispose();
  service.dispose();
  assert.throws(() => service.getSnapshot(), { code: "HOST_DISPOSED" });
  await assert.rejects(service.set("appearance.theme", "monochrome"), { code: "HOST_DISPOSED" });
});
