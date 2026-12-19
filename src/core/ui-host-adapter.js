const ADAPTER_KEYS = new Set(['navigation', 'preferences']);
const issuedAdapters = new WeakSet();

function assertMethod(object, method, label) {
  if (object === null || typeof object !== 'object' || typeof object[method] !== 'function') {
    throw new TypeError(`The UI host adapter requires ${label}.`);
  }
}

/**
 * Builds the deliberately small interface that the launcher may consume.
 * The supplied functions must already enforce host policy at their service
 * boundaries. Never pass the service registry, capability authority, or
 * native plugin objects into this factory.
 */
export function createUiHostAdapter({ navigation, preferences } = {}) {
  assertMethod(navigation, 'open', 'navigation.open(routeId, params)');

  if (preferences !== undefined) {
    assertMethod(preferences, 'getSnapshot', 'preferences.getSnapshot()');
    assertMethod(preferences, 'subscribe', 'preferences.subscribe(listener)');
  }

  const adapter = {
    navigation: Object.freeze({
      open: navigation.open,
    }),
  };

  if (preferences !== undefined) {
    adapter.preferences = Object.freeze({
      getSnapshot: preferences.getSnapshot,
      subscribe: preferences.subscribe,
    });
  }

  for (const key of Object.keys(adapter)) {
    if (!ADAPTER_KEYS.has(key)) {
      throw new TypeError('The UI host adapter contains an unsupported surface.');
    }
  }

  const frozenAdapter = Object.freeze(adapter);
  issuedAdapters.add(frozenAdapter);
  return frozenAdapter;
}

/** Internal host check; do not expose this predicate to mini-app code. */
export function isUiHostAdapter(value) {
  return value !== null && typeof value === 'object' && issuedAdapters.has(value);
}
