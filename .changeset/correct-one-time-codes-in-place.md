---
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react": patch
---

Correct a full `InputOTP` code by clicking a digit or typing over it. In Safari, clicking a digit while the field has focus did nothing before. The caret stays in place when an invalid character is removed, keyboard shortcuts and text selection work, a paste without usable characters keeps the code, and the segments follow later changes to `disabled` and `aria-invalid`.
