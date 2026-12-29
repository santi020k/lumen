# Lumen Dots

The Astro app serves a creative gallery, component guides and the same Dot Studio editor that
Lumen embeds in its interaction playground. The standalone [web package](../../packages/dots)
bundles the renderer. Lumen users keep their framework imports and native adapters.

## Run locally

From the workspace root, run `pnpm --dir apps/dots dev` and open
[the local site](http://127.0.0.1:4527). Astro serves the workspace sources directly.
The static site builds into `apps/dots/dist` with `pnpm --filter @santi020k/lumen-dots-site build`.

| Page                                                | Source                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Home](src/pages/index.astro)                       | Scroll through eight scenes and send a custom wordmark to Studio               |
| [Showcase](src/pages/showcase.astro)                | The scroll-driven particle journey through every kind of dot art               |
| [Studio](src/pages/studio.astro)                    | The shared [editor](../docs/src/components/DotStudio.astro) and project format |
| [Explore](src/pages/explore.astro)                  | Presets, artwork, the component map and interactive effects                    |
| [Components](src/pages/docs/components/index.astro) | Registry entries and the same live examples and snippets as Lumen              |
| [Recipes](src/pages/docs/recipes.astro)             | Editable projects with instructions                                            |
| [Getting started](src/pages/docs.astro)             | The first scene and links to each guide                                        |

The [route integration](src/lib/dots-routes.ts) generates one page per Dot component so each
loads only its own example styles. The [catalog](src/lib/dots-catalog.ts) reads the Lumen registry.
Dots renders the shared Lumen examples, framework snippets and API rows at
`/docs/components/<slug>`. Edit those sources in Lumen. Keep the [Studio guide](src/pages/docs/studio.astro),
[web setup](src/pages/docs/web.astro), [frameworks](src/pages/docs/frameworks.astro) and
[standalone API](src/pages/docs/api.astro) on Dots. The [docs layout](src/layouts/DocsLayout.astro)
provides navigation and search. Old `/components` and `/recipes` links forward to the same paths
under `/docs`, including individual component pages and section links.

## Connect Lumen

Build the Dots site first. Its canonical origin defaults to `https://dots.santi020k.com`.
Set `PUBLIC_DOTS_URL` to the deployed origin when building Lumen docs to enable the new navigation
and browser redirects. Use `http://127.0.0.1:4527` to preview both sites together locally.
Leave it unset on Lumen to keep the original Studio page. Dots documentation links use
`https://dots.santi020k.com/docs` by default and follow the configured origin when set.

| Existing Lumen link             | Destination with the Dots site configured |
| ------------------------------- | ----------------------------------------- |
| `/dots`                         | `/studio`                                 |
| `/dots?preset=cosmic-lumen`     | `/studio?preset=cosmic-lumen`             |
| `/dots?mode=field&pattern=knot` | `/studio?mode=field&pattern=knot`         |
| `/dots#mode=text&word=Hola`     | `/studio#mode=text&word=Hola`             |
| `/dots#universe`                | `/explore#universe`                       |
| `/dots#effects`                 | `/explore#effects`                        |
| `/dots/embed`                   | Existing Lumen embed                      |
| `/docs/dots`                    | Existing Lumen theme guide                |

The [migration helper](src/lib/studio-links.ts) runs in the browser so the fragment can stay
out of HTTP requests. Public preset queries and encoded scene fragments travel intact. A shared
scene takes precedence over a public preset. Dots also accepts legacy share and embed paths
from the shared editor.

## Search and sharing

The build reads the final HTML to generate 1200 × 630 WebP cards, icons and a route manifest
in `dist`. Run `pnpm --dir apps/dots audit:seo` to repeat the metadata and sitemap audit.
The generator uses the site mark and the same Inter files as the Lumen docs. Component guides have
individual dotted illustrations. Add a drawing to [component art](scripts/component-art.mjs) for
each new component. Other cards use the Dots portrait. The generated `/llms.txt` lists the guides,
Studio and the component catalog.
The shared layout sets canonical URLs, social tags and structured data. Redirects, the error
page and both artwork embeds stay out of the sitemap.

Run `pnpm --dir apps/dots doctor` for Astro Doctor. After building, `pnpm run check:dots-performance`
measures the home page, Showcase, Studio, Explore and Docs with the workspace Lighthouse runner.

## Optional usage counts

Leave the repository variable `PUBLIC_DOTS_ANALYTICS_ENDPOINT` empty to disable counting.
To enable it, provide a same-origin receiver and set the variable to its path before building.
The static site does not provide a receiver. It sends JSON by POST for Studio visits, component
visits with a registry slug and completed export preparation with a format. It omits cookies,
referrers, scene data and identifiers. Global Privacy Control and Do Not Track disable reporting.

## Deploy

The [Deploy Dots workflow](../../.github/workflows/deploy-dots.yml) publishes the site to the
`lumen-dots` Cloudflare Pages project at `https://dots.santi020k.com`. It never runs on its own.
Start it from `main` with the full SHA of the current `main` head. The `production` environment
holds the Cloudflare credentials and asks for approval before the job starts.

A planning job runs before approval. It stops unless the SHA is the head of `main`. If the live
`release.json` already names that SHA, it builds and deploys nothing. Check `force` to redeploy it
anyway. Otherwise the build job checks release approval and builds the site, which runs the SEO
audit. It writes the revision file and saves the output as an archive bound to that SHA and its
checksum. The delivery job verifies the archive and checks `main` again just before the upload.
It deploys `apps/dots/dist` with that commit hash.
[The verification script](scripts/verify-deploy.mjs) retries for about a minute until the public pages
reference this build's bundles. The revision, a sample asset, the sitemap index, robots file and
two social images must match byte for byte. Use "Re-run failed jobs" to retry a failed delivery with
the same archive for up to seven days. If the first upload already reached production, the retry
only repeats the live checks. The build and delivery jobs each use the production environment
and may each require approval.
Configure the Pages project with `main` as its production branch, attach the custom domain and
require reviewers on the production environment before the first deployment.

After deployment, the workflow checks the custom domain and Pages revision, local link targets,
social images and the 404 response. Once these pass, set the `PUBLIC_DOTS_URL` repository variable
to `https://dots.santi020k.com` and run Deploy Docs on main. The workflow checks the destination
before switching. Clearing the variable and running Deploy Docs restores the embedded Studio.
The docs sitemap lists `/dots` only when it hosts Studio. Submit the Dots sitemap at
`https://dots.santi020k.com/sitemap-index.xml` in the verified Search Console property.

The workspace Vitest projects are `dots-site` and `dots`. The normal push validation covers both.
