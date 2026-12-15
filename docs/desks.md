# Pana Desks

**Design proposal · Desktop and tablet · Illustrative data**

## Open a favorite in one action

**Proposed Pana home.** Put frequently used tricks within reach and keep important updates visible. A click on Todo Lists should open the installed trick, even if it has never heard of Desks.

![Proposed desktop with three pinned favorites, Cuenca shortcuts, a note, a PDF and a notification inbox](desks/05-shortcuts.png)

### Build on the existing launcher

Keep Pana’s launcher responsible for opening tricks. Use the same installed trick ID, name, icon, permissions and launch behavior from the rail, search and every desk. A shortcut is a reference. It installs nothing and copies no data. Closing a trick returns to the desk and restores focus.

**Favorites** stay at the top of the rail in the order you choose. **Shortcuts** belong to the current desk. Cuenca can include Todo Lists and Whiteboard while Studio includes Backstage and Design Showcase. Adding a shortcut to another desk leaves the original in place.

### Make the first release useful on its own

Start with favorites, one-click opening and a way to find everything else. Keep **All tricks** available and preserve the existing launcher order. Add notification controls for participating tricks next. The organizer can follow independently. A separate trick alone can’t deliver the one-click launch shown here.

## The same tricks on a tablet

**Proposed touch layout.** A tap opens a trick. A long press opens its menu. The dock beside the composer holds the same favorites as the desktop rail.

![Tablet layout with a long-press menu for Routines, a dock and the existing Pana composer](desks/09-touch.png)

### Add an existing trick

Open **All tricks**, hold Routines and choose **Pin to favorites**. It appears in the dock on every desk. Choose **Add to desk** to place it on just one desk. Removing the shortcut leaves the original trick installed. Pinning never turns on alerts.

### Keep the layout predictable

Keep icons in their saved order when rotating or resizing. Preserve empty slots. Show overflow in **More** without dropping favorites or rewriting the desktop layout. Offer the same menu through **Edit**, right-click and keyboard controls. This is an in-Pana dock. Native iPad Home Screen integration is outside the proposal.

## Choose what deserves attention

**Proposed host settings.** Give each trick separate controls. You can keep Todo Lists one tap away and hear nothing from it, or surface only approaching deadlines.

![Dark mode preferences for Todo Lists, with separate settings for due tasks, list updates, sound and privacy](desks/06-preferences.png)

### Three choices for each supported event

**Priority** brings the alert to the top of the inbox and can show a banner. **Inbox only** keeps a record without interrupting work. **Off** skips that event. In this example, due tasks are priority, list changes go to the inbox and completed tasks are off.

### Show only what the trick can provide

Pana needs an explicit source trick and event type to offer these controls. Don’t infer priority from chat text. A trick without events keeps its normal launcher and chat behavior. Explain why detailed options are unavailable and offer an existing Pana reminder where useful.

### Keep private details private

Unread counts, desktop banners, sound and preview text are independent settings. Default to silent delivery and hidden details. The preview responds immediately. Changes affect future alerts. Turning off a banner leaves the underlying task, chat and routine intact.

## Act without losing your place

**Proposed priority banner.** You’re arranging the morning route in Whiteboard. A Todo Lists deadline approaches. You can open the task or continue working.

![A private priority banner above the chat next to Whiteboard, with Open task and Snooze actions](desks/08-banner.png)

### One notification, several ways to find it

The banner, rail badge and inbox refer to one event. Use a stable event ID to collapse retries. Opening the alert marks that event read after successful navigation. Opening a trick from the rail leaves its other unread alerts alone. **Mark all as read** changes the inbox state only.

**Open task** appears only with a supported, authorized destination. Otherwise label the button **Open Todo Lists** and go to the trick’s normal start screen. A revoked destination must never expose a cached task title or bypass access checks.

### Quiet by design

Dismissing the banner leaves the alert in the inbox. **Snooze 10 min** postpones this banner only. Skip the repeat if the task is already resolved. Avoid a second banner for the same Pana reply. Respect device notification permissions and quiet hours. Announce updates without stealing keyboard focus.

## What works in Pana now

**Existing behavior, illustrated.** Put a trick near the top of the rail for quick access. Ask Pana for a specific reminder with a trick card. The example task list and conversation are fictional.

![Illustration of a reordered launcher with Todo Lists open beside a Pana reminder and tappable card](desks/07-today.png)

### Find and open a trick

On desktop, choose the pencil for **Edit apps** and drag favorites near the top of the existing rail. The host stores one launcher order. This is reordering, so another edit can move them again.

In staging, **Ctrl+K** opened search. Typing part of “Design Showcase” and clicking its result opened the installed trick. Clicking its visible rail icon also opened it directly. Enter by itself did not open the result in that test. Keep the existing search shortcut available from inside tricks.

### Get a reminder today

“Remind me at 4:30 PM to confirm the airport pickup. Include a card for Todo Lists.” A reminder can arrive in Pana chat. Pana reports that its replies can also trigger permitted push notifications under Pana’s name. Delivery to a specific device was not tested. Current push messages do not provide the per-trick controls shown earlier.

## A desk for unfinished work

**Optional organizer trick.** Desks can keep a set of references beside Pana chat before the host gains native desk support. The launcher rail stays available for direct access.

![Cuenca organizer with an itinerary, hotel booking, Tickets stack and trick references beside chat](desks/01-cuenca.png)

### Keep references to the original items

