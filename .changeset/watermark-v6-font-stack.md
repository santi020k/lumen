---
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-mcp": patch
---

`Watermark` now draws its tiled text with `Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI,
sans-serif`, the system-safe tail of the Theme 4 sans stack. It previously kept the Lumen 5
`Montserrat, Avenir Next, Segoe UI, sans-serif` stack. The tile is an SVG data-URI mask, which can't
load the self-hosted `Lumen Inter` face, so it uses an installed Inter when one exists and otherwise
the platform UI font. `lumen-dioxus` emits the same markup, and the MCP component snapshot shows the
new source.
