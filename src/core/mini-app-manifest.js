import { DEFAULT_CAPABILITIES } from './security/capability-authority.js';

const APP_ID_PATTERN = /^[a-z][a-z0-9]*(?:[.][a-z][a-z0-9-]*)+$/;
const SEMVER_PATTERN = /^(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:[+][0-9A-Za-z.-]+)?$/;
const SAFE_PATH_SEGMENT = /^[A-Za-z0-9._-]+$/;
const ALLOWED_FIELDS = new Set([
  'manifestVersion', 'id', 'name', 'version', 'description',
  'entry', 'icon', 'capabilities', 'data',
]);

function manifestError(code, message) {
  const error = new Error(message);
  error.name = 'MiniAppManifestError';
  error.code = code;
  return error;
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateBundlePath(value, field, files) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 240 ||
      value.startsWith('/') || value.includes('\\') || value.includes(':') ||
      value.includes('?') || value.includes('#') || value.includes('%')) {
    throw manifestError('INVALID_PATH', `Manifest ${field} must be a safe bundle-relative path.`);
  }
  const segments = value.split('/');
  if (segments.some((segment) =>
    segment.length === 0 || segment === '.' || segment === '..' ||
    !SAFE_PATH_SEGMENT.test(segment)
  )) {
    throw manifestError('INVALID_PATH', `Manifest ${field} contains an unsafe path segment.`);
  }
  if (!files.has(value)) {
    throw manifestError('MISSING_BUNDLE_FILE', `Manifest ${field} does not resolve to a bundled file.`);
  }
  return value;
}

function validateData(data, files) {
  if (!isPlainObject(data)) throw manifestError('INVALID_DATA', 'Manifest data must be an object.');
  for (const key of Object.keys(data)) {
    if (!['schemaVersion', 'migrations'].includes(key)) {
      throw manifestError('UNKNOWN_FIELD', `Unsupported manifest data field: ${key}.`);
    }
  }
  const schemaVersion = data.schemaVersion ?? 0;
  if (!Number.isSafeInteger(schemaVersion) || schemaVersion < 0) {
    throw manifestError('INVALID_DATA', 'data.schemaVersion must be a non-negative safe integer.');
  }
  const migrations = data.migrations ?? [];
  if (!Array.isArray(migrations)) throw manifestError('INVALID_DATA', 'data.migrations must be an array.');
  const seen = new Set();
  const normalized = migrations.map((migration) => {
    if (!isPlainObject(migration) ||
        Object.keys(migration).some((key) => !['fromVersion', 'toVersion', 'entry'].includes(key))) {
      throw manifestError('INVALID_MIGRATION', 'Each migration must contain only fromVersion, toVersion, and entry.');
    }
    const { fromVersion, toVersion } = migration;
    if (!Number.isSafeInteger(fromVersion) || fromVersion < 0 ||
        !Number.isSafeInteger(toVersion) || toVersion <= fromVersion ||
        toVersion !== schemaVersion) {
      throw manifestError('INVALID_MIGRATION', 'Migration versions must move forward to the declared schemaVersion.');
    }
    const key = `${fromVersion}:${toVersion}`;
    if (seen.has(key)) throw manifestError('DUPLICATE_MIGRATION', 'Duplicate migration declaration.');
    seen.add(key);
    return Object.freeze({
      fromVersion,
      toVersion,
      entry: validateBundlePath(migration.entry, 'data.migrations.entry', files),
    });
  });
  return Object.freeze({ schemaVersion, migrations: Object.freeze(normalized) });
}

/**
 * Validates the documented v1 bundled-app manifest fields against a host-owned
 * bundle file inventory. This does not load or execute app code and does not
 * grant requested capabilities.
 */
export function validateMiniAppManifest(manifest, {
  bundleFiles,
  supportedCapabilities = DEFAULT_CAPABILITIES,
} = {}) {
  if (!isPlainObject(manifest)) throw manifestError('INVALID_MANIFEST', 'A manifest object is required.');
  if (!Array.isArray(bundleFiles) || bundleFiles.some((path) => typeof path !== 'string')) {
    throw new TypeError('A host-owned bundle file inventory is required.');
  }
  if (!Array.isArray(supportedCapabilities) || supportedCapabilities.length === 0) {
    throw new TypeError('A non-empty host capability catalogue is required.');
  }

  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_FIELDS.has(key)) throw manifestError('UNKNOWN_FIELD', `Unsupported manifest field: ${key}.`);
  }

  if (manifest.manifestVersion !== 1) {
    throw manifestError('UNSUPPORTED_MANIFEST_VERSION', 'Only manifestVersion 1 is supported.');
  }
  if (typeof manifest.id !== 'string' || !APP_ID_PATTERN.test(manifest.id)) {
    throw manifestError('INVALID_APP_ID', 'Manifest id must use a reverse-domain-style identifier.');
  }
  if (typeof manifest.name !== 'string' || manifest.name.trim().length === 0 || manifest.name.length > 80) {
    throw manifestError('INVALID_NAME', 'Manifest name must contain 1–80 non-whitespace characters.');
  }
  if (typeof manifest.version !== 'string' || !SEMVER_PATTERN.test(manifest.version)) {
    throw manifestError('INVALID_APP_VERSION', 'Manifest version must use MAJOR.MINOR.PATCH semantic versioning.');
  }
  if (typeof manifest.description !== 'string' || manifest.description.trim().length === 0 || manifest.description.length > 500) {
    throw manifestError('INVALID_DESCRIPTION', 'Manifest description must contain 1–500 non-whitespace characters.');
  }
  if (!Array.isArray(manifest.capabilities)) {
    throw manifestError('INVALID_CAPABILITIES', 'Manifest capabilities must be an array.');
  }
  const supported = new Set(supportedCapabilities);
  const requested = new Set();
  for (const capability of manifest.capabilities) {
    if (typeof capability !== 'string' || !supported.has(capability)) {
      throw manifestError('UNKNOWN_CAPABILITY', 'Manifest requests an unsupported capability.');
    }
    if (requested.has(capability)) {
      throw manifestError('DUPLICATE_CAPABILITY', 'Manifest capabilities must be unique.');
    }
    requested.add(capability);
  }

  const files = new Set(bundleFiles);
  const result = {
    manifestVersion: 1,
    id: manifest.id,
    name: manifest.name.trim(),
    version: manifest.version,
    description: manifest.description.trim(),
    entry: validateBundlePath(manifest.entry, 'entry', files),
    icon: validateBundlePath(manifest.icon, 'icon', files),
    capabilities: Object.freeze([...requested]),
    data: manifest.data === undefined
      ? Object.freeze({ schemaVersion: 0, migrations: Object.freeze([]) })
      : validateData(manifest.data, files),
  };
  return Object.freeze(result);
}
