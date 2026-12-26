# Data components

<!-- cspell:words usize -->

Stats, meters, ratings, timelines, timers, description lists, tables, trees, long lists,
dashboards, the theme builder, the world map, and the AI surfaces. The components render the same
markup as `@santi020k/lumen-react` (checked by `tests/parity_data.rs` and
`tests/data_behavior.rs`), so Lumen's stylesheet styles them. Every first example below compiles
as a test and appears on the Lumen documentation site.

Lumen's web runtime enhances some of these components after the page loads. Dioxus has no such
runtime, so the interactions run in Rust: sorting, selection, tree navigation, reordering,
windowing, zoom, and pan. Dioxus Native (Blitz) delivers click, mouse, keyboard, and input events,
but no pointer, scroll, wheel, resize, focus-moving, or mounted events. The renderer notes say how
each component handles that.

## Stat

A single metric: a label, a prominent value, and optional icon, trend, and description. Use
`label` and `value` for the short form, or compose `StatIcon`, `StatLabel`, `StatValue`,
`StatTrend`, and `StatDescription`.

| Prop      | Type             | Default   | Description                                                        |
| --------- | ---------------- | --------- | ------------------------------------------------------------------ |
| `r#as`    | `StatAs`         | `Div`     | `Div`, `Article`, or `Section` root                                |
| `label`   | `Option<String>` | `None`    | Shorthand label                                                    |
| `value`   | `Option<String>` | `None`    | Shorthand value                                                    |
| `variant` | `StatVariant`    | `Default` | `Default`, `Accent`, `Bare`, or `Glass`                            |
| `tone`    | `StatTone`       | `Default` | Colors the value and icon: `Success`, `Warning`, `Danger`, `Brand` |

```rust
rsx! {
    Stat { r#as: StatAs::Article, tone: StatTone::Success,
        StatLabel { "Revenue" }
        StatValue { "$12,400" }
        StatTrend { tone: StatTrendTone::Success, "+8%" }
    }
}
```

Renderer notes: identical on every renderer.

## StatLabel

The label of a composed `Stat`. Takes `r#as`, `class`, and global attributes.

```rust
rsx! {
    Stat {
        StatLabel { "Active users" }
        StatValue { "1,204" }
    }
}
```

Renderer notes: identical on every renderer.

## StatValue

The prominent value of a composed `Stat`. Takes `r#as`, `class`, and global attributes.

```rust
rsx! {
    Stat {
        StatLabel { "Uptime" }
        StatValue { "99.98%" }
    }
}
```

Renderer notes: identical on every renderer.

## StatDescription

Supporting context under a `StatValue`. Takes `r#as`, `class`, and global attributes.

```rust
rsx! {
    Stat {
        StatLabel { "Churn" }
        StatValue { "1.2%" }
        StatDescription { "Down from 1.9% last quarter" }
    }
}
```

Renderer notes: identical on every renderer.

## StatIcon

The icon region of a composed `Stat`, colored by the stat's tone.

```rust
rsx! {
    Stat { tone: StatTone::Brand,
        StatIcon { Icon { icon: &icons::lucide::USERS } }
        StatLabel { "Seats" }
        StatValue { "42" }
    }
}
```

Renderer notes: identical on every renderer.

## StatTrend

A metric delta with a semantic tone.

| Prop   | Type            | Default   | Description                                  |
| ------ | --------------- | --------- | -------------------------------------------- |
| `tone` | `StatTrendTone` | `Neutral` | `Neutral`, `Success`, `Warning`, or `Danger` |

```rust
rsx! {
    StatTrend { tone: StatTrendTone::Danger, "-3%" }
}
```

Renderer notes: identical on every renderer.

## StatGroup

A responsive row of stats that wraps on narrow widths, as a named `group`.

| Prop       | Type   | Default | Description                                         |
| ---------- | ------ | ------- | --------------------------------------------------- |
| `dividers` | `bool` | `false` | Joins the stats into one framed strip with dividers |

```rust
rsx! {
    StatGroup { aria_label: "Usage", dividers: true,
        Stat { label: "Seats", value: "12" }
        Stat { label: "Projects", value: "38" }
    }
}
```

Renderer notes: identical on every renderer.

## Meter

A native `<meter>` for a measurement in a known range, with optional quota segments.

| Prop             | Type             | Default     | Description                                     |
| ---------------- | ---------------- | ----------- | ----------------------------------------------- |
| `value`          | `f64`            | `0`         | Current value                                   |
| `min` / `max`    | `Option<f64>`    | `0` / `100` | Range, clamped like the native element          |
| `segments`       | `Option<u32>`    | `None`      | 2 to 24 slots, such as `5` for "3 of 5 seats"   |
| `value_label`    | `Option<String>` | `None`      | Value text with `{value}`, `{min}`, and `{max}` |
| `aria_valuetext` | `Option<String>` | `None`      | Explicit value text; wins over the computed one |

