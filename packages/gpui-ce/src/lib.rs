//! Lumen UI for [GPUI Community Edition](https://gpui-ce.github.io) (`gpui-ce`) applications.
//!
//! `gpui-component` and `gpui-kit`, which [`lumen-gpui`](https://docs.rs/lumen-gpui) builds on,
//! use Zed's `gpui` 0.3, so they can't run on `gpui-ce`. This crate draws the same Lumen widgets
//! with `gpui-ce`'s own elements, its accessibility tree, and `gpui_ce_elements`'s text area:
//!
//! - [`init`] registers Lumen's bundled fonts (with the `fonts` feature), installs the text-editing
//!   key bindings, and installs a preset.
//! - [`apply_preset`], [`apply_palette`], [`set_scheme`], and [`toggle_scheme`] switch themes
//!   live; widgets read the [`LumenTheme`] through [`ActiveTheme::theme`].
//! - [`LumenAssets`] serves the Lucide catalog, and [`LumenIcon`] draws an icon from it.
//! - [`Button`], [`Badge`], and [`Spinner`] are the primitives the widgets share.
//! - [`Input`] is a single-line text field in six [`LumenFieldVariant`] looks, [`LumenTextField`]
//!   gives it a visible label, hint, required mark and inline error, and [`LumenFormState`] in the
//!   [`form`] module tracks a form's errors and pending submit.
//! - Dot components draw with moving dots: [`DotField`] behind a welcome screen, [`DotSurface`] in
//!   place of pending content, [`DotStatus`] for loading and its result, and [`DotShape`] for text
//!   or a mark. They stay still when the app asks for reduced motion.
//! - [`LumenThemePicker`] switches presets and light or dark mode.
//! - The [`ai`] widgets ([`Reasoning`], [`ToolActivity`], [`ApprovalCard`], [`StreamMessage`],
//!   [`PromptComposer`]) and [`Stat`] match Lumen's web, Dioxus, `lumen-gpui`, and native
//!   contracts.
//! - Summary charts ([`WaffleChart`], [`SlopeChart`], [`DataLegend`], [`RadarChart`],
//!   [`Treemap`], [`ColorScale`], [`GaugeChart`], [`ProgressRing`], [`MetricComparisonCard`])
//!   draw proportional dashboard visuals with visible, accessible values.
//!
//! Every control has an accessible name, role, and state, works from the keyboard, and shows a
//! focus ring during keyboard navigation.
//!
//! ```no_run
//! use gpui::{
//!     AppContext as _, AsyncApp, Bounds, Context, IntoElement, ParentElement as _, Render, Window,
//!     WindowBounds, WindowOptions, px, size,
//! };
//! use lumen_gpui_ce::prelude::*;
//!
//! struct Home;
//!
//! impl Render for Home {
//!     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
//!         lumen_gpui_ce::root(cx).child(LumenThemePicker::new("theme"))
//!     }
//! }
//!
//! gpui_platform::application()
//!     .with_assets(LumenAssets)
//!     .run(|cx| {
//!         lumen_gpui_ce::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
//!         // gpui-ce 0.3.0 on macOS deadlocks when `run` opens a window directly, so open it
//!         // from a task.
//!         cx.spawn(async |cx: &mut AsyncApp| {
//!             cx.update(|cx| {
//!                 let bounds = Bounds::centered(None, size(px(960.), px(640.)), cx);
//!                 cx.open_window(
//!                     WindowOptions {
//!                         window_bounds: Some(WindowBounds::Windowed(bounds)),
//!                         ..WindowOptions::default()
//!                     },
//!                     |_, cx| cx.new(|_| Home),
//!                 )
//!                 .expect("the window opens");
//!             });
//!         })
//!         .detach();
//!     });
//! ```

pub mod ai;
mod assets;
mod badge;
mod button;
mod dots;
pub mod form;
mod icon;
mod picker;
mod spinner;
mod stat;
mod summary_charts;
mod summary_charts_model;
mod summary_charts_view;
mod theme;

