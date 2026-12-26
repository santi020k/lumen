//! `LumenFieldSet`, like the joined field group in Lumen's other adapters.

use gpui_kit::base::LogicalStyledExt as _;
use gpui_kit::component::{ActiveTheme as _, StyledExt as _, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement, MouseButton,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement,
    StyleRefinement, Styled, TestSupportExt as _, Window, div, px, relative,
};

use super::field_frame::{FieldColors, LumenFieldVariant, cell_ring};
use super::{Input, non_blank};

/// Share of a row one unit of a [`LumenFieldSpan`] asks for. Six units fit in a row with room left
/// for them to grow into, and seven don't, so a row breaks exactly where the spans add up to one.
const UNIT: f32 = 0.155;

/// How much of a row a [`LumenFieldSetItem`] takes. Fields that no longer fit side by side move to
/// the next row, and a row that isn't full stretches to the end.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenFieldSpan {
    /// The whole row.
    #[default]
    Full,
    /// Half of the row.
    Half,
    /// A third of the row.
    Third,
}

impl LumenFieldSpan {
    /// Sixths of a row.
    const fn units(self) -> f32 {
        match self {
            Self::Full => 6.,
            Self::Half => 3.,
            Self::Third => 2.,
        }
    }
}

/// One labeled field of a [`LumenFieldSet`].
pub struct LumenFieldSetItem {
    label: SharedString,
    input: Input,
    span: LumenFieldSpan,
}

impl LumenFieldSetItem {
    /// `input` under a visible `label`, which also names it unless it has an `aria_label`. The set
    /// draws the frame, so the input's own look has no effect here.
    pub fn new(label: impl Into<SharedString>, input: Input) -> Self {
        Self {
            label: label.into(),
            input,
            span: LumenFieldSpan::Full,
        }
    }

    /// The share of the row.
    #[must_use]
    pub const fn span(mut self, span: LumenFieldSpan) -> Self {
        self.span = span;
        self
    }

    fn cell(self, index: usize, colors: FieldColors, window: &Window, cx: &App) -> AnyElement {
        let theme = cx.theme();
        let ring = cell_ring(&colors, self.input.field_state(window, cx));
        let disabled = self.input.disabled;
        let state = self.input.state.clone();
        let inset = self.input.size.kit().input_px();
        let units = self.span.units();
        v_flex()
            .id(index)
            .test_support()
            .relative()
            .flex_grow(units)
            .flex_basis(relative(UNIT * units))
            .min_w(px(128.))
            .border_t_1()
            .border_l_1()
            .border_color(colors.edge)
            .when(!disabled, |cell| {
                cell.on_mouse_down(MouseButton::Left, move |_, window, cx| {
                    // The input takes its own presses. This covers its label and margins.
                    if !window.default_prevented() {
                        state.update(cx, |state, cx| state.focus(window, cx));
                        window.prevent_default();
                    }
                })
            })
            .child(
                v_flex()
                    .w_full()
                    .pt(px(7.))
                    .when(disabled, |field| field.opacity(0.5))
                    .child(
                        div()
                            .px(inset)
                            .text_xs()
                            .font_weight(FontWeight::MEDIUM)
                            .text_color(theme.muted_foreground)
                            .child(self.label.clone()),
                    )
                    .child(self.input.in_field_set(self.label)),
            )
            .when_some(ring, |cell, (color, width)| {
                cell.child(
                    div()
                        .absolute()
                        .inset_0()
                        .border(width)
                        .border_color(color)
                        .rounded(theme.radius - px(1.)),
                )
            })
            .into_any_element()
    }
}

