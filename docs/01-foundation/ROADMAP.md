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
- [x] Research and document a provisional Capacitor 9 / Android 10+ toolchain candidate; actual project pinning and build validation remain pending.
- [x] Define design-system principles.
- [x] Define testing and release strategies.
- [x] Choose built-in mini-apps only for v1; no local `.sapp` sideloading.
- [x] Defer third-party `.sapp` distribution to a future curated SharpOS Marketplace.
- [x] Reserve the ZIP-based `.sapp` package format for a future curated Marketplace; package importing/installation is not part of v1.
- [x] Choose hybrid foreground/background lifecycle policy.
- [x] Choose hybrid capability and Android permission flow.
- [x] Choose Home Dashboard with separate App Library, Recent Apps, and Settings.
- [x] Choose hybrid navigation: bottom-left floating glass-pill toggle for Home/App Library/Recent Apps, auto-hide, and side drawer opened by left-edge swipe or Home menu button.
- [x] Define modular Home Dashboard: grid-snapped flexible panels, multiple swipeable pages, Edit Mode via long-press, page management, selectable transitions, full/selective reset.
- [x] Define dashboard widgets: built-in and compatible mini-app widgets, quick actions/open-app behavior, preset/custom sizes, smart refresh, individual permissions, one instance per type, failure isolation, local backup, adaptive performance and animation settings.
- [x] Define default dashboard content: Clock, Date, Search; global search limited to installed mini-apps; favourites are separate.
- [x] Finalize App Library grid/list presentation, size/spacing/style customization, predefined categories with automatic categorization, favourites/pinned favourites, Recently Used, sorting and search.
- [x] Define App Library long-press management menu, app information access, enable/disable, removal where supported, data clearing, and permission shortcuts with destructive-action confirmation.
- [x] Define Home shortcut styles and App Library options: grid/list, predefined categories only, sorting/filtering/favourites; no user-created folders.
- [x] Define Recent Apps horizontal cards, reopen/dismiss/Clear All behavior, and best-effort state restoration.
- [x] Define wallpaper behavior: built-in and personal image sources, theme defaults, global wallpaper with per-screen overrides.
- [x] Define mandatory first-launch setup: English-only, strict guided flow, theme selection, theme-default wallpaper with customization, default dashboard, just-in-time permissions, live/final previews, interruption resume, completion screen.
- [x] Choose confirm-and-backup mini-app update behavior.
- [x] Choose smart backup retention: latest three backups per mini-app, user-protected backups, and manual deletion.
- [x] Choose validated hybrid data migration with developer-supplied routine, host validation, pre-migration backup, and user confirmation for destructive or potentially incompatible changes.
- [x] Confirm v1 built-in mini-apps: File Manager, Settings, App Library, Theme Studio, and Sakura Customizer.
- [x] Choose invitation-only admission for future Marketplace publishers.
- [x] Choose an advanced future Publisher Dashboard with submissions, version/release management, reviewer feedback, download statistics, usage analytics, and crash reports.
- [x] Set Sakura animation as the startup/loading experience before Home, based on the supplied reference and designed to be replaceable later.
- [x] Choose synchronized Sakura animation and platform initialization, transitioning only after both complete.
- [x] Choose automatic support for both lightweight 2D and static Sakura rendering fallbacks.
- [x] Require complete supported-property customization of Sakura, including background, foreground/tree, blossoms/petals, motion, effects, quality, presets, preview, persistence, and reset.
- [x] Finalize Sakura Customizer as an optional full-screen live-preview studio; users may keep Sakura unchanged, personalize it, or choose another supported loading-screen experience.
- [x] Choose editable built-in presets and multiple saved configurations with duplicate/edit/delete and version restore.
- [x] Choose live preview with saved changes applied on next startup, automatic quality plus manual override, and selectable loading-screen experiences; full/2D/static are Sakura rendering modes/fallbacks.
- [x] Choose section/full reset with confirmation and previous-configuration restore; retain Sakura as default and recovery option.
- [x] Approve Sakura as the default SharpOS visual identity: dark backgrounds, cherry-blossom pink accents, elegant lighting, and restrained effects.
- [x] Set Android 10 as the initial compatibility target, subject to toolchain/API and device validation.
- [x] Require platform-wide appearance customization through centralized themes, colors, backgrounds, typography, component styling, layout options, and motion preferences.
- [x] Require multiple named, user-created themes with save, edit, duplicate, switch, delete, persistence, and preview behavior.
- [x] Define Theme Studio full visual editor, starter-preset editing and scratch creation, multi-screen live preview, and version history/restore; defer theme-file import/export beyond v1.
- [x] Defer a curated official theme gallery to a future version; require strict validation and safe handling of imported declarative theme files.
- [x] Finalize Mini-app Architecture: modular structure, identity/metadata, host-controlled screens and lifecycle, validated permission-controlled Host API, and separate execution contexts.
- [x] Define complete manifest requirements, declared versioned dependencies, future Marketplace registration pipeline, first-use permissions, app-scoped storage/quotas, resource budgets, failure isolation, and recovery.
- [x] Define safe update confirmation/backup, versioned Host API compatibility/deprecation, and privacy-filtered app-scoped diagnostics.
- [ ] Review documentation for consistency and approve remaining open decisions.
- [ ] Validate Android 10 against the selected Capacitor version, plugins, SDK/toolchain, and test devices.
- [ ] Approve concrete design tokens, typography, and final Sakura palette values.
- [x] Finalize File Manager v1 scope: customizable grid/list, folders/favourites/tags, search and filters, batch operations, archive support, file metadata/hashes, safe previews, Recycle Bin, duplicate suggestions, reversible-operation history, and Advanced Mode.
- [x] Choose Android system document/folder picker with scoped access; defer cloud storage beyond v1.
- [x] Define File Manager security requirements for archives, previews, protected folder, external storage providers, and user-initiated transfers.
- [x] Finalize File Manager storage-access scope and permission UX: app-private plus user-selected locations via SAF, private-file management, read-only removable-storage browsing/copying, denial/revocation recovery, private-storage quotas, conflict choices, privacy-minimized diagnostics, structured errors, and capability-aware trash.
- [x] Finalize File Manager backup behavior under low storage, protected-backup retention, encryption/key handling, integrity verification, and safe restore policy.
- [x] Define migration metadata, execution constraints, verification, and recovery contract in STORAGE.md and MINI_APP_MANIFEST.md; implementation and automated recovery tests remain pending.
- [ ] Define publisher invitation/verification, package review, appeals, suspension, delisting, and revocation policies before Marketplace launch.
- [ ] Approve brand identity and concrete design tokens.
- [ ] Finalize the Appearance/Personalization settings, supported customization ranges, starter presets, and theme manager UX.
- [ ] Review Sakura animation performance and fallback requirements on target Android hardware.
- [x] Finalize Sakura Customizer controls, configuration management, preview/apply timing, rendering-quality selection, animation choices, and reset/recovery behavior.
- [ ] Validate Sakura control ranges, renderer mappings, and resource limits on target Android hardware.
- [x] Choose hybrid Settings layout: searchable category list, visual overview cards, and quick controls.
- [x] Choose comprehensive Settings search across names, descriptions, categories, and individual settings.
- [x] Choose a balanced Settings information architecture: main categories with grouped subcategories (Appearance, Apps, Permissions, Storage, Notifications, Security & Privacy, System, About).
- [x] Finalize Settings categories, subcategories, category ordering, search, overview cards, quick controls, navigation, density, and global-theme behavior.
- [x] Define Settings permissions, storage, security/privacy, notifications, reset/recovery, change history, configuration import/export, and help requirements.
- [x] Specify dashboard page/widget data models, host-owned layout persistence, local backup/restore, and reset semantics in DASHBOARD_WIDGETS.md; implementation and retention/schema finalization remain pending.
- [x] Define the restricted Widget API, widget capability/permission boundary, host-owned scheduling, and failure contract in DASHBOARD_WIDGETS.md; exact schemas, capability IDs, and measured numeric limits remain pending.
- [x] Define host navigation routes, history, Android Back behavior, drawer/gesture arbitration, and accessibility constraints in NAVIGATION.md; exact auto-hide/animation timing remains subject to UI prototype validation.
- [ ] Finalize first-launch wizard copy, validation rules, interrupted-state recovery, and preview/apply semantics.
- [ ] Validate dashboard blur, transitions, widgets, and adaptive performance on Android 10 target hardware.

