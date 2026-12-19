import { createNavigation } from "../components/navigation.js";
import { isRouteId, ROUTES } from "../config/app.js";
import { readThemePreference, writeThemePreference } from "../services/preferences.js";
import { coordinateStartup } from "../startup/startup-coordinator.js";
import { createSakuraRenderer } from "../startup/sakura-renderer.js";

const routes = ROUTES;

const icons = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  library: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/></svg>',
  recent: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>'
};

function homeView() {
  return '<section class="welcome-panel"><div class="welcome-copy"><span class="eyebrow">SHARPOS / HOME</span><h2>A little space<br>to make it <span>yours.</span></h2><p>Your tools, your flow, your own little corner of the ecosystem.</p><button class="primary-button" type="button" data-action="open-library">Explore apps ' + icons.arrow + '</button></div><div class="sakura-art" aria-hidden="true"><div class="sakura-orbit orbit-one"></div><div class="sakura-orbit orbit-two"></div><div class="sakura-core">桜</div><span class="petal petal-one"></span><span class="petal petal-two"></span><span class="petal petal-three"></span><span class="petal petal-four"></span><span class="petal petal-five"></span></div><div class="welcome-index"><span>01</span><span>THE SHARPOS EXPERIENCE</span></div></section><section class="section-heading"><div><span class="eyebrow">QUICK ACCESS</span><h3>Your workspace</h3></div><span class="muted-label">A foundation in progress</span></section><section class="quick-grid" aria-label="Quick access"><button class="quick-card" type="button" data-action="open-library"><span class="quick-icon pink">' + icons.library + '</span><span class="quick-title">App Library</span><span class="quick-description">Explore built-in apps</span>' + icons.arrow + '</button><button class="quick-card" type="button" data-action="open-settings"><span class="quick-icon violet">' + icons.settings + '</span><span class="quick-title">Personalize</span><span class="quick-description">Make SharpOS yours</span>' + icons.arrow + '</button><article class="quick-card quiet-card"><span class="quick-icon soft">' + icons.recent + '</span><span class="quick-title">Recent activity</span><span class="quick-description">Your history will show here</span><span class="coming-soon">READY WHEN YOU ARE</span></article></section>';
}

function destinationView(route) {
  if (route === "home") return homeView();
  const entry = routes[route] || routes.home;
  return '<section class="destination-panel"><span class="eyebrow">' + entry.eyebrow + '</span><div class="destination-mark">' + icons[route] + '</div><h2>' + entry.title + '</h2><p>' + (route === "library" ? "Your built-in mini-apps will live here. The library is ready to grow." : route === "recent" ? "Mini-apps you open will appear here for quick access." : "Personalize the SharpOS experience.") + '</p><span class="status-note"><i></i> FOUNDATION UI · IN PROGRESS</span></section>';
}

