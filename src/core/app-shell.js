import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { registerNativeBackButton } from "../platform/native-back-button.js";
import { createNavigation } from "../components/navigation.js";
import { createNavigationController } from "../navigation/navigation-controller.js";
import { createHostBackedNavigationController } from "../navigation/host-backed-navigation-controller.js";
import { APP_CATALOG, filterAppCatalog, sortAppCatalog } from "../apps/catalog.js";
import { SETTINGS_CATEGORIES, filterSettingsCategories, getSettingsCategory } from "../settings/catalog.js";
import { isRouteId, ROUTES } from "../config/app.js";
import { readThemePreference, writeThemePreference } from "../services/browser-preview-preferences.js";
import { coordinateStartup } from "../startup/startup-coordinator.js";
import { createSakuraRenderer } from "../startup/sakura-renderer.js";
import { createDashboardController, BUILT_IN_WIDGETS } from "../dashboard/dashboard-controller.js";
import { mountFileManager } from "../apps/file-manager/index.js";
import { createEventListenerScope } from "../utils/event-listener-scope.js";

const routes = ROUTES;
const icons = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  library: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/></svg>',
  recent: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>'
};

function homeView(snapshot, editMode = false) {
  const page = snapshot.pages.find(item => item.id === snapshot.activePageId) || snapshot.pages[0];
  const widgetNames = { clock: "Clock", date: "Date", search: "Search" };
  const widgetCards = page.widgets.map(widget => {
    const body = widget.type === "clock"
      ? '<span class="dashboard-widget__eyebrow">LOCAL TIME</span><strong id="dashboard-clock">--:--</strong><small>Live clock</small>'
      : widget.type === "date"
        ? '<span class="dashboard-widget__eyebrow">TODAY</span><strong id="dashboard-date">—</strong><small>Current date</small>'
        : '<label class="dashboard-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Search SharpOS apps" aria-label="Search SharpOS apps" data-dashboard-search></label><small>Search installed mini-apps</small>';
    return '<article class="dashboard-widget' + (editMode ? ' is-editing' : '') + '"><div class="dashboard-widget__content">' + body + '</div>' +
      (editMode ? '<div class="dashboard-widget__actions"><span>' + widgetNames[widget.type] + '</span><button type="button" data-widget-move="up" data-widget-id="' + widget.id + '" aria-label="Move ' + widgetNames[widget.type] + ' up">↑</button><button type="button" data-widget-move="down" data-widget-id="' + widget.id + '" aria-label="Move ' + widgetNames[widget.type] + ' down">↓</button><button type="button" data-widget-remove="' + widget.id + '" aria-label="Remove ' + widgetNames[widget.type] + '">×</button></div>' : '') +
      '</article>';
  }).join("");
  const available = Object.keys(BUILT_IN_WIDGETS).filter(type => !snapshot.pages.some(item => item.widgets.some(widget => widget.type === type)));
  return '<section class="os-home sakura-home' + (editMode ? ' is-editing' : '') + '" data-dashboard-home>' +
    '<div class="sakura-home__canopy" aria-hidden="true"><svg class="sakura-home__branch-art" viewBox="0 0 560 150" preserveAspectRatio="none"><path d="M-18 42 C72 8 112 68 190 43 S322 2 390 37 S485 64 578 18"/><path d="M94 47 C120 14 143 4 180 -8 M184 43 C209 69 228 95 244 133 M300 25 C318 2 343 -4 366 -12 M390 37 C420 13 447 9 474 17 M462 51 C477 79 494 97 527 111"/><path d="M133 29 C153 25 165 16 177 2 M220 75 C242 58 258 54 280 58 M335 16 C348 35 365 43 389 43 M474 23 C495 11 516 8 540 14"/></svg><i class="bloom bloom--1">✿</i><i class="bloom bloom--2">✿</i><i class="bloom bloom--3">✿</i><i class="bloom bloom--4">✿</i><i class="bloom bloom--5">✿</i><i class="bloom bloom--6">✿</i><i class="bloom bloom--7">✿</i><i class="bloom bloom--8">✿</i><i class="bloom bloom--9">✿</i><i class="bloom bloom--10">✿</i><i class="bloom bloom--11">✿</i><i class="bloom bloom--12">✿</i><i class="bloom-leaf bloom-leaf--1"></i><i class="bloom-leaf bloom-leaf--2"></i></div>' +
    '<div class="sakura-home__date" id="home-date">SUNDAY, DECEMBER 20</div><section class="sakura-home__clock" aria-label="Current local time"><div id="home-clock">10:43</div></section>' +
    '<section class="dashboard-widgets" aria-label="Home widgets">' + (widgetCards || '<p class="dashboard-empty">Your page is clear. Add a widget to get started.</p>') + '</section>' +
    (editMode ? '<section class="dashboard-editor" aria-label="Dashboard editor"><div class="dashboard-editor__top"><div><span class="eyebrow">CUSTOMIZE HOME</span><strong>' + page.title + '</strong></div><div class="dashboard-editor__finish"><button type="button" class="dashboard-cancel" data-dashboard-cancel>Cancel</button><button type="button" class="dashboard-done" data-dashboard-done>Done</button></div></div><div class="dashboard-editor__actions"><button type="button" data-dashboard-add-widget ' + (available.length ? '' : 'disabled') + '>＋ Add widget</button><button type="button" data-dashboard-add-page>＋ New page</button><button type="button" data-dashboard-remove-page ' + (snapshot.pages.length > 1 ? '' : 'disabled') + '>Remove page</button></div><div class="dashboard-page-picker" aria-label="Dashboard pages">' + snapshot.pages.map(item => '<button type="button" data-dashboard-page="' + item.id + '" class="' + (item.id === page.id ? 'is-active' : '') + '" aria-pressed="' + (item.id === page.id) + '">' + item.title + '</button>').join("") + '</div>' +
      '<div class="dashboard-widget-picker" data-dashboard-widget-picker hidden><span class="eyebrow">AVAILABLE WIDGETS</span>' + available.map(type => '<button type="button" data-dashboard-add-type="' + type + '">＋ ' + widgetNames[type] + '</button>').join("") + (available.length ? '' : '<small>All built-in widgets are already on your dashboard.</small>') + '</div></section>' : '') +
    '<section class="sakura-home__apps" aria-label="Apps"><button class="sakura-home-app" type="button" data-route="library"><span class="sakura-home-app__icon app-pink">' + icons.library + '</span><span>Apps</span></button><button class="sakura-home-app" type="button" data-route="recent"><span class="sakura-home-app__icon app-violet">' + icons.recent + '</span><span>Recent</span></button><button class="sakura-home-app" type="button" data-route="settings"><span class="sakura-home-app__icon app-amber">' + icons.settings + '</span><span>Settings</span></button><button class="sakura-home-app" type="button" data-route="files" aria-label="Open File Manager"><span class="sakura-home-app__icon app-blue">▱</span><span>Files</span></button><button class="sakura-home-app" type="button" disabled aria-label="Notes, coming soon"><span class="sakura-home-app__icon app-rose">▤</span><span>Notes</span></button><button class="sakura-home-app" type="button" disabled aria-label="Calendar, coming soon"><span class="sakura-home-app__icon app-gold">▦</span><span>Calendar</span></button><button class="sakura-home-app" type="button" disabled aria-label="Gallery, coming soon"><span class="sakura-home-app__icon app-lilac">▧</span><span>Gallery</span></button><button class="sakura-home-app" type="button" disabled aria-label="Wallet, coming soon"><span class="sakura-home-app__icon app-slate">▭</span><span>Wallet</span></button></section>' +
    '<div class="sakura-home__page-dots" aria-label="Dashboard page">' + snapshot.pages.map(item => '<button type="button" data-dashboard-page="' + item.id + '" class="' + (item.id === page.id ? 'is-active' : '') + '" aria-label="Go to ' + item.title + ' page" aria-pressed="' + (item.id === page.id) + '"></button>').join("") + '</div>' +
    '<p class="dashboard-longpress-hint" aria-hidden="true">Press and hold to edit</p></section>';
}
function libraryAppCard(app) {
  const icon = app.icon === "folder"
    ? '<svg viewBox="0 0 24 24"><path d="M3.5 7.5h6l2 2h9v9.5h-17z"/><path d="M3.5 7.5V5h7l2 2.5"/></svg>'
    : app.icon === "palette"
      ? '<svg viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 1 0 0 17h1.2a1.8 1.8 0 0 0 1.2-3.1 1.7 1.7 0 0 1 1.2-2.9H17a3.5 3.5 0 0 0 3.5-3.5A8.5 8.5 0 0 0 12 3.5Z"/><path d="M7.5 11h.01M10 7.5h.01M15 7.5h.01"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M12 20c-1.7-2.8-6.5-5.2-6.5-9.3A3.7 3.7 0 0 1 12 8.8a3.7 3.7 0 0 1 6.5 1.9C18.5 14.8 13.7 17.2 12 20Z"/><path d="M12 3v2M4.5 5.5 6 7M19.5 5.5 18 7"/></svg>';
  return '<article class="library-app library-app--planned" data-app-id="' + app.id + '">' +
    '<span class="library-app__icon library-app__icon--' + app.accent + '" aria-hidden="true">' + icon + '</span>' +
    '<span class="library-app__copy"><strong>' + app.name + '</strong><small>' + app.category + '</small></span>' +
    '<span class="library-app__status">' + (app.status === "demo" ? "Demo" : "Planned") + '</span>' +
    (app.status === "demo" ? '<button class="library-app__launch" type="button" data-route="files">Open demo</button>' : '') +
    '<button class="library-app__details" type="button" data-library-details="' + app.id + '" aria-label="View ' + app.name + ' details">Details <span aria-hidden="true">↗</span></button>' +
    '</article>';
}

