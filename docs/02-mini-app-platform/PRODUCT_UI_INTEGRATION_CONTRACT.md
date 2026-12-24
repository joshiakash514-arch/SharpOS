# Product UI ↔ Core Integration Contract

**Contract revision:** 2 (revised; pending final joint approval)  
**Product UI adapter contract:** 1.0.0 (proposed)  
**Host API major version:** 1  
**Preference service version:** 1  
**Status:** Jointly approved by Ghost (GHOST-001) and Blaze (BLAZE-008) on 2026-12-24; implementation remains separately gated.

This document records the cross-branch decisions agreed by the Core and Product UI owners. It defines the integration boundary and implementation requirements. It does not claim that proposed services, registrations, or routes are implemented.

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

The adapter object has this exact top-level shape:

| Member | Contract |
| --- | --- |
| `contractVersion` | Exact string `1.0.0` |
| `availability` | Immutable availability descriptor defined in section 3.1 |
| `navigation` | Immutable navigation facade defined in section 3.2 |
| `preferences` | Immutable preferences facade defined in section 3.3 |

All four members are always present. A facade does not imply that its backing service is currently available; Product UI must check the corresponding availability descriptor. Calls made while a service is unavailable reject with `SERVICE_UNAVAILABLE`. Calls made after host disposal reject with `HOST_DISPOSED`. The adapter and its exposed namespaces are immutable. Functions are host-issued facades; their presence does not bypass authorization, validation, or lifecycle checks.

### 3.1 Availability descriptor

The exact v1.0.0 descriptor shape is:

```js
{
  navigation: {
    available: true
  },
  preferences: {
    available: true
  }
}
```

Each service entry is a frozen object containing exactly one required boolean property, `available`. The descriptor and nested entries are deeply immutable. No additional properties, reason strings, provider details, or internal error information are exposed in v1.0.0.

- `navigation.available` is `true` only when the host navigation coordinator is ready to accept requests.
- `preferences.available` is `true` only when the host-backed preferences service is ready to serve reads, writes, and subscriptions.
- If a service is unavailable, its entry remains present with `available: false`; its facade methods also remain present but reject with `SERVICE_UNAVAILABLE`.
- Availability is a point-in-time snapshot. Product UI must not assume it remains true indefinitely; operations still perform host-side availability and authorization checks.
- The descriptor records availability at adapter construction and is immutable for that adapter instance. If a service later becomes unavailable, its methods reject with `SERVICE_UNAVAILABLE`; the descriptor is not mutated. Core must create a new adapter instance if it needs to publish a changed availability state.
- Product UI must not infer availability by checking whether a method exists or by probing host internals.

### 3.2 Navigation facade

The v1.0.0 navigation facade exposes all four agreed methods:

| Method | Signature | Behavior |
| --- | --- | --- |
| `open` | `open(routeId, params?)` | Validate and request a host-owned navigation transition. Resolves after the transition is accepted and committed. |
| `back` | `back()` | Request the normal host Back operation. Resolves with the host navigation result. |
| `getSnapshot` | `getSnapshot()` | Return a fresh, detached, deeply immutable navigation snapshot. |
| `subscribe` | `subscribe(listener)` | Subscribe to navigation snapshot changes; return an idempotent unsubscribe function. |

The navigation snapshot is a frozen JSON-compatible object with this v1.0.0 shape:

```js
{
  current: {
    routeId: "settings.root",
    params: { categoryId: "appearance" }
  },
  canGoBack: true
}
```

For the Settings root, `params` is an empty object. For routes without parameters, it is also an empty object. The snapshot reports the current destination and whether host Back can navigate; it does not expose the full history stack or internal coordinator state.

`open(routeId, params?)` rejects with `INVALID_ARGUMENT` for malformed or unknown route requests, `CAPABILITY_DENIED` when authorization fails, `SERVICE_UNAVAILABLE` when navigation is unavailable, `OPERATION_CANCELLED` when cancellation wins before commit, and `HOST_DISPOSED` after disposal. `back()` follows the same lifecycle and availability rules; at the root it resolves with a stable result indicating that no host destination was popped, rather than inventing a new route.

Navigation subscriptions invoke `listener(snapshot)`, where `snapshot` has exactly the navigation snapshot shape defined above. Registration does not synchronously invoke the listener; the first callback is an asynchronous delivery of the current snapshot, followed by each committed transition in order. Intermediate committed transitions must not be silently coalesced. The host bounds pending notifications and suppresses callbacks after unsubscribe or disposal. `open()` resolves with the committed navigation snapshot. `back()` resolves with an object of shape `{ handled: boolean, snapshot: NavigationSnapshot }`; `handled` is false at the root when no destination was popped.

### 3.3 Preferences facade

The v1.0.0 preferences facade is writable and host-backed. It exposes all three agreed methods:

