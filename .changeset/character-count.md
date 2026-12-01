---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `CharacterCount` to show the characters left for an input or textarea. Pair it with
`controlId` (Elements: `for`) or let it find the control of the enclosing `Field`; it adds itself
to the control's `aria-describedby`. It counts grapheme clusters with `Intl.Segmenter` (code points
otherwise), localizes `{count}` templates with `Intl.PluralRules`, and sets `data-state` to
`within`, `near`, or `over`. A polite live region announces only when typing crosses `announceAt`
thresholds (default 20, 10, and 0 left), goes over the limit, or returns within it, and stays silent
during IME composition. It never truncates input: validate the limit in the form with the exported
`countLumenCharacters`.
