# SharpOS

> An Android-first platform for running independently developed mini-applications inside one host application.

**SharpOS** is a modular Android application platform. It provides a self-contained environment in which mini-applications created specifically for SharpOS can run and behave like individual apps within the SharpOS ecosystem.

A SharpOS mini-app is not necessarily a separate Android APK. It is an independently organized feature with its own interface and functionality, hosted by the SharpOS application and using approved shared platform services.

## Project status

🚧 **Foundation stage — architecture and project structure are being established.**

This repository is under active planning. Items described as goals are not claims that functionality has already been implemented.

## What SharpOS is — and is not

- **It is:** an Android application platform with a host environment, mini-app runtime, application registry, and shared services.
- **It is not:** an Android launcher, a replacement operating system, or simply a website.
- **It is not:** a collection of unrelated full Android APKs. Its mini-apps are designed to run inside the SharpOS environment.

## Core concepts

| Concept | Responsibility |
| --- | --- |
| SharpOS Host | The installable Android application and its overall environment |
| Core Runtime | Startup, lifecycle, navigation, and coordination |
| Mini-App Manager | Discovers, validates, opens, closes, and tracks mini-apps |
| Mini-App Runtime | Provides the controlled execution environment for mini-apps |
| App Registry | Stores mini-app identity, metadata, entry points, and versions |
| Shared Services | Approved capabilities such as storage, settings, and notifications |
| UI System | Reusable components, design tokens, and consistent interaction patterns |

## Technology direction

| Layer | Technology | Purpose |
| --- | --- | --- |
| Interface | HTML | Mini-app and host structure |
| Styling | CSS | Layout, themes, animation, and responsive design |
| Application logic | Vanilla JavaScript ES modules | Runtime, host, services, and mini-app behavior |
| Build tooling | Vite + Node.js/npm | Development server and production bundling |
| Android packaging | Capacitor + Android native project | Installable Android application |
| Native integration | Capacitor plugins / native Android code when required | Explicit access to supported device capabilities |

The initial target is **Android**. Other platforms may be considered later; they are not part of the initial delivery target.

## Architecture principles

1. Mini-apps run inside SharpOS; they are not automatically separate APKs.
2. Mini-apps use documented host APIs instead of reaching into each other's internals.
3. Shared services are controlled by the host and expose limited interfaces.
4. Each mini-app has declared metadata, an entry point, and a lifecycle.
5. Mini-app permissions and native capabilities are explicit and restricted.
6. The host must not execute arbitrary downloaded JavaScript as trusted code.
7. Keep the core small so new mini-apps can be added without rewriting the platform.

## Planned direction

- [ ] Complete architecture and mini-app contract documentation.
- [ ] Establish the host application structure.
- [ ] Define the mini-app manifest and registry format.
- [ ] Design the mini-app lifecycle and host API boundaries.
- [ ] Build the initial host shell and runtime.
- [ ] Add mini-apps incrementally.
- [ ] Verify installation and behavior on Android devices.

## Development

Build and run instructions will be added after the foundation and tooling decisions are finalized. The intended workflow uses HTML, CSS, and JavaScript for the platform interface, then packages the result as an Android application through Capacitor.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the repository owner; do not assume the code is available for reuse or redistribution.

---

**SharpOS** — one host, a growing ecosystem of mini-apps.
