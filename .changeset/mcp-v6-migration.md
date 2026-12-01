---
"@santi020k/lumen-mcp": major
---

`lumen_get_migration` now serves the Lumen 6 contract by default and accepts `targetVersion` `"5.0.0"`
or `"6.0.0"`. The retired `"4.0.0"` target is rejected as invalid input; run
`npx @santi020k/lumen@5 migrate v4` for projects older than Lumen 5. The bundled snapshot replaces the
`migration` field with `migrationV6`, and the release manifest drops the always-empty
`migration.deprecatedExports` field.
