import "fake-indexeddb/auto";

import test from 'node:test';
import assert from 'node:assert/strict';

import { createIndexedDbStorageAdapter } from '../../src/core/services/indexeddb-mini-app-storage-adapter.js';
import { createMiniAppStorageService } from '../../src/core/services/mini-app-storage-service.js';
import { createCapabilityAuthority } from '../../src/core/security/capability-authority.js';

let databaseSequence = 0;

function nextDatabaseName() {
  databaseSequence += 1;
  return `sharpos-storage-test-${process.pid}-${databaseSequence}`;
}

function deleteDatabase(databaseName) {
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Test database deletion was blocked.'));
  });
}

function createService(databaseName, options = {}) {
  const capabilityAuthority = createCapabilityAuthority();
  const adapter = createIndexedDbStorageAdapter({ databaseName });
  const service = createMiniAppStorageService({ capabilityAuthority, adapter, ...options });
  const context = capabilityAuthority.createContext({
    appId: 'com.sharpos.notes',
    appVersion: '1.0.0',
    runtimeId: `storage_test_${databaseSequence}`,
    grantedCapabilities: ['storage.local'],
  });
  return { service, context, adapter };
}

test('persists app-scoped records across adapter instances', async () => {
  const databaseName = nextDatabaseName();
  const first = createIndexedDbStorageAdapter({ databaseName });

  try {
    await first.set('apps/com.sharpos.notes/local', 'draft', {
      title: 'Persistent note',
      tags: ['one', 'two'],
    });
    await first.close();

    const second = createIndexedDbStorageAdapter({ databaseName });
    try {
      assert.deepEqual(await second.get('apps/com.sharpos.notes/local', 'draft'), {
        title: 'Persistent note',
        tags: ['one', 'two'],
      });
      assert.deepEqual(await second.entries('apps/com.sharpos.notes/local'), [
        ['draft', { title: 'Persistent note', tags: ['one', 'two'] }],
      ]);
      assert.equal(await second.delete('apps/com.sharpos.notes/local', 'draft'), true);
      assert.equal(await second.delete('apps/com.sharpos.notes/local', 'draft'), false);
      assert.equal(await second.get('apps/com.sharpos.notes/local', 'draft'), undefined);
    } finally {
      await second.close();
    }
  } finally {
    await first.close();
    await deleteDatabase(databaseName);
  }
});

test('keeps app namespaces isolated in the IndexedDB store', async () => {
  const databaseName = nextDatabaseName();
  const adapter = createIndexedDbStorageAdapter({ databaseName });

  try {
    await adapter.set('apps/com.sharpos.notes/local', 'item', 'notes');
    await adapter.set('apps/com.sharpos.tasks/local', 'item', 'tasks');
    assert.equal(await adapter.get('apps/com.sharpos.notes/local', 'item'), 'notes');
    assert.equal(await adapter.get('apps/com.sharpos.tasks/local', 'item'), 'tasks');
    assert.deepEqual(await adapter.entries('apps/com.sharpos.notes/local'), [['item', 'notes']]);
  } finally {
    await adapter.close();
    await deleteDatabase(databaseName);
  }
});

test('persists through separate mini-app storage service instances', async () => {
  const databaseName = nextDatabaseName();
  const first = createService(databaseName);
  const second = createService(databaseName);

  try {
    await first.service.set(first.context, 'setting', { theme: 'sakura' });
    assert.deepEqual(await second.service.get(second.context, 'setting'), { theme: 'sakura' });
    assert.equal((await second.service.getUsage(second.context)).records, 1);
  } finally {
    // Each adapter owns its own connection; close both before deleting the test database.
    await first.adapter.close();
    await second.adapter.close();
    await deleteDatabase(databaseName);
  }
});

test('enforces quota atomically across separate storage service instances', async () => {
  const databaseName = nextDatabaseName();
  const options = { appQuotaBytes: 16, appMaxRecords: 10 };
  const first = createService(databaseName, options);
  const second = createService(databaseName, options);

  try {
    const outcomes = await Promise.allSettled([
      first.service.set(first.context, 'first', '1234'),
      second.service.set(second.context, 'second', '1234'),
    ]);

    assert.equal(outcomes.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(outcomes.filter((result) =>
      result.status === 'rejected' && result.reason.code === 'QUOTA_EXCEEDED').length, 1);
    assert.ok((await first.service.getUsage(first.context)).bytes <= options.appQuotaBytes);
  } finally {
    await first.adapter.close();
    await second.adapter.close();
    await deleteDatabase(databaseName);
  }
});
