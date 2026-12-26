//! Integration tests verifying all generated GPUI presets, contrast ratios, custom palettes,
//! bundled variable fonts, and Lucide SVG assets.

use lumen_gpui_theme::palette::starters;
use lumen_gpui_theme::prelude::*;

#[test]
fn all_presets_and_schemes_pass_color_and_contrast_invariants() {
    for &preset in LumenPreset::ALL {
        assert_eq!(LumenPreset::from_slug(preset.slug()), Some(preset));
        let json = preset.theme_set_json();
        assert!(json.contains("\"author\": \"Lumen UI\""));
        assert!(json.contains("\"themes\": ["));
        assert!(json.contains("\"table.head.background\""));
        assert!(json.contains("\"tab.active.background\""));
        assert!(json.contains("\"switch.background\""));
        assert!(json.contains("\"highlight\""));
        assert!(json.contains("\"editor.background\""));
        assert!(json.contains("\"keyword\""));

        for scheme in LumenScheme::ALL {
            let spec = preset.spec(scheme);
            assert_eq!(spec.preset, preset);
            assert_eq!(spec.scheme, scheme);
            assert_eq!(spec.name, gpui_component_theme_name(preset, scheme));

            assert!(
                json.contains(&format!("\"name\": \"{}\"", spec.name)),
                "missing theme name {} in {} JSON",
                spec.name,
                preset.slug()
            );
            assert!(
                json.contains(&spec.palette.canvas.to_hex_string()),
                "missing canvas hex {} in {} JSON",
                spec.palette.canvas.to_hex_string(),
                spec.name
            );
            assert!(
                json.contains(&spec.palette.brand_solid.to_hex_string()),
                "missing brand_solid hex {} in {} JSON",
                spec.palette.brand_solid.to_hex_string(),
                spec.name
            );

            assert!(
                spec.palette.ink.contrast_ratio(spec.palette.canvas) >= 4.5,
                "{}: ink on canvas contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.palette.ink.contrast_ratio(spec.palette.surface) >= 4.5,
                "{}: ink on surface contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.palette
                    .on_brand
                    .contrast_ratio(spec.palette.brand_solid)
                    >= 4.5,
                "{}: on_brand on brand_solid contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.palette.on_danger.contrast_ratio(spec.palette.danger) >= 4.5,
                "{}: on_danger on danger contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.on_success.contrast_ratio(spec.palette.success) >= 4.5,
                "{}: on_success on success contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.on_warning.contrast_ratio(spec.palette.warning) >= 4.5,
                "{}: on_warning on warning contrast below WCAG AA",
                spec.name
            );
            assert!(
                spec.on_info.contrast_ratio(spec.palette.accent) >= 4.5,
                "{}: on_info on accent contrast below WCAG AA",
                spec.name
            );

            let [h, s, l, a] = spec.palette.brand.to_hsla();
            assert!((0.0..=1.0).contains(&h));
            assert!((0.0..=1.0).contains(&s));
            assert!((0.0..=1.0).contains(&l));
            assert!((a - 1.0).abs() < f32::EPSILON);
        }
    }
}

#[test]
fn color_packing_matches_gpui_rgb_and_rgba_conventions() {
    let color = LumenColor::rgb(0x12, 0x34, 0x56);
    assert_eq!(color.to_u32_rgb(), 0x0012_3456);
    assert_eq!(color.to_u32_rgba(), 0x1234_56FF);
    assert_eq!(color.with_alpha(0x80).to_u32_rgba(), 0x1234_5680);
}

#[test]
fn preset_list_is_a_slice_with_each_preset_once() {
    // A slice rather than a fixed-length array, so a minor release can add a preset.
    let presets: &'static [LumenPreset] = LumenPreset::ALL;
    assert_eq!(presets.len(), 10);

    for (index, preset) in presets.iter().enumerate() {
        assert!(
            !presets[..index].contains(preset),
            "{} is listed twice",
            preset.slug()
        );
    }
}

