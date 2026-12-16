# SharpOS Roadmap

This roadmap describes intended work, not completed product functionality. SharpOS is an Android-first host platform for mini-applications, not a launcher or replacement operating system.

## Phase 0 — Product and architecture foundation

- [x] Define the product as one installable Android host application for mini-apps.
- [x] Establish repository structure and initial source boundaries.
- [x] Document architecture and module responsibilities.
- [x] Define the mini-app manifest proposal.
- [x] Define the Host API proposal.
- [x] Define mini-app lifecycle and state management.
- [x] Define app-scoped storage.
- [x] Define capability and permission management.
- [x] Define runtime responsibilities and security limitations.
- [x] Define Android platform planning and compatibility approach.
- [x] Define design-system principles.
- [x] Define testing and release strategies.
- [x] Choose built-in mini-apps only for v1; no local `.sapp` sideloading.
- [x] Defer third-party `.sapp` distribution to a future curated SharpOS Marketplace.
- [x] Choose ZIP-based `.sapp` package extension for v1.
- [x] Choose hybrid foreground/background lifecycle policy.
- [x] Choose hybrid capability and Android permission flow.
- [x] Choose Home Dashboard with separate App Library, Recent Apps, and Settings.
- [x] Choose confirm-and-backup mini-app update behavior.
- [x] Set Sakura animation as the startup/loading experience before Home, based on the supplied reference and designed to be replaceable later.
- [x] Choose synchronized Sakura animation and platform initialization, transitioning only after both complete.
- [x] Choose automatic support for both lightweight 2D and static Sakura rendering fallbacks.
- [x] Require user customization of Sakura background, foreground, blossom/petal colors, effects, and performance preferences.
- [x] Require platform-wide appearance customization through centralized themes, colors, backgrounds, typography, component styling, layout options, and motion preferences.
- [x] Require multiple named, user-created themes with save, edit, duplicate, switch, delete, persistence, and preview behavior.
- [ ] Review documentation for consistency and approve remaining open decisions.
- [ ] Finalize Android toolchain and minimum supported API level.
- [ ] Approve brand identity and concrete design tokens.
- [ ] Finalize the Appearance/Personalization settings, supported customization ranges, starter presets, and theme manager UX.
- [ ] Review Sakura animation performance and fallback requirements on target Android hardware.
- [ ] Finalize Sakura customization controls, defaults, persistence, and accessible ranges.

## Phase 1 — Host application skeleton

- [ ] Initialize Vite and JavaScript ES modules.
- [ ] Add the HTML, CSS, and JavaScript entry points.
- [ ] Configure the Capacitor Android project.
- [ ] Pin and document compatible build-tool versions.
- [ ] Build and install a minimal host APK on the initial Android test device.
- [ ] Add the startup/loading-screen integration point and synchronized transition to Home.
- [ ] Integrate and optimize the Sakura primary animation after compatibility and performance review.
- [ ] Add renderer selection and graceful 2D/static fallbacks.
- [ ] Add persistent Sakura appearance/performance settings and a preview/reset interface.
- [ ] Implement the platform Appearance/Personalization service, semantic theme tokens, starter presets, multiple saved user themes, preview/apply/reset, and persistent theme management.

## Phase 2 — Platform core

- [ ] Implement host bootstrap and navigation shell (Home, App Library, Recent Apps, Settings).
- [ ] Implement manifest parsing and validation.
- [ ] Define and test the `.sapp` ZIP archive format and validator for future Marketplace distribution; do not expose a local-file installer in v1.
- [ ] Design the approved-publisher program and per-version Marketplace submission/review process before Marketplace launch.
- [ ] Implement the v1 app registry and discovery rules for built-in apps.
- [ ] Implement the mini-app manager and lifecycle transitions.
- [ ] Implement the runtime context and host API.
- [ ] Implement capability enforcement and app-scoped storage.
- [ ] Implement user-confirmed mini-app updates with backup and recovery behavior.
- [ ] Add contract and integration tests.

## Phase 3 — First-party mini-apps

- [ ] Select a small initial set of mini-apps.
- [ ] Implement each mini-app against the documented contract.
- [ ] Add shared UI components only where they provide real reuse.
- [ ] Test mini-apps independently and inside the host.

## Phase 4 — Native integration and hardening

- [ ] Add only necessary Android integrations.
- [ ] Review native plugins and Android permissions.
- [ ] Test process death, memory pressure, storage limits, and lifecycle recovery.
- [ ] Review threat model and security claims against implementation.
- [ ] Harden the future Marketplace package installation pipeline against malformed archives, path traversal, oversized files, integrity failures, and resource exhaustion.
- [ ] Test update interruption, failed validation, backup restoration, and data migration behavior.
- [ ] Test Sakura rendering modes, customization persistence, and performance adaptation across supported devices.
- [ ] Test global theme consistency, accessibility safeguards, mini-app theme API behavior, and appearance persistence.

## Phase 5 — Release preparation

- [ ] Finalize application identity and versioning.
- [ ] Complete device compatibility and regression testing.
- [ ] Document signing and release procedures.
- [ ] Choose a distribution channel.
- [ ] Produce and verify a signed release artifact.

## Future scope (not required for v1)

- User-imported custom startup/loading animations, with Sakura retained as the built-in default. Prefer a validated declarative asset package; arbitrary uploaded executable code must not run in the startup renderer.
- Official curated SharpOS Marketplace for discovering, reviewing, installing, and updating third-party `.sapp` packages. Only developers approved for the SharpOS publisher program may submit packages; each package/version still requires review and technical validation. Define publisher eligibility, verification, review, appeals, suspension, delisting, and revocation policies before launch. This is the only planned user-facing source for third-party mini-app packages; arbitrary local `.sapp`/`.zip` installation is not planned.
- Direct `.zip` import compatibility, if it provides a meaningful user benefit.
- Cross-platform host support.

## Scope discipline

The Sakura loading animation and its customization are part of the intended v1 startup experience. Preserve the supplied reference as the initial visual target, but schedule implementation after the host startup path and Android performance constraints are understood.
