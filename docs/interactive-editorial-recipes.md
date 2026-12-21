# Interactive editorial recipes

These recipes support Astro, React and Elements. Install the CLI
separately with `pnpm add -D @santi020k/lumen`, then install the selected runtime adapter.
Use `--target react` or `--target elements` with each recipe command below.

Import `@santi020k/lumen-react/styles/foundation.css` or
`@santi020k/lumen-elements/styles/foundation.css` once in the application. Each copied recipe
imports its selective component CSS and local CSS. The TypeScript entry requires a bundler
with CSS import support. React applications also install the adapter's React peer dependencies.

React recipes use named exports. `ArticleReading` accepts the Astro props plus `children`.
`SiteSearchDialog` renders a `SearchDialogTrigger` and a `SearchDialog`. It accepts `id`,
`fallbackHref`, translated `labels` (the `SearchDialog` labels plus `open` for the trigger text),
optional `shortcut`, and a stable `search(query, signal)` provider returning `SiteSearchResult[]`
synchronously or as a promise. `ImageViewer` accepts `id`, `href`, `title`, an `image` React node,
optional `caption`, `ratio`, `locale`, and translated labels. Use these recipes within a React
client boundary. Server rendering retains reading content and direct destination links, and modal
controls activate after hydration.

Elements installs an HTML fragment and TypeScript entry per recipe. Adapt the IDs, content,
labels, media, and fallback destinations before inserting the fragment. Import the entry once
to register its required primitives and any recipe element. The search fragment uses
`lumen-search-dialog-trigger` and `lumen-search-dialog`. After mounting it, call
`setSiteSearchProvider('site-search', search)` from the copied `site-search-dialog.ts` entry; it
returns false when no search dialog with that id is on the page. The provider receives an
AbortSignal for each request. Provider replacement cancels an older request and refreshes the
query when the dialog is open.

Both adapters cancel searches after dismissal, replacement, or unmount, and discard stale
results from providers that ignore cancellation. The application owns requests, response
validation, ranking, routing, content, and persistence. HTTP(S) result destinations retain native
modified-link activation. Image attempts defer loading until opening, release stale listeners
after retry or disconnection, and offer recovery after load failure. Reading progress measures
the article and follows content reflow. Elements listeners and observers reconnect on remount.
Native fragments, disclosures, and direct destination links remain available without JavaScript.

Install the recipes you need in an Astro app:

```sh
pnpm add -D @santi020k/lumen
pnpm add @santi020k/lumen-astro
pnpm exec lumen add article-reading --target astro
pnpm exec lumen add legal-page --target astro
pnpm exec lumen add site-search-dialog --target astro
pnpm exec lumen add image-viewer --target astro
```

To try a prepared release, use the built local CLI with `node packages/lumen/bin/lumen.mjs add <recipe> --target astro --cwd /path/to/your/project`.

The installer copies editable source into `src/lumen/`. Astro components import their required
styles automatically. Mount `UIPrimitives` once in your app layout. Each
instance needs unique IDs in the document. Supply translated labels where needed.

## Article reading

Pass `articleId` and a list of `chapters`, each with the exact heading `id`, a `label`, and
an optional heading `depth` from 2 to 6. Put the article title and body in the default slot:

```astro
---
import ArticleReading from '../lumen/article-reading.astro'

const chapters = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'configuration', label: 'Configuration' }
]
---

<ArticleReading articleId="guide" chapters={chapters}>
  <h1>Integration guide</h1>
  <h2 id="getting-started">Getting started</h2>
  <p>Install the adapter and add it to your layout.</p>
  <h2 id="configuration">Configuration</h2>
  <p>Set your defaults in the application layout.</p>
</ArticleReading>
```

The desktop rail and mobile disclosure share the same heading data and preserve native fragment
links. On phones, the summary and chapter list share one bordered surface, with room to tap
each chapter link. The runtime closes the mobile disclosure when a chapter is activated and moves focus to
its heading. The skip link targets the article itself, and the progress indicator stays visible
while the article is in view. Set `--article-reading-sticky-offset` to clear a sticky site header, and use
`--article-reading-heading-offset` if your headings need more room beyond the document's
`scroll-padding-block-start`.

