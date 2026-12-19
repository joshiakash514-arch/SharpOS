# SharpOS Development Rules

These rules apply when implementation begins. They preserve the product definition and prevent accidental coupling or unsupported security claims.

## 1. Product scope

- SharpOS is an Android-first host application platform for mini-apps.
- It is not an Android launcher or replacement operating system.
- Mini-apps are hosted features and are not automatically separate APKs or processes.
- Keep the initial delivery Android-focused.
- Do not add features or dependencies without a clear product need.

## 2. Technology direction

- Use HTML, CSS, and Vanilla JavaScript ES modules for the application layer.
- Use Vite for development and bundling.
- Use Capacitor for the Android host shell and native bridge.
- Use native Android code or plugins only when a feature requires them.
- Pin compatible toolchain versions and document them.

## 3. Architecture boundaries

- Core coordinates platform startup and state.
- Manager owns discovery, validation, and lifecycle transitions.
- Registry owns mini-app metadata.
- Runtime creates and invalidates app-scoped contexts.
- Services enforce capabilities and mediate shared/native operations.
- Mini-apps must not import or mutate another mini-app's private implementation.
- Native access must go through reviewed host services.

## 4. Mini-app contract

Every mini-app must have a valid manifest, stable unique ID, version, entry point, declared capabilities, and documented behavior. Follow the manifest, Host API, lifecycle, storage, and permission specifications.

A manifest capability request is not a grant. Runtime identity and authorization must be enforced by the host.

## 5. Security rules

- Deny by default and apply least privilege.
- Validate all data crossing trust boundaries.
- Never expose unrestricted filesystem or native bridge access to mini-app code.
- Do not execute arbitrary remote JavaScript as trusted code.
- Do not store secrets in source files or client bundles.
- Treat v1 bundled mini-apps as reviewed first-party code in one host trust domain; this is not a guarantee against malicious or compromised bundled code.
- Do not claim hardened sandboxing or mutual isolation for mini-apps sharing a WebView/runtime.
- Do not enable third-party executable mini-apps until a stronger isolation boundary is designed, implemented, and security-tested.
- Review native plugins and dependencies before adoption.

## 6. Code quality

- Prefer small modules with one clear responsibility.
- Use descriptive names and consistent formatting.
- Avoid unnecessary dependencies and hidden global state.
- Handle errors explicitly; do not silently swallow failures.
- Keep UI, business logic, and platform adapters separate.
- Provide complete updated file contents when delivering code changes, not unexplained fragments.

## 7. Testing

- Add tests with each meaningful feature.
- Test normal, invalid, denied, and failure paths.
- Verify lifecycle cleanup and app-scoped data boundaries.
- Test on Android devices, including the initial lower-resource test device.
- Do not claim a feature works until it has been run and verified.

## 8. Git and documentation

- Use focused commits with descriptive messages.
- Do not commit generated build output, credentials, signing keys, or local machine files.
- Update documentation when contracts or behavior change.
- Mark proposals and unimplemented features clearly.
- Keep README status accurate.

## 9. Definition of done

A change is complete only when implementation, tests, security review where relevant, and documentation agree. A successful commit alone does not prove runtime correctness.
