const APP_ID_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*)+$/;

function managerError(code, message) {
  const error = new Error(message);
  error.name = 'MiniAppRuntimeManagerError';
  error.code = code;
  return error;
}

function withTimeout(operation, timeoutMs, code, message) {
  let timer;
  return Promise.race([
    Promise.resolve().then(operation),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(managerError(code, message)), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

function snapshot(instance) {
  return Object.freeze({
    appId: instance.app.id,
    appVersion: instance.app.version,
    runtimeId: instance.runtimeId,
    state: instance.state,
  });
}

/**
 * Coordinates trusted, host-bundled mini-app runtimes.
 * One app owns foreground UI; the previous runtime is paused and retained
 * in memory where possible. This is lifecycle coordination, not a JS sandbox.
 */
export function createMiniAppRuntimeManager({
  getAppDefinition,
  capabilityAuthority,
  hostApiGateway,
  createRuntime,
  createRuntimeId,
  startupTimeoutMs = 10_000,
  lifecycleTimeoutMs = 3_000,
} = {}) {
  if (typeof getAppDefinition !== 'function') throw new TypeError('A host app-definition resolver is required.');
  if (!capabilityAuthority || typeof capabilityAuthority.createContext !== 'function' ||
      typeof capabilityAuthority.revokeContext !== 'function') throw new TypeError('A host capability authority is required.');
  if (!hostApiGateway || typeof hostApiGateway.createFacade !== 'function') throw new TypeError('A host API gateway is required.');
  if (typeof createRuntime !== 'function') throw new TypeError('A trusted runtime factory is required.');
  if (typeof createRuntimeId !== 'function') throw new TypeError('A host runtime ID factory is required.');
  for (const [name, value] of Object.entries({ startupTimeoutMs, lifecycleTimeoutMs })) {
    if (!Number.isSafeInteger(value) || value < 1) throw new TypeError(`${name} must be a positive safe integer.`);
  }

  const instances = new Map();
  let foregroundAppId = null;
  let transitionQueue = Promise.resolve();

  function serialize(operation) {
    const result = transitionQueue.then(operation);
    transitionQueue = result.catch(() => {});
    return result;
  }

  function getInstance(appId) {
    const instance = instances.get(appId);
    if (!instance) throw managerError('APP_NOT_RUNNING', 'The mini-app has no active runtime instance.');
    return instance;
  }

  async function callHook(instance, hook, timeoutMs = lifecycleTimeoutMs) {
    const callback = instance.runtime?.[hook];
    if (typeof callback === 'function') {
      await withTimeout(() => callback(), timeoutMs, 'LIFECYCLE_TIMEOUT', `Mini-app ${hook} timed out.`);
    }
  }

  async function destroyInstance(instance, { notifyStop = true } = {}) {
    if (instance.state === 'stopped') return;
    instance.state = 'stopping';
    const errors = [];
    if (notifyStop) {
      try { await callHook(instance, 'onStop'); } catch (error) { errors.push(error); }
    }
    try { await callHook(instance, 'onDestroy'); } catch (error) { errors.push(error); }
    try { capabilityAuthority.revokeContext(instance.context); } catch (error) { errors.push(error); }
    instance.state = 'stopped';
    instances.delete(instance.app.id);
    if (foregroundAppId === instance.app.id) foregroundAppId = null;
    if (errors.length) throw new AggregateError(errors, 'Mini-app shutdown completed with cleanup errors.');
  }

  async function pauseForeground(exceptAppId) {
    if (!foregroundAppId || foregroundAppId === exceptAppId) return null;
    const previous = instances.get(foregroundAppId);
    if (!previous || previous.state !== 'running') {
      foregroundAppId = null;
      return null;
    }
    await callHook(previous, 'onPause');
    previous.state = 'paused';
    foregroundAppId = null;
    return previous.app.id;
  }

  async function resumePrevious(appId) {
    if (!appId) return;
    const previous = instances.get(appId);
    if (!previous || previous.state !== 'paused') return;
    try {
      await callHook(previous, 'onResume');
      previous.state = 'running';
      foregroundAppId = appId;
    } catch {
      await destroyInstance(previous);
    }
  }

  async function startInternal(appId) {
    if (typeof appId !== 'string' || !APP_ID_PATTERN.test(appId)) {
      throw managerError('INVALID_APP_ID', 'A valid registered mini-app ID is required.');
    }
    const existing = instances.get(appId);
    if (existing?.state === 'running') return snapshot(existing);
    if (existing?.state === 'paused') {
      const previousAppId = await pauseForeground(appId);
      try {
        await callHook(existing, 'onResume');
        existing.state = 'running';
        foregroundAppId = appId;
        return snapshot(existing);
      } catch (error) {
        try { await destroyInstance(existing); } catch {}
        await resumePrevious(previousAppId);
        throw error;
      }
    }
    if (existing) throw managerError('APP_TRANSITION_IN_PROGRESS', 'The mini-app is already transitioning.');

    const app = await getAppDefinition(appId);
    if (!app || app.id !== appId || typeof app.version !== 'string' ||
        !Array.isArray(app.grantedCapabilities)) {
      throw managerError('APP_UNAVAILABLE', 'The mini-app is not registered or its host definition is invalid.');
    }

    const previousAppId = await pauseForeground(appId);
    let runtimeId;
    let context;
    let runtime;
    let controller;
    try {
      // Runtime ID generation is part of startup. Keep it inside the recovery
      // boundary so a generator failure restores the previously foreground app.
      runtimeId = createRuntimeId();
      context = capabilityAuthority.createContext({
        appId: app.id,
        appVersion: app.version,
        runtimeId,
        grantedCapabilities: [...app.grantedCapabilities],
      });
      const api = hostApiGateway.createFacade(context);
      controller = new AbortController();
      const runtimeCreation = Promise.resolve().then(() => createRuntime(Object.freeze({
        app: Object.freeze({ ...app }),
        context,
        api,
        signal: controller.signal,
      })));
      let runtimeCreationTimedOut = false;

      // A timeout cannot cancel an arbitrary promise. If the trusted factory
      // eventually returns after cancellation, destroy that late runtime so
      // it cannot retain resources or outlive its revoked host context.
      runtimeCreation
        .then(async (lateRuntime) => {
          if (!runtimeCreationTimedOut || !lateRuntime ||
              typeof lateRuntime.onDestroy !== 'function') return;
          try {
            await withTimeout(
              () => lateRuntime.onDestroy(),
              lifecycleTimeoutMs,
              'LIFECYCLE_TIMEOUT',
              'Late runtime cleanup timed out.',
            );
          } catch {
            // The original startup timeout remains the primary failure.
          }
        })
        .catch(() => {});

      try {
        runtime = await withTimeout(
          () => runtimeCreation,
          startupTimeoutMs,
          'STARTUP_TIMEOUT',
          'Mini-app runtime creation timed out.',
        );
      } catch (error) {
        if (error?.code === 'STARTUP_TIMEOUT') {
          runtimeCreationTimedOut = true;
          controller.abort();
        }
        throw error;
      }
      if (!runtime || typeof runtime !== 'object') throw managerError('STARTUP_FAILED', 'The runtime factory returned an invalid runtime.');
      const instance = { app: Object.freeze({ ...app }), runtimeId, context, runtime, state: 'starting' };
      instances.set(appId, instance);
      await withTimeout(
        () => typeof runtime.onStart === 'function'
          ? runtime.onStart(Object.freeze({ api, signal: controller.signal }))
          : Promise.resolve(),
        startupTimeoutMs,
        'STARTUP_TIMEOUT',
        'Mini-app startup hook timed out.',
      );
      instance.state = 'running';
      foregroundAppId = appId;
      return snapshot(instance);
    } catch (error) {
      // Signal cooperative cancellation for factories/startup hooks that
      // continue running after the host has abandoned this launch.
      try { controller?.abort(); } catch {}
      if (context) {
        try { capabilityAuthority.revokeContext(context); } catch {}
      }
      if (runtime && typeof runtime.onDestroy === 'function') {
        try { await withTimeout(() => runtime.onDestroy(), lifecycleTimeoutMs, 'LIFECYCLE_TIMEOUT', 'Failed runtime cleanup timed out.'); } catch {}
      }
      instances.delete(appId);
      await resumePrevious(previousAppId);
      throw error;
    }
  }

  function start(appId) {
    return serialize(() => startInternal(appId));
  }

  function pause(appId) {
    return serialize(async () => {
      const instance = getInstance(appId);
      if (instance.state !== 'running' || foregroundAppId !== appId) {
        throw managerError('INVALID_TRANSITION', 'Only the foreground running mini-app can be paused.');
      }
      await callHook(instance, 'onPause');
      instance.state = 'paused';
      foregroundAppId = null;
      return snapshot(instance);
    });
  }

  function resume(appId) {
    return serialize(async () => {
      const instance = getInstance(appId);
      if (instance.state !== 'paused') throw managerError('INVALID_TRANSITION', 'Only a paused mini-app can be resumed.');
      const previousAppId = await pauseForeground(appId);
      try {
        await callHook(instance, 'onResume');
        instance.state = 'running';
        foregroundAppId = appId;
        return snapshot(instance);
      } catch (error) {
        try { await destroyInstance(instance); } catch {}
        await resumePrevious(previousAppId);
        throw error;
      }
    });
  }

  function stop(appId) {
    return serialize(async () => {
      const instance = instances.get(appId);
      if (!instance) return Object.freeze({ appId, state: 'stopped' });
      await destroyInstance(instance);
      return Object.freeze({ appId, state: 'stopped' });
    });
  }

  function stopAll() {
    return serialize(async () => {
      const errors = [];
      for (const instance of [...instances.values()].reverse()) {
        try { await destroyInstance(instance); } catch (error) { errors.push(error); }
      }
      if (errors.length) throw new AggregateError(errors, 'One or more mini-app runtimes failed to clean up.');
      return Object.freeze({ state: 'stopped', count: 0 });
    });
  }

  return Object.freeze({
    start,
    pause,
    resume,
    stop,
    stopAll,
    get foregroundAppId() { return foregroundAppId; },
    getSnapshot(appId) {
      const instance = instances.get(appId);
      return instance ? snapshot(instance) : Object.freeze({ appId, state: 'stopped' });
    },
    list() { return Object.freeze([...instances.values()].map(snapshot)); },
  });
}
