# Working on this Astro site

Run commands from the starter directory. Follow the project's choice of npm or pnpm.
Every download includes a pnpm lockfile, even when the owner uses npm. If the project
has a package-lock.json from npm, keep using npm. Update only the chosen lockfile.

## Edit the site

- Start with `site.config.json` for published templates, brand, navigation, social links,
  appearance and features (`npm run setup` or `pnpm run setup`). `src/site.ts` reads it and
  applies the page metadata in `pages`. Template routes live in `src/routes/` and are added only when selected;
  other pages live in `src/pages/`. Both wrap templates from `src/components/` in `src/Starter.astro`.
- Leave unselected templates in place instead of deleting them. Before launch, run
  `npm run check:production` or `pnpm run check:production` and replace the demo content it reports.
- Use `branding: "production"` for a branded site. Keep custom values in `pages`, `brand`
  and `footer`. Set the header logo with `brand.logo` (a file in `public/`). Setup only
  records paths and never creates or replaces files. Setup offers to clear remaining Lumen
  links and starter credits. Review the preview before confirming. Never overwrite existing
  environment or workflow files when adopting the examples in the [deployment guide](README.md#deploy).
- `site.config.schema.json` documents and validates `site.config.json` in editors. Keep it in
  step with `resolveSiteConfig` in `src/lib/site-config.ts`, and keep the `$schema` line.
- To adopt a newer starter, follow [Adopt a newer starter](README.md#adopt-a-newer-starter).
  Compare a fresh copy in a separate folder and merge by hand. Never overwrite the project's
  `site.config.json`, content, `public/` files or lockfile.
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

| Task                                              | npm                        | pnpm                        |
| ------------------------------------------------- | -------------------------- | --------------------------- |
| Preview edits                                     | `npm run dev`              | `pnpm run dev`              |
| Check Quality tools                               | `npm run quality:doctor`   | `pnpm run quality:doctor`   |
| Check changes since HEAD in Git                   | `npm run validate:changed` | `pnpm run validate:changed` |
| Check types, lint, Astro conventions and spelling | `npm run validate`         | `pnpm run validate`         |
| Build static pages                                | `npm run build`            | `pnpm run build`            |
| Build for launch                                  | `npm run build:production` | `pnpm run build:production` |
| Check copy                                        | `npm run spell`            | `pnpm run spell`            |
| Format and apply safe fixes                       | `npm run format`           | `pnpm run format`           |

Review the diff after formatting. Run full validation and build before handoff.
Quality 5 treats warnings as failures. Keep `.quality-version` aligned with the exact
`@santi020k/quality` dependency. `quality.yml` lists the checks `validate` runs. Keep each check in one place,
and run the `quality:doctor` script after changing that file. Don't add or
install Git hooks unless the owner asks. Check changed pages on a phone and desktop in light and dark modes.
Verify keyboard navigation, visible focus and reduced motion. For release builds, follow
[Deploy](README.md#deploy) to audit the production URLs.
