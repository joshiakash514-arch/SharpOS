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
Reusable components, design tokens, themes, and interaction patterns shared across the host and mini-apps. It also provides the platform-wide appearance configuration consumed by host-owned screens and first-party mini-apps.

### Personalization Service
A host-owned service that stores and applies user-selected appearance preferences, theme presets, accessibility-related display settings, and Sakura startup customization. It exposes a documented, limited theming contract to mini-apps; mini-apps cannot silently change global preferences.

## 3. Mini-app model and distribution

### Confirmed v1 built-in mini-apps
The initial v1 collection is:
- **File Manager** — browse and manage files accessible to SharpOS under Android's storage and permission model.
- **Settings** — platform preferences, permissions, app controls, and personalization.
- **App Library** — browse and launch installed mini-apps.
- **Theme Studio** — create, name, save, edit, duplicate, apply, and delete user themes.
- **Sakura Customizer** — customize the startup/loading experience.

App Library and Settings are also host-level platform surfaces; their internal implementation boundaries may be refined during development. This is the agreed initial scope, not a claim that these features are implemented.


SharpOS v1 ships **built-in mini-apps only**, bundled with the host application. Users cannot install mini-apps from local files in v1; there is no manual `.sapp` or `.zip` sideloading path.

A future version may introduce an official, curated **SharpOS Marketplace** as the distribution channel for third-party mini-apps. In that model, users discover, review, and install mini-apps through the Marketplace interface; `.sapp` files are the package format handled by the platform behind that experience, not files users obtain from arbitrary sources. The Marketplace is a future feature and is not part of v1.

The package extension is **`.sapp` (SharpOS App Package)**. It is planned as a ZIP-based archive with a defined internal structure, including a root `sharpos.app.json` manifest, entry point, and local assets. The package format and validator should be designed so the future Marketplace can distribute packages without changing the core manifest/runtime contract.

**Publishing is invitation-only.** SharpOS team members may invite prospective publishers to apply for verification and admission to the Publisher Program. An invitation is not itself publisher approval, and publisher approval grants submission access rather than automatic publication rights.

The future Marketplace is governed by the SharpOS team. Approved publishers will eventually receive an **advanced Publisher Dashboard** with package submission/status tracking, version and release management, reviewer feedback, download statistics, usage analytics, and crash reports where collection is technically and privacy-policy appropriate. The initial dashboard scope excludes publisher team management, organization administration, and publisher API access. Developers cannot bypass package review or grant capabilities to their own packages.

Before Marketplace launch, SharpOS must define publisher invitation and verification rules, package review criteria, update review requirements, appeals, suspension/removal, delisting, and compromised-release revocation/blocking procedures. SharpOS retains final authority over catalogue availability and publisher status under those policies.

 The Marketplace will not be an open-upload platform where any account can publish immediately. Developers must first be accepted into the SharpOS developer/publisher program. Only approved publisher accounts may submit packages for review and release. Approval to publish does not mean every submission is automatically trusted: each package/version must still pass the Marketplace's review, technical validation, integrity/provenance checks, compatibility checks, and capability review before it is made available. The exact developer eligibility, identity/ownership checks, review criteria, appeals, update review, and publisher suspension/removal process must be defined before Marketplace launch.

Marketplace-delivered packages must be validated for archive paths, manifest, compatibility, requested capabilities, integrity/provenance, and resource limits before installation. Listing in a catalogue must not automatically grant dangerous capabilities. SharpOS must retain the ability to delist a package, block a compromised release, and revoke or suspend a publisher when justified by its published policy.

## 4. Mini-app updates

Updating an installed mini-app uses a **confirm-and-backup** flow:

1. Validate the incoming package before changing the installed app.
2. Show the user the installed and incoming versions and request confirmation.
3. Preserve the existing mini-app's user data before applying the update.
4. Replace the installed package only after validation and backup succeed.
5. Verify the updated app can be registered/launched; if the update fails, retain a recoverable previous package/data state where technically possible.
6. Never silently erase user data as part of an update.

The selected backup retention policy is **smart retention**: keep the latest three update backups per mini-app, allow users to protect selected backups from automatic cleanup, and allow manual deletion. Protected backups must not be silently deleted. The implementation must define low-storage behavior and must not promise unlimited retention or untested rollback guarantees. Updating executable package files and migrating user data are separate operations.

