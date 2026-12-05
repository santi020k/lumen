---
"@santi020k/lumen": minor
---

Add optional `onLabel` and `offLabel` to the Compose `LumenToggle` and Wear OS `LumenWearToggle`.
When both are set, the toggle exposes the localized label for its current state, and TalkBack
announces each change while the row keeps focus. Without them, TalkBack reads its own on/off wording
on focus but says nothing when the switch changes, as before. Both parameters default to `null`
and come after the existing ones, so current calls keep compiling.
