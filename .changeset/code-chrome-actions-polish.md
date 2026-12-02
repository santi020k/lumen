---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Simplify code block chrome and compact actions.

- Default Code block headers share the code surface. The filename comes first, the language
  follows as a quiet uppercase label, and copy is a compact ghost icon button. Window dots are
  opt-in through `--ui-code-dots-display`. The editorial appearance keeps its own header.
- Buttons inside a ButtonGroup nest their corner radius inside the tray's.
- SwipeCard toned actions are soft tonal buttons, and the neutral action stays an outline button.
  The first heading and paragraph in its content get title and body styles.
