import { mapHostRouteToUiRoute, mapUiRouteToHostRoute } from "./host-route-mapping.js";

function sameSnapshot(left, right) {
  if (!left?.current || !right?.current) return false;
  return left.current.routeId === right.current.routeId &&
    JSON.stringify(left.current.params ?? {}) === JSON.stringify(right.current.params ?? {}) &&
    left.canGoBack === right.canGoBack &&
    (left.historyDepth ?? null) === (right.historyDepth ?? null);
}

export function createHostBackedNavigationController(navigation, { onChange = () => {} } = {}) {
  if (!navigation || typeof navigation.open !== "function" ||
      typeof navigation.back !== "function" ||
      typeof navigation.getSnapshot !== "function" ||
      typeof navigation.subscribe !== "function") {
    throw new TypeError("A Core Contract v2 navigation facade is required.");
  }
  if (typeof onChange !== "function") throw new TypeError("onChange must be a function.");

  let hostSnapshot = navigation.getSnapshot();
  let localFileManager = false;
  let disposed = false;

  function current() {
    if (localFileManager) return Object.freeze({ route: "files", settingsCategory: null });
    return mapHostRouteToUiRoute(hostSnapshot.current);
  }

  function getSnapshot() {
    const state = current();
    return Object.freeze([Object.freeze({ ...state })]);
  }

  function notify() {
    try { onChange(current(), getSnapshot()); } catch { /* UI observers cannot mutate host navigation. */ }
  }

  function syncHostSnapshot(snapshot, { closeLocalFileManager = false } = {}) {
    if (disposed || !snapshot?.current) return false;
    if (sameSnapshot(hostSnapshot, snapshot)) return false;
    hostSnapshot = snapshot;
    if (closeLocalFileManager) localFileManager = false;
    notify();
    return true;
  }

  const unsubscribe = navigation.subscribe(snapshot => {
    // Contract subscriptions may replay the initial snapshot asynchronously.
    // Ignore that replay so it cannot close a File Manager opened immediately
    // after the controller is created.
    syncHostSnapshot(snapshot, { closeLocalFileManager: true });
  });

  async function navigate(route) {
    if (disposed) return false;
    if (route === "files") {
      if (localFileManager) return false;
      localFileManager = true;
      notify();
      return true;
    }
    const target = mapUiRouteToHostRoute(route);
    if (!target) return false;
    const before = current();
    if (!localFileManager && before.route === route && !before.settingsCategory) return false;
    localFileManager = false;
    const result = await navigation.open(target.routeId, target.params);
    syncHostSnapshot(result?.current ? result : navigation.getSnapshot());
    return true;
  }

  async function openSettingsCategory(categoryId) {
    if (disposed) return false;
    const target = mapUiRouteToHostRoute("settings", categoryId);
    const before = current();
    if (!localFileManager && before.route === "settings" && before.settingsCategory === categoryId) return false;
    localFileManager = false;
    const result = await navigation.open(target.routeId, target.params);
    syncHostSnapshot(result?.current ? result : navigation.getSnapshot());
    return true;
  }

  async function back() {
    if (disposed) return false;
    if (localFileManager) {
      localFileManager = false;
      notify();
      return true;
    }
    if (!hostSnapshot.canGoBack) return false;
    const result = await navigation.back();
    syncHostSnapshot(result?.snapshot?.current ? result.snapshot : navigation.getSnapshot());
    return result?.handled === true;
  }

  return Object.freeze({
    getCurrent: current,
    navigate,
    openSettingsCategory,
    back,
    canGoBack: () => localFileManager || hostSnapshot.canGoBack === true,
    getDepth: () => localFileManager ? 2 : (hostSnapshot.historyDepth ?? (hostSnapshot.canGoBack ? 2 : 1)),
    getSnapshot,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubscribe?.();
    },
  });
}
