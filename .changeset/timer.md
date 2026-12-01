---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `Timer` for live countdowns and elapsed time. Set `to` for a countdown or `mode="elapsed"` with
`from`, using an ISO 8601 date-time with an offset or epoch milliseconds. Choose the `units` shown and
a `clock` (`01:02:03`) or localized `units` (`1h 2m 3s`) format. It renders a `<time>` with an ISO
duration and `role="timer"`, never announces each tick, and can announce once per minute or only at
completion. A countdown stops at zero, sets `data-state="complete"`, and fires `ui:timer-complete` or
`onComplete` once. Ticks follow the clock without drift and pause while the tab is hidden. Invalid
dates show `--:--` instead of throwing. Pure helpers such as `parseLumenTimerInstant` and
`formatLumenTimerIsoDuration` are exported from core.
