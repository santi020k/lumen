//! `Table`: the styled wrapper for a semantic `<table>`, its scroll cue, and the record slots it
//! shares with [`DataTable`](crate::DataTable).

use std::cell::Cell;
use std::rc::Rc;

use dioxus::core::Task;
use dioxus::document::{Document, Eval};
use dioxus::prelude::*;

use crate::class::{Glass, compose};
use crate::form::merge_described_by;
use crate::hooks::use_unique_id;
use crate::icons::{icon_svg, icon_svg_class, lucide};

/// The scroll cue text when [`TableScrollCue::On`] gives none, like lumen-core's
/// `lumenDataTableDefaults.scrollCueLabel`.
const DEFAULT_SCROLL_CUE_LABEL: &str = "Scroll horizontally to compare";

/// How a [`Table`] or [`DataTable`](crate::DataTable) adapts to narrow widths.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum TableLayout {
    /// The table scrolls horizontally.
    #[default]
    Scroll,
    /// Rows stack into labelled record cards while the table is under 48rem wide.
    Records,
    /// The table keeps its columns and hides secondary ones while it is under 48rem wide; what
    /// remains scrolls horizontally.
    Condensed,
}

impl TableLayout {
    /// The wrapper class: `ui-table-wrap--records`, `ui-table-wrap--condensed`, or none.
    pub fn class(self) -> Option<&'static str> {
        match self {
            Self::Scroll => None,
            Self::Records => Some("ui-table-wrap--records"),
            Self::Condensed => Some("ui-table-wrap--condensed"),
        }
    }

    /// Whether a wide table scrolls horizontally, so a scroll cue applies: `Scroll` and
    /// `Condensed`.
    pub fn scrolls(self) -> bool {
        matches!(self, Self::Scroll | Self::Condensed)
    }
}

/// Where a column's cells go when a `Records` table stacks into cards, like lumen-core's
/// `LumenTableRecordSlot`.
///
/// Plain [`Table`] authors add [`TableRecordSlot::cell_class`] to their cells;
/// [`DataTable`](crate::DataTable) adds it for `DataTableColumn::record`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum TableRecordSlot {
    /// The card's heading line; the first column's emphasis while the table is wide.
    Title,
    /// The end of the title line, emphasized and without a label.
    Trailing,
    /// Row actions: they hug the row end while wide and end the title line in a card.
    Actions,
    /// A full-width muted line under the title, without a label.
    Meta,
    /// A full-width line with its label above the value.
    Wide,
}

impl TableRecordSlot {
    /// The slot name, such as `title`.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Title => "title",
            Self::Trailing => "trailing",
            Self::Actions => "actions",
            Self::Meta => "meta",
            Self::Wide => "wide",
        }
    }

    /// The cell class, such as `ui-table__cell--title`.
    pub fn cell_class(self) -> &'static str {
        match self {
            Self::Title => "ui-table__cell--title",
            Self::Trailing => "ui-table__cell--trailing",
            Self::Actions => "ui-table__cell--actions",
            Self::Meta => "ui-table__cell--meta",
            Self::Wide => "ui-table__cell--wide",
        }
    }
}

/// Each column's record slot, like lumen-core's `resolveLumenTableRecordSlots`, from each column's
/// `(slot, secondary)` pair. Only the first `Title` is the title; later ones get no slot. When no
/// column is the title, the first column without a slot of its own that isn't secondary becomes
/// it, so every card gets a heading that stays visible.
pub fn resolve_table_record_slots(
    columns: &[(Option<TableRecordSlot>, bool)],
) -> Vec<Option<TableRecordSlot>> {
    let first_title = columns
        .iter()
        .position(|(slot, _)| *slot == Some(TableRecordSlot::Title));
    let mut resolved: Vec<Option<TableRecordSlot>> = columns
        .iter()
        .enumerate()
        .map(|(index, (slot, _))| {
            slot.filter(|kind| *kind != TableRecordSlot::Title || Some(index) == first_title)
        })
        .collect();

    if first_title.is_none()
        && let Some(index) = columns
            .iter()
            .position(|(slot, secondary)| slot.is_none() && !secondary)
        && let Some(slot) = resolved.get_mut(index)
    {
        *slot = Some(TableRecordSlot::Title);
    }

    resolved
}