This is the **host-managed mini-app update snapshot** policy only. It is separate from user-managed File Manager backups, which retain five successful versions by default and follow the File Manager's own low-storage, protection, encryption, verification, and restore policy. For File Manager backups, reaching a protected backup's configured expiry requires notifying the user and asking whether to extend protection, remove protection while retaining the backup, or delete it; no silent expiry deletion or protection downgrade is allowed. The two backup systems must use separate ownership, metadata, and retention accounting; cleanup in one system must never delete data owned by the other.

### Data migration

Use the validated hybrid migration contract in [STORAGE.md](../02-mini-app-platform/STORAGE.md) and the optional manifest metadata in [MINI_APP_MANIFEST.md](../02-mini-app-platform/MINI_APP_MANIFEST.md). The host owns each app's committed data-schema version, validates an exact declared source-to-target migration, snapshots existing data before execution, and runs trusted bundled v1 routines against a source snapshot and separate staging namespace. High-impact/destructive changes require explicit user confirmation. The host validates staged output and promotes package plus data through a recoverable transaction; failure or process death must preserve a consistent old or new state, never a partially migrated live namespace.

Migration routines are not a sandbox. V1 is limited to trusted bundled first-party code with host-enforced app-scoped access and resource limits. Third-party migration code requires a separate threat model and execution-boundary review.

## 5. Mini-app execution and multitasking

SharpOS uses a hybrid foreground/lifecycle model:

- Only one mini-app owns the active foreground UI at a time.
- Switching away pauses the previous mini-app and preserves restorable state where possible.
- Returning to a paused mini-app resumes it when its state and resources remain available.
- Specific, explicitly approved host-managed background services may continue under defined policy.
- Android process death, memory pressure, battery policy, and OS lifecycle decisions take priority. A mini-app must tolerate being stopped and restored rather than assuming it remains resident.

Background execution is not a general permission for arbitrary mini-app JavaScript to run indefinitely.

## 6. Startup and host navigation model

SharpOS startup includes a **Sakura loading experience before the Home Dashboard**. The user must not land directly on Home as the initial visual experience.

The Sakura experience is based on the user-supplied Code Sakura Three.js procedural cherry-blossom tree animation reference. The initial visual implementation should aim to match that reference, while keeping the loading experience replaceable so its design can evolve later. It is a startup/loading experience, not a mini-app.

### Synchronized startup sequence

Sakura animation playback and essential platform initialization begin together. The transition to Home is gated on both tasks completing:

1. Launch the SharpOS host.
2. Start essential platform initialization and the Sakura animation concurrently.
3. If initialization finishes first, keep showing Sakura until its planned animation completion point.
4. If the animation finishes first, end or hold on its completed visual state while initialization finishes; do not restart it or expose Home prematurely.
5. Once both are complete, transition smoothly to the Home Dashboard.
6. If initialization fails, leave the normal loading path and show a clear recoverable error/retry experience rather than remaining on an indefinite animation.

The host coordinates these completion signals; the transition must not depend on a guessed fixed timeout. The animation must not block startup indefinitely.

### Sakura rendering fallbacks

The host should support both fallback presentation modes and select an appropriate mode based on device capability/performance:

- **Lightweight 2D Sakura animation:** a simplified animated presentation when the full Three.js scene is too demanding.
- **Static Sakura illustration with subtle falling petals:** a lower-cost fallback when animated rendering is unsuitable.

The fallback decision should be automatic by default, with a user-selectable performance/visual preference considered in settings. All modes must preserve the synchronized startup contract and provide a reliable completion signal.

### Sakura customization

The default SharpOS visual identity is **Sakura**: dark backgrounds, cherry-blossom pink accents, elegant lighting, and restrained effects. This is the default theme direction, not a limit on user-created themes.


The Sakura loading experience must be **fully customizable by the user**, not a fixed hard-coded animation. Its renderer and visual configuration must be separate so appearance can be changed without rewriting the startup coordinator.

Sakura Customizer is an optional full-screen studio with categorized controls and live preview. Users are not required to customize Sakura: the default Sakura loading experience remains ready to use as-is. Users may keep Sakura unchanged, personalize it, or replace it with another supported loading-screen experience. Users can edit the tree's trunk, branches, structure, colors, size, and visual style; configure blossom and falling-petal colors, density, size, movement, direction, and intensity; and control animation speed, duration, petal movement, bloom timing, and supported effects.

