//! Lumen UI on plain [GPUI Community Edition](https://gpui-ce.github.io) (`gpui-ce`).
//!
//! `gpui-component` pins Zed's `gpui-pre` snapshot, so its `ThemeSet` JSON cannot be applied to a
//! `gpui-ce` app. `lumen-gpui-theme` has no GPUI dependency, so its typed tokens, bundled fonts, and
//! Lucide SVGs work with any GPUI flavor. This example shows the three integration points:
//!
//! 1. [`LumenAssets`] serves the Lucide catalog through `gpui::AssetSource`.
//! 2. [`register_fonts`] adds the five bundled variable fonts to the text system.
//! 3. [`color`] converts a [`LumenColor`] token to a `gpui::Rgba`.

use std::borrow::Cow;

use gpui::{
    AnyElement, App, AssetSource, AsyncApp, Bounds, Context, FontWeight, Result, Rgba,
    SharedString, Window, WindowBounds, WindowOptions, div, prelude::*, px, rgba, size, svg,
};
use lumen_gpui_theme::prelude::*;
use lumen_gpui_theme::{fonts, icons};

/// Serves `icons/lumen/<name>.svg` from the bundled Lucide catalog.
pub struct LumenAssets;

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        Ok(icons::load_asset_path(path).map(Cow::Owned))
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        if !icons::ICON_ASSET_PREFIX.starts_with(path)
            && !path.starts_with(icons::ICON_ASSET_PREFIX)
        {
            return Ok(Vec::new());
        }

        Ok(icons::icon_names()
            .map(|name| SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX)))
            .collect())
    }
}

/// Registers Inter, Manrope, Bricolage Grotesque, Montserrat, and Geist with the app's text system.
///
/// # Errors
///
/// Returns the text system's error when a font cannot be loaded.
pub fn register_fonts(cx: &App) -> Result<()> {
    cx.text_system().add_fonts(fonts::all_font_bytes())
}

/// Converts a Lumen color token, including its alpha channel, to a GPUI color.
pub fn color(token: LumenColor) -> Rgba {
    rgba(token.to_u32_rgba())
}

/// Returns the asset path GPUI's `svg()` element loads for a Lucide icon name.
pub fn icon_path(name: &str) -> SharedString {
    SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX))
}

/// A window that previews every Lumen preset in light and dark on plain `gpui-ce` elements.
pub struct LumenCeExample {
    preset: LumenPreset,
    scheme: LumenScheme,
    approved: bool,
}

impl LumenCeExample {
    /// Starts on the dense Studio preset in dark mode.
    pub const fn new() -> Self {
        Self {
            preset: LumenPreset::Studio,
            scheme: LumenScheme::Dark,
            approved: false,
        }
    }

    fn spec(&self) -> &'static LumenThemeSpec {
        self.preset.spec(self.scheme)
    }

    fn preset_button(&self, preset: LumenPreset, cx: &mut Context<Self>) -> AnyElement {
        let spec = self.spec();
        let palette = spec.palette;
        let selected = preset == self.preset;
        let (background, foreground) = if selected {
            (palette.brand, palette.on_brand)
        } else {
            (palette.surface_muted, palette.ink_soft)
        };

        div()
            .id(SharedString::from(preset.slug()))
            .px(px(SPACING.md))
            .h(px(CONTROL.height_sm))
            .flex()
            .items_center()
            .rounded(px(control_radius(spec)))
            .bg(color(background))
            .text_color(color(foreground))
            .text_sm()
            .cursor_pointer()
            .hover(|style| style.opacity(0.9))
            .child(preset.display_name())
            .on_click(cx.listener(move |view, _event, _window, cx| {
                view.preset = preset;
                cx.notify();
            }))
            .into_any_element()
    }
}

impl Default for LumenCeExample {
    fn default() -> Self {
        Self::new()
    }
}

/// Pill presets round controls fully; the others use the medium radius.
fn control_radius(spec: &LumenThemeSpec) -> f32 {
    match spec.appearance.control_shape {
        LumenControlShape::Pill => spec.radii.full,
        // `LumenControlShape` is non-exhaustive: later shapes fall back to the medium radius.
        _ => spec.radii.md,
    }
}

fn swatch(label: &'static str, token: LumenColor, spec: &LumenThemeSpec) -> AnyElement {
    div()
        .flex()
        .flex_col()
        .gap(px(SPACING.xs))
        .child(
            div()
                .size(px(44.))
                .rounded(px(spec.radii.sm))
                .border(px(spec.appearance.border_width))
                .border_color(color(spec.palette.line))
                .bg(color(token)),
        )
        .child(
            div()
                .text_xs()
                .text_color(color(spec.palette.ink_muted))
                .child(label),
        )
        .into_any_element()
}

impl Render for LumenCeExample {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let spec = self.spec();
        let palette = spec.palette;
        let radius = control_radius(spec);
        let scheme_icon = if self.scheme.is_dark() { "sun" } else { "moon" };
        let presets: Vec<AnyElement> = LumenPreset::ALL
            .iter()
            .map(|&preset| self.preset_button(preset, cx))
            .collect();
        let (status_label, status_tone) = if self.approved {
            ("Approved", palette.success)
        } else {
            ("Waiting for review", palette.warning)
        };

