# Native Desks architecture

**Design target.** These are responsibilities and observable outcomes. The host implementation, transport, storage and test infrastructure remain unverified until [00](specs/00-host-discovery.md). Use the [proposal’s evidence](../desks.md#evidence-and-limits) as leads. The separate [Explorer](../../README.md) has no live host bridge.

## Ownership and persistence

| Owner | Durable state | Invariant |
| --- | --- | --- |
| Pana account and installed library | Installed IDs, current names, icons, launch order, grants, accessible notes and uploads | Look up through existing owners. A pin or desk cannot confer a grant. |
| Account desk service | Stable desk identity, name, membership, saved view references, one-level stacks, archive state and approved excerpts | The same desk link resolves across signed-in devices with current access. |
| Account notification service | Per-trick event rules, inbox event identity and read state | One record per account, source and event. Read status converges across devices. |
| Device, scoped to account | Ordered favorites, positions by desk and placement, last desk, focus target, optional home selection and presentation settings | Phone and desktop may arrange the same desk differently. Switching accounts never reuses another account’s state. |
| Device delivery | Platform permission, banner and sound choices, count visibility, preview visibility and snooze deadline | A device can suppress delivery without changing another device’s inbox. Apply host quiet hours. |
| Owning trick or file service | Records, drafts, current destinations, access and authorized media | Desks retains references. The owner remains authoritative for content and availability. |

Use host persistence and identity conventions verified in 00. Default to the existing home, no inferred pins, no automatic subscriptions, silent delivery and hidden details. Introduce new state additively. Never reinterpret existing launcher ordering as favorites. Keep existing installations, cards and permissions usable when the new surface is disabled.

## Logical interfaces

The names below describe operations for implementation and tests. Bind them to real host code during discovery. If a needed operation is absent, document the smallest host extension and its owning specification.

| Operation | Input and authority | Result and failure behavior |
| --- | --- | --- |
| List and launch | Active identity, installed ID, optional declared destination and return target | Read current launcher metadata. Revalidate grants and view parameters. Report successful navigation, unavailable target or retryable failure. Restore focus on close. |
| Edit pins | Account, device, ordered installed IDs | Persist local order without modifying the installed list, desk membership or subscriptions. Reconcile unavailable entries before rendering. |
| Read and edit desks | Account, desk ID, observed revision, requested change and retry identity | Return the updated desk and affected placement IDs, or conflict, unavailable or failure. Apply membership edits atomically. |
| Resolve a reference | Desk membership, owner and source key, intended action | Check current access before showing content, continuing, opening or downloading. Return a permitted view, a temporary download or a safe unavailable state. |
| Ingest and read alerts | Trusted source trick, declared category, stable event ID, optional destination and reply correlation | Apply account rules once. Return the same inbox record on retry. Read mutations target that record or the observed inbox set. |
| Present priority | Inbox identity, user preferences, current device policy and source status | Show at most one eligible interruption per device and event, except an explicitly requested snooze repeat. |
| Review and save Rewind | Authorized draft, selected candidates, target desk or new name, observed revision and save identity | Validate candidates again, commit one change and return the resulting desk ID. Retry returns the original result. |

### Launch and reference resolution

1. Resolve the installed trick under the signed-in identity through the host launcher. Rail, dock, palette, desk, inbox and cards use the same access decision.
2. For a supported view, use only declared parameters checked by its owner. Show **Continue** only for a valid owner-supplied destination. For a trick without view support, offer its normal home. For an explicit missing item, explain the failure and offer recovery.
3. Recheck before revealing a preview or using a link. On revocation, remove sensitive titles, previews, actions and transient access material. Keep a neutral slot where recovery is possible. Never retain access tickets in desk records, logs or screenshots.
4. Return to the originating desk, stack and control when still available. Otherwise focus the containing list or desk selector. A screen description cannot restore unsaved trick state.

### Synchronization and recovery

- **Local layout.** Key positions by account, device, desk and stable placement. Keep occupied positions and intentional gaps. Append newly synced items in stable membership order after the last assigned slot. Explicit arranging or grouping may occupy gaps. Reflow is a projection of those slots. Only an intentional edit changes saved positions.
- **Shared edits.** Validate membership, ownership and the observed version on write. A move changes both desks together. On stale state, refresh and show the changed items before reapplying conflicting edits. Preserve unaffected placements and local gaps. A rejected change leaves prior layouts intact.
- **Lost responses.** Reuse a stable operation identity through retry and reconcile the authoritative result before replaying side effects. Keep local placement intent until acknowledged. Apply it once against returned IDs. Recover pending local layout work after restart without creating another shared record.
- **Disconnected or revoked.** Show retry for a transient failure. Withhold unverified sensitive content. Clear account-specific rendered state on sign-out and recheck access on return. An archived desk retains its references and layout, suspends previews and falls back to the list when active.
- **Delivery.** Process only explicit categories from trusted sources. Ignore generic refreshes and chat text. Deduplicate before counting, reconcile a related Pana reply before interrupting, and mark read only after confirmed navigation or an explicit read action. Recheck permission, source availability and resolution when snooze expires.
- **Rewind.** A draft holds candidate references and selection only. Save the selected membership atomically with the originating device’s placement intent. Keep positions device-local. Cancel discards the draft. A card carries a declared identifier and requires fresh ownership validation.

## Host findings

Specification 00 owns this section. Until reviewed, all entries are **Unverified**. Replace each row with evidence tied to repository, revision, path and symbol or observed test, outcome, gap and dependent assignment. Record exact setup and verification commands, test data boundary and recovery procedure alongside the table.

| Capability | Initial state | Consumers |
| --- | --- | --- |
| Checkout, entry points, host instructions, build and test harness | Unverified | 01–08 |
| Identity, grants, launcher order, search, focus and navigation | Unverified | 01, 02, 05, 06 |
| Account and device storage, conflict handling, migrations and rollback | Unverified | 01–08 |
| Event producers, rules, read receipts, reply correlation and delivery | Unverified | 03, 04 |
| Responsive shell, token version, overlays, chat and composer | Unverified | 01–08 |
| Declared views, resumable links, Notepad, uploads and revocation | Unverified | 05–08 |
| Chat actions, card routing, draft ownership and retry handling | Unverified | 08 |

Prove existing behavior from the host source or a reproducible observation. Mark a verified gap as **Missing** with the proposed addition. Leave uncertain claims **Unverified** and record the blocker. Recheck relevant evidence when the host revision changes.