The studio provides individual controls for glow, bloom, lighting, and particles, with intensity sliders and presets. Users can edit built-in presets and save multiple named custom configurations, duplicate, edit, delete, and restore previous versions. Changes are previewed live but saved changes take effect on the next startup; the currently running startup animation is not interrupted.

Rendering quality defaults to automatic device-based selection, with manual override. Users can keep the default Sakura, choose a built-in alternative loading-screen experience when available, or select an approved future custom loading experience. Full Sakura, lightweight 2D Sakura, and static Sakura are rendering modes/fallbacks for the Sakura experience, not mandatory customization steps. The same configuration is mapped across renderers where supported; unavailable controls are identified rather than silently changing saved preferences. Users can reset individual sections or the entire configuration after confirmation, with an option to restore the previous configuration. Sakura remains the default and safe fallback, but users may choose another supported loading-screen experience. The studio and its configuration are host-owned, persistent, and separate from the startup coordinator and renderer.

### Future user-selectable loading animations

Sakura remains the default SharpOS startup animation. In a later version, users may also be able to import, select, preview, and remove their own supported loading-animation packages. This is a future extensibility goal, not a v1 requirement.

The preferred direction is a constrained, declarative, asset-based animation package (for example, a documented manifest plus approved animation data and media assets). Imported startup animations must not execute arbitrary uploaded JavaScript, native code, or plugins. The importer must validate package structure, asset types, file sizes, dimensions, animation complexity, compatibility, and declared resource requirements before making an animation selectable. Unsafe or unsupported content must be rejected. SVG or other active formats, if ever supported, must be sanitized or converted to a safe representation.

Every custom animation must use the same host-controlled startup completion contract: it may report that its visual sequence has completed, but it cannot bypass essential platform initialization, hold startup indefinitely, or navigate directly into Home. The host retains control of timeouts, errors, reduced-motion behavior, performance fallback, and the transition to Home. If a custom animation fails validation or rendering, SharpOS must fall back to the built-in Sakura experience. Sakura must always remain available as the default/reset option.

The package format, supported animation engine(s), limits, and import UX require a separate security and performance review before implementation.

### Platform-wide appearance customization

SharpOS must support user customization of the overall platform appearance, not only the Sakura loading screen. The Settings area will contain a centralized Appearance/Personalization section for supported global colors, light/dark/system themes, backgrounds, typography/display preferences, component styling, icon styles, dashboard/app-grid layout options, motion/effects, and the separate Sakura settings. Users can create, name, save, edit, duplicate, select, and delete multiple personal themes and switch between them at any time; starter presets will also be provided. The exact controls and supported ranges will be finalized during design and tested on target Android hardware.

Theme Studio supports both editing starter presets and creating themes from scratch. Its full visual editor covers global colors, typography, backgrounds, components, icons, effects, and supported layout properties. Users can preview live across multiple host screens before saving/applying. The theme manager supports save, edit, duplicate, select, switch, delete, and version history with restore. Active and saved themes persist across launches; deleting the active theme requires selecting a safe replacement. Users can export and import theme files. Imported files are untrusted input: validate schema/version, supported properties, asset types, sizes, and resource limits; reject malformed or unsupported content and preview the result before applying. Theme imports must not contain executable code or grant capabilities. A future curated official theme gallery may provide discovery and sharing; it is not part of v1.

The active theme and saved theme collection are stored by the host and persist across launches. The host provides preview/apply/reset behavior and prevents deletion of the active theme without first selecting a safe replacement. Appearance preferences are applied through semantic design tokens. Host-owned screens and first-party mini-apps should follow these tokens. Third-party mini-apps can follow the documented theme API, but SharpOS must not claim that apps which ignore it will automatically adopt every visual preference. Only the user, through an explicit Settings action, may change the global appearance. Safe contrast, readable text, touch targets, essential navigation, reduced-motion behavior, and performance limits take priority over visual customization.

### Host navigation model

