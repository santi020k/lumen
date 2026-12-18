---
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Set the theme before first paint with `ThemeScript`, instead of copying a pre-paint script. Astro
imports it from `@santi020k/lumen-astro/theme-script`, React renders it from `@santi020k/lumen-react`
or `/server`, and Elements pages inline `createLumenThemeScript` from `@santi020k/lumen-core`. It
applies the saved theme or the system preference, follows the system until the visitor chooses, maps
legacy saved values with `aliases`, keeps `theme-color` in step, and themes pages during Astro view
transitions. `ThemeToggle`, `useThemeToggle` and `lumen-theme-toggle` take a `system` option that
forgets the saved choice when the visitor picks the system theme, and `ui:theme-change` reports those
changes with `followsSystem: true`.
