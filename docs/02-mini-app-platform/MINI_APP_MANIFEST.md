# Mini-App Manifest Specification

**Status:** Foundation specification — proposed version 1.0  
**Scope:** Bundled first-party mini-apps for SharpOS v1; future package-import compatibility is documented separately.

This document defines the metadata SharpOS uses to identify and register a mini-app. In v1, manifests describe bundled first-party mini-apps only. Local package importing/installation and Marketplace distribution are out of scope. The manifest validator and host-owned built-in registry have internal foundations with unit tests on `core-platform`; the lifecycle manager also has an internal foundation. They are not yet wired into production bootstrap, and no production bundle loader or end-to-end mini-app runtime integration exists.

## 1. What a manifest represents

A manifest is a small JSON file named `sharpos.app.json` placed at the root of a mini-app's directory or package. It describes the mini-app to the SharpOS host.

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

## 6. Future package format: .sapp (outside v1)

The **`.sapp`** extension is reserved as a proposed future format for imported SharpOS App Packages. It is not accepted or installable in v1. If local package installation is approved for a later release, a `.sapp` file is intended to be a ZIP archive with a defined SharpOS package structure; it is not a custom compression or encryption format.

Example package layout:

```text
notes.sapp
├── sharpos.app.json
├── index.js
├── style.css
└── assets/
    └── icon.svg
```

Package rules:

- Exactly one root-level `sharpos.app.json` manifest is required.
- The manifest entry and icon paths must resolve within the package.
- Package paths must use normalized relative paths.
- Reject absolute paths, parent-directory traversal, duplicate/conflicting paths, and unsafe archive entries.
- Do not execute scripts during import or validation.
- Inspect and validate package metadata before making the mini-app available.
- Enforce reasonable compressed-size, expanded-size, file-count, and nesting limits to reduce resource-exhaustion risk.
- Imported mini-apps remain untrusted; package validation is not proof that their code is safe.

Local `.sapp` importing, online repository installation, and direct `.zip` imports are all deferred beyond v1. The archive rules above are forward-looking security requirements, not an implemented or enabled importer.

## 7. Registration validation

Before registration, the host must:

1. Inspect the archive safely without executing package code.
2. Parse the root manifest as JSON and reject malformed input.
3. Confirm that `manifestVersion` is supported.
4. Check all required fields and their types.
5. Validate the mini-app ID and version format.
6. Reject duplicate IDs.
7. Confirm that entry and icon paths stay inside the mini-app bundle and resolve to allowed local assets.
8. Reject unknown or malformed capability names.
9. Record the mini-app as unavailable if validation fails; do not launch it.

Validation does not by itself create a strong security sandbox. The runtime and host-service design must enforce capability boundaries separately.

## 8. Deliberately deferred fields

The manifest must support declared, versioned dependency metadata, compatibility requirements, resource requirements, and developer/publisher identity. The host validates declarations; it does not download arbitrary dependencies or execute remote scripts.

Remote download URLs, arbitrary script URLs, native permission declarations, background execution settings, and inter-mini-app communication declarations remain excluded from the initial manifest. Dependencies are declarations to validate, not permission to perform arbitrary installation or network access.

## 9. Compatibility and evolution

- The host must reject an unsupported `manifestVersion` with a clear diagnostic.
- New optional fields may be added only with documented defaults and compatibility rules.
- Changes that alter the meaning of existing fields require a new manifest version.
- Mini-app version and manifest version must never be treated as interchangeable.

## 10. Release scope and implementation status

SharpOS v1 registers bundled built-in mini-apps only. It does not provide user-facing local package import, `.sapp` installation, or Marketplace distribution. A future package importer would need to implement the archive-inspection and validation requirements in §6–7 before packages could be installed.

