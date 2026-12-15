# Desks progress

**Current release** — Pana Desktop 0.2.0 · Development · [`cd0363d` verified on staging](#installed-revision).

**Local follow-up** — [Native launch verification](#native-launch-verification) covers the Desktop side of [#12](https://github.com/juanelojga/pana-desktop/issues/12). Live one-click opening awaits the [platform integration](NATIVE-LAUNCH.md).

**Sidebar experiment** — [#11 staging verification](#sidebar-launch-verification) covers one-click opening and return with the optional Chrome extension. The native SDK remains independent.

**Verification** — [Specifications 00–08 in the installed trick](#installed-trick) · [Build and browser results](#development-checks) · [Follow-up verification](#follow-up-verification). Host-only criteria remain open.

Update this summary and the relevant row at each transition. Follow the [decision rules](EXECUTION.md#human-decisions). Keep completed checkpoints and evidence references available across sessions. A dash means no record yet.

| ID | Assignment | Status | Approval reference | Latest checkpoint or review | Acceptance reference |
| --- | --- | --- | --- | --- | --- |
| 00 | [Host discovery](specs/00-host-discovery.md) | Trick boundary verified | [Dec 14](#decision-log) | [Discovery](#discovery) · [Trick](#installed-trick) | — |
| 01 | [Launcher](specs/01-launcher.md) | Desktop verified locally · host blocked | [Dec 14–15](#decision-log) | [Review 01](#review-01) · [Follow-up](#follow-up-verification) · [Direct launch](#direct-launch) · [#12](#native-launch-verification) | — |
| 02 | [Responsive launcher](specs/02-responsive-launcher.md) | Verified in trick | [Dec 14](#decision-log) | [Review 02](#review-02) · [Follow-up](#follow-up-verification) | — |
| 03 | [Notification inbox](specs/03-notification-inbox.md) | Verified in trick · native gaps | [Dec 14](#decision-log) | [Review 03](#review-03) · [Follow-up](#follow-up-verification) | — |
| 04 | [Priority banners](specs/04-priority-banners.md) | Verified in trick · native gaps | [Dec 14](#decision-log) | [Review 04](#review-04) | — |
| 05 | [Desks home](specs/05-desks-home.md) | Verified in trick · native gaps | [Dec 14](#decision-log) | [Review 05](#review-05) | — |
| 06 | [Notes and documents](specs/06-notes-and-documents.md) | Verified in trick · native gaps | [Dec 14](#decision-log) | [Review 06](#review-06) | — |
| 07 | [Desk organization](specs/07-desk-organization.md) | Verified in trick | [Dec 14](#decision-log) | [Review 07](#review-07) | — |
| 08 | [Rewind](specs/08-rewind.md) | Verified in trick · native gaps | [Dec 14](#decision-log) | [Review 08](#review-08) · [Follow-up](#follow-up-verification) | — |

## Decision log

Append one entry per human decision with date, spec ID, decision, scope or requested changes and a reference to the instruction or review. Include any explicitly accepted limitation. Keep approvals separate from acceptance.

- 2026-12-14 (America/Guayaquil) · 00–08 · The user approved all nine specifications in this session. They requested implementation in order, tests, both themes at all viewports, fixes, self-review and progress updates without intermediate approval, followed by automatic merge and deployment to the testing environment. Stop if an external dependency prevents further work. No human acceptance has been recorded.
- 2026-12-14 · 00 · The user directed the agent to use the Pana browser skill to locate the host. The only chat inputs were a session reset and one discovery inquiry. The remaining checks were UI observations. No request was sent to a team channel.
- 2026-12-14 · 00–08 · The user identified the existing installed trick and confirmed the Desktop repository as the implementation target. Continue on the Development channel. The prior native discovery record remains below for reference.

- 2026-12-15 · 01 · The user approved the direct launch plan with “Please implement the plan.” This includes the shared launch action in search, favorites and desk shortcuts, with an explicit chat fallback.
- 2026-12-15 · 01 · The user approved the Desktop-only plan for #12, including the reconnect fix, simulated SDK tests and an unsent platform handoff. Keep staging verification open.

## Run history

Append a dated section per run using the fields below. Link its heading from the table. Include a [review packet](REVIEW.md#review-packet) when ready. Use stable, sanitized local references for evidence outside the repository.

```text
[Date and time with zone] · [ID] · [status]
Approved scope and decision reference
Desktop and host workspaces, revisions, pre-existing changes
Changed paths and local diff reference for this run
Passed criterion IDs and evidence for each
Commands, environment and actual results
Remaining or failed IDs and recovery attempted
Blocker, required input and safe next action
Review packet reference and feedback awaiting resolution
```

Keep private data, temporary credentials and live access links out of this file.

### Discovery

**2026-12-14 20:38–20:45 America/Guayaquil · 00 · In progress → Blocked.** [Approved scope](#decision-log) · [Source boundary and baseline](ARCHITECTURE.md#host-findings)

Both `juanelojga/pana-desktop` worktrees started clean. The guide is on `main` at `61483bf`. The Development worktree on `release/next` at `f823c71` lacks the guide. The only edits are [this file](PROGRESS.md) and [Architecture](ARCHITECTURE.md) on the local branch `codex/desks-host-discovery`. The local `discovery.patch` records the unstaged diff against `61483bf`. There were no staged or untracked files. No host checkout or host revision was available for comparison.

| Criterion | Result | Evidence and remaining work |
| --- | --- | --- |
| 00.1 | Blocked | Checked local projects, Git remotes and accessible GitHub repositories for the launcher and gateway. The Desktop app, trick scaffold and signed-in staging UI were available. Pana confirmed Backstage's trick-only scope and declined to provide native source locations or test instructions. Host build, unit, integration and UI commands remain unknown. |
| 00.2 | Blocked | [Staging baseline](ARCHITECTURE.md#staging-baseline) covers Edit apps, search selection, no-link launch, split, expand and close. Focus returned to the body. Host identity, grants, declared views and revocation still need source and fixtures. |
| 00.3 | Blocked | Checked the isolated sample's SQLite migration and rollback code. Native account storage, independent device layouts, concurrent edits and retry ownership remain unknown. |
| 00.4 | Blocked | Traced the example note event and inspected the documented SDK, links and media behavior. A real alert source, delivery, reply correlation, read state, Notepad resolution, card handlers and draft authorization require host access. |
| 00.5 | Blocked | Recorded the light staging layout at all four review sizes and the welcome package in both themes. The host's design version, dark shell, test identity isolation and remaining contracts are unverified. |

#### Verification and self-review

Local evidence is in `~/.local/share/pana-desktop/reviews/2026-12-14/00/`. Runs used Linux, Node 24.14.0, npm 11.9.0 and Playwright Chromium 159.0.8154.6.

| Check run | Result | Local evidence |
| --- | --- | --- |
| `npm ci --no-audit --no-fund` then `npm test` in the guide worktree | Production build and 6/6 Playwright tests passed, including the Preview path. | `main-test.log` |
| Same commands on Development | Production build and 7/7 passed, including Development and Preview paths. | `development-test.log` |
| `node "$EVIDENCE/baseline.mjs"` from Development with `EVIDENCE` set to the local evidence directory | Welcome GUI loaded in light and dark at 1440×900, 1024×768, 768×1024, 375×812, 320×568 and 720×450, then returned to desktop. Reviewed all 12 captures. Heading, illustration and copy fit with no horizontal overflow. | `baseline.log`, `00-welcome-{width}x{height}-{theme}.png` |
| `bash tests/run.sh` in an isolated archive of `pana-system-design@c7f4e4a`, `examples/com.example.notes` | 33 Python 3.14.4 tests and 6 Node tests passed with temporary data. The error-state test deliberately logs an HTTP 500. | `example-notes-test.log` |

The local checks used synthetic data and emulated viewports. No local test was skipped. The staging observations used a keyboard and pointer with the existing welcome screen. They exclude private content. Physical devices, system delivery, host tests, account switching, denied access, network loss, synchronization and chat card regressions were not exercised. These checks need isolated host fixtures. No native product change, installation, merge or deployment was made.

**Recovery.** Obtain the contributor repositories or a writable testing checkout for the native launcher, chat and backing services, plus the supported test branch and fixture setup. Resume at 00.1. Preserve the existing launcher order and verify shortcut forwarding and focus restoration against the observed baseline. A draft contributor access request is in `access-request.md` in the evidence directory. It has not been sent.

### Installed trick

2026-12-14 · Rechecked the five remote branches and repository permissions. Development starts at `f823c71`. Brought the approved specifications and earlier discovery record from the guide checkout into `codex/desktop-desks`. Retain the same package ID. No changes to the host or design snapshot.

| ID | Trick implementation boundary | Evidence |
| --- | --- | --- |
| 00.1 | The entry point is the committed GUI under `com.juanelojga.desktop`. Vite builds it from Desktop source. Backstage reads `release/next`. | [Desktop instructions](../../README.md), original [baseline](#discovery) |
| 00.2 | Pana can supply an ordered library through a trick event. Shortcuts request a verified card through chat. Only the host can perform a direct launch. | Staging Desks answers, 14 December, 16:04 and 19:10 local. The host list query from a trick is undocumented. |
| 00.3 | Use the SDK and the trick's own SQLite storage for the owner's data. Deny guests using the server-provided caller role. Scope local UI state by installation and device. | [Handler and storage contracts](ARCHITECTURE.md#source-boundary) |
| 00.4 | Use Desktop's own typed activity and Pana-confirmed references. A generic refresh is never an alert. A request to Pana is not proof of navigation or delivery. | Staging answers at 19:10 and 19:13, SDK and backend guides. |
| 00.5 | Keep the host composer and system shortcut. Exercise the compiled trick with isolated data at each probe. | Earlier two-theme captures and [shell baseline](ARCHITECTURE.md#staging-baseline). |

The verification boundary is the packaged GUI, manifest, SDK calls, actual handler processes, isolated owner data and observable behavior in staging. The integration harness must stub the Pana transport and external chat delivery locally. Live grants, host-owned preferences and third-party subscriptions need separate evidence. The native-only criteria remain open.

### Review 01

2026-12-14 · Device favorites and library · Development from `7a9c589` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop (formerly src/intro), com.juanelojga.desktop, tests, package files, Vite config, README and ignore rules.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 01.1 | Pass | Pin, move, reload and unpin leave ordered library data and the second device untouched. See `launcher.spec.js` and `01-library`. |
| 01.2 | Blocked in host | The same validated request handles both entry points including a trick without links. Dismiss restores focus. Direct one-step launch and native return require a host launcher API. |
| 01.3 | Blocked in host | Partial search, keyboard selection, one card request and Escape passed. See `01-search`. Global Ctrl/Cmd+K stays with Pana. Native focus and shortcut tests are outside this package. |
| 01.4 | Pass in trick | Server checks the library on request and resolution. Unavailable pins are neutral after refresh. Storage retry, denied access and account isolation passed, including `01-offline`. Pana must check live grants before sending a card. |

`npm test` passed both builds, 2 Python tests and 12 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/01/` for `suite.log`, `changes.patch` and `01-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Fixed a focus race between the dropdown and its tooltip. Reviewed the empty, populated and keyboard Edit states against the rail mockup. The label explicitly describes a request to Pana. New handler and device data contain no access links. Preserve the original Pana launcher and chat.

### Review 02

2026-12-14 · Responsive launcher · Development from `3015c4a` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, packaged GUI and tests.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 02.1 | Pass in trick | A tap requests one card. Holding opens the same menu as right click and Shift+F10. Cancel and movement suppress both actions. See `responsive.spec.js`, `02-hold`. |
| 02.2 | Pass | More appears at five favorites on the phone probe. Routines moves with keyboard controls. Removing an overflow item restores focus to the visible equivalent. See `02-more` and `02-sheet`. |
| 02.3 | Pass | Rotating an open sheet and returning to search recorded no local writes. Checked order and the one-column phone list. See `02-rotate`, `02-favorites`. |
| 02.4 | Pass in trick | Long localized labels, reduced keyboard space down to 280×410, restored order on storage failure and retry passed. Native keyboard and composer overlap need a physical host. See `02-zoom`. |

`npm test` passed both builds, 2 Python tests and 17 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/02/` for `suite.log`, `changes.patch` and `02-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Fixed lost keyboard focus when a reorder replaced the overflow button. The dock reserves bottom clearance within the trick. The composer remains in Pana. Reviewed navigation with mouse, keyboard, emulated touch and pointer cancellation. No host changes.

### Review 03

2026-12-14 · Opt-in rules and inbox · Development from `edac708` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, com.juanelojga.desktop including the activity migration, tests and Vite config.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 03.1 | Pass in trick | Only actual library and listing changes or completed card requests publish. New rules start Off. Preferences, pin and local count work independently. See `03-preferences` and `03-source`. |
| 03.2 | Pass | The same library revision across two listings is distinct by source. One card request yields one record on replay. Group order, muted replay and count passed in `test_desktop.py` and `inbox.spec.js`. |
| 03.3 | Pass in trick | Checked links reveal only the confirmed library entry. Server denial invalidates the item. Failed lookups leave unread state intact. No direct task action or unverified reminder option appears. |
| 03.4 | Pass | Only successful local navigation, explicit read or the observed ID set change state. Delayed arrivals survived a lost write response and retry. See `03-inbox`. |
| 03.5 | Pass | Two browser contexts converge on account rules and reads while hiding the count independently. Retried a lost rule response. Guests are denied. |

`npm test` passed both builds, 4 Python tests and 22 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/03/` for `suite.log`, `changes.patch` and `03-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Reviewed both themes for empty, populated, preferences and unavailable third-party categories. Corrected destination selection for duplicate display names. The participating service is Desktop itself. Host reminders, chat and push remain independent. Task deadlines and completion events require a structured producer in the other trick.

### Review 04

2026-12-14 · Private priority delivery · Development from `e9b6a52` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, tests, Vite config and com.juanelojga.desktop including activity resolution.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 04.1 | Pass in trick | Local independent choices, no sound or details by default. The sample preview never sends anything. See `04-preview`. |
| 04.2 | Pass in trick | Only new Priority records are eligible. Suppressed blocked devices, local quiet hours across midnight, inbox-only activity and card replies by request identity. See `04-denied`. |
| 04.3 | Pass | Reloaded after snooze. Nothing at 599,999 ms, one repeat at 600,000 ms. Read, supersession, permission loss, source removal, disabled delivery and quiet hours suppress repeats. Dismiss leaves inbox intact. |
| 04.4 | Pass in trick | A polite status did not move focus or change typed search text. Only successful local navigation marks read. See `04-banner` and `delivery.spec.js`. |

`npm test` passed both builds, 4 Python tests and 34 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/04/` for `suite.log`, `changes.patch` and `04-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Reviewed light and dark with keyboard focus and compact controls. Fixed a separate overflow remeasurement race and repeated the rotation test five times. Permission and time are simulated in isolated browser tests. No system notifications were issued. Desktop applies its own quiet hours while open. Native quiet hours, other Pana replies, delivery above a different trick and physical audio output are unverified.

### Review 05

2026-12-14 · Shared desks and local home · Development from `6a5fdb6` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop including original cover artwork, com.juanelojga.desktop, tests and Vite config.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 05.1 | Pass in trick | All tricks remains the default. Local opt-in resumes the last accessible desk. Opt-out and missing-ID fallback passed. See `05-first` and `05-list`. |
| 05.2 | Pass | The same ID survives a rename. Blank and equivalent names are rejected. Switching desks preserved pins, order, search and inbox. Reviewed `05-home`, `05-studio` and `05-switch`. |
| 05.3 | Pass | Two placements of the same trick are independent. Removing one leaves the other. Re-adding reveals and focuses the existing placement. Creating from a shortcut saves both together. |
| 05.4 | Pass in trick | A single activation requests one verified card and Dismiss returns to the placement. A remote add appended after a reserved gap. Direct launch remains with Pana. |
| 05.5 | Pass | Two browser contexts retained independent layout and pins. A stale rename required explicit review. A failed write and a lost response followed by reload left one confirmed creation. Browser Back restored search and focus. |

`npm test` passed both builds, 6 Python tests and 41 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/05/` for `suite.log`, `changes.patch` and `05-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Compared the two original theme-aware illustrations with the Cuenca and Studio references, including the unillustrated fallback. The home switch applies inside this installed trick. Operation receipts contain IDs only in the response. Browser storage contains local choices and opaque references. An unacknowledged operation is checked on restart. The host start surface remains unchanged.

### Review 06

2026-12-14 · References, access checks and recovery · Development from `1b42d98` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, com.juanelojga.desktop including reference storage, tests.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 06.1 | Pass in trick | The authorized picker shared a Notepad path and a dated upload across two contexts. Two downloads completed using separate authorizations through an emulated SDK and local HTTP attachment server. No ticket was saved. |
| 06.2 | Pass in trick | Only an approved, non-sensitive excerpt can be shown after local opt-in. Expiry, guest, removal and offline checks withhold content. See `06-hidden` and `06-references`. |
| 06.3 | Pass | HTTP 404 and 403 hid protected names. A missing or moved item kept its slot. Relink cancel, failure, retry and success passed. See `06-missing` and `06-relink`. |
| 06.4 | Pass in trick | An unknown view is rejected. Legacy home uses the same verified request. No external owner has supplied a resumable view so Continue stays hidden. Focus returns after the note request. |
| 06.5 | Blocked in host | Pending, failed, retried, ready and withdrawn requests passed in `references.spec.js`. A download requires no chat. Opening a note by declared path still needs a Pana card. See `06-pending`. |

`npm test` passed both builds, 8 Python tests and 47 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/06/` for `suite.log`, `changes.patch` and `06-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Confirmed fresh check before download and redaction after invalidation. No credentials, source bodies or inferred paths enter device state. A ten-minute maximum on owner confirmation bounds the time without a live grant API. The UI removes reference details when hidden and rechecks on return. Physical downloads and a live third-party note were not exercised. Fixed focus recovery on the native overflow reparent, then passed 12 forced-measurement rotation runs.

### Review 07

2026-12-14 · Arrange, group and finish · Development from `832683d` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, tests, vite.config.js and com.juanelojga.desktop.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 07.1 | Pass | Keyboard and pointer reorders changed only local slots. Whiteboard moved from slot 1 to 6 and back without a revision change. Rejected transfers left both desks intact. Copy retained the source. Duplicates reveal their containing placement and never replace a view. |
| 07.2 | Pass | Launch ideas, Whiteboard and the brief formed a shared stack at slot 2. Todo Lists stayed in slot 4. Cancel preserved the stack, preview assigned free slots, and Undo regrouped it. See `selected`, `expanded` and `preview`. |
| 07.3 | Pass | Selective inverse edits preserved a concurrent rename, refused colliding placement changes and blocked nesting. Device changes have local Undo. Moved items leave holes. Buttons and menus cover drag actions. See `undo`. |
| 07.4 | Pass | A newly installed trick appeared under Unplaced after sync. Existing layouts stayed unchanged. |
| 07.5 | Pass | Finish requires confirmation. A second device lost the archived board and previews, then restored a neutral note slot after revocation. Favorites, files and routines are independent. See `finish` and `restored` including the gap at slot 5. |

`npm test` passed both builds, 10 Python tests and 53 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/07/` for `suite.log`, `changes.patch` and `07-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Found two Undo actions briefly exposed during the dismissal animation. The prior toast becomes inert and hidden from accessibility APIs immediately. Repeated the affected test and ran the complete suite. Saved views beyond verified references and routine controls remain in the owning trick.

### Review 08

2026-12-14 · Rewind from chat · Development from `fa25e65` in `codex/desktop-desks`. Approved in the [decision log](#decision-log). Changed src/desktop, tests and com.juanelojga.desktop.

| ID | Result | Observation and evidence |
| --- | --- | --- |
| 08.1 | Pass in trick | Suggestions require an owner request and a matching proposal. Opening a declared draft leaves membership unchanged. Unsupported or withdrawn choices stay unchecked. A failed proposal, unknown ID and guest role cannot save. See `draft`. |
| 08.2 | Pass | Empty suggestions, a blank name and zero selections cannot save. The mobile iframe returned to the same conversation with its input intact. Cancel removed the proposal. A partial selection left sources, routines and inbox unchanged. |
| 08.3 | Pass | The current revision and candidate access are rechecked on save. A later addition changed the comparison from four additions and one duplicate to three and two. Confirming preserved both gaps and existing placements. See `compare`. |
| 08.4 | Pass | Tested three concurrent saves with the same identity, failed capacity validation, a lost acknowledgment, restart, newly excluded file, and guarded Undo. Only opaque operation and slot intent reach local storage. See `retry` and `success`. |
| 08.5 | Pass in trick | An authorized second browser opened the same desk ID with its own order. Back returned to the list. Ambiguous, missing and archived links fell back without a preview. A guest received only a denial. See `reopen`. |

`npm test` passed both builds, 15 Python tests and 62 Playwright tests, including Explorer. See `~/.local/share/pana-desktop/reviews/2026-12-14/08/` for `suite.log`, `changes.patch` and `08-{state}-{width}x{height}-{theme}.png`. Reviewed light and dark in Chromium at 1440×900, 1024×768, 768×1024 and 375×812 using synthetic data and the actual package behind an emulated SDK. No physical-device or native host suite.

**Self-review.** Corrected the save row under the compact dock and an error dismissal that reverted a checkbox. The pinned upstream package check now recognizes every handler and its documentation. Chat and GUI share the SDK owner role. Desktop holds the temporary proposal and requires explicit review, since the host supplies no chat-only identity or draft service. The harness models the conversation and cards. Live chat delivery is outside this verification.

### Development checks

2026-12-14 · `2ac9da3` compared with `release/next` at `f823c71`. The installed trick ID remains `com.juanelojga.desktop`. Backstage reported Development, automatic updates enabled and the expected repository. Release scope is Development only.

**Standards.** The design snapshot, catalog and release metadata are unchanged. The packaged runtime and generated manifest match. All 15 repository skill definitions and links passed `npm run check:skills`. The upstream `scripts/lib/check.mjs` check from `pana-system-design@c7f4e4a` returned zero errors and warnings in strict mode. No server credentials or live workspace data are in the captures.

**Spec.** Expanded the evidence for menu positions, zoom, landscape and rotation. A fixed popover could separate from its trigger on resize. The desktop wrapper now follows the trigger while open. A second click after an immediate network error in Firefox could send another failed request. Unchanged saves now keep their original identity through Try again. Selection changes clear the stale retry. Both regression tests failed before the fixes and pass afterward.

| Environment and command | Result |
| --- | --- |
| Clean archive, Node 24.14.0, Python 3.12.16, `npm ci --no-audit --no-fund` then `npm test` | 15 backend and 65 Chromium tests passed. Both builds succeeded. Rebuilt GUI files match the committed files byte for byte. |
| `npx playwright test --browser=firefox` | 65 passed on Firefox 159. |
| `npx playwright test --browser=webkit` | 65 passed on WebKit 27.2 with temporary Ubuntu runtime libraries. |

The extra browser runs emulate Explorer clipboard writes because Playwright cannot grant clipboard read access in those engines. Chromium exercises the real clipboard. Desktop tests exercise real packaged handlers with isolated synthetic data and an emulated Pana SDK. No native host suite, external messages, system push or physical devices are part of these runs.

| Selected review evidence | Device size | Input |
| --- | --- | --- |
| [Priority banner, dark](evidence/04-banner-375x812-dark.png) | 375×812 | Text input, no focus change |
| [Cuenca and favorites, light](evidence/05-home-1440x900-light.png) | 1440×900 | Pointer |
| [Expanded Studio stack, dark](evidence/07-expanded-768x1024-dark.png) | 768×1024 | Pointer and resize |
| [Rewind with exclusions, light](evidence/08-draft-768x1024-light.png) | 768×1024 | Checkbox selection and resize |

For the full matrix of 314 screenshots, run `DESK_EVIDENCE="$(mktemp -d)" npm test` with an empty directory outside the tracked package. See also the [original discovery](#discovery), [installed boundary](#installed-trick) and [implementation map](ARCHITECTURE.md#installed-desktop-implementation).

### Deployment

2026-12-14 · America/Guayaquil · Installed Pana Desktop 0.2.0 on the Development channel only. [PR #7](https://github.com/juanelojga/pana-desktop/pull/7) merged into `release/next` at `c931c12`. Its trick directory matches `2ac9da3`. At 22:03 Backstage reported **Up to date** at that package revision. The install retained its automatic update setting. Production was untouched.

**Clean checkout.** Pulled the merge with `git pull --ff-only origin release/next`. Ran `npm ci --no-audit --no-fund`, `npm run check:skills` and `npm test`. Both production builds, 15 handler tests and 65 Chromium tests passed. The build left no changes.

**Staging.** Opened the installed Desktop with the live SDK and owner session. Checked All tricks, Desks, New desk, Inbox and notification preferences. Canceling an entered name returned focus and left no desk. The browser reported that notifications were blocked. No device permission or account rule changed. The launcher and card requests were tested with isolated transport. The deployment check did not send them to live chat.

| Browser viewport | Available trick area in the light staging shell |
| --- | --- |
| 1440×900 | 686×836 |
| 1024×768 | 478×704 |
| 768×1024 | 767×904 |
| 375×812 | 374×692 |

The staging shell shares space with chat. The isolated visual tests use the full specified viewport for the trick, in both themes. The [installed boundary](#installed-trick) still applies to host navigation, system delivery, live access checks and events from other tricks.

### Follow-up verification

2026-12-14 · 01–03 and 08 · Development since `c931c12`. The [deployment check](#deployment) exposed an issue when resizing during dismissal. Comparing the release screenshots revealed a second issue when content above a menu moved. A WebKit run revealed a focus race in Rewind. All three failures were reproduced with isolated data before the fixes.

- `c0949c7` · Closing notification preferences on a phone and immediately widening the viewport could open a fresh dialog or sidebar. The session now honors dismissal before changing layouts. The regression test verifies the sheet stays closed, the scroll lock clears, Inbox receives focus and its expanded state resets.
- `4214486` · A library refresh could remove its waiting banner and leave the open search menu in the previous position. Desktop now repositions the menu after a render. The test checks its own trigger, viewport bounds, focus and Escape. [Search menu at 1440×900, light](evidence/01-search-1440x900-light.png).
- `cd0363d` · Rewind could take focus back from the name field if editing started immediately after navigation. Focus restoration now respects a field that was focused in the meantime. Both immediate typing and the original cancel flow passed 12 times each on WebKit, including rejection of a whitespace-only name.

**Self-review.** The fixes change Desktop's presentation and its compiled GUI. No change to the design snapshot, handler contracts, database, library order or saved preferences. The launcher, responsive and inbox suites ran twice in Chromium. All 40 tests passed. Rebuilt all 314 captures at the original sizes in both themes. Compared them with the previous release and inspected all changed captures, including the priority and earlier groups in light and dark.

**Final checks.** Built `cd0363d` from a clean archive with Node 24.14.0 and Python 3.12.16. The packaged GUI matched the committed files byte for byte. The strict trick check reported zero errors and zero warnings. All 15 skill definitions and links passed.

| Command | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` and `npm test` | Both builds, 15 backend tests and 68 Chromium tests passed |
| `npx playwright test --browser=firefox` | 68 passed |
| `npx playwright test --browser=webkit` | 68 passed |

The [browser test boundaries](#development-checks) are unchanged. The local review at `~/.local/share/pana-desktop/reviews/2026-12-14/review.html` includes the 12 original welcome captures and all 314 screenshots from this build. Each image decoded successfully. The gallery and its ZIP contain only synthetic examples.

### Installed revision

2026-12-14 · 22:20 America/Guayaquil · [PR #8](https://github.com/juanelojga/pana-desktop/pull/8) merged into `release/next` at `252d66c`. The merged trick directory matches the tested package at `cd0363d`. After a fast-forward pull, `npm ci --no-audit --no-fund`, `npm run check:skills` and `npm test` passed again. Both builds, 15 backend tests and 68 Chromium tests completed with a clean working tree.

Backstage reported **Up to date** for Pana Desktop on Development at `cd0363d`. The installed welcome screen and Desks loaded successfully. The checks covered all four [staging sizes](#deployment). Two runs started at 375×812 with notification preferences open. Each run activated Close and immediately widened the screen, once to 768×1024 and once to the default browser size. The sheet stayed closed both times and focus returned to the collapsed Inbox button. The checks left the desk list and preferences unchanged and sent no library or card requests to live chat.

### Direct launch

2026-12-15 · America/Guayaquil · 01 follow-up · Local branch `codex/direct-trick-launch` from clean Development `3f4c864`. Updated the Desktop session, launcher, dialog and spacing, packaged GUI, SDK fixture, launcher, responsive and desk tests, and integration notes. No changes to storage, handlers or the design snapshot.

| Criterion | Result | Evidence |
| --- | --- | --- |
| 01.1 | Pass locally | Pin order and device isolation still pass. |
| 01.2 | Host blocked | The [proposed call](ARCHITECTURE.md#opening-an-installed-trick) receives the exact ID once for a tile, menu, favorite, dock tap or desk shortcut. No chat or card request is made. On older hosts, cancel returns focus and only an explicit request sends a card. Native navigation and return need a live host build. |
| 01.3 | Pass in Desktop | A selected search result opens by keyboard. Global shortcuts remain host-owned. |
| 01.4 | Pass with simulated host | Denial, removal while the prompt is visible, retry, repeated activation and account switching are covered. Live grant checks remain with the platform. |

**Checks.** Node 24.14.0 and Python 3.14.4. `npm ci` and `npm test` passed both builds, 15 backend tests and 71 Chromium tests. Eight focused launch scenarios passed on Chromium, Firefox and WebKit. WebKit needed the existing temporary Ubuntu runtime libraries. Synthetic Chromium captures are in `~/.local/share/pana-desktop/reviews/2026-12-15/direct-launch/01/` at 1440×900, 1024×768, 768×1024 and 375×812 in both themes, including `01-launch-options` for the dialog and sheet.

**Blocked on platform integration.** Pana’s 09:15 staging reply found no supported cross-trick route. The platform SDK and launcher source were unavailable. Verify the agreed SDK contract, access checks, session, toolbar, split and expanded views, and return focus on staging once the platform exposes the capability. The local package has not been deployed.

### Native launch verification

2026-12-15 · America/Guayaquil · 01 follow-up · [#12](https://github.com/juanelojga/pana-desktop/issues/12) · Desktop-only work from clean Development `e47b5bc`. Changed [session handling](../../src/desktop/state/session.svelte.ts), rebuilt the package (`main-Dpgw7hcU.js`), extended the Playwright fixture and launcher tests, and prepared the [platform handoff](NATIVE-LAUNCH.md). The backend, database, design snapshot and Explorer are unchanged.

**Desktop with a simulated SDK**

| Criterion | Result | Observation |
| --- | --- | --- |
| 01.1 | Pass locally | Pin order, persistence and device isolation still pass. |
| 01.2 | Pass locally | Claude Connector and Design Showcase each supplied one exact installed ID on tile click, favorite Space, desk Enter and dock tap. No URL, view parameters, dialog, card request or chat notification. |
| 01.3 | Pass locally | Filtering, ArrowDown and Enter launched each selected result once. The global shortcut remains host-owned. |
| 01.4 | Pass locally | Denial and removal refresh the library. A stale pin becomes unavailable. Repeat activation is ignored while pending. Connection failure offers explicit retry. Unsupported SDKs require an explicit card request. |

**Reconnect regression.** Before the fix, an old `unsupported` reply opened Claude Connector’s fallback while Design Showcase was pending after reconnecting to the same account. The new test failed on that dialog. With a separate session ID, the old reply leaves the second launch busy until its own result arrives. Pressing Enter again sends no extra request.

**Checks.** Node 24.14.0, Python 3.14.4 and Playwright 1.65.2. After `npm ci`, the first full run exposed a test pressing Enter before the desk heading received focus. The test now waits for that navigation step and checks the complete launch sequence. The final `npm test` passed both builds, 15 backend tests and 75 Chromium tests. The [focused checks](NATIVE-LAUNCH.md#reproduce-the-desktop-checks) passed 13 each on Chromium 159, Firefox 159 and WebKit 27.2. The default WebKit installation lacked `libevent-2.1.so.7`, so the final run used the existing temporary Ubuntu runtime libraries.

**Synthetic evidence.** [Keyboard search, light, 1440×900](evidence/01-sdk-search-1440x900-light.png) · [Desk and touch dock, dark, 375×812](evidence/01-sdk-dock-375x812-dark.png). These show Desktop controls and focus. The SDK assertions establish call counts. Touch was emulated. Local logs, diff and both themes are under `~/.local/share/pana-desktop/reviews/2026-12-15/native-launch-208c/`.

**Live staging · Blocked.** The signed-in staging launcher listed Desktop, Design Showcase and Claude Connector. No live launch, message, deployment or extension trial was performed in this run. The current host, SDK and installed Desktop revisions remain unverified. The handoff has not been sent. Keep #12 open until a compatible platform build passes the [staging checklist](NATIVE-LAUNCH.md#staging-verification), including native permissions, no-link home, usable sessions, toolbar, split and expanded views, Back and return focus.

### Sidebar launch verification

2026-12-15 · America/Guayaquil · [#11](https://github.com/juanelojga/pana-desktop/issues/11) · [Install and reproduce](../../experiments/sidebar-launch/README.md) · Isolated Google Chrome 159.0.8154.58 on Linux, staging, extension 0.2.0. The live Desktop loaded `main-Dpgw7hcU.js`, matching the package at Development `aa3416e`. The exact installed commit, host build and SDK version were not independently exposed.

**Live result.** One All tricks click opened Claude Connector with the correct toolbar. Selecting Usage worked. Design Showcase opened separately and its Controls filter worked. Each observed activation in the launch matrix produced one matching sidebar click and one target frame navigation. No confirmation or chat card appeared. No chat request was initiated by the tester. Internal `request_open` and `notify` counts remain unverified on staging.

| Live check | Outcome |
| --- | --- |
| Extension off, then disabled and reloaded after testing | Both tiles showed the [#10 fallback](evidence/11-fallback.png) each time. Cancel dismissed it. |
| All tricks, search, Favorites | Both targets passed click, keyboard and emulated touch. Search used ArrowDown and Enter. Favorites used Space. |
| Return to Desktop | [Claude Connector](evidence/11-claude-return.png) and [Design Showcase](evidence/11-design-return.png) returned to All tricks via **← Desktop**. Click, keyboard, expanded view and [touch in the narrow dock](evidence/11-narrow-return.png) worked. [Narrow split view](evidence/11-narrow-design.png) kept Refresh clear of the title. |
| Close and manual opening | Close dismissed the panel and cleared the extension control. Opening directly through Pana kept the original toolbar. Reopening Desktop starts a fresh frame without restoring the previous search or tile focus. |
| Context menus and long press | Right click, Shift+F10 and emulated touch hold opened menus without a launch. |
| Edit apps | The first run exposed a click during focus transfer. After the fix, [the notice](evidence/11-edit-guard.png) appeared with zero sidebar clicks or target navigations. A separate intentional click worked. |
| Sidebar visibility | A 375 px viewport hid the sidebar and blocked launch. In a visible scrolling sidebar the extension now reveals an off-screen button and verifies that its center can be clicked. |
| Desk shortcut | Pending live. No test desk was available. No shared desk was created. Both target IDs passed from desk shortcuts offline. |

The test pins were removed, the extension disabled and the isolated profile discarded. No production deployment or Desktop package change. Keep #11 open for the remaining live checks. Physical touch and Edge were not exercised. [#12](NATIVE-LAUNCH.md) still requires platform support.

**Offline checks.** `npm test` passed both builds, 15 backend tests and 75 Chromium tests. `npm run test:sidebar` passed 25 Chromium tests, including absent, duplicate, hidden and disabled targets, session isolation, Edit apps timing, return to both Desktop installations and zero SDK card requests or notifications. The fixture provides the sidebar and SDK while running the packaged GUI and handlers.
