---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen": patch
---

Align React Native control accessibility and loading parity:

- `LumenSpinner` adds `decorative`, defaults to `"Loading"`, and inherits `LumenControlContentContext`; `LumenButton` renders its loading spinner with `decorative`.
- `LumenIconButton` (and `LumenStaticIconButton`) adds `loading` (`busy: true`, `disabled: true`, decorative `LumenSpinner`) and applies `signalTheme` offset borders and shadows.
- `LumenRadioGroup` and `LumenSegmentedControl` wire `useLumenRadioKeyboard` arrow/Home/End/Space navigation, use one web tab stop per group, preserve modified keys, guard disabled presses, and expose per-option labels and hints on `LumenRadioGroup`.
- `LumenTextarea` inherits `LumenFieldGroup` validation, description, `aria-describedby`, and `aria-required` context without duplicating inline error messages.
