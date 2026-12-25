import { HOST_ROUTE_IDS } from "../core/route-catalogue.js";
import { getSettingsCategory } from "../settings/catalog.js";

const UI_TO_HOST = Object.freeze({
  home: HOST_ROUTE_IDS.HOME,
  library: HOST_ROUTE_IDS.APP_LIBRARY,
  recent: HOST_ROUTE_IDS.RECENT_APPS,
  settings: HOST_ROUTE_IDS.SETTINGS,
});

const HOST_TO_UI = Object.freeze(Object.fromEntries(
  Object.entries(UI_TO_HOST).map(([uiRoute, hostRoute]) => [hostRoute, uiRoute])
));

export function mapUiRouteToHostRoute(route, settingsCategory = null) {
  if (route === "files") return null;
  const routeId = UI_TO_HOST[route];
  if (!routeId) throw new TypeError("The Product UI route is not supported by the Core host.");
  if (settingsCategory !== null) {
    if (route !== "settings" || !getSettingsCategory(settingsCategory)) {
      throw new TypeError("The Settings category is invalid for this route.");
    }
    return Object.freeze({ routeId, params: Object.freeze({ categoryId: settingsCategory }) });
  }
  return Object.freeze({ routeId, params: Object.freeze({}) });
}

export function mapHostRouteToUiRoute(hostRoute) {
  if (!hostRoute || typeof hostRoute.routeId !== "string") {
    throw new TypeError("A Core host route snapshot is required.");
  }
  const route = HOST_TO_UI[hostRoute.routeId];
  if (!route) throw new TypeError("The Core host route is not supported by Product UI.");
  const categoryId = hostRoute.routeId === HOST_ROUTE_IDS.SETTINGS
    ? hostRoute.params?.categoryId ?? null
    : null;
  if (categoryId !== null && !getSettingsCategory(categoryId)) {
    throw new TypeError("The Core host returned an invalid Settings category.");
  }
  return Object.freeze({ route, settingsCategory: categoryId });
}