## Phase 1 — Host application skeleton

- [x] Initialize Vite and JavaScript ES modules with exact Vite 8.4.4 and Capacitor 9.2.0 package pins; commit `package-lock.json` and validate clean `npm ci` in Node 24 CI.
- [x] Add the initial HTML, CSS, JavaScript entry points, minimal host bootstrap, and Node built-in unit tests; product UI and runtime services remain unimplemented.
- [ ] Commit and validate the Capacitor Android project; CI currently generates a temporary project and successfully builds a debug APK with the Android 17 prerelease SDK, but that temporary build is not the committed native project.
- [x] Pin the current browser/Android CI toolchain inputs and validate a clean lockfile install in CI; final stable Android toolchain selection and Android 10 compatibility validation remain pending.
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
- [ ] Complete production integration of the built-in app registry and discovery rules; an internal validated registry foundation exists, but no bundled app definitions/entry modules are integrated into the production host.
- [ ] Complete production integration and acceptance of the mini-app manager/lifecycle transitions; an internal runtime manager exists with serialized lifecycle operations, timeout handling, failed-resume recovery, and cleanup tests.
- [x] Add host-internal service-registry, capability-authority, and request/response gateway foundations with unit tests, including host-derived identity, capability checks, safe JSON request/response validation, payload bounds, and per-app/per-service request windows; the gateway is not yet wired into production bootstrap or exposed as the public mini-app API.
- [ ] Wire the internal mini-app lifecycle manager, Host API gateway, route/navigation coordinator, and built-in registry into production bootstrap and manifest validation; these foundations exist but are not yet production-integrated.
- [ ] Enforce capabilities at every service boundary and implement app-scoped storage.
- [ ] Implement user-confirmed mini-app updates with backup and recovery behavior.
- [ ] Complete gateway/service integration, revocation, lifecycle, async-operation, event-subscription, and end-to-end contract tests; current unit coverage exercises the internal foundations but does not establish full production integration.


