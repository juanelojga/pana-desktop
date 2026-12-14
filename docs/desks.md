# Pana Desks

**Product design proposal · Pana’s main interface · Illustrative data**

## A desktop for what you’re doing

You remember “Cuenca.” You shouldn’t have to remember whether the hotel booking came from chat, which trick holds your itinerary or where you left the walking route.

![Cuenca with Maps, an itinerary note, a booking PDF, Budget, a Tickets stack and Ask Pana](desks/01-cuenca.png)

A **desk** gives tricks, documents and notes familiar places together. **Ask Pana** works with items you choose. **Rewind** turns a conversation into a desk. **Stacks** keep related items together without giving them a whole desk.

### Start with what you have

Start with one empty desk. **Add** offers **Trick**, **Document** and **Note**. Pick an installed trick, choose an existing document or attach a file, or write a quick note. A new note goes into Notepad. A new file must finish uploading before its icon appears as saved.

Use **New desk** to name another activity. The sidebar keeps your order. The library lists accessible items by type across desks. **Cmd/Ctrl+K** searches titles and trick names, shows where each result lives and offers **Open** or **Show on desk**.

### Give each desk a purpose

**Studio** brings Trick Builder, Backstage and Showcase together with a design brief and launch notes. **Everyday** keeps Calendar, Tasks, Budget and Habits beside a grocery list. **Cuenca** opens Budget at Trip expenses while Everyday opens it at This month.

## Ask Pana about selected items

Select **Hotel booking.pdf** and **Itinerary**, then choose **Ask Pana**. “Check the hotel booking and add check-in to Friday’s plan.” The note stays open beside the conversation.

![Pana showing the selected sources, a booking reference and a proposed edit to the itinerary](desks/02-ask-pana.png)

### Make the scope visible

Show selected items above the message with a remove control on each. With no selection, ask which booking to use if several match. Don’t attach every file on a desk. The selection identifies extra sources for this request. Pana may also see the open trick through its existing screen context.

### Show the result before changing the note

Pana proposes **15:00 · Check in at Casa Río** and identifies the booking as its source. **Update note** writes through Notepad and refreshes the open view. Cancel leaves the note alone. If the note changed in the meantime, show the latest version and ask the person to review the change again.

If Pana can’t read the PDF, say so and offer to use selected text. If the trick can’t edit notes, offer a draft to copy. Never mark an edit complete until the trick confirms it.

### Let people ask for more

“Show what’s due today” reads from Tasks. “Make a packing list from this plan” previews a new note. “Check my trip tasks every morning” opens a routine draft with its schedule and sources. Saving a desk never starts a routine. Scheduled work stays visible and pausable in **Routines**.

## Turn a conversation into a desk

Say **“Save this as a desk”** or choose it in the chat menu. Rewind suggests the items that mattered in the conversation and lets you decide what belongs together.

![Reviewing suggested tricks, a note and a document before saving the Cuenca desk](desks/03-rewind.png)

### Review what will open

Change the name, remove items or choose a different destination. Maps can open Walking route only if it supports that link. Otherwise show **Home**. A note needs a resolvable Notepad path, and the booking needs an accessible file reference. Leave unavailable items unchecked with a reason.

If two notes fit, ask which to keep. If nothing can open, offer **Add items** or **Create empty desk**. Leave **Link to this conversation** off by default. Turning it on adds **Open chat** to the desk.

### Save without losing the conversation

**Save desk** creates the desk and its placements together. Stay in chat with **Cuenca saved** and **Open desk**. Cancel discards the preview. On failure, keep edits and let the person retry without creating duplicates. If Cuenca exists, offer to add the reviewed items or name a separate desk. Preserve occupied slots and ask before changing a saved view.

Rewind stores references. Opening a desk shows the latest accessible content. It never copies the transcript or replays actions. Deleting the conversation removes the shortcut. Items that depended on the chat for access may become unavailable.

## Keep things where you put them

“Put my design tricks together and keep Notepad in my dock.” Pana previews a Design stack on Studio and one global pin. Review the members and destination, then **Apply** or **Cancel**.

![Studio in dark mode with an open Design stack, a launch note, a brief, a live Tasks icon and Undo](desks/04-studio.png)

### Move, add or pin

**Move to desk** takes the item and its saved view to another desk, leaving a gap. Drag onto a desk name or use **More**. **Add to desk** leaves the original in place and adds another reference. Editing the same note from either desk updates one source. **Remove from desk** only removes the reference.

**Pin to dock** keeps a favorite on every desk. A pinned trick opens that desk’s saved view, even inside a stack. Without one, it opens trick home. Pin a specific document or note to open that exact item everywhere. A pinned Notepad trick and a pinned itinerary have different labels.

### Preserve the layout

In **Arrange**, select items and choose **New stack**. Put the stack in the first selected slot and leave the other slots empty. Preview up to four members and a count. Allow mixed contents and one level of grouping. **Ungroup** previews the free slots it will use.

Drop on an empty slot or choose **Swap** for an occupied one. Dropping on a desk name appends the item. Offer **Undo** after a move or approved reorganization. A failed save keeps the previous layout. Newly installed tricks wait in **Unplaced** until added to a desk.

## Pick up where you left off

Open Itinerary from Cuenca and follow a link to Packing list. Switch to Studio, then come back tomorrow. **Continue · Packing list** resumes your work. The Itinerary icon still opens the itinerary.

### What opens on return

