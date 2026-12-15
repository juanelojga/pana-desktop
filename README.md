# Pana Desktop

This repository builds the installed **Pana Desktop** trick and a separate component Explorer. Both use the [Pana Design System](https://github.com/juanelojga/pana-system-design). The Explorer runs locally without the Pana host, SDK or backend.

## Pana Desktop in Backstage

The [Pana Desktop trick](com.juanelojga.desktop/) uses Pana’s theme and the owner’s private trick storage. Open Desktop, choose **Get my tricks** and wait for Pana to check the library. Pin with **Edit** or a trick’s menu. Pins are local to each device. The Explorer runs separately.

Choose **Home** to see your favorites and the local time and date. The Contour Lines wallpaper shows a cat overlooking Quito and the Andes. Use **Add favorites** to pin more tricks or **Manage favorites** to reorder them. Desktop remembers whether you last selected **Home** or **Configuration** on this device. **Start with Desks** and links to a specific desk or proposal take precedence.

**Configuration** opens **All tricks**, where you can search, refresh and pin installed tricks. Switch to **Favorites** to reorder or remove shortcuts on Home.

### Channels on Home

If Channels is shared with you, choose **Home → Add Channels widget → Ask Pana to refresh**. A local installation of `com.adolfo.channels` appears automatically after library sync. The × removes the widget from this device. Adding it again restores the preview if it is still current.

**Ask Pana to refresh** requests a single read-only snapshot in chat. **All** shows the three latest direct messages, mentions and replies Pana can identify as addressed to you. **Unread** shows up to three verified unread previews. Its count describes those previews only. Message-level unread status and direct messages depend on what Channels makes available. No background chat requests or read receipts are sent.

For automatic updates, ask Pana separately to set up a silent **Refresh Desktop Channels** routine every 15 minutes. Its script checks access and updates Desktop without starting an AI session. Manage or pause it in **Routines**. Removing the widget only hides it on this device.

Reloading the browser reads the latest snapshot from Desktop’s private SQLite database. It does not ask Channels for messages or start a chat. Desktop keeps up to six previews in one row for 20 minutes, allowing five minutes for a delayed refresh. The next workspace read removes expired previews. Messages stay out of browser storage.

On staging, **View all messages** opens local or shared Channels through the [sidebar extension](experiments/sidebar-launch/) v0.3.0 or later. Keep the Pana sidebar visible and exit **Edit apps**. For shared Channels, the extension needs exactly one matching share in the sidebar. Without the extension, Desktop uses the host launcher for local installations and offers **Ask Pana in chat** for a card to a verified share.

Selecting a trick in All tricks, search, favorites or a desk sends no chat message. Direct opening depends on [Pana launcher support](docs/implementation/ARCHITECTURE.md#opening-an-installed-trick). On current staging, use Pana’s own launcher to open the trick directly, or choose **Ask Pana in chat** in the Desktop prompt to request a card.

For an optional staging test in Chrome or Edge, see the [sidebar extension experiment](experiments/sidebar-launch/). It ships separately from Desktop. Run `npm run test:sidebar` for its offline Chromium checks.

- Existing desk links and saved **Start with Desks** preferences still open earlier workspaces. Add shortcuts, confirmed notes and original upload references. Use **Arrange** to change positions, group items or leave gaps. Finish archives the desk and leaves source items intact. **Start with Desks** applies only to this installation on the current device.
- Open **Inbox** to opt into library, listing or card updates. Priority banners appear inside Desktop. Device controls govern counts, quiet hours, sound and details. Host push, reminders and events inside other tricks stay with Pana.
- Choose **Save from chat** or ask Pana to propose a desk. Review the name, selections, access and any existing desk before saving. **Get desk card** asks Pana for a link that opens the same desk on another authorized device.
- The owner’s private SQLite database holds shared membership, temporary proposals, confirmations and edit receipts. The browser holds opaque IDs, layout and local preferences. Guests cannot use this package. Pana must recheck notes and uploads after ten minutes or when access changes. No file or chat transcript is imported.

[Review selected screenshots](docs/implementation/PROGRESS.md#development-checks) and [the integration boundary](docs/implementation/PROGRESS.md#installed-trick).

When Backstage watches `juanelojga/pana-desktop`, select **Development** (`release/next`) and install **Pana Desktop** (`com.juanelojga.desktop`). The repository includes the built screen, so installation needs no local build.

To test a change before it reaches `release/next`, choose **Preview** and select the PR branch. Backstage installs the preview side by side as `com.juanelojga.desktop.beta`.

If Backstage watches a different repository, you can copy the entire `com.juanelojga.desktop/` folder to that repository’s root to keep its existing update source. See the [Backstage installation guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/getting-started.md#6-install-it-on-your-pana).

To change the installed screen, edit [src/desktop/](src/desktop/), run `npm run build:trick` after `npm ci`, and commit the resulting `com.juanelojga.desktop/gui/` with the source. Backstage serves these files directly. For handler changes, regenerate the manifest with `python3 com.juanelojga.desktop/backend/app.py --manifest > com.juanelojga.desktop/manifest.json`. Run `npm test` with Python 3.12+ and Playwright Chromium to check the handlers, packaged GUI and Explorer. See the [implementation guide](docs/implementation/README.md) and [verification log](docs/implementation/PROGRESS.md) for integration limits.

## Run

Use Node.js 22.12 or later and run `npm ci` once to install dependencies.

### Test Desktop locally

Desktop uses Svelte 5 and strict TypeScript. Start in [App.svelte](src/desktop/App.svelte) for the shell and [features](src/desktop/features/) for individual screens. Shared Pana controls live in [components](src/desktop/components/). The Explorer uses its own JavaScript entry point.

With Python 3.12 or later, run `npm run dev:trick` and open the local URL printed by Vite. Add `?theme=dark` or `?theme=light` to try either theme. Edits in `src/desktop/` reload in the browser.

Run `npm run check` to check Desktop types and Svelte templates. Both `npm run build:trick` and `npm test` run this check before packaging. Vite compiles the Svelte and TypeScript sources into JavaScript automatically. Backstage serves the resulting HTML, CSS, JavaScript and assets directly.

Each server session starts with 13 sample tricks and a temporary SQLite database. Open Home to try Channels with fictional messages. The real Python handlers save changes across page reloads. Restarting the server resets the workspace. The mock SDK cannot launch installed tricks or send messages to Pana.

### Explore components

```sh
npm run dev
```

Use Ctrl+K or Cmd+K to search. Choose a component to try its live preview, copy its example markup, or read its spec. The theme selector follows the system by default.

## Build a screen

- Add component IDs to `panaDesign([...])` in [vite.config.js](vite.config.js). Vite resolves dependencies from [the component index](public/design/index.json) and injects styles and scripts at the marker in [index.html](index.html).
- Use [the design guide](public/design/DESIGN.md) and the corresponding `public/design/components/<id>/README.md` for markup, accessibility, and behavior. For dynamically rendered controls, call the component's initialization method if needed.
- The shell, search, and routes live in [src/main.js](src/main.js). [src/overview.js](src/overview.js) shows how to compose controls on a page. Use the `--pana-*` tokens for layout and theme values in [src/style.css](src/style.css).
- The Pana kit and the gallery examples are independent of the shell. The demo templates use sample data.

## Check

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) for the Python checks. `npm ci` installs a pre-commit hook that runs Ruff via `uvx`. It sorts imports, checks lint rules and formats staged Python files in the backend and its tests. The upstream copy of `pana_trick.py` is excluded.

Run `npm run format:backend` to format all backend files and tests. `npm run check:backend` checks them without editing files and runs automatically during `npm test`.

```sh
npx playwright install chromium
npm test
```

The suite builds the packaged GUI, tests the actual handlers with temporary owner data, then runs Playwright against the compiled package and the Explorer production preview. The test SDK handles transport, chat, theme and media fixtures. Set `DESK_EVIDENCE` to a writable directory for labeled screenshots. A two-digit directory name restricts captures to that specification. Run `npm run build` to write the static site to `dist/` and `npm run preview` to serve it at the origin root.

## Agent skills

[Codex skills](.agents/skills/) and [Claude Code links](.claude/skills/) share one set of instructions. [AGENTS.md](AGENTS.md) covers desktop conventions. Run `npm run check:skills` to verify the checkout.

| Work | Skills |
| --- | --- |
| Pana | [open-pana](.agents/skills/open-pana/SKILL.md), [ask-pana](.agents/skills/ask-pana/SKILL.md), [build-trick](.agents/skills/build-trick/SKILL.md) |
| Planning | [grilling](.agents/skills/grilling/SKILL.md), [grill-with-docs](.agents/skills/grill-with-docs/SKILL.md), [to-spec](.agents/skills/to-spec/SKILL.md), [to-tickets](.agents/skills/to-tickets/SKILL.md) |
| Engineering | [domain-modeling](.agents/skills/domain-modeling/SKILL.md), [codebase-design](.agents/skills/codebase-design/SKILL.md), [tdd](.agents/skills/tdd/SKILL.md), [implement](.agents/skills/implement/SKILL.md) |
| Review and documentation | [trick-review](.agents/skills/trick-review/SKILL.md), [pr](.agents/skills/pr/SKILL.md), [retro](.agents/skills/retro/SKILL.md), [writing-for-agents](.agents/skills/writing-for-agents/SKILL.md) |

The shared skills come from [pana-system-design at c7f4e4a](https://github.com/juanelojga/pana-system-design/tree/c7f4e4ad675303904c252173b8c78768625aefd6/.agents/skills) with desktop-specific guidance. See [credits](.agents/skills/CREDITS.md). The trick scaffold runs in the upstream project.

## Source

[juanelojga/pana-system-design at c7f4e4a](https://github.com/juanelojga/pana-system-design/tree/c7f4e4ad675303904c252173b8c78768625aefd6/com.juanelojga.design-showcase/gui) supplies the unchanged `design/` and `catalog.json` in `public/`. This is Pana Design System v0.1.0, schema 4, pinned at [c1febc3](https://github.com/ultr4nerd/pana-design-system/tree/c1febc3d4c26be75f1f1af4c02345878796b3534). No sibling checkout is required.

To update, replace both entries together from the same showcase commit, refresh `public/RELEASE.json` from its pinned design submodule, update the commit references here, and run the tests. Keep local changes outside the snapshot.

The kit includes the [font notices](public/design/fonts/LICENSES.md) and [Hugeicons license](public/design/icons/hugeicons/LICENSE.md). Additional shell icons in `src/icons.json` are from [Hugeicons Free 4.5.0](src/ICONS-LICENSE.md). The overview illustration and orange mark are local artwork.