```rust
rsx! {
    Meter { aria_label: "Seats", max: 5.0, min: 0.0, segments: 5, value: 3.0 }
}
```

Renderer notes: the value text formats numbers in English, like `Intl.NumberFormat("en")`.
Lumen's CSS draws the segments; Blitz renders `<meter>` with the same CSS, but the native
fallback bar of other renderers can differ.

## Rating

A row of stars that works as one radio group: a click or an arrow key selects a star.

| Prop              | Type                | Default                    | Description                                        |
| ----------------- | ------------------- | -------------------------- | -------------------------------------------------- |
| `value`           | `Option<f64>`       | `None`                     | Controlled rating                                  |
| `default_value`   | `f64`               | `0`                        | Initial rating when uncontrolled                   |
| `max`             | `u32`               | `5`                        | Number of stars                                    |
| `name`            | `Option<String>`    | `None`                     | Submits the score with a form                      |
| `readonly`        | `bool`              | `false`                    | Shows the score as an image that nobody can change |
| `star_label`      | `String`            | `Rate {star} out of {max}` | Accessible name of each star                       |
| `on_value_change` | `EventHandler<f64>` |                            | Called with the picked star                        |

```rust
let mut rating = use_signal(|| 3.0);

rsx! {
    Rating {
        aria_label: "Your rating",
        value: rating(),
        on_value_change: move |next| rating.set(next),
    }
}
```

Renderer notes: the horizontal arrow keys follow a `dir: "rtl"` attribute on the rating, because
Dioxus can't read an inherited direction. A form reset does not restore `default_value`; reset through
the controlled `value` prop.

## Timeline

An ordered list of events. Compose it with `TimelineItem`, whose `dot` holds the marker content.

```rust
rsx! {
    Timeline {
        TimelineItem { dot: rsx! { "1" }, "Account created" }
        TimelineItem { "First deploy" }
    }
}
```

Renderer notes: identical on every renderer.

## Timer

A live countdown or elapsed time that ticks each second without announcing every tick.

| Prop          | Type               | Default      | Description                                                |
| ------------- | ------------------ | ------------ | ---------------------------------------------------------- |
| `mode`        | `TimerMode`        | `Countdown`  | `Countdown` or `Elapsed`                                   |
| `to` / `from` | `TimerInstant`     | none         | ISO 8601 text with `Z` or an offset, or epoch milliseconds |
| `format`      | `TimerFormat`      | `Clock`      | `Clock` (`01:02:03`) or `Units` (`1h 2m 3s`)               |
| `announce`    | `TimerAnnounce`    | `Off`        | `Minute` or `Complete` polite announcements                |
| `units`       | `Vec<TimerUnit>`   | all          | Displayed units, largest first                             |
| `now`         | `Option<i64>`      | system clock | Clock of the first render, for server rendering and tests  |
| `on_complete` | `EventHandler<()>` |              | Called once when a running countdown reaches zero          |

```rust
rsx! {
    Timer { announce: TimerAnnounce::Complete, to: "2030-01-01T00:00:00Z" }
}
```

Renderer notes: ticks use `lumen_dioxus::time::sleep` on every renderer. Text is English.
Offset-less date-times are rejected (the `--:--` placeholder shows) because they mean different
instants on different machines. On the web the first render has no synchronous clock, so it
shows the placeholder until `Date.now()` arrives unless `now` is set. Deviation from
lumen-react: the root carries `data-ui-owner="dioxus"`.

## Descriptions

A key-value description list laid out in columns, from plain `items` or composed rows.

| Prop      | Type                    | Default | Description                    |
| --------- | ----------------------- | ------- | ------------------------------ |
| `columns` | `u32`                   | `1`     | Number of columns              |
| `items`   | `Vec<DescriptionsItem>` | `[]`    | Plain-text rows rendered first |

```rust
rsx! {
    Descriptions {
        columns: 2,
        items: vec![DescriptionsItem::new("Plan", "Pro"), DescriptionsItem::new("Seats", "12")],
    }
}
```

Renderer notes: identical on every renderer.

## DescriptionItem

One rich row of `Descriptions`: a `DescriptionTerm` and its `DescriptionDetail`s.

```rust
rsx! {
    Descriptions {
        DescriptionItem {
            DescriptionTerm { "Owner" }
            DescriptionDetail { Badge { "Admin" } }
        }
    }
}
```

Renderer notes: identical on every renderer.

## DescriptionTerm

The term (`dt`) of a `DescriptionItem`.

```rust
rsx! {
    Descriptions {
        DescriptionItem {
            DescriptionTerm { "Region" }
            DescriptionDetail { "eu-west-1" }
        }
    }
}
```

Renderer notes: identical on every renderer.

## DescriptionDetail

The detail (`dd`) of a `DescriptionItem`.

```rust
rsx! {
    Descriptions {
        DescriptionItem {
            DescriptionTerm { "Created" }
            DescriptionDetail { "2 December 2026" }
        }
    }
}
```

