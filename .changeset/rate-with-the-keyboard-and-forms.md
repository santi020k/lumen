---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Make `Rating` a working form control. Astro and React ratings now react to clicks, and every rating is one radio group with arrow keys, `Home` and `End`. Set `name` to submit the score, and `starLabel` to translate the stars. An empty `lumen-rating` draws its own stars.

In React, `value` now controls the score. Pass `defaultValue` for an initial score, or `onValueChange` to update `value`. In Astro, a rating people can change needs `UIPrimitives`. A read-only rating is exposed as an image named after its score, such as "4 out of 5".
