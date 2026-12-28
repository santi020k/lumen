# Working on this Astro site

Run commands from the starter directory. Follow the project's choice of npm or pnpm.
Every download includes a pnpm lockfile, even when the owner uses npm. If the project
has a package-lock.json from npm, keep using npm. Update only the chosen lockfile.

## Edit the site

- Start with `src/site.ts` for site details and `starterConfig`. Enabled templates use routes in
  `src/routes/` that wrap components from `src/components/` in `src/Starter.astro`.
- Keep navigation, theme controls and the single Lumen runtime in
  `src/layouts/StarterLayout.astro`. Keep page-specific styles with their templates.
- Use public Lumen components. Import each from its own path, such as
  `@santi020k/lumen-astro/components/Hero`. Components bring their own CSS.
  Avoid recreating them with raw `ui-*` classes.
- Use semantic color tokens. When adding a theme, pair its entry in `src/scripts/themes.ts`
  with its stylesheet in the layout. See [Themes](README.md#themes) for palette changes.
- Keep credentials out of source control. Leave demo forms and checkout local unless
  the owner requests a service integration.

## Update dependencies

- Follow [Upgrade dependencies](README.md#upgrade-dependencies). Check installed versions
  and peer requirements first. Review Lumen Astro and Core together. Keep major upgrades
  separate and preserve the site's content, custom styles and dependency overrides.
- Read `node_modules/@santi020k/lumen-astro/AGENTS.md` for the installed adapter's API.
  The [optional tools](README.md#optional-ai-tools) can help with migration and review.

## Verify changes

| Task                                    | npm                | pnpm                |
| --------------------------------------- | ------------------ | ------------------- |
| Preview edits                           | `npm run dev`      | `pnpm run dev`      |
| Check types, lint and Astro conventions | `npm run validate` | `pnpm run validate` |
| Build static pages                      | `npm run build`    | `pnpm run build`    |
| Check copy                              | `npm run spell`    | `pnpm run spell`    |
| Format and apply safe fixes             | `npm run format`   | `pnpm run format`   |

Review the diff after formatting. Run validation and build before handoff, plus spelling
after copy edits. Check changed pages on a phone and desktop in light and dark modes.
Verify keyboard navigation, visible focus and reduced motion. For release builds, follow
[Deploy](README.md#deploy) to audit the production URLs.
