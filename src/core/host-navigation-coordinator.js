import { HOST_ROUTE_IDS, createHostRouteCatalogue } from './route-catalogue.js';

function coordinatorError(code, message) {
  const error = new Error(message);
  error.name = 'HostNavigationCoordinatorError';
  error.code = code;
  return error;
}

function cloneRoute(route) {
  return Object.freeze({
    routeId: route.routeId,
    params: Object.freeze({ ...route.params }),
  });
}

function sameRoute(left, right) {
  return left.routeId === right.routeId &&
    JSON.stringify(left.params) === JSON.stringify(right.params);
}

function withTimeout(operation, timeoutMs, onTimeout) {
  let timer;
  return Promise.race([
    Promise.resolve().then(operation),
    new Promise((resolve) => {
      timer = setTimeout(() => {
        try { onTimeout?.(); } finally { resolve(false); }
      }, timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Coordinates host-owned navigation history and mini-app foreground changes.
 *
 * The runtime manager remains the only owner of mini-app lifecycle state.
 * This coordinator stores route snapshots only; it is not a security sandbox.
 */
export function createHostNavigationCoordinator({
  runtimeManager,
  routes = createHostRouteCatalogue(),
  initialRouteId = HOST_ROUTE_IDS.HOME,
  onRouteChange = () => {},
  backHandlers = {},
  backHandlerTimeoutMs = 500,
} = {}) {
  if (!runtimeManager || typeof runtimeManager.start !== 'function' ||
      typeof runtimeManager.pause !== 'function') {
    throw new TypeError('A host mini-app runtime manager is required.');
  }
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new TypeError('A non-empty host route catalogue is required.');
  }
  if (typeof onRouteChange !== 'function') {
    throw new TypeError('onRouteChange must be a function.');
  }
  if (!Number.isSafeInteger(backHandlerTimeoutMs) || backHandlerTimeoutMs < 1) {
    throw new TypeError('backHandlerTimeoutMs must be a positive safe integer.');
  }
  for (const [name, handler] of Object.entries(backHandlers)) {
    if (!['dismissOverlay', 'exitSubmode', 'handleMiniAppBack'].includes(name) &&
        handler !== undefined) {
      throw new TypeError(`Unsupported Back handler: ${name}.`);
    }
    if (handler !== undefined && typeof handler !== 'function') {
      throw new TypeError(`Back handler ${name} must be a function.`);
    }
  }

  const routeMap = new Map();
  for (const route of routes) {
    if (!route || typeof route.id !== 'string' || typeof route.validateParams !== 'function' ||
        routeMap.has(route.id)) {
      throw new TypeError('Route definitions require unique IDs and parameter validators.');
    }
    routeMap.set(route.id, route);
  }
  if (!routeMap.has(initialRouteId)) {
    throw new TypeError('The initial route must exist in the host route catalogue.');
  }

  let current = Object.freeze({ routeId: initialRouteId, params: Object.freeze({}) });
  const history = [];
  const subscribers = new Set();
  let disposed = false;
  let queue = Promise.resolve();

  function serialize(operation) {
    const result = queue.then(operation);
    queue = result.catch(() => {});
    return result;
  }

  function getForegroundAppId() {
    return runtimeManager.foregroundAppId ?? null;
  }

  async function activate(route) {
    if (route.routeId === HOST_ROUTE_IDS.MINI_APP_LAUNCH) {
      await runtimeManager.start(route.params.appId);
      return;
    }

    const foregroundAppId = getForegroundAppId();
    if (foregroundAppId) {
      await runtimeManager.pause(foregroundAppId);
    }
  }

  function publicSnapshot() {
    return Object.freeze({ current: cloneRoute(current), canGoBack: history.length > 0 });
  }

  function notifyRouteChange() {
    for (const record of subscribers) {
      if (!record.active) continue;
      record.pending.push(publicSnapshot());
      if (record.pending.length > 100) {
        record.active = false;
        record.pending.length = 0;
        subscribers.delete(record);
        continue;
      }
      if (!record.scheduled) {
        record.scheduled = true;
        queueMicrotask(() => {
          record.scheduled = false;
          while (record.active && !disposed && record.pending.length) {
            try { record.listener(record.pending.shift()); } catch { /* Observer failures do not roll back navigation. */ }
          }
        });
      }
    }
    try {
      onRouteChange(Object.freeze({
        current,
        canGoBack: history.length > 0,
        historyDepth: history.length,
      }));
    } catch {
      // Rendering observers cannot roll back a committed navigation change.
      // The host UI should surface its own rendering errors through diagnostics.
    }
  }

  function publish(route) {
    const currentIsCategory = current.routeId === HOST_ROUTE_IDS.SETTINGS && Boolean(current.params.categoryId);
    const nextIsCategory = route.routeId === HOST_ROUTE_IDS.SETTINGS && Boolean(route.params.categoryId);
    if (!sameRoute(current, route) && !(currentIsCategory && nextIsCategory)) {
      history.push(current);
    }
    current = cloneRoute(route);
    notifyRouteChange();
    return Object.freeze({
      status: 'accepted',
      routeId: current.routeId,
      params: current.params,
    });
  }

  async function navigateInternal(routeId, params = {}) {
    if (disposed) throw coordinatorError("HOST_DISPOSED", "The host has been disposed.");
    if (typeof routeId !== 'string' || !routeMap.has(routeId)) {
      throw coordinatorError('ROUTE_NOT_FOUND', 'The requested host route is unavailable.');
    }
    if (params === null || typeof params !== 'object' || Array.isArray(params)) {
      throw coordinatorError('INVALID_ARGUMENT', 'Route parameters must be an object.');
    }

    const route = routeMap.get(routeId);
    const safeParams = Object.freeze({ ...params });
    if (route.validateParams(safeParams) !== true) {
      throw coordinatorError('INVALID_ARGUMENT', 'Route parameters did not pass host validation.');
    }

    const next = Object.freeze({ routeId, params: safeParams });
    if (sameRoute(current, next)) {
      return Object.freeze({ status: 'accepted', routeId, params: current.params });
    }

    await activate(next);
    return publish(next);
  }

  async function runBackHandler(handler) {
    if (typeof handler !== 'function') return false;
    const controller = new AbortController();
    try {
      const handled = await withTimeout(
        () => handler(Object.freeze({ signal: controller.signal })),
        backHandlerTimeoutMs,
        () => controller.abort(),
      );
      return handled === true;
    } catch {
      return false;
    }
  }

  async function backInternal() {
    if (disposed) throw coordinatorError("HOST_DISPOSED", "The host has been disposed.");
    if (await runBackHandler(backHandlers.dismissOverlay)) {
      return Object.freeze({ status: 'handled', reason: 'overlay' });
    }
    if (await runBackHandler(backHandlers.exitSubmode)) {
      return Object.freeze({ status: 'handled', reason: 'submode' });
    }
    if (
      current.routeId === HOST_ROUTE_IDS.MINI_APP_LAUNCH &&
      await runBackHandler(backHandlers.handleMiniAppBack)
    ) {
      return Object.freeze({ status: 'handled', reason: 'mini-app' });
    }

    const destination = history[history.length - 1];
    if (!destination) {
      return Object.freeze({ status: 'at-root', routeId: current.routeId });
    }

    await activate(destination);
    history.pop();
    current = cloneRoute(destination);
    notifyRouteChange();
    return Object.freeze({
      status: 'navigated',
      routeId: current.routeId,
      params: current.params,
    });
  }

  return Object.freeze({
    navigate: (routeId, params) => serialize(() => navigateInternal(routeId, params)),
    back: () => serialize(backInternal),
    getSnapshot() {
      return Object.freeze({
        current,
        canGoBack: history.length > 0,
        historyDepth: history.length,
      });
    },
    getHistory() {
      return Object.freeze(history.map(cloneRoute));
    },
    getPublicSnapshot() {
      if (disposed) throw coordinatorError("HOST_DISPOSED", "The host has been disposed.");
      return publicSnapshot();
    },
    subscribe(listener) {
      if (disposed) throw coordinatorError("HOST_DISPOSED", "The host has been disposed.");
      if (typeof listener !== "function") throw coordinatorError("INVALID_ARGUMENT", "A listener function is required.");
      const record = { listener, active: true, pending: [], scheduled: false };
      subscribers.add(record);
      record.pending.push(publicSnapshot());
      record.scheduled = true;
      queueMicrotask(() => {
        record.scheduled = false;
        while (record.active && !disposed && record.pending.length) {
          try { record.listener(record.pending.shift()); } catch { /* Ignore observer errors. */ }
        }
      });
      return () => {
        if (!record.active) return;
        record.active = false;
        record.pending.length = 0;
        subscribers.delete(record);
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const record of subscribers) { record.active = false; record.pending.length = 0; }
      subscribers.clear();
    },
  });
}