/// Related fields in one frame with a hairline between them, such as an address or a card.
///
/// ```no_run
/// # use gpui_kit::Entity;
/// # use lumen_gpui::{Input, InputState, LumenFieldSet, LumenFieldSetItem, LumenFieldSpan};
/// # fn address(
/// #     street: &Entity<InputState>,
/// #     city: &Entity<InputState>,
/// #     code: &Entity<InputState>,
/// # ) -> LumenFieldSet {
/// LumenFieldSet::new("address")
///     .legend("Address")
///     .field(LumenFieldSetItem::new("Street", Input::new(street)))
///     .field(LumenFieldSetItem::new("City", Input::new(city)).span(LumenFieldSpan::Half))
///     .field(LumenFieldSetItem::new("Postal code", Input::new(code)).span(LumenFieldSpan::Half))
/// # }
/// ```
#[derive(IntoElement)]
pub struct LumenFieldSet {
    id: ElementId,
    style: StyleRefinement,
    legend: Option<SharedString>,
    aria_label: Option<SharedString>,
    variant: LumenFieldVariant,
    fields: Vec<LumenFieldSetItem>,
}

impl LumenFieldSet {
    /// An empty set with a stable `id`.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            style: StyleRefinement::default(),
            legend: None,
            aria_label: None,
            variant: LumenFieldVariant::Outline,
            fields: Vec::new(),
        }
    }

    /// Visible text above the frame, which also names the group.
    #[must_use]
    pub fn legend(mut self, legend: impl Into<SharedString>) -> Self {
        self.legend = non_blank(legend);
        self
    }

    /// Names the group for assistive technology when it has no legend.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = non_blank(label);
        self
    }

    /// The look of the frame. [`LumenFieldVariant::Filled`], [`LumenFieldVariant::Soft`] and
    /// [`LumenFieldVariant::Inset`] tint it, and every other look keeps the plain surface. The
    /// frame keeps its border in every look, because the fields need it to read as one.
    #[must_use]
    pub const fn field_variant(mut self, variant: LumenFieldVariant) -> Self {
        self.variant = variant;
        self
    }

    /// Adds a field.
    #[must_use]
    pub fn field(mut self, field: LumenFieldSetItem) -> Self {
        self.fields.push(field);
        self
    }

    /// Adds several fields.
    #[must_use]
    pub fn fields(mut self, fields: impl IntoIterator<Item = LumenFieldSetItem>) -> Self {
        self.fields.extend(fields);
        self
    }
}

impl Styled for LumenFieldSet {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl RenderOnce for LumenFieldSet {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let colors = FieldColors::from(theme);
        let background = self.variant.set_fill(&colors, theme.popover);
        let name = self.legend.clone().or(self.aria_label);
        let mut cells = Vec::with_capacity(self.fields.len());
        for (index, field) in self.fields.into_iter().enumerate() {
            cells.push(field.cell(index, colors, window, cx));
        }
        v_flex()
            .id(self.id)
            .test_support()
            .role(Role::Group)
            .when_some(name, StatefulInteractiveElement::aria_label)
            .w_full()
            .gap(px(8.))
            .when_some(self.legend, |set, legend| {
                set.child(
                    div()
                        .text_sm()
                        .font_weight(FontWeight::MEDIUM)
                        .text_color(theme.foreground)
                        .child(legend),
                )
            })
            .child(
                v_flex()
                    .flex_none()
                    .w_full()
                    .overflow_hidden()
                    .rounded(theme.radius)
                    .border_1()
                    .border_color(colors.edge)
                    .bg(background)
                    .child(
                        // Cells draw the line above and beside them. The first row and column lie
                        // under the frame's own border, which clips theirs.
                        h_flex()
                            .flex_row_dir(cx)
                            .flex_wrap()
                            .items_stretch()
                            .mt(px(-1.))
                            .ml(px(-1.))
                            .children(cells),
                    ),
            )
            .refine_style(&self.style)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spans_add_up_to_one_row() {
        use LumenFieldSpan::{Full, Half, Third};

        assert_eq!(LumenFieldSpan::default(), Full);
        let share = |spans: &[LumenFieldSpan]| -> f32 {
            spans.iter().map(|span| UNIT * span.units()).sum()
        };
        for full in [&[Full][..], &[Half, Half], &[Third, Third, Third]] {
            assert!(share(full) < 1.0);
        }
        for over in [&[Full, Third][..], &[Half, Third, Third], &[Third; 4]] {
            assert!(share(over) > 1.0);
        }
    }
}
