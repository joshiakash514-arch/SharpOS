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
- [x] Define design-system principles.
- [x] Define testing and release strategies.
- [ ] Review documentation for consistency and approve remaining open decisions.
- [ ] Finalize Android toolchain and minimum supported API level.
- [ ] Approve brand identity and concrete design tokens.

## Phase 1 — Host application skeleton

- [ ] Initialize Vite and JavaScript ES modules.
- [ ] Add the HTML, CSS, and JavaScript entry points.
- [ ] Configure the Capacitor Android project.
- [ ] Pin and document compatible build-tool versions.
- [ ] Build and install a minimal host APK on the initial Android test device.

## Phase 2 — Platform core

- [ ] Implement host bootstrap and navigation.
- [ ] Implement manifest parsing and validation.
- [ ] Implement the app registry and discovery rules.
- [ ] Implement the mini-app manager and lifecycle transitions.
- [ ] Implement the runtime context and host API.
- [ ] Implement capability enforcement and app-scoped storage.
- [ ] Add contract and integration tests.

## Phase 3 — First-party mini-apps

- [ ] Select a small initial set of mini-apps.
- [ ] Implement each mini-app against the documented contract.
- [ ] Add shared UI components only where they provide real reuse.
- [ ] Test mini-apps independently and inside the host.

## Phase 4 — Native integration and hardening

- [ ] Add only necessary Android integrations.
- [ ] Review native plugins and Android permissions.
- [ ] Test process death, memory pressure, storage limits, and lifecycle recovery.
- [ ] Review threat model and security claims against implementation.

## Phase 5 — Release preparation

- [ ] Finalize application identity and versioning.
- [ ] Complete device compatibility and regression testing.
- [ ] Document signing and release procedures.
- [ ] Choose a distribution channel.
- [ ] Produce and verify a signed release artifact.

## Scope discipline

The Sakura loading-screen animation and other visual concepts remain future design considerations until explicitly scheduled. They must not delay core architecture or be treated as implemented.
