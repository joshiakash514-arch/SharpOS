const KEY_MAX_LENGTH = 128;
const VALUE_MAX_BYTES = 64 * 1024;
const APP_QUOTA_BYTES = 5 * 1024 * 1024;
const APP_MAX_RECORDS = 1000;

function storageError(code, message) {
  const error = new Error(message);
  error.name = 'MiniAppStorageError';
  error.code = code;
  return error;
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneJson(value, depth = 0, seen = new WeakSet()) {
  if (depth > 16) throw storageError('INVALID_VALUE', 'Stored data is too deeply nested.');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw storageError('INVALID_VALUE', 'Stored numbers must be finite.');
    return value;
  }
  if (typeof value !== 'object' || seen.has(value)) {
    throw storageError('INVALID_VALUE', 'Stored data must contain only plain JSON values.');
  }

  const prototype = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    if (prototype !== Array.prototype || value.length > APP_MAX_RECORDS * 16) {
      throw storageError('INVALID_VALUE', 'Stored arrays must be bounded standard arrays.');
    }
    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1 || keys[keys.length - 1] !== 'length') {
      throw storageError('INVALID_VALUE', 'Stored arrays cannot contain holes or custom properties.');
    }
    seen.add(value);
    const output = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw storageError('INVALID_VALUE', 'Stored arrays must contain data properties only.');
      }
      output.push(cloneJson(descriptor.value, depth + 1, seen));
    }
    seen.delete(value);
    return output;
  }

  if (!isPlainObject(value)) throw storageError('INVALID_VALUE', 'Stored objects must be plain objects.');
  const keys = Reflect.ownKeys(value);
  if (keys.length > APP_MAX_RECORDS * 16 || keys.some((key) => typeof key !== 'string')) {
    throw storageError('INVALID_VALUE', 'Stored objects must have bounded string keys.');
  }

  seen.add(value);
  const output = {};
  for (const key of keys) {
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
      throw storageError('INVALID_VALUE', 'Stored data contains a reserved property name.');
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw storageError('INVALID_VALUE', 'Stored objects must contain enumerable data properties only.');
    }
    output[key] = cloneJson(descriptor.value, depth + 1, seen);
  }
  seen.delete(value);
  return output;
}

function serializedBytes(value) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

function recordBytes(key, value) {
  return new TextEncoder().encode(key).byteLength + serializedBytes(value);
}

/**
 * Creates app-scoped storage behind the host capability authority.
 *
 * The adapter contract is async and namespace-based. The default adapter is
 * memory-only for tests/development; supply a durable adapter for persistence.
 */
