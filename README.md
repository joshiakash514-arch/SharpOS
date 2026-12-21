# SharpOS

> An Android-first platform for running independently developed mini-applications inside one host application.

**SharpOS** is a modular Android application platform. It provides a self-contained environment in which mini-applications created specifically for SharpOS can run and behave like individual apps within the SharpOS ecosystem.

A SharpOS mini-app is not necessarily a separate Android APK. It is an independently organized feature with its own interface and functionality, hosted by the SharpOS application and using approved shared platform services.

## Project status

🚧 **Product UI preview stage — browser UI and a mock File Manager demo exist; production host composition and Android integration are still pending.**

The `product-ui` branch contains a Vite browser preview, a mobile OS-style shell, a procedural Sakura startup renderer (Three.js primary with Canvas 2D fallback), Home dashboard editing, App Library previews, Settings previews, drawer-based Quick Settings preview, a separate Notifications preview, and a File Manager demo backed only by in-memory sample data. These are Product UI foundations, not a production Android host or complete mini-app runtime. The `core-platform` branch separately contains host/runtime/security foundations and CI that has built a temporary Capacitor debug APK; it has not yet been composed with this UI. Current Product UI navigation remains a browser-preview implementation. `src/main.js` now retains the shell disposer on page teardown; File Manager route teardown also invokes its disposer. Browser local theme storage and no-op readiness are isolated in explicitly named preview adapters, and the shell accepts an injected host-readiness promise. Host-injected navigation and a writable preferences contract remain pending. Do not treat preview behavior or Core's temporary APK smoke build as proof of end-to-end Android compatibility.

## What SharpOS is — and is not

- **It is:** an Android application platform with a host environment, mini-app runtime, application registry, and shared services.
- **It is not:** an Android launcher, a replacement operating system, or simply a website.
- **It is not:** a collection of unrelated full Android APKs. Its mini-apps are designed to run inside the SharpOS environment.

## Version 1 mini-app scope

SharpOS v1 includes bundled first-party mini-apps only. User-selected local `.sapp` package importing/installation and Marketplace distribution are deferred to a future release; the manifest specification does not enable those features.

## Core concepts

| Concept | Responsibility |
| --- | --- |
| SharpOS Host | The installable Android application and its overall environment |
| Core Runtime | Startup, lifecycle, navigation, and coordination |
| Mini-App Manager | Discovers, validates, opens, closes, and tracks mini-apps |
| Mini-App Runtime | Provides the controlled execution environment for mini-apps |
| App Registry | Stores mini-app identity, metadata, entry points, and versions |
| Shared Services | Approved capabilities such as storage, settings, and notifications |
| UI System | Reusable components, design tokens, themes, and interaction patterns |

## Technology direction

| Layer | Technology | Purpose |
| --- | --- | --- |
| Interface | HTML | Host and mini-app structure |
| Styling | CSS | Layout, themes, animation, and responsive design |
| Application logic | Vanilla JavaScript ES modules | Runtime, host, services, and mini-app behavior |
| Build tooling | Vite + Node.js/npm | Development server and production bundling |
| Android packaging | Capacitor + Android native project | Installable Android application |
| Native integration | Reviewed Capacitor plugins / native Android code | Explicit access to supported device capabilities |

The initial target is **Android**. Other platforms may be considered later; they are not part of the initial delivery target. Android 10 (API 29) remains the intended compatibility baseline, subject to full validation. The `core-platform` branch currently uses a provisional Capacitor 9 / Android 17 Beta API 37 CI smoke-build path and has successfully generated a temporary debug APK; no committed native Android project or Android 10 device validation is established by that result. See [Android Platform](docs/03-platform-quality/ANDROID_PLATFORM.md).

## Documentation

All project documentation is organized by category in the [documentation index](docs/README.md).

The `docs/` directory is the current source of truth for proposed platform behavior.

