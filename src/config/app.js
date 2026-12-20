export const APP_METADATA = Object.freeze({
  name: "SharpOS",
  version: "0.1.0",
  defaultTheme: "sakura",
  themeStorageKey: "sharpos-theme"
});

export const ROUTES = Object.freeze({
  home: Object.freeze({ eyebrow: "YOUR SPACE", title: "Home" }),
  library: Object.freeze({ eyebrow: "DISCOVER", title: "App Library" }),
  files: Object.freeze({ eyebrow: "YOUR FILES", title: "File Manager" }),
  recent: Object.freeze({ eyebrow: "YOUR ACTIVITY", title: "Recent apps" }),
  settings: Object.freeze({ eyebrow: "PREFERENCES", title: "Settings" })
});

export function isRouteId(routeId) {
  return typeof routeId === "string" && Object.hasOwn(ROUTES, routeId);
}
