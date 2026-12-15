# 06 · Notes, documents and saved views

**Objective** — Keep source references on a desk and let people reopen or repair them without duplicating original content.

**Requires** — Accepted [05](05-desks-home.md), verified declared links, media access and chat fallback from 00 and approval of 06.

## User stories and boundary

- As a traveler, I can open the Itinerary note by its Notepad path or download the original hotel booking PDF.
- As someone whose access changed, I can identify an unavailable slot and relink it without exposing protected content.

Follow [reference resolution](../ARCHITECTURE.md#launch-and-reference-resolution). Store owner and reference keys, approved view parameters and optional user-approved excerpt snapshots. Keep access tickets transient. Only the owning trick can supply a valid resumable view.

## UI and interactions

Use [01 · Cuenca](../../desks/01-cuenca.png) and the item row in [05 · Desktop](../../desks/05-shortcuts.png). Distinguish notes by path and uploads by name and date. Add a reference through an authorized picker. Open directly when supported. Use [02 · Ask Pana](../../desks/02-ask-pana.png) for an explicitly requested fallback with pending, card, failure and retry states. Show loading, empty picker, unavailable, relink and permission-denied states.

## Acceptance criteria

- [ ] **06.1** Add a note and PDF. The second device sees the same authorized references. Open the note via its declared path and obtain a fresh authorized media link for each download. Neither action imports or duplicates the file.
- [ ] **06.2** Previews require explicit approval and verified access. Label note excerpts as snapshots. Suppress sensitive previews. Revocation or uncertain access hides protected details before display, including on reload.
- [ ] **06.3** A missing upload keeps its slot, removes the preview and shows **File unavailable** with Relink or Ask Pana. A moved note requires explicit relinking. Never guess a similar path. A canceled or failed relink preserves the original reference.
- [ ] **06.4** Show **Continue** only for an owner-validated destination. A legacy trick without links opens at home. An invalid item produces a recovery notice. Closing restores focus to the originating slot.
- [ ] **06.5** Ask Pana occurs only on user request. Show pending until a response, handle failure and use the existing card flow with renewed permission checks. The normal open path requires no chat round trip.

## Verification and exclusions

**Automated tests.** Test Notepad by path, legacy home, unsupported resume, expired and revoked media, moved items, loss of access between preview and activation, relink cancel and success, and a simulated card response. Inspect saved state for temporary links or copied content.

**Visual evidence.** Capture distinct note and document tiles, hidden preview, missing slot, relink and pending recovery in both themes at the [review widths](../VISUAL-DIRECTION.md#responsive-behavior). Mixed stacks belong to 07 and chat suggestions to 08. Exclude document editing, permanent media caching and standalone organizer development.

**Stop.** Attach 06.1–06.5 and redacted recovery evidence to [Review](../REVIEW.md) and stop at Ready for review.
