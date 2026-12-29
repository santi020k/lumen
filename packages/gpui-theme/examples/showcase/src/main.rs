use std::borrow::Cow;
use std::rc::Rc;

use gpui_kit::component::alert::Alert;
use gpui_kit::component::button::{Button, ButtonVariants as _};
use gpui_kit::component::label::Label;
use gpui_kit::component::{ActiveTheme as _, Sizable as _, StyledExt as _, Theme, ThemeSet};
use gpui_kit::*;
use lumen_gpui_theme::fonts;
use lumen_gpui_theme::icons;
use lumen_gpui_theme::prelude::*;

struct LumenAssets;

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }

        gpui_kit::assets::Assets.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        if path == icons::ICON_ASSET_PREFIX || path == "icons/lumen" {
            return Ok(icons::icon_names()
                .map(|name| SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX)))
                .collect());
        }

        gpui_kit::assets::Assets.list(path)
    }
}

fn apply_lumen_theme(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
        .expect("embedded Lumen ThemeSet JSON parses into gpui-component ThemeSet");
    let target = gpui_component_theme_name(preset, scheme);

    if let Some(config) = set
        .themes
        .into_iter()
        .find(|theme| theme.name.as_ref() == target)
    {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}

/// Below this window width the preset sidebar becomes a top bar with a scrolling preset strip.
const COMPACT_WIDTH: f32 = 760.0;
const SWATCH_SIZE: f32 = 14.0;
const CHART_BAR_HEIGHT: f32 = 12.0;

fn is_compact(width: Pixels) -> bool {
    width < px(COMPACT_WIDTH)
}

/// A theme radius that never exceeds half the element's shorter side.
fn fitted_radius(radius: f32, side: f32) -> f32 {
    radius.clamp(0.0, side / 2.0)
}

/// The preset `delta` steps from `current`, wrapping around both ends.
fn step_preset(current: LumenPreset, delta: isize) -> LumenPreset {
    let all = LumenPreset::ALL;
    let len = all.len() as isize;
    let index = all
        .iter()
        .position(|&preset| preset == current)
        .unwrap_or(0) as isize;
    all[(index + delta).rem_euclid(len) as usize]
}

struct LumenShowcase {
    preset: LumenPreset,
    scheme: LumenScheme,
    clicks: usize,
    selected_swatch: Option<&'static str>,
}

impl LumenShowcase {
    fn new(cx: &mut Context<Self>) -> Self {
        let preset = LumenPreset::Studio;
        let scheme = LumenScheme::Dark;
        apply_lumen_theme(preset, scheme, cx);
        Self {
            preset,
            scheme,
            clicks: 0,
            selected_swatch: None,
        }
    }

    fn select_preset(&mut self, preset: LumenPreset, cx: &mut Context<Self>) {
        self.preset = preset;
        apply_lumen_theme(self.preset, self.scheme, cx);
        cx.notify();
    }

    fn toggle_scheme(&mut self, cx: &mut Context<Self>) {
        self.scheme = self.scheme.toggled();
        apply_lumen_theme(self.preset, self.scheme, cx);
        cx.notify();
    }

    fn preset_button(&self, preset: LumenPreset, cx: &mut Context<Self>) -> Button {
        let button = Button::new(SharedString::from(format!("preset-{}", preset.slug())))
            .small()
            .label(preset.display_name())
            .on_click(cx.listener(move |this, _, _, cx| {
                this.select_preset(preset, cx);
            }));

        if preset == self.preset {
            button.primary()
        } else {
            button.ghost()
        }
    }

    fn scheme_button(&self, cx: &mut Context<Self>) -> Button {
        Button::new("toggle-scheme")
            .outline()
            .small()
            .label(if self.scheme.is_dark() {
                "Switch to Light"
            } else {
                "Switch to Dark"
            })
            .on_click(cx.listener(|this, _, _, cx| {
                this.toggle_scheme(cx);
            }))
    }

    fn brand(&self) -> impl IntoElement {
        let brand = self.preset.spec(self.scheme).palette.brand;

        div()
            .h_flex()
            .items_center()
            .gap_2()
            .child(
                svg()
                    .path(icons::lucide::SPARKLES.asset_path())
                    .size(px(18.0))
                    .text_color(rgb(brand.to_u32_rgb())),
            )
            .child(Label::new("Lumen GPUI").font_semibold())
    }

    /// The wide layout: a fixed sidebar whose preset list scrolls on short windows.
    fn sidebar(&self, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let (sidebar_bg, sidebar_border, muted_fg) =
            (theme.sidebar, theme.sidebar_border, theme.muted_foreground);
        let presets: Vec<Button> = LumenPreset::ALL
            .iter()
            .map(|&preset| self.preset_button(preset, cx))
            .collect();

        div()
            .v_flex()
            .w(px(230.0))
            .flex_none()
            .h_full()
            .bg(sidebar_bg)
            .border_r_1()
            .border_color(sidebar_border)
            .p_4()
            .gap_2()
            .child(div().pb_2().child(self.brand()))
            .child(Label::new("Presets").text_xs().text_color(muted_fg))
            .child(
                div()
                    .id("preset-list")
                    .v_flex()
                    .flex_1()
                    .min_h_0()
                    .gap_1()
                    .overflow_y_scroll()
                    .children(presets),
            )
            .child(div().pt_2().child(self.scheme_button(cx)))
    }

    /// The compact layout: brand and scheme on one row, presets in a horizontal strip.
    fn top_bar(&self, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let (sidebar_bg, sidebar_border) = (theme.sidebar, theme.sidebar_border);
        let presets: Vec<Button> = LumenPreset::ALL
            .iter()
            .map(|&preset| self.preset_button(preset, cx))
            .collect();

        div()
            .v_flex()
            .w_full()
            .flex_none()
            .bg(sidebar_bg)
            .border_b_1()
            .border_color(sidebar_border)
            .px_4()
            .py_3()
            .gap_2()
            .child(
                div()
                    .h_flex()
                    .items_center()
                    .justify_between()
                    .gap_2()
                    .child(self.brand())
                    .child(self.scheme_button(cx)),
            )
            .child(
                div()
                    .id("preset-strip")
                    .h_flex()
                    .w_full()
                    .gap_1()
                    .pb_1()
                    .overflow_x_scroll()
                    .children(
                        presets
                            .into_iter()
                            .map(|button| div().flex_none().child(button)),
                    ),
            )
    }
}

impl Render for LumenShowcase {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let compact = is_compact(window.viewport_size().width);
        let spec = self.preset.spec(self.scheme);
        let navigation = if compact {
            self.top_bar(cx).into_any_element()
        } else {
            self.sidebar(cx).into_any_element()
        };
        let theme = cx.theme();
        let bg = theme.background;
        let fg = theme.foreground;
        let muted_fg = theme.muted_foreground;
        let border = theme.border;
        let selected_border = theme.primary;
        let popover_bg = theme.popover;
        let radius = px(spec.radii.lg);
        let chip_radius = px(spec.radii.sm);
        let swatch_radius = px(fitted_radius(spec.radii.sm, SWATCH_SIZE));
        let bar_radius = px(fitted_radius(spec.radii.full, CHART_BAR_HEIGHT));

        let swatch_items = [
            ("Canvas", spec.palette.canvas),
            ("Surface", spec.palette.surface),
            ("Muted", spec.palette.surface_muted),
            ("Primary", spec.palette.brand_solid),
            ("Brand", spec.palette.brand),
            ("Accent", spec.palette.accent),
            ("Success", spec.palette.success),
            ("Warning", spec.palette.warning),
            ("Danger", spec.palette.danger),
        ];

        let icon_names = ["sparkles", "search", "terminal", "shield-check", "layers"];
        let selected = self.selected_swatch.and_then(|name| {
            swatch_items
                .iter()
                .find(|(label, _)| *label == name)
                .copied()
        });
        let swatch_detail = match selected {
            Some((label, color)) => {
                format!("{label} · {} · click again to clear", color.to_hex_string())
            }
            None => "Click a swatch to inspect its token.".to_string(),
        };

        let shell = if compact {
            div().v_flex()
        } else {
            div().h_flex()
        };

        shell
            .size_full()
            .bg(bg)
            .text_color(fg)
            .child(navigation)
            .child(
                div()
                    .id("showcase-content")
                    .v_flex()
                    .flex_1()
                    .w_full()
                    .h_full()
                    .min_w_0()
                    .min_h_0()
                    .overflow_y_scroll()
                    .p(px(if compact { 16.0 } else { 24.0 }))
                    .gap_5()
                    .child(
                        div()
                            .h_flex()
                            .flex_wrap()
                            .items_center()
                            .justify_between()
                            .gap_3()
                            .pb_3()
                            .border_b_1()
                            .border_color(border)
                            .child(
                                div()
                                    .v_flex()
                                    .gap_1()
                                    .child(Label::new(spec.name).text_xl().font_semibold())
                                    .child(
                                        Label::new(format!(
                                            "{} · radius {}px / {}px · {:?}",
                                            spec.typography.sans_family,
                                            spec.radii.md,
                                            spec.radii.lg,
                                            spec.appearance.density,
                                        ))
                                        .text_sm()
                                        .text_color(muted_fg),
                                    ),
                            )
                            .child(
                                div()
                                    .h_flex()
                                    .flex_wrap()
                                    .gap_2()
                                    .child(
                                        Button::new("preset-previous")
                                            .ghost()
                                            .label("Previous preset")
                                            .on_click(cx.listener(|this, _, _, cx| {
                                                this.select_preset(
                                                    step_preset(this.preset, -1),
                                                    cx,
                                                );
                                            })),
                                    )
                                    .child(
                                        Button::new("action-secondary")
                                            .label("Next preset")
                                            .on_click(cx.listener(|this, _, _, cx| {
                                                this.select_preset(step_preset(this.preset, 1), cx);
                                            })),
                                    )
                                    .child(
                                        Button::new("action-primary")
                                            .primary()
                                            .label(format!("Run check ({})", self.clicks))
                                            .on_click(cx.listener(|this, _, _, cx| {
                                                this.clicks += 1;
                                                cx.notify();
                                            })),
                                    )
                                    .child(
                                        Button::new("action-danger")
                                            .danger()
                                            .label("Reset checks")
                                            .on_click(cx.listener(|this, _, _, cx| {
                                                this.clicks = 0;
                                                cx.notify();
                                            })),
                                    ),
                            ),
                    )
                    .child(
                        div()
                            .v_flex()
                            .gap_3()
                            .child(
                                Alert::info(
                                    "alert-info",
                                    "Loaded directly from lumen-gpui-theme embedded ThemeSet JSON.",
                                )
                                .title("Embedded theme data"),
                            )
                            .child(
                                Alert::success(
                                    "alert-success",
                                    "Preview 20 light and dark themes across ten presets.",
                                )
                                .title("Semantic tokens"),
                            ),
                    )
                    .child(
                        div()
                            .v_flex()
                            .gap_3()
                            .p_4()
                            .bg(popover_bg)
                            .border_1()
                            .border_color(border)
                            .rounded(radius)
                            .child(Label::new("Semantic palette & chart series").font_semibold())
                            .child(div().h_flex().flex_wrap().gap_2().children(
                                swatch_items.into_iter().map(|(label, color)| {
                                    let is_selected = self.selected_swatch == Some(label);

                                    div()
                                        .id(SharedString::from(format!(
                                            "swatch-{}",
                                            label.to_lowercase()
                                        )))
                                        .h_flex()
                                        .items_center()
                                        .gap_2()
                                        .px_2()
                                        .py_1()
                                        .border_1()
                                        .border_color(if is_selected {
                                            selected_border
                                        } else {
                                            border
                                        })
                                        .rounded(chip_radius)
                                        .cursor_pointer()
                                        .on_click(cx.listener(move |this, _, _, cx| {
                                            this.selected_swatch =
                                                if this.selected_swatch == Some(label) {
                                                    None
                                                } else {
                                                    Some(label)
                                                };
                                            cx.notify();
                                        }))
                                        .child(
                                            div()
                                                .size(px(SWATCH_SIZE))
                                                .rounded(swatch_radius)
                                                .bg(rgb(color.to_u32_rgb()))
                                                .border_1()
                                                .border_color(border),
                                        )
                                        .child(
                                            Label::new(format!(
                                                "{label} {}",
                                                color.to_hex_string()
                                            ))
                                            .text_xs(),
                                        )
                                }),
                            ))
                            .child(Label::new(swatch_detail).text_xs().text_color(muted_fg))
                            .child(
                                div()
                                    .h_flex()
                                    .flex_wrap()
                                    .items_center()
                                    .gap_2()
                                    .pt_1()
                                    .child(Label::new("Charts").text_xs().text_color(muted_fg))
                                    .children(spec.chart.series.into_iter().take(5).map(|color| {
                                        div()
                                            .w(px(36.0))
                                            .h(px(CHART_BAR_HEIGHT))
                                            .rounded(bar_radius)
                                            .bg(rgb(color.to_u32_rgb()))
                                    })),
                            ),
                    )
                    .child(
                        div()
                            .h_flex()
                            .flex_wrap()
                            .items_center()
                            .gap_4()
                            .p_4()
                            .bg(popover_bg)
                            .border_1()
                            .border_color(border)
                            .rounded(radius)
                            .child(
                                Label::new("Lumen Lucide AssetSource")
                                    .text_sm()
                                    .font_semibold(),
                            )
                            .children(icon_names.into_iter().map(|name| {
                                div()
                                    .h_flex()
                                    .items_center()
                                    .gap_1()
                                    .child(
                                        svg()
                                            .path(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX))
                                            .size(px(16.0))
                                            .text_color(fg),
                                    )
                                    .child(Label::new(name).text_xs().text_color(muted_fg))
                            })),
                    ),
            )
    }
}

