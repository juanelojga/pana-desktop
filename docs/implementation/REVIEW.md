# Reviewing a Desks specification

Review one ID against its approved scope. The agent supplies evidence. The human reviewer decides whether to accept, request changes or leave the work pending.

## Review packet

Append a packet to the assignment’s [run history](PROGRESS.md#run-history). Include the following fields.

```text
Spec ID, approved scope, run date and workspace revisions
User-visible result or discovery findings
Changed paths and local diff relative to the recorded start
Criterion ID | Pass / Fail / Blocked | observation | test or evidence path
Build and test commands | environment | result and counts
Screenshot paths | viewport | theme | state | input method
Accessibility, permission and regression findings
Known limits, blockers, recovery steps and remaining work
Status and decision requested
```

Include every numbered criterion separately. Show changed content for new files and distinguish pre-existing edits, staged work and untracked files. Inspect `git status --short`, `git diff` and `git diff --cached` in each affected checkout. Compare against the run’s recorded starting state. Keep a local copy of the relevant diff and evidence available to the reviewer. Redact secrets and personal data.

## Regression checks

- [ ] Run the actual host build, automated tests and relevant integration checks identified by 00. Report failures, skipped tests and untested environments separately. For desktop repository changes run `npm test` from the [desktop root](../../README.md#check). It builds both UIs, runs isolated trick handlers and exercises the Explorer and packaged GUI with Playwright. The local SDK transport cannot verify live host chat or platform grants.
- [ ] Confirm existing launcher order, search from within tricks, split and expanded views, chat, reminders and return focus remain functional wherever affected.
- [ ] For navigation changes, compare an installed trick without links, Notepad by declared path, an expired destination, a revoked share and a missing upload as applicable. Verify hidden content stays hidden.
- [ ] For notifications, test duplicate and muted events, independent read state, private previews, denied device permission and quiet hours. Verify the original task, chat and routine remain untouched.
- [ ] For shared state, use two devices on one test account and a second isolated account. Verify convergence, independent pins and positions, retry, stale edits and revocation. Check rotation and resizing never persist an unintended layout.
- [ ] Verify keyboard access, equivalent touch and menu actions, visible focus, dismissal, screen-reader names and announcements, reduced motion and both themes. Inspect the final diff for unrelated changes.
- [ ] Record a reason for each inapplicable regression check. An unavailable required test is a blocker. Discovery uses its own read-only checks and needs no new UI.

## Visual evidence

For changed UI, capture the applicable [viewport probes](VISUAL-DIRECTION.md#responsive-behavior) in **light and dark**. Include the primary flow, the spec’s named failure or recovery states and relevant focus or menu states. Label evidence with ID, state, viewport and theme. Note emulator versus physical device and any platforms not exercised. Use synthetic data. Compare interaction, hierarchy, privacy and clipping against the named mockups. Record justified differences.

For 00, attach baseline observations or safe existing captures with source and date. Label illustrative mockups separately. Do not claim a real-device or delivery test based on an illustration.

## Decision

1. Check every criterion against evidence. If any required item is incomplete, record what remains and keep the run In progress or Blocked.
2. With all required checks passing, set **Ready for review** and stop. The reviewer can use the [feedback prompt](EXECUTION.md#address-review-feedback) for changes.
3. Only after an explicit human [acceptance](EXECUTION.md#accept-a-result), record Accepted with the decision reference. Leave the next row unchanged.
