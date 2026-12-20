import { createHostNavigationBridge } from './host-navigation-bridge.js';
import { createHostNavigationCoordinator } from './host-navigation-coordinator.js';
import { createHostRouteCatalogue } from './route-catalogue.js';

/**
 * Composes the approved route catalogue, navigation service, and host
 * coordinator. This is host-only composition; it does not initialize the
 * production app registry or browser UI.
 */
export function createHostNavigationPlatform({
  capabilityAuthority,
  runtimeManager,
  onRouteChange,
  backHandlers,
  backHandlerTimeoutMs,
} = {}) {
  const routes = createHostRouteCatalogue();
  const coordinator = createHostNavigationCoordinator({
    runtimeManager,
    routes,
    ...(onRouteChange === undefined ? {} : { onRouteChange }),
    ...(backHandlers === undefined ? {} : { backHandlers }),
    ...(backHandlerTimeoutMs === undefined ? {} : { backHandlerTimeoutMs }),
  });
  const bridge = createHostNavigationBridge({
    capabilityAuthority,
    routes,
    dispatch: ({ routeId, params }) => coordinator.navigate(routeId, params),
  });

  return Object.freeze({
    createFacade: (context, options) => bridge.createFacade(context, options),
    back: () => coordinator.back(),
    getSnapshot: () => coordinator.getSnapshot(),
    getHistory: () => coordinator.getHistory(),
    describeServices: () => bridge.describeServices(),
  });
}