fn main() {
    gpui_kit::application()
        .with_assets(LumenAssets)
        .run(move |cx| {
            gpui_kit::init(cx);
            let _ = cx.text_system().add_fonts(fonts::all_font_bytes());

            gpui_kit::open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(Bounds::centered(
                        None,
                        size(px(980.0), px(640.0)),
                        cx,
                    ))),
                    window_min_size: Some(size(px(360.0), px(480.0))),
                    titlebar: Some(TitlebarOptions {
                        title: Some("Lumen GPUI Theme Playground".into()),
                        ..TitlebarOptions::default()
                    }),
                    ..WindowOptions::default()
                },
                cx,
                |_, cx| cx.new(LumenShowcase::new),
            )
            .detach_and_log_err(cx);
        });
}

#[cfg(test)]
mod tests {
    use lumen_gpui_theme::palette::starters;

    use super::*;

    #[core::prelude::v1::test]
    fn all_lumen_theme_sets_deserialize_into_gpui_component() {
        for &preset in LumenPreset::ALL {
            let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
                .unwrap_or_else(|err| panic!("failed to parse {}: {err}", preset.slug()));
            assert_eq!(
                set.themes.len(),
                2,
                "{} must contain light and dark",
                preset.slug()
            );
            for scheme in LumenScheme::ALL {
                let expected = gpui_component_theme_name(preset, scheme);
                let found = set
                    .themes
                    .iter()
                    .find(|t| t.name.as_ref() == expected)
                    .unwrap_or_else(|| panic!("missing theme {expected} in {}", preset.slug()));
                assert!(
                    found.highlight.is_some(),
                    "missing highlight syntax theme in {expected}"
                );
                let highlight = found.highlight.as_ref().expect("highlight present");
                assert!(
                    highlight.syntax.keyword.is_some(),
                    "missing syntax.keyword in {expected}"
                );
                assert!(
                    highlight.syntax.string.is_some(),
                    "missing syntax.string in {expected}"
                );
                assert!(
                    found.colors.table.is_some(),
                    "missing table.background in {expected}"
                );
                assert!(
                    found.colors.tab_active.is_some(),
                    "missing tab.active.background in {expected}"
                );
            }
        }
    }

