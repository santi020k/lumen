---
"@santi020k/lumen-core": patch
---

Pages that import an icon from `@santi020k/lumen-core/icon-data` load quickly in Vite's development server again. One icon caused about 2,200 requests; it now causes one. You can remove `optimizeDeps.exclude` for `@santi020k/lumen-core/icon-loader` if you added it for this.