/// The classes of a column's body cells, like lumen-core's `getLumenTableCellClasses`: the slot
/// class, then `ui-table__cell--secondary`, which a title never gets. `None` when there are none.
///
/// Pass `secondary` only when a title column repeats the value while the table is narrow; without
/// a title nothing repeats it, so the column must stay visible.
pub fn table_cell_class(slot: Option<TableRecordSlot>, secondary: bool) -> Option<String> {
    let hidden = secondary && slot != Some(TableRecordSlot::Title);
    let class = compose([
        slot.map(TableRecordSlot::cell_class),
        hidden.then_some("ui-table__cell--secondary"),
    ]);

    (!class.is_empty()).then_some(class)
}

/// The classes of a column's header cell, like lumen-core's `getLumenTableHeaderClasses`: only
/// the title and secondary markers apply to `th`. `None` when there are none.
pub fn table_header_class(slot: Option<TableRecordSlot>, secondary: bool) -> Option<String> {
    table_cell_class(
        slot.filter(|slot| *slot == TableRecordSlot::Title),
        secondary,
    )
}

/// The scroll cue of a [`Table`]: a hint shown while the table is wider than its frame.
///
/// `true` and `false` convert into `On` and `Off`; a string converts into `Label`, and an empty
/// string into `Off`.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum TableScrollCue {
    /// No cue.
    #[default]
    Off,
    /// A cue that reads `Scroll horizontally to compare`.
    On,
    /// A cue with this text.
    Label(String),
}

impl TableScrollCue {
    /// The cue text, or `None` when the cue is off.
    pub fn label(&self) -> Option<&str> {
        match self {
            Self::Off => None,
            Self::On => Some(DEFAULT_SCROLL_CUE_LABEL),
            Self::Label(label) => (!label.is_empty()).then_some(label.as_str()),
        }
    }
}

impl From<bool> for TableScrollCue {
    fn from(value: bool) -> Self {
        if value { Self::On } else { Self::Off }
    }
}

impl From<String> for TableScrollCue {
    fn from(value: String) -> Self {
        if value.is_empty() {
            Self::Off
        } else {
            Self::Label(value)
        }
    }
}

impl From<&str> for TableScrollCue {
    fn from(value: &str) -> Self {
        Self::from(value.to_string())
    }
}

/// Defaults a [`DataTableView`](crate::DataTableView) gives the `Table` or `DataTable` its
/// `render` callback returns, like lumen-react's `DataTableViewTableContext`. An explicit prop on
/// that table still wins.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct DataTableViewTableDefaults {
    /// Keeps the header row visible while rows scroll.
    pub(crate) sticky_header: bool,
    /// Whether a `DataTable` renders its own empty row. A view announces empty results itself.
    pub(crate) empty_row: bool,
}

/// The table's `sticky_header`, or the enclosing view's default when the prop is unset.
pub(crate) fn use_sticky_header(explicit: Option<bool>) -> bool {
    let defaults = try_use_context::<DataTableViewTableDefaults>();

    explicit.unwrap_or_else(|| defaults.is_some_and(|defaults| defaults.sticky_header))
}

/// Whether a `DataTable` without an explicit `empty` renders its default empty row: not inside a
/// view, which reports empty results in its own status.
pub(crate) fn use_default_empty_row() -> bool {
    try_use_context::<DataTableViewTableDefaults>().is_none_or(|defaults| defaults.empty_row)
}

/// Gives `children` the defaults of a table outside any view, like lumen-react's tables
/// re-providing an empty `DataTableViewTableContext`: the view's defaults are for the table its
/// `render` callback returns, not a table nested in one of its cells or details rows.
#[component]
pub(crate) fn WithoutViewTableDefaults(children: Element) -> Element {
    use_context_provider(|| DataTableViewTableDefaults {
        sticky_header: false,
        empty_row: true,
    });

    children
}

/// The `role`, `tabindex` and `aria-label` a scrolling table frame takes unless its attributes
/// set them: a focusable `region` named `Table`, or by `aria_labelledby`. The scroll-cue viewport
/// and a sticky-header frame, whose capped height scrolls, both use them.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(crate) struct TableRegion {
    pub(crate) role: Option<&'static str>,
    pub(crate) tabindex: Option<&'static str>,
    pub(crate) aria_label: Option<&'static str>,
}

impl TableRegion {
    /// The defaults the attributes leave unset.
    pub(crate) fn defaults(attributes: &[Attribute]) -> Self {
        let named = |name: &str| attributes.iter().any(|attribute| attribute.name == name);

        Self {
            role: (!named("role")).then_some("region"),
            tabindex: (!named("tabindex")).then_some("0"),
            aria_label: (!named("aria-label") && !named("aria-labelledby")).then_some("Table"),
        }
    }

