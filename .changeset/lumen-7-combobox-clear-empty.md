---
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
---

`Combobox` gets the clear button and no-match message React has. Astro takes `clearLabel`, which
adds an in-field clear button while an editable field has text, and `emptyMessage`, which replaces
the list with a polite status while a typed query matches no option. The core controller behind
Astro and Elements reads an authored `[data-ui-combobox-clear]` button and a
`[data-ui-combobox-empty]` status that carries the message in `data-message`; the button empties
the text, or the choice in select mode, and returns focus to the input.
