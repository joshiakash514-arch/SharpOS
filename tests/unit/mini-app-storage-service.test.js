import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createMemoryStorageAdapter,
  createMiniAppStorageService,
  MINI_APP_STORAGE_LIMITS,
} from '../../src/core/services/mini-app-storage-service.js';
import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';

function setup(options = {}) {
  const capabilityAuthority = createCapabilityAuthority();
  const service = createMiniAppStorageService({ capabilityAuthority, ...options });
  const createContext = (appId, runtimeId, grants = ['storage.local']) =>
    capabilityAuthority.createContext({
      appId, appVersion: '1.0.0', runtimeId, grantedCapabilities: grants,
    });
  return { service, capabilityAuthority, createContext };
}

test('stores, reads, replaces, removes, and clears app-scoped values', async () => {
  const { service, createContext } = setup();
  const context = createContext('com.sharpos.notes', 'storage_runtime_01');
  await service.set(context, 'draft', { title: 'Hello', tags: ['one', 'two'] });
  assert.deepEqual({ ...await service.get(context, 'draft') }, { title: 'Hello', tags: ['one', 'two'] });
  const replaced = await service.set(context, 'draft', { title: 'Updated' });
  assert.equal(replaced.replaced, true);
  assert.deepEqual({ ...await service.get(context, 'draft') }, { title: 'Updated' });
  assert.equal(await service.remove(context, 'draft'), true);
  assert.equal(await service.get(context, 'draft'), null);
  await service.set(context, 'one', 1);
  await service.set(context, 'two', 2);
  assert.deepEqual(await service.clear(context), { removed: 2 });
});

test('isolates namespaces using host-derived app identity', async () => {
  const { service, createContext } = setup();
  const notes = createContext('com.sharpos.notes', 'storage_runtime_02');
  const tasks = createContext('com.sharpos.tasks', 'storage_runtime_03');
  await service.set(notes, 'private', 'notes-data');
  assert.equal(await service.get(tasks, 'private'), null);
  assert.equal((await service.getUsage(notes)).records, 1);
  assert.equal((await service.getUsage(tasks)).records, 0);
});

test('requires storage.local and rejects revoked contexts', async () => {
  const { service, capabilityAuthority, createContext } = setup();
  const denied = createContext('com.sharpos.notes', 'storage_runtime_04', []);
  await assert.rejects(service.get(denied, 'key'), { code: 'CAPABILITY_DENIED' });
  const context = createContext('com.sharpos.notes', 'storage_runtime_05');
  capabilityAuthority.revokeContext(context);
  await assert.rejects(service.get(context, 'key'), { code: 'RUNTIME_INACTIVE' });
});

test('validates keys and rejects unsupported values without invoking getters', async () => {
  const { service, createContext } = setup();
  const context = createContext('com.sharpos.notes', 'storage_runtime_06');
  await assert.rejects(service.set(context, '', 'x'), { code: 'INVALID_KEY' });
  await assert.rejects(service.set(context, 'x'.repeat(129), 'x'), { code: 'INVALID_KEY' });
  const cyclic = {}; cyclic.self = cyclic;
  await assert.rejects(service.set(context, 'cycle', cyclic), { code: 'INVALID_VALUE' });
  let getterCalls = 0;
  const accessor = {};
  Object.defineProperty(accessor, 'secret', {
    enumerable: true,
    get() { getterCalls += 1; return 'value'; },
  });
  await assert.rejects(service.set(context, 'accessor', accessor), { code: 'INVALID_VALUE' });
  assert.equal(getterCalls, 0);
});

test('enforces value size, total quota, and record count', async () => {
  const { service, createContext } = setup({
    valueMaxBytes: 10, appQuotaBytes: 14, appMaxRecords: 2,
  });
  const context = createContext('com.sharpos.notes', 'storage_runtime_07');
  await assert.rejects(service.set(context, 'large', '123456789'), { code: 'VALUE_TOO_LARGE' });
  await service.set(context, 'a', '1234');
  await service.set(context, 'b', '1234');
  await assert.rejects(service.set(context, 'c', '1'), { code: 'RECORD_LIMIT_EXCEEDED' });
  await assert.rejects(service.set(context, 'a', '12345678'), { code: 'QUOTA_EXCEEDED' });
  await service.set(context, 'a', '1');
  assert.equal((await service.getUsage(context)).records, 2);
});

test('uses the documented initial storage limits', () => {
  assert.deepEqual(MINI_APP_STORAGE_LIMITS, {
    keyMaxLength: 128,
    valueMaxBytes: 64 * 1024,
    appQuotaBytes: 5 * 1024 * 1024,
    appMaxRecords: 1000,
  });
});

test('memory adapter returns defensive copies', async () => {
  const adapter = createMemoryStorageAdapter();
  const original = { nested: { value: 1 } };
  await adapter.set('apps/com.sharpos.notes/local', 'item', original);
  original.nested.value = 2;
  const first = await adapter.get('apps/com.sharpos.notes/local', 'item');
  first.nested.value = 3;
  assert.deepEqual(await adapter.get('apps/com.sharpos.notes/local', 'item'), { nested: { value: 1 } });
});


test('serializes concurrent writes so app quotas cannot be exceeded', async () => {
  const { service, createContext } = setup({ appQuotaBytes: 10, appMaxRecords: 10 });
  const context = createContext('com.sharpos.notes', 'storage_runtime_08');
  const outcomes = await Promise.allSettled([
    service.set(context, 'first', '1234'),
    service.set(context, 'second', '1234'),
  ]);

  assert.equal(outcomes.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(outcomes.filter((result) => result.status === 'rejected' && result.reason.code === 'QUOTA_EXCEEDED').length, 1);
  assert.ok((await service.getUsage(context)).bytes <= 10);
});

test('serializes clear with writes in the same app namespace', async () => {
  const { service, createContext } = setup();
  const context = createContext('com.sharpos.notes', 'storage_runtime_09');
  await Promise.all([
    service.set(context, 'before', 'value'),
    service.clear(context),
  ]);
  const usage = await service.getUsage(context);
  assert.ok(usage.records === 0 || usage.records === 1);
  if (usage.records === 1) assert.equal(await service.get(context, 'before'), 'value');
});
