# SharpOS Design System

**Status:** Design System & Visual Identity and Sakura Startup & Customizer planning decisions finalized; exact token values and renderer-specific control mappings pending visual prototyping and accessibility review.  
**Version:** 1.0  
**Implementation status:** Initial browser-first UI shell and provisional semantic tokens are implemented on `product-ui`; values and interaction details remain subject to visual, accessibility, and Android review.

## 1. Purpose

The design system defines shared visual and interaction rules for the SharpOS host and its mini-apps. It should make the platform feel coherent without forcing every mini-app to have identical layouts.

## 2. Design principles

- **Clear hierarchy:** users should understand where they are and what an action will do.
- **Consistent behavior:** common controls should behave consistently across the host and mini-apps.
- **Mobile first:** design for touch interaction and narrow Android screens before larger viewports.
- **Readable by default:** prioritize legible text, sufficient contrast, and predictable spacing.
- **Accessible interaction:** do not communicate state through color alone; support visible focus and meaningful labels.
- **Performance aware:** avoid unnecessary effects, large assets, and motion that harms responsiveness.
- **Flexible identity:** mini-apps may express their own identity within host navigation and safety conventions.

## 3. Approved default visual identity

The default SharpOS visual identity is **Sakura**, with a pure-black foundation, vibrant neon-pink primary accent, white text, supporting accent colors, elegant lighting, and restrained effects. The overall visual language uses a modern, clean sans-serif typeface, smooth rounded components, subtle glass treatments, controlled shadows, and restrained glow. Users choose between the Sakura pink default and a monochrome near-black variant. Light mode is not included in the current UI scope. The default identity is a starting point, not a restriction on user-created themes. Exact color values, font selections, gradients, radii, and elevation values remain subject to visual prototyping and accessibility review.

## 4. Startup loading experience — Sakura

The first visual experience after launching SharpOS is a smooth Sakura loading animation. Users must not land directly on the Home Dashboard before this startup experience.

The reference is the user-supplied **Code Sakura** Three.js procedural cherry-blossom tree animation. The intended visual direction is to match the supplied reference initially, while keeping the loading experience modular and replaceable so it can be changed later without redesigning the host startup flow.

### Synchronized startup behavior

Sakura animation playback and essential platform initialization begin concurrently. The Home Dashboard appears only after both have completed:

- If initialization finishes first, Sakura continues until its planned animation completion.
- If Sakura finishes first, its completed visual state remains on screen while initialization finishes.
- Do not restart or loop the animation merely because initialization is still running.
- When both tasks complete, transition smoothly to Home.
- If initialization fails, show a recoverable error/retry experience instead of leaving the user on an indefinite loading screen.

The host coordinates these completion signals; the transition must not depend on a guessed fixed timeout. The animation must not block startup indefinitely.

### Rendering fallbacks

The host selects rendering quality automatically based on device capability/performance by default, with a manual override in Sakura Customizer or the relevant visual settings:

1. **Full Sakura / Three.js scene** when the device can sustain it responsively.
2. **Lightweight 2D Sakura animation** when the full scene is too demanding.
3. **Static Sakura illustration with subtle falling petals** when animated rendering is unsuitable or cannot be used safely.

Every renderer must follow the same startup completion contract and preserve the selected appearance as far as its capabilities allow. Reduced-motion mode retains animation with reduced movement and effects; static rendering remains the fallback when animation is unsuitable.

### Sakura Customizer studio

Sakura Customizer is a full-screen studio organized into categorized panels with sliders, toggles, and color pickers. Changes update the live preview immediately. It supports editing the built-in presets and creating multiple named custom configurations.

The initial built-in preset collection contains three options: the default Sakura experience and two alternative visual presets. The initial set is intentionally small; additional presets may be considered later.

Tree customization is highly detailed and may extend to individual branch and blossom-level controls, including trunk and branch structure, branch appearance, blossom placement, colors, size, and visual style. Falling-petal controls cover color, size, density, direction, movement, and intensity. Additional supported animation/effect controls include animation speed and startup duration, petal movement, bloom timing, glow, bloom, lighting, and particles, with appropriate intensity controls and presets.

Animation speed and startup duration are adjustable within bounded ranges and have sensible defaults. Rendering quality is selected automatically based on device capability by default, with a manual override. The host should choose the most capable suitable renderer while preserving responsiveness and the startup completion contract.

