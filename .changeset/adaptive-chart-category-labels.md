---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen": patch
---

Select compact bar-chart category labels using their enlarged rendered font size. Responsive
labels retain endpoint context and readable spacing while every bar, full tooltip, and accessible
data-table row remains available. Label density adapts without client JavaScript.

The shared `getLumenChartCategoryTicks` helper accepts optional `fontSize` in SVG user units.
Omitting it retains the existing 11px estimate.