export function mountAppShell(root) {
  const theme = readThemePreference();
  let activeRoute = "home";
  root.innerHTML = '<div class="app-frame" data-theme="' + theme + '"><aside class="drawer" aria-hidden="true" inert><div class="drawer-head"><a class="brand-lockup" href="#" data-route="home"><span class="brand-mark">S</span> SharpOS</a><button class="icon-button" type="button" data-action="close-drawer" aria-label="Close menu">' + icons.close + '</button></div><span class="eyebrow drawer-label">PLATFORM</span><button class="drawer-link" type="button" data-route="settings">' + icons.settings + ' Settings <span>›</span></button><div class="drawer-divider"></div><span class="eyebrow drawer-label">APPEARANCE</span><p class="drawer-copy">Choose how SharpOS looks. Your preference stays on this device.</p><div class="theme-switch" role="group" aria-label="Appearance theme"><button type="button" data-theme-choice="dark" aria-pressed="' + (theme === "dark") + '">◐ Dark</button><button type="button" data-theme-choice="light" aria-pressed="' + (theme === "light") + '">☼ Light</button></div><div class="drawer-footer"><i></i> SHARPOS UI FOUNDATION <span>v0.1</span></div></aside><button class="drawer-scrim" type="button" data-action="close-drawer" aria-label="Close menu"></button><header class="topbar"><a class="brand-lockup" href="#" data-route="home"><span class="brand-mark">S</span><span>SharpOS</span></a><div class="topbar-right"><span class="build-label"><i></i> UI FOUNDATION</span><button class="avatar-button" type="button" data-action="open-drawer" aria-label="Open settings menu">S</button></div></header><main class="main-content"><div class="page-meta"><span class="eyebrow" id="page-eyebrow">YOUR SPACE</span><span class="page-date">A NEW WAY TO WORK</span></div><div id="route-content">' + destinationView(activeRoute) + '</div></main><div class="nav-anchor"><button class="nav-toggle" type="button" data-action="toggle-nav" aria-expanded="false" aria-controls="primary-navigation" aria-label="Show navigation">' + icons.menu + '</button><nav class="nav-pill" id="primary-navigation" aria-label="Primary navigation" aria-hidden="true"><button type="button" class="nav-item active" data-route="home" aria-current="page">' + icons.home + '<span>Home</span></button><button type="button" class="nav-item" data-route="library">' + icons.library + '<span>Library</span></button><button type="button" class="nav-item" data-route="recent">' + icons.recent + '<span>Recent</span></button></nav></div></div>';

  const frame = root.querySelector(".app-frame");
  const mainContent = root.querySelector(".main-content");
  frame.insertAdjacentHTML("afterbegin", '<section class="sakura-startup" role="status" aria-live="polite" aria-label="Starting SharpOS"><div class="sakura-startup__scene" aria-hidden="true"><canvas class="sakura-startup__canvas"></canvas><span class="sakura-startup__halo"></span><span class="sakura-startup__branch"></span><span class="sakura-startup__symbol">桜</span><span class="sakura-startup__petal sakura-startup__petal--one"></span><span class="sakura-startup__petal sakura-startup__petal--two"></span><span class="sakura-startup__petal sakura-startup__petal--three"></span><span class="sakura-startup__petal sakura-startup__petal--four"></span></div><p class="sakura-startup__brand">SHARPOS</p><p class="sakura-startup__message">A moment to bloom.</p><span class="sakura-startup__error" hidden>SharpOS could not finish starting. Refresh to try again.</span></section>');
  const startupScreen = frame.querySelector(".sakura-startup");
  mainContent.inert = true;
  mainContent.setAttribute("aria-hidden", "true");

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const sakuraRenderer = createSakuraRenderer({
    canvas: startupScreen.querySelector(".sakura-startup__canvas"),
    quality: "auto",
    reducedMotion
  });

  function playStartupAnimation() {
    const renderTask = sakuraRenderer.start({ duration: 2400 });
    if (reducedMotion) return renderTask;
    const symbol = startupScreen.querySelector(".sakura-startup__symbol");
    const symbolTask = new Promise(resolve => {
      symbol.addEventListener("animationend", event => {
        if (event.target === symbol && event.animationName === "sakura-bloom-in") resolve();
      });
    });
    return Promise.all([renderTask, symbolTask]);
  }

  async function initializeBrowserPreview() {
    // The real host bootstrap will replace this browser-preview placeholder.
    return { status: "ready", environment: "browser-preview" };
  }

  coordinateStartup({
    initialize: initializeBrowserPreview,
    playAnimation: playStartupAnimation
  }).then(() => {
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
  const scrim = root.querySelector(".drawer-scrim");
  const nav = createNavigation(root);

  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    drawer.inert = true;
    scrim.classList.remove("is-visible");
  }
  function openDrawer() {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    drawer.inert = false;
    scrim.classList.add("is-visible");
  }
  function setRoute(route) {
    if (!isRouteId(route)) return;
    activeRoute = route;
    content.innerHTML = destinationView(route);
    eyebrow.textContent = routes[route].eyebrow;
    root.querySelectorAll(".nav-item").forEach(button => {
      const selected = button.dataset.route === route;
      button.classList.toggle("active", selected);
      if (selected) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    nav.hide();
    closeDrawer();
  }

  root.addEventListener("click", event => {
    const routeButton = event.target.closest("[data-route]");
    if (routeButton) { event.preventDefault(); setRoute(routeButton.dataset.route); return; }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.dataset.action;
      if (action === "toggle-nav") nav.toggle();
      if (action === "open-drawer") openDrawer();
      if (action === "close-drawer") closeDrawer();
      if (action === "open-library") setRoute("library");
      if (action === "open-settings") setRoute("settings");
    }
    const themeButton = event.target.closest("[data-theme-choice]");
    if (themeButton) {
      const nextTheme = themeButton.dataset.themeChoice;
      frame.dataset.theme = nextTheme;
      writeThemePreference(nextTheme);
      root.querySelectorAll("[data-theme-choice]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === nextTheme)));
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.content = nextTheme === "light" ? "#f5f1f6" : "#08070b";
    }
  });

  function onKeyDown(event) { if (event.key === "Escape") { closeDrawer(); nav.hide(); } }
  document.addEventListener("keydown", onKeyDown);
  return () => { sakuraRenderer.destroy(); document.removeEventListener("keydown", onKeyDown); nav.destroy(); };
}
