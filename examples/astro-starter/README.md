# Lumen Astro Starter

Five editable Astro templates use [Lumen UI 7](https://lumen.santi020k.com) components. The landing
page, storefront, dashboard, portfolio, and blog share one theme picker. Harbor opens with serif
headings and a coastal illustration that changes with the palette and light or dark mode.
The MIT license covers personal and commercial projects.

[Live demo](https://lumen.santi020k.com/starters/astro) ·
[Astro Themes](https://astro.build/themes/details/lumen-astro-starter/) ·
[Walkthrough](https://lumen.santi020k.com/guides/build-an-astro-starter) ·
[Lumen Astro docs](https://lumen.santi020k.com/docs/frameworks/astro)

## Create a project

Use Node.js 22.23.4 or newer. Create a project with the official Astro generator and npm:

```bash
npm create astro@latest my-lumen-site -- --template santi020k/lumen/examples/astro-starter --install
cd my-lumen-site
npm run dev
```

Or use pnpm:

```bash
pnpm create astro@latest my-lumen-site --template santi020k/lumen/examples/astro-starter --install
cd my-lumen-site
pnpm dev
```

`--install` asks the wizard to install dependencies; choose your Git initialization preference
when prompted. If dependency installation is skipped, run `npm install` (or `pnpm install`)
inside the generated project before starting the dev server.

The generator fetches the starter from the `main` branch of the Lumen repository. It installs
`@santi020k/lumen-astro` and `@santi020k/lumen-core` from npm. The starter lockfile records the released versions.
Lumen 7.2 adds scroll-driven curves, dotted heading reveals, segmented goal bars and improved
dialog scrolling. The release workflow refreshes both dependencies together after npm verification.

To preview the starter inside a Lumen checkout with its workspace dependencies installed, run
`pnpm --filter @santi020k/lumen-docs exec astro dev` from the repository root and open
`/starters/astro` on the printed address. This uses the checkout's Lumen packages.

The starter pins pnpm 12.31.0 in `packageManager`, but uses plain dependency version ranges:
npm works without installing pnpm. Use the npm instructions if the native pnpm 12 executable
is unavailable in your environment.

### Download or clone manually

Alternatively, [download the ZIP](https://lumen.santi020k.com/downloads/lumen-astro-starter.zip),
unzip it, and open the extracted project directory:

```bash
npm install
npm run dev
```

To work from Git without downloading the whole Lumen repository, use a sparse clone:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/santi020k/lumen.git
cd lumen
git sparse-checkout set examples/astro-starter
cd examples/astro-starter
npm install
npm run dev
```

For either manual option, pnpm users can run `pnpm install` and `pnpm dev` instead.

Check and preview the static build with:

```bash
npm run check
npm run build
npm run preview
```

Browser editors are not a supported setup. In particular, WebContainers cannot run the native
pnpm 12 executable; use npm in a local Node.js environment instead.

## Set up your site

Run the setup wizard after installing dependencies. Use `pnpm run setup` with pnpm, because
`pnpm setup` is a different, built-in pnpm command.

```sh
npm run setup
```

It asks which templates to publish, your brand, header logo and icons, social links, default
theme and color mode, and whether to publish RSS and ⌘K search. With production branding, it
then lists the Lumen links and starter credits that still show and offers to clear them.
Press Enter to keep the value in brackets.
The wizard shows every change and the resulting pages, and writes `site.config.json` only after
you type `yes`. Running it again keeps your earlier answers and any keys it does not know.
It stops without writing if the file is invalid or changes while it runs. For a preview that cannot write, use
`npm run setup -- --dry-run` or `pnpm run setup --dry-run`. Restart the dev server after changing
routes. Keep private values in environment variables outside the public site configuration.

You can also edit `site.config.json` directly. Its `"$schema": "./site.config.schema.json"`
line gives compatible editors autocomplete, descriptions and inline errors. Setup and the build
also check settings such as locale and URL validity. For an older project, copy the schema
file and add the line if you want editor support. Custom keys stay in place.

| Key          | What it controls                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------- |
| `templates`  | Published templates in navigation order: `landing`, `ecommerce`, `dashboard`, `portfolio`, `blog` |
| `home`       | Where `/` leads when `landing` is left out. With the landing page selected, it is always home     |
| `url`        | Production origin, such as `https://example.org`. `PUBLIC_SITE_URL` overrides it                  |
| `brand`      | Name, header short name, optional description and `logo` from `public/`, locale, author, credit   |
| `navigation` | Custom template `labels`, plus the footer link group's `footerTitle` and `footerLinks`            |
| `social`     | Footer profile links as `{ "label": "…", "href": "https://…" }`                                   |
| `appearance` | Default `theme` from `src/scripts/themes.ts`, and `mode`: `system`, `light`, or `dark`            |
| `features`   | `rss` for the blog feed and `search` for the ⌘K command menu                                      |

Any subset of templates works, including a portfolio or blog on its own. Left-out templates
keep their files in `src/` but get no route, navigation link, command menu entry, social card,
or sitemap entry. Links to them disappear too: without the blog, the portfolio drops its
latest writing and the feed is not built. Add a template back to `templates` to publish it again.

Choose just one template in setup to serve it at `/`. Product pages then use `/products/<id>`,
case studies use `/work/<case-study>` and posts use `/posts/<post>`. For example, a portfolio-only
site has `"templates": ["portfolio"]` and `"home": "portfolio"`. When you select several
templates without the landing page, `/` redirects to the chosen home template. Restart the dev
server after changing the selection.

### Brand your site

Set `branding` to `production` to use your own identity and hide starter promotion.
Use `starter` to keep the original demo. The choice is independent of which build command
you run. Your template files, content and styles stay in place. On the landing page, hiding
promotion replaces the demo pitch with your name, page description and links to the
other selected pages. It hides the gallery, palette editor, sample pricing, FAQ and
download instructions. Add your own sections outside the demo block in `Landing.astro`.

Merge the keys you need into `site.config.json`. Keep your other settings. This example
customizes the portfolio without changing the navigation label or the titles of your posts.

```json
{
  "branding": "production",
  "brand": {
    "name": "Acacia Studio",
    "shortName": "Acacia",
    "description": "Architecture and interior design in Bogotá.",
    "logo": "/logo.svg",
    "favicon": "/favicon.svg",
    "touchIcon": "/touch.png",
    "socialImage": "/social/studio.png"
  },
  "pages": {
    "portfolio": {
      "title": "Selected projects",
      "description": "Homes, workspaces and public spaces designed by Acacia Studio.",
      "image": "/social/projects.png"
    }
  },
  "footer": {
    "tagline": "Acacia Studio",
    "text": "Based in Bogotá, Colombia.",
    "colophon": false,
    "credit": false
  }
}
```

Put the referenced files in `public/` (create it if needed). Use paths such as
`/favicon.svg` even when deploying to a subdirectory. Use a 180 × 180 PNG for the touch
icon and 1200 × 630 images for social cards. A social image can also use an absolute
HTTPS URL. Omit custom images to use the generated cards.

#### Header logo and remaining Lumen branding

Put your logo in `public/`, such as `public/logo.svg`, and enter `/logo.svg` at the setup
prompt **Header logo**. The header shows it instead of the Lumen icon, and the favicon uses it
until you set `brand.favicon`. Setup records only the path. It never copies, creates, replaces
or deletes files, and it notes a path whose file is not in `public/` yet. Enter `-` to go back
to the Lumen icon.

With `branding: "production"`, setup's last question lists what still comes from Lumen or the
starter author, with the value it would write:

| Shown                                    | Setting setup writes              |
| ---------------------------------------- | --------------------------------- |
| Lumen documentation links in the footer  | `navigation.footerLinks: []`      |
| Your own footer links titled "Lumen UI"  | `navigation.footerTitle: "Links"` |
| Starter author's "Made by" credit        | `footer.credit: false`            |
| Copyright line naming the starter author | `footer.colophon: false`          |

Answer `y` to clear them, or press Enter to keep them. The preview shows the result before
anything is saved. Other settings, unknown keys and your files stay as they are, and a later
run with Enter changes nothing. To show your own credit instead, set `brand.author`,
`brand.credit` and `footer.credit: true`.

Use the template IDs from `templates` as keys in `pages`. Set a footer text field to
`false` to hide it. Set `footer.credit` to `true` and edit `brand.credit` and
`brand.author.url` to display a linked credit. Use `features.starterPromo` to override
the branding mode's promotion setting. Keep the MIT notice in distributed copies.

### Check before launch

Run `npm run check:production` or `pnpm run check:production`.

The check reads `site.config.json` and the published templates. It reports a missing or
placeholder production URL, the starter's name and author, sample products, prices,
dashboard figures, posts and portfolio content, demo forms and checkout, and placeholder
links such as `href="#"` or addresses on `example.com`. It exits with an error until those
are replaced, and lists softer warnings such as the default logo. For CI, use
`npm run --silent check:production -- --json` or `pnpm --silent run check:production --json`.
It looks for markers the starter ships with, so review your pages as well.

## Recommended workflow

Quality 5 runs Astro Check, Astro Doctor, Pawl and Tilde once each. Warnings fail validation.
The project installs the CLI locally and leaves Git hooks alone.

| Task                            | npm                        | pnpm                        |
| ------------------------------- | -------------------------- | --------------------------- |
| Check installed tools           | `npm run quality:doctor`   | `pnpm run quality:doctor`   |
| Check local changes in Git      | `npm run validate:changed` | `pnpm run validate:changed` |
| Run all four checks             | `npm run validate`         | `pnpm run validate`         |
| Check Astro types and templates | `npm run check`            | `pnpm run check`            |
| Check lint and formatting       | `npm run lint`             | `pnpm run lint`             |
| Apply safe fixes                | `npm run format`           | `pnpm run format`           |
| Review Astro conventions        | `npm run doctor`           | `pnpm run doctor`           |
| Check spelling                  | `npm run spell`            | `pnpm run spell`            |

Use `validate:changed` while editing in a Git project with a first commit. Quality selects
checks based on paths changed since HEAD. Run full validation and build before a pull request
or when working from a ZIP without Git. To preview the check plan, run
`npm run validate -- --dry-run` or `pnpm run validate --dry-run`.

Run `quality:doctor` after editing `quality.yml` or changing its tools. Add project names and
technical terms to `tilde.toml`. Review the diff after running `format`.

Edit `pawl.config.ts` to change the style. The lint, format and validate scripts regenerate the
local Biome configuration automatically. Teams that want conventional commit messages can also adopt
[Commitprompt](https://github.com/santi020k/commitprompt). For a release, follow the production
URL instructions below and run `npm run audit:site` against the built pages.

## Upgrade dependencies

Use the same package manager throughout a project. The ZIP includes `pnpm-lock.yaml`.
If you chose npm, keep using the `package-lock.json` created by npm. Commit changes to
the lockfile you use.

Keep the exact `@santi020k/quality` version in `package.json` and `.quality-version` in sync.
When adopting Quality 5 in a customized project, preview the migration with
`npx @santi020k/quality@5.1.0 migrate` or `pnpm dlx @santi020k/quality@5.1.0 migrate`
before changing these pins. Review the report and merge changes into your existing
`quality.yml` and CI workflow. Keep any custom tasks and hooks. After installing, run
`quality:doctor` and `validate` with your package manager.

Keep TypeScript on 6.x while `@astrojs/check` requires TypeScript 5 or 6. Check Pawl's
Biome peer version before updating either tool.

Start with the first command to see what's installed and what's available. Read the release
notes and check Node.js, Astro and peer dependency requirements. The second command updates
the two Lumen packages within the ranges in `package.json`. Use the same approach with
`astro @astrojs/sitemap` in a separate change when updating Astro.

### With npm

```sh
npm outdated
npm update @santi020k/lumen-astro @santi020k/lumen-core
npm run validate
npm run build
npm run preview
```

### With pnpm

```sh
pnpm outdated
pnpm update @santi020k/lumen-astro @santi020k/lumen-core
pnpm run validate
pnpm run build
pnpm run preview
```

For a new major version, read the migration guide first, choose compatible package ranges
in `package.json`, then run `npm install` or `pnpm install` and repeat the checks above.
Review the manifest and lockfile diff. Try the theme picker, keyboard navigation and a dialog
in the preview. Updating packages leaves your templates in place.

### Adopt a newer starter

Upgrading dependencies leaves the starter source in your hands. To adopt a new feature,
compare files before copying anything.

1. Save your work in a local commit or backup. Extract the
   [starter ZIP](https://lumen.santi020k.com/downloads/lumen-astro-starter.zip) beside your site,
   in a separate folder. You can also use either [project creation command](#create-a-project)
   with a different project name.
2. Compare files in your editor or run `git diff --no-index my-lumen-site/setup.mjs lumen-astro-starter/setup.mjs`
   from the parent directory. Exit code 1 means the files differ. If you have the starter you began
   with, compare that with the new download first to see which files changed upstream.
3. Merge the changes you want. For setup, compare `setup.mjs`, `production-check.mjs`, `env.mjs`,
   `src/lib/site-*.ts`, `src/lib/starter-routes.ts` and their imports together. Review the matching
   changes in `src/site.ts`, `src/Starter.astro`, the layout and `astro.config.mjs` by hand.
4. Keep your `site.config.json`, content, templates, styles, `public/`, environment files and workflows.
   Add only the new settings you need. If you use editor validation, update `site.config.schema.json`
   and keep your custom theme names.
5. Merge scripts and dependency ranges in `package.json`. Keep your package manager and lockfile.
   Run `npm install` or `pnpm install` in your project if the dependencies changed.
6. Preview setup and review the diff before confirming any edits. Compare key pages, themes and
   links with your existing site. For a launch, also follow [Deploy](#deploy).

| Task                  | npm                          | pnpm                       |
| --------------------- | ---------------------------- | -------------------------- |
| Preview configuration | `npm run setup -- --dry-run` | `pnpm run setup --dry-run` |
| Validate              | `npm run validate`           | `pnpm run validate`        |
| Build                 | `npm run build`              | `pnpm run build`           |
| Preview pages         | `npm run preview`            | `pnpm run preview`         |

If a change breaks your site, restore the affected files from your saved version, including
its lockfile if dependencies changed. Reinstall with `npm ci` or `pnpm install --frozen-lockfile`.

## Optional AI tools

[AGENTS.md](AGENTS.md) explains how to edit and verify this site. [CLAUDE.md](CLAUDE.md)
imports the same instructions for Claude Code. Both files work without extra tools.

Choose `lumen-ui` for building pages, `lumen-review` for reviewing changes or `lumen-migrate`
for a planned Lumen upgrade. Run just the commands for the skills you want.

```sh
npx skills add santi020k/lumen --skill lumen-ui
npx skills add santi020k/lumen --skill lumen-review
npx skills add santi020k/lumen --skill lumen-migrate
```

With pnpm, replace `npx` with `pnpm dlx`. For component props and examples, add
`https://mcp.lumen.santi020k.com/mcp` as a remote server in your
[MCP client](https://lumen.santi020k.com/docs/mcp/clients). Ask the assistant to check
compatibility with the installed packages before using the Astro examples.

## Choose a template

| Route                                   | Source                                                         | What it shows                                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                     | `src/components/Landing.astro`                                 | Launch page with template previews, a live theme gallery, a brand palette builder, sample pricing, an FAQ, and a download CTA               |
| `/ecommerce`, `/ecommerce/<id>`         | `src/components/Storefront.astro`, `store/ProductDetail.astro` | Boutique storefront with a category filter, quick views, toast feedback, a local cart, shipping progress, a demo checkout, and a newsletter |
| `/dashboard`                            | `src/components/Dashboard.astro`                               | Sheet sidebar, rolling metrics, revenue and category charts for 7, 30, and 90 days, goals, activity, and an order filter                    |
| `/portfolio`, `/portfolio/<case-study>` | `src/components/Portfolio.astro`, `portfolio/CaseStudy.astro`  | Editorial portfolio with project filters, Markdown case studies, services, experience, testimonials, latest posts, and a demo contact form  |
| `/blog`, `/blog/<post>`                 | `src/components/Blog.astro`, `BlogPost.astro`                  | Content-collection blog with a featured post, tag filter, reading time, contents, reading progress, and RSS                                 |

Each template route in `src/routes/` wraps one template in `src/Starter.astro`.
`astro.config.mjs` adds only the selected ones; your own pages in `src/pages/` always build. Direct imports such as
`@santi020k/lumen-astro/components/Hero` keep component CSS tied to the pages that use it.
Sample data sits at the top of each template, in `src/components/store/products.ts` for the store,
or in `src/components/dashboard/data.ts` for the dashboard.

Choose the published templates with `npm run setup` or `templates` in `site.config.json`;
see [Set up your site](#set-up-your-site). Left-out templates keep their source, so you can
add them back later.

Layouts adapt from narrow 320px phones through tablets, laptops, desktops, and 2560px widescreens.
The header collapses below 960px; its navigation and theme list scroll within short screens.
Dashboard metrics stack when their content area is narrow, storefront filters wrap, and portfolio
and blog filters scroll horizontally without widening the page. Wide layouts keep a bounded content
width for readable text. Preview your own content in every theme after editing it, especially long
headlines, prices, and filter labels.

## Project structure

```text
site.config.json          Templates, brand, navigation, social links, appearance, and features
site.config.schema.json   Editor autocomplete, descriptions, and validation for site.config.json
ci/verify.yml             Optional GitHub Actions checks for the standalone site
.env.example              Public origin and base path settings
setup.mjs                 Interactive setup (npm run setup)
production-check.mjs      Launch check for demo content and placeholders (npm run check:production)
src/
  site.ts                 Reads site.config.json; page titles, descriptions, and links
  Starter.astro           Wraps a template in the shell with its title and metadata
  layouts/StarterLayout.astro
                          Document, header, footer, theme picker, and the Lumen runtime
  components/             One component per template, plus their parts
  content/blog/           Markdown posts
  content/projects/       Markdown portfolio case studies
  content.config.ts       Blog and project schemas
  lib/                    Site config, post and project queries, RSS feed, and shared style imports
  pages/                  404 page, social cards, robots.txt, and your own pages
  routes/                 Template routes and rss.xml, added when selected
  scripts/                Theme, cart, and other small client scripts
  styles/                 starter.css for the shell, one stylesheet per template
```

Lumen components style themselves. During a production build, the Vite plugin in
`src/lib/lumen-styles.ts` shares common CSS across components that use the same styles.
The stylesheets in `src/styles/` only place them and draw the
original artwork, and each template prefixes its classes (`starter-landing-`, `starter-folio-`, and
so on). Every color is a semantic Lumen token such as `hsl(var(--brand))`, so your additions follow
every theme.

## Write posts

Add a Markdown file to `src/content/blog/`. Its file name becomes the URL. The front matter is
validated by `src/content.config.ts`:

```md
---

title: Your post title
description: One or two sentences for the blog index, search results, and the feed.
pubDate: 2026-12-01
tags: [Design]
cover: grid # glow, grid, or orbit
featured: false
draft: false
---
```

Fenced code blocks show the language and a copy button when JavaScript is available. Set the optional
`exercise` field to `focus` for a keyboard example or `templates` for a shortcut to the landing
page previews when that page is included.

Drafts stay out of the blog, its pages, and the feed. The feed lives at `/rss.xml`. Article footers
include copy, email and device sharing in development. Set Astro's `site` before building to enable
those controls with your canonical URLs in production.

## Write case studies

Each Markdown file in `src/content/projects/` is a project card in the portfolio and a case study at
`/portfolio/<file name>`. `src/content.config.ts` validates its front matter:

```yaml
---
title: Form, a quieter kind of commerce
description: One or two sentences for the card, the page, and search results.
client: Form
category: Product # Product, Editorial, or Brand
year: "2026"
scope: [Strategy, UX and UI]
art: storefront # analytics, editorial, identity, or storefront
role: Lead designer
duration: 10 weeks
outcome: We simplified checkout and made returning to favorites a single tap.
wide: true
order: 1
draft: false
comparison:
  before: A crowded catalog made each product easy to miss.
  after: One product leads with pricing beside it.
outcomes:
  - value: 18%
    label: More visits that reach checkout
---
```

The optional `comparison` adds two illustrations based on `art` with your before and after captions.
Omit it when the example drawings do not fit your project.

Lower `order` values come first. The portfolio filter only offers categories that have a project.
Drafts stay out of the portfolio, the case studies, and search.

## Product pages

Every product in `src/components/store/products.ts` gets a static page at `/ecommerce/<id>` with a
gallery, a finish picker, details, and related products from the same category first. Adjust close-up
framing in `ProductArt.astro`. The pairing shows both pieces and adds only the selected product to
the bag. Product names and quick views link to the product page. The finishes are variants: each finish is its own line in the bag, and
the product page, quick views, and storefront share one bag through `src/scripts/cart-store.ts`. Bags
saved before finishes became variants still open, because the default finish keeps the bare product
id.

## Themes

Use the arrows under the lighthouse, the header picker, or the gallery to choose Lumen, Lumen
Classic, Santi020k, Santi020k Mono, Paper, Luminous, Voltage, Studio, Aura, Dots, Signal, Glass, or Harbor.
Lumen 7's `ThemeScript` applies the saved mode before paint. The page follows your device's light
or dark preference even when you change families. Use the header toggle to override it. Switching
back to your device's mode resumes automatic changes. The header picker includes miniature previews and
short descriptions, with keyboard typeahead and a native select fallback. In browsers with View
Transitions, switching light or dark mode reveals the new colors in a circle from the toggle.
Switching into or out of Dots uses a halftone pattern.

Harbor is the starter default. Lumen Classic keeps the Lumen 5 look. Classic, Luminous, Voltage,
Studio, Aura, and Signal load their open-licensed fonts only when selected, or when the landing
page's theme gallery scrolls into view. Studio is the dense, quiet theme for pro tools, with 32px
controls on desktop and 44px touch targets on phones. Aura pairs Geist with glowing cards and
menus and a violet-to-blue gradient on primary buttons, badges, switches and progress bars. When a
visitor asks for more contrast, those fills fall back to the solid brand color. Harbor is an MIT-licensed community example in
`src/styles/harbor.css`; copy it to build your own family.

Set `appearance.theme` in `site.config.json` to change what new visitors see, including
visitors without JavaScript. To add or remove a family, update `src/scripts/themes.ts`,
the theme list in `site.config.schema.json` and the matching stylesheet import in `src/layouts/StarterLayout.astro`. The picker, illustration,
gallery and command menu share the selection through `src/scripts/theme.ts`.

### Try Dots

Choose **Try Dots** below the lighthouse. The button changes the whole site and switches back
to Harbor on the next press. Use **Pause motion** in the header to keep the artwork still.
The starter remembers this preference separately from the color mode.

- Move the pointer over the print to steer the light. Scroll in light mode to see dusk in browsers that support scroll timelines. Edit the starfield in `src/components/landing/Lighthouse.astro` to change the beam. The
  illustration uses the same palette as the page and keeps a static SVG without JavaScript.
- Move across the featured lamp to change its lighting. Open a product from the store grid and add it to the bag to see the burst of dots.
- Change the dashboard period to update the order counter, revenue streams and order groups. The goals and activity list pair
  graphics with readable values and status labels.
- Hover over a portfolio project or focus its contact link to animate the artwork. Scroll to the curved services section.
- Open a blog post to see the cover and reading indicator. The post determines its cover seed.

## Search, brand colors, and motion

Press ⌘K (Ctrl+K on Windows and Linux) or the header's Search button on any page to open the command
palette. It jumps to templates, posts, case studies, and products, switches theme families, toggles
light and dark, and resets brand colors. `src/components/CommandMenu.astro` builds its groups from the
templates in the build, their collections, and `starterThemes`, so new pages and families appear there
automatically and removed templates leave no results.

The landing page's brand section uses `createLumenPalette` from `@santi020k/lumen-core`. Choose
a brand color, then open **Accent and gradient** to set a custom accent or blend the two colors.
The preview checks text contrast in both modes, including samples along the gradient. Applying a
palette saves it across pages in this browser. Open **Use it in your project** for both exports.
**Copy CSS** exports a stylesheet to load after
Lumen with `data-lumen-palette="brand"` on `html`. **Copy theme pack** exports JSON with both
color modes and any gradient stops for Figma and native apps.

Pages use native cross-document View Transitions. The header stays in place as the main content
slides into view. A blog card's cover and title carry over into the post and back again. Edit
`src/scripts/route-motion.ts` and `src/styles/route-motion.css` for navigation, or
`src/scripts/theme.ts` and `src/styles/theme-picker.css` for theme changes.

To preview the other effects, watch the landing page title and lighthouse appear together, open
a portfolio project or a product quick view, then add a product to the bag. On the dashboard,
change the reporting period to see the numbers and charts update. Choose **Pause motion** or
enable reduced motion on your device to skip these animations.

Use **Copy theme link** in the footer to share the current page, family, light or dark mode,
and applied palette. A link previews these choices on that page without replacing the recipient's
saved settings. The link contains color values only. Lumen recreates the palette in the browser.

## Sample data

The portfolio identity, posts, products, pricing plans, and dashboard figures are fictional. Replace them before
publishing. The storefront keeps product ids, finishes, and quantities in this browser only; connect your
commerce provider for checkout, server-validated prices, inventory, shipping, and tax. Forms are
demos that never send data. The starter adds no analytics, cookies, or third-party requests.
`npm run check:production` lists what still needs replacing; see [Check before launch](#check-before-launch).

## Deploy

Set the production origin in `site.config.json` under `url`. Alternatively, copy
[.env.example](.env.example) to a new `.env` file and set `PUBLIC_SITE_URL` to your origin,
including `https://` and no path. Host environment variables take priority over `.env`.
Setup leaves the environment files alone. Keep credentials out of all public settings.

For a site under a subdirectory such as `/studio/`, set `PUBLIC_BASE_PATH=/studio/` in the
same environment. The build and audit use this prefix for the site. Leave it empty at the
domain root. Restart the dev server after changing environment values.

Footer, social and author links beginning with `/` follow the site directory. With
`PUBLIC_BASE_PATH=/studio/`, `/about/#team` becomes `/studio/about/#team`. A path already
under `/studio/` keeps its prefix. Full URLs, email links and anchors stay unchanged.
Use a full URL to link to a different part of the same domain.

| Task                              | npm                        | pnpm                        |
| --------------------------------- | -------------------------- | --------------------------- |
| Build with demo content           | `npm run build`            | `pnpm run build`            |
| Check launch settings, then build | `npm run build:production` | `pnpm run build:production` |
| Audit the generated files         | `npm run audit:site`       | `pnpm run audit:site`       |
| Preview locally                   | `npm run preview`          | `pnpm run preview`          |

The production command runs `check:production` first. If it reports errors, the build stops.
Publish `dist/` only after a successful build. A failed check leaves any previous build in place.
[@santi020k/site](https://site.santi020k.com/) audits generated links, assets, metadata,
robots and sitemap coverage. Review the preview on a phone and desktop before launch.

### Hosting recipes

Use the starter directory as the project root, Node.js 24, the production command for your
package manager, and `dist` as the output directory. Install development dependencies too.
Set the public variables above in the host settings if you use them locally.

- [Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/).
  In the Pages project, open **Settings → Builds & deployments**. Set the build command
  and output directory, then review a branch preview before updating production.
- [Vercel](https://docs.astro.build/en/guides/deploy/vercel/). Import the repository,
  choose the Astro preset and override the build command with the production command.
  Keep the static output directory set to `dist`.
- [Netlify](https://docs.astro.build/en/guides/deploy/netlify/). Import the repository,
  set the base directory to the starter folder, and enter the production command and
  `dist` as the publish directory.
- [GitHub Pages](https://docs.astro.build/en/guides/deploy/github/). Select **GitHub Actions**
  under **Settings → Pages**. For a project at `https://owner.github.io/my-repo/`, set
  `PUBLIC_SITE_URL=https://owner.github.io` and `PUBLIC_BASE_PATH=/my-repo/` as Actions
  repository variables. Use `/` for a custom domain or account site at the root.
  In a [Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages),
  use the install and check steps from [ci/verify.yml](ci/verify.yml), upload `dist/`
  with `actions/upload-pages-artifact` and deploy the artifact with `actions/deploy-pages`.
  Limit the deployment job to the default branch and give only that job `pages: write`
  and `id-token: write` permissions.

### Optional GitHub Actions checks

For a standalone project, copy [ci/verify.yml](ci/verify.yml) to an unused file such as
`.github/workflows/verify.yml`. Change `main` if your default branch has a different name.
The workflow checks pull requests, pushes to that branch and manual runs. It has read-only
permissions and does not deploy. It runs `npm ci` when you commit `package-lock.json`,
otherwise it installs the pnpm version from `packageManager` and uses `pnpm-lock.yaml`.
Use one package manager consistently. It then runs `validate`, `build:production` and
`audit:site`, the same commands you run locally.
If you already have CI, adopt the relevant steps in your existing workflow.

### Social previews

[@santi020k/og](https://og.santi020k.com/) generates a 1200 × 630 PNG for each enabled template,
published post, product and case study. Preview the homepage card at `/og/index.png`. It also
generates a 180 × 180 Apple touch icon from `src/assets/lumen-icon.svg`.
Edit `src/pages/og/[...slug].png.ts` to change the design. To override a card, pass an absolute
`socialImage` URL to `Starter` and supply `socialImageWidth` and `socialImageHeight` for other sizes.

## Resources

- [Lumen Astro documentation](https://lumen.santi020k.com/docs/frameworks/astro)
- [Lumen components](https://lumen.santi020k.com/docs/components)
- [Lumen source](https://github.com/santi020k/lumen)
- [Santiago Molina](https://santi020k.com)
