const SERVICE_NAME_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/;
const METHOD_NAME_PATTERN = /^[a-z][A-Za-z0-9]*$/;

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function createRegistryError(code, message) {
  const error = new Error(message);
  error.name = 'ServiceRegistryError';
  error.code = code;
  return error;
}

/**
 * Creates the host-internal service routing registry.
 *
 * This registry only resolves versioned service methods. It does not grant
 * capabilities or authorize callers; the Host API gateway and each service
 * must enforce those checks at dispatch time.
 */
export function createServiceRegistry() {
  const services = new Map();

  function register(definition) {
    if (!isPlainObject(definition)) {
      throw new TypeError('A service definition object is required.');
    }

    const { name, version, methods } = definition;

    if (typeof name !== 'string' || !SERVICE_NAME_PATTERN.test(name)) {
      throw new TypeError('Service name must use a dotted lowercase identifier.');
    }

    if (!Number.isSafeInteger(version) || version < 1) {
      throw new TypeError('Service version must be a positive safe integer.');
    }

    if (!isPlainObject(methods) || Object.keys(methods).length === 0) {
      throw new TypeError('A service must define at least one method.');
    }

    if (services.has(name)) {
      throw createRegistryError('ALREADY_REGISTERED', 'The service is already registered.');
    }

    const handlers = new Map();

    for (const [methodName, handler] of Object.entries(methods)) {
      if (!METHOD_NAME_PATTERN.test(methodName)) {
        throw new TypeError('Service method names must be valid identifiers.');
      }

      if (typeof handler !== 'function') {
        throw new TypeError('Every service method must have a handler function.');
      }

      handlers.set(methodName, handler);
    }

    const contract = Object.freeze({
      name,
      version,
      methods: Object.freeze([...handlers.keys()].sort()),
    });

    services.set(name, { contract, handlers });
    return contract;
  }

  function resolve(serviceName, methodName, expectedVersion) {
    const service = services.get(serviceName);

    if (!service) {
      throw createRegistryError('SERVICE_NOT_FOUND', 'The requested service is unavailable.');
    }

    if (
      expectedVersion !== undefined &&
      expectedVersion !== service.contract.version
    ) {
      throw createRegistryError('VERSION_MISMATCH', 'The requested service version is unsupported.');
    }

    const handler = service.handlers.get(methodName);

    if (!handler) {
      throw createRegistryError('METHOD_NOT_FOUND', 'The requested service method is unavailable.');
    }

    return handler;
  }

  function describe() {
    return Object.freeze(
      [...services.values()]
        .map(({ contract }) => contract)
        .sort((left, right) => left.name.localeCompare(right.name)),
    );
  }

  return Object.freeze({ register, resolve, describe });
}