Renderer notes: identical on every renderer.

## Table

Styles a native `table` for records and comparisons. Add `"data-numeric": "true"` to matching
native `th` and `td` children for end-aligned tabular figures, independent of sorting. Alignment
follows the writing direction; the narrow records layout retains start alignment.

| Prop                  | Type             | Default  | Description                                                                          |
| --------------------- | ---------------- | -------- | ------------------------------------------------------------------------------------ |
| `layout`              | `TableLayout`    | `Scroll` | `Records` stacks rows into cards and `Condensed` hides secondary columns below 48rem |
| `sticky_header`       | `Option<bool>`   | `None`   | Keeps the header row visible; `None` follows a surrounding `DataTableView`           |
| `sticky_first_column` | `bool`           | `false`  | Keeps the first column visible while scrolling                                       |
| `scroll_cue`          | `TableScrollCue` | `Off`    | `true` or a label shows a hint while a `Scroll` or `Condensed` table overflows       |
| `glass`               | `Glass`          | `Off`    | Glass intensity                                                                      |

The narrow width is the table's own width, not the viewport's. Cap a sticky header's scroll
height with the `--ui-table-max-height` custom property (default `32rem`) in `style`. With
`scroll_cue` or `sticky_header`, the frame scrolls, so it becomes a focusable `region` named
`Table` unless you pass `aria_label` or `aria_labelledby`; your own `role` and `tabindex` win too.

```rust
rsx! {
    Table { scroll_cue: true,
        table {
            thead { tr { th { scope: "col", "Plan" } th { scope: "col", "Price" } } }
            tbody { tr { td { "Pro" } td { "$24" } } }
        }
    }
}
```

Mark cells for the stacked record cards with `TableRecordSlot::cell_class()`: `Title` for the
card heading, `Trailing` for a value at its end, `Actions` for row actions, `Meta` for a muted
line under the title, and `Wide` for a full-width line. Add `ui-table__cell--secondary` to the
`th` and `td` of a column that hides while narrow, and repeat its value in the title cell as
`span { class: "ui-table__meta ui-table__narrow", "…" }`.

Renderer notes: in records layout give each `td` a `span { class: "ui-table__label",
aria_hidden: "true" }` with its column name. The scroll cue measures the frame on mount and
resize. Browsers and webviews also follow content changes from child components, including
replacement tables. Renderers that do not report element sizes keep the cue hidden.

## DataTable

Dense tabular data with sortable headers (optionally multi-sort), row selection, expandable
record details, loading and empty rows, and records or condensed layouts. Cells carry display
text and an optional sort value. In a number column, cells that do not parse as numbers sort
after every number in both directions. Without multi-sort, a header cycles ascending,
descending, then the original order.

With columns, `loading` puts `aria-busy` on the generated table. The adjacent status announces
`loading_label` outside that busy region. With authored children, the wrapper remains the busy
element.

On web and webviews, a client sort glides up to 100 visible records into their new order.
Expanded details follow their record and count toward the limit only once. A controlled table
waits for `sorting` to change. Manual sorts, larger tables, reduced motion and Dioxus Native
show the new order immediately.

| Prop                                            | Type                              | Default        | Description                                              |
| ----------------------------------------------- | --------------------------------- | -------------- | -------------------------------------------------------- |
| `columns`                                       | `Vec<DataTableColumn>`            | `[]`           | Unique keys; invalid columns render the children instead |
| `rows`                                          | `Vec<DataTableRow>`               | `[]`           | Records with unique ids                                  |
| `sorting` / `default_sorting`                   | `Vec<DataTableSort>`              | `[]`           | Criteria in priority order                               |
| `default_sort`                                  | `Option<DataTableSort>`           | `None`         | Single initial criterion                                 |
| `on_sorting_change` / `on_sort_change`          | `EventHandler`                    |                | Criteria, or the primary criterion                       |
| `sort_mode`                                     | `DataTableSortMode`               | `Client`       | `Manual` leaves sorting to the application               |
| `multi_sort`                                    | `bool`                            | `false`        | Shift+click or Shift+Enter adds a criterion              |
| `selectable`                                    | `bool`                            | `false`        | Leading checkbox column                                  |
| `selected_row_ids` / `default_selected_row_ids` | `Vec<String>`                     | `[]`           | Selection                                                |
| `render_details`                                | `Callback<DataTableRow, Element>` |                | Expandable details row                                   |
| `layout`                                        | `TableLayout`                     | `Scroll`       | `Records` or `Condensed` below 48rem of table width      |
| `sticky_header`                                 | `Option<bool>`                    | `None`         | Sticky header row; `true` inside a `DataTableView`       |
| `loading`                                       | `bool`                            | `false`        | Busy state; placeholder rows while there are no rows     |
| `loading_label`                                 | `Option<String>`                  | `Loading rows` | Announced status while loading                           |
| `loading_rows`                                  | `usize`                           | `3`            | Placeholder rows, up to 100                              |
| `empty`                                         | `Option<Element>`                 | `No records`   | Content of the row shown without rows                    |

