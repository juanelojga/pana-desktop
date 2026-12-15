# Desks visual direction

The home should make the next action easy to find. Keep the desk name and labeled shortcuts prominent, group related materials below them and reserve interruptions for explicitly prioritized events. Use the [Pana Design System](../../public/design/DESIGN.md) and verify the host’s installed version in 00.

## Visual references

[![Desktop reference with favorites, illustrated Cuenca cover, shortcuts and inbox](../desks/05-shortcuts.png)](../desks/05-shortcuts.png)

| Reference | What to preserve | When it applies |
| --- | --- | --- |
| [07 · Current Pana](../desks/07-today.png) | Rail, split view, existing chat and reminder card | 00 baseline and 01 regression |
| [05 · Desktop](../desks/05-shortcuts.png) | Labeled favorites, central canvas, illustrated cover, dedicated inbox column | 01 rail, 03 inbox, 05 home, 06–07 items |
| [09 · Touch](../desks/09-touch.png) | Spacious icon grid, visible Edit, long-press menu and dock beside composer | 02 launcher, 03 settings, 05 desks |
| [06 · Preferences](../desks/06-preferences.png) | Dark surfaces, grouped choices, separate pin and alert controls, live preview | 03 rules and 04 delivery |
| [08 · Banner](../desks/08-banner.png) | Compact private interruption above chat with direct actions | 04 |
| [01 · Cuenca](../desks/01-cuenca.png) | Distinct note, file, stack and trick silhouettes with labels | 05–07 |
| [02 · Ask Pana](../desks/02-ask-pana.png) | Selected item, pending feedback and resulting chat card | 06 recovery only. Use native navigation first. |
| [04 · Studio](../desks/04-studio.png) | Open stack and preserved surrounding layout in dark mode | 07 |
| [03 · Rewind](../desks/03-rewind.png) | Editable name, scannable candidate selection and conversation context | 08 |

These images establish hierarchy and behavior. The cities, names, counts and dates are examples. Render real account data. Use approved cover artwork as decoration with a legible token-based fallback and a separate text heading. Keep controls and text live. Features owned by later specs stay absent until implemented.

## Composition and interaction

- Use the system’s serif display and title tokens for desk names and major sections, sans-serif for actions and labels, and subdued secondary text for dates and file types. Retain generous space between groups and consistent alignment inside each group. Use the host theme, including light and dark cover treatments.
- Use Pana tokens for color, spacing, elevation, radius and motion. Keep installed trick icons. Use [Icon](../../public/design/components/icon/README.md) and Hugeicons for controls. Pair badges with readable counts and text alternatives. Do not encode status solely in color.
- For the shell, follow [SideNav](../../public/design/components/sidenav/README.md), [CommandPalette](../../public/design/components/commandpalette/README.md) and [OverflowList](../../public/design/components/overflowlist/README.md). Preserve the host composer and chat. Put **All tricks** within reach even with zero favorites.
- Pair [ContextMenu](../../public/design/components/contextmenu/README.md) with a visible [Dropdown](../../public/design/components/dropdown/README.md) or Edit action. Pair [Drag](../../public/design/components/drag/README.md) with equivalent move commands. Menu invocation never also opens the trick.
- Use [Group](../../public/design/components/group/README.md), [Selector](../../public/design/components/selector/README.md) and [Switch](../../public/design/components/switch/README.md) for preferences. Keep the current setting visible. Distinguish a persistent [Banner](../../public/design/components/banner/README.md) from a transient [Toast](../../public/design/components/toast/README.md) with Undo.
- Use [Dialog](../../public/design/components/dialog/README.md) for blocking desktop tasks, [BottomSheet](../../public/design/components/bottomsheet/README.md) on narrow screens and [AlertDialog](../../public/design/components/alertdialog/README.md) for confirmations. Preserve component markup, ARIA and focus management. Follow the host’s registration mechanism.

## Responsive behavior

Use available content width and host layout conventions. The dimensions below are review probes in CSS pixels, not forced breakpoints. Touch and keyboard behavior apply at every width.

| Probe | Layout and acceptance |
| --- | --- |
| Desktop 1440 × 900 | Persistent rail, workspace and one contextual panel. Preferences replace the inbox in that panel. Keep the desk usable with chat open. |
| Tablet 1024 × 768 and 768 × 1024 | Grid with a dock near the composer, overflow in More, contextual panel becoming a sheet when space runs out. Rotation keeps the same selection, order and gaps. |
| Mobile 375 × 812 | Single column, compact favorites with More, accessible search and Edit, one active view with sheets for secondary tasks. Preserve the composer, safe areas and keyboard clearance. |
| Resized window and zoom | Collapse the side panel before clipping controls. Wrap long names or truncate with an accessible full label. No page-level horizontal overflow. Return to the original layout without writing positions. |

## State and accessibility checks

- Loading preserves structure and announces busy state. Empty screens explain the next available action. A failed request offers retry. A revoked item hides private content immediately. Distinguish a retryable error from a permanently unavailable destination.
- Keep the focus order aligned with the visual order. Provide accessible names, visible focus, keyboard activation, Escape dismissal and return to the invoking control. Keep Ctrl/Cmd+K available inside tricks. Use the host’s selection semantics for Enter.
- Offer tap, long press, right-click and keyboard equivalents. Announce count and save changes politely. A banner never steals focus. Respect reduced motion and maintain legibility at zoom in both themes.
- Capture [review evidence](REVIEW.md#visual-evidence) using synthetic content. Record any intentional deviation from a reference, including the reason for mobile adaptations.
