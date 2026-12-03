---
"@santi020k/lumen-react": patch
"@santi020k/lumen": patch
---

`useThemeToggle` no longer writes a theme when it mounts. It reads the theme from the document
root, so a page that sets `data-theme="dark"` or a custom theme keeps it, and it follows changes
other toggles make. On mount it only restores a choice saved by an earlier toggle. Server rendering
reports `defaultTheme`, so hydration matches, and the reveal overlay now starts from the page's own
background instead of fixed santi020k colors. The React docs shell starter marks its theme toggle
with `aria-pressed`.
