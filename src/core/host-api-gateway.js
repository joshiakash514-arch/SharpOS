const SERVICE_NAME_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/;
const METHOD_NAME_PATTERN = /^[a-z][A-Za-z0-9]*$/;

function gatewayError(code, message) {
  const error = new Error(message);
  error.name = 'HostApiGatewayError';
  error.code = code;
  return error;
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneJson(value, depth = 0, seen = new WeakSet(), maxContainerEntries = 16 * 1024) {
  if (depth > 16) throw gatewayError('INVALID_ARGUMENT', 'Request data is too deeply nested.');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw gatewayError('INVALID_ARGUMENT', 'Request data contains an invalid number.');
    return value;
  }
  if (typeof value !== 'object' || seen.has(value)) {
    throw gatewayError('INVALID_ARGUMENT', 'Request data must be plain JSON data.');
  }

  const prototype = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    if (prototype !== Array.prototype || value.length > maxContainerEntries) {
      throw gatewayError('INVALID_ARGUMENT', 'Request arrays must be bounded and use the standard prototype.');
    }

    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1 || keys[keys.length - 1] !== 'length') {
      throw gatewayError('INVALID_ARGUMENT', 'Request arrays must be dense and cannot have custom properties.');
    }

    seen.add(value);
    const result = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw gatewayError('INVALID_ARGUMENT', 'Request arrays must contain only dense data properties.');
      }
      result.push(cloneJson(descriptor.value, depth + 1, seen, maxContainerEntries));
    }
    seen.delete(value);
    return Object.freeze(result);
  }

  if (!isPlainObject(value)) {
    throw gatewayError('INVALID_ARGUMENT', 'Request objects must be plain objects.');
  }

  const keys = Reflect.ownKeys(value);
  if (keys.length > maxContainerEntries || keys.some((key) => typeof key !== 'string')) {
    throw gatewayError('INVALID_ARGUMENT', 'Request objects must have bounded string keys only.');
  }

  seen.add(value);
  const result = Object.create(null);
  for (const key of keys) {
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
      throw gatewayError('INVALID_ARGUMENT', 'Request data contains a reserved key.');
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw gatewayError('INVALID_ARGUMENT', 'Request objects must contain only enumerable data properties.');
    }
    result[key] = cloneJson(descriptor.value, depth + 1, seen, maxContainerEntries);
  }
  seen.delete(value);
  return Object.freeze(result);
}

/**
 * Host-owned request/response gateway for versioned internal services.
 * Method validators and limits are supplied by trusted host service modules.
 * This is an authorization boundary for host services, not a JS sandbox.
 */
