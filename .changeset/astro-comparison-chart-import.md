---
"@santi020k/lumen-astro": patch
---

Fix `LollipopChart` and `DumbbellChart` failing to render in Astro with "ComparisonChart is not defined".
A lint migration had turned their shared chart import into a type-only import, which removed it from
the compiled component.
