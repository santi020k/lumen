---
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react": patch
---

Share one calendar, list box and rich text editor implementation across Astro, Elements and React through the new `@santi020k/lumen-core/calendar` and `@santi020k/lumen-core/list-box` entry points and new helpers in `@santi020k/lumen-core/rich-text`. Astro's `DeviceFrame` no longer loads its styles twice, which removes about 19 KB of minified CSS from pages that use it.
