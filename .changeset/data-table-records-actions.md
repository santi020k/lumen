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

**Breaking (React):** `DataTable` with `selectable` now renders and owns its checkbox column instead
of relying on the Astro runtime. It no longer dispatches the `ui:data-table-selection-change` DOM
event, and it ignores selection seeded through row `aria-selected` or `data-state` attributes.
Migrate by passing `selectedRowIds` with `onSelectedRowIdsChange` for controlled selection, or
`defaultSelectedRowIds` for an initial selection:

```tsx
// Before: DOM event listener and seeded row attributes
<DataTable selectable rows={rows} ref={node => node?.addEventListener('ui:data-table-selection-change', onChange)} />
// After: React state
<DataTable selectable rows={rows} selectedRowIds={ids} onSelectedRowIdsChange={setIds} />
```

Selected record rows in every adapter now expose `data-state="selected"` only. `aria-selected` is no
longer written on rows, because it is invalid inside a static `role="table"`; the Astro and Elements
runtimes still read an authored `aria-selected="true"` as an initial selection and then remove it.
The Astro and Elements row checkboxes are named after the record ("Select row: Invoice 1043") when
the row has `data-ui-datatable-row-label`, which Astro `DataTable` now renders from the first column.

React `multiSort` needs `sorting` or `defaultSorting`; a controlled `sort` holds one criterion, so
Shift additions collapse back to the primary column.