Manifest validation and an internal built-in registry foundation are implemented on `core-platform`. The registry accepts host-supplied bundled definitions, validates each manifest against a host-owned bundle file inventory, rejects duplicate IDs, and records only capabilities explicitly granted by host policy. It does not load or execute entry modules. No archive inspector, package importer, production bundle loader, or end-to-end mini-app runtime integration is implemented.

## 11. Confirmed manifest completeness requirements

The manifest contract must cover unique app identity, display name, app version, developer/publisher metadata, manifest version, entry points, requested permissions/capabilities, declared versioned dependencies, host/API compatibility, assets, and resource requirements. Exact field names, types, bounds, and required/optional status must be specified in the schema before implementation. The host validates the complete manifest and referenced local assets before registration. v1 registers bundled built-in apps; future Marketplace packages use the same validation pipeline. Manifest declarations do not grant capabilities and do not create a hardened runtime sandbox.

## 12. Persistent data schema and migration declarations

The app's semantic version does not identify the schema of its persistent user data. A manifest may therefore include an optional `data` object:

```json
{
  "data": {
    "schemaVersion": 2,
    "migrations": [
      {
        "fromVersion": 1,
        "toVersion": 2,
        "entry": "migrations/1-to-2.js"
      }
    ]
  }
}
```

Contract:

- `schemaVersion` is a non-negative integer identifying the target persistent-data schema for this app version. If the optional `data` object is omitted, the manifest is treated as schema version `0` with no declared migration routine. The host stores the currently committed schema version in host-owned metadata, not in a mini-app-controlled key.
- Each migration record declares one exact `fromVersion`, one `toVersion`, and a bundle-relative `entry` path to the migration routine.
- A migration must move forward from its declared source to its declared target. The host selects only a direct migration matching the installed schema version and the incoming target schema version; it does not infer or automatically chain migrations.
- Duplicate, ambiguous, unsupported, downgrade, missing, or mismatched migration declarations are rejected. If no exact safe migration exists, the update is deferred without changing the installed package or live data.
- Migration entry paths use the same normalized bundle-relative path rules as `entry` and `icon`. The host validates the path and bundle before any routine is executed.
- Migration routines are trusted bundled first-party code in v1. They execute only through the host-controlled migration interface, with read access to a source snapshot and write access to a separate staging namespace for the same app. They receive no raw filesystem/database access, unrestricted native bridge, or cross-app access.
- The host enforces resource limits, validates staged output, and commits the new data schema version only as part of a successful package/data update transaction.
- A manifest declaration is not proof that a migration is safe. Third-party migration code requires a separate threat model and execution-boundary review before Marketplace support.

This is a proposed manifest contract. Exact JSON Schema, numeric bounds, and implementation details must be finalized alongside the storage service before runtime implementation. See [STORAGE.md](./STORAGE.md) for backup, transaction, verification, and recovery requirements.

---

## 13. Dashboard widget declarations

A manifest may include an optional `widgets` array for dashboard widget types provided by the mini-app. The host validates every declaration before making that widget type available. V1 providers are bundled first-party mini-apps only.

Each declaration must describe a stable provider-local widget ID, display metadata, provider entry reference, minimum/maximum/default dimensions, configuration schema/defaults, refresh class, requested widget capabilities/data sources, and declared action IDs with input schemas. The authoritative provider identity is the app ID validated by the host; a widget declaration cannot nominate another provider.

Widget declarations do not grant permissions. Widget capabilities are requested and granted independently from the parent mini-app's general capabilities. A widget cannot inherit every parent-app grant. Unknown widget capabilities, unsupported refresh classes, duplicate IDs, invalid schemas, and out-of-bounds dimensions are rejected. Invalid widget declarations should make only the affected widget unavailable where the manifest remains structurally valid.

The exact field names, JSON Schema dialect, numeric bounds, and provider entry interface must be finalized with the Widget API contract in [DASHBOARD_WIDGETS.md](./DASHBOARD_WIDGETS.md). Widget code returns validated data snapshots; it does not supply executable markup or arbitrary navigation.
