# SharpOS

> An Android-first host platform for running independently developed mini-applications inside one application.

SharpOS is designed as a modular Android host environment. A mini-app is an independently organized feature with its own interface and behavior, hosted by SharpOS and using approved shared platform services. Mini-apps are not necessarily separate Android APKs.

## Current project status

**The Product UI branch is a browser-first preview, not a production Android host.**

The `product-ui` branch currently includes:
- A mobile-oriented host shell, drawer, dock and browser-preview navigation.
- Sakura startup animation using Three.js, with a Canvas 2D fallback.
- Home dashboard Edit Mode with an in-memory widget/page model.
- App Library catalog, search, filters, sorting, grid/list layout and detail previews.
- Settings category previews and local Sakura/Monochrome theme selection.
- Quick Settings and Notifications presentation previews.
- A File Manager demo backed by in-memory mock data, including nested folders, breadcrumbs, file operations and a Recycle Bin.

The File Manager does not access the PC filesystem or Android storage. Quick Settings and Notifications do not read or change native device state. Most Settings entries are planned previews, not connected host services.

The separate `core-platform` branch contains host/runtime/security foundations. It has not yet been integrated with Product UI. There is no verified end-to-end Android application, committed production Android project, or Android 10 device validation from the combined branches.

## Product boundaries

- SharpOS is an Android host platform, not an Android launcher or replacement operating system.
- v1 is planned around bundled first-party mini-apps. Local `.sapp` importing and third-party Marketplace distribution are deferred.
- Mini-app capabilities and permissions must be enforced by the host.
- A shared WebView/JavaScript runtime is not a hardened sandbox for untrusted third-party code.
- Documentation describes intended contracts; implementation and tests must confirm actual behavior.

## Technology direction

| Layer | Technology |
| --- | --- |
| Interface | HTML5 |
| Styling | CSS3 |
| Application logic | Vanilla JavaScript ES modules |
| Browser build | Vite, Node.js and npm |
| Startup rendering | Three.js with Canvas 2D fallback |
| Android packaging target | Capacitor and native Android project |

Android 10 (API 29) is the intended compatibility baseline, subject to toolchain, plugin and physical-device validation. Product UI currently uses Node.js 22.12 or newer and Vite 7. Do not combine dependency baselines or lockfiles across branches without an approved integration plan.

## Development

Use Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the browser development server |
| `npm run test` | Run the Node.js unit tests |
| `npm run build` | Create a production browser bundle in `dist/` |
| `npm run check` | Run unit tests followed by the production build |

Use the PC browser for routine UI work and responsive checks. Browser success does not prove Android WebView, native permissions, SAF storage, lifecycle or device compatibility. After syncing the latest Product UI changes, run `npm run check` and manually verify the changed UI in Chrome.

## Documentation

The `docs/` directory contains the platform specifications and development guidance.

### Foundation
- [Architecture](docs/01-foundation/ARCHITECTURE.md)
- [Modules](docs/01-foundation/MODULES.md)
- [Roadmap](docs/01-foundation/ROADMAP.md)
- [Development Rules](docs/01-foundation/DEVELOPMENT_RULES.md)

### Mini-app platform
- [Mini-App Manifest](docs/02-mini-app-platform/MINI_APP_MANIFEST.md)
- [Host API](docs/02-mini-app-platform/HOST_API.md)
- [Runtime](docs/02-mini-app-platform/RUNTIME.md)
- [Lifecycle](docs/02-mini-app-platform/LIFECYCLE.md)
- [Storage](docs/02-mini-app-platform/STORAGE.md)
- [Permissions](docs/02-mini-app-platform/PERMISSIONS.md)
- [File Manager](docs/02-mini-app-platform/FILE_MANAGER.md)

### Platform quality
- [Security](docs/03-platform-quality/SECURITY.md)
- [Android Platform](docs/03-platform-quality/ANDROID_PLATFORM.md)
- [Design System](docs/03-platform-quality/DESIGN_SYSTEM.md)
- [Testing](docs/03-platform-quality/TESTING.md)
- [Branch Integration](docs/03-platform-quality/BRANCH_INTEGRATION.md)
- [Release](docs/03-platform-quality/RELEASE.md)

## License

No license has been selected. Until a license is added, all rights are reserved by the repository owner.

---

**SharpOS** — one host, a growing ecosystem of mini-apps.
