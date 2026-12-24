---
"@santi020k/lumen": patch
---

Stop `lumen doctor` from reporting `astro-runtime-missing` on sites whose layout uses `SiteDocument` from `@santi020k/site`, which mounts `UIPrimitives` itself. A second `<UIPrimitives />` beside it or in a route below it is reported as a duplicate.