Reduced-motion mode keeps the Sakura animation but reduces movement and visual effects. It must remain consistent with the platform's reduced-motion preference and must not interfere with startup synchronization. If a device cannot safely render animation, the existing static Sakura fallback remains available.

Users save configurations manually. Saved changes apply on the next startup; saving must never interrupt or replace the currently running startup animation. Keep previous saved configuration versions so users can restore an earlier version. Support section-level and full reset; both require confirmation and provide a way to restore the previous configuration. Persist saved configurations across launches.

Full Sakura, lightweight 2D Sakura, and static Sakura are rendering modes/fallbacks for Sakura itself. Map settings consistently across renderers where possible and clearly mark unsupported controls without overwriting saved values. Sakura remains the default and recovery option, while users may choose another supported loading-screen experience.


### Future custom loading animations

Sakura remains the default startup animation. In a future version, users may be able to import and select supported custom loading animations, preview them, and switch back to Sakura at any time. This is explicitly outside the v1 scope.

For safety and predictable performance, custom animations should use a constrained, documented asset-based format rather than arbitrary uploaded JavaScript or native code. Any future importer must validate the manifest, asset types, package size, dimensions, animation complexity, and compatibility. Active formats such as SVG must be sanitized or excluded. Unsupported, invalid, or failed custom animations must fall back to the built-in Sakura experience.

Custom animations must obey the exact same startup contract as Sakura: they cannot bypass platform initialization, force navigation to Home, or keep the host loading indefinitely. The host remains responsible for completion coordination, reduced-motion behavior, error recovery, and performance fallback. The package format and supported renderer must be selected only after security and low-end Android performance testing.

## 5. Host navigation and information architecture

### Hybrid host navigation
- A floating glass-style navigation pill is revealed by a toggle fixed at the bottom-left.
- The toggle reveals/hides the pill; the pill auto-hides after inactivity and destination selection.
- Primary destinations: Home, App Library, Recent Apps.
- Settings and secondary controls live in a side drawer.
- Open the drawer by left-edge swipe or the Home menu button; dismiss by outside tap or Android Back.
- Respect safe areas, touch targets, Android Back behavior, reduced motion, and device performance.

### Home Dashboard
- Hybrid futuristic presentation with a modular, grid-aligned layout.
- Multiple customizable pages; horizontal swipe switches pages.
- Page management (add, rename, reorder, delete, default landing page) is inside Dashboard Edit Mode.
- Enter Edit Mode by long-pressing an empty area; no permanent Edit button.
- Each page has its own panels/widgets; prevent deleting the last page.
- Grid snapping with flexible sizing, alignment, spacing, and no overlap/off-screen placement.
- Page transitions: slide (default), parallax, fade; user-selectable and reduced-motion aware.
- Full and selective dashboard reset; confirm destructive changes.

### Default dashboard content
- Default widgets only: Clock, Date, Search.
- Global search finds installed mini-apps only.
- Favourite app shortcuts are separate from widgets.
- Home app shortcut styles are user-selectable: icon grid, floating glass tiles, compact list; support icon/tile size, spacing, and supported icon styles.

### Widgets
- Support built-in widgets and widgets from compatible mini-apps.
- Mini-app widgets use a restricted Widget API, app-scoped access, and resource limits.
- Widget interactions support quick actions and opening the full mini-app.
- Sizes: Small/Medium/Large presets plus custom dimensions within widget-defined bounds.
- Smart refresh adapts to widget type, visibility/activity, battery, and system conditions; manual refresh is available.
- Each widget requests only its own required permissions; no automatic inheritance of all mini-app permissions.
- Removing a widget removes only its dashboard instance, not its mini-app.
- One instance per widget type.
- Failure isolation: error placeholder with Retry/Remove; privacy-appropriate diagnostics.
- Local dashboard backup in v1; optional cloud backup is future scope.
- Adaptive rendering modes: High Quality, Balanced, Battery Saver.
- Animation intensity: Off, Low, Normal, High; respect reduced motion and battery constraints.

### App Library

The App Library supports user-selectable grid and list views with remembered preferences. Users can adjust icon/tile size, spacing, and supported visual styles. The default presentation shows only an app icon and name to keep scanning simple.

Provide predefined categories with automatic categorization, pinned favourites, a separate favourites section, and a Recently Used section. Sorting options include name, recent use, installation date, and custom ordering. Search covers app names, descriptions, categories, and available tags.

