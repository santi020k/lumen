# Lumen Dots

This directory holds the catalog and link helpers for the planned Dots website.
The current editor still lives in [Lumen docs](../docs/src/pages/dots.astro).

## Component pages

Read the [catalog](src/lib/dots-catalog.ts) at build time. It selects the Dot components from the
[Lumen registry](../../registry/lumen.registry.json). Send only the fields a page needs to the
browser. For example, `DotPageTransition` gets the Dots path `/components/dot-page-transition`
and a link back to the [Lumen API reference](https://lumen.santi020k.com/docs/components/dot-page-transition).

## Shared links

When moving the editor, pass the original browser URL to
[`legacyStudioPath`](src/lib/studio-links.ts). Resolve the returned path against the configured
Dots origin. Leave the page in Lumen when the function returns `undefined`.

| Existing Lumen URL              | Planned destination               |
| ------------------------------- | --------------------------------- |
| `/dots`                         | `/studio`                         |
| `/dots#mode=field&pattern=knot` | `/studio#mode=field&pattern=knot` |
| `/dots#universe`                | `/explore#universe`               |
| `/dots#effects`                 | `/explore#effects`                |
| `/docs/dots`                    | Dots theme in Lumen               |

The browser keeps the fragment out of HTTP requests. Preserve it through navigation so Studio can
restore drawings and sequences with its [scene decoder](../docs/src/lib/dot-studio-scenes.ts).
No redirects are active yet.

## Tests

The catalog and link tests have a local configuration so they can run before the new site joins
the workspace test suite. From the repository root, run `pnpm exec vitest run --config apps/dots/vitest.config.ts`.
