# 00 · Host discovery

**Objective** — Establish the evidence needed to implement Desks inside the actual Pana host.

**Requires** — Human approval of 00 and read access to the host source, its instructions and relevant dependencies. No preceding assignment.

## User stories and boundary

- As a maintainer, I need to know which existing launcher, permissions and chat paths to reuse before approving changes.
- As a reviewer, I need to distinguish verified support from work that requires a host addition.

Keep the host read-only. Update the [host findings](../ARCHITECTURE.md#host-findings), this package’s evidence and [Progress](../PROGRESS.md) only. If the host cannot be located or read, record the exact missing checkout or access and stop Blocked. The desktop app and trick toolchain alone cannot satisfy discovery.

## Inspection and UI states

Trace code from current UI actions through authorization, storage, navigation and failure handling. Inspect available tests and safe, existing observations of rail editing, empty and populated search, opening a result, chat cards, split and expanded views, closing, denied access and lost connectivity. Identify the available loading, error and empty patterns for subsequent specs. Use [07 · Today](../../desks/07-today.png) as an illustration and [02 · Ask Pana](../../desks/02-ask-pana.png) to investigate the host boundary. The proposed rail changes start in 01, the dock in 02 and native desk links in 05–08.

## Acceptance criteria

- [ ] **00.1** Record repository identities, revisions, applicable instructions, host entry points, test environment and precise build, unit, integration and UI commands. Distinguish commands inspected from commands run.
- [ ] **00.2** Map installed metadata, launcher order, search shortcuts and selection, lifecycle and focus, session identity, grants, declared destinations and revocation to source paths and symbols. Verify behavior for a legacy trick and a declared view.
- [ ] **00.3** Identify account and device persistence, migration and rollback conventions, concurrency controls and recovery after retry. Name the host owners for shared desks and independent layouts.
- [ ] **00.4** Trace a structured event source, event identity, delivery permissions, reply deduplication, snooze feasibility and read state. Trace note resolution, upload access, chat cards and authorized draft actions. Document verified missing capabilities and their proposed owners.
- [ ] **00.5** Identify shell composition, design system version, theme and responsive conventions. Record how test users and data can be isolated. Classify every host findings row as verified or demonstrably missing, with supporting evidence and affected spec. Escalate unresolved contracts before coding.

## Verification and exclusions

**Automated checks.** Inspect test configuration and map each command to the behavior it proves. Run only safe checks using isolated fixtures that leave host source and user data unchanged. Verify the host working state matches the baseline. Run `npm test` in the desktop checkout for documentation changes. Report any host checks that require a later writable environment.

**Visual evidence.** Record current states with safe captures or source-backed descriptions, noting observed widths, themes and gaps. No new UI, host edits, migrations, live messages, test notifications, installs of tricks or feature prototypes.

**Stop.** When 00.1–00.5 are evidenced, submit the architecture update and [review packet](../REVIEW.md) as Ready for review. A verified missing capability can have a proposed extension. An unknown critical dependency remains Blocked. Do not begin 01.
