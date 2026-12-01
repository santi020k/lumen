---
"@santi020k/lumen": major
---

Retire `lumen migrate v4`. Like `v2` and `v3`, it now points to the Lumen 5 CLI
(`npx @santi020k/lumen@5 migrate v4 --dry-run`). The v4 source rewrites, the `.lumen/migrations-v4.json`
ledger, and the bundled `v4-migration.json` contract are removed, and `LumenMigrationVersion` is now
`'v5'` only. `lumen migrate v5` is unchanged. Consumer upgrade audits now link the v3-to-v4, v4-to-v5,
and v5-to-v6 guides.

`lumen doctor` drops the Lumen 1.0 `removed-surface-glass` and `removed-datatable-event` rules and the
Lumen 2.1 `removed-root-export` rule. It adds `removed-core-export` errors for the deprecated core aliases
(`lumenColors`, `lumenDarkColors`, `lumenChart`, `lumenDarkChart`, `lumenDateLocales`, `LumenDateLocale`,
`resolveLumenDateLocale`, and `exportThemeFigmaVariables`) and `removed-icon-name` advisories for Lucide
alias icon names that Lumen 6 no longer resolves, each with its canonical replacement.

Fix selective style checks for Lumen 6 adapters: doctor now treats every adapter from Lumen 5 onward as
selective delivery instead of skipping 6.x installs as unknown. Setup guidance no longer names v5 as the
current version.
