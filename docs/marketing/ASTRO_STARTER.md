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

Choose Try Dots under the lighthouse to see its beam sweep across a halftone sky. Follow the
same theme into the shop, watch the order counter change on the dashboard, browse the portfolio
and open a post with a dotted cover. Pause motion from the header at any time.

Browse products and try the cart, filter sample orders, or explore portfolio projects by
discipline. The blog uses Astro content collections and includes tag filters, reading time, and
RSS.

The source is free under the MIT license for personal and commercial projects. The cart stays in
the browser, the dashboard uses sample data, and the forms and checkout are demos. Connect your own
services before taking orders or collecting messages.

## Screenshot order and alt text

Lead with the lighthouse. The [portal guide](https://astro-dev-portal-docs.vercel.app/themes/best-practices/)
describes four screenshots and an 8 MB combined limit. The current listing shows five images.
Use the four numbered files in `upload/` and add the portfolio from `optional/` only if a fifth
slot is available. Keep the review sheet out of the carousel.

| Order | Screenshot                                                                  | Alt text                                                                                                   |
| ----- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 01    | [Landing](../assets/astro-starter/lumen-astro-starter-landing.jpg)          | Harbor landing page with a serif headline, theme controls, and a sailboat below a lighthouse at sunset.    |
| 02    | [Storefront](../assets/astro-starter/lumen-astro-starter-storefront.jpg)    | Sample homeware shop featuring an Arc table lamp, a vase, two mugs, and a quick view button.               |
| 03    | [Dashboard](../assets/astro-starter/lumen-astro-starter-dashboard-dark.jpg) | Dark store dashboard with four sales metrics, a weekly revenue comparison, and a sales chart by category.  |
| 04    | [Blog](../assets/astro-starter/lumen-astro-starter-blog.jpg)                | Notes on making things blog with an RSS link and a featured article titled “Start with the page you need.” |
| 05    | Portfolio, selected work                                                    | Portfolio with project filters and illustrated case studies for a storefront and a publisher.              |

### Refresh the screenshots

The [tracked gallery](../assets/astro-starter/) contains all five templates in Harbor light and
Dots dark. The [capture script](../../apps/docs/scripts/capture-astro-starter.mjs) writes those JPEGs and
a local set in `dist/artifacts/lumen-astro-starter-v7-publishing/`. Desktop captures are 1600 × 900.
The `alternates/` directory includes the theme gallery, gradient editor, and additional layouts.
The `mobile/` directory contains 780 × 1688 phone captures of each template in both modes.

Use a running starter as the URL argument. To refresh from production after the 7.2 deployment, run
the following from the repository root with the workspace dependencies and Playwright Chromium installed.

```bash
pnpm exec node apps/docs/scripts/capture-astro-starter.mjs https://lumen.santi020k.com/starters/astro
```

The script opens a fresh session for each color mode, waits for the selected family and fonts, and hides
the Astro dev toolbar. Review the images against the release and update the alt text if needed.

## Release checklist

1. Confirm that both `@santi020k/lumen-astro` and `@santi020k/lumen-core` 7.2.0 are public on npm.
   Refresh the standalone lockfile with
   `pnpm --dir examples/astro-starter add @santi020k/lumen-astro@^7.2.0 @santi020k/lumen-core@^7.2.0`. Include it in
   the release and refresh the dependency notes in the starter README.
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
5. Sign in to the [Astro Developer Portal](https://portal.astro.build/) with the maintainer’s GitHub
   account and edit **Lumen Astro Starter**. Keep the existing listing URL. After saving, check the
   public card, carousel, Get started link, and Live demo link. Record the live update and date
   separately from the portal edit.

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

Choose Try Dots under the lighthouse to see its beam sweep across a halftone sky. Follow the
same theme into the shop, watch the order counter change on the dashboard, browse the portfolio
and open a post with a dotted cover. Pause motion from the header at any time. All five templates
are free under MIT.

[Try the starter](https://lumen.santi020k.com/starters/astro)
