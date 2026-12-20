const ROUTE_ID_PATTERN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const DEFAULT_MAX_PARAMS_BYTES = 16 * 1024;
const DEFAULT_MAX_PARAMS_DEPTH = 8;

function navigationError(code, message) {
  const error = new Error(message);
  error.name = 'NavigationServiceError';
  error.code = code;
  return error;
}

function cloneAndValidate(value, depth = 0, seen = new WeakSet()) {
  if (depth > DEFAULT_MAX_PARAMS_DEPTH) {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters are too deeply nested.');
  }

  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters contain an invalid number.');
    }
    return value;
  }

  if (typeof value !== 'object' || seen.has(value)) {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be plain JSON data.');
  }

  let prototype;
  let ownKeys;
  try {
    prototype = Object.getPrototypeOf(value);
    ownKeys = Reflect.ownKeys(value);
  } catch {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be inspectable plain JSON data.');
  }

  if (Array.isArray(value)) {
    if (prototype !== Array.prototype || ownKeys.length !== value.length + 1) {
      throw navigationError('INVALID_ARGUMENT', 'Navigation arrays must be dense standard arrays without extra properties.');
    }

    seen.add(value);
    const result = [];
    for (let index = 0; index < value.length; index += 1) {
      let descriptor;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      } catch {
        throw navigationError('INVALID_ARGUMENT', 'Navigation arrays must contain ordinary data properties.');
      }
      if (!descriptor || !descriptor.enumerable || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
        throw navigationError('INVALID_ARGUMENT', 'Navigation arrays must be dense arrays of ordinary data values.');
      }
      result.push(cloneAndValidate(descriptor.value, depth + 1, seen));
    }
    seen.delete(value);
    return Object.freeze(result);
  }

  if (prototype !== Object.prototype && prototype !== null) {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be plain objects.');
  }

  seen.add(value);
  const result = Object.create(null);
  for (const key of ownKeys) {
    if (typeof key !== 'string') {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters cannot contain symbol keys.');
    }
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters contain a reserved key.');
    }

    let descriptor;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must contain ordinary data properties.');
    }
    if (!descriptor || !descriptor.enumerable || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters cannot contain accessors or hidden properties.');
    }
    result[key] = cloneAndValidate(descriptor.value, depth + 1, seen);
  }
  seen.delete(value);
  return Object.freeze(result);
}
function normalizeParams(params, maxBytes) {
  if (params === undefined) return Object.freeze(Object.create(null));

  let safeParams;
  try {
    safeParams = cloneAndValidate(params);
  } catch (error) {
    if (error?.name === 'NavigationServiceError') throw error;
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be plain JSON data.');
  }
  if (safeParams === null || Array.isArray(safeParams) || typeof safeParams !== 'object') {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be a plain object.');
  }

  let serialized;
  try {
    serialized = JSON.stringify(safeParams);
  } catch {
    throw navigationError('INVALID_ARGUMENT', 'Navigation parameters must be serializable JSON.');
  }
  if (new TextEncoder().encode(serialized).byteLength > maxBytes) {
    throw navigationError('PAYLOAD_TOO_LARGE', 'Navigation parameters exceed the allowed size.');
  }
  return safeParams;
}

/**
 * Host-owned route allowlist and navigation dispatcher.
 * The caller context must be issued by the host capability authority.
 */
export function createNavigationService({
  capabilityAuthority,
  routes,
  dispatch,
  maxParamsBytes = DEFAULT_MAX_PARAMS_BYTES,
} = {}) {
  if (
    capabilityAuthority === null ||
    typeof capabilityAuthority !== 'object' ||
    typeof capabilityAuthority.assertGranted !== 'function'
  ) {
    throw new TypeError('A host capability authority is required.');
  }
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new TypeError('At least one host-registered route is required.');
  }
  if (typeof dispatch !== 'function') {
    throw new TypeError('A host navigation dispatcher is required.');
  }
  if (!Number.isSafeInteger(maxParamsBytes) || maxParamsBytes < 1) {
    throw new TypeError('The navigation parameter limit must be a positive safe integer.');
  }

  const routeMap = new Map();
  for (const route of routes) {
    if (route === null || typeof route !== 'object' || Array.isArray(route)) {
      throw new TypeError('Every route definition must be an object.');
    }
    const { id, allowedAppIds, validateParams } = route;
    if (typeof id !== 'string' || !ROUTE_ID_PATTERN.test(id)) {
      throw new TypeError('Route IDs must be stable lowercase identifiers.');
    }
    if (routeMap.has(id)) {
      throw new TypeError('Route IDs must be unique.');
    }
    if (
      allowedAppIds !== undefined &&
      (!Array.isArray(allowedAppIds) ||
        allowedAppIds.length === 0 ||
        allowedAppIds.some((appId) => typeof appId !== 'string' || appId.length === 0))
    ) {
      throw new TypeError('Route app allowlists must contain non-empty app IDs.');
    }
    if (validateParams !== undefined && typeof validateParams !== 'function') {
      throw new TypeError('Route parameter validators must be functions.');
    }

    routeMap.set(id, Object.freeze({
      id,
      allowedAppIds: allowedAppIds === undefined ? null : new Set(allowedAppIds),
      validateParams: validateParams ?? (() => true),
    }));
  }

  async function open(context, routeId, params) {
    const caller = capabilityAuthority.assertGranted(context, 'navigation.open');

    if (typeof routeId !== 'string' || !ROUTE_ID_PATTERN.test(routeId)) {
      throw navigationError('INVALID_ARGUMENT', 'A valid registered route ID is required.');
    }

    const route = routeMap.get(routeId);
    if (!route) {
      throw navigationError('ROUTE_NOT_FOUND', 'The requested route is not registered.');
    }
    if (route.allowedAppIds && !route.allowedAppIds.has(caller.appId)) {
      throw navigationError('ROUTE_DENIED', 'The caller is not allowed to open this route.');
    }

    const safeParams = normalizeParams(params, maxParamsBytes);
    let valid;
    try {
      valid = route.validateParams(safeParams);
    } catch {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters did not pass route validation.');
    }
    if (valid !== true) {
      throw navigationError('INVALID_ARGUMENT', 'Navigation parameters did not pass route validation.');
    }

    await dispatch(Object.freeze({
      routeId: route.id,
      params: safeParams,
      caller,
    }));

    return Object.freeze({ status: 'accepted', routeId: route.id });
  }

  function createFacade(context) {
    // Validate the context before issuing a facade; open() re-checks its grant
    // on every call so revocation and runtime shutdown take effect immediately.
    capabilityAuthority.getIdentity(context);
    return Object.freeze({
      open: (routeId, params) => open(context, routeId, params),
    });
  }

  return Object.freeze({
    createFacade,
    listRoutes: () => Object.freeze([...routeMap.keys()].sort()),
  });
}
