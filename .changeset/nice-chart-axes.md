---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react-native": patch
---

Chart value axes now end on nice ticks. Automatic domains round outward on 1, 2, 2.5, or 5 × 10ⁿ
steps, so data never rises past the last labelled gridline. Default tick labels are grouped
(`1,500`) and switch the whole axis to compact notation (`20K`) when a label would exceed five
characters; a supplied `formatValue` still wins, and the chart's `lang` attribute selects the
locale.

Category labels stay centred on their point or band and are culled only on real collisions.
Line and range charts give their end points a small inset so markers and labels are no longer
clipped, and line, range, scatter, waterfall, and histogram plots reserve less empty space above
the top gridline.

New core helpers: `getLumenChartNiceDomain`, `getLumenChartAxisDomain`,
`resolveLumenChartAxisDomain`, `formatLumenChartTicks`, and `createLumenChartTickFormatter`.
`getLumenChartCategoryTicks` accepts `bounds` and `maximumFontSize` and its default gap is now 8.
The line-chart model adds `paddingTop`, `paddingRight`, `paddingBottom`, `clip`, `inset`, and
`tickLabels`; its `padding` field now means the bottom padding only.
