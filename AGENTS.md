# Pana Desktop

The standalone Vite app uses the Pana Design System. Read the [run and build instructions](README.md) before changing the app. [CLAUDE.md](CLAUDE.md) imports this file.

For Pana Desks implementation or review, start with the [implementation guide](docs/implementation/README.md). Run only the explicitly approved specification and stop for human review.

## Rules

- Follow [DESIGN.md](public/design/DESIGN.md) for UI work. Use the component's README in `public/design/components/<id>/` and register it in `vite.config.js`. Preserve ARIA attributes, keyboard behavior, and both themes.
- Keep the upstream snapshot in `public/design/`, `public/catalog.json`, and `public/RELEASE.json` together. Put desktop changes in `src/`.
- Run `npm test` for the production build and Playwright suite. For skill changes also run `npm run check:skills`.
- Target `main` for desktop PRs. Use [the issue tracker guide](docs/agents/issue-tracker.md) for tickets and [the domain guide](docs/agents/domain.md) for terminology and decisions.

## Skills

Use the [skill index](README.md#agent-skills) to find the shared Codex and Claude Code workflows. Edit skills in `.agents/skills/`. Each corresponding `.claude/skills/<name>` is a relative symlink.

For Pana trick development, [build-trick](.agents/skills/build-trick/SKILL.md) describes the upstream project. Its Svelte and Python scaffold, `trick:*` commands, and release channels apply only in a checkout of that toolchain. For this desktop frontend use the desktop sections of the shared skills.
