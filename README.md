# Pana Desktop

A standalone Vite frontend built with the [Pana Design System](https://github.com/juanelojga/pana-system-design). The initial screen is a component explorer. It runs locally without a Pana host, SDK, or backend.

## Pana Desktop in Backstage

The [Pana Desktop trick](com.juanelojga.desktop/) uses Pana’s theme and the owner’s private trick storage. Open Desktop, choose **Get my tricks** and wait for Pana to check the library. Pin with **Edit** or a trick’s menu. Pins are local to each device. Selecting a trick asks Pana for a card in chat. Pana verifies the destination and handles the actual launch. The Explorer runs separately.

When Backstage watches `juanelojga/pana-desktop`, select **Development** (`release/next`) and install **Pana Desktop** (`com.juanelojga.desktop`). The repository includes the built screen, so installation needs no local build.

To test a change before it reaches `release/next`, choose **Preview** and select the PR branch. Backstage installs the preview side by side as `com.juanelojga.desktop.beta`.

If Backstage watches a different repository, you can copy the entire `com.juanelojga.desktop/` folder to that repository’s root to keep its existing update source. See the [Backstage installation guide](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/docs/getting-started.md#6-install-it-on-your-pana).

To change the installed screen, edit [src/desktop/](src/desktop/), run `npm run build:trick` after `npm ci`, and commit the resulting `com.juanelojga.desktop/gui/` with the source. Backstage serves these files directly. For handler changes, regenerate the manifest with `python3 com.juanelojga.desktop/backend/app.py --manifest > com.juanelojga.desktop/manifest.json`. Run `npm test` with Python 3.12+ and Playwright Chromium to check the handlers, packaged GUI and Explorer. See the [implementation guide](docs/implementation/README.md) and [verification log](docs/implementation/PROGRESS.md) for integration limits.

## Run

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Use Ctrl+K or Cmd+K to search. Choose a component to try its live preview, copy its example markup, or read its spec. The theme selector follows the system by default.

## Build a screen

- Add component IDs to `panaDesign([...])` in [vite.config.js](vite.config.js). Vite resolves dependencies from [the component index](public/design/index.json) and injects styles and scripts at the marker in [index.html](index.html).
- Use [the design guide](public/design/DESIGN.md) and the corresponding `public/design/components/<id>/README.md` for markup, accessibility, and behavior. For dynamically rendered controls, call the component's initialization method if needed.
- The shell, search, and routes live in [src/main.js](src/main.js). [src/overview.js](src/overview.js) shows how to compose controls on a page. Use the `--pana-*` tokens for layout and theme values in [src/style.css](src/style.css).
- The Pana kit and the gallery examples are independent of the shell. The demo templates use sample data.

## Check

```sh
npx playwright install chromium
npm test
```

The Playwright suite builds the app and checks the production preview. Run `npm run build` to write the static site to `dist/` and `npm run preview` to serve it at the origin root.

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
