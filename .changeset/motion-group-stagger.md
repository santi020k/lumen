---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Let `MotionGroup` stagger entering items, shaped by santi020k.com's search list.

- `stagger` (milliseconds, clamped to 1000) lets entering items rise one after another in document
  order; items already showing never replay an entrance. The default of 0 keeps today's behavior.
- `maxDelay` (Elements `max-delay`, clamped to 2000) caps how long any entering item waits and
  defaults to eight staggers, so a long list enters together after that point instead of trailing.
  Waiting items hold their hidden first frame, and focusing or pressing one shows it at once.
- Running entrances no longer count as an interruption: the next update commits them and animates
  its own changes, where before it skipped animation while any entrance was still running.
- Core exports `resolveLumenMotionGroupStagger`, and `LumenMotionGroupOptions` gains `stagger` and
  `maxDelay`.
