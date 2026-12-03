---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
---

Align BarChart with LineChart on a 640 × 240 SVG coordinate frame and expose validated width and
height across Astro, React, and Web Components. RangeChart and ComboChart also accept dimensions
and retain their 640 × 320 defaults. LineChart's minimum and custom sizing are unchanged.

Dimensions below 240 clamp to 240; missing or non-finite values use the family default. Set a
BarChart width of 480 to retain its earlier proportions. Coordinate sizes control the aspect ratio;
CSS continues to determine the responsive rendered width.
