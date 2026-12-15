# 03 · Notification inbox and rules

**Objective** — Let people choose which structured updates matter and read them across devices.

**Requires** — Accepted [02](02-responsive-launcher.md), verified event and authorization boundaries from 00 and approval of 03.

## User stories and boundary

- As a Todo Lists user, I can prioritize deadlines, keep list changes in my inbox and skip completed tasks.
- As a user of a trick without events, I can keep using it and discover existing Pana reminders without seeing invented notification categories.

Use [account rules and inbox identity](../ARCHITECTURE.md#logical-interfaces). Connect at least one authorized, real participating source identified in 00. If host additions are needed, implement only the agreed structured source and inbox interfaces. Keep fixture-only results clearly labeled. Preserve legacy chat and push behavior.

## UI and interactions

Use [05 · Desktop](../../desks/05-shortcuts.png) for priority and earlier groups and [06 · Preferences](../../desks/06-preferences.png) for category choices. Open the inbox through the host before Desks home exists. Use a panel or sheet for preferences with a separate pin control. Show loading, empty, unavailable categories with explanation, no permission, retryable sync failure and a stale destination. Show a reminder option only when supported.

## Acceptance criteria

- [ ] **03.1** Each declared category supports Priority, Inbox only and Off. Newly introduced categories require opt-in. A change affects future events only. Pinning, unread count visibility and alert rules are independent. No rules arise from chat text or a generic refresh.
- [ ] **03.2** A stable source event delivered twice creates one inbox entry and one unread increment. Priority sorts ahead of ordinary entries, newest first within each group. Off creates no entry. Inbox only never interrupts.
- [ ] **03.3** Show **Open task** only for a supported, authorized destination. Otherwise offer **Open Todo Lists** if trick home remains authorized. Suppress cached private details immediately on revocation. Failed navigation leaves the event unread.
- [ ] **03.4** Following a successful alert action marks only its event read. Opening from the rail clears nothing. Mark all as read affects only observed inbox events, leaving later arrivals, tasks, routines and chat intact.
- [ ] **03.5** Rules and read state converge across two devices. Count visibility stays local. A failed write exposes retry and reconciles with the account without duplicate counts.

## Verification and exclusions

**Automated tests.** Test trusted and unsupported sources, duplicate delivery, identical IDs from different sources, muted events, concurrent arrivals, revoked or expired links, failed navigation, account isolation and read synchronization. Exercise the participating source in the host integration harness.

**Visual evidence.** Capture populated, empty and unsupported states, category settings and hidden counts at the [review widths](../VISUAL-DIRECTION.md#responsive-behavior) in both themes. Banner controls, sound, snooze and preview belong to 04. The underlying desk in the images belongs to 05.

**Stop.** Provide evidence for 03.1–03.5, including source provenance, in [Review](../REVIEW.md). Stop at Ready for review.
