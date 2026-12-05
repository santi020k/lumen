---
"@santi020k/lumen-react-native": patch
---

Hide the browser's focus ring on react-native-web when Lumen's own ring is not visible. Chrome kept
`outline-style: auto` under `:focus-visible` and drew its ring even at zero outline width, so overlay
close buttons, list rows and links could show a stray browser ring after a pointer or programmatic focus.
