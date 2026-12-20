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
  return '<section class="os-home">' +
    '<header class="home-topline"><div class="home-brand"><span class="home-brand__mark" aria-hidden="true">花</span><span class="home-brand__copy"><strong>SHARPOS</strong><small>PERSONAL SPACE</small></span></div><span class="home-edition">A LITTLE MORE YOU <i></i></span></header>' +
    '<section class="home-hero" aria-label="Current local time"><div class="home-hero__meta"><span>YOUR DAY, UNFOLDED</span><span id="home-date">MONDAY, 19 DECEMBER</span></div><div class="home-clock__time" id="home-clock">09:41</div><div class="home-hero__foot"><span>MAKE ROOM FOR WHAT MATTERS</span><span class="home-hero__index">01 <i></i> 01</span></div><span class="home-hero__flower" aria-hidden="true">花</span><span class="home-hero__ring home-hero__ring--one" aria-hidden="true"></span><span class="home-hero__ring home-hero__ring--two" aria-hidden="true"></span></section>' +
    '<section class="home-sakura-card" aria-label="SharpOS identity"><div class="home-sakura-card__copy"><span class="home-sakura-card__eyebrow">THE SHARPOS EXPERIENCE</span><h2>A calmer space<br>to do more.</h2><p>Your workspace is ready to bloom.</p></div><div class="home-sakura-card__art" aria-hidden="true"><span>花</span><i></i><i></i><i></i></div><span class="home-sakura-card__serial">SAKURA / 001</span></section>' +
    '<section class="home-apps"><div class="home-section-head"><div><span>YOUR SPACE</span><h2>Quick access</h2></div><button type="button" data-action="open-library">ALL APPS <span>↗</span></button></div><div class="home-app-grid" aria-label="Home apps">' +
    '<button class="home-app" type="button" data-route="library"><span class="home-app__icon app-icon--library">' + icons.library + '</span><span>App Library</span></button>' +
    '<button class="home-app" type="button" data-route="recent"><span class="home-app__icon app-icon--recent">' + icons.recent + '</span><span>Recent</span></button>' +
    '<button class="home-app" type="button" data-route="settings"><span class="home-app__icon app-icon--settings">' + icons.settings + '</span><span>Settings</span></button>' +
    '<button class="home-app" type="button" disabled><span class="home-app__icon app-icon--files"><span>▤</span></span><span>Files</span><small>COMING SOON</small></button>' +
    '</div></section><div class="home-bottom-note"><span>DESIGNED TO FEEL LIKE YOURS</span><span>SHARPOS <b>✳</b></span></div></section>';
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
