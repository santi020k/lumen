//! Lumen UI for [`gpui-kit`](https://gpui-kit.com) desktop applications.
//!
//! `lumen-gpui` builds on the [`lumen_gpui_theme`] crate and adds what an app
//! on `gpui-kit` / `gpui-component` needs at runtime:
//!
//! - [`init`] sets up `gpui-kit`, registers Lumen's bundled fonts (with the `fonts` feature), and
//!   installs a preset.
//! - [`apply_preset`], [`apply_palette`], [`set_scheme`], and [`toggle_scheme`] switch themes
//!   live, and survive `gpui-component`'s system-appearance sync.
//! - [`apply_brand`] sets light and dark action colors on the installed theme.
//! - [`ImageComparison`] and [`StepNavigation`] support reviewing pairs of images and
//!   stepping through an ordered collection.
//! - [`CodeDiff`], [`ChangeMinimap`] and [`Filmstrip`] show file edits, change locations and
//!   ordered frames in review tools.
//! - [`LumenAssets`] serves the Lucide catalog next to `gpui-kit`'s own icons, and
//!   [`LumenIcon`] names a Lucide icon for `gpui-component`'s `Icon`.
//! - [`LumenThemePicker`] switches presets and light or dark mode.
//! - The [`ai`] widgets ([`Reasoning`], [`ToolActivity`], [`ApprovalCard`], [`StreamMessage`],
//!   [`PromptComposer`]) and [`Stat`] match Lumen's web, Dioxus, and native contracts.
//! - Core controls and surfaces ([`Button`], [`Badge`], [`Switch`], [`Input`], [`Spinner`],
//!   [`Card`], [`Segmented`], [`DropdownMenu`], [`Empty`], [`Alert`], [`Progress`], [`SidebarItem`],
//!   [`StatusDot`], [`Eyebrow`], [`Kbd`], [`Tree`]) follow the contracts of the Lumen components of the
//!   same names.
//! - Dot components draw with moving dots: [`DotField`] behind a welcome screen, [`DotSurface`] in
//!   place of pending content, [`DotStatus`] for loading and its result, and [`DotShape`] for text
//!   or a mark. They stay still when the user prefers reduced motion.
//! - [`LumenFieldVariant`] changes how an [`Input`] draws its frame. [`LumenFieldSet`] joins related
//!   fields in one frame, and [`LumenFormSection`] and [`LumenFormActions`] lay out the form.
//! - [`LumenTextField`] gives an [`Input`] a visible label, hint, required mark and inline error,
//!   and [`LumenFormState`] in the [`form`] module tracks a form's errors and pending submit.
//! - Summary charts ([`WaffleChart`], [`SlopeChart`], [`DataLegend`], [`RadarChart`],
//!   [`Treemap`], [`ColorScale`], [`GaugeChart`], [`ProgressRing`], [`MetricComparisonCard`])
//!   draw proportional dashboard visuals with visible, accessible values.
//!
//! ```no_run
//! use gpui_kit::{
//!     AppContext as _, Bounds, Context, IntoElement, ParentElement as _, Render, TaskExt as _,
//!     Window, WindowBounds, WindowOptions, div, px, size,
//! };
//! use lumen_gpui::prelude::*;
//!
//! struct Home;
//!
//! impl Render for Home {
//!     fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
//!         div().child(LumenThemePicker::new("theme"))
//!     }
//! }
//!
//! gpui_kit::application()
//!     .with_assets(LumenAssets)
//!     .run(|cx| {
//!         lumen_gpui::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
//!         let bounds = Bounds::centered(None, size(px(960.), px(640.)), cx);
//!         gpui_kit::open_window(
//!             WindowOptions {
//!                 window_bounds: Some(WindowBounds::Windowed(bounds)),
//!                 ..WindowOptions::default()
//!             },
//!             cx,
//!             |_, cx| cx.new(|_| Home),
//!         )
//!         .detach_and_log_err(cx);
//!     });
//! ```

pub mod ai;
mod assets;
mod components;
mod dots;
pub mod form;
#[cfg(feature = "icons")]
mod icon;
mod picker;
mod stat;
mod summary_charts;
mod summary_charts_model;
mod summary_charts_view;
mod theme;

