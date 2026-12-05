---
"@santi020k/lumen": patch
---

Make the whole watchOS toggle row respond to touch. Outside a `List`, the native watch switch
responded only on its small track, so taps on the label, and VoiceOver presses at the row's center,
did nothing. Disabled toggles still ignore these taps. On watchOS 10 and later, value-stepper
buttons announce the new formatted value after they change it, so VoiceOver users hear the result
without leaving the focused button.
