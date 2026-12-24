function storageError(code, message, cause) {
  const error = new Error(message, cause ? { cause } : undefined);
  error.name = 'IndexedDbStorageError';
  error.code = code;
  return error;
}

function validateLocation(namespace, key) {
  if (typeof namespace !== 'string' || namespace.length === 0 || namespace.includes('\0')) {
    throw new TypeError('A valid storage namespace is required.');
  }
  if (typeof key !== 'string' || key.length === 0 || key.includes('\0')) {
    throw new TypeError('A valid storage key is required.');
  }
}

/**
 * Creates a durable IndexedDB adapter for the mini-app storage service.
 *
 * Records are keyed by a host-derived namespace plus the mini-app key. The
 * adapter never accepts filesystem paths and does not expose the database.
 */
export function createIndexedDbStorageAdapter({
  indexedDB = globalThis.indexedDB,
  databaseName = 'sharpos-mini-app-storage',
  storeName = 'records',
  version = 1,
} = {}) {
  if (!indexedDB || typeof indexedDB.open !== 'function') {
    throw storageError('STORAGE_UNAVAILABLE', 'IndexedDB is not available in this environment.');
  }
  if (typeof databaseName !== 'string' || databaseName.length === 0 ||
      typeof storeName !== 'string' || storeName.length === 0 ||
      !Number.isSafeInteger(version) || version < 1) {
    throw new TypeError('A valid IndexedDB database name, store name, and version are required.');
  }

  let databasePromise = null;

  function openDatabase() {
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      let request;
      let settled = false;
      try {
        request = indexedDB.open(databaseName, version);
      } catch (error) {
        databasePromise = null;
        reject(storageError('DATABASE_OPEN_FAILED', 'The storage database could not be opened.', error));
        return;
      }

      request.onupgradeneeded = () => {
        const database = request.result;
        let store;
        if (!database.objectStoreNames.contains(storeName)) {
          store = database.createObjectStore(storeName, { keyPath: 'id' });
        } else {
          store = request.transaction.objectStore(storeName);
        }
        if (!store.indexNames.contains('namespace')) {
          store.createIndex('namespace', 'namespace', { unique: false });
        }
      };

      request.onblocked = () => {
        if (!settled) {
          settled = true;
          databasePromise = null;
          reject(storageError('DATABASE_BLOCKED', 'The storage database is blocked by another open connection.'));
        }
      };

      request.onerror = () => {
        if (!settled) {
          settled = true;
          databasePromise = null;
          reject(storageError('DATABASE_OPEN_FAILED', 'The storage database could not be opened.', request.error));
        }
      };

      request.onsuccess = () => {
        const database = request.result;
        if (settled) {
          database.close();
          return;
        }
        settled = true;
        database.onversionchange = () => {
          database.close();
          databasePromise = null;
        };
        resolve(database);
      };
    });

    return databasePromise;
  }

  async function transact(mode, operation) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      let transaction;
      let result;
      let operationError = null;
      const abort = (error) => {
        operationError = error;
        try { transaction.abort(); } catch { reject(error); }
      };

      try {
        transaction = database.transaction(storeName, mode);
        transaction.oncomplete = () => resolve(result);
        transaction.onabort = () => reject(operationError ?? storageError(
          'TRANSACTION_ABORTED',
          'The storage transaction was aborted.',
          transaction.error,
        ));
        transaction.onerror = () => {
          // The abort event settles the promise and preserves the transaction error.
        };
        operation(transaction.objectStore(storeName), (value) => { result = value; }, abort);
      } catch (error) {
        if (transaction) abort(storageError(
          'TRANSACTION_FAILED',
          'The storage transaction could not be started.',
          error,
        ));
        else reject(storageError('TRANSACTION_FAILED', 'The storage transaction could not be started.', error));
      }
    });
  }

  return Object.freeze({
    async get(namespace, key) {
      validateLocation(namespace, key);
      return transact('readonly', (store, setResult) => {
        const request = store.get(`${namespace}\0${key}`);
        request.onsuccess = () => setResult(request.result?.value);
      });
    },

    async set(namespace, key, value) {
      validateLocation(namespace, key);
      return transact('readwrite', (store) => {
        store.put({ id: `${namespace}\0${key}`, namespace, key, value });
      });
    },

    async delete(namespace, key) {
      validateLocation(namespace, key);
      return transact('readwrite', (store, setResult) => {
        const id = `${namespace}\0${key}`;
        const request = store.get(id);
        request.onsuccess = () => {
          const exists = request.result !== undefined;
          if (exists) store.delete(id);
          setResult(exists);
        };
      });
    },

    async entries(namespace) {
      if (typeof namespace !== 'string' || namespace.length === 0 || namespace.includes('\0')) {
        throw new TypeError('A valid storage namespace is required.');
      }
      return transact('readonly', (store, setResult) => {
        const request = store.index('namespace').getAll(namespace);
        request.onsuccess = () => setResult(request.result.map((record) => [record.key, record.value]));
      });
    },

    async updateNamespace(namespace, updater) {
      if (typeof namespace !== 'string' || namespace.length === 0 || namespace.includes('\\0')) {
        throw new TypeError('A valid storage namespace is required.');
      }
      if (typeof updater !== 'function') throw new TypeError('A namespace update function is required.');
      return transact('readwrite', (store, setResult, abort) => {
        const request = store.index('namespace').getAll(namespace);
        request.onsuccess = () => {
          try {
            const records = request.result.map((record) => [record.key, record.value]);
            const change = updater(records);
            if (!change || !Array.isArray(change.writes) || !Array.isArray(change.deletes)) {
              throw new TypeError('A namespace update must return writes and deletes arrays.');
            }
            for (const key of change.deletes) {
              validateLocation(namespace, key);
              store.delete(`${namespace}\\0${key}`);
            }
            for (const [key, value] of change.writes) {
              validateLocation(namespace, key);
              store.put({ id: `${namespace}\\0${key}`, namespace, key, value });
            }
            setResult(change.result);
          } catch (error) {
            abort(error);
          }
        };
      });
    },

    async close() {
      if (!databasePromise) return;
      const pending = databasePromise;
      databasePromise = null;
      try {
        const database = await pending;
        database.close();
      } catch {
        // Closing an adapter after a failed open is intentionally harmless.
      }
    },
  });
}
