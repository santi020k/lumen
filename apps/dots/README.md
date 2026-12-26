# Lumen Dots

The Astro app serves a creative gallery, component guides and the same Dot Studio editor that
Lumen embeds in its interaction playground. The standalone [web package](../../packages/dots)
bundles the renderer. Lumen users keep their framework imports and native adapters.

## Run locally

From the workspace root, run `pnpm --dir apps/dots dev` and open
[the local site](http://127.0.0.1:4527). Astro serves the workspace sources directly.
The static site builds into `apps/dots/dist` with `pnpm --filter @santi020k/lumen-dots-site build`.

| Page                                           | Source                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| [Studio](src/pages/studio.astro)               | The shared [editor](../docs/src/components/DotStudio.astro) and project format |
| [Explore](src/pages/explore.astro)             | Presets, artwork, the component map and interactive effects                    |
| [Components](src/pages/components/index.astro) | Registry entries and the same live examples and snippets as Lumen              |
| [Recipes](src/pages/recipes.astro)             | Editable projects with instructions                                            |
| [Getting started](src/pages/docs.astro)        | The standalone module, a local share preview and platform links                |

The [route integration](src/lib/dots-routes.ts) generates one page per Dot component so each
loads only its own example styles. The [catalog](src/lib/dots-catalog.ts) reads the Lumen registry.
Keep the full API, accessibility guidance and native setup in Lumen. Creative tutorials live here.

## Connect Lumen

Build the Dots site first. Its canonical origin defaults to `https://dots.santi020k.com`.
Set `PUBLIC_DOTS_URL` to the deployed origin when building Lumen docs to enable the new navigation
and browser redirects. Use `http://127.0.0.1:4527` to preview both sites together locally.
Leave it unset on Lumen to keep the original Studio page and navigation.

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

The workspace Vitest projects are `dots-site` and `dots`. The normal push validation covers both.
