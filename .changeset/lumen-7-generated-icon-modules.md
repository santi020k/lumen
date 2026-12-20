---
"@santi020k/lumen-core": major
---

Generate static and on-demand icon modules from the pinned Lucide catalog so consumers no longer install `@lucide/icons` through core. Existing imports, aliases and runtime lookups stay available. Static SVG attribute values now have the type `string | number`. Narrow them before calling string methods.