The host uses a **hybrid navigation system**:
- A compact floating glass-style navigation pill is revealed by a persistent toggle at the bottom-left corner.
- Tapping the toggle reveals the bottom navigation; tapping it again hides it immediately.
- The pill auto-hides after inactivity and after a destination is selected.
- Primary destinations: **Home**, **App Library**, and **Recent Apps**.
- A side drawer provides **Settings** and secondary platform controls.
- Open the drawer by swiping inward from the left edge or tapping the Home Dashboard menu button.
- Dismiss the drawer by tapping outside it or using Android Back.
- Navigation must respect Android safe areas, touch targets, and Back behavior.
- Motion and blur are performance-aware and support reduced-motion preferences.

### Home Dashboard

The Home Dashboard uses a **hybrid futuristic, modular design**: familiar and clear by default, with user-controlled layout and visual customization.

#### Content and layout
- Modular panels arranged on a grid; widgets snap to grid positions while supporting flexible sizing.
- Prevent panel overlap and off-screen placement; provide automatic alignment and spacing.
- Support multiple customizable pages with horizontal swipe navigation.
- Users can create, rename, reorder, and delete pages in Dashboard Edit Mode.
- Each page has its own widget arrangement; users can select a default landing page.
- Prevent deletion of the final remaining page.
- Page indicators are customizable.
- Page transitions are user-selectable: slide, parallax, and fade. Slide is the lightweight default.
- Long-press an empty dashboard area to enter Edit Mode; no permanent Edit button.
- Edit Mode supports rearranging/resizing panels, adding/removing widgets, and page management; a Done action saves changes.
- Reset options include full-dashboard reset and selective reset of pages, widgets, or layout settings. Confirm destructive resets and preserve installed apps, app data, and global themes.

#### Default content and search
- Default dashboard widgets: **Clock**, **Date**, and **Search** only.
- Additional widgets can be added later through Edit Mode.
- Global Home search finds **installed mini-apps only**; it does not search files, widgets, settings, or system actions.
- Favourite app shortcuts are a separate dashboard element.

#### App Library

The App Library is the central place to discover, organize, launch, and manage installed SharpOS mini-apps. It supports a customizable **grid/list** presentation and remembers the user's preferred view and presentation settings. Users can customize icon/tile sizes, spacing, and supported visual styles.

Organization uses predefined categories with automatic categorization, plus favourites. Do not add user-created folders or user-created categories in the initial scope. Provide pinned favourites and a separate favourites section. Include a dedicated Recently Used section.

Users can sort by name, recent use, installation date, and custom ordering. Search matches app names, descriptions, categories, and tags where available. The main listing stays minimal and shows only each app's icon and name; richer information is available through the app context menu.

Tapping an app launches it. Long-press opens a context menu with launch, favourite/pin, app information/settings, enable/disable, uninstall or remove where supported, clear app data, and permission-management shortcuts. Destructive actions require clear scope and confirmation; clearing app data must explain that user content/settings may be lost and offer backup where appropriate. Built-in platform-critical apps may not be uninstallable; the UI must state when an action is unavailable.


#### App shortcuts and App Library
- Home app shortcuts support user-selectable presentation: traditional icon grid, floating glass tiles, or compact list.
- Support customizable tile/icon sizes, spacing, and supported icon styles/packs.
- App Library supports grid and list views, predefined categories, search, sorting, filters, and favourites.
- Do not provide user-created App Library folders; use predefined categories only.
- Remember the user's preferred App Library view and presentation settings.

#### Widgets
- Support both first-party built-in widgets and widgets supplied by compatible mini-apps.
- Mini-app widgets use a restricted host Widget API, app-scoped access, and resource limits.
- Widgets may provide quick actions and an option to open their full mini-app.
- Widget sizing offers Small/Medium/Large presets plus custom resizing within widget-defined minimum/maximum bounds.
- Widget refresh is adaptive to widget type, visibility/activity, battery state, and system conditions; support manual refresh.
- Use Android-compatible scheduling; no unrestricted background execution.
- Each widget requests only the permissions it needs; do not automatically inherit all mini-app permissions. Users can review/revoke widget permissions.
- Removing a widget removes only its dashboard instance; it does not uninstall the mini-app.
- Allow only one instance per widget type.
- Isolate widget failures from the dashboard: show an error placeholder with Retry and Remove actions; collect privacy-appropriate diagnostics.
- Local dashboard backups are required for v1; optional cloud backup may be considered later.
- Dashboard reset supports full and selective reset.
- Adapt widget rendering/effects to device performance; expose High Quality, Balanced, and Battery Saver modes.
- Widget animation intensity is configurable: Off, Low, Normal, High. Respect reduced-motion and battery/performance constraints.

