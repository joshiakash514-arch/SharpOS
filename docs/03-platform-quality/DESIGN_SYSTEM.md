# SharpOS Design System

**Status:** Foundation specification; brand decisions pending.  
**Version:** 1.0  
**Implementation status:** No design tokens or UI components have been implemented.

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

## 3. Startup loading experience — Sakura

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

The host supports both fallback modes and should select an appropriate mode automatically based on device capability/performance:

1. **Lightweight 2D Sakura animation** when the full Three.js scene is too demanding.
2. **Static Sakura illustration with subtle falling petals** when animated rendering is unsuitable.

A user-selectable performance/visual preference may be offered in Settings. Every renderer must follow the same startup completion contract and preserve the selected appearance as far as its capabilities allow.

### Full customization

The Sakura loading screen must be **completely customizable**, not a fixed animation with only one theme. Users should be able to personalize its appearance and visual behavior through SharpOS Settings.

The customization design must cover at least:

| Setting group | Examples |
| --- | --- |
| Background | Background color, gradient, or supported background style |
| Foreground | Tree, trunk, and branch colors |
| Blossoms and petals | Blossom color, falling-petal color, and optional variation |
| Motion | Petal density, fall speed, animation speed, and intensity |
| Effects | Glow/bloom and other supported visual effects |
| Performance | Automatic mode and available quality presets/fallback preferences |

The eventual UI should also provide:

- A live or near-live preview before applying changes.
- A reset-to-default action.
- Persistent settings across launches.
- Sensible minimum/maximum values to avoid unusable or excessively expensive configurations.
- Clear indication when a setting is unavailable in a fallback renderer.

The same visual configuration should be mapped consistently across the Three.js, 2D, and static renderers wherever technically possible. A renderer may omit an unsupported effect, but must not unexpectedly overwrite the user's saved preferences.

Exact controls, defaults, color-picker behavior, and ranges will be finalized during visual design. This is a product requirement, not an implemented feature.

The animation is a host-level loading experience, not a mini-app. The supplied reference is a design/behavior target; its implementation is not yet part of the repository.

### Future custom loading animations

Sakura remains the default startup animation. In a future version, users may be able to import and select supported custom loading animations, preview them, and switch back to Sakura at any time. This is explicitly outside the v1 scope.

For safety and predictable performance, custom animations should use a constrained, documented asset-based format rather than arbitrary uploaded JavaScript or native code. Any future importer must validate the manifest, asset types, package size, dimensions, animation complexity, and compatibility. Active formats such as SVG must be sanitized or excluded. Unsupported, invalid, or failed custom animations must fall back to the built-in Sakura experience.

Custom animations must obey the exact same startup contract as Sakura: they cannot bypass platform initialization, force navigation to Home, or keep the host loading indefinitely. The host remains responsible for completion coordination, reduced-motion behavior, error recovery, and performance fallback. The package format and supported renderer must be selected only after security and low-end Android performance testing.

## 4. Host navigation and information architecture

The approved v1 structure combines a dashboard landing screen with a dedicated app library.

### Home Dashboard
The default destination after the Sakura loading experience completes. It should provide:
- A clear SharpOS identity and entry point to search.
- Recently used mini-apps.
- Selected or favourite mini-app shortcuts.
- A concise route to the full App Library.
- Space for future dashboard modules only when they provide clear value.

### App Library
A dedicated view of all installed mini-apps, including built-in and locally imported apps. It should support browsing and search. Categories and filters may be added where they improve discovery.

### Recent Apps
A view or section for recently opened mini-apps. Reopening an app should restore its state when possible, subject to the lifecycle and Android resource constraints.

### Settings
A host-level area for platform preferences, installed-app management, imported packages, permissions, and other SharpOS controls. Sakura appearance and performance customization belongs here.

These are navigation destinations and product responsibilities, not a commitment to a particular bottom bar, drawer, or visual layout. Exact navigation controls will be selected during prototyping and tested on Android.

## 5. Design tokens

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

Exact values and brand palette are intentionally not approved yet. Do not infer a final SharpOS brand color from an unrelated project or temporary visual reference.

## 6. Themes

The system should support light and dark themes through semantic tokens. Components should consume semantic values (for example, surface and text colors), not hard-code theme-specific colors.

Theme changes must preserve readability and should not unexpectedly reset mini-app state. The host theme service remains read-only to mini-apps unless a future, separately reviewed theme customization API is defined.

## 7. Typography and content

- Use a small, consistent type scale.
- Keep body text comfortably readable on phone screens.
- Use clear labels for actions and settings.
- Avoid relying on long paragraphs in compact mobile interfaces.
- Error messages should explain what happened and what the user can do next.

Font selection and exact sizes remain open until visual prototypes are reviewed on the target device.

## 8. Components and interaction

Shared components may include buttons, cards, lists, dialogs, text fields, navigation elements, status messages, and loading/empty/error states.

Each interactive component must define:
- Default, pressed, focused, disabled, and error states where relevant.
- Minimum practical touch target.
- Accessible name/label.
- Keyboard/focus behavior where applicable.
- Loading and repeated-action behavior.

Destructive actions require clear labels and confirmation proportional to their impact.

## 9. Motion

Motion should communicate transitions or state changes, not merely decorate the interface.

- Keep transitions short and purposeful.
- Respect Android and user reduced-motion preferences where available.
- Avoid continuous expensive effects on lower-resource devices.
- Ensure essential information is not conveyed only through animation.

## 10. Accessibility and responsive behavior

- Maintain sufficient text/background contrast.
- Support text scaling without clipping essential controls.
- Use semantic HTML elements and labels.
- Provide visible focus indication.
- Do not use color as the only status indicator.
- Test portrait and landscape layouts where the host supports both.
- Respect system safe areas and status/navigation bars.

## 11. Approval process

Before tokens are treated as final:
1. Create a small host-shell visual prototype.
2. Review it on the initial Android test device.
3. Check light and dark themes.
4. Check text scaling, contrast, and touch targets.
5. Check Sakura renderers, customization preview, and fallback behavior on target hardware.
6. Record approved token values and component rules here.

---

**Design note:** This document defines an approved startup experience and customization requirements, not a finished brand identity or implemented UI.
