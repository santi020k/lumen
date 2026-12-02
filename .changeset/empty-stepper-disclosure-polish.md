---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Refine empty states, steppers, disclosures, resizable handles, and input group addons.

- Empty gives its first heading a semibold title and the following paragraph a muted hint, with a
  slightly stronger dashed border.
- Completed Stepper steps fill with the brand and show a check. The numeral stays available to
  assistive technology, and progress uses one accent.
- Accordion and Collapsible indicators stay neutral on hover and when open. The
  `--ui-disclosure-*` properties still override them.
- Resizable handles are a hairline with a 0.75rem hit area, plus a grip on hover, focus, and drag.
- InputGroup text addons are muted segments separated from the field by a hairline.