Tap launches an app. Long-press opens a context menu for launch, favourite/pin, app information/settings, enable/disable, uninstall/remove where supported, clear app data, and permission shortcuts. Destructive actions require confirmation and clear consequences. Do not show unavailable actions as if they are supported; built-in platform-critical apps may not be removable.


### App Library
- Grid and list views, predefined categories, search, sorting, filters, and favourites.
- No user-created folders.
- Remember the preferred view and presentation settings.

### Recent Apps
- Horizontal cards with app icon, name, and preview when available.
- Tap to reopen; swipe away to dismiss from history; Clear All action.
- Restore state when possible; do not imply apps remain resident in memory.

### Wallpapers
- Curated built-in wallpapers and personal images selected through Android's supported picker.
- Support solid colors, gradients, fit/fill/crop, overlays, and readability dimming.
- Global wallpaper by default, with per-screen overrides.
- Wallpaper preferences may be saved per theme; provide reset to global/default.

### First-launch setup
- Mandatory first-launch wizard after Sakura startup and before Home.
- English only for v1.
- Strict guided sequence with Back navigation; no skipping ahead.
- Current theme options: Sakura (default pink identity) and Monochrome (near-black, grayscale variant). Light mode is deferred. Future curated presets may be added.
- Theme selection applies its default wallpaper; user may customize wallpaper during setup.
- Use default dashboard layout; detailed customization happens later in Edit Mode.
- Explain permissions in setup; request each Android permission only when the related feature is first used.
- Live preview during selection and final full-environment preview before confirmation.
- Persist progress and current selections; resume from exact interrupted step where recoverable.
- Setup preferences remain editable in Settings.
- Finish with a short “SharpOS is ready” screen, then open Home; do not replay Sakura.

These are approved product decisions and requirements, not implemented UI. Exact visual tokens, dimensions, timing thresholds, and widget/API contracts remain to be designed and tested.
## Settings interface

Settings uses a hybrid information architecture: a searchable category list, customizable overview cards, and configurable quick controls. Main categories open full-screen pages; complex/high-impact controls open detail screens, while simple low-risk controls can be changed directly. The interface follows the active global SharpOS theme and uses comfortable spacing by default.

### Categories

Main categories are **Appearance**, **Apps**, **Permissions**, **Storage**, **Notifications**, **Security & Privacy**, **System**, and **About**. Related controls live in subcategories rather than all appearing at the top level. Users can reorder categories. Search matches setting names, descriptions, category names and individual settings, with direct navigation to matching controls where possible.

### Overview and quick controls

The default overview cards are **Appearance**, **Apps**, **Permissions**, **Storage**, and **Security & Privacy**. Users can reorder, hide, restore, and reset these cards. Other categories remain available through browsing and search.

Quick Controls use a predefined available-control list. Users can add, reorder and remove controls, or restore defaults. The default controls include Sakura/Monochrome theme selection, Reduce Motion, Notifications, Battery Saver preference, and Haptic Feedback. Settings always follows the global SharpOS theme; no independent Settings theme override is provided.

### Functional requirements

- **Permissions:** review and revoke supported permissions; show permission-use history and unusual-request alerts only for events SharpOS can reliably observe.
- **Storage:** usage overview, manual cleanup, contextual cleanup suggestions, and mini-app data/backup management. Never silently delete user data or protected backups.
- **Security & Privacy:** app lock, biometric support where available, and a privacy dashboard. Alerts/history must not imply system-wide visibility or detection beyond observable events.
- **Notifications:** global and per-mini-app controls, categories/channels where supported, and notification history subject to Android behavior and user settings.
- **Reset/recovery:** selective and full reset, explicit scope and confirmation, backup/restore, and recovery tools. Explain destructive consequences before applying.
- **Recently changed settings:** timestamped history with undo only where the change is safely reversible.
- **Configuration export/import:** export and import supported preferences; exclude credentials, secrets, biometric material and sensitive data. Validate and preview imported settings and ask before applying.
- **Help:** interactive tutorials, searchable help and troubleshooting.
- **Navigation:** Android Back support, clear return path, touch-friendly layouts, and graceful handling of unavailable device/platform capabilities.


## File Manager interface

The File Manager uses a customizable grid/list presentation with user-selectable folder, favourites, and tag organization. It supports filename search with file-type/date filters and content search only for supported formats. File details should present name, size, type, dates, location, hashes, and available metadata in a readable hierarchy.

