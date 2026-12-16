# SharpOS — Daily Update Log

- Purpose: preserve project decisions, changes, technical details, commits, and pending work.
- Format: concise bullets grouped by date/topic; retain useful detail without long paragraphs.
- Rule: every `WRAP` appends or updates the relevant dated entry; never discard earlier history.

---

## 2026-12-16 — Foundation decisions, documentation, and workflow

### Product and technology
- SharpOS = Android-first application platform delivered as one installable host app.
- Not an Android launcher, OS replacement, or conventional hosted website.
- Mini-apps run inside the host; they are not necessarily separate APKs.
- Planned stack: HTML, CSS, Vanilla JavaScript ES modules, Vite, Capacitor, Android native project, Gradle, Android SDK.
- Documentation-first; implementation has not started.

### Mini-app distribution and Marketplace
- v1: built-in mini-apps only; no local `.sapp`/ZIP installation or sideloading.
- Future distribution: official, curated SharpOS Marketplace.
- Planned `.sapp`: ZIP archive with root `sharpos.app.json`, entry point, and assets.
- Publisher admission is invitation-only; invitation ≠ approval.
- Approved publishers may submit; each package/version still requires separate review and technical validation.
- Future advanced Publisher Dashboard:
  - Submissions/status, version and release history, reviewer feedback.
  - Download statistics, usage analytics, and privacy-appropriate crash reports.
  - No team/organization management or publisher API in initial dashboard scope.
- Marketplace/dashboard are future scope, not v1.
- Future policies needed: publisher verification, review standards, update review, appeals, suspension/removal, delisting, compromised-release revocation.
- Third-party packages remain untrusted; validate archive paths, manifest, compatibility, capabilities, integrity/provenance, and resource limits.
- Marketplace listing must not automatically grant dangerous capabilities.

### Updates, backups, and migration
- Update flow: validate package → show current/new versions → ask confirmation → back up app data → apply update → verify.
- Never silently erase user data; retain recovery state where feasible.
- Smart backup retention:
  - Keep latest 3 update backups per mini-app.
  - Users may protect backups; protected backups are never silently auto-deleted.
  - Manual deletion allowed; warn on low storage.
  - Define protected-backup overflow/low-storage behavior; no unlimited-retention promise.
- Hybrid migration:
  - Developer supplies routine and source/target data versions.
  - Host validates metadata, compatibility, and execution requirements.
  - Back up data before migration.
  - Ask before destructive, incompatible, or high-impact changes.
  - Run with bounded resources and app-scoped access.
  - Verify target data; preserve recovery options on failure.
- Package replacement and data migration are separate operations.
- An app cannot migrate another app's data.

### Sakura startup and loading animation
- Sakura is the startup screen; Home must not appear directly at launch.
- Initial visual reference: supplied Code Sakura procedural Three.js cherry-blossom tree.
- Start essential initialization and Sakura together; enter Home only after both complete.
- Init first: continue Sakura to completion. Animation first: hold completed frame until init ends.
- Do not restart/loop animation while waiting; coordinate through completion signals, not guessed timeout.
- Initialization failure: recoverable error/retry, not endless loading.
- Automatic fallbacks: lightweight 2D Sakura and static illustration with subtle falling petals.
- Full planned customization:
  - Background color/style; tree/trunk/branch/foreground appearance.
  - Blossom and petal colors/palettes; petal density and fall speed.
  - Animation speed/intensity; glow/bloom and supported effects.
  - Quality/performance mode and fallback preference.
  - Presets, live preview, persistent settings, reset-to-default.
- Map settings consistently across renderers where supported; unsupported effects degrade gracefully without overwriting preferences.
- Startup coordinator, renderer, and customization UI are separate host-level concerns.
- Future custom loading animations: user can replace Sakura, but Sakura remains default.
- Future imports use constrained declarative assets, not arbitrary uploaded JS/native code.
- Validate structure, assets, size, dimensions, complexity, compatibility, and resource use; sanitize or exclude active formats such as SVG.
- Custom animation cannot bypass host initialization or block startup indefinitely; failure falls back to Sakura.
- Custom animation import/selection is not v1.

