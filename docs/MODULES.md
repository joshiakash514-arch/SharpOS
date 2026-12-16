# SharpOS Module Registry

## Status
No feature modules have been approved or implemented yet.

## Module contract
Each module should document:
- Purpose and user-facing responsibility
- Entry point and lifecycle
- Public interface
- Dependencies on core services or other modules
- Data it stores or accesses
- Required Android permissions or capabilities
- Tests and security considerations

## Boundary rules
- Modules must not directly manipulate another module's private state.
- Shared functionality belongs in core, services, or components.
- Device access must go through an explicit service or capability boundary.
- A module must not execute arbitrary downloaded JavaScript in the main application WebView.

Add modules here only after their purpose and boundaries are agreed.
