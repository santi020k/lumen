---
"@santi020k/lumen-mcp": patch
---

Count every finding in `lumen_validate` reports. A report still lists the first 200 findings, but its summary now includes the rest, and an error past the limit makes the code invalid.