### Global appearance and themes
- Default visual identity: Sakura — dark backgrounds/surfaces, cherry-blossom pink accents, elegant lighting, restrained effects.
- Centralized Appearance/Personalization settings.
- Customization scope: semantic colors, backgrounds/wallpapers/gradients, typography and text scale, density, component corners/cards/buttons/borders/elevation, supported icon styles, dashboard/layout/navigation, motion/effects/transparency/blur, and reduced motion.
- Multiple local themes: create, name, save, edit, duplicate, apply/switch, and delete.
- Starter presets planned; exact preset names/values remain open.
- Persist themes and active theme; support live preview, apply, reset.
- Deleting active theme requires safe replacement.
- No theme file import/export initially.
- Host and first-party apps follow semantic design tokens; third-party apps only theme correctly if they implement the theming API.
- Contrast, readability, touch targets, safe areas, accessibility, reduced motion, and performance constrain customization.

### v1 built-in mini-apps
1. File Manager — manage files available under Android storage/permission rules.
2. Settings — platform preferences, permissions, app controls, personalization.
3. App Library — browse and launch installed mini-apps.
4. Theme Studio — create, manage, and apply themes.
5. Sakura Customizer — configure and preview startup animation.
- Settings and App Library may be host-level surfaces; final code boundaries remain open.
- Scope deliberately kept small and reliable.

### Android compatibility
- Initial compatibility target: Android 10, including early testing on user's Redmi 8.
- Exact min SDK/API level depends on Capacitor, plugins, toolchain, and device tests.
- Android 10 target does not guarantee every Android 10 device.
- If a dependency makes Android 10 impractical, explain the conflict and ask before raising minimum version.

### Repository and documentation changes
- Repository: `joshiakash514-arch/SharpOS`, default branch `main`.
- Existing structure includes README, docs, platform specifications, source placeholders, and tests placeholder.
- No `package.json`, `index.html`, runtime, Capacitor config, or build setup; intentionally not started.
- Updated and re-fetched to verify:
  - `docs/01-foundation/ARCHITECTURE.md` — product architecture, v1 apps, Marketplace, updates/migration, Sakura, Android target.
  - `docs/01-foundation/ROADMAP.md` — Phase 0 decisions and planned v1 app phases.
  - `docs/03-platform-quality/DESIGN_SYSTEM.md` — Sakura identity/customization and v1 app scope.
  - `docs/03-platform-quality/ANDROID_PLATFORM.md` — Android 10 target and renderer/device-performance requirements.
- Update commit SHAs:
  - Architecture: `b906005fba808be23f7d5e5bbb4b6ded9c77a06a`
  - Roadmap: `5712821a9850b473b0dfcb9386c9c03cd71f91bf`
  - Design System: `2d8b44959af83265ac1daa35080b9702aac67235`
  - Android Platform: `cf8a1ebd9566128054e6608b3fae5805d457e73a`

### WRAP and daily logging rules
- `WRAP` means review all SharpOS work completed that day and update `docs/logs/updates.md`.
- Preserve all history; verify each GitHub write.
- Log **all important decisions, discussions, changes, technical details, commits, and pending tasks**.
- Use concise bullets and clear topic headings: maximum useful detail, minimum wording.
- **One dated heading per calendar day.** Multiple WRAPs on the same day update/append to that day's existing section; do not create duplicate date headings.
- Add only new information on later same-day WRAPs; avoid repeating existing points.
- Create a new dated section only when the calendar date changes.

### Logging work completed today
- Created `docs/logs/updates.md` and recorded the day's SharpOS foundation decisions, documentation changes, commits, implementation status, and pending work.
- Refined the log from long descriptions into compact bullets while preserving the substantive details.
- Reorganized the entry to use a single `2026-12-16` heading rather than separate headings for multiple WRAPs on the same day.
- Log maintenance commits:
  - Initial log: `3129aa0b8f9901e41a2a610906261aa115bc03be`
  - Concise-bullet reformat: `d350517697ba95dd58527f9c61d64b116ccba547`

### Pending decisions / next session
- Review documentation consistency before implementation; do not start coding until user says to begin.
- Finalize semantic design tokens, exact Sakura palette, typography, theme presets, and navigation design.
- Define Sakura controls, defaults, ranges, and renderer-specific behavior.
- Validate Android 10 with selected Capacitor/plugins/toolchain; settle formal minimum SDK.
- Define File Manager storage scope and permission UX.
- Define low-storage behavior when protected backups exceed available space.
- Specify migration manifest, execution limits, verification, and recovery contract.
- Define Marketplace publisher verification, review, appeals, suspension, delisting, and revocation policies.
- Finalize v1 app-specific functional requirements.

### Implementation status
- Planning/documentation only.
- No application code, Vite setup, Capacitor Android project, APK, runtime, mini-apps, Marketplace, or Publisher Dashboard implemented.

