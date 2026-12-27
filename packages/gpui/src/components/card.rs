//! `Card`, like Lumen's web and Dioxus `Card`.

use std::rc::Rc;

use gpui::prelude::FluentBuilder as _;
use gpui::{
    AnyElement, App, ClickEvent, ElementId, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement, StyleRefinement, Styled, Window,
    px,
};
use gpui_base::TestSupportExt as _;
use gpui_component::{ActiveTheme as _, StyledExt as _, v_flex};

/// Spacing inside a [`Card`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum CardDensity {
    /// Default padding.
    #[default]
    Comfortable,
    /// Tighter padding for dense layouts.
    Compact,
    /// Roomier padding for feature content.
    Spacious,
}

/// Visual treatment of a [`Card`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum CardVariant {
    /// Bordered surface.
    #[default]
    Default,
    /// Hover and focus affordances for a whole-card action.
    Interactive,
    /// Quieter muted surface.
    Muted,
    /// No surface styling; keeps the card layout.
    Unstyled,
}

type ClickHandler = Rc<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A framed surface for one item, metric or form. It owns its inset and the gap between its
/// children; style it further like any `div`.
///
/// ```no_run
/// # use lumen_gpui::{Card, CardDensity, CardVariant};
/// # use gpui_kit::ParentElement as _;
/// let card = Card::new("route").variant(CardVariant::Interactive).density(CardDensity::Compact).child("/blog");
/// ```
#[derive(IntoElement)]
pub struct Card {
    id: ElementId,
    style: StyleRefinement,
    children: Vec<AnyElement>,
    variant: CardVariant,
    density: CardDensity,
    aria_label: Option<SharedString>,
    on_click: Option<ClickHandler>,
}

impl Card {
    /// A card with a stable `id`.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            style: StyleRefinement::default(),
            children: Vec::new(),
            variant: CardVariant::Default,
            density: CardDensity::Comfortable,
            aria_label: None,
            on_click: None,
        }
    }

    /// The visual treatment.
    #[must_use]
    pub const fn variant(mut self, variant: CardVariant) -> Self {
        self.variant = variant;
        self
    }

    /// The spacing inside the card.
    #[must_use]
    pub const fn density(mut self, density: CardDensity) -> Self {
        self.density = density;
        self
    }

    /// Names the whole-card action for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Runs `handler` when the card is clicked, or activated with Enter or Space while focused.
    /// Use it with [`CardVariant::Interactive`].
    #[must_use]
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

impl Styled for Card {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl ParentElement for Card {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Card {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let (inset, gap) = match self.density {
            CardDensity::Compact => (px(12.), px(8.)),
            CardDensity::Spacious => (px(24.), px(16.)),
            CardDensity::Comfortable => (px(16.), px(12.)),
        };
        let (surface, border, hover, ring) = (
            theme.popover,
            theme.border,
            theme.primary.opacity(0.45),
            theme.ring,
        );
        let card = v_flex()
            .id(self.id)
            .test_support()
            .gap(gap)
            .p(inset)
            .rounded(theme.radius_lg);
        let card = match self.variant {
            CardVariant::Unstyled => card,
            CardVariant::Muted => card.bg(theme.muted).border_1().border_color(border),
            CardVariant::Default | CardVariant::Interactive => {
                card.bg(surface).border_1().border_color(border)
            }
        };
        card.when_some(self.on_click, |card, handler| {
            card.role(Role::Button)
                .when_some(self.aria_label, StatefulInteractiveElement::aria_label)
                .cursor_pointer()
                .tab_index(0)
                .when(self.variant == CardVariant::Interactive, |card| {
                    card.hover(move |s| s.border_color(hover).shadow_sm())
                })
                .focus_visible(move |s| s.border_color(ring))
                .on_click(move |event, window, cx| handler(event, window, cx))
        })
        .refine_style(&self.style)
        .children(self.children)
    }
}