## Current implementation snapshot (2026-12-21)

This snapshot separates implemented internal foundations from unfinished product integration. It is based on the current `core-platform` source and the successful CI workflows for commit `ff55b83a1320ede0206f29b3bbdb5d6802309c5d`.

### Implemented internal foundations with passing CI coverage
- Vite/Vanilla JavaScript scaffold and Node built-in unit-test setup.
- Host service registry and capability authority with host-issued runtime contexts, grant checks, revocation, and identity derivation.
- Request/response Host API gateway with versioned service/method resolution, capability enforcement, host-provided argument and result validators, safe bounded JSON cloning, request/response payload limits, and configurable per-app/per-service request windows.
- Mini-app runtime manager with serialized lifecycle transitions, startup/lifecycle timeout handling, late-start cleanup, failed-resume recovery, and defensive stop/stopAll cleanup.
- Validated built-in mini-app registry foundation.
- Host runtime readiness/cleanup coordinator and branded UI adapter boundary.
- Internal navigation service bridge, fixed route catalogue, serialized navigation coordinator, in-memory history, and bounded Back-handler arbitration hooks.
- Browser test/build and temporary Android debug-APK smoke-build jobs pass on the recorded commit.

### Not yet complete
- Production bootstrap composition of the runtime manager, registry, gateway, navigation coordinator, and UI.
- Public mini-app-facing Host API facade and concrete production service implementations (including storage, notifications, theme, and logging).
- Async operation handles, progress reporting, cancellation, operation timeouts, and lifecycle-bound event subscriptions.
- Persistent app-scoped storage, consent/grant persistence, and full service-level defense-in-depth.
- Built-in mini-app bundles and their user-facing screens.
- Committed Android project, Android 10/device compatibility checks, emulator/physical-device testing, and release signing.
- Full UI/core branch integration; `product-ui` remains a separate workstream.

A passing CI workflow confirms only the checks it runs. It does not prove production integration, Android 10 compatibility, physical-device behavior, or a hardened JavaScript sandbox.

## Phase 3 — First-party mini-apps

- [ ] Implement File Manager, Settings, App Library, Theme Studio, and Sakura Customizer.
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

- Official curated SharpOS Marketplace for third-party .sapp packages. Publisher admission is invitation-only and verified; every package/version requires separate review.
- Advanced Publisher Dashboard for submissions, version/release management, reviewer feedback, download statistics, usage analytics, and crash reports. Team/organization management and publisher API access are excluded from the initial dashboard scope.
- Marketplace governance policies for invitations, verification, review, appeals, suspension, delisting, and compromised-release revocation.

- User-imported custom startup/loading animations, with Sakura retained as the built-in default. Prefer a validated declarative asset package; arbitrary uploaded executable code must not run in the startup renderer.
- Official curated SharpOS Marketplace for discovering, reviewing, installing, and updating third-party `.sapp` packages. Only developers approved for the SharpOS publisher program may submit packages; each package/version still requires review and technical validation. Define publisher eligibility, verification, review, appeals, suspension, delisting, and revocation policies before launch. This is the only planned user-facing source for third-party mini-app packages; arbitrary local `.sapp`/`.zip` installation is not planned.
- Direct `.zip` import compatibility, if it provides a meaningful user benefit.
- Cross-platform host support.

## Scope discipline

The Sakura loading animation and its customization are part of the intended v1 startup experience. Preserve the supplied reference as the initial visual target, but schedule implementation after the host startup path and Android performance constraints are understood.
