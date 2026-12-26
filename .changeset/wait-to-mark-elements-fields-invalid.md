---
"@santi020k/lumen": patch
"@santi020k/lumen-elements": patch
---

Stop marking untouched Elements fields as invalid. `lumen-input`, `lumen-textarea`, `lumen-search-field` and `lumen-native-select` now set `aria-invalid` only once someone leaves an edited field or a check fails, not when an empty required field loads.

An `aria-invalid` the page sets on one of these elements, such as after a server error, now stays and reaches the native control, so screen readers announce it.