| Entry point | Result |
| --- | --- |
| Desk | Show the saved layout. Restore focus to the last used item when possible. On restart, return to the last active desk. |
| Trick | Open its saved starting view. Navigation never changes this choice. **Set as starting view** updates it for this desk alone. Back from a linked detail leads to the trick’s list. |
| Note | Open the specific record in its owning trick. Several different notes from the same trick can sit side by side. |
| Document | Open the referenced file in an available viewer. Label **Download** when that is the only supported action. Return to a page only if the viewer supports it. |
| Continue | Resume the last visit if it supplied a valid target. Otherwise hide the action. Clear it when the originating placement leaves this desk. |

### Living icons

Tasks can show **3 due today**, a note can show its first lines and a PDF can show its cover. Reserve space so updates never move icons. Offer a per-item preview setting and a global off switch. Hide sensitive previews by default. Drop expired summaries and cached thumbnails when access changes.

### When something goes missing

If a trick’s starting view disappears, open its home with **Choose another view**. For a missing document or note, keep its slot with **Item unavailable** and offer **Relink** or **Remove from desk**. Notepad links use paths. After a move, use the new path when known or ask to relink. Never substitute a file with a similar name. Hide stale details. For a connection failure, offer **Retry**.

### Finish a temporary desk

Mark Cuenca **Temporary** to surface **Finish desk**. Confirm before archiving. Stop previews, hide the desk and return to the previous active desk or an empty start. Archive preserves positions, stacks and references. **Restore** rechecks access. Archiving leaves sources and dock pins intact. Show any related routines and offer to pause them separately.

### What the desk remembers

Keep desk order, archive state, optional chat links, dock order and the last active desk per person. Each placement records its slot, stack, source reference and optional starting view. Keep focus and Continue separate. Recheck access before use. Store references only, excluding credentials, temporary media tickets and content.

## What Pana can do today

Pana checked its staging host and trick documentation on 14 December 2026. It can change individual tricks and the order of the existing launcher. The full design requires changes to Pana’s main interface.

### Capability check

| Area | What Pana reported | What the design adds |
| --- | --- | --- |
| Tricks | Pana can change a trick’s UI, backend, queries, events and links. It cannot edit the host shell. | An activity desktop in the host, or a smaller organizer that runs as a trick. |
| Layout | Pana can list installed tricks and change one flat launcher order that syncs across devices. | Desk layouts, mixed stacks and a persistent dock. Keep the global order intact. |
| Notes | Notepad supports create, edit, list, search, move and delete. A chat card can open a note by path. | Put notes directly on a desk, show selected sources and review changes beside the note. |
| Documents | Pana can read and quote chat PDFs. Notepad handles Markdown, HTML and images. It cannot edit PDFs in place. | A file library. Page citations and durable access to chat files remain unverified. |
| Return | Cards can open views through parameters a trick declares. Pana can see a text snapshot of the open trick. | Rewind, cross-trick references and a way to restore the last view. A text snapshot cannot restore navigation. |
| Routines | Pana can pause and resume routines. A trick can display its own summaries. | Associate routines with desk items. Live launcher badges require host support. |

### Duplicate items

Allow one launcher per trick and one reference per distinct note or document on each desk. Reveal an exact duplicate. If a move would replace a starting view, show both destinations and ask before committing either change.

### Confirmation

Pana reports that sharing tricks, sending messages to others, installing from links and high-risk browser actions require confirmation. Saving a desk does none of these. Reviewing a layout or a note edit is an additional design choice.

### Platform references

The [Explorer](../README.md) runs without a host. See the upstream [frontend guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/frontend.md#7-deep-links) for navigation, context and media, the [backend guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/backend.md#5-how-the-gui-and-the-agent-call-it) for queries, events and routines, and the [example Notes manifest](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/examples/com.example.notes/manifest.json) for the sample trick, which differs from Notepad.

## How we’ll know it works

Give someone the trip conversation. Ask them to save the items they need, switch to Studio and return tomorrow to update the itinerary. Watch whether they can predict what each item will open.

### Test the idea inside a trick first

Pana recommends a **Desks trick** that owns its groups, slots and references. Use its own queries and events so chat and the interface can edit the same layout. Start with Notepad paths and supported trick links through chat cards. Verify direct cross-trick launching and durable file access before promising either. Keep unsupported items out of the saved set and explain why.

The full design still belongs in the host. Bring the dock, cross-trick references, live icons and Continue into the shell once those capabilities exist. Sharing desks and restoring entire windows are out of scope.

### Acceptance checks

| Scenario | Pass condition |
| --- | --- |
| Save from chat | Exclude Budget and cancel. Nothing changes. Repeat and save. A retry creates one desk with Maps, the itinerary and the booking. |
| Work with Pana | Remove the PDF from the selected sources. Pana does not fetch it for the request. With access restored, a proposed edit identifies its source. Cancel leaves the note unchanged. |
| Return to work | Continue opens Packing list and Itinerary opens the original note. Budget opens Trip expenses on Cuenca and This month on Everyday. |
| Preserve positions | Group tricks, undo, resize and reload. Slots, gaps and membership survive. One global Notepad pin remains. |
| Recover gracefully | Revoke file access and restore an archived desk. The file has no stale preview. Other items open normally. |
| Use the keyboard | Create a desk, move a document to a chosen slot, group it with a note and ask Pana about both without dragging. |

### Interaction and accessibility

Follow the [Pana Design System](../public/design/DESIGN.md). Use SideNav with the current desk marked, a named launch button and a separate More menu per item. Include **Choose position**. The [Drag component](../public/design/components/drag/README.md) handles lists. The host must map pointer positions to grid slots. Announce moves and return focus after closing an overlay with Escape.

Use a side panel to keep chat and its sources visible together. On narrow screens, use BottomSheet for navigation and review. Preserve reading order without overwriting saved positions. Keep the dock reachable, support both themes and respect reduced motion.