`DataTableColumn::new("amount", "Amount").numeric(true)` enables numeric presentation without
sorting. By default the presentation follows `DataTableSortType::Number`; `.numeric(false)`
opts out without changing numeric comparison. Numeric markers render on each header and cell,
including when selection or expandable details are enabled.

`.record(TableRecordSlot::Trailing)` places a column in the stacked record card (`Title`,
`Trailing`, `Actions`, `Meta`, or `Wide`). Only the first `Title` column is the title; without
one, the first non-secondary column without a slot becomes the title, and a title column is never
hidden. `.wide()` stays an alias of `.record(TableRecordSlot::Wide)`. A `.secondary()` column
hides while a records or condensed table is narrow, and the title cell repeats its non-empty value
on a muted line; without a title column nothing repeats it, so it stays visible. The expand
toggle of `render_details` sits in the title cell, else in the first non-secondary column. A
sticky-header root becomes a focusable `region` named `Table`, like `Table`. Placeholder and empty
rows are never selectable, sortable, or counted.

`DataTableSortControls` offers the same sort as a select and a direction button for toolbars.

```rust
let columns = vec![
    DataTableColumn::new("name", "Name").sortable_text(),
    DataTableColumn::new("email", "Email").secondary(),
    DataTableColumn::new("seats", "Seats").sortable(DataTableSortType::Number).record(TableRecordSlot::Trailing),
];
let rows = vec![
    DataTableRow::new("ada").cell("name", "Ada").cell("email", "ada@example.com").cell("seats", 12),
    DataTableRow::new("grace").cell("name", "Grace").cell("email", "grace@example.com").cell("seats", DataTableCell::new("1,200").with_sort_value("1200")),
];

rsx! {
    DataTable { aria_label: "Members", columns, layout: TableLayout::Records, rows, selectable: true, default_sort: DataTableSort::descending("seats") }
}
```

`DataTableView` adds search, exact-match filters, column visibility, density, sorting, and
pagination around a table you render from its `render` callback, in client or server mode. A
`Table` or `DataTable` it renders keeps its header row visible unless it sets
`sticky_header: false`, and compact density reaches it through `data-ui-density="compact"`:

```rust
let rows = vec![DataTableRow::new("ada").cell("name", "Ada")];

rsx! {
    DataTableView {
        columns: vec![DataTableViewColumn::new("name", "Name").sortable()],
        label: "Members",
        render: move |view: DataTableViewResult| rsx! {
            ul { for row in view.rows { li { "{row.text(\"name\")}" } } }
        },
        rows,
    }
}
```

`DataTableSavedViews` applies, saves, updates, removes, and resets named view states through
application callbacks, and `DataTableLayoutControls` edits column widths, order, and pins in a
`DataTableLayoutState`; apply `data_table_layout_column_keys` and `data_table_layout_style` to
the headers and cells.

Renderer notes: selection checkboxes are lumen-dioxus `Checkbox`es (`<button role="checkbox">`)
instead of native inputs, so they render on Dioxus Native. Text sorting approximates
`localeCompare` with numeric, case-insensitive ordering. Not ported from lumen-react: range
filters and the view's selection toolbar, and `DataTableView` does not wire the layout controls
in for you. Selects respond to `input` events, which Blitz reports, but Blitz has no native select
popup yet.

## Tree

Hierarchical items such as files or navigation. Pass `nodes` for rendering and the WAI-ARIA
tree keyboard, or write `treeitem` and `group` markup as children. In written markup, the stylesheet
hides a `group` placed right after or inside a `treeitem` whose `aria_expanded` is `"false"`.

| Prop                               | Type             | Default | Description                     |
| ---------------------------------- | ---------------- | ------- | ------------------------------- |
| `nodes`                            | `Vec<TreeNode>`  | `[]`    | Data items                      |
| `expanded` / `default_expanded`    | `Vec<String>`    | `[]`    | Open branch ids                 |
| `selected` / `default_selected`    | `Option<String>` | `None`  | Selected id                     |
| `on_select` / `on_expanded_change` | `EventHandler`   |         | Selection and expansion changes |
| `glass`                            | `Glass`          | `Off`   | Glass intensity                 |

```rust
let nodes = vec![
    TreeNode::new("src", "src").with_children(vec![TreeNode::new("lib", "lib.rs")]),
    TreeNode::new("readme", "README.md"),
];

rsx! {
    Tree { aria_label: "Files", default_expanded: vec!["src".to_string()], nodes }
}
```

Keys: Up and Down move (looping like the Lumen web runtime), Home and End jump, Right opens a
branch or enters it, Left closes it or moves to the parent, Enter, Space, and click select and
toggle, and a letter jumps to the next matching label.

