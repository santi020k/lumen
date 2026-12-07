---
'@santi020k/lumen': patch
'@santi020k/lumen-core': patch
'@santi020k/lumen-astro': patch
'@santi020k/lumen-react': patch
'@santi020k/lumen-elements': patch
'@santi020k/lumen-mcp': patch
---

Keep pressed controls under the pointer while a reveal enters. `ScrollReveal`, `RevealGroup`, and `SplitText` finished their entrance whenever focus entered them, so a mouse press that focused a link or button moved it between the press and the release and the click was lost. Keyboard focus still finishes the entrance at once; a pointer press now keeps the entrance running and leaves the reveal shown. `MotionGroup` likewise no longer finishes an entering item on a press. `Parallax` now drops its `zoom` under `prefers-reduced-motion: reduce` and inside `data-ui-motion="reduce"`, so resting media shows whole instead of cropped.