Provide clear selection states for batch operations, destination confirmation for move/copy, overwrite confirmation, and visible progress/cancel/error states for long-running work. The Recycle Bin exposes retention and permanent-delete controls; duplicate detection presents reviewable suggestions rather than automatic cleanup. Operation history offers undo only for actions that are genuinely reversible.

The default interface remains approachable. Advanced Mode is optional. Hidden files require an explicit visibility setting. Previews must clearly distinguish supported content from unsupported formats and must not execute active file content. Respect Android back behavior, safe areas, touch targets, accessibility, and performance limits.


## 6. Design tokens

All shared visual values should be defined as centralized tokens rather than repeated one-off values.

Token groups to establish during the visual design phase:

| Group | Examples |
| --- | --- |
| Color | background, surface, elevated surface, text, muted text, accent, border, success, warning, danger |
| Typography | font family, display/body/label sizes, weights, line heights |
| Spacing | compact, small, medium, large, extra-large |
| Shape | small/medium/large corner radii |
| Elevation | surface levels and shadow rules |
| Motion | duration, easing, reduced-motion behavior |
| Layout | content width, safe-area insets, navigation dimensions |

The design direction is approved: pure black, vibrant neon pink, white, and supporting semantic accent colors. The complete semantic palette is customizable. Exact color values, type sizes, spacing values, radii, elevation values, and motion timings remain pending visual prototyping and accessibility review. Do not infer exact token values from an unrelated project or temporary visual reference.

## 7. Platform-wide customization and themes

SharpOS must be **fully customizable at the platform appearance level**. Customization is not limited to the Sakura startup screen. Users should be able to shape the look and feel of the SharpOS host through a centralized Appearance/Personalization area in Settings.

The customization system should be designed to support these areas, subject to device capability and accessibility constraints:

| Area | Customizable aspects |
| --- | --- |
| Colors | Full semantic palette including backgrounds, surfaces, text, borders, primary accent, supporting accents, and semantic status colors |
| Themes | Manually selected Light or Dark modes and user-created color themes/presets; no automatic system-following mode |
| Backgrounds | Supported host backgrounds, wallpapers, gradients, and surface treatments |
| Typography | Curated font choices, modern clean sans-serif default, and adjustable global text scale |
| Components | Bounded customization of rounded corner radii, card/button appearance, borders, and elevation within shared design rules |
| Icons | Supported icon styles or packs for SharpOS-owned navigation and built-in UI |
| Layout | Available dashboard arrangements, app-grid density, and navigation presentation options |
| Motion and effects | Smooth, fluid, restrained transitions; subtle glass, shadows and controlled glow; transparency/blur where supported; reduced-motion settings |
| Sakura startup | Its separate background, tree/foreground, blossom/petal, effects, motion, and performance controls described above |

The eventual UI should include live preview, save/apply, reset-to-default, a theme manager for multiple named themes, and a small set of useful presets. Users must be able to create, name, save, edit, duplicate, select, and delete multiple personal themes, and switch between them whenever they want. Ship a few starter presets (for example, dark, light, Sakura, and high-contrast) while allowing users to create their own combinations. The currently active theme and all saved themes must persist across launches. Provide preview before applying and a clear reset-to-default option. Deleting the active theme must first switch to a safe default or ask the user to choose another theme. Theme Studio supports both editing starter presets and creating themes from scratch. Provide a complete visual editor for supported colors, typography, backgrounds, component styling, icons, effects, and layout properties. Provide live preview across multiple host screens before saving or applying. Theme management includes save, edit, duplicate, select, switch, delete, and version history with restore. Theme file import/export is not part of v1. If introduced in a future version, imported themes must be validated, previewed before applying, and limited to declarative data/assets; they must never execute code or request capabilities. A curated official theme gallery is a future feature, not part of v1. Exact controls and ranges remain to be finalized during design.

Customization must not make SharpOS unusable: preserve readable contrast, touch targets, text scaling, system safe areas, and clear error/status states. Provide sensible limits and safe defaults; do not permit a theme to hide essential controls or communicate critical state through color alone. Performance-heavy effects must adapt to device capability and may be disabled automatically or by user preference.

