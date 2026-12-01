---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Unify form states.

- Invalid inputs, textareas, selects, OTP inputs, input groups, and phone inputs share one
  treatment: a danger border at rest and the danger focus outline (or ring, for phone input) only
  on focus. Phone input error text uses the shared field error color.
- Read-only fields keep a solid border on the muted fill instead of a dashed outline, and disabled
  or read-only textareas no longer show a resize grip.
- ErrorSummary is a flat danger-tinted panel with a leading alert icon. Its links are medium-weight
  underlined text without an indent.
- Labels that lead with a checkbox lay out as a row with a 0.5rem gap, aligned to the first line.
- ColorPicker's swatch fills the control without the browser's inner padding.