Renderer notes: Dioxus Native cannot move DOM focus, so the keys move the roving tab stop and act
on it while the first focused item keeps the visible focus ring.

## TreeGrid

Hierarchical rows with grid columns. Pass `columns` and `rows` for the data API, or write `row`
markup as children. Rows are the focus targets (row-focus mode) and follow the `Tree` keyboard.

```rust
let rows = vec![
    TreeGridRow::new("packages", ["packages", "—"]).with_children(vec![TreeGridRow::new("astro", ["astro", "Ready"])]),
];

rsx! {
    TreeGrid {
        aria_label: "Project status",
        columns: vec!["Package".to_string(), "Status".to_string()],
        default_expanded: vec!["packages".to_string()],
        rows,
    }
}
```

Renderer notes: as for `Tree`.

## VirtualList

A scrollable list that renders only the rows near the scroll offset.

| Prop              | Type                             | Default | Description                                           |
| ----------------- | -------------------------------- | ------- | ----------------------------------------------------- |
| `item_count`      | `Option<usize>`                  | `None`  | Number of rows; turns on data mode with `render_item` |
| `render_item`     | `Callback<usize, Element>`       |         | Renders a row                                         |
| `item_key`        | `Callback<usize, String>`        | index   | Stable row keys                                       |
| `item_size`       | `Option<f64>`                    | `44`    | Row height in pixels                                  |
| `overscan`        | `Option<usize>`                  | `4`     | Extra rows on each side                               |
| `windowing`       | `bool`                           | `true`  | `false` renders every row (fixed-height fallback)     |
| `on_range_change` | `EventHandler<VirtualListRange>` |         | Rendered range changes                                |

```rust
let names: Vec<String> = (1..=500).map(|n| format!("Record {n}")).collect();

rsx! {
    VirtualList {
        aria_label: "Records",
        item_count: names.len(),
        item_size: 40.0,
        render_item: move |index: usize| rsx! { span { "{names[index]}" } },
    }
}
```

Renderer notes: windowing follows `onscroll` data and the size from mount and resize events on the
web and desktop. Dioxus Native reports none of them; set `windowing: false` there. Rows keep the
focused row and its neighbors rendered. Without `item_count` the component renders the
lumen-react frame around its children and leaves every child in the tree.

## ReorderableList

A vertical list reordered by keyboard (Space or Enter on a handle to grab, arrows, Home, and End
to move, Space or Enter to drop, Escape to cancel), Move up and Move down buttons, or dragging a
handle, with polite announcements.

Changing item identities or order cancels an in-progress grab. Disabling the grabbed item also
cancels pending or active movement; changes to labels, descriptions, or another item's disabled
state preserve the grab. Delayed row measurements apply only to the drag that requested them.

| Prop                      | Type                                  | Default | Description                                 |
| ------------------------- | ------------------------------------- | ------- | ------------------------------------------- |
| `items` / `default_items` | `Vec<ReorderableListItem>`            | `[]`    | Items in display order                      |
| `label`                   | `Option<String>`                      | `None`  | Accessible name of the list                 |
| `labels`                  | `ReorderableListLabels`               | English | Copy with `{item}`, `{position}`, `{count}` |
| `move_buttons`            | `bool`                                | `false` | Shows Move up and Move down buttons         |
| `on_reorder`              | `EventHandler<ReorderableListDetail>` |         | Called after a committed move               |

```rust
rsx! {
    ReorderableList {
        default_items: vec![
            ReorderableListItem::new("draft", "Draft").with_description("Due today"),
            ReorderableListItem::new("review", "Review"),
        ],
        label: "Release steps",
        move_buttons: true,
    }
}
```

Renderer notes: like lumen-react, the first render is the no-script state with hidden controls;
they appear once mounted. Dragging uses mouse events, which every renderer reports, and reads
row positions from mounted data, so it works on the web and desktop; on Dioxus Native, and for
touch on the web, use the keyboard or the Move buttons. Deviation from lumen-react: the root
carries `data-ui-owner="dioxus"`.

## ChangeSummary

Compares current and proposed values with a visible changed state per field.

| Prop                           | Type                     | Default            | Description                 |
| ------------------------------ | ------------------------ | ------------------ | --------------------------- |
| `items`                        | `Vec<ChangeSummaryItem>` | `[]`               | Compared fields             |
| `label`                        | `String`                 | `Changes`          | Heading and accessible name |
| `summary`                      | `Option<String>`         | `None`             | Localized count text        |
| `before_label` / `after_label` | `String`                 | `Before` / `After` | Value labels                |

```rust
rsx! {
    ChangeSummary {
        items: vec![ChangeSummaryItem::new("plan", "Plan", "Free", "Pro", true)],
        summary: "1 field changed",
    }
}
```

Renderer notes: identical on every renderer.

## FilterBar

Groups application-owned filters, the active criteria as chips, and a result announcement.