#[test]
fn studio_preset_preserves_dense_desktop_defaults() {
    let studio_dark = LumenPreset::Studio.dark();
    assert_eq!(studio_dark.appearance.density, LumenDensity::Compact);
    assert!(studio_dark.appearance.flat_cards);
    assert!(!studio_dark.appearance.shadows_enabled);
    assert_eq!(studio_dark.typography.sans_family, "Inter");
    assert_eq!(
        studio_dark.control().disabled_opacity.to_bits(),
        CONTROL.disabled_opacity.to_bits()
    );
    assert_eq!(studio_dark.spacing().md.to_bits(), SPACING.md.to_bits());
}

#[test]
fn mono_preserves_square_controls_and_monospaced_type() {
    for scheme in LumenScheme::ALL {
        let spec = LumenPreset::Mono.spec(scheme);
        assert_eq!(spec.typography.sans_family, "JetBrains Mono");
        assert_eq!(spec.typography.mono_family, "JetBrains Mono");
        assert_eq!(spec.appearance.density, LumenDensity::Compact);
        assert!(spec.appearance.flat_cards);
        assert!(!spec.appearance.shadows_enabled);
        assert_eq!(spec.radii.md.to_bits(), 0.0_f32.to_bits());
    }
}

#[test]
fn dots_uses_pill_controls_in_both_schemes() {
    assert_eq!(LumenPreset::from_slug(" Dots "), Some(LumenPreset::Dots));
    assert_eq!(LumenPreset::Dots.display_name(), "Dots");
    for scheme in LumenScheme::ALL {
        let spec = LumenPreset::Dots.spec(scheme);
        assert_eq!(spec.typography.sans_family, "Geist");
        assert_eq!(spec.appearance.control_shape, LumenControlShape::Pill);
    }
}

#[test]
fn aura_preset_glows_with_geist_and_a_solid_brand_fill() {
    assert_eq!(LumenPreset::from_slug(" Aura "), Some(LumenPreset::Aura));
    assert_eq!(LumenPreset::Aura.slug(), "aura");
    assert_eq!(LumenPreset::Aura.display_name(), "Aura");

    let json = LumenPreset::Aura.theme_set_json();
    assert!(json.contains("\"name\": \"Lumen Aura\""));
    // gpui-component colors are flat, so the web brand gradient falls back to `brand_solid`.
    assert!(!json.contains("gradient"));

    for scheme in LumenScheme::ALL {
        let spec = LumenPreset::Aura.spec(scheme);
        assert_eq!(spec.appearance.elevation, LumenElevation::Glow);
        assert!(spec.appearance.shadows_enabled);
        assert!(!spec.appearance.flat_cards);
        assert_eq!(spec.appearance.control_shape, LumenControlShape::Rounded);
        assert_eq!(spec.appearance.density, LumenDensity::Comfortable);
        assert_eq!(spec.typography.sans_family, "Geist");
        assert_eq!(spec.typography.heading_weight, 600);
        let primary = format!(
            "\"button.primary.background\": \"{}\"",
            spec.palette.brand_solid.to_hex_string()
        );
        assert!(
            json.contains(&primary),
            "{}: primary buttons fall back to brand_solid",
            spec.name
        );
    }
}

#[test]
fn custom_palette_builder_enforces_wcag_aa_and_aaa_and_exports_json() {
    let cases = [
        (
            "Cobalt AA",
            LumenPaletteSeeds::from_hex("#2563EB").expect("valid hex"),
            4.5,
        ),
        (
            "Emerald AAA",
            LumenPaletteSeeds::from_hex("#10B981")
                .expect("valid hex")
                .with_contrast(LumenPaletteContrast::Aaa),
            7.0,
        ),
        ("Field", starters::field(), 4.5),
        ("Clay", starters::clay(), 4.5),
        ("KinJar", starters::kinjar(), 4.5),
        ("Studio Ink", starters::studio(), 4.5),
    ];

    for (name, seeds, minimum) in cases {
        let generated = create_palette(seeds);
        for scheme in LumenScheme::ALL {
            let palette = generated.for_scheme(scheme);
            assert!(
                palette.ink.contrast_ratio(palette.canvas) >= minimum,
                "{name} ({scheme:?}): ink on canvas below {minimum}"
            );
            assert!(
                palette.ink.contrast_ratio(palette.surface) >= minimum,
                "{name} ({scheme:?}): ink on surface below {minimum}"
            );
            assert!(
                palette.on_brand.contrast_ratio(palette.brand_solid) >= minimum,
                "{name} ({scheme:?}): on_brand on brand_solid below {minimum}"
            );
            assert!(
                palette.on_danger.contrast_ratio(palette.danger) >= minimum,
                "{name} ({scheme:?}): on_danger on danger below {minimum}"
            );
        }

        let json = generated.to_gpui_component_theme_set_json(name, LumenPreset::Studio);
        assert!(json.contains(&format!("\"name\": \"{name} Light\"")));
        assert!(json.contains(&format!("\"name\": \"{name} Dark\"")));
        assert!(json.contains("\"table.head.background\""));
        assert!(json.contains("\"highlight\""));
    }

    let escaped = create_palette(starters::clay())
        .to_gpui_component_theme_set_json("Brand \"Studio\" \\ v6", LumenPreset::Studio);
    assert!(escaped.contains("Brand \\\"Studio\\\" \\\\ v6 Light"));
}

