---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Fix `WorldMap` zooming to the wrong region for people who prefer reduced motion. The global
reduced-motion reset gave the map a 1ms width transition, so `initialView="highlighted"`, the fit
button, and the zoom buttons wrote the scroll position before the map widened and ended at the top
left corner. The map plot no longer transitions its zoomed width.