    /// [`TableRegion::defaults`] for a sticky header, else nothing.
    pub(crate) fn sticky(sticky_header: bool, attributes: &[Attribute]) -> Self {
        if sticky_header {
            Self::defaults(attributes)
        } else {
            Self::default()
        }
    }
}

/// Whether a viewport scrolls horizontally, like the Lumen web runtime's scroll cue controller:
/// a measured width, and content more than one pixel wider.
fn table_overflows(client_width: f64, scroll_width: f64) -> bool {
    client_width > 0.0 && scroll_width > client_width + 1.0
}

// A child can update its own rows without rendering Table or resizing the viewport. Follow the
// current table across replacements and batch notifications. Rust owns the cue and its ARIA state.
const TABLE_CONTENT_SCRIPT: &str = r"
const id = await dioxus.recv();
// A desktop webview can still be committing the renderer's batched edits.
if (!document.getElementById(id)) await new Promise(requestAnimationFrame);
const viewport = document.getElementById(id)?.nextElementSibling;
if (!viewport?.matches('[data-scroll-cue-viewport]')) return;
let frame;
let table;
const schedule = () => {
  frame ??= requestAnimationFrame(() => {
    frame = undefined;
    if (viewport.isConnected) dioxus.send(true);
  });
};
const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
const refresh = () => {
  const next = viewport.querySelector('table');
  if (next !== table) {
    if (table) resize?.unobserve(table);
    if (next) resize?.observe(next);
    table = next;
  }
  schedule();
};
const changes = typeof MutationObserver === 'function' ? new MutationObserver(refresh) : null;
try {
  changes?.observe(viewport, { childList: true, subtree: true, characterData: true });
  refresh();
  await dioxus.recv();
} finally {
  changes?.disconnect();
  resize?.disconnect();
  if (frame !== undefined) cancelAnimationFrame(frame);
}
";

/// Keep one observer per enabled cue, using the existing message id without changing SSR markup.
fn use_table_content(message_id: Option<&str>, measure: impl Fn() + Copy + 'static) {
    let document = try_use_context::<Rc<dyn Document>>();
    let message_id = message_id.map(str::to_owned);
    let mut watcher = use_hook(|| CopyValue::new(None::<(Eval, Task)>));
    let mut stop = move || {
        if let Some((eval, receiver)) = watcher.write().take() {
            let _ = eval.send("stop");
            receiver.cancel();
        }
    };

    use_effect(use_reactive((&message_id,), move |(id,)| {
        stop();
        let (Some(document), Some(id)) = (&document, id) else {
            return;
        };
        let mut eval = document.eval(TABLE_CONTENT_SCRIPT.to_owned());
        if eval.send(id).is_err() {
            return;
        }
        let receiver = spawn(async move {
            while let Ok(true) = eval.recv::<bool>().await {
                measure();
            }
        });
        watcher.set(Some((eval, receiver)));
    }));
    use_drop(stop);
}

/// Measures whether the mounted scroll-cue viewport overflows, and stores the answer when it
/// changed. The width is the last `onresize` content width, or the viewport's own rectangle
/// before one arrives.
fn measure_scroll_cue(
    viewport: Signal<Option<Rc<MountedData>>>,
    viewport_width: Signal<f64>,
    mut overflowing: Signal<bool>,
    mut pending: CopyValue<Option<Task>>,
) {
    // A slow webview response must not overwrite a more recent measurement.
    if let Some(task) = pending.write().take() {
        task.cancel();
    }
    let Some(node) = viewport.peek().clone() else {
        return;
    };
    let measured = *viewport_width.peek();

    let task = spawn(async move {
        let width = if measured > 0.0 {
            measured
        } else {
            node.get_client_rect()
                .await
                .map_or(0.0, |rect| rect.width())
        };
        let Ok(scroll) = node.get_scroll_size().await else {
            return;
        };
        let next = table_overflows(width, scroll.width);

        if *overflowing.peek() != next {
            overflowing.set(next);
        }
    });
    pending.set(Some(task));
}

/// Props for [`Table`].
#[derive(Props, Clone, PartialEq)]
pub struct TableProps {
    /// Narrow-width behavior.
    #[props(default)]
    pub layout: TableLayout,
    /// Keeps the header row visible while rows scroll. Cap the height with the
    /// `--ui-table-max-height` custom property (default `32rem`) in `style`. Defaults to `true`
    /// inside a [`DataTableView`](crate::DataTableView), otherwise `false`.
    pub sticky_header: Option<bool>,
    /// Keeps the first column visible while the table scrolls.
    #[props(default)]
    pub sticky_first_column: bool,
    /// A hint shown while the table is wider than its frame, with `Scroll` and `Condensed`
    /// layouts: `true` for the default text, or the text itself.
    #[props(default, into)]
    pub scroll_cue: TableScrollCue,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// A native `table` with `thead`, `tbody`, `tr`, `th`, and `td` children.
    pub children: Element,
}

