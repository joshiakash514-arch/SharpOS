# Product UI ↔ Core Integration Contract

**Contract revision:** 2 (proposed; pending joint approval)  
**Product UI adapter contract:** 1.0.0 (proposed)  
**Host API major version:** 1  
**Preference service version:** 1  
**Status:** Design agreement recorded; implementation not authorized by this document.

This document records the cross-branch decisions agreed by the Core and Product UI owners. It defines the integration boundary and unresolved implementation details. It does not claim that proposed services, registrations, or routes are implemented.

## 1. Version domains

These versions are independent and must not be conflated:

| Contract | Version | Meaning |
| --- | --- | --- |
| Integration contract revision | 2 | Revision of this cross-branch design document |
| Product UI adapter | 1.0.0 | Shape and behavior of the object injected by Core into Product UI |
| Host API | 1 | Public host-to-mini-app API major version |
| Preferences service | 1 | Version of the preferences service contract |
| Mini-app manifest | 1 | Manifest schema version; independent of app version |

The adapter version uses semantic versioning. Backward-compatible optional additions may increment the minor version; backward-compatible clarifications or fixes may increment the patch version. Removing, renaming, or changing the meaning of a required member is breaking and requires adapter major version 2. Core must check compatibility before mounting Product UI. It must not silently provide a different contract under the same version.

Host API and service versions remain separately negotiated at their respective boundaries. A change to one version domain does not automatically change the others.

## 2. File Manager identity

The Product UI branch currently has a File Manager catalog ID of `file-manager`; it does not yet contain a separately registered mini-app manifest. Core does not currently register a File Manager manifest either.

The proposed shared manifest ID is:

`com.sharpos.file-manager`

Before integration, Product UI must update its manifest identity and verify that catalog metadata, manifest identity, and Core's trusted built-in registration all refer to this exact ID. The catalog ID `file-manager` may remain a UI-local key; it must not be mistaken for the globally stable manifest ID. No aliasing or implicit ID conversion is permitted at the trust boundary.

Core must not authorize the proposed ID as registered until a real manifest and trusted built-in definition are supplied and validated. This proposal does not create that registration.

## 3. Product UI adapter v1.0.0

Core injects a narrow, host-owned adapter into Product UI. Product UI must not receive the service registry, capability authority, raw native plugin handles, or unrestricted filesystem access.

The v1.0.0 adapter surface is:

| Member | Contract |
| --- | --- |
| `contractVersion` | Exact string `1.0.0` |
| `navigation.open(routeId, params?)` | Request host navigation; Core validates route and parameters and owns history |
| `preferences.getSnapshot()` | Return a fresh, deeply immutable preferences snapshot |
| `preferences.subscribe(listener)` | Subscribe to validated snapshot changes; return an idempotent unsubscribe function |

The adapter and its exposed namespaces are immutable. Functions are host-issued facades; their presence does not bypass authorization, validation, or lifecycle checks. Core must not expose optional capabilities as apparently available methods when the corresponding service is unavailable. If preferences are unavailable, the adapter contract must expose that state explicitly through a documented capability/availability descriptor rather than allowing Product UI to probe internals. The exact descriptor shape must be finalized in the adapter schema before implementation.

### 3.1 Snapshot requirements

A preference snapshot must be JSON-compatible and deeply immutable:
- Every nested object and array is immutable, not merely the top-level object.
- The snapshot is detached from mutable host-owned state.
- Mutating or retaining a previous snapshot cannot change later host state.
- Each successful read returns a coherent snapshot, not a partially updated mixture.
- Subscription notifications follow the same snapshot rules.

The service must reject or safely normalize unsupported values before exposing a snapshot. It must not expose accessors, symbols, cycles, non-finite numbers, mutable native objects, or references to internal stores.

### 3.2 Preference errors

Preference failures use stable uppercase machine-readable codes and safe human-readable messages.

| Code | Meaning |
| --- | --- |
| `PREFERENCE_NOT_FOUND` | Requested preference key or documented preference resource does not exist |
| `INVALID_ARGUMENT` | Key, value, or operation arguments fail validation |
| `CAPABILITY_DENIED` | Caller lacks the required host grant |
| `SERVICE_UNAVAILABLE` | Preference service is unavailable |
| `OPERATION_CANCELLED` | Operation was cancelled before successful completion |
| `HOST_DISPOSED` | Operation was attempted after host disposal |
| `INTERNAL_ERROR` | Unexpected failure without safe, more specific public classification |

These are proposed preference-service codes, not a claim that the preference service or these errors are implemented. Existing Core gateway errors such as `INVALID_SERVICE_RESPONSE` and `RESPONSE_TOO_LARGE` remain applicable to invalid service output and oversized responses. Do not silently collapse distinct errors into success or a generic empty value.

## 4. Disposal, cancellation, and subscriptions

Host disposal is idempotent. Once disposal begins:
- New adapter operations must reject with `HOST_DISPOSED`.
- Pending operations that support cancellation receive an abort signal and settle using their documented cancellation result, normally `OPERATION_CANCELLED`.
- An operation that cannot be forcibly interrupted must not begin additional work or produce late externally visible side effects after observing cancellation.
- Active subscriptions are removed automatically.
- Queued but not yet delivered callbacks are suppressed.
- An unsubscribe function is safe to call more than once and after host disposal.
- No subscription callback may be delivered after disposal has completed.

