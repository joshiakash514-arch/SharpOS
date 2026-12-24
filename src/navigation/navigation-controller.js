import { isRouteId } from "../config/app.js";
import { getSettingsCategory } from "../settings/catalog.js";

export function createNavigationController(initialRoute = "home") {
  if (!isRouteId(initialRoute)) throw new TypeError("A valid initial route is required.");
  const stack = [{ route: initialRoute, settingsCategory: null }];

  function current() {
    return Object.freeze({ ...stack[stack.length - 1] });
  }

  function navigate(route) {
    if (!isRouteId(route)) return false;
    if (route === "home") {
      if (stack.length === 1 && stack[0].route === "home" && !stack[0].settingsCategory) return false;
      return reset("home");
    }
    if (stack[stack.length - 1].route === route && !stack[stack.length - 1].settingsCategory) return false;
    stack.push({ route, settingsCategory: null });
    return true;
  }

  function openSettingsCategory(categoryId) {
    if (!getSettingsCategory(categoryId)) return false;
    const currentEntry = stack[stack.length - 1];
    if (currentEntry.route === "settings" && currentEntry.settingsCategory === categoryId) return false;
    stack.push({ route: "settings", settingsCategory: categoryId });
    return true;
  }

  function back() {
    if (stack.length <= 1) return false;
    stack.pop();
    return true;
  }

  function reset(route = "home") {
    if (!isRouteId(route)) return false;
    stack.splice(0, stack.length, { route, settingsCategory: null });
    return true;
  }

  function restore(snapshot) {
    if (!Array.isArray(snapshot) || snapshot.length === 0) return false;
    const valid = snapshot.every(entry =>
      entry && isRouteId(entry.route) &&
      (entry.settingsCategory === null || (entry.route === "settings" && Boolean(getSettingsCategory(entry.settingsCategory))))
    );
    if (!valid) return false;
    stack.splice(0, stack.length, ...snapshot.map(entry => ({
      route: entry.route,
      settingsCategory: entry.settingsCategory ?? null
    })));
    return true;
  }

  function getSnapshot() {
    return stack.map(entry => ({ ...entry }));
  }

  return Object.freeze({
    getCurrent: current,
    navigate,
    openSettingsCategory,
    back,
    reset,
    restore,
    getSnapshot,
    canGoBack: () => stack.length > 1,
    getDepth: () => stack.length
  });
}
