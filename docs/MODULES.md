# SharpOS Mini-App Registry

## Purpose

This document defines how features are represented as mini-applications inside the SharpOS host.

## What counts as a mini-app?

A mini-app is a self-contained feature that has its own identity, interface, logic, and lifecycle while running inside SharpOS. It is generally part of the SharpOS application bundle, not a separate Android APK.

Examples of possible first-party mini-apps include Notes, Calculator, File Manager, and System Monitor. These are examples only; none is implemented or approved as a release commitment.

## Required mini-app information

Every mini-app must define:
- **ID:** stable, unique, machine-readable identifier.
- **Name:** user-facing display name.
- **Version:** mini-app version.
- **Description:** concise purpose.
- **Entry point:** host-known module entry.
- **Icon:** local icon or registered asset reference.
- **Capabilities:** explicitly declared host services it needs.

## Lifecycle

The host should support a predictable lifecycle, initially along these lines:
1. Discover and validate the mini-app definition.
2. Register it with the App Registry.
3. Open it through the Mini-App Manager.
4. Initialize its entry point and provide approved host APIs.
5. Track active state and handle host navigation.
6. Close it and release resources cleanly.

Exact lifecycle events and API signatures will be specified before runtime implementation.

## Boundaries

- A mini-app must not directly access another mini-app's private state.
- Shared functionality belongs in host services or reusable components.
- Native Android capabilities must be requested through explicit host APIs.
- Mini-apps must not receive unrestricted access to the host runtime.
- Do not load arbitrary downloaded JavaScript as trusted mini-app code.
- The host validates manifests before registration.

## Registry status

No mini-apps have been implemented yet. Add entries here when a mini-app's purpose and contract have been agreed.