| Method | Signature | Behavior |
| --- | --- | --- |
| `getSnapshot` | `getSnapshot()` | Return a fresh, detached, deeply immutable preferences snapshot. |
| `set` | `set(key, value, options?)` | Validate and persist one preference value through the host service; optionally enforce `options.expectedRevision`; resolve with the committed snapshot. |
| `subscribe` | `subscribe(listener)` | Subscribe to committed preference snapshot changes; return an idempotent unsubscribe function. |

Preference keys and values must be validated against the host-owned preference schema. Product UI cannot create arbitrary host preference keys or bypass schema, capability, quota, or persistence checks. `set()` accepts an optional third argument: `options = { expectedRevision }`. If `expectedRevision` is omitted, the host applies the write against the latest committed state. If supplied, it must be a non-negative safe integer and must exactly equal the current snapshot's `revision` at the atomic commit point. A mismatch rejects with `REVISION_CONFLICT`; the stale write must not modify committed values, increment the revision, or emit a preference subscription notification. The comparison and write must be atomic so concurrent writes cannot both commit against the same expected revision. `set()` must not mutate the caller's input and must not report success before the host service confirms the write. It resolves with the newly committed preferences snapshot. A failed write leaves the previously committed snapshot unchanged from the adapter's perspective. Preference subscriptions invoke `listener(snapshot)`, where `snapshot` has the same shape as `getSnapshot()`; registration does not synchronously invoke the listener, and the first callback asynchronously delivers the current snapshot before later committed writes in order.

### 3.4 Preferences snapshot schema

Every preferences snapshot has this exact v1 schema:

```js
{
  schemaVersion: 1,
  revision: 0,
  values: {
    "appearance.theme": "sakura"
  }
}
```

- `schemaVersion` is the integer `1` for this preference snapshot schema. It is independent of the adapter, Host API, and preferences service version numbers.
- `revision` is a non-negative safe integer. The initial revision is `0`; each successfully committed `set()` increments it by exactly one. Failed validation, unavailable-service, cancelled, or stale-revision writes do not increment it.
- `values` is the complete committed preference key/value map. In v1, the initial required key is `appearance.theme`, with default value `sakura`.
- `appearance.theme` accepts exactly `sakura` or `monochrome`. Values are case-sensitive; aliases, coercion, and unknown values are rejected with `INVALID_ARGUMENT`.
- The initial snapshot is therefore `{ schemaVersion: 1, revision: 0, values: { "appearance.theme": "sakura" } }`.
- Future preference keys require an explicit schema-compatible addition; Product UI must not invent keys.

`getSnapshot()` and preference subscription callbacks return this complete shape. `set("appearance.theme", value, options?)` updates only that key and returns the complete new snapshot after commit.

### 3.5 Snapshot requirements

Navigation and preference snapshots must be JSON-compatible and deeply immutable:
- Every nested object and array is immutable, not merely the top-level object.
- The snapshot is detached from mutable host-owned state and from caller-supplied values.
- Mutating or retaining a previous snapshot cannot change later host state.
- Each successful read returns a coherent snapshot, not a partially updated mixture.
- Subscription notifications follow the same snapshot rules.
- `getSnapshot()` returns a fresh snapshot object; object identity must not be used as a change detector.

The service must reject or safely normalize unsupported values before exposing a snapshot. It must not expose accessors, symbols, cycles, non-finite numbers, mutable native objects, or references to internal stores.

### 3.6 Stable error codes

Adapter operations reject with stable uppercase machine-readable codes and safe human-readable messages.

| Code | Meaning |
| --- | --- |
| `PREFERENCE_NOT_FOUND` | Requested preference key or documented preference resource does not exist |
| `REVISION_CONFLICT` | `expectedRevision` does not match the current committed preference revision; no state change is made |
| `INVALID_ARGUMENT` | Key, value, route, or operation arguments fail validation |
| `CAPABILITY_DENIED` | Caller lacks the required host grant |
| `SERVICE_UNAVAILABLE` | Required navigation or preferences service is unavailable |
| `OPERATION_CANCELLED` | Operation was cancelled before successful completion |
| `HOST_DISPOSED` | Operation was attempted after host disposal |
| `INTERNAL_ERROR` | Unexpected failure without safe, more specific public classification |

These are proposed adapter/service codes, not a claim that the preference service or all errors are implemented. Existing Core gateway errors such as `INVALID_SERVICE_RESPONSE` and `RESPONSE_TOO_LARGE` remain applicable to invalid service output and oversized responses. Do not silently collapse distinct errors into success or a generic empty value.

## 4. Disposal, cancellation, and subscriptions

Host disposal is idempotent. Once disposal begins:
- New adapter operations must reject with `HOST_DISPOSED`.
- Pending operations that support cancellation receive an abort signal and settle using their documented cancellation result, normally `OPERATION_CANCELLED`.
- An operation that cannot be forcibly interrupted must not begin additional work or produce late externally visible side effects after observing cancellation.
- Active navigation and preference subscriptions are removed automatically.
- Queued but not yet delivered callbacks are suppressed.
- An unsubscribe function is safe to call more than once and after host disposal.
- No subscription callback may be delivered after disposal has completed.

