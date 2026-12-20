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
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>'
};

function homeView() {
  return '<section class="os-home sakura-home">' +
    '<div class="sakura-home__canopy" aria-hidden="true"><svg class="sakura-home__branch-art" viewBox="0 0 560 150" preserveAspectRatio="none"><path d="M-18 42 C72 8 112 68 190 43 S322 2 390 37 S485 64 578 18"/><path d="M94 47 C120 14 143 4 180 -8 M184 43 C209 69 228 95 244 133 M300 25 C318 2 343 -4 366 -12 M390 37 C420 13 447 9 474 17 M462 51 C477 79 494 97 527 111"/><path d="M133 29 C153 25 165 16 177 2 M220 75 C242 58 258 54 280 58 M335 16 C348 35 365 43 389 43 M474 23 C495 11 516 8 540 14"/></svg>' +
      '<i class="bloom bloom--1">✿</i><i class="bloom bloom--2">✿</i><i class="bloom bloom--3">✿</i><i class="bloom bloom--4">✿</i><i class="bloom bloom--5">✿</i><i class="bloom bloom--6">✿</i><i class="bloom bloom--7">✿</i><i class="bloom bloom--8">✿</i><i class="bloom bloom--9">✿</i><i class="bloom bloom--10">✿</i><i class="bloom bloom--11">✿</i><i class="bloom bloom--12">✿</i><i class="bloom-leaf bloom-leaf--1"></i><i class="bloom-leaf bloom-leaf--2"></i></div>' +
    '<div class="sakura-home__date" id="home-date">SUNDAY, DECEMBER 20</div>' +
    '<section class="sakura-home__clock" aria-label="Current local time"><div id="home-clock">10:43</div></section>' +
    '<section class="sakura-home__widgets" aria-label="Home widgets">' +
      '<button class="sakura-widget sakura-widget--focus" type="button" disabled><span class="sakura-widget__eyebrow">FOCUS</span><span class="sakura-widget__visual"><i></i><i></i><i></i></span><strong>Focus tools</strong><small>COMING SOON</small></button>' +
      '<button class="sakura-widget sakura-widget--theme" type="button" data-route="settings"><span class="sakura-widget__theme-mark">花</span><span class="sakura-widget__theme-copy"><strong>Sakura theme</strong><small>Midnight bloom</small><em>Appearance <b>↗</b></em></span></button>' +
    '</section>' +
    '<section class="sakura-home__apps" aria-label="Apps">' +
      '<button class="sakura-home-app" type="button" data-route="library"><span class="sakura-home-app__icon app-pink">' + icons.library + '</span><span>Apps</span></button>' +
      '<button class="sakura-home-app" type="button" data-route="recent"><span class="sakura-home-app__icon app-violet">' + icons.recent + '</span><span>Recent</span></button>' +
      '<button class="sakura-home-app" type="button" data-route="settings"><span class="sakura-home-app__icon app-amber">' + icons.settings + '</span><span>Settings</span></button>' +
      '<button class="sakura-home-app" type="button" disabled aria-label="Files, coming soon"><span class="sakura-home-app__icon app-blue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5h6l2 2h9v9.5h-17z"/><path d="M3.5 7.5V5h7l2 2.5"/></svg></span><span>Files</span></button>' +
      '<button class="sakura-home-app" type="button" disabled aria-label="Notes, coming soon"><span class="sakura-home-app__icon app-rose"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h9l3 3v14H6z"/><path d="M14.5 3.5v4h3.5M9 12h6M9 15.5h6"/></svg></span><span>Notes</span></button>' +
      '<button class="sakura-home-app" type="button" disabled aria-label="Calendar, coming soon"><span class="sakura-home-app__icon app-gold"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01"/></svg></span><span>Calendar</span></button>' +
      '<button class="sakura-home-app" type="button" disabled aria-label="Gallery, coming soon"><span class="sakura-home-app__icon app-lilac"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="m5 17 5-4 3 2 3-3 3 5"/></svg></span><span>Gallery</span></button>' +
      '<button class="sakura-home-app" type="button" disabled aria-label="Wallet, coming soon"><span class="sakura-home-app__icon app-slate"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="14" rx="2"/><path d="M3.5 9h17M15 14h2.5"/></svg></span><span>Wallet</span></button>' +
    '</section>' +
    '<div class="sakura-home__page-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
    '</section>';
}
function destinationView(route) {
  if (route === "home") return homeView();
  const entry = routes[route] || routes.home;
  return '<section class="destination-panel"><span class="eyebrow">' + entry.eyebrow + '</span><div class="destination-mark">' + icons[route] + '</div><h2>' + entry.title + '</h2><p>' + (route === "library" ? "Your built-in mini-apps will live here. The library is ready to grow." : route === "recent" ? "Mini-apps you open will appear here for quick access." : "Personalize the SharpOS experience.") + '</p><span class="status-note"><i></i> FOUNDATION UI · IN PROGRESS</span></section>';
}

