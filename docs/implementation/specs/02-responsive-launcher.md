# 02 · Responsive launcher

**Objective** — Make launcher actions usable on phones, tablets and resized desktop windows without losing order or access to chat.

**Requires** — Accepted [01](01-launcher.md), host shell findings from 00 and approval of 02.

## User stories and boundary

- As a tablet user, I can tap a trick to open it or hold it to manage favorites.
- As a phone or keyboard user, I can reach every favorite, including overflow items, without a long press or drag.

Render the same [device favorites](../ARCHITECTURE.md#ownership-and-persistence) through rail, dock and compact controls. Keep layout adaptation separate from persisted pin edits. A different device starts with its own pins and the same authorized library.

## UI and interactions

Follow [09 · Touch](../../desks/09-touch.png) and [05 · Desktop](../../desks/05-shortcuts.png). Place the tablet dock beside the existing composer. At phone widths use compact favorites, More, a single-column list and sheets. Cover loading, no pins, overflow, selected and pressed states, canceled gestures, failed saves and revoked entries. Show only actions already supported.

## Acceptance criteria

- [ ] **02.1** A tap opens once. A long press opens the menu without a launch. Scrolling or canceling the gesture performs neither action. Edit, right-click and keyboard offer the same available commands.
- [ ] **02.2** A user can pin Routines from All tricks, move it, reach hidden pins through More and unpin with touch or keyboard. Closing a sheet or menu returns focus to the trigger or visible equivalent.
- [ ] **02.3** Rotate portrait to landscape, resize across all layouts and return. Selection, pin order, saved gaps and local state survive. No resize or overflow transition writes an arrangement.
- [ ] **02.4** With a software keyboard, zoom or a long localized label, search, All tricks, composer and Edit remain operable with no clipped controls or horizontal page scroll. Errors restore the last confirmed view.

## Verification and exclusions

**Automated tests.** Run the [viewport probes](../VISUAL-DIRECTION.md#responsive-behavior) with touch and keyboard. Test overflow at zero, exactly fitting and one extra item, rotation with an open menu, scrolling versus holding, long labels, canceled edits, retry and cross-device pin isolation.

**Visual evidence.** Capture both tablet orientations, phone sheet, desktop rail, focused More and the long-press menu in both themes. Label emulation and physical-device observations separately. Notifications belong to 03–04 and Add to desk to 05. Exclude operating-system home screen integration.

**Stop.** Attach results for 02.1–02.4 to the [review packet](../REVIEW.md) and stop at Ready for review.
