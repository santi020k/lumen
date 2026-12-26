---
"@santi020k/lumen-elements": patch
---

Wait for a rendering frame before scheduling the first `DataTable` loading message so a busy page can expose the empty status first. Disconnecting the table cancels pending updates.
