---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
---

`ErrorState` takes `kind="not-found"` for a missing page. In Astro and React it supplies the title
("Page not found"), the description and an icon on a tinted badge, and `homeHref` with `homeLabel`
adds a link home; pass `title` or `description` to change the copy. The Elements
`lumen-error-state` styles the kind and leaves the copy to you. Core exports
`resolveLumenErrorStateCopy` and the not-found defaults.
