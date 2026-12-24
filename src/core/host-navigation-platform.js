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
    createFacade: (context, options) => {
      const open = bridge.createFacade(context, options).open;
      return Object.freeze({
        open: async (routeId, params) => {
          await open(routeId, params);
          return coordinator.getPublicSnapshot();
        },
        back: async () => {
          const result = await coordinator.back();
          return Object.freeze({
            handled: !["at-root"].includes(result.status),
            snapshot: coordinator.getPublicSnapshot(),
          });
        },
        getSnapshot: () => coordinator.getPublicSnapshot(),
        subscribe: (listener) => coordinator.subscribe(listener),
      });
    },
    back: () => coordinator.back(),
    getSnapshot: () => coordinator.getSnapshot(),
    getHistory: () => coordinator.getHistory(),
    dispose: () => coordinator.dispose(),
    describeServices: () => bridge.describeServices(),
  });
}
