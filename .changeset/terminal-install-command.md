---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `Terminal` and `InstallCommand` for developer sites. `Terminal` shows commands, output, and
comments in a dark terminal window from a `lines` array or your own children, with optional
`copy` that copies only the commands. `InstallCommand` shows one command with a copy button and
scrolls long commands without hiding the button. In both, the prompt is decorative: screen readers
skip it, selection leaves it out, and it is never copied. Use `CodeTabs` when the command differs
per package manager.
