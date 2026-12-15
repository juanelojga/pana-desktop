# 07 · Arrange, group and finish desks

**Objective** — Let users organize work deliberately, undo a move and archive a desk while preserving its sources.

**Requires** — Accepted [06](06-notes-and-documents.md), shared membership and local layout from 05, and approval of 07.

## User stories and boundary

- As a designer, I can group tools and documents in Studio without displacing unrelated items.
- As a traveler, I can finish Cuenca after the trip and restore it later with its layout and references.

Follow [synchronization and recovery](../ARCHITECTURE.md#synchronization-and-recovery). Share stack membership, desk membership and archive status. Keep locations and open or focused controls device-local. Use one atomic operation for edits spanning desks. Preserve unrelated edits when undoing.

## UI and interactions

Follow [04 · Studio](../../desks/04-studio.png) for an expanded stack and [01 · Cuenca](../../desks/01-cuenca.png) for mixed items. Provide Arrange, selection, drag and menu alternatives, Move to desk, Add to desk, Group, Ungroup, Undo, Finish desk and Restore. Show pending, empty stack, conflicting placement, unavailable source, failed edit, archive confirmation and restored states. Prevent nested stacks.

## Acceptance criteria

- [ ] **07.1** Rearrangement changes only this device. Move transfers a placement and leaves a gap. Add preserves the source. A duplicate reveals the destination and requires approval before replacing a saved view. A failed move or cancellation leaves both layouts intact.
- [ ] **07.2** Group selected notes, files and shortcuts at the first selected position. Preserve unrelated slots. Show a free-slot preview before ungrouping and allow cancel. Stack membership follows the account while other devices retain their own arrangement.
- [ ] **07.3** Offer Undo after a move or approved edit. Revalidate before reversal. A conflicting later change triggers review without overwriting unrelated changes. Keyboard and touch users can complete every arrangement action.
- [ ] **07.4** A new installation appears in All tricks and is discoverable under Unplaced when it has no desk placement. Installation alone never changes existing layouts.
- [ ] **07.5** Confirm Finish desk before archiving. Retain references and device layout, stop previews and remove the desk from active choices across devices. Preserve favorites, files and installations. Pausing a related routine requires a separate explicit choice. Restore rechecks access before revealing content.

## Verification and exclusions

**Automated tests.** Cover move and add, failed multi-desk writes, duplicate views, undo after concurrent changes, keyboard reorder, one-level mixed stacks, cancellation, device rotation, two-device archive propagation, restore after revocation and routine independence.

**Visual evidence.** Capture expanded Studio, selected items, ungroup preview, Undo, archive confirmation and restored gaps at the [review widths](../VISUAL-DIRECTION.md#responsive-behavior) in both themes. Exclude nested stacks, deletion of source content and automatic routine changes. Conversational editing uses this same behavior in 08.

**Stop.** Record 07.1–07.5 with before-and-after layout evidence in [Review](../REVIEW.md) and stop at Ready for review.
