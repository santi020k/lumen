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

struct LumenShowcase {
    preset: LumenPreset,
    scheme: LumenScheme,
    clicks: usize,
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
}

impl Render for LumenShowcase {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let spec = self.preset.spec(self.scheme);
        let theme = cx.theme();
        let bg = theme.background;
        let fg = theme.foreground;
        let muted_fg = theme.muted_foreground;
        let border = theme.border;
        let sidebar_bg = theme.sidebar;
        let sidebar_border = theme.sidebar_border;
        let popover_bg = theme.popover;
        let radius = px(spec.radii.md);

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

        div()
            .h_flex()
            .size_full()
            .bg(bg)
            .text_color(fg)
            .child(
                div()
                    .v_flex()
                    .w(px(230.0))
                    .h_full()
                    .bg(sidebar_bg)
                    .border_r_1()
                    .border_color(sidebar_border)
                    .p_4()
                    .gap_2()
                    .child(
                        div()
                            .h_flex()
                            .items_center()
                            .gap_2()
                            .pb_2()
                            .child(
                                svg()
                                    .path(icons::lucide::SPARKLES.asset_path())
                                    .size(px(18.0))
                                    .text_color(rgb(spec.palette.brand.to_u32_rgb())),
                            )
                            .child(Label::new("Lumen GPUI").font_semibold()),
                    )
                    .child(Label::new("Presets").text_xs().text_color(muted_fg))
                    .children(LumenPreset::ALL.iter().map(|&preset| {
                        let is_active = preset == self.preset;
                        let button =
                            Button::new(SharedString::from(format!("preset-{}", preset.slug())))
                                .small()
                                .label(preset.display_name())
                                .on_click(cx.listener(move |this, _, _, cx| {
                                    this.select_preset(preset, cx);
                                }));

                        if is_active {
                            button.primary()
                        } else {
                            button.ghost()
                        }
                    }))
                    .child(div().flex_1())
                    .child(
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
                            })),
                    ),
            )
            .child(
                div()
                    .v_flex()
                    .flex_1()
                    .h_full()
                    .p_6()
                    .gap_5()
                    .child(
                        div()
                            .h_flex()
                            .items_center()
                            .justify_between()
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
                                    .gap_2()
                                    .child(
                                        Button::new("action-secondary")
                                            .label("Secondary")
                                            .on_click(cx.listener(|this, _, _, cx| {
                                                this.clicks += 1;
                                                cx.notify();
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
                                    .child(Button::new("action-danger").danger().label("Delete")),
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
                                    "Preview 18 light and dark themes across nine presets.",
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
                                    div()
                                        .h_flex()
                                        .items_center()
                                        .gap_2()
                                        .px_2()
                                        .py_1()
                                        .border_1()
                                        .border_color(border)
                                        .rounded(px(spec.radii.sm))
                                        .child(
                                            div()
                                                .size(px(14.0))
                                                .rounded(px(3.0))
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
                            .child(
                                div()
                                    .h_flex()
                                    .items_center()
                                    .gap_2()
                                    .pt_1()
                                    .child(Label::new("Charts").text_xs().text_color(muted_fg))
                                    .children(spec.chart.series.into_iter().take(5).map(|color| {
                                        div()
                                            .w(px(36.0))
                                            .h(px(12.0))
                                            .rounded(px(999.0))
                                            .bg(rgb(color.to_u32_rgb()))
                                    })),
                            ),
                    )
                    .child(
                        div()
                            .h_flex()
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
