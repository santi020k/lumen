# Lumen Astro Starter

Four free, editable Astro templates built from public Lumen UI 6 components, with eleven theme
families in light and dark. Use them for personal or commercial projects under the included MIT
license.

## Start locally

Use Node.js 22.23.4 or newer and pnpm 12.18.0.

```bash
pnpm install
pnpm dev
```

Open the local address printed by Astro. Build and inspect the static output with:

```bash
pnpm check
pnpm build
pnpm preview
```

The starter is independent of the Lumen monorepo. Its dependencies resolve from npm and its local
workspace configuration lets it run both inside the repository and after downloading the ZIP.

Use the starter locally with the required Node.js and pnpm versions. Browser editor launches are
not supported: WebContainers cannot run the native pnpm 12 executable, and its experimental WASM
alternative is outside this starter's supported setup.

## Choose a page

| Route         | Source                            | Included behavior                                                                            |
| ------------- | --------------------------------- | -------------------------------------------------------------------------------------------- |
| `/`           | `src/components/Landing.astro`    | Hero with a live component preview, template cards, and feature grid                         |
| `/ecommerce/` | `src/components/Storefront.astro` | Local sample cart with editable quantities, removal, totals, empty state, demo checkout      |
| `/dashboard/` | `src/components/Dashboard.astro`  | Metric strip, sparkline trends, and charts for 7, 30, and 90 days, plus order-status filters |
| `/portfolio/` | `src/components/Portfolio.astro`  | Segmented project filters, editable project stories, and a testimonial                       |

`src/Starter.astro` owns the shared document, `SiteHeader` navigation, `SiteFooter`, stylesheet
imports, and one Lumen runtime. Each page composes public Lumen components such as `Hero`,
`SectionHeader`, `FeatureGrid`, `StatGroup`, `Table`, `Empty`, and `Segmented`.
`src/styles/starter.css` only places those components and draws the original product artwork.
Change the content and data in the page components, then remove any pages you do not need.

The portfolio identity and storefront are fictional examples. Replace the sample content before
publishing your own site. The storefront stores product identifiers and quantities in this browser.
Connect your commerce provider for checkout, server-validated prices, inventory, shipping, and tax.
The dashboard uses illustrative data and owns no authentication or backend service.

## Themes

Choose Lumen, Lumen Classic, Santi020k, Santi020k Mono, Paper, Luminous, Voltage, Studio, Signal,
Glass, or Harbor in the header. The adjacent control switches between light and dark. Preferences
persist across pages when browser storage is available. A first visit follows the system color
scheme.

Lumen is the Lumen 6 default. Lumen Classic keeps the Lumen 5 look. The next eight families use
Lumen's public theme stylesheets; Classic, Luminous, Voltage, Studio, and Signal load their
open-licensed fonts only when selected. Studio is the dense, quiet theme for pro tools, with 32px
controls on desktop and 44px touch targets on phones. Harbor is the MIT-licensed community example
from Lumen, included in `src/styles/harbor.css`. All page colors use semantic Lumen tokens.

`src/scripts/themes.ts` is the single list of families. `src/Starter.astro` renders the picker from it
and applies the saved choice before the page paints; `src/scripts/theme.ts` handles later changes.
To add or remove a family, edit that list and the matching stylesheet import in `src/Starter.astro`.

## Deploy

Run `pnpm build` and serve the `dist` directory with your static host. Set Astro's `site` option in
`astro.config.mjs` to your canonical production URL before deployment. The page will then include a
canonical URL and WebPage structured data. For deployment under a path prefix, also configure
Astro's `base`. The page wrappers pass it through to the shared navigation.

Pass an absolute image URL as `socialImage` to `Starter` for social previews. The default image size
is 1200 by 630 pixels; set `socialImageWidth` and `socialImageHeight` when using a different size.

## Resources

- [Lumen Astro documentation](https://lumen.santi020k.com/docs/frameworks/astro)
- [Lumen components](https://lumen.santi020k.com/docs/components)
- [Lumen source](https://github.com/santi020k/lumen)
- [Santiago Molina](https://santi020k.com)
