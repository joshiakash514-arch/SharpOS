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

## 3. Mini-app model

Each mini-app should have:
- A stable unique ID.
- A manifest describing its metadata and entry point.
- A clearly defined startup and shutdown lifecycle.
- Its own UI and feature logic.
- A declared list of required host capabilities.
- A documented interface for any communication with the host.
- Tests and security notes appropriate to its behavior.

Mini-apps must not directly modify another mini-app's private state. Cross-app communication, if introduced, must use explicit host-mediated APIs.

## 4. Initial technology direction

- HTML5 for structure.
- CSS3 for styling and responsive layouts.
- Vanilla JavaScript with ES modules for host and mini-app logic.
- Vite for development and bundling.
- Capacitor for the Android application shell and native plugin bridge.
- Android Studio / Android SDK / Gradle for native Android builds.

The initial target is Android. Cross-platform support is a possible future direction, not an initial requirement.

## 5. Suggested source boundaries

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

## 6. Architectural principles

1. Keep the host and mini-app responsibilities separate.
2. Keep mini-apps loosely coupled and isolated by interface.
3. Treat host APIs as contracts; do not expose internal objects unnecessarily.
4. Route native device access through explicit services and permissions.
5. Prefer small, understandable dependencies.
6. Keep the core stable while allowing the mini-app collection to grow.
7. Test host/runtime behavior independently from individual mini-apps.

## 7. Current status

Documentation and directory planning only. The runtime, manager, registry, and mini-apps are not implemented yet.
