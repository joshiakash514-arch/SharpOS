import { mapHostRouteToUiRoute, mapUiRouteToHostRoute } from "./host-route-mapping.js";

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

  function notify() {
    try { onChange(current(), getSnapshot()); } catch { /* UI observers cannot mutate host navigation. */ }
  }

  const unsubscribe = navigation.subscribe(snapshot => {
    if (disposed || !snapshot?.current) return;
    hostSnapshot = snapshot;
    localFileManager = false;
    notify();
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
    await navigation.open(target.routeId, target.params);
    hostSnapshot = navigation.getSnapshot();
    notify();
    return true;
  }

  async function openSettingsCategory(categoryId) {
    if (disposed) return false;
    const target = mapUiRouteToHostRoute("settings", categoryId);
    const before = current();
    if (!localFileManager && before.route === "settings" && before.settingsCategory === categoryId) return false;
    localFileManager = false;
    await navigation.open(target.routeId, target.params);
    hostSnapshot = navigation.getSnapshot();
    notify();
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
    if (result?.snapshot) hostSnapshot = result.snapshot;
    else hostSnapshot = navigation.getSnapshot();
    notify();
    return result?.handled === true;
  }

  function getSnapshot() {
    const state = current();
    return Object.freeze([Object.freeze({ ...state })]);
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