export function createMiniAppStorageService({
  capabilityAuthority,
  adapter = createMemoryStorageAdapter(),
  keyMaxLength = KEY_MAX_LENGTH,
  valueMaxBytes = VALUE_MAX_BYTES,
  appQuotaBytes = APP_QUOTA_BYTES,
  appMaxRecords = APP_MAX_RECORDS,
} = {}) {
  if (!capabilityAuthority || typeof capabilityAuthority.assertGranted !== 'function' ||
      typeof capabilityAuthority.getIdentity !== 'function') {
    throw new TypeError('A host capability authority is required.');
  }
  for (const [name, value] of Object.entries({ keyMaxLength, valueMaxBytes, appQuotaBytes, appMaxRecords })) {
    if (!Number.isSafeInteger(value) || value < 1) throw new TypeError(`${name} must be a positive safe integer.`);
  }
  if (!adapter || ['get', 'set', 'delete', 'entries', 'updateNamespace'].some((method) => typeof adapter[method] !== 'function')) {
    throw new TypeError('A storage adapter with get, set, delete, and entries methods is required.');
  }

  const namespaceLocks = new Map();

  async function withNamespaceLock(namespace, operation) {
    const previous = namespaceLocks.get(namespace) ?? Promise.resolve();
    let release;
    const current = new Promise((resolve) => { release = resolve; });
    namespaceLocks.set(namespace, current);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (namespaceLocks.get(namespace) === current) namespaceLocks.delete(namespace);
    }
  }

  function getNamespace(context) {
    capabilityAuthority.assertGranted(context, 'storage.local');
    return `apps/${capabilityAuthority.getIdentity(context).appId}/local`;
  }

  function validateKey(key) {
    if (typeof key !== 'string' || key.length < 1 || key.length > keyMaxLength ||
        key.includes('\0')) {
      throw storageError('INVALID_KEY', `Storage keys must contain 1-${keyMaxLength} valid characters.`);
    }
    return key;
  }

  async function get(context, key) {
    const namespace = getNamespace(context);
    return withNamespaceLock(namespace, async () => {
      const value = await adapter.get(namespace, validateKey(key));
      return value === undefined ? null : cloneJson(value);
    });
  }

  async function set(context, key, value) {
    const namespace = getNamespace(context);
    const safeKey = validateKey(key);
    const safeValue = cloneJson(value);
    const valueBytes = serializedBytes(safeValue);
    if (valueBytes > valueMaxBytes) {
      throw storageError('VALUE_TOO_LARGE', 'The value exceeds the per-value storage limit.');
    }

    return withNamespaceLock(namespace, () => adapter.updateNamespace(namespace, (records) => {
      const current = records.find(([recordKey]) => recordKey === safeKey);
      const currentBytes = current ? serializedBytes(current[1]) : 0;
      const nextBytes = records.reduce((total, [recordKey, recordValue]) =>
        total + (recordKey === safeKey ? 0 : recordBytes(recordKey, recordValue)), 0) +
        recordBytes(safeKey, safeValue);

      if (!current && records.length >= appMaxRecords) {
        throw storageError('RECORD_LIMIT_EXCEEDED', 'The mini-app has reached its storage record limit.');
      }
      if (nextBytes > appQuotaBytes) {
        throw storageError('QUOTA_EXCEEDED', 'The mini-app has reached its storage quota.');
      }

      return {
        writes: [[safeKey, safeValue]],
        deletes: [],
        result: Object.freeze({ key: safeKey, bytes: valueBytes, replaced: Boolean(current), previousBytes: currentBytes }),
      };
    }));
  }

  async function remove(context, key) {
    const namespace = getNamespace(context);
    return withNamespaceLock(namespace, () => adapter.delete(namespace, validateKey(key)));
  }

  async function clear(context) {
    const namespace = getNamespace(context);
    return withNamespaceLock(namespace, () => adapter.updateNamespace(namespace, (records) => ({
      writes: [],
      deletes: records.map(([key]) => key),
      result: Object.freeze({ removed: records.length }),
    })));
  }

  return Object.freeze({
    get,
    set,
    remove,
    clear,
    getUsage: async (context) => {
      const namespace = getNamespace(context);
      return withNamespaceLock(namespace, async () => {
        const records = await adapter.entries(namespace);
        return Object.freeze({
          records: records.length,
          bytes: records.reduce((total, [key, value]) => total + recordBytes(key, value), 0),
          maxRecords: appMaxRecords,
          quotaBytes: appQuotaBytes,
        });
      });
    },
  });
}

export function createMemoryStorageAdapter() {
  const namespaces = new Map();
  function getNamespace(namespace) {
    let records = namespaces.get(namespace);
    if (!records) {
      records = new Map();
      namespaces.set(namespace, records);
    }
    return records;
  }
  return Object.freeze({
    async get(namespace, key) {
      const value = getNamespace(namespace).get(key);
      return value === undefined ? undefined : cloneJson(value);
    },
    async set(namespace, key, value) {
      getNamespace(namespace).set(key, cloneJson(value));
    },
    async delete(namespace, key) {
      return getNamespace(namespace).delete(key);
    },
    async entries(namespace) {
      return [...getNamespace(namespace)].map(([key, value]) => [key, cloneJson(value)]);
    },
    async updateNamespace(namespace, updater) {
      if (typeof updater !== 'function') throw new TypeError('A namespace update function is required.');
      const records = getNamespace(namespace);
      const snapshot = [...records].map(([key, value]) => [key, cloneJson(value)]);
      const change = updater(snapshot);
      if (!change || !Array.isArray(change.writes) || !Array.isArray(change.deletes)) {
        throw new TypeError('A namespace update must return writes and deletes arrays.');
      }
      for (const key of change.deletes) records.delete(key);
      for (const [key, value] of change.writes) records.set(key, cloneJson(value));
      return change.result;
    },
  });
}

export const MINI_APP_STORAGE_LIMITS = Object.freeze({
  keyMaxLength: KEY_MAX_LENGTH,
  valueMaxBytes: VALUE_MAX_BYTES,
  appQuotaBytes: APP_QUOTA_BYTES,
  appMaxRecords: APP_MAX_RECORDS,
});
