import { validateMiniAppManifest } from './mini-app-manifest.js';

function registryError(code, message) {
  const error = new Error(message);
  error.name = 'MiniAppRegistryError';
  error.code = code;
  return error;
}

function freezeDefinition(manifest, grantedCapabilities) {
  return Object.freeze({
    id: manifest.id,
    name: manifest.name,
    version: manifest.version,
    description: manifest.description,
    entry: manifest.entry,
    icon: manifest.icon,
    manifestVersion: manifest.manifestVersion,
    capabilities: manifest.capabilities,
    data: manifest.data,
    grantedCapabilities: Object.freeze([...grantedCapabilities]),
  });
}

/**
 * Stores validated, host-bundled first-party mini-app definitions.
 *
 * The registry does not load or execute code, install packages, or grant
 * capabilities. A host policy resolver supplies the effective grants.
 */
export function createMiniAppRegistry({
  builtInApps = [],
  resolveCapabilities = () => [],
  supportedCapabilities,
} = {}) {
  if (!Array.isArray(builtInApps)) {
    throw new TypeError('Built-in mini-app definitions must be an array.');
  }
  if (typeof resolveCapabilities !== 'function') {
    throw new TypeError('A host capability-policy resolver is required.');
  }

  const definitions = new Map();

  function registerBuiltIn(definition) {
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
      throw registryError('INVALID_DEFINITION', 'A built-in mini-app definition is required.');
    }
    const manifest = validateMiniAppManifest(definition.manifest, {
      bundleFiles: definition.bundleFiles,
      ...(supportedCapabilities === undefined ? {} : { supportedCapabilities }),
    });
    if (definitions.has(manifest.id)) {
      throw registryError('DUPLICATE_APP_ID', 'A mini-app with this ID is already registered.');
    }

    const grants = resolveCapabilities(manifest);
    if (!Array.isArray(grants)) {
      throw registryError('INVALID_CAPABILITY_POLICY', 'The host capability policy must return an array.');
    }
    const requested = new Set(manifest.capabilities);
    const unique = new Set();
    for (const capability of grants) {
      if (typeof capability !== 'string' || !requested.has(capability) || unique.has(capability)) {
        throw registryError(
          'INVALID_CAPABILITY_POLICY',
          'Effective grants must be unique capabilities requested by the mini-app.',
        );
      }
      unique.add(capability);
    }

    const app = freezeDefinition(manifest, [...unique]);
    definitions.set(app.id, app);
    return app;
  }

  for (const definition of builtInApps) registerBuiltIn(definition);

  return Object.freeze({
    has(appId) {
      return definitions.has(appId);
    },
    getAppDefinition(appId) {
      return definitions.get(appId) ?? null;
    },
    list() {
      return Object.freeze([...definitions.values()]);
    },
    registerBuiltIn,
  });
}
