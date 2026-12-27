const DEFAULT_VALUES = Object.freeze({ "appearance.theme": "sakura" });
const THEMES = new Set(["sakura", "monochrome"]);

function error(code, message) {
  return Object.assign(new Error(message), { name: "HostPreferencesError", code });
}
function snapshot(revision, values) {
  return Object.freeze({
    schemaVersion: 1,
    revision,
    values: Object.freeze({ ...values }),
  });
}

/** Host-owned in-memory preferences provider for Contract v2. */
export function createHostPreferencesService({ initialValues = DEFAULT_VALUES } = {}) {
  if (!initialValues || typeof initialValues !== "object" || Array.isArray(initialValues) ||
      Object.keys(initialValues).length !== 1 ||
      !THEMES.has(initialValues["appearance.theme"])) {
    throw new TypeError("Initial preferences do not match schema version 1.");
  }
  let revision = 0;
  let values = { "appearance.theme": initialValues["appearance.theme"] };
  let disposed = false;
  const listeners = new Set();
  const queues = new Map();

  function assertActive() {
    if (disposed) throw error("HOST_DISPOSED", "The host has been disposed.");
  }
  function getSnapshot() {
    assertActive();
    return snapshot(revision, values);
  }
  function subscribe(listener) {
    assertActive();
    if (typeof listener !== "function") throw error("INVALID_ARGUMENT", "A listener function is required.");
    const record = { listener, active: true, queue: [] };
    listeners.add(record);
    const unsubscribe = () => {
      if (!record.active) return;
      record.active = false;
      record.queue.length = 0;
      listeners.delete(record);
    };
    enqueue(record, getSnapshot());
    return unsubscribe;
  }
  function enqueue(record, value) {
    if (!record.active || disposed) return;
    record.queue.push(value);
    if (record.queue.length > 100) {
      record.active = false;
      record.queue.length = 0;
      listeners.delete(record);
      return;
    }
    if (queues.has(record)) return;
    const token = {};
    queues.set(record, token);
    queueMicrotask(() => {
      if (queues.get(record) !== token) return;
      queues.delete(record);
      while (record.active && !disposed && record.queue.length) {
        const next = record.queue.shift();
        try { record.listener(next); } catch { /* Observer failures do not roll back commits. */ }
      }
    });
  }
  async function set(key, value, options = {}) {
    assertActive();
    if (key !== "appearance.theme" || !THEMES.has(value) ||
        !options || typeof options !== "object" || Array.isArray(options) ||
        Object.keys(options).some((name) => name !== "expectedRevision")) {
      throw error("INVALID_ARGUMENT", "The preference key, value, or options are invalid.");
    }
    if (options.expectedRevision !== undefined &&
        (!Number.isSafeInteger(options.expectedRevision) || options.expectedRevision < 0)) {
      throw error("INVALID_ARGUMENT", "expectedRevision must be a non-negative safe integer.");
    }
    // No await occurs between revision comparison and commit: writes are atomic
    // within this JavaScript host realm.
    if (options.expectedRevision !== undefined && options.expectedRevision !== revision) {
      throw error("REVISION_CONFLICT", "The preferences have changed; read the latest snapshot and retry.");
    }
    assertActive();
    values = { ...values, [key]: value };
    revision += 1;
    const committed = snapshot(revision, values);
    for (const record of listeners) enqueue(record, committed);
    return committed;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const record of listeners) {
      record.active = false;
      record.queue.length = 0;
    }
    listeners.clear();
    queues.clear();
  }
  return Object.freeze({ getSnapshot, set, subscribe, dispose });
}
