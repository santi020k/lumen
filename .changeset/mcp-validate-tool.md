---
"@santi020k/lumen-mcp": minor
---

Add the `lumen_validate` tool. It statically checks Astro, React, and Web Components snippets against
the bundled contracts and reports recreated `ui-*` components, unsupported literal prop values,
missing required props, missing alt text and accessible names, palette classes and raw colors,
wrong-framework imports, native controls with a Lumen equivalent, and missing Astro runtime or
Elements registration, each with a line, column, and suggestion.
