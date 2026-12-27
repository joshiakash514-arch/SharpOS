import { createHostApiGateway } from './host-api-gateway.js';
import { createHostNavigationPlatform } from './host-navigation-platform.js';
import { createMiniAppRegistry } from './mini-app-registry.js';
import { createMiniAppRuntimeManager } from './mini-app-runtime-manager.js';
import { createServiceRegistry } from './services/service-registry.js';
import { createCapabilityAuthority } from './security/capability-authority.js';
import { createUiHostAdapter, disposeUiHostAdapter } from './ui-host-adapter.js';
import { createHostPreferencesService } from './services/host-preferences-service.js';

const HOST_APP_ID = 'com.sharpos.host';
const HOST_APP_VERSION = '0.1.0';

/**
 * Composes the internal host foundations into one host-owned platform.
 *
 * This factory deliberately requires the caller to supply bundled app
 * definitions and a trusted runtime factory. It does not discover files,
 * import executable bundles, create a JavaScript sandbox, or mount UI.
 */
export function createHostPlatform({
  builtInApps = [],
  resolveCapabilities = () => [],
  supportedCapabilities,
  createRuntime,
  createRuntimeId,
  registerServices,
  startupTimeoutMs,
  lifecycleTimeoutMs,
  onRouteChange,
  backHandlers,
  backHandlerTimeoutMs,
} = {}) {
  if (typeof createRuntime !== 'function') {
    throw new TypeError('A trusted built-in mini-app runtime factory is required.');
  }
  if (typeof createRuntimeId !== 'function') {
    throw new TypeError('A host runtime ID factory is required.');
  }
  if (registerServices !== undefined && typeof registerServices !== 'function') {
    throw new TypeError('registerServices must be a host-owned service registration function.');
  }

  const capabilityAuthority = createCapabilityAuthority({
    ...(supportedCapabilities === undefined ? {} : { supportedCapabilities }),
  });
  const serviceRegistry = createServiceRegistry();
  const hostApiGateway = createHostApiGateway({
    registry: serviceRegistry,
    capabilityAuthority,
  });

  registerServices?.(hostApiGateway);

  const miniAppRegistry = createMiniAppRegistry({
    builtInApps,
    resolveCapabilities,
    ...(supportedCapabilities === undefined ? {} : { supportedCapabilities }),
  });

  const runtimeManager = createMiniAppRuntimeManager({
    getAppDefinition: (appId) => miniAppRegistry.getAppDefinition(appId),
    capabilityAuthority,
    hostApiGateway,
    createRuntime,
    createRuntimeId,
    ...(startupTimeoutMs === undefined ? {} : { startupTimeoutMs }),
    ...(lifecycleTimeoutMs === undefined ? {} : { lifecycleTimeoutMs }),
  });

  const navigationPlatform = createHostNavigationPlatform({
    capabilityAuthority,
    runtimeManager,
    ...(onRouteChange === undefined ? {} : { onRouteChange }),
    ...(backHandlers === undefined ? {} : { backHandlers }),
    ...(backHandlerTimeoutMs === undefined ? {} : { backHandlerTimeoutMs }),
  });

  const preferencesService = createHostPreferencesService();
  const hostContext = capabilityAuthority.createContext({
    appId: HOST_APP_ID,
    appVersion: HOST_APP_VERSION,
    runtimeId: createRuntimeId(),
    grantedCapabilities: ['navigation.open'],
  });
  const uiHost = createUiHostAdapter({
    navigation: navigationPlatform.createFacade(hostContext),
    preferences: preferencesService,
    availability: { navigation: true, preferences: true },
  });

  let destroyPromise;
  function destroy() {
    if (destroyPromise) return destroyPromise;
    destroyPromise = (async () => {
      try {
        await runtimeManager.stopAll();
      } finally {
        disposeUiHostAdapter(uiHost);
        capabilityAuthority.revokeContext(hostContext);
        navigationPlatform.dispose();
        preferencesService.dispose();
      }
    })();
    return destroyPromise;
  }

  return Object.freeze({
    uiHost,
    back: () => navigationPlatform.back(),
    getNavigationSnapshot: () => navigationPlatform.getSnapshot(),
    getNavigationHistory: () => navigationPlatform.getHistory(),
    getMiniAppSnapshot: (appId) => runtimeManager.getSnapshot(appId),
    listMiniApps: () => miniAppRegistry.list(),
    destroy,
  });
}