## Legal page

Use `legal-page` for a privacy policy, terms or a similar document. It supplies the page's
`main` landmark. Keep the document title, metadata, translations and actual policy in your app.
The badge and update line are optional. Start the article with an `h2`.

```astro
---
import LegalPage from '../lumen/legal-page.astro'
import '../lumen/legal-page.css'
---

<LegalPage
  description="How we handle your information."
  eyebrow="Legal"
  title="Privacy policy"
  updated="Last updated November 6, 2026"
>
  <h2>Scope</h2>
  <p>Describe the services this policy covers.</p>
</LegalPage>
```

React's named `LegalPage` export accepts the same props and `children`. It can render on the
server. For Elements, edit the headings and article in `legal-page.html`, then import
`legal-page.ts`. Both entries import the recipe stylesheet.

## Site search dialog

The recipe composes the public `SearchDialogTrigger` and `SearchDialog` components, so the
[SearchDialog reference](https://lumen.santi020k.com/docs/components/search-dialog) covers its
behavior; use those components directly when you don't need an editable copy.

Give `SiteSearchDialog` a unique `id` and a `fallbackHref` for the full search or browse page. The
`id` becomes the `SearchDialog` id, and the trigger stays a link to `fallbackHref` until the dialog
is ready and on a modified click. Then register the client provider with `setSiteSearchProvider`
from the copied `site-search-provider.ts`, which wraps `bindLumenSearchDialog`. The function
accepts a query and an abort signal, and returns results with a `title`, `href`, and optional
`description`. An empty array shows the empty state. A thrown error or rejected promise offers a
retry.

```astro
---
import SiteSearchDialog from '../lumen/site-search-dialog.astro'
---

<SiteSearchDialog id="site-search" fallbackHref="/search/" />

<script>
  import { createLumenStaticSearchProvider } from '@santi020k/lumen-astro/search-dialog'
  import { setSiteSearchProvider } from '../lumen/site-search-provider'

  const search = createLumenStaticSearchProvider('/search.json')
  setSiteSearchProvider('site-search', search)
</script>
```

Calling `setSiteSearchProvider` again for the same `id` replaces the previous provider, so the
`astro:page-load` listener can register it again after each client-side navigation. It returns
whether the dialog is on the page now; the provider also answers a dialog rendered later.

Publish an array in `/search.json` with one record per destination, for example
`[{ "href": "/guide/", "title": "Integration guide", "keywords": ["setup"] }]`.
The [static provider](../packages/core/README.md#static-site-search) loads the index on demand and
keeps up to eight matches by default. React and Elements export the same helper from their
`/components/search-dialog` entries. For custom ranking or a remote API, supply your own provider
and forward its abort signal to network requests. The dialog renders HTTP and HTTPS destinations as native links, including
relative paths resolved against the page, and drops duplicate links. ArrowDown and ArrowUp move from
the field to the results and between them, Enter in the field opens the first result, and Escape
closes the dialog and returns focus to the trigger. Set `shortcut={false}` for additional instances
or if the app already owns the Control/Command+K shortcut. For translated result counts, keep the
`{count}` placeholder in `labels.results`.

## Image viewer

Pass a unique `id`, an accessible `title`, and the direct `href` of the original image.
Supply an optimized Lumen `Image` or Astro `Picture` in the default slot. The slot needs to
render one `img` with suitable alternative text. An optional `caption` slot appears beneath
the viewport. Set `ratio` to the width divided by height of the preview when known.

```astro
---
import { Image } from '@santi020k/lumen-astro'

import preview from '../assets/preview.webp'
import ImageViewer from '../lumen/image-viewer.astro'
---

<ImageViewer id="integration-diagram" title="Integration diagram" href={preview.src}>
  <Image src={preview} alt="Three services connect through a shared API." fit="contain" />
  <p slot="caption">The shared API connects the three services.</p>
</ImageViewer>
```

The image mounts when the viewer opens. Readers can zoom or pan through `MediaViewport`, retry
a failed load, or open the original file. The direct link remains available before enhancement.
Pass `viewportLabels` and `locale` to translate and format the viewport controls.
