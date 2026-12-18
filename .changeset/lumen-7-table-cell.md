---
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-react": minor
---

Write `Table` cells with `TableCell` instead of `ui-table__cell--*` classes. It renders a `td`, or a
`th` with `header`, and its `record` (`title`, `trailing`, `actions`, `meta` or `wide`),
`secondary`, `numeric` and `label` props write the records and condensed layout classes, the
`data-numeric` marker and the records label. Column headers keep only `title` and `secondary`, and
header cells get `scope="col"` unless you pass one. Core adds `resolveLumenTableCellClasses` for
adapters that write native cells.
