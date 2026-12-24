const issuedAdapters = new WeakSet();
const adapterDisposers = new WeakMap();
function adapterError(code, message) {
  return Object.assign(new Error(message), { name: "UiHostAdapterError", code });
}
function requireMethod(object, method, label) {
  if (!object || typeof object !== "object" || typeof object[method] !== "function") {
    throw new TypeError(`The UI host adapter requires ${label}.`);
  }
}
function immutableAvailability(navigation, preferences) {
  return Object.freeze({
    navigation: Object.freeze({ available: navigation === true }),
    preferences: Object.freeze({ available: preferences === true }),
  });
}

/** Creates the immutable Product UI adapter defined by Contract v2 / v1.0.0. */
export function createUiHostAdapter({
  navigation, preferences, availability = { navigation: true, preferences: true },
  registerCleanup,
} = {}) {
  for (const method of ["open", "back", "getSnapshot", "subscribe"]) {
    requireMethod(navigation, method, `navigation.${method}()`);
  }
  for (const method of ["getSnapshot", "set", "subscribe"]) {
    requireMethod(preferences, method, `preferences.${method}()`);
  }
  if (!availability || typeof availability.navigation !== "boolean" ||
      typeof availability.preferences !== "boolean" ||
      Object.keys(availability).some((key) => !["navigation", "preferences"].includes(key))) {
    throw new TypeError("A valid adapter availability descriptor is required.");
  }
  if (registerCleanup !== undefined && typeof registerCleanup !== "function") {
    throw new TypeError("registerCleanup must be a function.");
  }
  let disposed = false;
  const activeUnsubscribers = new Set();
  const assertActive = () => {
    if (disposed) throw adapterError("HOST_DISPOSED", "The host has been disposed.");
  };
  const wrapService = (service, name, methods) => {
    const facade = {};
    for (const method of methods) {
      facade[method] = (...args) => {
        try {
          assertActive();
          if (!availability[name]) return Promise.reject(adapterError("SERVICE_UNAVAILABLE", `The ${name} service is unavailable.`));
          const result = service[method](...args);
          if (method === "subscribe" || method === "getSnapshot") return result;
          return Promise.resolve(result).catch((error) => {
            if (disposed || error?.code === "RUNTIME_INACTIVE") throw adapterError("HOST_DISPOSED", "The host has been disposed.");
            if (error?.code === "ROUTE_NOT_FOUND") throw adapterError("INVALID_ARGUMENT", "The requested route is invalid.");
            throw error;
          });
        } catch (error) {
          return method === "subscribe" || method === "getSnapshot" ? (() => { throw error; })() : Promise.reject(error);
        }
      };
    }
    if (methods.includes("subscribe")) {
      const subscribe = facade.subscribe;
      facade.subscribe = (listener) => {
        assertActive();
        if (!availability[name]) throw adapterError("SERVICE_UNAVAILABLE", `The ${name} service is unavailable.`);
        if (typeof listener !== "function") throw adapterError("INVALID_ARGUMENT", "A listener function is required.");
        let active = true;
        let innerUnsubscribe;
        const unsubscribe = () => {
          if (!active) return;
          active = false;
          activeUnsubscribers.delete(unsubscribe);
          innerUnsubscribe?.();
        };
        innerUnsubscribe = service.subscribe((value) => {
          if (active && !disposed) listener(value);
        });
        activeUnsubscribers.add(unsubscribe);
        return unsubscribe;
      };
    }
    return Object.freeze(facade);
  };
  const frozen = Object.freeze({
    contractVersion: "1.0.0",
    availability: immutableAvailability(availability.navigation, availability.preferences),
    navigation: wrapService(navigation, "navigation", ["open", "back", "getSnapshot", "subscribe"]),
    preferences: wrapService(preferences, "preferences", ["getSnapshot", "set", "subscribe"]),
  });
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const unsubscribe of [...activeUnsubscribers]) unsubscribe();
    activeUnsubscribers.clear();
  }
  registerCleanup?.(dispose);
  adapterDisposers.set(frozen, dispose);
  issuedAdapters.add(frozen);
  return frozen;
}
export function disposeUiHostAdapter(value) {
  adapterDisposers.get(value)?.();
}
export function isUiHostAdapter(value) {
  return value !== null && typeof value === "object" && issuedAdapters.has(value);
}