### Product and architecture
- [Architecture](docs/01-foundation/ARCHITECTURE.md) — platform layers and boundaries.
- [Modules](docs/01-foundation/MODULES.md) — mini-app model and module organization.
- [Roadmap](docs/01-foundation/ROADMAP.md) — planned phases and current foundation status.
- [Development Rules](docs/01-foundation/DEVELOPMENT_RULES.md) — repository and implementation standards.

### Mini-app contracts
- [Mini-App Manifest](docs/02-mini-app-platform/MINI_APP_MANIFEST.md) — metadata, entry points, and capability declarations.
- [Host API](docs/02-mini-app-platform/HOST_API.md) — services and interfaces exposed by the host.
- [Runtime](docs/02-mini-app-platform/RUNTIME.md) — execution responsibilities and trust boundaries.
- [Lifecycle](docs/02-mini-app-platform/LIFECYCLE.md) — registration, startup, pause, resume, and stop.
- [Storage](docs/02-mini-app-platform/STORAGE.md) — app-scoped persistent data.
- [Permissions](docs/02-mini-app-platform/PERMISSIONS.md) — capability requests, grants, and revocation.

### Platform quality
- [Security](docs/03-platform-quality/SECURITY.md) — trust model and security principles.
- [Android Platform](docs/03-platform-quality/ANDROID_PLATFORM.md) — native shell, compatibility, and packaging.
- [Design System](docs/03-platform-quality/DESIGN_SYSTEM.md) — visual and interaction principles.
- [Testing](docs/03-platform-quality/TESTING.md) — unit, contract, integration, security, and device testing.
- [Release](docs/03-platform-quality/RELEASE.md) — future build, signing, versioning, and distribution process.

All specifications are proposals until implementation and testing confirm their behavior. If code and documentation disagree, the discrepancy must be resolved rather than assuming the documentation proves the feature exists.

## Architecture principles

1. Mini-apps run inside SharpOS; they are not automatically separate APKs.
2. Mini-apps use documented host APIs instead of reaching into each other's internals.
3. Shared services are controlled by the host and expose limited interfaces.
4. Each mini-app has declared metadata, an entry point, and a lifecycle.
5. Mini-app capabilities are explicit and enforced by the host.
6. The host must not execute arbitrary downloaded JavaScript as trusted code.
7. The core should remain small and stable as the mini-app collection grows.
8. Security claims must match the actual runtime isolation model.

## Development

The initial Vite-based browser UI scaffold is available on the `product-ui` development branch. Use Node.js 22.12 or newer (the `.nvmrc` file selects the Node 22 line) and npm.

```bash
npm install
npm run dev
```

Useful commands:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the browser development server |
| `npm run test` | Run the Node.js unit tests |
| `npm run build` | Create a production browser bundle in `dist/` |
| `npm run check` | Run unit tests followed by the production build |

Open the local URL printed by Vite, usually `http://localhost:5173`. The current unit tests cover route metadata, theme-preference helpers, startup coordination, and the Canvas 2D renderer adapter with mocked canvas contexts; they do not test the rendered UI in a real browser. The current shell is a UI foundation only. The main browser UI is being shaped as a mobile OS-style host experience rather than a conventional website: full-screen status area, a premium glass clock/date using a dotted display typeface, glass app icons, a darker glass bottom dock with a brighter selected destination, gesture indicator, and a slide-out settings surface. Status/Wi-Fi/battery indicators are visual placeholders rather than native device readings. Some icons are placeholders and the App Library, Recent Apps, and Settings destinations remain foundation screens. The Sakura startup preview now uses a staged, procedural Sakura tree: separate structural parts build the tree: surface roots flare from the ground, a thicker irregular trunk curves through the center, crown leaders split upward, and primary boughs sweep outward and upward at varied angles before dividing into secondary branches and fine twigs. The blossom canopy is being shaped toward a fuller, rounded and intentionally uneven mature-tree silhouette, with larger clusters distributed across the branch tips before individual petals drift down. Growth timing is smooth, but the latest user visual review still found the tree silhouette too artificial and umbrella-like; further visual refinement is planned. A matching Canvas 2D renderer remains as a WebGL fallback, and reduced-motion mode renders the completed tree as a still scene. Browser preview initialization remains a placeholder; real host bootstrap, Capacitor/Android packaging, runtime, app registry, platform services, and production mini-apps are not implemented yet. Three.js is a runtime dependency, so run `npm install` after syncing this update. The startup camera framing and eased movement were also refined; the Three.js build is split into separate vendor chunks. Android packaging will follow the documented Capacitor toolchain validation.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the repository owner; do not assume the code is available for reuse or redistribution.