Host-owned screens and first-party mini-apps should consume shared semantic design tokens so global appearance changes are applied consistently. Third-party mini-apps may opt into the documented theming API; SharpOS cannot guarantee that an app which ignores the theme contract will follow every global visual setting. Mini-apps must not be allowed to change the host's global theme without explicit user action.

The current host UI includes manually selected Sakura and Monochrome dark themes; Light mode and automatic Android system-theme following are not included in the current scope. Components should consume semantic values (for example, surface, text, primary accent, and supporting accent colors), not hard-code theme-specific colors. Host-owned screens and first-party mini-apps share the host design language. Mini-apps may customize within documented bounds and conventions, but must preserve usability, accessibility, and predictable interaction. Theme changes must preserve app data and must not unexpectedly reset mini-app state.

## 8. Typography and content

- Use a small, consistent type scale.
- Keep body text comfortably readable on phone screens.
- Use clear labels for actions and settings.
- Avoid relying on long paragraphs in compact mobile interfaces.
- Error messages should explain what happened and what the user can do next.

The default direction is a modern, clean sans-serif with a curated set of font choices and an adjustable global text scale. Exact font options and size ranges remain open until visual prototypes are reviewed on the target device.

## 9. Components and interaction

Shared components may include buttons, cards, lists, dialogs, text fields, navigation elements, status messages, and loading/empty/error states.

Each interactive component must define:
- Default, pressed, focused, disabled, and error states where relevant.
- Minimum practical touch target.
- Accessible name/label.
- Keyboard/focus behavior where applicable.
- Loading and repeated-action behavior.

Destructive actions require clear labels and confirmation proportional to their impact.

## 10. Motion

Motion should communicate transitions or state changes, not merely decorate the interface. The approved direction is smooth, fluid, and restrained rather than minimal to the point of feeling abrupt or expressive to the point of becoming distracting.

- Keep transitions short and purposeful.
- Respect Android and user reduced-motion preferences where available.
- Avoid continuous expensive effects on lower-resource devices.
- Ensure essential information is not conveyed only through animation.

## 11. Accessibility and responsive behavior

- Maintain sufficient text/background contrast.
- Support text scaling without clipping essential controls.
- Use semantic HTML elements and labels.
- Provide visible focus indication.
- Do not use color as the only status indicator.
- Test portrait and landscape layouts where the host supports both.
- Respect system safe areas and status/navigation bars.

## 12. Approval process

Before tokens are treated as final:
1. Create a small host-shell visual prototype.
2. Review it on the initial Android test device.
3. Check light and dark themes.
4. Check text scaling, contrast, and touch targets.
5. Check Sakura renderers, customization preview, and fallback behavior on target hardware.
6. Record approved token values and component rules here.

---

**Design note:** The visual direction, design-system decisions, and Sakura Startup & Customizer behavior are finalized at the product-planning level. Initial semantic tokens and host-shell UI components are scaffolded; exact values and visual specifications still require prototyping and accessibility/performance review.


## 13. Initial UI foundation implementation

The first browser-first shell establishes the following provisional implementation baseline:

- Semantic theme variables for background, surfaces, text, borders, primary accent, and supporting accents.
- Sakura pink (default) and Monochrome near-black themes; Light mode is deferred.
- Shared spacing-independent radius and motion tokens; exact values remain provisional.
- Responsive mobile host shell, Home dashboard prototype, App Library preview, Settings overview/category previews, drawer-based Quick Settings preview, separate Notifications preview, and File Manager mock demo.
- Reduced-motion CSS handling, safe-area-aware positioning, and browser navigation interactions.
- These remain browser-preview surfaces. Product UI has not adopted Core's injected navigation/preferences adapter or production host lifecycle composition.

The implementation is a visual/interaction scaffold only. Theme selection is currently persisted through the Product UI browser localStorage adapter; it is not yet connected to a host-owned Personalization Service. Sakura startup rendering exists in Product UI. The shell now accepts an injected host-readiness promise; the browser entry point supplies an explicitly isolated browser-preview readiness adapter. Production Core host readiness is not yet wired. No native Android behavior or completed accessibility/device validation is claimed.


#### Product UI implementation note — App Library

The initial Product UI surface now provides responsive grid/list layouts, category chips, search, and a clearly marked preview catalog for planned first-party apps. The planned state is intentional until the App Registry and Mini-App Manager supply authoritative installed-app records. Context actions and runtime-dependent sorting/favourites are not yet represented as working controls.
