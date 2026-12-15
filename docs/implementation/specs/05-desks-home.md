# 05 · Optional Desks home

**Objective** — Give people shared workspaces of shortcuts that open through Pana and can become their preferred start screen.

**Requires** — Accepted [04](04-priority-banners.md), launcher and responsive behavior from 01–02, inbox from 03, verified storage and approval of 05.

## User stories and boundary

- As a traveler, I can create Cuenca, add my existing tricks and open the same desk from another device.
- As a designer, I can use Studio with a different shortcut set and keep my favorite pins when switching desks.

Use [shared desk IDs and local layout](../ARCHITECTURE.md#ownership-and-persistence). The account owns names and membership. This device owns home preference, last desk, focus and placement slots. Keep shortcut placement distinct from installation, pinning and notification preferences.

## UI and interactions

Follow [05 · Desktop](../../desks/05-shortcuts.png), the desk switcher in [09 · Touch](../../desks/09-touch.png) and the workspace in [01 · Cuenca](../../desks/01-cuenca.png). Offer Desks from host navigation, an explicit home preference, All tricks, search, create, rename, switch, Add to desk and remove shortcut. Use an illustrated cover with a readable fallback. Handle first use, empty desk, loading, missing desk, unavailable shortcut, save error and concurrent edits.

## Acceptance criteria

- [ ] **05.1** Existing users keep the current default home. Opting in opens the last accessible desk on the next start. Opting out restores the previous start experience. A missing or archived desk returns safely to the desk list.
- [ ] **05.2** Create and rename a desk while retaining its stable ID. Reject blank names. Switching desks changes shortcuts while preserving device pins, accessible chat, notification access and the original launcher order.
- [ ] **05.3** Add the same installed trick to two desks. Removing one placement leaves the other, its favorite and the original installation intact. Re-adding an existing reference reveals it without creating a duplicate.
- [ ] **05.4** One activation opens the current authorized trick. Close restores the desk and focus. A newly synced item takes a free trailing position without rearranging other items or consuming intentional gaps.
- [ ] **05.5** Two devices see the same names and members with independent layouts and pins. A failed edit restores confirmed state. Stale conflicting edits surface for review. Rotation and switching accounts neither leak nor overwrite state.

## Verification and exclusions

**Automated tests.** Cover first run, opt-in and opt-out, create and rename, concurrent membership edits, restart, duplicate additions, cross-device reflow, unavailable destinations, normal launch parity, focus and return to the desk list.

**Visual evidence.** Capture first use, populated home, selected desk, mobile switcher and fallback cover in both themes at the [review widths](../VISUAL-DIRECTION.md#responsive-behavior). Notes and files arrive in 06, stacks and archive in 07 and generated desks in 08. Exclude sample content as account defaults.

**Stop.** Submit 05.1–05.5 with a two-device comparison through [Review](../REVIEW.md) and stop at Ready for review.