function libraryView() {
  const categories = ["All", ...new Set(APP_CATALOG.map(app => app.category))];
  const categoryButtons = categories.map(category =>
    '<button class="library-filter' + (category === "All" ? ' is-active' : '') + '" type="button" data-library-category="' + category + '" aria-pressed="' + (category === "All") + '">' + category + '</button>'
  ).join("");
  const appCards = sortAppCatalog(APP_CATALOG).map(libraryAppCard).join("");
  return '<section class="app-library" aria-labelledby="library-title">' +
    '<header class="library-heading"><div><span class="eyebrow">YOUR MINI-APPS</span><h2 id="library-title">App Library</h2><p>One place for the tools that make SharpOS yours.</p></div><span class="library-count">' + APP_CATALOG.filter(app => app.status === "demo").length + ' demo · ' + APP_CATALOG.filter(app => app.status === "planned").length + ' planned</span></header>' +
    '<label class="library-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input type="search" data-library-search placeholder="Search apps, categories or tags" autocomplete="off" aria-label="Search apps, categories or tags"></label>' +
    '<div class="library-toolbar"><div class="library-filters" role="group" aria-label="Filter apps by category">' + categoryButtons + '</div><div class="library-tools"><label class="library-sort"><span>Sort</span><select data-library-sort aria-label="Sort apps"><option value="name">Name</option><option value="category">Category</option></select></label><div class="library-view-switch" role="group" aria-label="App layout"><button type="button" data-library-view="grid" class="is-active" aria-pressed="true" aria-label="Grid view">▦</button><button type="button" data-library-view="list" aria-pressed="false" aria-label="List view">☷</button></div></div></div>' +
    '<div class="library-results" data-library-results>' + appCards + '</div>' +
    '<p class="library-empty" data-library-empty hidden>No apps match this search. Try another name or category.</p>' +
    '<section class="library-detail" data-library-detail hidden aria-live="polite"></section>' +
    '<p class="library-footnote">File Manager is a mock-data demo. The remaining entries are planned first-party apps; live installed-app data will come from the App Registry and Mini-App Manager later.</p>' +
    '</section>';
}
function settingsView(getTheme = readThemePreference) {
  const cards = SETTINGS_CATEGORIES.map(category =>
    '<button class="settings-category settings-category--' + category.accent + '" type="button" data-settings-category="' + category.id + '">' +
      '<span class="settings-category__icon" aria-hidden="true">' + category.icon + '</span>' +
      '<span class="settings-category__copy"><strong>' + category.name + '</strong><small>' + category.description + '</small></span>' +
      '<span class="settings-category__arrow" aria-hidden="true">›</span></button>'
  ).join("");
  return '<section class="settings-page" aria-labelledby="settings-title">' +
    '<header class="settings-heading"><div><span class="eyebrow">MAKE IT YOURS</span><h2 id="settings-title">Settings</h2><p>Shape your SharpOS experience, your way.</p></div><span class="settings-heading__mark" aria-hidden="true">花</span></header>' +
    '<label class="settings-search"><span aria-hidden="true">⌕</span><input type="search" data-settings-search placeholder="Search settings" autocomplete="off" aria-label="Search settings"></label>' +
    '<section class="settings-overview" aria-label="Settings overview"><div class="settings-overview__intro"><span class="eyebrow">YOUR EXPERIENCE</span><strong>Personalize SharpOS</strong><small>A few controls to make this space yours.</small></div>' +
    '<div class="settings-quick"><div class="settings-quick__copy"><span class="settings-quick__icon">◐</span><span><strong>Appearance</strong><small>Choose your theme</small></span></div><div class="settings-theme-switch" role="group" aria-label="Choose appearance theme"><button type="button" data-theme-choice="sakura" aria-pressed="' + (getTheme() === "sakura") + '">Sakura</button><button type="button" data-theme-choice="monochrome" aria-pressed="' + (getTheme() === "monochrome") + '">Mono</button></div></div>' +
    '<button class="settings-feature" type="button" data-settings-category="appearance"><span class="settings-feature__flower">✿</span><span><strong>Sakura identity</strong><small>Explore visual personalization</small></span><span aria-hidden="true">↗</span></button></section>' +
    '<div class="settings-section-heading"><div><span class="eyebrow">PREFERENCES</span><h3>All settings</h3></div><span class="settings-section-count">08 CATEGORIES</span></div>' +
    '<div class="settings-categories" data-settings-results>' + cards + '</div><p class="settings-empty" data-settings-empty hidden>No settings found. Try a different search.</p>' +
    '<p class="settings-footnote">Some controls are previews or planned platform features. Native and app-specific settings will become available as their services are implemented.</p></section>';
}
function settingsCategoryView(categoryId, getTheme = readThemePreference) {
  const category = getSettingsCategory(categoryId);
  if (!category) return settingsView();
  const groups = category.groups.map((group, index) =>
    '<div class="settings-detail-row"><span><strong>' + group + '</strong><small>' + (category.id === "appearance" && index === 0 ? "Currently available" : "Available as the platform feature is implemented") + '</small></span><span class="settings-detail-status' + (category.id === "appearance" && index === 0 ? ' is-available' : '') + '">' + (category.id === "appearance" && index === 0 ? "Ready" : "Planned") + '</span></div>'
  ).join("");
  return '<section class="settings-page settings-page--detail"><button class="settings-back" type="button" data-settings-back>← All settings</button><header class="settings-detail-heading"><span class="settings-category__icon settings-category__icon--' + category.accent + '">' + category.icon + '</span><span class="eyebrow">SETTINGS CATEGORY</span><h2>' + category.name + '</h2><p>' + category.description + '</p></header>' +
    (category.id === "appearance" ? '<section class="settings-detail-card"><span class="eyebrow">QUICK CONTROL</span><strong>App theme</strong><p>Choose the Sakura pink identity or a minimal monochrome dark variant. Your choice is saved on this device.</p><div class="settings-theme-switch" role="group" aria-label="Choose appearance theme"><button type="button" data-theme-choice="sakura" aria-pressed="' + (getTheme() === "sakura") + '">Sakura</button><button type="button" data-theme-choice="monochrome" aria-pressed="' + (getTheme() === "monochrome") + '">Mono</button></div></section>' : '') +
    '<div class="settings-detail-list">' + groups + '</div><p class="settings-footnote">Planned items are documented settings, not working controls yet. They will be connected to their host services in later milestones.</p></section>';
}

