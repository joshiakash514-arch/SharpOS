const APP_ID_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*)+$/;
const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const RUNTIME_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

export const DEFAULT_CAPABILITIES = Object.freeze([
  'storage.local',
  'notifications.show',
  'theme.read',
  'navigation.open',
]);

function capabilityError(code, message) {
  const error = new Error(message);
  error.name = 'CapabilityAuthorityError';
  error.code = code;
  return error;
}

function assertCapabilityName(capability, supported) {
  if (typeof capability !== 'string' || !supported.has(capability)) {
    throw capabilityError('CAPABILITY_UNSUPPORTED', 'The requested capability is not supported.');
  }
}

/**
 * Creates host-internal authority for issuing and revoking app runtime contexts.
 *
 * Only the host should retain this authority. A mini-app receives the frozen
 * public context, never this object. This enforces host-service policy; it is
 * not a JavaScript sandbox for mutually untrusted code sharing one WebView.
 */
export function createCapabilityAuthority({
  supportedCapabilities = DEFAULT_CAPABILITIES,
} = {}) {
  if (!Array.isArray(supportedCapabilities) || supportedCapabilities.length === 0) {
    throw new TypeError('A non-empty capability catalogue is required.');
  }

  const supported = new Set(supportedCapabilities);
  if (
    supported.size !== supportedCapabilities.length ||
    supportedCapabilities.some((item) => typeof item !== 'string' || item.length === 0)
  ) {
    throw new TypeError('The capability catalogue must contain unique non-empty strings.');
  }

  const contexts = new WeakMap();

  function createContext({
    appId,
    appVersion,
    runtimeId,
    grantedCapabilities = [],
  } = {}) {
    if (typeof appId !== 'string' || !APP_ID_PATTERN.test(appId)) {
      throw new TypeError('A valid host-registered app ID is required.');
    }
    if (typeof appVersion !== 'string' || !SEMVER_PATTERN.test(appVersion)) {
      throw new TypeError('A valid semantic app version is required.');
    }
    if (typeof runtimeId !== 'string' || !RUNTIME_ID_PATTERN.test(runtimeId)) {
      throw new TypeError('A host-generated runtime ID is required.');
    }
    if (!Array.isArray(grantedCapabilities)) {
      throw new TypeError('Effective capabilities must be an array.');
    }

    const grants = new Set();
    for (const capability of grantedCapabilities) {
      assertCapabilityName(capability, supported);
      if (grants.has(capability)) {
        throw new TypeError('Effective capabilities must not contain duplicates.');
      }
      grants.add(capability);
    }

    const app = Object.freeze({ id: appId, version: appVersion });
    const context = Object.freeze({ app, runtimeId });
    contexts.set(context, { app, runtimeId, grants, active: true });
    return context;
  }

  function getState(context) {
    const state = context && typeof context === 'object' ? contexts.get(context) : undefined;
    if (!state) {
      throw capabilityError('INVALID_RUNTIME_CONTEXT', 'The runtime context is not host-issued.');
    }
    if (!state.active) {
      throw capabilityError('RUNTIME_INACTIVE', 'The runtime context is no longer active.');
    }
    return state;
  }

  function assertGranted(context, capability) {
    assertCapabilityName(capability, supported);
    const state = getState(context);
    if (!state.grants.has(capability)) {
      throw capabilityError('CAPABILITY_DENIED', 'The runtime does not have the required capability.');
    }
    return Object.freeze({ appId: state.app.id, runtimeId: state.runtimeId });
  }

  function hasCapability(context, capability) {
    assertCapabilityName(capability, supported);
    const state = getState(context);
    return state.grants.has(capability);
  }

  function revokeCapability(context, capability) {
    assertCapabilityName(capability, supported);
    const state = getState(context);
    return state.grants.delete(capability);
  }

  function revokeContext(context) {
    const state = context && typeof context === 'object' ? contexts.get(context) : undefined;
    if (!state) {
      throw capabilityError('INVALID_RUNTIME_CONTEXT', 'The runtime context is not host-issued.');
    }
    if (!state.active) {
      return false;
    }
    state.active = false;
    state.grants.clear();
    return true;
  }

  function getIdentity(context) {
    const state = getState(context);
    return Object.freeze({
      appId: state.app.id,
      appVersion: state.app.version,
      runtimeId: state.runtimeId,
    });
  }

  return Object.freeze({
    createContext,
    assertGranted,
    hasCapability,
    revokeCapability,
    revokeContext,
    getIdentity,
  });
}
