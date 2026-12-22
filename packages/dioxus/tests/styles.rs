//! The embedded stylesheets: `LUMEN_CSS` leaves out the font faces, which the opt-in `fonts`
//! feature adds as `LUMEN_FONTS_CSS`.

use dioxus::prelude::*;
use lumen_dioxus::{LUMEN_CSS, LumenStyles};

/// The values of every `--ui-font`, `--ui-font-heading` and `--ui-font-mono` declaration.
fn font_stacks() -> Vec<&'static str> {
    let mut stacks = Vec::new();

    for property in ["--ui-font:", "--ui-font-heading:", "--ui-font-mono:"] {
        for declaration in LUMEN_CSS.split(property).skip(1) {
            let end = declaration.find(';').expect("font stack declaration end");

            stacks.push(declaration[..end].trim());
        }
    }

    stacks
}

#[test]
fn stylesheet_leaves_out_font_faces() {
    assert!(
        !LUMEN_CSS.contains("@font-face"),
        "font faces need the fonts feature"
    );
    assert!(
        !LUMEN_CSS.contains("data:font/woff2"),
        "LUMEN_CSS carries no font bytes"
    );
}

#[test]
fn font_stacks_fall_back_to_the_system_font() {
    let stacks = font_stacks();

    assert!(
        stacks.iter().any(|stack| stack.starts_with("\"Lumen ")),
        "{stacks:?}"
    );

    for stack in stacks {
        let fallback = stack.rsplit(',').next().unwrap_or(stack).trim();

        assert!(
            matches!(
                fallback,
                "sans-serif" | "serif" | "monospace" | "initial" | "inherit"
            ),
            "{stack} has no generic fallback"
        );
    }
}

#[test]
fn styles_embed_the_fonts_only_with_the_feature() {
    let html = dioxus_ssr::render_element(rsx! { LumenStyles {} });
    let fonts = cfg!(feature = "fonts");

    assert_eq!(html.matches("<style").count(), if fonts { 2 } else { 1 });
    assert_eq!(html.contains("@font-face"), fonts);
}

#[cfg(feature = "fonts")]
#[test]
fn fonts_stylesheet_declares_each_theme_face_once() {
    use lumen_dioxus::LUMEN_FONTS_CSS;

    let faces: Vec<&str> = LUMEN_FONTS_CSS.split("@font-face").skip(1).collect();
    let distinct: std::collections::HashSet<&str> = faces.iter().copied().collect();

    assert_eq!(faces.len(), 12);
    assert!(LUMEN_FONTS_CSS.contains("Lumen JetBrains Mono"));
    assert_eq!(distinct.len(), faces.len(), "a face is declared twice");

    for face in &faces {
        assert!(face.contains("data:font/woff2;base64,"), "{face:.120}");
    }

    for stack in font_stacks() {
        for family in stack
            .split(',')
            .map(str::trim)
            .filter(|family| family.starts_with("\"Lumen "))
        {
            assert!(
                LUMEN_FONTS_CSS.contains(&format!("font-family: {family};")),
                "no face for {family}"
            );
        }
    }
}