function destinationView(route, dashboardSnapshot, editMode = false, getTheme = readThemePreference) {
  if (route === "home") return homeView(dashboardSnapshot, editMode);
  if (route === "library") return libraryView();
  if (route === "files") return '<div data-file-manager-root></div>';
  if (route === "settings") return settingsView(getTheme);
  const entry = routes[route] || routes.home;
  return '<section class="destination-panel"><span class="eyebrow">' + entry.eyebrow + '</span><div class="destination-mark">' + icons[route] + '</div><h2>' + entry.title + '</h2><p>' + (route === "recent" ? "Mini-apps you open will appear here for quick access." : "Personalize the SharpOS experience.") + '</p><span class="status-note"><i></i> FOUNDATION UI · IN PROGRESS</span></section>';
}

export function mountAppShell(root, { hostReady = Promise.resolve(), hostAdapter = null } = {}) {
  let preferenceSnapshot = hostAdapter?.preferences?.getSnapshot?.() ?? null;
  let preferenceWriteQueue = Promise.resolve();
  const getTheme = () => preferenceSnapshot?.values?.["appearance.theme"] ?? readThemePreference();
  const theme = getTheme();
  const unsubscribePreferences = hostAdapter?.preferences?.subscribe?.(snapshot => {
    if (!snapshot || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < (preferenceSnapshot?.revision ?? -1)) return;
    preferenceSnapshot = snapshot;
    const nextTheme = getTheme();
    const frame = root.querySelector(".app-frame");
    if (frame && frame.dataset.theme !== nextTheme) {
      frame.dataset.theme = nextTheme;
      root.querySelectorAll("[data-theme-choice]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === nextTheme)));
    }
  }) ?? null;
  let activeRoute = "home";
  const navigationUsesCore = Boolean(hostAdapter?.navigation);
  const routeController = navigationUsesCore
    ? createHostBackedNavigationController(hostAdapter.navigation, { onChange: renderNavigationState })
    : createNavigationController(activeRoute);
  const dashboard = createDashboardController();
  let dashboardEditMode = false;
  let dashboardEditOrigin = null;
  let longPressTimer = null;
  let longPressMoved = false;
  root.innerHTML = '<div class="app-frame" data-theme="' + theme + '"><aside class="drawer" id="sharp-drawer" aria-hidden="true" inert><div class="drawer-head"><a class="brand-lockup" href="#" data-route="home"><span class="brand-mark">S</span><span>SharpOS<small class="drawer-subtitle">YOUR PERSONAL SPACE</small></span></a><button class="icon-button" type="button" data-action="close-drawer" aria-label="Close menu">' + icons.close + '</button></div><span class="eyebrow drawer-label">WORKSPACE</span><nav class="drawer-navigation" aria-label="Main navigation"><button class="drawer-link" type="button" data-route="home">' + icons.home + '<strong>Home</strong><span>⌂</span></button><button class="drawer-link" type="button" data-route="library">' + icons.library + '<strong>App Library</strong><span>›</span></button><button class="drawer-link" type="button" data-route="recent">' + icons.recent + '<strong>Recent Apps</strong><span>›</span></button><button class="drawer-link" type="button" data-route="settings">' + icons.settings + '<strong>Settings</strong><span>›</span></button><button class="drawer-link" type="button" data-settings-category="about">' + icons.settings + '<strong>About SharpOS</strong><span>›</span></button></nav><button class="drawer-link quick-settings-trigger" type="button" data-action="toggle-quick-settings" aria-expanded="false" aria-controls="quick-settings-preview"><span class="quick-settings-trigger__icon" aria-hidden="true">☷</span><strong>Quick Settings</strong><span>⌄</span></button><section class="quick-settings-preview" id="quick-settings-preview" aria-label="Quick settings preview" hidden><div class="quick-settings-preview__grid"><button type="button" disabled><span>◉</span><strong>Wi-Fi</strong><small>Preview</small></button><button type="button" disabled><span>ᛒ</span><strong>Bluetooth</strong><small>Preview</small></button><button type="button" disabled><span>◌</span><strong>Do Not Disturb</strong><small>Preview</small></button><button type="button" disabled><span>✈</span><strong>Airplane mode</strong><small>Preview</small></button></div><label class="quick-settings-brightness"><span>Brightness</span><input type="range" min="0" max="100" value="65" disabled aria-label="Brightness preview"></label><p>Native device controls are not connected in this browser preview.</p></section><div class="drawer-divider"></div><button class="drawer-link drawer-customize" type="button" data-dashboard-edit aria-label="Customize Home dashboard"><span class="drawer-customize__icon" aria-hidden="true">✦</span><strong>Customize Home</strong><span>↗</span></button><div class="drawer-divider"></div><span class="eyebrow drawer-label">QUICK APPEARANCE</span><p class="drawer-copy">Switch between the Sakura signature and a quiet monochrome finish.</p><div class="theme-switch" role="group" aria-label="Appearance theme"><button type="button" data-theme-choice="sakura" aria-pressed="' + (theme === "sakura") + '">✿ Sakura</button><button type="button" data-theme-choice="monochrome" aria-pressed="' + (theme === "monochrome") + '">◐ Mono</button></div><div class="drawer-divider drawer-divider--small"></div><div class="drawer-system-note"><span class="drawer-system-note__dot"></span><span><strong>SharpOS UI Preview</strong><small>Platform features are rolling out</small></span><b>v0.1</b></div><div class="drawer-footer">MADE TO FEEL LIKE YOURS</div></aside><aside class="notification-panel" id="sharp-notifications" aria-label="Notifications" aria-hidden="true" inert><div class="notification-panel__head"><div><span class="eyebrow">YOUR UPDATES</span><h2>Notifications</h2></div><button class="icon-button" type="button" data-action="close-notifications" aria-label="Close notifications">' + icons.close + '</button></div><div class="notification-panel__body"><div class="notification-empty__icon" aria-hidden="true">' + icons.bell + '</div><strong>You’re all caught up</strong><p>New notifications will appear here when the SharpOS notification service is connected.</p><span class="notification-preview-note">BROWSER PREVIEW · NO DEVICE NOTIFICATIONS</span></div><div class="notification-panel__footer">Notification history · Planned</div></aside><button class="drawer-scrim" type="button" data-action="close-drawer" aria-label="Close panel"></button><div class="os-top-actions" role="group" aria-label="Quick controls"><button class="status-settings" type="button" data-action="open-drawer" aria-label="Open navigation drawer" aria-controls="sharp-drawer" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><button class="status-notifications" type="button" data-action="open-notifications" aria-label="Open notifications" aria-controls="sharp-notifications" aria-expanded="false">' + icons.bell + '</button></div><main class="main-content"><div class="page-meta"><span class="eyebrow" id="page-eyebrow">YOUR SPACE</span><span class="page-date">A NEW WAY TO WORK</span></div><div id="route-content">' + destinationView(activeRoute, dashboard.getSnapshot(), dashboardEditMode) + '</div></main><div class="os-dock" role="navigation" aria-label="OS dock"><button type="button" class="dock-item active" data-route="home" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Home</span></button><button type="button" class="dock-item" data-route="library"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/></svg><span>Apps</span></button><button type="button" class="dock-item" data-route="recent"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Recent</span></button><button type="button" class="dock-item" data-route="settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/></svg><span>Settings</span></button></div><div class="gesture-handle" aria-hidden="true"></div>';

  const frame = root.querySelector(".app-frame");
  const mainContent = root.querySelector(".main-content");
  frame.insertAdjacentHTML("afterbegin", '<section class="sakura-startup" role="status" aria-live="polite" aria-label="Starting SharpOS"><div class="sakura-startup__scene" aria-hidden="true"><canvas class="sakura-startup__webgl"></canvas><canvas class="sakura-startup__canvas" hidden></canvas></div><p class="sakura-startup__brand">SHARPOS</p><p class="sakura-startup__message">Your space, in bloom.</p><span class="sakura-startup__error" hidden>SharpOS could not finish starting. Refresh to try again.</span></section>');
  const startupScreen = frame.querySelector(".sakura-startup");
  mainContent.inert = true;
  mainContent.setAttribute("aria-hidden", "true");

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const sakuraRenderer = createSakuraRenderer({
    canvas: startupScreen.querySelector(".sakura-startup__webgl"),
    fallbackCanvas: startupScreen.querySelector(".sakura-startup__canvas"),
    quality: "auto",
    reducedMotion,
    onStage(stage) {
      const messages = ["Roots finding their way.", "The tree is taking shape.", "Blossoms opening.", "Petals drifting through the air."];
      const message = startupScreen.querySelector(".sakura-startup__message");
      if (message) message.textContent = messages[stage] || "Your space, in bloom.";
    }
  });

  function playStartupAnimation() {
    return sakuraRenderer.start({ duration: reducedMotion ? 0 : 14500 });
  }
  coordinateStartup({ initialize: () => hostReady, playAnimation: playStartupAnimation }).then(() => {
    startupScreen.classList.add("is-leaving");
    startupScreen.addEventListener("transitionend", event => {
      if (event.target !== startupScreen) return;
      sakuraRenderer.destroy();
      startupScreen.remove();
      mainContent.inert = false;
      mainContent.removeAttribute("aria-hidden");
    }, { once: true });
    if (reducedMotion) {
      sakuraRenderer.destroy();
      startupScreen.remove();
      mainContent.inert = false;
      mainContent.removeAttribute("aria-hidden");
    }
  }).catch(() => {
    sakuraRenderer.destroy();
    startupScreen.classList.add("has-error");
    startupScreen.querySelector(".sakura-startup__error").hidden = false;
  });

  const content = root.querySelector("#route-content");
  const eyebrow = root.querySelector("#page-eyebrow");
  const drawer = root.querySelector(".drawer");
  const notificationPanel = root.querySelector(".notification-panel");
  const scrim = root.querySelector(".drawer-scrim");
  const nav = createNavigation(root);
  const listenerScope = createEventListenerScope();
  const drawerTrigger = root.querySelector(".status-settings");
  let drawerReturnFocus = drawerTrigger;
  function syncOverlayScrim() {
    scrim.classList.toggle("is-visible", drawer.classList.contains("is-open") || notificationPanel.classList.contains("is-open"));
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    drawer.inert = true;
    drawerTrigger?.setAttribute("aria-expanded", "false");
    syncOverlayScrim();
  }
  function openDrawer() {
    closeNotifications();
    drawerReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : drawerTrigger;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    drawer.inert = false;
    drawerTrigger?.setAttribute("aria-expanded", "true");
    syncOverlayScrim();
    drawer.querySelector("button")?.focus();
  }
  function closeNotifications() {
    notificationPanel.classList.remove("is-open");
    notificationPanel.setAttribute("aria-hidden", "true");
    notificationPanel.inert = true;
    root.querySelector(".status-notifications")?.setAttribute("aria-expanded", "false");
    syncOverlayScrim();
  }
  function openNotifications() {
    closeDrawer();
    notificationPanel.classList.add("is-open");
    notificationPanel.setAttribute("aria-hidden", "false");
    notificationPanel.inert = false;
    root.querySelector(".status-notifications")?.setAttribute("aria-expanded", "true");
    syncOverlayScrim();
    notificationPanel.querySelector("button")?.focus();
  }
  let fileManagerCleanup = null;
  function renderNavigationState() {
    fileManagerCleanup?.();
    fileManagerCleanup = null;
    const state = routeController.getCurrent();
    activeRoute = state.route;
    content.innerHTML = state.settingsCategory
      ? settingsCategoryView(state.settingsCategory, getTheme)
      : state.route === "home" ? homeView(dashboard.getSnapshot(), dashboardEditMode) : destinationView(state.route, undefined, false, getTheme);
    if (state.route === "files" && !state.settingsCategory) {
      const fileManagerRoot = content.querySelector("[data-file-manager-root]");
      if (fileManagerRoot) fileManagerCleanup = mountFileManager(fileManagerRoot);
    }
    content.classList.remove("screen-enter");
    void content.offsetWidth;
    content.classList.add("screen-enter");
    const heading = content.querySelector("h2");
    if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); }
    eyebrow.textContent = routes[state.route].eyebrow;
    root.querySelectorAll(".nav-item, .dock-item, .drawer-link[data-route]").forEach(button => {
      const selected = button.dataset.route === state.route;
      button.classList.toggle("active", selected);
      if (selected) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    nav.hide();
    closeDrawer();
  }
  function setRoute(route) {
    if (dashboardEditMode) leaveDashboardEdit(true);
    Promise.resolve(routeController.navigate(route)).then(changed => {
      if (changed && !navigationUsesCore) renderNavigationState();
      if (!changed && route === "home") closeDrawer();
    }).catch(error => console.error("SharpOS navigation failed.", error));
  }
  function goBack() {
    if (dashboardEditMode) { leaveDashboardEdit(false); return true; }
    if (notificationPanel.classList.contains("is-open")) { closeNotifications(); root.querySelector(".status-notifications")?.focus({ preventScroll: true }); return true; }
    if (drawer.classList.contains("is-open")) { closeDrawer(); drawerReturnFocus?.focus?.({ preventScroll: true }); return true; }
    if (!routeController.canGoBack()) return false;
    Promise.resolve(routeController.back()).catch(error => console.error("SharpOS Back navigation failed.", error));
    return true;
  }
  listenerScope.add(root, "change", event => {
    if (!event.target.matches("[data-library-sort]")) return;
    const library = root.querySelector(".app-library");
    if (library) renderLibraryResults(library, library.querySelector("[data-library-search]").value, library.querySelector(".library-filter.is-active")?.dataset.libraryCategory || "All");
  });
  listenerScope.add(root, "input", event => {
    if (event.target.matches("[data-settings-search]")) {
      const settings = root.querySelector(".settings-page");
      if (!settings) return;
      const results = filterSettingsCategories(SETTINGS_CATEGORIES, event.target.value);
      settings.querySelector("[data-settings-results]").innerHTML = results.map(category =>
        '<button class="settings-category settings-category--' + category.accent + '" type="button" data-settings-category="' + category.id + '"><span class="settings-category__icon">' + category.icon + '</span><span class="settings-category__copy"><strong>' + category.name + '</strong><small>' + category.description + '</small></span><span class="settings-category__arrow">›</span></button>'
      ).join("");
      settings.querySelector("[data-settings-empty]").hidden = results.length !== 0;
      return;
    }
    if (!event.target.matches("[data-library-search]")) return;
    const library = root.querySelector(".app-library");
    if (!library) return;
    const category = library.querySelector(".library-filter.is-active")?.dataset.libraryCategory || "All";
    renderLibraryResults(library, event.target.value, category);
  });
  function renderLibraryResults(library, query = "", category = "All") {
    const results = sortAppCatalog(filterAppCatalog(APP_CATALOG, { query, category }), library.querySelector("[data-library-sort]")?.value || "name");
    library.querySelector("[data-library-results]").innerHTML = results.map(libraryAppCard).join("");
    library.querySelector("[data-library-empty]").hidden = results.length !== 0;
    library.querySelector("[data-library-detail]").hidden = true;
    library.querySelector("[data-library-detail]").innerHTML = "";
  }

  function renderDashboard() {
    if (routeController.getCurrent().route === "home") { content.innerHTML = homeView(dashboard.getSnapshot(), dashboardEditMode); updateClock(); }
  }
  function enterDashboardEdit() { if (dashboardEditMode || routeController.getCurrent().route !== "home") return; dashboardEditOrigin = dashboard.getSnapshot(); dashboardEditMode = true; renderDashboard(); }
  function leaveDashboardEdit(commit) { if (!dashboardEditMode) return; if (!commit && dashboardEditOrigin) dashboard.restore(dashboardEditOrigin); dashboardEditMode = false; dashboardEditOrigin = null; renderDashboard(); }
  listenerScope.add(root, "pointerdown", event => {
    if (!event.target.closest("[data-dashboard-home]") || event.target.closest("button,input")) return;
    longPressMoved = false; window.clearTimeout(longPressTimer); longPressTimer = window.setTimeout(enterDashboardEdit, 550);
  });
  listenerScope.add(root, "pointermove", () => { longPressMoved = true; window.clearTimeout(longPressTimer); });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) listenerScope.add(root, name, () => window.clearTimeout(longPressTimer));
  listenerScope.add(root, "click", event => {
    if (event.target.closest("[data-dashboard-edit]")) { if (routeController.getCurrent().route !== "home") setRoute("home"); enterDashboardEdit(); closeDrawer(); return; }
    if (event.target.closest("[data-dashboard-done]")) { leaveDashboardEdit(true); return; }
    if (event.target.closest("[data-dashboard-cancel]")) { leaveDashboardEdit(false); return; }
    if (event.target.closest("[data-dashboard-add-widget]")) { const picker = root.querySelector("[data-dashboard-widget-picker]"); if (picker) picker.hidden = !picker.hidden; return; }
    const addType = event.target.closest("[data-dashboard-add-type]");
    if (addType) { dashboard.addWidget(addType.dataset.dashboardAddType); renderDashboard(); return; }
    const removeWidget = event.target.closest("[data-widget-remove]");
    if (removeWidget) { dashboard.removeWidget(removeWidget.dataset.widgetRemove); renderDashboard(); return; }
    const moveWidget = event.target.closest("[data-widget-move]");
    if (moveWidget) { dashboard.moveWidget(moveWidget.dataset.widgetId, moveWidget.dataset.widgetMove); renderDashboard(); return; }
    const pageButton = event.target.closest("[data-dashboard-page]");
    if (pageButton) { dashboard.selectPage(pageButton.dataset.dashboardPage); renderDashboard(); return; }
    if (event.target.closest("[data-dashboard-add-page]")) { dashboard.addPage("Page " + (dashboard.getSnapshot().pages.length + 1)); renderDashboard(); return; }
    if (event.target.closest("[data-dashboard-remove-page]")) { const current = dashboard.getSnapshot().activePageId; if (dashboard.removePage(current)) renderDashboard(); return; }
    const routeButton = event.target.closest("[data-route]");
    if (routeButton) { event.preventDefault(); setRoute(routeButton.dataset.route); return; }
    const settingsCategoryButton = event.target.closest("[data-settings-category]");
    if (settingsCategoryButton) {
      Promise.resolve(routeController.openSettingsCategory(settingsCategoryButton.dataset.settingsCategory))
        .then(changed => { if (changed && !navigationUsesCore) renderNavigationState(); })
        .catch(error => console.error("SharpOS Settings navigation failed.", error));
      return;
    }
    if (event.target.closest("[data-settings-back]")) { goBack(); return; }
    const categoryButton = event.target.closest("[data-library-category]");
    if (categoryButton) {
      const library = root.querySelector(".app-library");
      library.querySelectorAll("[data-library-category]").forEach(button => {
        const selected = button === categoryButton;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      renderLibraryResults(library, library.querySelector("[data-library-search]").value, categoryButton.dataset.libraryCategory);
      return;
    }
    const detailButton = event.target.closest("[data-library-details]");
    if (detailButton) {
      const app = APP_CATALOG.find(item => item.id === detailButton.dataset.libraryDetails);
      const library = root.querySelector(".app-library");
      if (!app || !library) return;
      const detail = library.querySelector("[data-library-detail]");
      detail.innerHTML = '<div class="library-detail__top"><span class="eyebrow">APP OVERVIEW</span><button type="button" class="library-detail__close" data-library-detail-close aria-label="Close app details">×</button></div><h3>' + app.name + '</h3><p>' + app.description + '</p><div class="library-detail__meta"><span>' + app.category + '</span><span>' + (app.status === "demo" ? "Demo · Mock data" : "Planned · Not installed") + '</span></div><div class="library-detail__tags">' + app.tags.map(tag => '<span>' + tag + '</span>').join("") + '</div><p class="library-detail__note">' + (app.status === "demo" ? "This demo uses sample data only. Real device storage will be connected through the Core Platform host service later." : "This app is not available to launch yet. Its interface will be enabled when the first-party mini-app and host integration are implemented.") + '</p>';
      detail.hidden = false;
      detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    if (event.target.closest("[data-library-detail-close]")) { const detail = root.querySelector("[data-library-detail]"); if (detail) { detail.hidden = true; detail.innerHTML = ""; } return; }
    const viewButton = event.target.closest("[data-library-view]");
    if (viewButton) {
      const library = root.querySelector(".app-library");
      library.querySelectorAll("[data-library-view]").forEach(button => {
        const selected = button === viewButton;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      library.querySelector("[data-library-results]").classList.toggle("is-list", viewButton.dataset.libraryView === "list");
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.dataset.action;
      if (action === "toggle-nav") nav.toggle();
      if (action === "open-drawer") openDrawer();
      if (action === "close-drawer") { if (notificationPanel.classList.contains("is-open")) { closeNotifications(); root.querySelector(".status-notifications")?.focus({ preventScroll: true }); } else { closeDrawer(); drawerReturnFocus?.focus?.({ preventScroll: true }); } }
      if (action === "open-notifications") openNotifications();
      if (action === "close-notifications") { closeNotifications(); root.querySelector(".status-notifications")?.focus({ preventScroll: true }); }
      if (action === "toggle-quick-settings") {
        const trigger = actionButton;
        const preview = root.querySelector("#quick-settings-preview");
        const expanded = trigger.getAttribute("aria-expanded") !== "true";
        trigger.setAttribute("aria-expanded", String(expanded));
        preview.hidden = !expanded;
      }
      if (action === "open-library") setRoute("library");
      if (action === "open-settings") setRoute("settings");
    }
    const themeButton = event.target.closest("[data-theme-choice]");
    if (themeButton) {
      const nextTheme = themeButton.dataset.themeChoice;
      if (frame.dataset.theme !== nextTheme) {
        frame.classList.add("theme-transitioning");
        frame.dataset.theme = nextTheme;
        window.setTimeout(() => frame.classList.remove("theme-transitioning"), 480);
      }
      if (hostAdapter?.preferences) {
        preferenceWriteQueue = preferenceWriteQueue.then(async () => {
          try {
            const committed = await hostAdapter.preferences.set("appearance.theme", nextTheme, {
              expectedRevision: preferenceSnapshot?.revision ?? 0
            });
            preferenceSnapshot = committed;
          } catch (error) {
            if (error?.code === "REVISION_CONFLICT") {
              preferenceSnapshot = hostAdapter.preferences.getSnapshot();
            } else {
              console.error("SharpOS could not save the theme preference.", error);
            }
            const actualTheme = getTheme();
            frame.dataset.theme = actualTheme;
            root.querySelectorAll("[data-theme-choice]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === actualTheme)));
          }
        });
      } else {
        writeThemePreference(nextTheme);
      }
      root.querySelectorAll("[data-theme-choice]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === nextTheme)));
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.content = nextTheme === "monochrome" ? "#050505" : "#08070b";
    }
  });

  function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    const date = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
    const homeClock = root.querySelector("#home-clock");
    const homeDate = root.querySelector("#home-date");
    if (homeClock) homeClock.textContent = time;
    if (homeDate) homeDate.textContent = date.toUpperCase();
    const dashboardClock = root.querySelector("#dashboard-clock");
    const dashboardDate = root.querySelector("#dashboard-date");
    if (dashboardClock) dashboardClock.textContent = time;
    if (dashboardDate) dashboardDate.textContent = now.toLocaleDateString([], { day: "numeric", month: "short" });
  }
  updateClock();
  const clockTimer = window.setInterval(updateClock, 30000);
  function onKeyDown(event) {
    if (event.key === "Enter" && event.target.matches("[data-dashboard-search]")) { const query = event.target.value; setRoute("library"); const search = root.querySelector("[data-library-search]"); if (search) { search.value = query; renderLibraryResults(root.querySelector(".app-library"), query); } event.preventDefault(); return; }
    if (event.key !== "Escape" && event.key !== "Backspace") return;
    if (dashboardEditMode) { leaveDashboardEdit(false); event.preventDefault(); return; }
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName))) return;
    if (goBack()) { event.preventDefault(); nav.hide(); }
  }
  function onPopState() {
    if (!goBack()) closeDrawer();
    window.history.pushState({ sharposShell: true }, "");
  }
  if (!window.history.state?.sharposShell) window.history.pushState({ sharposShell: true }, "");
  listenerScope.add(document, "keydown", onKeyDown);
  listenerScope.add(window, "popstate", onPopState);
  const removeNativeBackButton = registerNativeBackButton({
    isNativePlatform: Capacitor.isNativePlatform(),
    addListener: App.addListener.bind(App),
    exitApp: App.exitApp.bind(App),
    onBack: goBack,
    onError: error => console.error("SharpOS native Back handling failed.", error)
  });
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(longPressTimer);
    fileManagerCleanup?.();
    fileManagerCleanup = null;
    sakuraRenderer.destroy();
    window.clearInterval(clockTimer);
    listenerScope.dispose();
    removeNativeBackButton();
    nav.destroy();
    unsubscribePreferences?.();
    routeController.dispose?.();
  };
}