Show Notepad notes by path and user-uploaded files by name and date. **Download** uses Pana’s authorized media link. A booking PDF stays a document. The organizer does not need to import it into Notepad. Keep tickets and notes together in a mixed stack.

A note preview can be a user-approved excerpt saved with the desk. Treat it as a snapshot. Hide it if access cannot be verified. Keep previews off for sensitive content and never store access tickets as permanent links.

### Resume honestly

Restore the last desk, stack membership, focus and item positions. A shortcut may offer a declared starting view. Show **Continue** only when the owning trick supplies a valid destination. A screen description is insufficient to recreate navigation or recover unsaved work. Each existing trick keeps responsibility for its records and drafts.

## Turn chat into a desk

**Proposed Rewind flow.** Say “Save this as a desk.” Pana suggests items from the conversation. A review card opens a draft in Desks using a declared link.

![Cuenca review with seven selected items and the original conversation still visible](desks/03-rewind.png)

### Review before saving

Choose the name, check each item and remove anything private or irrelevant. Pana supplies candidate trick names and note paths through chat. The organizer should not depend on undocumented access to another trick’s data. Keep unavailable items unchecked with a reason.

Cancel discards the draft. Save commits the selected references and positions together. A retry must not create another desk. If Cuenca exists, show what would be added and preserve existing positions. Saving never replays earlier actions, enables a routine or copies the conversation.

### Come back later

The new trick would declare a desk ID parameter, validate ownership and use its own queries and events for chat and screen edits. Pana can then send a card that opens that desk. Treat a missing desk as unavailable and return to the desk list. A chat shortcut should never confer new access.

## Where a shortcut needs the host

**Organizer limitation.** A standalone trick has no supported way to open another trick directly. A person who just wants Notepad should be able to click its existing rail icon immediately.

![Itinerary selected in Desks with Ask Pana to open and the resulting Notepad card in chat](desks/02-ask-pana.png)

### Opening a specific note from an organizer

Select Itinerary and choose **Ask Pana to open**. Desks can notify Pana of the requested reference. Pana resolves the Notepad path and replies with a card. Tapping the card opens the note. Show a pending state until the response arrives. If the note moved, ask to relink it. Never guess from a similar filename.

### Opening the same note from native Desks

With launch handling in Pana itself, selecting Itinerary can go directly through the existing declared-link mechanism. Use the same validation as a chat card. Older tricks without links still open at home. The person needs no new account, extra installation or duplicate copy of the trick.

### Missing files

For a missing upload, keep the slot, remove the preview and show **File unavailable** with **Ask Pana** or **Relink**. A stored file reference is not an archival guarantee. Pana reported different retention for generated files and user uploads, and limits on guest access.

## Organize without rearranging

**Optional organizer trick.** Studio groups design tools while keeping a note and brief in their familiar places. A pin inside this organizer stays local to Desks.

![Dark Studio desk with a Design stack open and a chat explanation of faster launcher access](desks/04-studio.png)

### Move, group and undo

**Move to desk** transfers a placement and leaves a gap. **Add to desk** creates another reference. If the item is already there, reveal it and ask before replacing its saved view. Keep both layouts unchanged on failure. Offer **Undo** after a successful move or approved conversational edit.

Group selected items at the first selected position. Preview the free slots before ungrouping. Keep stacks one level deep. Newly installed tricks appear in the existing launcher and can be offered under **Unplaced**. Never move other icons to accommodate them.

### Finish a desk

A temporary desk offers **Finish desk**. Confirm before archiving. Retain layout and source references, stop previews and recheck access on restore. Keep global favorites, installed tricks and the original files intact. Ask separately before pausing any related routine.

## Compatibility and release checks

This proposal reuses Pana’s installed tricks. Basic launch is the common behavior. Deep links, resumable views and event-specific alerts depend on what each trick supports.

### Compatibility by capability

| Existing capability | Reuse | Fallback or addition |
| --- | --- | --- |
| Installed launcher entry | Use Pana’s normal open action and current permissions for any launchable trick. | The host adds favorites and desk placement. Preserve the global launcher order. |
| Declared view parameters | Use the trick’s own validation and navigation. Notepad accepts a path. | Open trick home when no view is supported. If an item is missing, say so. |
| Chat and routines | Use Pana’s existing composer, cards and pausable routines. | A trick notifying Pana does not itself send a user-facing push. |
| User uploads | Use authorized media links. Check availability on each open. | No access means no preview. Offer relinking. |
| Structured events | Reuse existing event data where its meaning and source are known. | Add opt-in notification categories and host delivery. Never invent a badge from a generic data refresh. |

### Verify before release

Test one existing trick with no links, Notepad by path, a shared trick with revoked access and an unavailable file. Compare opening from a favorite with opening from the current rail. Both should reach the same trick with the same permissions in one action. Check that rearranging, switching desks and rotating the display leave the original data intact.

For alerts, test a duplicate, a muted category, an expired link, hidden previews and denied system notification access. Verify keyboard and touch alternatives, focus return, both themes and reduced motion. Follow the [Pana Design System](../public/design/DESIGN.md).

### Evidence and limits

The desktop rail, split view, expanded view and search were inspected on staging on 14 December 2026. Pana reported checking host code and trick docs. See the [frontend guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/frontend.md#7-deep-links) for link and media behavior and the [backend guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/backend.md#5-how-the-gui-and-the-agent-call-it) for shared queries and events. The [Explorer](../README.md) runs without a Pana host. The screens are mockups. No live integration, exhaustive trick compatibility test or physical iPad test was performed.