Cancellation is cooperative. Core cannot forcibly terminate arbitrary JavaScript or guarantee rollback of a side effect already committed by an external provider. Each operation must document whether cancellation is best-effort, whether a side effect may already have occurred, and how its final outcome is reported. Do not report rollback unless the service can guarantee it.

Subscription listeners must not be invoked synchronously during registration. Delivery ordering, coalescing, and queue bounds must be documented by the preference service before implementation.

## 5. Settings navigation

The five existing top-level route IDs remain unchanged:

- `home.dashboard`
- `app-library.root`
- `recent-apps.root`
- `settings.root`
- `mini-app.launch`

The eight existing Product UI Settings category IDs are preserved exactly:

- `appearance`
- `apps`
- `permissions`
- `storage`
- `notifications`
- `security`
- `system`
- `about`

Each category is a host-owned nested Settings destination. Category navigation participates in the same host-owned history and Back behavior as other navigation. Product UI renders the selected category but does not maintain an independent authoritative navigation stack.

### 5.1 Proposed coordinator representation

The coordinator represents a Settings destination as a host route state with:
- `routeId: "settings.root"`
- `params: { categoryId: "<one of the eight exact IDs>" }`

The Settings root is represented by `settings.root` with no `categoryId` parameter. A category entry is a distinct history entry. Opening a category from the root pushes that category; opening another category from a category pushes the new category unless the final navigation policy explicitly defines a replace operation. Back from a category returns to the previous host history entry. Back at the Settings root follows the existing host-history policy.

The route coordinator, not Product UI, owns this state and history. The exact method for returning from a category to Settings root (push, replace, or parent-pop) must be settled in the navigation API before implementation; the invariant is that Back behavior is deterministic and host-owned.

### 5.2 Parameter validation

The route catalogue must validate:
- `settings.root` without parameters for the Settings root.
- `settings.root` with exactly one `categoryId` string for a category destination.
- `categoryId` must exactly match one of the eight IDs listed above; no case folding, aliases, unknown IDs, extra keys, or coercion.
- Parameters must satisfy the existing bounded JSON validation rules.
- A category request must be rejected with a stable invalid-argument or not-found error if malformed or unknown.

This is a proposed route contract. The current Core route catalogue accepts no parameters for `settings.root`; it does not yet implement category destinations. The current coordinator therefore must not be treated as already supporting this nested contract.

## 6. Navigation ownership

Core owns route validation, authorization, history, transition serialization, Back behavior, and destination availability. Product UI owns rendering and local presentation state inside the active destination. File Manager's internal folders, selected item, dialogs, list/grid mode, and other app-local screens remain local to File Manager and do not become host route IDs unless separately approved.

The five existing route IDs must not be renamed or repurposed as part of this integration. Settings category IDs are not new top-level route IDs; they are validated parameters of the Settings destination.

## 7. File Manager boundary

File Manager continues to use an injected asynchronous storage adapter. It must not access browser filesystem APIs, Capacitor plugins, Android APIs, raw filesystem paths, or native bridge objects directly.

The Core-controlled File Manager storage service is a privileged first-party integration. It must authorize the exact registered manifest identity on every operation and expose scoped operation results only. Android Storage Access Framework picker integration, URI grant persistence/validation, and provider operations remain host-owned. The Product UI mock adapter is not a production storage implementation.

The existing Product UI mock method names and result shapes are provisional until a separate File Manager storage contract finalizes conflicts, cancellation, provider limitations, partial results, quotas, URI grant revocation, and operation semantics. This document does not finalize those storage methods.

## 8. Explicit implementation boundaries

The following are agreed design requirements but are not implemented merely by approving this document:
- Registering the File Manager manifest under `com.sharpos.file-manager`.
- Implementing the preference service and its error codes.
- Enforcing deep snapshot immutability at the preference service boundary.
- Lifecycle-bound subscription cleanup and suppression of queued callbacks.
- Adapter contract version negotiation and availability descriptors.
- Settings category route representation and exact transition semantics.
- Product UI integration with Core's production bootstrap.
- Native SAF integration and production File Manager storage.

Core and Product UI should implement independently against this contract only after both owners approve the final revision. Product UI integration remains on hold until that approval. Existing Core and Product UI implementations must not be described as providing these proposed behaviors.

## 9. Acceptance checklist before integration

- [ ] Both branch owners approve this contract revision.
- [ ] Product UI manifest uses `com.sharpos.file-manager`; catalog-to-manifest identity mapping is explicit and tested.
- [ ] Adapter exposes and checks contract version `1.0.0`.
- [ ] Preference snapshot immutability tests cover nested objects and arrays and prove detachment from host state.
- [ ] Preference error codes and message safety are tested.
- [ ] Disposal tests cover pending operations, new calls after disposal, subscriptions, queued callbacks, and repeated unsubscribe/dispose.
- [ ] Settings category IDs match the eight Product UI IDs exactly.
- [ ] Coordinator tests cover category push/replace/parent behavior, Back, malformed parameters, unknown IDs, and history recovery.
- [ ] File Manager local navigation remains app-local and does not pollute host history.
- [ ] Cross-branch integration tests verify the adapter and route contract without exposing host internals.

---

**Approval status:** Proposed Contract v2. Core has recorded the agreed design direction, but this document is not final until both owners approve it. No implementation or Product UI branch changes are authorized by this proposal alone.
