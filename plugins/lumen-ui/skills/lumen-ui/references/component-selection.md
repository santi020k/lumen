# Component Selection and Composition

Read this when you don't know which component fits a need, when you compose an unfamiliar screen,
or when the Lumen MCP isn't available. A planned build with the MCP gets its contracts and matching
recipes from `lumen_get_components` and doesn't need this file.

The names below come from the web catalog. Native adapters expose a smaller, platform-shaped set:
confirm each one with `lumen_list_native_components` and keep the platform's state, navigation,
icon, and accessibility conventions.

## Choose by Intent

- Primary or secondary action: `Button`, `ButtonLink`, `ButtonGroup`
- Copy text or referenced content: `CopyButton`
- Labeled form control: `Field`, `Label`, `Input`, `Textarea`, `Select`
- Search or suggestion input: `SearchField`, `Autocomplete`, `Combobox`, `Command`
- Searchable choice that submits an option value: `Combobox` with `mode="select"`
- Boolean or mode choice: `Checkbox`, `Switch`, `Toggle`, `ToggleGroup`, `RadioGroup`
- Compact metadata or status: `Badge` (with `dot`), `StatusDot`, `Pill`, `TagGroup`
- Inline guidance or feedback: `Alert`, `Callout`, `Progress`, `ScrollProgress`, `Spinner`,
  `Skeleton`
- Transient feedback: `Toast`, `ToastViewport`
- Blocking decision: `Dialog`, `AlertDialog`
- Supplemental side surface: `Drawer`, `Sheet`
- Anchored supplemental content: `Popover`, `HoverCard`, `Tooltip`
- Navigation: `Breadcrumb`, `NavigationMenu`, `Tabs`, `Pagination`, `Sidebar`
- Long-form local navigation: `Anchor`, optionally with `ScrollProgress`
- Related code or command variants: `CodeTabs`
- Structured content: `Card`, `Item`, `Table`, `DataTable`, `Descriptions`
- Filter a data workspace or explain edits: `FilterBar`, `ChangeSummary`
- Metrics and visualization: `Stat`, `Sparkline`, or a chart chosen with
  [data visualization](data-visualization.md)
- Hierarchical or large collections: `Tree`, `TreeGrid`, `VirtualList`
- Dates and planning: `Calendar`, `DatePicker`, `DateRangePicker`, `Schedule`, `Agenda`
- Media or identity: `Avatar`, `Image`, `CoverImage`, `AspectRatio`
- Compare before/after media: `ImageComparison`
- Dense workspace layout: `Resizable`, `ScrollArea`, `Toolbar`, `Separator`
- Empty or first-run state: `Empty` with one clear next action
- Unavailable page or region: `ErrorState` with user-safe context and an app-owned recovery action
- Missing page (404): `ErrorState kind="not-found"` with `homeHref`; it supplies the title, text and
  icon, so pass `title` only to change them

## Common Product Compositions

- **Settings form:** a semantic form with `Field` and `Label` around each control, grouped under
  headings with supporting text. Put the save action last, show inline validation, and keep toasts
  or alerts for submission-level feedback.
- **Application shell:** `Sidebar` or `NavigationMenu` for primary navigation, `Breadcrumb` when the
  hierarchy is deeper than one level, and one main landmark. Keep mobile navigation reachable
  without conflicting active states.
- **App view areas:** `WorkspacePanel` frames one area, such as a chart, a settings group or a set
  of cards, with a title that names the section, an optional `description` and `actions`, and
  `padded` for a group of cards. `layout="rail"` moves the header beside the content once the panel
  itself is 56rem wide. Use `SectionHeader` when the content needs a heading but no frame. Don't
  write `ui-workspace-panel` classes by hand.
- **Website chrome:** `SiteHeader` for the brand, links and actions, and `SiteFooter` for the brand
  column, one `SiteFooterGroup` per link group (`title` and `links`), the `colophon` copyright line
  and `legal` links. Don't hand-write footer columns.
- **Data workspace:** `SearchField` or `Command` for discovery, `FilterBar` for filters, `DataTable`
  for rows, `Pagination` for server-backed collections, and `ChangeSummary` to review edits.
  `DataTable` renders its own `loading` skeleton rows and empty message; it doesn't filter or
  search. Add `Resizable` only when side-by-side inspection helps the task.
- **Tables:** keep the default `layout="scroll"` for comparison grids, and add `scrollCue` when the
  overflow isn't obvious. Use `layout="records"` for operational rows that stack into cards, or
  `layout="condensed"` to keep the grid and hide secondary columns; both respond while the table
  itself is narrower than 48rem. Write cells with `TableCell` and its `record` (`title`, `trailing`,
  `actions`, `meta` or `wide`), `secondary` and `numeric` props (DataTable column `record`,
  `secondary` and `numeric`; Elements keeps the `ui-table__cell--*` classes on native cells), open rows through a `ui-table__row-link` on
  the title, keep totals in `tfoot`, and use `stickyHeader` for long tables.
- **Create or edit flow:** a full page for long or consequential work, `Sheet` or `Drawer` for
  supplemental editing, and `Dialog` for short focused tasks. Keep entered state on validation
  errors and announce the result.
- **Dashboard:** start from the decisions users make. Use `Stat` for one value and choose charts
  with [data visualization](data-visualization.md). Compose a metric card from `Card`, `Stat`, and a
  chart with `presentation="bare"` where the adapter supports it, and keep the accessible data
  alternative. Use `Progress` for task completion and `Table` when exact records matter more than
  shape. Keep analysis and filtering in app code; don't invent metrics.
- **Scheduling:** compose `Schedule` with `Agenda`, `Calendar`, or date fields. Make event names,
  times, conflicts, selection, and keyboard movement clear without color alone.
- **Code examples:** `CodeTabs` with a stable `value`, visible `label`, `code`, and optional
  `language` per item, plus a descriptive `ariaLabel`. Share a `storageKey` only when matching
  groups should persist and sync the reader's choice; set `wrap={false}` for commands that should
  scroll. Don't rebuild its tabs, keyboard behavior, copy controls, or persistence.

## Selection Tests

Before adding a component, ask:

1. Does it match the user's intent and information hierarchy?
2. Is a simpler semantic element or smaller Lumen primitive enough?
3. Does the target framework expose it and the behavior it needs?
4. Are loading, empty, error, disabled, and responsive states covered?
5. Can a keyboard and screen-reader user complete the same task?

## Find Contracts Without MCP

Confirm each component and prop against the installed package types and README before using it.
For the web catalog, run `pnpm exec lumen list` and `pnpm exec lumen show <name>` with the project's
package manager; names also accept kebab-case aliases such as `data-table`. For a native component,
inspect the matching adapter's source and documentation. Without the CLI, use the
[component docs](https://lumen.santi020k.com/docs/components) or the
[AI usage guide](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md).
