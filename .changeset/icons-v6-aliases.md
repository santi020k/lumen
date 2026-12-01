---
"@santi020k/lumen-react-native": major
"@santi020k/lumen-icons-brand": major
---

Remove legacy icon name aliases. The native icon catalog drops its 48 legacy interface names and
`brand:x`, so React Native no longer exports their `Lumen*IconGraphic` components (for example
`LumenArchiveRestoreIconGraphic` and `LumenTrash2IconGraphic`) and `lumenIconNames` lists only
canonical names. `@santi020k/lumen-icons-brand` no longer registers `brand:x`; use `brand:x-twitter`.
See `docs/migrating-v5-to-v6.md` for the full rename table.
