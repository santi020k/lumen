---
"@santi020k/lumen": patch
---

Stop Compose rows from reading their words twice in TalkBack. `LumenCheckbox`, `LumenCheckboxCard`
and `LumenRadioCardGroup` cards are now named by their visible label and description only. Agenda
rows, `LumenStat` and `LumenTree` rows keep their fuller spoken name, which adds the day, time,
trend or level, and no longer also expose the visible text it repeats.