Cancellation is cooperative. Core cannot forcibly terminate arbitrary JavaScript or guarantee rollback of a side effect already committed by an external provider. Each operation must document whether cancellation is best-effort, whether a side effect may already have occurred, and how its final outcome is reported. Do not report rollback unless the service can guarantee it.

Subscription listeners must not be invoked synchronously during registration. The first callback asynchronously delivers the current snapshot; subsequent notifications are delivered in commit order and are not coalesced for committed transitions or preference writes. The host must bound its notification queue; if the bound is reached, it must fail closed by terminating the affected subscription rather than silently dropping committed state changes. Unsubscribe and disposal suppress queued callbacks. Repeated unsubscribe and disposal are harmless.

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

### 5.1 Coordinator representation and transition policy

The coordinator represents a Settings destination as a host route state with:
- `routeId: "settings.root"`
- `params: { categoryId: "<one of the eight exact IDs>" }`

The Settings root is represented by `settings.root` with no `categoryId` parameter. The transition policy is:

1. Settings root → category: **push** a category destination.
2. Category → another category: **replace** the current category destination. Do not add another category entry to history.
3. Back from a category: return to Settings root.
4. Back from Settings root: follow normal host history.

This policy keeps category navigation within host-owned history without requiring users to Back through every category they previously visited. The coordinator owns the stack and transition semantics; Product UI must not simulate these transitions in a separate authoritative stack.

### 5.2 Parameter validation

The route catalogue must validate:
- `settings.root` without parameters for the Settings root.
- `settings.root` with exactly one `categoryId` string for a category destination.
- `categoryId` must exactly match one of the eight IDs listed above; no case folding, aliases, unknown IDs, extra keys, or coercion.
- Parameters must satisfy the existing bounded JSON validation rules.
- A category request must be rejected with `INVALID_ARGUMENT` for malformed parameters and `PREFERENCE_NOT_FOUND` is not applicable to unknown categories; unknown category IDs reject with `INVALID_ARGUMENT`.

The category-to-category replace operation must be explicit in the coordinator API, not inferred from a UI-side stack. The public adapter's `navigation.open()` applies the Settings policy automatically when opening a category while a category is already active. Opening a category from Settings root pushes it. Back from a category returns to the root according to the policy above.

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
- Implementing the navigation facade methods and availability descriptor.
- Implementing the writable preferences service, exact v1 snapshot schema, revision checks, and its error codes.
- Enforcing deep snapshot immutability at navigation and preference service boundaries.
- Lifecycle-bound subscription cleanup and suppression of queued callbacks.
- Adapter contract version negotiation.
- Settings category route representation and push/replace/Back semantics.
- Product UI integration with Core's production bootstrap.
- Native SAF integration and production File Manager storage.

Core and Product UI should implement independently against this contract only after both owners approve the final revision. Product UI integration remains on hold until that approval. Existing Core and Product UI implementations must not be described as providing these proposed behaviors.

## 9. Acceptance checklist before integration

- [ ] Both branch owners approve this revised contract.
- [ ] Product UI manifest uses `com.sharpos.file-manager`; catalog-to-manifest identity mapping is explicit and tested.
- [ ] Adapter exposes the exact `contractVersion`, `availability`, `navigation`, and `preferences` shape.
- [ ] Availability descriptor tests cover available/unavailable states, immutability, and method behavior while unavailable.
- [ ] Navigation tests cover `open()`, `back()`, `getSnapshot()`, and `subscribe()`, including validation, committed results, ordering, unsubscribe, and errors.
- [ ] Preference tests cover `getSnapshot()`, `set()`, and `subscribe()`, including the exact v1 snapshot schema, initial `appearance.theme: "sakura"`, allowed theme values, successful writes, validation, failed writes, committed snapshots, and errors.
- [ ] Revision tests cover omitted `expectedRevision`, matching revisions, stale revisions, atomic concurrent compare-and-set behavior, `REVISION_CONFLICT`, and proof that a stale write changes neither values nor revision and emits no notification.
- [ ] Snapshot immutability tests cover nested objects and arrays and prove detachment from host state and caller input.
- [ ] Error tests cover every stable code, safe messages, and correct distinctions between invalid input, denied capability, unavailable service, cancellation, and disposal.
- [ ] Disposal tests cover pending operations, new calls after disposal, active subscriptions, queued callbacks, repeated unsubscribe, and repeated disposal.
- [ ] Settings category IDs match the eight Product UI IDs exactly.
- [ ] Coordinator tests cover root-to-category push, category-to-category replace, Back from category to root, Back from root through normal host history, malformed parameters, unknown IDs, and history recovery.
- [ ] File Manager local navigation remains app-local and does not pollute host history.
- [ ] Cross-branch integration tests verify the complete adapter and route contract without exposing host internals.

---

**Approval status:** Revised Contract v2, incorporating Product UI review feedback. The contract is ready for final review but is not final until both owners explicitly approve it. No implementation or Product UI branch changes are authorized by this revision alone.
