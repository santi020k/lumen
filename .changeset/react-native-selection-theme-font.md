---
"@santi020k/lumen-react-native": patch
---

`LumenSegmentedControl` and `LumenRadioGroup` now render their group label, option labels, and option
descriptions in the theme font. Before, these labels used the platform's default font even when the
rest of the screen used Inter or a named theme's family.
