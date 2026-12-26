---
"@santi020k/lumen": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react": patch
---

Keep unavailable seats out of submitted `SeatMap` choices when they become free again. Apply the limit before form input listeners read the seats in Astro and Web Components. In React, clear an old limit announcement when the limit or the selected seats change.