#### Recent Apps
- Display recent mini-apps as horizontal cards.
- Cards may show app icon, name, and a preview when available.
- Tap to reopen; swipe away to dismiss from the Recent Apps history; provide Clear All.
- Restore state where possible. Recent Apps is not a promise that apps remain running in the background.

#### Wallpapers and appearance
- Support curated built-in wallpapers and personal images selected through Android's supported photo/file picker.
- Support solid colors and gradients, plus fit/fill/crop positioning, overlays, and dimming for readability.
- Global wallpaper applies by default; allow per-screen overrides.
- Wallpaper configuration can be stored per theme; provide reset to the global wallpaper/default.
- Personalization remains subject to storage permission boundaries, readability, safe areas, accessibility, and performance.

### Settings information architecture

Settings uses a **hybrid layout** with a searchable category list, a customizable visual overview, and configurable quick controls. Main categories open dedicated full-screen pages; complex or high-impact settings open focused detail screens. Simple, low-risk controls can be changed directly from the overview. Back navigation must behave consistently with Android Back.

#### Categories and organization

Use a balanced category structure with related controls grouped into subcategories:
- **Appearance:** Themes, wallpapers, display and typography, motion, Sakura startup appearance.
- **Apps:** Installed mini-apps, App Library preferences, app-specific settings and defaults.
- **Permissions:** Permission overview, per-mini-app access, review and revocation, and permission-use history where Android and SharpOS can reliably observe it.
- **Storage:** Storage usage, mini-app data, update backups, cleanup and space management.
- **Notifications:** Global notification preferences, per-mini-app controls, notification categories and history.
- **Security & Privacy:** App lock, biometric unlock where supported, privacy dashboard, app trust information and security events SharpOS can actually observe.
- **System:** Language and regional preferences, navigation, accessibility, performance and battery preferences, backup and reset.
- **About:** SharpOS version/build information, licenses and credits, diagnostics and support.

Users can reorder the main categories. Settings search matches setting names, descriptions, category names and individual settings, and should deep-link to the matching control where possible. The default overview uses a **comfortable** density rather than compact or oversized spacing.

#### Overview cards and quick controls

The Settings landing page initially shows five cards: **Appearance, Apps, Permissions, Storage, and Security & Privacy**. Users can drag to reorder cards, hide them, restore hidden cards, and reset the overview to its default arrangement. Notifications, System and About remain available through category browsing and search.

Quick Controls are configurable from a predefined set: users can add, reorder and remove controls, and restore defaults. The initial defaults are:
- Light/Dark theme control (always follows the global SharpOS theme system).
- Reduce Motion.
- Notifications.
- Battery Saver preference.
- Haptic Feedback.

Settings always follows the active global SharpOS theme; it does not have an independent theme override.

#### Settings capabilities and behavior

- **Permissions:** Users can review and revoke supported permissions, inspect available permission-use history, and receive alerts for unusual permission requests where SharpOS can observe the event. Do not imply visibility into Android or other apps' private activity.
- **Storage:** Show usage, provide manual cleanup and contextual cleanup suggestions, and manage mini-app data and backups. Never silently delete user data or protected backups.
- **Security & Privacy:** Provide app lock, biometric support where the device/API allows it, and a privacy dashboard. Security alerts and activity history must be grounded in events SharpOS can actually observe; do not claim system-wide threat detection.
- **Notifications:** Provide global and per-mini-app controls, notification categories/channels where supported, and notification history subject to Android platform behavior and user settings.
- **Reset and recovery:** Support selective reset and full reset with clear scope, explicit confirmation, and backup/restore and recovery tools. Preserve installed mini-apps and their data when a reset's scope does not explicitly include them; explain destructive consequences before confirmation.
- **Recently changed settings:** Provide a history with timestamps and an undo action only for changes that can be safely and reliably reversed. Do not promise undo for irreversible actions or changes controlled externally by Android.
- **Settings configuration export/import:** Allow users to export and import supported Settings preferences. Exports must exclude credentials, secrets, biometric material, and other sensitive data. Validate imported configuration, preview its impact, and obtain confirmation before applying it.
- **Help and tutorials:** Include interactive tutorials, searchable help, and troubleshooting guidance.

