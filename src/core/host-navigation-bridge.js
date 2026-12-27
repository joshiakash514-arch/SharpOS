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
      // Keep the public service contract promise-based even when facade
      // construction rejects an inactive or invalid runtime context.
      open: async (context, routeId, params) =>
        navigationService.createFacade(context).open(routeId, params),
    },
  });

  function createFacade(context, { registerCleanup } = {}) {
    // Validate the host-issued context at construction. The underlying
    // navigation service re-checks active state and grants on every request.
    capabilityAuthority.getIdentity(context);
    if (registerCleanup !== undefined && typeof registerCleanup !== 'function') {
      throw new TypeError('registerCleanup must be a host runtime cleanup registrar.');
    }

    // Bind context revocation to the owning runtime when its lifecycle hook is
    // supplied. This prevents a retained facade from surviving runtime teardown.
    registerCleanup?.(() => capabilityAuthority.revokeContext(context));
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