| Prop                    | Type                   | Default | Description                                   |
| ----------------------- | ---------------------- | ------- | --------------------------------------------- |
| `filters`               | `Vec<FilterBarFilter>` | `[]`    | Active criteria                               |
| `on_remove_filter`      | `EventHandler<String>` |         | Makes chips remove buttons                    |
| `on_reset`              | `EventHandler<()>`     |         | Shows a reset button while filters are active |
| `result_label`          | `Option<String>`       | `None`  | Complete localized result message             |
| `pending`               | `bool`                 | `false` | Marks results as updating                     |
| `open` / `default_open` | `bool`                 | `true`  | Disclosure of the controls                    |

```rust
let mut filters = use_signal(|| vec![FilterBarFilter::new("status", "Status", "Open")]);

rsx! {
    FilterBar {
        filters: filters(),
        on_remove_filter: move |id: String| filters.write().retain(|filter| filter.id != id),
        result_label: "12 results",
        Input { aria_label: "Search", r#type: "search" }
    }
}
```

Renderer notes: the summary toggles the disclosure in Rust, because Blitz does not toggle
`details` itself.

## ThemeBuilder

Frames token previews and theme export controls, like lumen-react. `ThemeBuilderEditor` adds a
complete editor, and the model functions such as `create_theme_builder_tokens` and
`export_theme_builder_css` generate tokens from hues and appearance choices.

| Prop    | Type    | Default | Description                  |
| ------- | ------- | ------- | ---------------------------- |
| `glass` | `Glass` | `Off`   | Glass intensity of the frame |

```rust
rsx! {
    ThemeBuilderEditor { title: "Brand theme",
        Button { "Preview" }
        Badge { variant: BadgeVariant::Success, "Ready" }
    }
}
```

The model works without a component:

```rust
let result = create_theme_builder_tokens(&ThemeBuilderOptions { hue: Some(160.0), ..ThemeBuilderOptions::default() });
let css = export_theme_builder_css(&result.tokens, result.scheme);
```

Renderer notes: the editor previews tokens as CSS custom properties, which every renderer
supports. Copy uses the clipboard through `document::eval` on the web and desktop; on Dioxus
Native it reports that copying is unavailable and the CSS stays in the output field. Not ported
from Lumen core: presets, the Figma and design-token JSON exports, and CSS import.

## WorldMap

An interactive dotted or solid world map with highlighted countries, markers, routes, country
selection, zoom, and pan. Country data from Natural Earth is bundled and returned by
`world_map_countries()`.

| Prop                                            | Type                                 | Default    | Description                                        |
| ----------------------------------------------- | ------------------------------------ | ---------- | -------------------------------------------------- |
| `label`                                         | `String`                             | required   | Accessible name                                    |
| `countries`                                     | `Vec<WorldMapCountry>`               | required   | Geometry, usually `world_map_countries().to_vec()` |
| `highlighted_countries`                         | `Vec<String>`                        | `[]`       | Highlighted ids, case-insensitive                  |
| `markers`                                       | `Vec<WorldMapMarker>`                | `[]`       | Points of interest                                 |
| `routes`                                        | `Vec<WorldMapRoute>`                 | `[]`       | Lines between places, planned or done              |
| `route_labels`                                  | `WorldMapRouteLabels`                | English    | Copy for the spoken route labels and their list    |
| `variant`                                       | `WorldMapVariant`                    | `Dotted`   | `Dotted` or `Solid`                                |
| `interactive` / `zoomable`                      | `bool`                               | `true`     | Selection and zoom                                 |
| `animated`                                      | `bool`                               | `true`     | Entrance and marker motion                         |
| `entrance`                                      | `WorldMapEntrance`                   | `Standard` | `Standard` fades in; `Assemble` gathers dots       |
| `selected_country` / `default_selected_country` | `Option<String>`                     | `None`     | Selection                                          |
| `on_country_select`                             | `EventHandler<WorldMapSelectDetail>` |            | A new selection                                    |

```rust
rsx! {
    WorldMap {
        entrance: WorldMapEntrance::Assemble,
        countries: world_map_countries().to_vec(),
        highlighted_countries: vec!["CO".to_string(), "BR".to_string()],
        label: "Offices",
        markers: vec![WorldMapMarker { id: "bog".into(), label: "Bogotá".into(), latitude: 4.7, longitude: -74.1 }],
        routes: vec![
            WorldMapRoute::new("CO", "BR").with_status(WorldMapRouteStatus::Done),
            WorldMapRoute::new("CO", (38.7, -9.1, "Lisbon")),
        ],
    }
}
```

A route joins two places. Each one is a country id, or a coordinate with an optional name:
`(38.7, -9.1)` or `(38.7, -9.1, "Lisbon")`, latitude first. A planned route is dotted and a done one
is solid, and screen readers get both as a list. `with_label` names a route, and its status is still
added. Routes with an unknown country, a place outside the map, the same start and end, or a
repeated id are dropped, and only the first 300 are read.

