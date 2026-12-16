# SharpOS Roadmap

This roadmap describes intended phases, not completed functionality. SharpOS is an Android-first host platform for mini-applications, not a launcher or replacement operating system.

## Phase 0 — Product and architecture foundation
- [x] Create the repository README.
- [x] Establish initial documentation and source directories.
- [x] Define SharpOS as a host application platform.
- [ ] Finalize host, runtime, manager, registry, and service contracts.
- [ ] Define the mini-app manifest schema.
- [ ] Approve the initial design system.
- [ ] Record Android compatibility targets.

## Phase 1 — Host application skeleton
- [ ] Configure Vite and the JavaScript module structure.
- [ ] Add the initial HTML, CSS, and JavaScript entry points.
- [ ] Configure the Capacitor Android shell.
- [ ] Verify a minimal installable Android host build.

## Phase 2 — Platform core
- [ ] Implement host bootstrap and navigation.
- [ ] Implement the mini-app registry.
- [ ] Implement mini-app discovery and validation.
- [ ] Implement mini-app open/close lifecycle.
- [ ] Define and test the host API boundary.

## Phase 3 — First-party mini-apps
- [ ] Select a small initial set of mini-apps.
- [ ] Implement each mini-app against the documented contract.
- [ ] Add shared UI components and services where justified.
- [ ] Test mini-apps independently and inside the host.

## Phase 4 — Native integration and hardening
- [ ] Add only necessary Android integrations.
- [ ] Review capability grants, data handling, and WebView boundaries.
- [ ] Test lifecycle, memory use, and compatibility on target devices.

## Phase 5 — Release preparation
- [ ] Add versioning and release notes.
- [ ] Complete installation and regression testing.
- [ ] Document build, signing, and release procedures.
