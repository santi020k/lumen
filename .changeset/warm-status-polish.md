---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react-native": patch
"@santi020k/lumen-mcp": patch
---

Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
chart series 3–8 are less saturated while keeping 3:1 against surfaces.

Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
border and chevron, and an alert with a leading icon places it in its own column with a tone color.

Remove doubled table borders: the last body row and its row header no longer draw a line under
the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.