Renderer notes: zoom and pan change the SVG `viewBox` instead of scrolling a scaled plot, so the
buttons and the keyboard (`+`, `-`, `0`, and arrows on the focused viewport) work everywhere.
Ctrl or Cmd with the wheel zooms and dragging pans on the web and desktop; Dioxus Native reports
neither wheel events nor hover, so it relies on the buttons and keys. Like lumen-react, the zoom
buttons stay disabled until the map is mounted. `WorldMapEntrance::Assemble` needs
`animated`, the `Dotted` variant, and a browser or webview, and also sends a ripple from each chosen
country. It moves the routes too: the dots of a planned route drift from its start to its end, and
when its status changes to `Done` they settle into a solid line. With reduced motion the finished map
shows right away, with still routes. Land gives way to a route through an SVG mask, which Dioxus
Native doesn't support, so there the line is drawn over the land.

## ApprovalCard

Collects an explicit decision for an application-owned pending request. The application must
still authorize the operation.

| Prop           | Type                                       | Default   | Description                             |
| -------------- | ------------------------------------------ | --------- | --------------------------------------- |
| `label`        | `String`                                   | required  | Heading and accessible name             |
| `request_id`   | `String`                                   | required  | Pending request id                      |
| `status`       | `ApprovalCardStatus`                       | `Pending` | Only pending requests accept a decision |
| `status_label` | `String`                                   | required  | Concise status                          |
| `on_response`  | `EventHandler<ApprovalCardResponseDetail>` |           | The decision                            |

```rust
let mut status = use_signal(ApprovalCardStatus::default);

rsx! {
    ApprovalCard {
        label: "Delete 3 files",
        request_id: "req-1",
        status: status(),
        status_label: "Waiting for a decision",
        on_response: move |detail: ApprovalCardResponseDetail| {
            status.set(match detail.response {
                ApprovalCardResponse::Approve => ApprovalCardStatus::Approved,
                ApprovalCardResponse::Reject => ApprovalCardStatus::Rejected,
            });
        },
        p { "The agent wants to remove generated files." }
    }
}
```

Renderer notes: identical on every renderer.

## PromptComposer

An accessible prompt input with send and stop requests.

| Prop                      | Type                                       | Default | Description                          |
| ------------------------- | ------------------------------------------ | ------- | ------------------------------------ |
| `value` / `default_value` | `String`                                   | `""`    | Prompt text                          |
| `on_prompt_submit`        | `EventHandler<PromptComposerSubmitDetail>` |         | The trimmed prompt                   |
| `on_stop`                 | `EventHandler<()>`                         |         | Stop request while pending           |
| `pending`                 | `bool`                                     | `false` | Disables sending and shows Stop      |
| `submit_on_enter`         | `bool`                                     | `false` | Enter sends; Shift+Enter adds a line |
| `max_length`              | `Option<u32>`                              | `4000`  | Limit in UTF-16 code units           |

```rust
let mut pending = use_signal(|| false);

rsx! {
    PromptComposer {
        pending: pending(),
        submit_on_enter: true,
        on_prompt_submit: move |_| pending.set(true),
        on_stop: move |()| pending.set(false),
    }
}
```

Renderer notes: the send button sends the prompt itself, so it works on Dioxus Native, which
reports no submit events. Deviation from lumen-react: the textarea text renders as its `value`
attribute instead of text content.

## SourceCitation

A named source link restricted to `http` and `https` URLs without credentials and local absolute
paths; anything else renders as plain text.

```rust
rsx! {
    SourceCitation { href: "https://example.com/report", label: "Annual report", " (p. 4)" }
}
```

Renderer notes: identical on every renderer. URLs are serialized like the browser URL parser for
common inputs; hosts outside ASCII are rejected.

## StreamMessage

An assistant message that separates streaming content (not a live region) from a concise,
polite status.

```rust
rsx! {
    StreamMessage {
        status: StreamMessageStatus::Streaming,
        status_label: "Writing a reply",
        sources: rsx! { SourceCitation { href: "/docs", label: "Docs" } },
        p { "Here is the summary" }
    }
}
```

Renderer notes: identical on every renderer.

## ToolActivity

A disclosure of application-owned tool progress and results.

| Prop                    | Type                 | Default  | Description                                         |
| ----------------------- | -------------------- | -------- | --------------------------------------------------- |
| `label`                 | `String`             | required | Summary text                                        |
| `status`                | `ToolActivityStatus` | `Queued` | `Queued`, `Running`, `Success`, `Error`, `Canceled` |
| `status_label`          | `String`             | required | Concise status                                      |
| `open` / `default_open` | `bool`               | `false`  | Disclosure state                                    |

```rust
rsx! {
    ToolActivity { label: "Search the web", status: ToolActivityStatus::Running, status_label: "Searching",
        p { "3 sources found" }
    }
}
```

Renderer notes: the summary toggles the disclosure in Rust, because Blitz does not toggle
`details` itself.

