const APP_ID_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*)+$/;

function validateEmptyParams(params) {
  return Object.keys(params).length === 0;
}

const SETTINGS_CATEGORY_IDS = new Set(["appearance", "apps", "permissions", "storage", "notifications", "security", "system", "about"]);

function validateSettingsParams(params) {
  const keys = Object.keys(params);
  return keys.length === 0 || (keys.length === 1 && typeof params.categoryId === "string" && SETTINGS_CATEGORY_IDS.has(params.categoryId));
}

function validateMiniAppLaunchParams(params) {
  return Object.keys(params).length === 1 &&
    typeof params.appId === 'string' &&
    APP_ID_PATTERN.test(params.appId);
}

/**
 * The v1 host-owned route catalogue.
 *
 * Route IDs are stable public identifiers. Route definitions are trusted host
 * configuration; mini-apps can request a route but cannot add or replace one.
 */
export const HOST_ROUTE_IDS = Object.freeze({
  HOME: 'home.dashboard',
  APP_LIBRARY: 'app-library.root',
  RECENT_APPS: 'recent-apps.root',
  SETTINGS: 'settings.root',
  MINI_APP_LAUNCH: 'mini-app.launch',
});

export function createHostRouteCatalogue() {
  return Object.freeze([
    Object.freeze({ id: HOST_ROUTE_IDS.HOME, validateParams: validateEmptyParams }),
    Object.freeze({ id: HOST_ROUTE_IDS.APP_LIBRARY, validateParams: validateEmptyParams }),
    Object.freeze({ id: HOST_ROUTE_IDS.RECENT_APPS, validateParams: validateEmptyParams }),
    Object.freeze({ id: HOST_ROUTE_IDS.SETTINGS, validateParams: validateSettingsParams }),
    Object.freeze({ id: HOST_ROUTE_IDS.MINI_APP_LAUNCH, validateParams: validateMiniAppLaunchParams }),
  ]);
}
