# SharpOS

> An Android-first platform for running independently developed mini-applications inside one host application.

**SharpOS** is a modular Android application platform. It provides a self-contained environment in which mini-applications created specifically for SharpOS can run and behave like individual apps within the SharpOS ecosystem.

A SharpOS mini-app is not necessarily a separate Android APK. It is an independently organized feature with its own interface and functionality, hosted by the SharpOS application and using approved shared platform services.

## Project status

🚧 **Platform-foundation stage — core runtime and security primitives are under active development; production integration and the user-facing product remain incomplete.**

The repository contains the Vite/Vanilla JavaScript scaffold, Node built-in unit tests, and CI workflows. Internal foundations now include a mini-app runtime manager, built-in mini-app registry, host lifecycle coordinator, route catalogue/navigation coordinator, service registry, capability authority, branded UI adapter, and a request/response Host API gateway. The gateway validates host-issued caller identity, capability grants, request/result data, payload sizes, and per-app/per-service request windows. These components are internal foundations: the gateway and lifecycle/navigation services are not yet fully wired into production bootstrap or exposed as a complete public mini-app API.

CI currently passes browser tests/build and a temporary Capacitor Android debug-APK smoke build using an Android 17 prerelease SDK environment. The `core-platform` development APK is configured with the separate application ID `com.sharpos.app.dev`; the stable application ID `com.sharpos.app` remains reserved for `main`. The generated Android project is temporary; a committed native project, Android 10 compatibility validation, emulator/physical-device installation, and release packaging remain pending. A green CI smoke build is not proof of device compatibility or a hardened mini-app sandbox. See the [roadmap](docs/01-foundation/ROADMAP.md) and [testing strategy](docs/03-platform-quality/TESTING.md) for exact status.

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

The initial target is **Android**. Other platforms may be considered later; they are not part of the initial delivery target. Android 10 (API 29) and newer is the intended compatibility baseline, subject to validation; the formal minimum supported Android version is not yet finalized. The current provisional build candidate is Capacitor 9 with Android 10/API 29 as the proposed `minSdk`, and Beta API 37 for `compileSdk`/`targetSdk`; the corresponding Beta-only candidate toolchain is documented in [Android Platform](docs/03-platform-quality/ANDROID_PLATFORM.md). CI has now generated a temporary Capacitor Android project, applied the reviewed SDK/security defaults, and successfully built a debug APK with the Android 17 Beta/API 37 toolchain. This verifies the scripted smoke-build path only: the native project is not committed, the toolchain is still a provisional candidate, and Android 10 compatibility and physical-device behavior remain unverified.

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

The initial browser scaffold is now present. It uses Vite, Vanilla JavaScript ES modules, and a minimal host bootstrap boundary. It is intentionally not the finished SharpOS interface or runtime.

### Local development

Use Node.js 24 or newer (see `.nvmrc`), then run:

```bash
npm install
npm run dev
```

Run the scaffold test and production browser build with:

```bash
npm test
npm run build
```

The exact direct dependency versions are pinned in `package.json`, and `package-lock.json` records the resolved dependency tree. Use `npm ci` for reproducible clean installs. The [Core platform CI workflow](.github/workflows/ci.yml) uses Node 24, performs a lockfile-based install, runs the unit tests, and builds the browser application on pushes to `core-platform` and pull requests targeting `main`. Its Android scaffold smoke test generates a temporary Capacitor project, applies the reviewed Android defaults, and builds a debug APK using the Android 17 Beta/API 37 SDK channel. The latest run on commit `fa5e0c4` passed both CI jobs and uploaded the temporary Android project source and debug APK as workflow artifacts. The generated native project is not committed; emulator/physical-device installation, Android 10 validation, and release packaging remain pending.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the repository owner; do not assume the code is available for reuse or redistribution.

---

**SharpOS** — one host, a growing ecosystem of mini-apps.
