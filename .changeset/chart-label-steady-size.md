---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Keep chart axis, grid, and annotation labels at a steady rendered size. Line, bar, combo, range,
scatter, heatmap, histogram, and waterfall plots now expose their viewBox width as
`--ui-chart-viewbox-width`, and the chart stylesheet uses it to cancel the plot's scale. Labels
read at 11px (12px in charts narrower than 480px) instead of growing to 22px in wide layouts.
Very narrow plots still shrink their labels so they stay inside the room the plot reserves for
them, and heatmap row labels such as "Wednesday" no longer clip on phones. Browsers without CSS
trigonometric functions keep the previous sizing.
