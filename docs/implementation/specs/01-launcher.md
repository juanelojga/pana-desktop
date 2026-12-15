# 01 · One-action launcher

**Objective** — Put favorite installed tricks within one action on desktop while preserving the existing launcher.

**Requires** — Accepted [00](00-host-discovery.md), verified launcher, permissions and device storage, and approval of 01.

## User stories and boundary

- As a frequent user, I can pin Todo Lists, put it first and open it from anywhere the rail is available.
- As someone using an older trick, I can find and open it even if it has no declared links or events.

Use the [host launcher and device pins](../ARCHITECTURE.md#logical-interfaces). Read current metadata and grants for every entry. Keep Edit apps and the original All tricks order independent of the pinned section.

## UI and interactions

Follow the rail in [05 · Desktop](../../desks/05-shortcuts.png) and compare with [07 · Today](../../desks/07-today.png). Show a loading state, a useful All tricks action with zero pins, ordered favorites at the top, search results or no matches, retry on load failure and a neutral unavailable entry after revocation. Use Edit and the context menu for Pin, Unpin and Move. Provide keyboard move controls alongside drag.

## Acceptance criteria

- [ ] **01.1** Pin two installed tricks, reorder them, reload and unpin one. The saved order is device-local, duplicates are prevented, and neither All tricks order nor notification settings change.
- [ ] **01.2** One activation of a favorite reaches the same installed trick with the same access and behavior as its launcher entry. Verify a trick without deep links. Closing returns focus to the origin or its nearest surviving list.
- [ ] **01.3** All tricks remains reachable. Ctrl/Cmd+K works from the shell and an open trick. A partial name returns the installed entry. Clicking or activating a selected result launches exactly once. Escape cancels and returns focus.
- [ ] **01.4** A revoked or uninstalled trick never launches from a stale pin. A failed order write restores the prior order and offers retry. Signing into another account reveals no previous pins.

## Verification and exclusions

**Automated tests.** Exercise pin persistence on two devices, duplicate pin requests, failed storage, keyboard reorder, empty and no-match states, launch parity, focus return, revoked access and existing chat and launcher regressions.

**Visual evidence.** Capture the desktop rail empty and populated, Edit with keyboard focus, and search in both themes. Compare against the [visual guide](../VISUAL-DIRECTION.md). The touch dock belongs to 02, badges to 03 and the illustrated home to 05. Exclude new trick installation, new event subscriptions and desk editing.

**Stop.** Submit evidence for 01.1–01.4 through [Review](../REVIEW.md) and stop at Ready for review. Keep all changes local.
