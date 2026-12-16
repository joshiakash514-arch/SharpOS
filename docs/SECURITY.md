# SharpOS Security Model

## Status

Initial security principles for the host and its mini-app ecosystem. A detailed threat model is required before sensitive capabilities are implemented.

## Trust model

SharpOS is the host application. Mini-apps are feature modules running within the host environment. They should be treated as separate trust boundaries even when their code is bundled in the same Android application.

The host is responsible for validating mini-app metadata and controlling access to shared services.

## Principles

1. Request only Android permissions genuinely needed by a feature.
2. Expose native capabilities through narrow, documented host APIs.
3. Give each mini-app only the capabilities it needs.
4. Do not expose host internals or another mini-app's private state.
5. Validate data crossing mini-app, service, and native boundaries.
6. Do not execute arbitrary downloaded JavaScript as trusted code in the main WebView.
7. Treat imported files, external links, and network responses as untrusted.
8. Keep secrets out of source control and client-side bundles.
9. Store only necessary data and document its retention.
10. Review dependencies and update them deliberately.

## Important limitation

Mini-apps bundled into one WebView/JavaScript runtime are not automatically isolated like separate Android processes. JavaScript module boundaries alone are not a strong security sandbox. The architecture must not promise hard isolation unless a separately designed and tested mechanism provides it.

## Scope

SharpOS can protect data and settings managed by SharpOS. It cannot claim to secure or control the entire Android operating system.