Keep the interface responsive, touch-friendly, readable, and consistent with the active SharpOS theme. Android-version and device capability differences must be communicated clearly; unavailable features should degrade gracefully rather than appear functional when they are not.

### File Manager

The v1 File Manager provides a customizable **grid/list interface** and works only with files SharpOS can access under Android's storage model. Users can choose folder browsing, favourites, and tags to organize content. The UI should support filename search, file-type/date filters, and content search only for supported formats where indexing and extraction are safe and practical.

Supported operations include browsing, copy, move, rename, delete, batch operations, and archive handling. Archive support is planned for ZIP, TAR, GZIP, and 7z, subject to vetted compatible libraries and resource limits. File details include name, size, type, dates, location, hashes, and supported metadata.

The File Manager provides previews for images, text, common documents, audio, and video where safe codecs/renderers are available. Unsupported or risky formats should be handed off through Android-supported mechanisms or shown as unsupported; previewing must not execute file contents.

Deletion uses a Recycle Bin with configurable retention and explicit permanent-delete controls. Duplicate detection offers safe cleanup suggestions but never deletes files automatically. File-operation history records supported actions and offers undo only where an operation is reliably reversible.

Storage access uses Android's system-supported document/folder picker and scoped access. Do not request broad storage access by default. Cloud storage is future scope, not v1. Transfers include Android sharing, nearby transfer, and local-network transfer, with explicit user initiation, clear destination confirmation, and appropriate network/security controls.

An optional Advanced Mode exposes additional file tools while keeping the default experience approachable. Hidden files can be shown through an explicit setting. A protected folder may support optional biometric unlock where Android and the device support it; protection must use a reviewed secure storage/encryption design, not merely hide files from the UI. File operations, archive extraction, imports, and local-network transfers must validate paths and inputs, defend against path traversal and decompression/resource exhaustion, and never silently overwrite or delete user data.

### First-launch setup wizard

- Mandatory on first launch, after the initial Sakura startup experience and before Home.
- English only for v1 across the wizard, host interface, and built-in mini-apps.
- Guided strict sequence; users cannot jump ahead, but can go Back to completed steps.
- Planned steps: Welcome, Theme, Wallpaper, Dashboard defaults, permission explanations, Preview, Finish.
- Theme choices: Sakura, Dark, Light, and a few additional curated presets; Sakura remains the default identity.
- After theme selection, apply its default wallpaper automatically; allow the user to customize the wallpaper during setup.
- Use the default dashboard layout; defer detailed dashboard customization to Home Edit Mode.
- Explain permission purpose during setup, but request Android permissions only when the relevant feature is first used; do not request every permission up front.
- Provide live preview while changing choices and a final full-environment preview before confirmation.
- Persist progress and current selections locally; resume from the exact interrupted step where safely recoverable.
- Setup preferences remain editable later in Settings.
- On completion, save preferences, show a short **“SharpOS is ready”** completion screen, then open Home. Do not replay Sakura.
- Handle incomplete/corrupt setup state with a recoverable path rather than silently discarding user choices.

This is the approved information architecture; visual styling, exact layout, and design tokens remain subject to the design-system approval process.

## 7. Android compatibility target

Android 10 is the approved initial compatibility target. The exact minimum SDK/API level and supported-device policy must still be validated against the selected Capacitor version, plugins, native toolchain, and device tests. Android 10 is the target baseline, not a guarantee that every Android 10 device will be supported.

## 8. Initial technology direction

- HTML5 for structure.
- CSS3 for styling and responsive layouts.
- Vanilla JavaScript with ES modules for host and mini-app logic.
- Vite for development and bundling.
- Capacitor for the Android application shell and native plugin bridge.
- Android Studio / Android SDK / Gradle for native Android builds.
- Three.js for the primary Sakura loading animation if the supplied reference remains technically compatible with the selected host build; lightweight 2D and static renderers provide fallbacks.

The initial target is Android. Cross-platform support is a possible future direction, not an initial requirement.

## 9. Suggested source boundaries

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

## 10. Architectural principles

