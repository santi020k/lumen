---
"@santi020k/lumen": patch
---

Stop the Compose `LumenToggle` from reading its visible label twice. The row now sets its label as
a content description only when `showLabel` is `false`; a visible label and description name the
row through their merged text, so TalkBack reads each once.