    #[core::prelude::v1::test]
    fn preset_steps_wrap_in_both_directions() {
        let all = LumenPreset::ALL;
        let first = all[0];
        let last = all[all.len() - 1];
        assert_eq!(step_preset(last, 1), first);
        assert_eq!(step_preset(first, -1), last);
        assert_eq!(step_preset(first, all.len() as isize), first);
        for &preset in all {
            assert_eq!(step_preset(step_preset(preset, 1), -1), preset);
        }
    }

    #[core::prelude::v1::test]
    fn theme_radii_fit_swatches_and_chart_bars() {
        assert_eq!(
            fitted_radius(9999.0, CHART_BAR_HEIGHT),
            CHART_BAR_HEIGHT / 2.0
        );
        assert_eq!(fitted_radius(0.0, SWATCH_SIZE), 0.0);
        assert_eq!(fitted_radius(-2.0, SWATCH_SIZE), 0.0);
        for &preset in LumenPreset::ALL {
            for scheme in LumenScheme::ALL {
                let spec = preset.spec(scheme);
                let radii = &spec.radii;
                let bar = fitted_radius(radii.full, CHART_BAR_HEIGHT);
                let swatch = fitted_radius(radii.sm, SWATCH_SIZE);
                assert!((0.0..=CHART_BAR_HEIGHT / 2.0).contains(&bar));
                assert!((0.0..=SWATCH_SIZE / 2.0).contains(&swatch));
                assert!(swatch <= radii.sm.max(0.0));
            }
        }
    }

    #[core::prelude::v1::test]
    fn narrow_windows_use_the_compact_navigation() {
        assert!(is_compact(px(COMPACT_WIDTH - 1.0)));
        assert!(!is_compact(px(COMPACT_WIDTH)));
        assert!(!is_compact(px(980.0)));
    }

    #[core::prelude::v1::test]
    fn custom_runtime_palette_deserializes_into_gpui_component() {
        let custom = create_palette(starters::clay());
        let json = custom.to_gpui_component_theme_set_json("Acme Clay", LumenPreset::Studio);
        let set: ThemeSet = serde_json::from_str(&json).expect("custom ThemeSet parses");
        assert_eq!(set.themes.len(), 2);
        assert_eq!(set.themes[0].name.as_ref(), "Acme Clay Light");
        assert_eq!(set.themes[1].name.as_ref(), "Acme Clay Dark");
        assert!(set.themes[0].highlight.is_some());
        assert!(set.themes[1].colors.table.is_some());
    }
}
