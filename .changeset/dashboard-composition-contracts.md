---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Add compact SectionHeader sizing and numeric table presentation independent of sorting across
web adapters, mirrored by Dioxus. `size="sm"` preserves the chosen heading level. DataTable
columns accept `numeric`; native Table cells accept `data-numeric="true"`. Numeric-sort columns
retain their previous presentation unless explicitly opted out with `numeric: false`.

Fix Elements Stat `label` and `value` shorthand: attributes fill missing parts as plain text,
update or remove only generated parts, and preserve authored content and supporting children.