---

**SharpOS** — one host, a growing ecosystem of mini-apps.


### Latest Sakura startup scene

The startup scene now uses the uploaded Three.js renderer in `src/startup/sakura-startup.js`. It builds procedural surface roots and recursive branches, reveals a textured trunk and limbs, opens a dense five-petal blossom canopy, then animates drifting and settled petals over a dark ground scene with restrained camera movement and bloom. The sequence is finite (about 18 seconds) and reports four stages through `onStage`: Roots, Bark, Blossom, and Petals. The scene exposes `start()`, `replay()`, `seek(seconds)`, `stop()`, and `dispose()`; the host adapter connects completion to the startup coordinator and updates the startup copy as stages change. The existing Canvas 2D renderer remains the WebGL fallback. Reduced-motion mode renders the completed scene immediately. The renderer's visual quality, shader compilation and performance still need real-browser verification; the current quality argument is retained by the host adapter but the uploaded scene has one authored particle profile.


### Home dashboard visual refresh

The Home browser preview has been recomposed around a compact SharpOS identity header, a large live clock/date hero with subtle orbital Sakura detailing, a branded Sakura atmosphere card, and a Quick access app grid. The visual direction takes broad inspiration from Nothing OS's typographic restraint and monochrome discipline, Pixel's glanceable hierarchy, and iOS's spacing/material layering without reproducing their interfaces. The Home shortcuts still route only to the existing foundation screens; Files remains unavailable. This is a visual refinement, not a completed customizable dashboard or native Android launcher. Browser visual review across desktop, narrow, short-height and light-theme viewports is still required.


### Home launcher redesign v2

The prior Home composition (two stacked promotional cards, repeated branding and a labeled quick-access section) was removed after screenshot review. The replacement is a wallpaper-led launcher: a simple live clock/date, subtle Sakura-inspired background artwork and a compact app shortcut row. Existing bottom navigation remains the primary destination switcher. Files stays disabled because its feature is not implemented. This is still a browser preview; visual spacing must be checked at short and tall viewports before acceptance.


### Sakura-inspired Home composition

Following the user's visual reference, Home now uses a floral Sakura canopy across the upper area, a large live clock/date, two compact widget-style panels (Focus is explicitly marked coming soon; Sakura theme links to Settings), a two-row app icon grid, page indicators and a softer glass dock. Only implemented destinations are interactive; Files, Notes, Calendar, Gallery, Wallet and Focus are visibly unavailable placeholders. The layout intentionally leaves breathing room rather than filling the viewport. Browser visual and viewport verification remain pending.


### Home visual refinement

The Sakura-inspired launcher composition has received a visual polish pass based on the user's reference screenshot: a more natural layered branch silhouette, less uniform blossom placement, more consistent widget spacing, a shared outline-icon treatment for the app grid, and a subtle active-dock outline. The layout proportions and breathing room remain intentionally close to the reference. Placeholder apps remain disabled; no new app functionality or native status data is implied.


### App Library foundation

The Product UI branch now includes the first App Library surface: responsive grid/list presentation, category filters, and search across the documented first-party preview catalog. Catalog entries are explicitly marked **Planned** and are not launchable; the App Registry, Mini-App Manager, lifecycle integration, app-management actions, and live usage/install metadata remain future integration work. No local package importer or third-party app installation is introduced.
