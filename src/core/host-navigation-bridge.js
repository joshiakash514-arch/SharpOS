import { createServiceRegistry } from './services/service-registry.js';
import { createNavigationService } from './services/navigation-service.js';

/**
 * Composes the internal navigation service behind the host service registry.
 * The returned facade closes over a host-issued runtime context; callers only
 * receive navigation.open(routeId, params), never the registry or context.
 */
export function createHostNavigationBridge({
  capabilityAuthority,
  routes,
  dispatch,
  maxParamsBytes,
} = {}) {
  const registry = createServiceRegistry();
  const navigationService = createNavigationService({
    capabilityAuthority,
    routes,
    dispatch,
    ...(maxParamsBytes === undefined ? {} : { maxParamsBytes }),
  });

  registry.register({
    name: 'navigation.service',
    version: 1,
    methods: {
      open: (context, routeId, params) =>
        navigationService.createFacade(context).open(routeId, params),
    },
  });

  function createFacade(context) {
    // Validate the host-issued context at construction. The underlying
    // navigation service re-checks active state and grants on every request.
    capabilityAuthority.getIdentity(context);
    const open = registry.resolve('navigation.service', 'open', 1);

    return Object.freeze({
      open: (routeId, params) => open(context, routeId, params),
    });
  }

  return Object.freeze({
    createFacade,
    describeServices: () => registry.describe(),
  });
}
