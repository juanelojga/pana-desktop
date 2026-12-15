# Pana Desks implementation guide

Give people one-action access to installed tricks, control over interruptions and a place to resume work alongside Pana chat. Desks is an optional home inside Pana. A person who never enables it keeps their current start screen.

**Development implementation.** The installed trick and its current verification record are in [Progress](PROGRESS.md#installed-trick). The native host objectives below remain the reference for capabilities that need Pana platform changes.

**Start here.** The first assignment is [00 · Host discovery](specs/00-host-discovery.md). Obtain the Pana host checkout and use the [discovery prompt](EXECUTION.md#host-discovery) when you approve that assignment. This package alone authorizes no work.

## How to use this package

1. Read the [proposal](../desks.md) for intent and [glossary](../../GLOSSARY.md) for project vocabulary. The nine illustrations contain sample data and span multiple releases.
2. Check [Progress](PROGRESS.md) for the current decision, open work and blockers. Read only the approved specification and its relevant [architecture](ARCHITECTURE.md) and [visual direction](VISUAL-DIRECTION.md) sections.
3. Follow [Execution](EXECUTION.md) for a single run. Use [Review](REVIEW.md) to judge the result against the numbered criteria. Acceptance and approval of the next assignment are separate decisions.

The desktop repository contains the Explorer, the Pana Design System snapshot and this handoff. The host owns live behavior. Keep this package available alongside the host checkout. Follow each checkout’s own instructions in that checkout. An Explorer demo cannot establish host compatibility.

## Review sequence

Every row requires acceptance of the preceding row. The order sets review boundaries even where the underlying features are independent. The last column identifies earlier behavior each assignment reuses.

| ID and assignment | User outcome or decision | Builds on |
| --- | --- | --- |
| [00 · Host discovery](specs/00-host-discovery.md) | Confirm where the work belongs and what the host supports | Authorized host source |
| [01 · Launcher](specs/01-launcher.md) | Pin, order, find and open tricks on desktop | 00 launcher and storage findings |
| [02 · Responsive launcher](specs/02-responsive-launcher.md) | Reach the same actions with touch, keyboard and limited space | 01 favorites and search |
| [03 · Notification inbox](specs/03-notification-inbox.md) | Choose event rules, read updates and follow permitted links | 00 event sources, 01–02 launcher |
| [04 · Priority banners](specs/04-priority-banners.md) | Receive, dismiss or snooze private interruptions | 03 event identity and rules |
| [05 · Desks home](specs/05-desks-home.md) | Choose a home and switch between shared sets of shortcuts | 01–02 launcher, 03 inbox |
| [06 · Notes and documents](specs/06-notes-and-documents.md) | Open authorized references and recover missing items | 05 placements |
| [07 · Desk organization](specs/07-desk-organization.md) | Arrange, move, group, undo, finish and restore | 05–06 references and positions |
| [08 · Rewind](specs/08-rewind.md) | Review chat suggestions and save a desk once | 05–07 edits and 00 chat contracts |

## Product decisions

- A favorite is a pin for this account on this device, visible across desks. A shortcut is a shared desk reference. Neither operation installs a trick or subscribes to events.
- The account carries the same authorized library, desks, items, stacks, archive state, inbox and rules. Devices own positions, pins and presentation. Resizing a window changes only the rendering.
- The host opens installed tricks and checks access. Tricks own their records and drafts. A reference grants no access. Enhanced navigation and alerts require explicit support.
- The native host path supersedes the proposal’s optional standalone organizer. Preserve the useful fallback interactions for unavailable items. Existing chat, reminder cards, launcher order and split or expanded views remain functional.

## Proposal coverage

| Proposal section | Where to verify it |
| --- | --- |
| [Open a favorite](../desks.md#open-a-favorite-in-one-action) | 01.1–01.4 launch parity, order and access · 05.2–05.4 desk shortcuts |
| [Touch](../desks.md#the-same-tricks-on-a-tablet) | 02.1–02.4 gestures, dock and overflow · 05.3–05.5 placement and rotation |
| [Attention](../desks.md#choose-what-deserves-attention) | 03.1–03.2 categories and unsupported sources · 03.5 synchronized rules · 04.1 privacy controls |
| [Act in place](../desks.md#act-without-losing-your-place) | 03.2–03.4 identity, destination and read state · 04.2–04.4 delivery and snooze |
| [Current behavior](../desks.md#what-works-in-pana-now) | 00.2 and 00.4 baseline · 01.3 search · 03.4 and 04.2 chat and reminder regressions |
| [Unfinished work](../desks.md#a-desk-for-unfinished-work) | 05.1 and 05.4–05.5 resume · 06.1–06.4 references and previews · 07.2 stacks |
| [Chat to desk](../desks.md#turn-chat-into-a-desk) | 08.1–08.5 review, cancel, save, merge and reopen |
| [Host navigation](../desks.md#where-a-shortcut-needs-the-host) | 00.2 and 00.4 capabilities · 01.2 launcher · 06.1–06.5 direct access, missing items and chat fallback |
| [Organization](../desks.md#organize-without-rearranging) | 07.1–07.5 placement edits, undo and archive · 08.4 conversational undo |
| [Compatibility](../desks.md#compatibility-and-release-checks) | 00.1–00.5 evidence and the [review checks](REVIEW.md#regression-checks) applied throughout |

If host evidence contradicts an approved product decision, record the conflict and bring it to review before changing the decision.
