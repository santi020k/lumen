---
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

`Combobox` has a select mode for searchable choices that submit an option's value. With
`mode="select"` (or, in Elements and the core controller, a hidden `input[data-ui-combobox-value]`),
the field shows the chosen option's label, a hidden input submits its value under `name`, typed text
reverts when the list closes, and emptying the text clears the choice. React adds `onValueChange`,
and core exports `resolveLumenComboboxMode`, `lumenComboboxModes` and `lumenComboboxValueSelector`.
