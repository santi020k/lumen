---
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
---

`ButtonLink` in Astro and React now renders an unsupported `variant` with the default `primary`
style. A Button-only value such as `destructive`, or any other value from untyped markup, previously
produced a link with a border and minimum height but no button padding or colors. Core exports
`normalizeLumenButtonLinkVariant` and `lumenButtonLinkVariants` so other adapters can share the same
rule. TypeScript still rejects unsupported values; valid variants render as before.