#[cfg(feature = "fonts")]
#[test]
fn fonts_feature_embeds_valid_truetype_binaries() {
    use lumen_gpui_theme::fonts;

    // A slice rather than a fixed-length array, so a minor release can add a font.
    let faces: &'static [fonts::LumenFontFace] = fonts::ALL;
    assert_eq!(faces.len(), 6);
    assert_eq!(fonts::all_font_bytes().len(), 6);
    assert_eq!(
        fonts::font_for_preset(LumenPreset::Mono).family,
        "JetBrains Mono"
    );
    assert_eq!(
        fonts::font_for_preset(LumenPreset::Luminous).family,
        "Manrope"
    );
    assert_eq!(
        fonts::font_for_preset(LumenPreset::Signal).family,
        "Bricolage Grotesque"
    );
    assert_eq!(
        fonts::font_for_preset(LumenPreset::Classic).family,
        "Montserrat"
    );
    assert_eq!(fonts::font_for_preset(LumenPreset::Studio).family, "Inter");
    assert_eq!(fonts::font_for_preset(LumenPreset::Aura).family, "Geist");
    assert_eq!(fonts::font_for_preset(LumenPreset::Aura).id, "geist");

    for &preset in LumenPreset::ALL {
        let face = fonts::font_for_preset(preset);
        assert!(
            fonts::ALL.contains(&face),
            "{} font is bundled",
            preset.slug()
        );
        assert_eq!(
            face.family,
            preset.light().typography.sans_family,
            "{} font matches its typography tokens",
            preset.slug()
        );
    }

    for face in fonts::ALL {
        assert!(
            face.bytes.len() > 50_000,
            "{} looks truncated",
            face.file_name
        );
        // TrueType SFNT header magic: 0x00010000
        assert_eq!(
            &face.bytes[0..4],
            &[0x00, 0x01, 0x00, 0x00],
            "{} must start with TrueType magic bytes",
            face.file_name
        );
    }
}

#[cfg(feature = "icons")]
#[test]
fn icons_feature_renders_valid_lucide_svg_assets() {
    use lumen_gpui_theme::icons;

    assert_eq!(icons::icon("search"), Some(&icons::lucide::SEARCH));
    assert_eq!(icons::icon("ArrowDown"), icons::icon("arrow-down"));
    assert!(icons::icon_names().count() > 1000);

    let svg = icons::lucide::SEARCH.to_svg_string();
    assert!(svg.starts_with("<svg xmlns=\"http://www.w3.org/2000/svg\""));
    assert!(svg.ends_with("</svg>"));
    assert!(svg.contains("stroke=\"currentColor\""));

    let bytes = icons::load_asset_path(&icons::lucide::SEARCH.asset_path())
        .expect("canonical asset path resolves");
    assert_eq!(bytes, svg.into_bytes());
    assert_eq!(icons::load_asset_path("images/logo.png"), None);
}

#[test]
fn runtime_and_generated_colors_are_interchangeable() {
    let color: lumen_gpui_theme::LumenOwnedColor = LumenColor::rgb(17, 34, 51);
    assert_eq!(LumenColor::from_hex("#123"), Some(color));
    assert_eq!(color.to_hex_string(), "#112233");
    assert_eq!(LumenColor::from_hex("#a\u{e9}abc"), None);
    assert_eq!(LumenColor::from_hex("#+1+2+3"), None);
}
