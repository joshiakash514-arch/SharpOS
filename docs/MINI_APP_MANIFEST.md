# Mini-App Manifest Specification

**Status:** Foundation specification — proposed version 1.0  
**Scope:** First-party mini-apps bundled with the SharpOS Android host.

This document defines the metadata SharpOS uses to identify and register a mini-app. It defines a contract only; the manifest parser, registry, and runtime have not yet been implemented.

## 1. What a manifest represents

A manifest is a small JSON file named `sharpos.app.json` placed at the root of a mini-app's directory. It describes the mini-app to the SharpOS host.

A mini-app is a feature that runs inside SharpOS. It is not automatically a separate Android APK.

## 2. Version 1 manifest example

```json
{
  "manifestVersion": 1,
  "id": "com.sharpos.notes",
  "name": "Notes",
  "version": "1.0.0",
  "description": "Create and manage personal notes.",
  "entry": "index.js",
  "icon": "assets/icon.svg",
  "capabilities": [
    "storage.local"
  ]
}
```

## 3. Field reference

| Field | Required | Type | Purpose |
| --- | --- | --- | --- |
| `manifestVersion` | Yes | Integer | Version of this manifest contract; initially `1` |
| `id` | Yes | String | Stable, globally unique mini-app identifier |
| `name` | Yes | String | Human-readable display name |
| `version` | Yes | String | Mini-app version using semantic versioning |
| `description` | Yes | String | Short explanation of the mini-app |
| `entry` | Yes | String | Relative path to the mini-app entry module |
| `icon` | Yes | String | Relative path to the mini-app icon asset |
| `capabilities` | Yes | Array of strings | Host capabilities requested by the mini-app; use an empty array when none are needed |

All paths are relative to the mini-app's own directory. Absolute paths, URL schemes, and path traversal outside that directory are invalid.

## 4. Identifier and version rules

- IDs use a reverse-domain-style format, such as `com.sharpos.notes`.
- IDs must be unique across the SharpOS registry.
- IDs are stable: renaming a mini-app must not silently change its ID.
- Names must be non-empty and suitable for display.
- Versions follow `MAJOR.MINOR.PATCH` semantic versioning.
- The manifest version is separate from the mini-app version.

## 5. Capabilities

Capabilities are requests, not automatic grants. The host decides whether a requested capability is recognized and available.

Initial capability namespace proposals:

| Capability | Intended access |
| --- | --- |
| `storage.local` | Mini-app-scoped persistent data |
| `notifications.show` | Request a host-managed notification |
| `theme.read` | Read approved theme information |
| `navigation.open` | Request navigation through the host |

This is a proposed initial vocabulary, not a statement that these services already exist. A mini-app must not gain access merely by inventing a capability string.

## 6. Registration validation

Before registration, the host must:

1. Parse the manifest as JSON and reject malformed input.
2. Confirm that `manifestVersion` is supported.
3. Check all required fields and their types.
4. Validate the mini-app ID and version format.
5. Reject duplicate IDs.
6. Confirm that entry and icon paths stay inside the mini-app bundle and resolve to allowed local assets.
7. Reject unknown or malformed capability names.
8. Record the mini-app as unavailable if validation fails; do not launch it.

Validation does not by itself create a strong security sandbox. The runtime and host-service design must enforce capability boundaries separately.

## 7. Deliberately deferred fields

The first manifest version will not include remote download URLs, arbitrary script URLs, native permission declarations, dependency installation, background execution settings, or inter-mini-app communication declarations.

These require separate security and lifecycle decisions and must not be added casually to the manifest.

## 8. Compatibility and evolution

- The host must reject an unsupported `manifestVersion` with a clear diagnostic.
- New optional fields may be added only with documented defaults and compatibility rules.
- Changes that alter the meaning of existing fields require a new manifest version.
- Mini-app version and manifest version must never be treated as interchangeable.

## 9. Current implementation status

Specification only. No manifest parser, validator, registry, capability broker, or mini-app runtime has been implemented yet.
