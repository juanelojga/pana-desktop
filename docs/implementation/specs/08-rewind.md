# 08 · Rewind from chat

**Objective** — Turn a conversation into an explicitly reviewed set of desk references and reopen it later from a Pana card.

**Requires** — Accepted [07](07-desk-organization.md), verified chat, card and draft ownership paths from 00, and approval of 08.

## User stories and boundary

- As a traveler, I can say “Save this as a desk,” exclude private items and create Cuenca once.
- As someone returning to a plan, I can see proposed additions to an existing desk and follow its card on another device.

Use the [Rewind and retry contract](../ARCHITECTURE.md#synchronization-and-recovery). Accept suggestions only from the authorized chat operation. Resolve candidates through declared references and current permissions. Chat and screen edits use the same desk operations. The host owns the draft and the account owns the resulting desk.

## UI and interactions

Use [03 · Rewind](../../desks/03-rewind.png) for the review and [05 · Desktop](../../desks/05-shortcuts.png) for the saved result. Keep the original conversation reachable. On mobile, return from review to the same conversation. Show pending suggestions, an editable name, checked candidates, unavailable choices with reasons, selection count, empty selection, existing-desk comparison, cancel, saving, retry and success.

## Acceptance criteria

- [ ] **08.1** An explicit request produces a review card and a declared, owner-validated draft link. Opening it makes no persistent desk edit. Candidate trick names, note paths and uploads resolve through supported sources. Unavailable items stay unchecked and cannot be saved.
- [ ] **08.2** The user can rename, deselect and cancel. Require a nonblank name and at least one valid selection. Cancel discards the draft. Saving never copies the conversation, replays prior actions, grants access or enables routines.
- [ ] **08.3** When a desk already exists, show additions and duplicates before confirmation. Preserve existing positions and require explicit approval to replace a saved view. If membership or access changes during review, refresh the comparison and request confirmation again.
- [ ] **08.4** Save the reviewed changes and originating layout intent together. Double activation, interruption or a lost response followed by retry yields one desk and one of each selected reference. An unsuccessful write leaves no partial desk. Offer Undo for an approved conversational edit using 07 safeguards.
- [ ] **08.5** A saved card reopens the same desk ID on another authorized device with that device’s layout. Missing, archived or unauthorized destinations disclose no protected data and return to the desk list with an explanation.

## Verification and exclusions

**Automated tests.** Use isolated chat fixtures and the host card integration harness. Cover invalid and foreign draft IDs, partial selection, no candidates, cancellation, existing-name comparison, changed access, repeated save, reconnect, undo and cross-device reopen. Verify original source, conversation and routine data remain unchanged by save.

**Visual evidence.** Capture the draft with an excluded item, existing-desk comparison, interrupted save recovery and reopened desk in both themes at the [review widths](../VISUAL-DIRECTION.md#responsive-behavior). This is the last assignment. Earlier launcher, alerts and organization controls remain regression targets. Exclude autonomous chat edits, historical action replay and new access grants.

**Stop.** Submit 08.1–08.5 and final cross-feature regressions through [Review](../REVIEW.md). Stop at Ready for review. Even after acceptance, no automatic release or deployment follows.
