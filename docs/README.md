# SharpOS Documentation

The documentation is grouped by responsibility so the platform foundation, mini-app contracts, and implementation quality guidance are easy to navigate.

## 1. Foundation
Product definition, architecture, repository conventions, and project direction.

- [Architecture](01-foundation/ARCHITECTURE.md)
- [Modules](01-foundation/MODULES.md)
- [Roadmap](01-foundation/ROADMAP.md)
- [Development Rules](01-foundation/DEVELOPMENT_RULES.md)

## 2. Mini-App Platform
The contracts that define how mini-apps are described, executed, managed, and granted access to host services.

- [Mini-App Manifest](02-mini-app-platform/MINI_APP_MANIFEST.md)
- [Host API](02-mini-app-platform/HOST_API.md)
- [Runtime](02-mini-app-platform/RUNTIME.md)
- [Lifecycle](02-mini-app-platform/LIFECYCLE.md)
- [Storage](02-mini-app-platform/STORAGE.md)
- [Permissions & Capabilities](02-mini-app-platform/PERMISSIONS.md)

## 3. Platform & Quality
Android-specific planning, security, design, testing, and release guidance.

- [Security](03-platform-quality/SECURITY.md)
- [Android Platform](03-platform-quality/ANDROID_PLATFORM.md)
- [Android Development APKs](03-platform-quality/ANDROID_DEV_BUILDS.md)
- [Branch Integration](03-platform-quality/BRANCH_INTEGRATION.md)
- [Product UI Integration Plan](03-platform-quality/PRODUCT_UI_INTEGRATION_PLAN.md)
- [Design System](03-platform-quality/DESIGN_SYSTEM.md)
- [Testing](03-platform-quality/TESTING.md)
- [Release Process](03-platform-quality/RELEASE.md)

## Project status

SharpOS is in the platform-foundation stage. The repository contains working internal runtime, registry, navigation, capability, and Host API gateway foundations with unit tests, plus a browser scaffold and CI. These are not yet composed into the complete production host or user-facing mini-app experience. CI builds a temporary Android debug APK smoke-test artifact. A separate persistent-signing development APK workflow is configured for `core-platform` pushes, using the development-only application ID `com.sharpos.app.dev`, and waits for the owner-managed `SHARPOS_DEBUG_KEYSTORE_BASE64` secret. The stable application ID `com.sharpos.app` remains reserved for releases from `main`; no stable-signed APK has been produced yet. A committed native project, Android 10/device validation, release signing, and distributable release remain pending.

## Development history

- [Daily update log](logs/updates.md) — chronological implementation progress, fixes, verification evidence, and pending work.

## Additional platform contracts

- [Dashboard Widgets](02-mini-app-platform/DASHBOARD_WIDGETS.md)
- [Navigation](02-mini-app-platform/NAVIGATION.md)
- [Host Composition](03-platform-quality/HOST_COMPOSITION.md)
