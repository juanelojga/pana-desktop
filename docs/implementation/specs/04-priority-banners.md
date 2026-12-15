# 04 · Priority banners

**Objective** — Present an eligible priority update without revealing private details or taking focus from the current activity.

**Requires** — Accepted [03](03-notification-inbox.md), confirmed delivery and reply correlation mechanisms from 00 and approval of 04.

## User stories and boundary

- As someone working in Whiteboard, I can open an authorized task or postpone its banner without changing the task.
- As someone sharing a screen, I can hide details and keep alerts silent while retaining the inbox.

Use the [existing inbox identity and device delivery policy](../ARCHITECTURE.md#synchronization-and-recovery). Apply permission and quiet-hour checks at delivery time. Deduplicate related Pana replies using verified correlation information. Do not infer identity from similar text.

## UI and interactions

Follow [08 · Banner](../../desks/08-banner.png) and the delivery settings in [06 · Preferences](../../desks/06-preferences.png). Show a private preview immediately as settings change, using example content. Support a compact, nonblocking presentation, Dismiss, Snooze 10 min and an authorized open action. Explain a denied permission in settings. Keep the inbox available during quiet hours, resolution checks, delivery failures and permission changes.

## Acceptance criteria

- [ ] **04.1** Banners, unread counts, sound and details are independently configurable. Initial presentation is silent with details hidden. The live preview reflects choices without sending a real alert or changing past inbox entries.
- [ ] **04.2** Only opted-in Priority events may interrupt. Suppress delivery when permission is denied, quiet hours apply or the same update already generated an interruption through a Pana reply. One event produces one inbox entry across all surfaces.
- [ ] **04.3** Dismiss leaves the event in the inbox. Snooze delays this banner alone for ten minutes. At expiry recheck eligibility, read status, access and resolution. Suppress stale or unverifiable repeats, including after restart.
- [ ] **04.4** Announce updates without moving focus or interrupting typing. Open an authorized destination or offer permitted trick home through the same read logic as 03. A revoked destination reveals no private title. Turning delivery off changes no source records.

## Verification and exclusions

**Automated tests.** Use a controlled clock for quiet hours, snooze expiry, restart, resolution during snooze and permission loss. Test duplicate events and reply correlation, failed opens, keyboard dismissal, preserved composer input and independent device settings.

**Visual evidence.** Capture the redacted banner over active work, settings preview, permission-denied state and compact presentation across [review widths](../VISUAL-DIRECTION.md#responsive-behavior) in both themes. Use synthetic titles. The illustrated desk belongs to 05. Exclude changes to task deadlines, routines or general chat push policy.

**Stop.** Record 04.1–04.4 and timing evidence in the [review packet](../REVIEW.md) and stop at Ready for review.