use gpui::{App, Div, InteractiveElement as _, KeyBinding, Styled as _, div};
use gpui_ce_elements::editable_text::actions::{DEFAULT_INPUT_CONTEXT, default_bindings};
pub use lumen_gpui_theme;
use lumen_gpui_theme::{LumenPreset, LumenScheme};

pub use ai::{
    ApprovalCard, ApprovalCardResponse, ApprovalCardResponseDetail, ApprovalCardStatus,
    MessageAction, MessageActions, MessageFeedback, PromptComposer, PromptComposerEvent,
    PromptComposerSubmitDetail, PromptSuggestion, PromptSuggestionDetail, PromptSuggestions,
    Reasoning, ReasoningDisclosure, SourceCitation, SourceCitationDetail, StreamMessage,
    StreamMessageStatus, ToolActivity, ToolActivityStatus,
};
pub use assets::{LumenAssets, LumenAssetsWith};
pub use badge::{Badge, BadgeTone};
pub use button::{Button, ButtonSize, ButtonVariant};
pub use dots::{
    DotDensity, DotField, DotShape, DotStatus, DotStatusPattern, DotStatusSize, DotStatusState,
    DotStatusTone, DotSurface, DotSurfaceStatus, DotTone,
};
pub use form::{
    Input, InputEvent, InputState, LUMEN_FORM_FAILURE_MESSAGE, LumenFieldError, LumenFieldVariant,
    LumenFormErrors, LumenFormState, LumenFormSubmission, LumenFormSubmit, LumenTextField,
};
pub use icon::LumenIcon;
pub use picker::LumenThemePicker;
pub use spinner::Spinner;
pub use stat::{Stat, StatTone, StatTrendTone, StatVariant};
pub use summary_charts_model::{
    ChartTone, LegendItem, LegendValue, MetricBetter, SlopeDatum, SummaryDatum,
};
pub use summary_charts_view::{
    ColorScale, ColorScaleStop, DataLegend, GaugeChart, LegendOrientation, MetricComparisonCard,
    ProgressRing, RadarChart, ScaleColor, SlopeChart, Treemap, WaffleChart,
};
pub use theme::{
    ActiveTheme, LumenColors, LumenTheme, LumenThemeSelection, apply_palette, apply_preset,
    current_theme, follow_system_appearance, scheme_for, set_preset, set_scheme, set_theme,
    system_scheme, toggle_scheme,
};

/// How [`init_with`] sets up Lumen.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenGpuiOptions {
    /// The preset to install.
    pub preset: LumenPreset,
    /// Light or dark. `None` follows the system appearance.
    pub scheme: Option<LumenScheme>,
}

impl LumenGpuiOptions {
    /// Installs `preset` and follows the system appearance.
    pub const fn new(preset: LumenPreset) -> Self {
        Self {
            preset,
            scheme: None,
        }
    }

    /// Shows `scheme` instead of following the system appearance.
    #[must_use]
    pub const fn scheme(mut self, scheme: LumenScheme) -> Self {
        self.scheme = Some(scheme);
        self
    }
}

impl Default for LumenGpuiOptions {
    fn default() -> Self {
        Self::new(LumenPreset::Default)
    }
}

/// Registers Lumen's fonts, installs the key bindings, and installs the Default preset in the
/// system's light or dark appearance. Call it once, first thing in the application's `run`
/// callback.
pub fn init(cx: &mut App) {
    init_with(LumenGpuiOptions::default(), cx);
}

/// [`init`] with a chosen preset and scheme.
pub fn init_with(options: LumenGpuiOptions, cx: &mut App) {
    #[cfg(feature = "fonts")]
    if let Err(error) = register_fonts(cx) {
        log::warn!("Lumen fonts were not registered, so themes use the system font: {error}");
    }

    bind_keys(cx);

    let scheme = options.scheme.unwrap_or_else(|| system_scheme(cx));
    apply_preset(options.preset, scheme, cx);
}

