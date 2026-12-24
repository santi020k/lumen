---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
---

Place `BackToTop` in the bottom end corner when it has a reveal distance, so the hidden button no longer leaves an empty strip below the footer. Any `position`, `inset` or `z-index` your page sets still wins, a button without a reveal distance stays where you write it, and print leaves the floating button out.
