---
"@santi020k/lumen-core": major
"@santi020k/lumen-react-native": major
"@santi020k/lumen-icons-brand": major
---

Remove legacy icon name aliases. The runtime icon registry no longer resolves former Lucide names such as `alert-triangle`, `triangle-alert`, `trash-2`, `home`, or `bold`; use the canonical Lucide names (`triangle-exclamation-point`, `trash`, `house`, `letter-b`). The native icon catalog drops its 48 legacy interface names and `brand:x`, so React Native no longer exports their `Lumen*IconGraphic` components (for example `LumenArchiveRestoreIconGraphic` and `LumenTrash2IconGraphic`) and `lumenIconNames` lists only canonical names. `@santi020k/lumen-icons-brand` no longer registers `brand:x`; use `brand:x-twitter`.
