# Mini-App Runtime Contract (Draft)

## Purpose

Describe the responsibilities of the SharpOS mini-app runtime before implementation.

## Responsibilities

- Receive a validated mini-app definition from the registry.
- Ask the Mini-App Manager to open and close mini-apps.
- Provide a documented host context to the mini-app entry point.
- Track lifecycle and active state.
- Coordinate cleanup when a mini-app closes.
- Keep host services behind explicit interfaces.

## Non-goals

- It is not an Android process manager.
- It does not run arbitrary APKs.
- It does not imply that mini-apps are strongly sandboxed from one another.
- It does not execute untrusted remote JavaScript.

## Draft lifecycle

`discovered → validated → registered → opened → active → closing → closed`

A failed validation or initialization must prevent the mini-app from becoming active and should produce a useful diagnostic.

## Host context

The runtime may eventually provide a restricted context containing:
- Mini-app identity and version.
- Lifecycle callbacks.
- Approved service interfaces.
- Navigation requests through the host.
- Logging and diagnostics interfaces.

Exact API names and signatures are intentionally deferred until the first runtime prototype.

## Current status

Design draft only. No runtime code exists yet.