export function createHostApiGateway({
  registry,
  capabilityAuthority,
  maxRequestBytes = 16 * 1024,
  maxRequests = 60,
  windowMs = 60_000,
} = {}) {
  if (!registry || typeof registry.register !== 'function' || typeof registry.resolve !== 'function') {
    throw new TypeError('A host-owned service registry is required.');
  }
  if (!capabilityAuthority || typeof capabilityAuthority.assertGranted !== 'function' ||
      typeof capabilityAuthority.getIdentity !== 'function') {
    throw new TypeError('A host capability authority is required.');
  }
  for (const [name, value] of Object.entries({ maxRequestBytes, maxRequests, windowMs })) {
    if (!Number.isSafeInteger(value) || value < 1) throw new TypeError(`${name} must be a positive safe integer.`);
  }

  const policies = new Map();
  const requestWindows = new Map();

  function registerService({ name, version, methods } = {}) {
    if (typeof name !== 'string' || !SERVICE_NAME_PATTERN.test(name)) throw new TypeError('A valid service name is required.');
    if (!Number.isSafeInteger(version) || version < 1) throw new TypeError('A positive service version is required.');
    if (!isPlainObject(methods) || Object.keys(methods).length === 0) throw new TypeError('Service methods are required.');
    const registryMethods = Object.create(null);
    const methodPolicies = new Map();

    for (const [methodName, definition] of Object.entries(methods)) {
      if (!METHOD_NAME_PATTERN.test(methodName) || !isPlainObject(definition)) {
        throw new TypeError('Each method must have a valid name and policy definition.');
      }
      const { capability, validateArgs, validateResult, handler, maxBytes = maxRequestBytes, maxResponseBytes = maxBytes } = definition;
      if (typeof capability !== 'string' || capability.length === 0) throw new TypeError('Each method requires a capability.');
      if (typeof validateArgs !== 'function') throw new TypeError('Each method requires a host argument validator.');
      if (typeof validateResult !== 'function') throw new TypeError('Each method requires a host result validator.');
      if (typeof handler !== 'function') throw new TypeError('Each method requires a host handler.');
      if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > maxRequestBytes) {
        throw new TypeError('Method request limits must be positive and no greater than the gateway limit.');
      }
      if (!Number.isSafeInteger(maxResponseBytes) || maxResponseBytes < 1 || maxResponseBytes > maxRequestBytes) {
        throw new TypeError('Method response limits must be positive and no greater than the gateway limit.');
      }
      registryMethods[methodName] = handler;
      methodPolicies.set(methodName, Object.freeze({ capability, validateArgs, validateResult, maxBytes, maxResponseBytes }));
    }

    const contract = registry.register({ name, version, methods: registryMethods });
    policies.set(name, methodPolicies);
    return contract;
  }

  function consumeQuota(appId, serviceName, now) {
    const key = `${appId}:${serviceName}`;
    let window = requestWindows.get(key);
    if (!window || now - window.startedAt >= windowMs) {
      window = { startedAt: now, count: 0 };
      requestWindows.set(key, window);
    }
    if (window.count >= maxRequests) {
      throw gatewayError('QUOTA_EXCEEDED', 'The app has reached the request limit for this service.');
    }
    window.count += 1;
  }

  async function invoke(context, serviceName, methodName, args, expectedVersion) {
    // Identity is always derived from the unforgeable host context.
    const identity = capabilityAuthority.getIdentity(context);
    if (typeof serviceName !== 'string' || typeof methodName !== 'string') {
      throw gatewayError('INVALID_ARGUMENT', 'A service and method name are required.');
    }
    const methodMap = policies.get(serviceName);
    const policy = methodMap?.get(methodName);
    if (!policy) {
      // Resolve to preserve stable service/method/version errors.
      registry.resolve(serviceName, methodName, expectedVersion);
      throw gatewayError('METHOD_NOT_FOUND', 'The requested service method is unavailable.');
    }
    const handler = registry.resolve(serviceName, methodName, expectedVersion);
    capabilityAuthority.assertGranted(context, policy.capability);

    const safeArgs = args === undefined ? Object.freeze(Object.create(null)) : cloneJson(args, 0, new WeakSet(), maxRequestBytes);
    if (!isPlainObject(safeArgs)) throw gatewayError('INVALID_ARGUMENT', 'Service arguments must be a plain object.');
    let serialized;
    try { serialized = JSON.stringify(safeArgs); }
    catch { throw gatewayError('INVALID_ARGUMENT', 'Service arguments must be serializable JSON.'); }
    const bytes = new TextEncoder().encode(serialized).byteLength;
    if (bytes > policy.maxBytes) throw gatewayError('PAYLOAD_TOO_LARGE', 'Service arguments exceed the allowed size.');

    let valid;
    try { valid = policy.validateArgs(safeArgs); }
    catch { throw gatewayError('INVALID_ARGUMENT', 'Service arguments failed validation.'); }
    if (valid !== true) throw gatewayError('INVALID_ARGUMENT', 'Service arguments failed validation.');

    consumeQuota(identity.appId, serviceName, Date.now());
    // Re-check immediately before dispatch so revocation during validation wins.
    const caller = capabilityAuthority.assertGranted(context, policy.capability);
    const rawResult = await handler(safeArgs, Object.freeze({ ...caller, serviceName, serviceVersion: expectedVersion ?? registry.describe().find((item) => item.name === serviceName).version }));
    let safeResult;
    try {
      safeResult = cloneJson(rawResult, 0, new WeakSet(), policy.maxResponseBytes);
    } catch {
      throw gatewayError('INVALID_SERVICE_RESPONSE', 'The service returned data that is not valid JSON.');
    }
    let responseSerialized;
    try { responseSerialized = JSON.stringify(safeResult); }
    catch { throw gatewayError('INVALID_SERVICE_RESPONSE', 'The service returned data that is not valid JSON.'); }
    const responseBytes = new TextEncoder().encode(responseSerialized).byteLength;
    if (responseBytes > policy.maxResponseBytes) {
      throw gatewayError('RESPONSE_TOO_LARGE', 'The service response exceeds the allowed size.');
    }
    let resultValid;
    try { resultValid = policy.validateResult(safeResult); }
    catch { throw gatewayError('INVALID_SERVICE_RESPONSE', 'The service response failed validation.'); }
    if (resultValid !== true) {
      throw gatewayError('INVALID_SERVICE_RESPONSE', 'The service response failed validation.');
    }
    return safeResult;
  }

  function createFacade(context) {
    capabilityAuthority.getIdentity(context);
    return Object.freeze({
      call: (serviceName, methodName, args, expectedVersion) =>
        invoke(context, serviceName, methodName, args, expectedVersion),
    });
  }

  return Object.freeze({
    registerService,
    createFacade,
    describeServices: () => registry.describe(),
  });
}