## Reasoning

A collapsible view of a model's reasoning. It opens while streaming and closes once when streaming
ends; once the person opens or closes it, their choice wins. The content is not a live region, so
streamed tokens are not announced one by one.

| Prop                   | Type                  | Default    | Description                                     |
| ---------------------- | --------------------- | ---------- | ----------------------------------------------- |
| `label`                | `String`              | required   | Summary text, such as `Thinking…`               |
| `status`               | `StreamMessageStatus` | `Complete` | Opens while `Streaming`                         |
| `collapse_on_complete` | `bool`                | `true`     | Closes once when streaming ends                 |
| `default_open`         | `Option<bool>`        | `None`     | Initial state; unset opens only while streaming |

```rust
let mut streaming = use_signal(|| true);

rsx! {
    Reasoning {
        label: if streaming() { "Thinking…" } else { "Thought for 12 seconds" },
        status: if streaming() { StreamMessageStatus::Streaming } else { StreamMessageStatus::Complete },
        p { "Comparing the two plans before answering." }
    }
    Button { onclick: move |_| streaming.set(false), "Finish" }
}
```

Renderer notes: the summary toggles the disclosure in Rust, because Blitz does not toggle
`details` itself. `resolve_reasoning_open` exposes the open-state rule shared with Lumen core.

## MessageActions

Copy, retry, and rating actions under an assistant message. Retry only requests a new response and
rating only records a choice; the application owns regeneration and storage. Pressing the current
rating clears it. Lumen's stylesheet hides the button text and draws icons; the text stays as each
button's accessible name.

| Prop                            | Type                                  | Default  | Description                                  |
| ------------------------------- | ------------------------------------- | -------- | -------------------------------------------- |
| `message_id`                    | `String`                              | required | Message id; empty disables retry and rating  |
| `copy_value`                    | `Option<String>`                      | `None`   | Shows a copy button for this text            |
| `retry`                         | `bool`                                | `false`  | Shows a retry button                         |
| `show_feedback`                 | `bool`                                | `true`   | Shows the good and bad response pair         |
| `feedback` / `default_feedback` | `Option<MessageFeedback>`             | `None`   | Rating; `feedback: Some(rating)` controls it |
| `disabled`                      | `bool`                                | `false`  | Turns off retry and rating; copy stays       |
| `on_retry`                      | `EventHandler<MessageRetryDetail>`    |          | Retry request                                |
| `on_feedback`                   | `EventHandler<MessageFeedbackDetail>` |          | New rating; `value` is `None` when cleared   |
| `on_copy`                       | `Callback<String, bool>`              |          | App clipboard, needed on Dioxus Native       |

```rust
let mut rating = use_signal(|| None::<MessageFeedback>);

rsx! {
    MessageActions {
        copy_value: "The quarterly total is 4,200.",
        feedback: Some(rating()),
        message_id: "m1",
        on_feedback: move |detail: MessageFeedbackDetail| rating.set(detail.value),
        on_retry: move |_: MessageRetryDetail| {},
        retry: true,
    }
}
```

Renderer notes: copy uses the browser clipboard on the web and desktop; Dioxus Native has no
clipboard API, so pass `on_copy` there, as with `CopyButton`. Retry and rating are identical on
every renderer.

## PromptSuggestions

Starter prompts that fill a `PromptComposer`. Choosing one calls `on_suggestion_select` with the
prompt. It renders nothing when there are no suggestions and no children.

| Prop                   | Type                                   | Default  | Description                                    |
| ---------------------- | -------------------------------------- | -------- | ---------------------------------------------- |
| `suggestions`          | `Vec<PromptSuggestion>`                | required | Starter prompts; blank labels are skipped      |
| `target`               | `Option<String>`                       | `None`   | Id of a composer form or textarea to fill      |
| `submit_on_select`     | `bool`                                 | `false`  | Submits the target composer after filling it   |
| `disabled`             | `bool`                                 | `false`  | Disables every suggestion                      |
| `on_suggestion_select` | `EventHandler<PromptSuggestionDetail>` |          | The chosen prompt, before the target is filled |

```rust
let mut draft = use_signal(String::new);

rsx! {
    PromptSuggestions {
        on_suggestion_select: move |detail: PromptSuggestionDetail| draft.set(detail.value),
        suggestions: vec![
            PromptSuggestion::new("Summarize").with_value("Summarize this thread"),
            PromptSuggestion::new("Draft a reply"),
        ],
    }
    PromptComposer { value: draft(), on_value_change: move |text: String| draft.set(text) }
}
```

Renderer notes: on the web and desktop, `target` fills the composer through `document::eval` (the
textarea value and an `input` event, as in lumen-react), and `submit_on_select` then sends it once
the composer enables its send button. Dioxus Native has no JavaScript, so `target` does nothing
there; set a controlled composer's value from `on_suggestion_select`, as above, which works on
every renderer.
