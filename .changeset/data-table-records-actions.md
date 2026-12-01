---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Extend DataTable for operational records. Astro renders expandable detail rows from `detailsKey`,
and Astro and Elements enhance authored `data-ui-datatable-expand` disclosures. Their detail rows
stay visible without JavaScript and move with their record during sorting. React adds a selection
column, ordered multi-column sorting and `getRowLabel` for record-named controls. Astro
`layout="records"` and `<lumen-data-table layout="records">` now apply the responsive record layout.
The docs show a row actions pattern built on DropdownMenu.

React DataTable with `selectable` now renders its own checkbox column instead of relying on the Astro runtime.
