# Development Rules

## Product scope
- SharpOS is an Android-first application platform.
- SharpOS is not a launcher or replacement operating system.
- Mini-apps are features designed to run inside the SharpOS host; they are not automatically separate Android APKs.
- The deliverable is an installable Android application.
- Use HTML, CSS, and Vanilla JavaScript ES modules for the interface and application logic.
- Use Capacitor for the planned Android shell and native bridge.

## Architecture
- Keep host, runtime, manager, registry, mini-apps, and shared services as distinct responsibilities.
- Mini-apps communicate with the host through documented APIs.
- Do not access another mini-app's private state directly.
- Route native device access through explicit host services.
- Do not claim strong sandbox isolation from JavaScript module boundaries alone.

## Code organization
- Use clear, descriptive names.
- Keep files and modules small and focused.
- Prefer reusable components and shared design tokens.
- Keep platform-specific integrations behind service boundaries.
- Provide complete file contents when proposing file changes.

## Git workflow
- Make focused commits with clear messages.
- Do not commit generated build output, secrets, signing keys, or local environment files.
- Update documentation when architecture or behavior changes.
- Verify the target branch before pushing changes.

## Quality
- Test changes at the smallest practical level.
- Verify Android-specific behavior on a real device when possible.
- Record known limitations instead of claiming unverified support.
