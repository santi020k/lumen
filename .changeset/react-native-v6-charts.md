---
"@santi020k/lumen-react-native": minor
---

Align native chart axes and the compact charts with the v6 web design.

- Value axes use the core nice domain and ticks. Default tick labels group thousands and switch the
  whole axis to compact notation (`15K`, `1.2M`) when labels grow long. A supplied `formatValue`
  still formats every tick, and readable data keeps exact values. Histogram bin labels follow the
  same rule unless `formatBoundary` is supplied.
- Gridlines are hairlines in the `line` color at the token grid opacity at every tick, and zero
  draws a full-opacity baseline. Combo charts now draw this value axis and their category labels.
- Bullet, lollipop, dumbbell, and box plots use the core tick engine, targeting five readable ticks
  on automatic domains and placing each label at its value with tabular digits.
- Box plots round an omitted domain outward; a supplied `domain` stays exact.
  The box is tinted at 25% of the series color, with a 1.5px stroke, radius 3, and a 2px median.
  Whiskers stay inset from the plot edges.
- Calendar heatmap cells shade from 15% to full first-series color across the value domain. Only
  missing days get a `line` stroke, and the legend shows the ramp as five stepped swatches between
  the low and high values.
- Funnel rows put the label on the left and the tabular value on the right, with 4px rounded bars
  that cycle through the series palette.
- Bullet charts use a fully rounded track, neutral bands that step from `surfaceStrong` toward
  `line`, and a 2px ink target marker.