1. Keep the host and mini-app responsibilities separate.
2. Keep mini-apps loosely coupled and isolated by interface.
3. Treat host APIs as contracts; do not expose internal objects unnecessarily.
4. Route native device access through explicit services and permissions.
5. Prefer small, understandable dependencies.
6. Keep the core stable while allowing the mini-app collection to grow.
7. Test host/runtime behavior independently from individual mini-apps.
8. Treat all future third-party packages as untrusted input and validate them before registration, even when obtained through the official Marketplace.
9. Treat bundled v1 mini-apps as reviewed first-party code in one host trust domain; do not claim mutual isolation or a hardened sandbox for mini-apps sharing one WebView or JavaScript runtime. A dedicated screen, module boundary, or app-scoped storage namespace does not protect against malicious code with equivalent runtime privileges. Third-party executable mini-apps require a stronger, tested isolation design before they can be enabled.
10. Preserve user data during package updates and provide clear confirmation before replacing an installed mini-app.
11. Keep Sakura rendering, customization settings, and startup coordination as separate concerns.
12. Centralize platform appearance preferences and expose them through semantic tokens rather than scattered hard-coded styles.

## 11. Current status

The repository has progressed beyond documentation and directory planning. Internal, unit-tested foundations now exist for the service registry, capability authority, request/response Host API gateway, mini-app runtime manager, validated built-in registry, host lifecycle coordinator, navigation route catalogue/coordinator, and branded UI adapter. These foundations are not yet a complete product: production bootstrap and UI integration remain incomplete, the public mini-app Host API and concrete platform services are not finished, and no first-party mini-app screens or Sakura renderer/customizer have been delivered.

The Vite browser scaffold and CI are present. CI has built a temporary Capacitor debug APK using the Android 17 prerelease SDK, but the generated Android project is not committed and Android 10/device compatibility is not validated. See the [roadmap](ROADMAP.md), [Host API status](../02-mini-app-platform/HOST_API.md), and [testing strategy](../03-platform-quality/TESTING.md) for implementation boundaries and remaining work.

## 12. Confirmed mini-app architecture decisions

Mini-apps use a modular structure with multiple JavaScript modules, components, services, styles, and assets. Each has a unique ID, display name, app version, and developer/publisher metadata. The host launches each mini-app in a dedicated screen and controls navigation and lifecycle; mini-apps do not own the host shell.

The host provides a permission-controlled Host API. Every request is validated and routed through scoped host services; native device access is never exposed directly to mini-app code. Mini-apps may retain their own visual identity while following platform usability, accessibility, and host-integration requirements.

The intended execution model gives each mini-app a separate execution context with shared host services and controlled communication. This separation is not a claim of a hardened security sandbox; the actual WebView/process boundary and its limitations must be documented and tested. Mini-apps cannot directly access another mini-app's private implementation or data. Any future inter-app data exchange must be explicit, host-mediated, and appropriately user-authorized.

The host validates a complete manifest before registration, including metadata, entry points, requested permissions/capabilities, declared versioned dependencies, compatibility, assets, and resource requirements. v1 registration is for bundled built-in apps; the same validated registration pipeline should support future official Marketplace packages. No arbitrary local package sideloading is introduced in v1.

Permissions are requested when a feature first needs them, then can be reviewed or revoked in Settings. Persistent data is host-managed and app-scoped, with controlled APIs and quotas. Host-enforced resource budgets and lifecycle policies vary by app type and device capability. A mini-app failure is isolated where possible, with recovery options, while the host and other apps continue running.

The lifecycle contract covers initialize, launch, foreground, background, pause, resume, stop, destroy, and recovery. Saved state is restored on a best-effort basis; if restoration fails, the host uses a safe fallback. Android may terminate processes, so no guarantee of continuous runtime residency is made.

Updates require validation, a version-change summary, user confirmation, and a pre-update app-data backup before safe application. Host APIs are versioned and checked for compatibility, with documented deprecation and migration guidance. App-scoped diagnostics may include logs and crash reports, with privacy controls and sensitive-data filtering.

## Dashboard and widget platform boundary

The Home Dashboard is host-owned platform functionality. Its versioned layout document, widget instances, scheduling, permissions, failure handling, and local backups are governed by [DASHBOARD_WIDGETS.md](../02-mini-app-platform/DASHBOARD_WIDGETS.md). Mini-app widget providers may publish validated data snapshots and declared actions; they do not own dashboard persistence or receive unrestricted background execution.

The host navigation coordinator owns route registration, history, mini-app launch transitions, and Android Back behavior. Mini-app navigation requests are allowlisted and validated as defined in [NAVIGATION.md](../02-mini-app-platform/NAVIGATION.md).
