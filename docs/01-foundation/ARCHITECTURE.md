# SharpOS Architecture

## 1. Product definition

SharpOS is an **Android-first, modular application platform**. It is one installable Android host application that provides a self-contained environment for independently developed mini-applications.

A mini-app is a feature packaged and presented as an individual application inside SharpOS. It is not necessarily a separate Android APK or Android process.

SharpOS is not an Android launcher, a replacement operating system, or a conventional hosted website.

## 2. Platform layers

### Host application
The installable Android application. It owns startup, the overall environment, navigation, application lifecycle coordination, and access to native capabilities.

### Core runtime
Responsible for bootstrapping the host, maintaining platform state, coordinating lifecycle events, and providing stable interfaces to other layers.

### Mini-App Manager
Responsible for discovering registered mini-apps, validating their metadata, opening and closing them, tracking their state, and coordinating lifecycle transitions.

### Mini-App Runtime
Provides the controlled environment in which a mini-app's interface and logic execute. The initial implementation should favor bundled, trusted mini-app code rather than arbitrary remote code.

### App Registry
Contains the identity and metadata for mini-apps: ID, display name, version, entry point, icon reference, description, and declared capabilities.

### Shared Services
Host-controlled APIs for approved common capabilities such as settings, storage, notifications, navigation, and device integration. Services expose documented interfaces rather than internal implementation details.

### UI System
Reusable components, design tokens, themes, and interaction patterns shared across the host and mini-apps.

## 3. Mini-app model and distribution

SharpOS v1 supports two mini-app sources:

- **Built-in mini-apps:** first-party mini-apps shipped inside the SharpOS host application.
- **Imported mini-apps:** packages selected by the user from local Android storage.

Both sources must use the same manifest contract, registry rules, lifecycle model, Host API, and capability enforcement. Imported code is untrusted until validated and must never receive capabilities merely because it was imported.

The initial package extension is **`.sapp` (SharpOS App Package)**. It is a ZIP-based archive with a defined internal structure, not a newly invented compression format. A package contains a root `sharpos.app.json` manifest and its local entry point and assets. The importer must validate archive contents, paths, manifest, compatibility, and requested capabilities before installation. Direct `.zip` import and an online repository are future compatibility/distribution options, not v1 requirements.

## 4. Mini-app execution and multitasking

SharpOS uses a hybrid foreground/lifecycle model:

- Only one mini-app owns the active foreground UI at a time.
- Switching away pauses the previous mini-app and preserves restorable state where possible.
- Returning to a paused mini-app resumes it when its state and resources remain available.
- Specific, explicitly approved host-managed background services may continue under defined policy.
- Android process death, memory pressure, battery policy, and OS lifecycle decisions take priority. A mini-app must tolerate being stopped and restored rather than assuming it remains resident.

Background execution is not a general permission for arbitrary mini-app JavaScript to run indefinitely.

## 5. Host navigation model

The landing screen is a **Home Dashboard**, with a separate **App Library**.

The initial host navigation areas are:

- **Home:** dashboard, search, recent apps, and selected/favourite apps.
- **App Library:** browse and search all installed mini-apps.
- **Recent Apps:** reopen recently used mini-apps where state can be restored.
- **Settings:** platform preferences, imported apps, permissions, and app management.

This is the approved information architecture; visual styling, exact layout, and design tokens remain subject to the design-system approval process.

## 6. Initial technology direction

- HTML5 for structure.
- CSS3 for styling and responsive layouts.
- Vanilla JavaScript with ES modules for host and mini-app logic.
- Vite for development and bundling.
- Capacitor for the Android application shell and native plugin bridge.
- Android Studio / Android SDK / Gradle for native Android builds.

The initial target is Android. Cross-platform support is a possible future direction, not an initial requirement.

## 7. Suggested source boundaries

- `src/core/`: bootstrap, host state, lifecycle coordination.
- `src/runtime/`: mini-app execution and lifecycle environment.
- `src/manager/`: discovery, validation, launch, close, and registry coordination.
- `src/registry/`: manifest loading and app metadata.
- `src/apps/`: first-party mini-app implementations.
- `src/services/`: host-controlled shared services.
- `src/components/`: reusable UI components.
- `src/styles/`: design tokens, themes, and global styles.
- `src/utils/`: small shared helpers.
- `src/platform/`: Capacitor and Android-specific adapters.

This is a proposed logical structure; exact files will be chosen when implementation begins.

## 8. Architectural principles

1. Keep the host and mini-app responsibilities separate.
2. Keep mini-apps loosely coupled and isolated by interface.
3. Treat host APIs as contracts; do not expose internal objects unnecessarily.
4. Route native device access through explicit services and permissions.
5. Prefer small, understandable dependencies.
6. Keep the core stable while allowing the mini-app collection to grow.
7. Test host/runtime behavior independently from individual mini-apps.
8. Treat imported packages as untrusted input and validate them before registration.
9. Do not claim strong isolation for mini-apps sharing one WebView or JavaScript runtime.

## 9. Current status

Documentation and directory planning only. The runtime, manager, registry, package importer, navigation UI, and mini-apps are not implemented yet.