        div()
            .size_full()
            .flex()
            .flex_col()
            .gap(px(SPACING.lg))
            .p(px(SPACING.xl))
            .bg(color(palette.canvas))
            .text_color(color(palette.ink))
            .font_family(spec.typography.sans_family)
            .text_size(px(spec.typography.font_size_base))
            .child(
                div()
                    .flex()
                    .items_center()
                    .justify_between()
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(SPACING.sm))
                            .child(
                                svg()
                                    .path(icon_path("palette"))
                                    .size(px(20.))
                                    .text_color(color(palette.brand)),
                            )
                            .child(
                                div()
                                    .text_xl()
                                    .font_weight(FontWeight(f32::from(
                                        spec.typography.heading_weight,
                                    )))
                                    .child(spec.name),
                            ),
                    )
                    .child(
                        div()
                            .id("scheme")
                            .size(px(CONTROL.height_sm))
                            .flex()
                            .items_center()
                            .justify_center()
                            .rounded(px(radius))
                            .border(px(spec.appearance.border_width))
                            .border_color(color(palette.line))
                            .bg(color(palette.surface))
                            .cursor_pointer()
                            .child(
                                svg()
                                    .path(icon_path(scheme_icon))
                                    .size(px(16.))
                                    .text_color(color(palette.ink)),
                            )
                            .on_click(cx.listener(|view, _event, _window, cx| {
                                view.scheme = view.scheme.toggled();
                                cx.notify();
                            })),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_wrap()
                    .gap(px(SPACING.sm))
                    .children(presets),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(SPACING.md))
                    .p(px(SPACING.lg))
                    .rounded(px(spec.radii.lg))
                    .border(px(spec.appearance.border_width))
                    .border_color(color(palette.line))
                    .bg(color(palette.surface))
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(SPACING.sm))
                            .child(
                                svg()
                                    .path(icon_path("bot"))
                                    .size(px(18.))
                                    .text_color(color(palette.accent)),
                            )
                            .child(
                                div()
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .child("Deploy the release branch"),
                            )
                            .child(
                                div()
                                    .px(px(SPACING.sm))
                                    .rounded(px(spec.radii.full))
                                    .bg(color(status_tone.with_alpha(40)))
                                    .text_xs()
                                    .child(status_label),
                            ),
                    )
                    .child(
                        div().text_color(color(palette.ink_soft)).child(
                            "The agent wants to push release/v6.0.0 and open the pull request.",
                        ),
                    )
                    .child(
                        div()
                            .flex()
                            .gap(px(SPACING.sm))
                            .child(
                                div()
                                    .id("approve")
                                    .px(px(SPACING.lg))
                                    .h(px(CONTROL.height_md))
                                    .flex()
                                    .items_center()
                                    .gap(px(SPACING.xs))
                                    .rounded(px(radius))
                                    .bg(color(palette.brand))
                                    .text_color(color(palette.on_brand))
                                    .cursor_pointer()
                                    .hover(|style| style.opacity(0.9))
                                    .child(
                                        svg()
                                            .path(icon_path("check"))
                                            .size(px(16.))
                                            .text_color(color(palette.on_brand)),
                                    )
                                    .child("Approve")
                                    .on_click(cx.listener(|view, _event, _window, cx| {
                                        view.approved = !view.approved;
                                        cx.notify();
                                    })),
                            )
                            .child(
                                div()
                                    .px(px(SPACING.lg))
                                    .h(px(CONTROL.height_md))
                                    .flex()
                                    .items_center()
                                    .rounded(px(radius))
                                    .bg(color(palette.brand_soft))
                                    .text_color(color(palette.brand))
                                    .child("Review changes"),
                            ),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_wrap()
                    .gap(px(SPACING.md))
                    .child(swatch("canvas", palette.canvas, spec))
                    .child(swatch("surface", palette.surface, spec))
                    .child(swatch("brand", palette.brand, spec))
                    .child(swatch("accent", palette.accent, spec))
                    .child(swatch("success", palette.success, spec))
                    .child(swatch("warning", palette.warning, spec))
                    .child(swatch("danger", palette.danger, spec))
                    .children(
                        ["chart 1", "chart 2", "chart 3", "chart 4"]
                            .into_iter()
                            .zip(spec.chart.series)
                            .map(|(label, series)| swatch(label, series, spec)),
                    ),
            )
    }
}

/// Registers the bundled fonts and opens the example window.
///
/// # Panics
///
/// Panics when the bundled fonts cannot be registered or the window cannot open.
pub fn run(cx: &mut App) {
    register_fonts(cx).expect("bundled Lumen fonts load into the gpui-ce text system");

    // gpui-ce 0.3.0 runs this launch callback on macOS while it still holds its platform lock, so
    // opening a window here deadlocks (fixed on gpui-ce main). Open it on the next main-thread turn.
    cx.spawn(async |cx: &mut AsyncApp| cx.update(open_window))
        .detach();
}

fn open_window(cx: &mut App) {
    let bounds = Bounds::centered(None, size(px(760.), px(560.)), cx);

    cx.open_window(
        WindowOptions::default().window_bounds(WindowBounds::Windowed(bounds)),
        |_window, cx| cx.new(|_cx| LumenCeExample::new()),
    )
    .expect("gpui-ce opens the Lumen example window");
    cx.activate(true);
}