gpui::actions!(
    lumen,
    [
        /// Moves keyboard focus to the next control. [`root`] handles it, and [`bind_keys`] binds
        /// it to Tab.
        FocusNext,
        /// Moves keyboard focus to the previous control. [`root`] handles it, and [`bind_keys`]
        /// binds it to Shift+Tab.
        FocusPrevious
    ]
);

/// Installs `gpui_ce_elements`'s text-editing bindings, Tab and Shift+Tab focus movement, and the
/// [`PromptComposer`]'s Shift+Enter newline. [`init`] calls it; call it yourself only when you set
/// Lumen up without `init`.
pub fn bind_keys(cx: &mut App) {
    cx.bind_keys(default_bindings().as_keybindings(Some(DEFAULT_INPUT_CONTEXT)));
    cx.bind_keys([
        KeyBinding::new("tab", FocusNext, None),
        KeyBinding::new("shift-tab", FocusPrevious, None),
    ]);
    ai::bind_prompt_composer_keys(cx);
}

/// Adds Inter, Manrope, Bricolage Grotesque, and Montserrat to the text system.
///
/// [`init`] calls it with the `fonts` feature and logs a warning instead of failing, so a
/// rejected font falls back to the system font.
///
/// # Errors
///
/// Returns the text system's error when a font cannot be loaded.
#[cfg(feature = "fonts")]
pub fn register_fonts(cx: &App) -> gpui::Result<()> {
    cx.text_system()
        .add_fonts(lumen_gpui_theme::fonts::all_font_bytes())
}

/// A full-size element painted with the theme's canvas, ink, font, and text size, which moves focus
/// on [`FocusNext`] and [`FocusPrevious`]: the usual root of a Lumen window.
pub fn root(cx: &App) -> Div {
    let theme = cx.theme();

    div()
        .on_action(|_: &FocusNext, window, cx| window.focus_next(cx))
        .on_action(|_: &FocusPrevious, window, cx| window.focus_prev(cx))
        .size_full()
        .bg(theme.colors.canvas)
        .text_color(theme.colors.ink)
        .font_family(theme.font_family())
        .text_size(theme.text_size())
}

/// Everything an application usually imports.
pub mod prelude {
    pub use crate::{
        ActiveTheme as _, ApprovalCard, ApprovalCardResponse, ApprovalCardResponseDetail,
        ApprovalCardStatus, Badge, BadgeTone, Button, ButtonSize, ButtonVariant, LumenAssets,
        LumenGpuiOptions, LumenIcon, LumenTheme, LumenThemePicker, LumenThemeSelection,
        PromptComposer, PromptComposerEvent, PromptComposerSubmitDetail, Reasoning,
        ReasoningDisclosure, Spinner, Stat, StatTone, StatTrendTone, StatVariant, StreamMessage,
        StreamMessageStatus, ToolActivity, ToolActivityStatus, apply_palette, apply_preset,
        current_theme, set_preset, set_scheme, toggle_scheme,
    };
    pub use crate::{
        ChartTone, ColorScale, ColorScaleStop, DataLegend, GaugeChart, LegendItem,
        LegendOrientation, LegendValue, MetricBetter, MetricComparisonCard, ProgressRing,
        RadarChart, ScaleColor, SlopeChart, SlopeDatum, SummaryDatum, Treemap, WaffleChart,
    };
    pub use crate::{
        DotDensity, DotField, DotShape, DotStatus, DotStatusPattern, DotStatusSize, DotStatusState,
        DotStatusTone, DotSurface, DotSurfaceStatus, DotTone,
    };
    pub use crate::{
        Input, InputEvent, InputState, LumenFieldError, LumenFieldVariant, LumenFormErrors,
        LumenFormState, LumenFormSubmission, LumenFormSubmit, LumenTextField,
    };
    pub use crate::{
        MessageAction, MessageActions, MessageFeedback, PromptSuggestion, PromptSuggestionDetail,
        PromptSuggestions, SourceCitation, SourceCitationDetail,
    };
    pub use lumen_gpui_theme::prelude::*;
}