use gpui::App;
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
pub use components::{
    Alert, AlertVariant, Badge, BadgeVariant, Button, ButtonSize, ButtonTone, ButtonVariant, Card,
    CardDensity, CardVariant, ChangeMarker, ChangeMinimap, CodeDiff, CodeDiffRow, CodeDiffState,
    ControlSize, DropdownMenu, DropdownMenuItem, Empty, EmptyVariant, Eyebrow, Filmstrip,
    FilmstripItem, ImageComparison, ImageComparisonMode, Input, InputEvent, InputState, Kbd,
    LumenFieldSet, LumenFieldSetItem, LumenFieldSpan, LumenFieldVariant, LumenFormActions,
    LumenFormSection, LumenTextField, Progress, Segmented, SelectOption, SidebarItem, Spinner,
    StatusDot, StatusDotTone, StepNavigation, Switch, Tree, TreeNode,
};
pub use dots::{
    DotDensity, DotField, DotShape, DotStatus, DotStatusPattern, DotStatusSize, DotStatusState,
    DotStatusTone, DotSurface, DotSurfaceStatus, DotTone,
};
pub use form::{
    LUMEN_FORM_FAILURE_MESSAGE, LumenFieldError, LumenFormErrors, LumenFormState,
    LumenFormSubmission, LumenFormSubmit,
};
#[cfg(feature = "icons")]
pub use icon::LumenIcon;
pub use picker::LumenThemePicker;
pub use stat::{Stat, StatTone, StatTrendTone, StatVariant};
pub use summary_charts_model::{
    ChartTone, LegendItem, LegendValue, MetricBetter, SlopeDatum, SummaryDatum,
};
pub use summary_charts_view::{
    ColorScale, ColorScaleStop, DataLegend, GaugeChart, LegendOrientation, MetricComparisonCard,
    ProgressRing, RadarChart, ScaleColor, SlopeChart, Treemap, WaffleChart,
};
pub use theme::{
    LumenBrandColors, LumenThemeError, LumenThemeSelection, apply_brand, apply_palette,
    apply_preset, current_theme, follow_system_appearance, set_preset, set_scheme, system_scheme,
    theme_mode, toggle_scheme,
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

/// Sets up `gpui-kit`, registers Lumen's fonts, and installs the Default preset in the system's
/// light or dark appearance. Call it once, first thing in the application's `run` callback.
///
/// # Panics
///
/// Panics only if the embedded theme data is corrupt, which the crate's tests rule out.
pub fn init(cx: &mut App) {
    init_with(LumenGpuiOptions::default(), cx);
}

/// [`init`] with a chosen preset and scheme.
///
/// # Panics
///
/// Panics only if the embedded theme data is corrupt, which the crate's tests rule out.
pub fn init_with(options: LumenGpuiOptions, cx: &mut App) {
    gpui_component::init(cx);

    #[cfg(feature = "fonts")]
    if let Err(error) = register_fonts(cx) {
        log::warn!("Lumen fonts were not registered, so themes use the system font: {error}");
    }

    let scheme = options.scheme.unwrap_or_else(|| system_scheme(cx));
    apply_preset(options.preset, scheme, cx).expect("embedded Lumen ThemeSet JSON is valid");
}

/// Adds Inter, Manrope, Bricolage Grotesque, Montserrat, Geist, and `JetBrains Mono` to the text system.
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

/// Everything an application usually imports.
pub mod prelude {
    #[cfg(feature = "icons")]
    pub use crate::LumenIcon;
    pub use crate::{
        Alert, AlertVariant, Badge, BadgeVariant, Button, ButtonSize, ButtonTone, ButtonVariant,
        Card, CardDensity, CardVariant, ChangeMarker, ChangeMinimap, CodeDiff, CodeDiffRow,
        CodeDiffState, ControlSize, DropdownMenu, DropdownMenuItem, Empty, EmptyVariant, Eyebrow,
        Filmstrip, FilmstripItem, ImageComparison, ImageComparisonMode, Input, InputEvent,
        InputState, Kbd, LumenFieldSet, LumenFieldSetItem, LumenFieldSpan, LumenFieldVariant,
        LumenFormActions, LumenFormSection, LumenTextField, Progress, Segmented, SelectOption,
        SidebarItem, Spinner, StatusDot, StatusDotTone, StepNavigation, Switch, Tree, TreeNode,
    };
    pub use crate::{
        ApprovalCard, ApprovalCardResponse, ApprovalCardResponseDetail, ApprovalCardStatus,
        LumenAssets, LumenBrandColors, LumenGpuiOptions, LumenThemePicker, LumenThemeSelection,
        PromptComposer, PromptComposerEvent, PromptComposerSubmitDetail, Reasoning,
        ReasoningDisclosure, Stat, StatTone, StatTrendTone, StatVariant, StreamMessage,
        StreamMessageStatus, ToolActivity, ToolActivityStatus, apply_brand, apply_palette,
        apply_preset, current_theme, set_preset, set_scheme, toggle_scheme,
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
        LumenFieldError, LumenFormErrors, LumenFormState, LumenFormSubmission, LumenFormSubmit,
    };
    pub use crate::{
        MessageAction, MessageActions, MessageFeedback, PromptSuggestion, PromptSuggestionDetail,
        PromptSuggestions, SourceCitation, SourceCitationDetail,
    };
    pub use lumen_gpui_theme::prelude::*;
}
