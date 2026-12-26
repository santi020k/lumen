---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Add `SeatMap`, which lets people choose seats in rows, around a stage, in a cabin or at round tables, or shows how full a place is with `capacity`. Each seat is a native checkbox that submits its id, in Astro also without JavaScript. The script adds arrow keys, the maximum, the live summary and `ui:seat-map-change`; React reports `onValueChange`. `createLumenSeatRows` and `parseLumenSeatPlan` build the seats from a pattern or from text.
