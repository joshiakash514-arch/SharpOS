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

Additional requirements:

- Provide a graceful fallback if the full animation is too expensive or unsupported on a device.
- Respect reduced-motion preferences where practical.
- Optimize rendering, memory use, and asset loading for Android devices with limited resources.
- Keep the loading experience replaceable without redesigning the host startup flow.

The animation is a host-level loading experience, not a mini-app. The supplied reference is a design/behavior target; its implementation is not yet part of the repository.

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
A host-level area for platform preferences, installed-app management, imported packages, permissions, and other SharpOS controls.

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
5. Check Sakura animation performance and fallback behavior on target hardware.
6. Record approved token values and component rules here.

---

**Design note:** This document defines an approved startup experience and navigation structure, not a finished brand identity or implemented UI.
