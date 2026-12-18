---
"@santi020k/lumen": major
"@santi020k/lumen-mcp": major
---

Retire the Lumen 5 migration. `lumen migrate` runs no migration in Lumen 7 and names the CLI that
still ships the one requested: `npx @santi020k/lumen@6 migrate v5`, or `npx @santi020k/lumen@5` for
v2 to v4. `migrateLumenVersion`, `formatLumenVersionMigration` and their types, the `--dependencies`
option and the bundled v5 contract are removed, and 5.x `rollout` and `audit-consumer` targets point
to the Lumen 6 CLI. `lumen audit-consumer --version 7.0.0` reports the moved phone imports, plus the
Lumen 6 behavior reviews for consumers still below Lumen 6. The MCP `lumen_get_migration` tool serves
the `6.0.0` and `7.0.0` contracts and defaults to `7.0.0`.