export function mountAppShell(root) {
  const theme = readThemePreference();
  let activeRoute = "home";
  root.innerHTML = '<div class="app-frame" data-theme="' + theme + '"><aside class="drawer" aria-hidden="true" inert><div class="drawer-head"><a class="brand-lockup" href="#" data-route="home"><span class="brand-mark">S</span> SharpOS</a><button class="icon-button" type="button" data-action="close-drawer" aria-label="Close menu">' + icons.close + '</button></div><span class="eyebrow drawer-label">PLATFORM</span><button class="drawer-link" type="button" data-route="settings">Settings <span>›</span></button><div class="drawer-divider"></div><span class="eyebrow drawer-label">APPEARANCE</span><p class="drawer-copy">Choose how SharpOS looks. Your preference stays on this device.</p><div class="theme-switch" role="group" aria-label="Appearance theme"><button type="button" data-theme-choice="dark" aria-pressed="' + (theme === "dark") + '">◐ Dark</button><button type="button" data-theme-choice="light" aria-pressed="' + (theme === "light") + '">☼ Light</button></div><div class="drawer-footer"><i></i> SHARPOS UI FOUNDATION <span>v0.1</span></div></aside><button class="drawer-scrim" type="button" data-action="close-drawer" aria-label="Close menu"></button><div class="os-statusbar"><span id="status-time">09:41</span><div class="os-statusbar__right"><span aria-label="Mobile signal">▮▮▮</span><span aria-label="Wi-Fi">◔</span><span class="battery-indicator" aria-label="Battery">▰</span><button class="status-settings" type="button" data-action="open-drawer" aria-label="Open quick settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></div><main class="main-content"><div class="page-meta"><span class="eyebrow" id="page-eyebrow">YOUR SPACE</span><span class="page-date">A NEW WAY TO WORK</span></div><div id="route-content">' + destinationView(activeRoute) + '</div></main><div class="os-dock" role="navigation" aria-label="OS dock"><button type="button" class="dock-item active" data-route="home" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Home</span></button><button type="button" class="dock-item" data-route="library"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/></svg><span>Apps</span></button><button type="button" class="dock-item" data-route="recent"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Recent</span></button><button type="button" class="dock-item" data-route="settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/></svg><span>Settings</span></button></div><div class="gesture-handle" aria-hidden="true"></div>';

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
  async function initializeBrowserPreview() {
    // The real host bootstrap will replace this browser-preview placeholder.
    return { status: "ready", environment: "browser-preview" };
  }

  coordinateStartup({ initialize: initializeBrowserPreview, playAnimation: playStartupAnimation }).then(() => {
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
    root.querySelectorAll(".nav-item, .dock-item").forEach(button => {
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

  function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    const date = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
    const statusTime = root.querySelector("#status-time");
    const homeClock = root.querySelector("#home-clock");
    const homeDate = root.querySelector("#home-date");
    if (statusTime) statusTime.textContent = time;
    if (homeClock) homeClock.textContent = time;
    if (homeDate) homeDate.textContent = date.toUpperCase();
  }
  updateClock();
  const clockTimer = window.setInterval(updateClock, 30000);
  function onKeyDown(event) { if (event.key === "Escape") { closeDrawer(); nav.hide(); } }
  document.addEventListener("keydown", onKeyDown);
  return () => { sakuraRenderer.destroy(); window.clearInterval(clockTimer); document.removeEventListener("keydown", onKeyDown); nav.destroy(); };
}
