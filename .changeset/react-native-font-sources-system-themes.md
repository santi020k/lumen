---
"@santi020k/lumen-react-native": patch
---

Let `lumenThemeFontSources` accept every named theme. It typed its input as only the `typography` key,
so TypeScript rejected Clay, Field, Paper and santi020k, which keep the system font and declare no
typography. It now takes whole or partial theme definitions; themes without bundled typography still
contribute no fonts.
