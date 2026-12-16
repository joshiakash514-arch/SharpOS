# Development Rules

## Project scope
- The deliverable is an installable Android application, not merely a hosted website.
- The interface and application logic use HTML, CSS, and JavaScript.
- Capacitor is the planned Android bridge and packaging approach.

## Code organization
- Use clear, descriptive names.
- Keep modules small and focused.
- Avoid hidden cross-module dependencies.
- Prefer reusable components and shared design tokens.
- Keep platform-specific integrations behind service boundaries.

## Git workflow
- Make focused commits with clear messages.
- Do not commit generated build output, secrets, signing keys, or local environment files.
- Update documentation when architecture or behavior changes.
- Verify the target branch before pushing changes.

## Quality
- Test changes at the smallest practical level.
- Verify Android-specific behavior on a real device when possible.
- Record known limitations instead of claiming unverified support.
