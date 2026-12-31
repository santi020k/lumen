# Lumen Astro Starter publishing kit

The [listing](https://astro.build/themes/details/lumen-astro-starter/) describes twelve themes.
The [demo](https://lumen.santi020k.com/starters/astro) includes Dots. Hold this update until
the public packages, source and download match the 7.2 preview.

## Astro Themes listing draft

| Field             | Value                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------- |
| Name              | Lumen Astro Starter                                                                          |
| Author            | Santiago Molina                                                                              |
| Price and license | Free, MIT                                                                                    |
| Categories        | Landing Page, E-commerce, Portfolio, Blog                                                    |
| Technology        | TypeScript                                                                                   |
| Live demo         | [Lumen Astro Starter](https://lumen.santi020k.com/starters/astro)                            |
| Public repo       | [GitHub starter source](https://github.com/santi020k/lumen/tree/main/examples/astro-starter) |
| Setup guide       | [Build an Astro starter](https://lumen.santi020k.com/guides/build-an-astro-starter)          |

### Short description

Five Astro templates with Lumen UI 7. Switch between 13 themes, preview your brand in light and
dark, and export your palette.

### Full description

Start with a landing page, storefront, dashboard, portfolio, or Markdown blog. Each template shares
the same navigation, theme picker, and Lumen UI 7 components, so a change to your brand carries
across the site.

Harbor opens with serif headings and a lighthouse that changes from day to night. Try 13 themes,
add a brand color or gradient, and compare light and dark previews. Copy the result as CSS or a
JSON theme pack.

Choose Try Dots under the lighthouse and steer its beam across the sky. Move the light over a
table lamp, explore a week of orders as dots, and browse an illustrated portfolio. Each article
gets a cover drawn from its publication date and tags. Pause motion from the header at any time.

Browse products and try the cart, filter sample orders, or explore portfolio projects by
discipline. The blog uses Astro content collections and includes tag filters, reading time, and
RSS.

The source is free under the MIT license for personal and commercial projects. The cart stays in
the browser, the dashboard uses sample data, and the forms and checkout are demos. Connect your own
services before taking orders or collecting messages.

## Screenshot order and alt text

Lead with the lighthouse. The [portal guide](https://astro-dev-portal-docs.vercel.app/themes/best-practices/)
describes four screenshots and an 8 MB combined limit. The current listing shows five images.
Use the four numbered files in `upload/` and add the blog from `optional/` only if a fifth
slot is available. Keep the review sheet out of the carousel.

| Order | Screenshot                                                                    | Alt text                                                                                                |
| ----- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 01    | [Landing](../assets/astro-starter/lumen-astro-starter-landing.jpg)            | Harbor landing page with a serif headline, theme controls, and a sailboat below a lighthouse at sunset. |
| 02    | [Storefront](../assets/astro-starter/lumen-astro-starter-storefront-dark.jpg) | Sample homeware shop featuring an Arc table lamp, a vase, two mugs, and a quick view button.            |
| 03    | [Dashboard](../assets/astro-starter/lumen-astro-starter-dashboard-dark.jpg)   | Store dashboard with four sales metrics, dotted revenue streams and weekly order counts.                |
| 04    | [Portfolio](../assets/astro-starter/lumen-astro-starter-portfolio-dark.jpg)   | A dotted orbit next to a designer’s introduction and current project.                                   |
| 05    | [Blog](../assets/astro-starter/lumen-astro-starter-blog-dark.jpg)             | Notes on making things with a dotted wave over the featured article.                                    |

### Refresh the screenshots

The [tracked gallery](../assets/astro-starter/) contains all five templates in Harbor light and
Dots dark. The [capture script](../../apps/docs/scripts/capture-astro-starter.mjs) writes those JPEGs and
a local set in `dist/artifacts/lumen-astro-starter-v7-publishing/`. Desktop captures are 1600 × 900.
The `alternates/` directory includes the theme gallery, gradient editor, and additional layouts.
The `mobile/` directory contains 780 × 1688 phone captures of each template. Both directories include
Harbor and Dots in light and dark. Extra views use the `harbor-` and `dots-` prefixes. The four
numbered JPEGs in `upload/` and the descriptions in `listing.json` form the portal draft.

Use a running starter as the URL argument. To refresh from production after the 7.2 deployment, run
the following from the repository root with the workspace dependencies and Playwright Chromium installed.

```bash
pnpm exec node apps/docs/scripts/capture-astro-starter.mjs https://lumen.santi020k.com/starters/astro
```

The script opens a fresh session for each color mode, waits for the selected family and fonts, and hides
the Astro dev toolbar. Review the images against the release and update the alt text if needed.

## Release checklist

1. After npm verification, [Release](../../.github/workflows/release.yml) dispatches
   [Refresh Astro starter](../../.github/workflows/astro-starter.yml) on main. It reads each adapter’s
   version from the manifest, waits for npm, refreshes the ranges and lockfile, checks a frozen install,
   runs Astro check and build, and captures the built starter. Download the `astro-themes-<commit>`
   artifact. Review the bot PR and merge it through the regular checks to refresh the public ZIP.
   The job needs `RELEASE_TOKEN` or `CHANGESETS_TOKEN` with branch and PR write access. If main
   advanced, rerun the refresh on main. Unchanged files need no PR.
2. Verify that the public source, [download](https://lumen.santi020k.com/downloads/lumen-astro-starter.zip),
   and demo all use 7.2. Use the published package ranges for distribution. Keep the locally bundled
   preview ZIP for internal review.
3. Follow the live setup command in an empty directory. Install the downloaded ZIP separately
   with npm and with a frozen pnpm lockfile. Build the standalone site and open all five templates.
   Set Astro’s `site` URL to check canonical links, sharing, the sitemap, and RSS. Check navigation on
   phones, family and mode changes, palette export, and the source and download links. The template
   command fetches the monorepo. Avoid claims about a browser editor or a small repository download.
4. Compare the final demo with the screenshots. Have Santiago record his decision in the
   [publishing queue](PUBLISHING_QUEUE.md) for the copy, assets, and destination.
5. With explicit approval for the live action `astro-listing`, run
   `node apps/docs/scripts/prepare-astro-listing.mjs <extracted-artifact-directory>` locally.
   Sign in to the [Astro Developer Portal](https://portal.astro.build/) in the temporary browser
   and open **Lumen Astro Starter**. The helper fills the reviewed copy. Check existing images before
   opting into attachment, since the portal may upload immediately or append to its current set.
   Review order and alt text and save manually. If the portal changes its controls, use the kit
   directly. Check the public card, carousel and links, then record the date in the queue.

## Related distribution

1. When a release includes `astro-component`, verify the published package keywords and check the
   [Astro Integrations directory](https://astro.build/integrations/) after its next weekly refresh.
   Astro indexes packages with the documented keyword automatically. If the listing is still
   missing, follow [Astro’s submission guidance](https://docs.astro.build/en/guides/integrations/)
   before opening a support issue.
2. After separate approval, share the walkthrough on Santiago’s personal LinkedIn profile and in
   an Astro community that allows maintainer posts. Disclose who built it. Record publication URLs
   and dates in the [publishing queue](PUBLISHING_QUEUE.md), then use the
   [28-day measurement plan](MEASUREMENT.md#astro-starter-campaign-baseline).

## Walkthrough draft

| Time    | Screen                                               | Voiceover                                                                               |
| ------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 0–5 s   | Toggle Harbor from day to night                      | “I updated Lumen Astro Starter with a lighthouse that follows your color mode.”         |
| 5–13 s  | Open the store, dashboard, portfolio, and blog       | “Pick one of five templates. They all share the same navigation and theme.”             |
| 13–21 s | Enable a gradient and copy the theme pack            | “Compare your colors in light and dark, then take the palette with you as CSS or JSON.” |
| 21–30 s | Download the starter and show a successful local run | “The source is free under MIT. Replace the samples with your own content.”              |

Keep captions visible. Use the production demo and the setup command shown there.

## Maintainer post draft

I updated Lumen Astro Starter with a new default theme called Harbor. Try switching to dark mode
and watch the lighthouse come on.

Pick a brand color, compare it in light and dark, then try it on a storefront, dashboard,
portfolio, or Markdown blog. The editor exports CSS and a JSON theme pack.

Choose Try Dots under the lighthouse and steer its beam across the sky. Move the light over a
table lamp, explore a week of orders as dots, and browse an illustrated portfolio. Each article
gets a cover drawn from its publication date and tags. Pause motion from the header at any time. All five templates
are free under MIT.

[Try the starter](https://lumen.santi020k.com/starters/astro)
