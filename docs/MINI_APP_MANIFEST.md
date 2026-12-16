# Mini-App Manifest (Draft)

This is a proposed manifest contract for first-party SharpOS mini-apps. It is documentation only; no parser or runtime has been implemented.

## Draft example

```json
{
  "id": "com.sharpos.notes",
  "name": "Notes",
  "version": "0.1.0",
  "description": "A simple notes mini-app.",
  "entry": "index.js",
  "icon": "assets/icon.svg",
  "capabilities": ["storage.local"]
}
```

## Field meanings

| Field | Required | Meaning |
| --- | --- | --- |
| id | Yes | Stable unique identifier |
| name | Yes | Display name |
| version | Yes | Mini-app version |
| description | Yes | Short purpose |
| entry | Yes | Entry module within the bundled mini-app |
| icon | Yes | Local asset reference |
| capabilities | Yes | Explicit list of host capabilities requested |

## Validation rules

- IDs must be unique and follow a documented reverse-domain-style convention.
- Entry and icon paths must resolve within the mini-app's registered bundle.
- Unknown capabilities must be rejected, not silently granted.
- Metadata must be validated before a mini-app is registered.
- The schema and versioning rules must be finalized before implementation.
