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

## Installed Desktop implementation

The approved Development target is `com.juanelojga.desktop` in `juanelojga/pana-desktop`. The tables above describe the host objectives. The installed trick can implement the following paths today. See [Progress](PROGRESS.md#installed-trick) for the decision and per-criterion limits.

The Backstage package and local preview both call `start(sdk)`. That entry point mounts [App.svelte](../../src/desktop/App.svelte) with a fresh session. Restarting Desktop unmounts the previous app and releases its listeners, timers and media requests. The [SDK types](../../src/desktop/types/sdk.ts) describe the queries and events Desktop uses.

Svelte 5 tracks UI state with runes. Each successful refresh replaces the workspace snapshot. A newer refresh supersedes older responses, while a session reset also invalidates pending actions. Keep SDK objects and transient access data out of device preferences.

| Responsibility | Implementation and checks |
| --- | --- |
| Runtime and access | [Vite](../../vite.config.js) packages [Desktop](../../src/desktop/main.ts) separately from Explorer. [app.py](../../com.juanelojga.desktop/backend/app.py) declares handlers, generates the manifest and enforces owner access for each call. [store.py](../../com.juanelojga.desktop/backend/store.py) keeps one SQLite database per installation and an opaque namespace for this browser. Migrations append in order. The packaged runtime opens one immediate transaction per call. |
| Launch and return | [Library](../../src/desktop/features/library/Library.svelte) projects the verified list in supplied order. [Session](../../src/desktop/state/session.svelte.ts) delegates installed IDs to the host when supported and offers chat explicitly otherwise. The host owns the global shortcut, split view, composer and actual cross-trick navigation. |
| Activity | [Alerts](../../com.juanelojga.desktop/backend/alerts.py) records opted-in library and request changes. [Delivery](../../src/desktop/services/delivery.ts) rechecks permissions, local preferences, quiet time, snooze, resolution and read state before displaying a banner. Desktop cannot subscribe to another trick's internal events. |
| Membership and recovery | [Desk edits](../../com.juanelojga.desktop/backend/desks.py) validate revisions and write shared changes and a receipt together. [Organization](../../com.juanelojga.desktop/backend/organization.py) implements guarded inverses. [Workspace](../../src/desktop/services/workspace.ts) stores device positions and the outstanding operation identity, recovers lost replies and maps history entries to in-memory views. There is no shared write on resize. |
| Notes, files and review | [References](../../com.juanelojga.desktop/backend/references.py) limits the availability of Pana-confirmed references. [Media](../../src/desktop/services/media.ts) uses a fresh SDK-authorized element. [Rewind](../../com.juanelojga.desktop/backend/rewind.py) accepts opaque candidates against a pending owner request and checks their current versions on save. The [review screen](../../src/desktop/features/desks/Review.svelte) submits only selected candidate IDs. The agent and the GUI have the same owner authority. |
| Isolation | [The test transport](../../tests/trick.js) runs the actual package hooks in a temporary home, models SDK calls and records notifications without contacting Pana. [Backend tests](../../tests/backend/test_desktop.py) exercise denied access, idempotent upgrades, concurrency and atomic writes. Release checks are in [Progress](PROGRESS.md#development-checks). |

### Opening an installed trick

See the [platform handoff and staging checklist](NATIVE-LAUNCH.md) for [#12](https://github.com/juanelojga/pana-desktop/issues/12) and the [Desktop verification record](PROGRESS.md#native-launch-verification).

**Proposed platform contract, tested with a simulated SDK only.** Desktop calls `trick.openTrick(id)` once with the installed ID. The SDK should expose it only on capable hosts, resolve on native launch and reject on failure. An absent method or an error with `code: 'unsupported'` offers **Ask Pana in chat**. A rejection with `denied` or `unavailable` refreshes the listing and reports unavailability. Other failures offer retry. No direct attempt invokes `request_open` or `notify`.

**Session lifetime.** [Desktop](../../src/desktop/state/session.svelte.ts) allows one pending action. A workspace refresh preserves that action in the same session. Offline, sign-out and account resets invalidate outstanding actions even if the next connection reuses the same storage scope. A late launch result cannot offer a card, display an error or clear a newer action’s busy state. A stale card response cannot start a chat notification after reconnect. The host remains responsible for navigation already in progress.

The host must validate the requesting frame and origin, resolve the exact target against the current account’s launchable installations and reuse its native launcher. It owns the target’s session, toolbar, split or expanded view, Back and return to the originating Desktop control. A stored ID grants no access. Desktop sends no URL, credential or view parameters. Notes, files and explicit desk cards keep their existing paths.

**Staging inquiry, 15 December 2026.** Pana checked the instance gateway, routing, authentication, registry and builder docs. It found no documented cross-trick launcher. Navigating the frame to `/tricks/<id>/` could load GUI files without establishing the correct session or updating host navigation. Pana could not inspect the live SDK or client source. The SDK method and error codes above are a proposal for the platform team, pending confirmation and staging tests.

## Host findings

**00 · Blocked on 14 December 2026.** Staging provides a running shell. The available repositories do not contain its source, build instructions or integration harness. A visible control establishes what happened in this session. It cannot establish the server's permission checks or durable writes. See the [discovery record](PROGRESS.md#discovery) for checks and the next step.

Recheck each finding against the host revision when access is available. Record the responsible source path and symbol or a reproducible test. Mark a capability **Missing** only after verifying its absence and naming the specification that will add it.

### Source boundary

- **Verified in Desktop.** `juanelojga/pana-desktop` at `61483bf` (main) and `f823c71` (Development) has identical `src/`, `public/` and trick package trees. [Explorer setup](../../src/main.js) reads the catalog and persists a theme. At discovery, the [original package](https://github.com/juanelojga/pana-desktop/blob/f823c716f7dcd305de9ea81dbf1cf09e78aa7fc5/com.juanelojga.desktop/manifest.json) declared a static entry point with no links, queries or events. Its [welcome screen](https://github.com/juanelojga/pana-desktop/blob/f823c716f7dcd305de9ea81dbf1cf09e78aa7fc5/src/intro/index.html) read the theme and listened to its parent. Neither application owns the native launcher.
- **Confirmed distribution boundary.** In a staging inquiry on 14 December, Pana checked the Backstage documentation and confirmed that it manages trick folders only. The [Backstage guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/testing.md#8-test-builds-with-backstage) describes Development and side-by-side installs. Publishing this package cannot update the native shell. Pana suggested requesting contributor access from the host team. It did not provide a repository, revision, host commands or test branch.
- **Unverified host internals.** The following references to [the SDK guide][sdk], [trick handlers][backend] and [test conventions][tests] are pinned to `juanelojga/pana-system-design` at `c7f4e4a`. They identify integration points to check when source is available. They describe trick behavior and do not identify the staging host revision.

| Capability | Evidence available now | Host evidence still required | Consumers |
| --- | --- | --- | --- |
| Checkout, entry points and tests | Desktop [test configuration](../../playwright.config.js) builds Vite and serves only the Explorer. [Intro tests](../../tests/intro.spec.js) serve the packaged GUI locally. | **Unverified.** Identify the native client and service revisions, contributor instructions, build, test and staging release commands. | 01–08 |
| Identity, launcher and grants | Observed the rail, search and no-link launch [below](#staging-baseline). Sections 3 and 6–8 of the SDK guide describe one 401 refresh, a 410 access-ended signal, history and the palette shortcut. | **Unverified.** Trace installed metadata, ordering, session and grant checks through launch, declared views, revocation and close. Confirm who restores focus. | 01, 02, 05, 06 |
| Storage and recovery | The [example dispatcher][dispatcher] uses SQLite transactions and versioned migrations in `Trick.db` and `Trick._migrate` for trick-owned data. | **Unverified.** Identify native owners of account records and account-scoped device storage. Check atomic writes, conflicts, migration rollback and lost-response recovery before assigning pins, desk membership or slots. | 01–08 |
| Events, rules and delivery | The [sample event][notes] `note_added` inserts text, then `list_notes` reads it back. The refresh message in section 4 of the SDK guide carries a trick ID. Neither supplies a notification category and stable event ID. | **Unverified.** Trace a real participating producer and its event and reply IDs, read state, delivery permission, quiet hours, resolution and snooze persistence. Never infer events from refresh or chat. | 03, 04 |
| Shell, themes and composer | Observed the responsive shell in light mode. [Desktop release metadata](../../public/RELEASE.json) identifies v0.1.0, design version 4. Sections 5 and 9 of the SDK guide cover loading, empty, retry and theme handling. | **Unverified.** Check the native token version, component registration, theme changes, overlays, keyboard clearance and isolation of test accounts. | 01–08 |
| Views, Notepad and uploads | Sections 7 and 11 of the SDK guide describe manifest-declared inputs, owner lookup and transient authorized media links. The welcome trick has no declared destination. | **Unverified.** Trace a real Notepad path, permission checks before previews and downloads, guest restrictions, expired uploads, resumption and relinking. | 05–08 |
| Chat cards and drafts | Section 5 of the backend guide describes shared query and event handlers. Section 3 of the SDK guide describes waking the agent. The staging composer accepted a discovery question. | **Unverified.** Trace reminder cards, declared routes, draft ownership, authorized candidates, cancellation, idempotent save and undo in the host. | 06, 08 |

### Staging baseline

Observed with keyboard and pointer in the in-app browser on 14 December 2026. These are CSS viewport probes of the installed **Pana Desktop** welcome screen in the light shell. Account content is omitted. [Today](../desks/07-today.png) and [Ask Pana](../desks/02-ask-pana.png) are illustrations only.

| Viewport | Rail width | Welcome frame | Shell |
| --- | --- | --- | --- |
| 1440 × 900 | 66 | 686 × 836 | Split with chat |
| 1024 × 768 | 66 | 478 × 704 | Split with chat |
| 768 × 1024 | Hidden | 767 × 904 | Single pane with composer |
| 375 × 812 | Hidden | 374 × 692 | Single pane with composer |

- **Launcher.** Edit apps toggled `is-trick-edit` on `#desktop-tricks-list`. Entering and leaving edit mode without moving anything preserved the visible order. Clicking the rail entry once opened the same welcome screen as search.
- **Search.** Ctrl+K from the composer opened `#cmdk-input`. The empty query showed suggestions. Typing the trick name returned a button in `#cmdk-results`. Enter with focus in the input left search open. Clicking the result launched the trick. Ctrl+K with focus inside the welcome frame did not surface host search in this browser. Check SDK shortcut forwarding separately in 01.
- **Lifecycle.** At 1785 × 1277, Expand trick changed the frame width from 859 to 1718 and Show chat restored split view. Closing after either launch left focus on the document body. Verify explicit focus restoration for 01. No horizontal page overflow appeared at the four probes.
- **Limits.** The header changed from offline to online at startup. The checks did not interrupt connectivity, revoke access, trigger reminders or open private notes or uploads. The host theme setting was left unchanged. The [local theme checks](PROGRESS.md#discovery) cover only the welcome package.

[sdk]: https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/frontend.md
[backend]: https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/backend.md
[tests]: https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/testing.md
[dispatcher]: https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/examples/com.example.notes/backend/pana_trick.py
[notes]: https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/examples/com.example.notes/backend/app.py