/// Styles a semantic table for records and comparisons.
///
/// Compose it with native table elements; in records layout give each `td` a
/// `span { class: "ui-table__label", aria_hidden: "true" }` with its column name, and mark the
/// heading cell with [`TableRecordSlot::cell_class`]. Mark matching numeric `th` and `td`
/// children with `"data-numeric": "true"` for logical end alignment and tabular figures without
/// sorting.
///
/// With `scroll_cue` or `sticky_header`, the frame becomes a focusable, named `region` (`Table`
/// unless you pass `aria_label` or `aria_labelledby`; your `role` and `tabindex` win too). The cue
/// appears while the table overflows. It measures when the frame mounts or resizes and after
/// every render. Browsers and webviews also track rows, columns and text updated by child
/// components. The cue stays hidden on renderers that cannot measure element sizes.
#[component]
pub fn Table(mut props: TableProps) -> Element {
    let message_id = use_unique_id();
    let mut viewport = use_signal(|| None::<Rc<MountedData>>);
    let mut viewport_width = use_signal(|| 0.0_f64);
    let mut overflowing = use_signal(|| false);
    let sticky_header = use_sticky_header(props.sticky_header);
    let glass = props.glass.class("ui-table-wrap");
    let class = compose([
        Some("ui-table-wrap"),
        glass.as_deref(),
        props.layout.class(),
        props
            .sticky_first_column
            .then_some("ui-table-wrap--sticky-column"),
        sticky_header.then_some("ui-table-wrap--sticky-header"),
        props.class.as_deref(),
    ]);
    let cue = props
        .layout
        .scrolls()
        .then(|| props.scroll_cue.label().map(str::to_string))
        .flatten();
    let mut pending = use_hook(|| CopyValue::new(None::<Task>));
    let measure = move || measure_scroll_cue(viewport, viewport_width, overflowing, pending);
    let active = cue.is_some();
    use_table_content(active.then_some(message_id.as_str()), measure);

    // New rows or columns can widen, narrow, or replace the table without resizing the viewport,
    // so measure again after every render, once its markup is in place. Like `MessageScroller`, a
    // render count makes the effect rerun. Before the early return, so hook order stays stable.
    let renders = use_hook(|| Rc::new(Cell::new(0_u64)));
    renders.set(renders.get() + 1);
    let render = renders.get();
    use_effect(use_reactive((&render, &active), move |(_, active)| {
        if active {
            measure();
        } else if viewport.peek().is_some() {
            // The viewport unmounted with the cue. Forget it and its size, so a returning cue
            // starts hidden and measures only its own new viewport.
            if let Some(task) = pending.write().take() {
                task.cancel();
            }
            viewport.set(None);
            viewport_width.set(0.0);
            overflowing.set(false);
        }
    }));

    let Some(label) = cue else {
        // A sticky header caps the frame's height and scrolls it, so keyboard users must reach it.
        let region = TableRegion::sticky(sticky_header, &props.attributes);

        return rsx! {
            div {
                aria_label: region.aria_label,
                class,
                "data-slot": "table",
                role: region.role,
                tabindex: region.tabindex,
                ..props.attributes,
                WithoutViewTableDefaults { {props.children} }
            }
        };
    };

    let visible = overflowing();
    let region = TableRegion::defaults(&props.attributes);
    let described_by = visible
        .then(|| merge_described_by(&mut props.attributes, Some(&message_id)))
        .flatten();

    rsx! {
        div { class: "ui-table-scroll", "data-ui-scroll-cue": "", "data-ui-owner": "dioxus",
            div {
                class: "ui-scroll-cue",
                "data-scroll-cue-message": "",
                "data-slot": "scroll-cue",
                hidden: !visible,
                id: "{message_id}",
                {icon_svg(&lucide::MOVE_HORIZONTAL, &icon_svg_class(&lucide::MOVE_HORIZONTAL))}
                span { "{label}" }
            }
            div {
                aria_describedby: described_by,
                aria_label: region.aria_label,
                class,
                "data-scroll-cue-viewport": "",
                "data-slot": "table",
                role: region.role,
                tabindex: region.tabindex,
                onmounted: move |event| {
                    viewport.set(Some(event.data()));
                    measure();
                },
                onresize: move |event| {
                    if let Ok(size) = event.get_content_box_size() {
                        viewport_width.set(size.width);
                    }

                    measure();
                },
                ..props.attributes,
                WithoutViewTableDefaults { {props.children} }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn layouts_map_to_wrapper_classes() {
        assert_eq!(TableLayout::default(), TableLayout::Scroll);
        assert_eq!(TableLayout::Scroll.class(), None);
        assert_eq!(TableLayout::Records.class(), Some("ui-table-wrap--records"));
        assert_eq!(
            TableLayout::Condensed.class(),
            Some("ui-table-wrap--condensed")
        );
        assert!(TableLayout::Scroll.scrolls());
        assert!(TableLayout::Condensed.scrolls());
        assert!(!TableLayout::Records.scrolls());
    }

    #[test]
    fn the_first_column_without_a_slot_becomes_the_title() {
        use TableRecordSlot::{Actions, Meta, Title, Wide};

        assert_eq!(
            resolve_table_record_slots(&[(None, false), (None, false)]),
            [Some(Title), None]
        );
        assert_eq!(
            resolve_table_record_slots(&[
                (Some(Wide), false),
                (None, false),
                (Some(Actions), false)
            ]),
            [Some(Wide), Some(Title), Some(Actions)]
        );
        // An explicit title wins, even after other columns without a slot.
        assert_eq!(
            resolve_table_record_slots(&[(None, false), (Some(Title), false)]),
            [None, Some(Title)]
        );
        // Every column has a slot: nothing becomes the title.
        assert_eq!(
            resolve_table_record_slots(&[(Some(Meta), false), (Some(Wide), false)]),
            [Some(Meta), Some(Wide)]
        );
        // A narrow table hides secondary columns, so none becomes the default title.
        assert_eq!(
            resolve_table_record_slots(&[(None, true), (None, false)]),
            [None, Some(Title)]
        );
        assert_eq!(
            resolve_table_record_slots(&[(None, true), (None, true)]),
            [None, None]
        );
        // Only the first explicit title counts; a later one gets no slot and no default title.
        assert_eq!(
            resolve_table_record_slots(&[(None, false), (Some(Title), false), (Some(Title), true)]),
            [None, Some(Title), None]
        );
        assert_eq!(
            resolve_table_record_slots(&[]),
            [] as [Option<TableRecordSlot>; 0]
        );
    }

    #[test]
    fn cell_classes_follow_lumen_core() {
        use TableRecordSlot::{Actions, Meta, Title, Trailing, Wide};

        assert_eq!(table_cell_class(None, false), None);
        assert_eq!(
            table_cell_class(Some(Title), false).as_deref(),
            Some("ui-table__cell--title")
        );
        assert_eq!(
            table_cell_class(Some(Trailing), true).as_deref(),
            Some("ui-table__cell--trailing ui-table__cell--secondary")
        );
        assert_eq!(
            table_cell_class(None, true).as_deref(),
            Some("ui-table__cell--secondary")
        );

        for slot in [Actions, Meta, Trailing, Wide] {
            assert_eq!(table_header_class(Some(slot), false), None);
            assert_eq!(
                table_cell_class(Some(slot), false).as_deref(),
                Some(slot.cell_class())
            );
        }

        // A title stays visible even when its column is marked secondary.
        assert_eq!(
            table_header_class(Some(Title), true).as_deref(),
            Some("ui-table__cell--title")
        );
        assert_eq!(
            table_cell_class(Some(Title), true).as_deref(),
            Some("ui-table__cell--title")
        );
        assert_eq!(
            table_header_class(Some(Wide), true).as_deref(),
            Some("ui-table__cell--secondary")
        );
        assert_eq!(Title.as_str(), "title");
    }

    #[test]
    fn scroll_cues_convert_from_booleans_and_text() {
        assert_eq!(TableScrollCue::from(false).label(), None);
        assert_eq!(
            TableScrollCue::from(true).label(),
            Some("Scroll horizontally to compare")
        );
        assert_eq!(TableScrollCue::from("Swipe").label(), Some("Swipe"));
        assert_eq!(TableScrollCue::from(""), TableScrollCue::Off);
        assert_eq!(TableScrollCue::Label(String::new()).label(), None);
    }

    #[test]
    fn overflow_needs_a_width_and_more_than_one_pixel() {
        assert!(!table_overflows(0.0, 500.0));
        assert!(!table_overflows(400.0, 400.0));
        assert!(!table_overflows(400.0, 401.0));
        assert!(table_overflows(400.0, 401.5));
        assert!(table_overflows(400.0, 800.0));
        assert!(!table_overflows(f64::NAN, 800.0));
    }
}
