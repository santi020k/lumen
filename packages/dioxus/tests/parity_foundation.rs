//! Markup parity with `@santi020k/lumen-react` for the first wave: buttons, surfaces, feedback,
//! form basics, tabs, and icons. See `tests/support/mod.rs` for the normalization rules.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{Token, assert_group, tokenize};

const FIXTURES: &str = include_str!("fixtures/foundation.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    assert_group(FIXTURES, cases());
}

#[allow(clippy::too_many_lines)]
fn cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "alert-default",
            rsx! { Alert { "A new version is available." } },
        ),
        (
            "alert-destructive-glass",
            rsx! { Alert { glass: Glass::Subtle, variant: AlertVariant::Destructive, "Build failed." } },
        ),
        ("avatar-children", rsx! { Avatar { "SL" } }),
        ("avatar-fallback", rsx! { Avatar { fallback: "SL" } }),
        (
            "avatar-image",
            rsx! { Avatar { alt: "Santiago", src: "https://example.com/a.png" } },
        ),
        (
            "avatar-named-fallback",
            rsx! { Avatar { alt: "Santiago Lopez", fallback: "SL" } },
        ),
        ("badge-default", rsx! { Badge { "New" } }),
        (
            "badge-success-class",
            rsx! { Badge { class: "extra", variant: BadgeVariant::Success, "Paid" } },
        ),
        ("button-default", rsx! { Button { "Save" } }),
        (
            "button-destructive-lg",
            rsx! { Button { size: ButtonSize::Lg, variant: ButtonVariant::Destructive, "Delete" } },
        ),
        (
            "button-disabled",
            rsx! { Button { disabled: true, "Disabled" } },
        ),
        (
            "button-ghost-sm",
            rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Ghost, "Ghost" } },
        ),
        (
            "button-icon",
            rsx! { Button { aria_label: "Close", size: ButtonSize::Icon, variant: ButtonVariant::Outline, "x" } },
        ),
        (
            "button-link",
            rsx! { Button { variant: ButtonVariant::Link, "Learn more" } },
        ),
        (
            "button-loading",
            rsx! { Button { loading: true, "Saving" } },
        ),
        (
            "button-secondary-submit",
            rsx! { Button { class: "extra", r#type: "submit", variant: ButtonVariant::Secondary, "Send" } },
        ),
        (
            "card-full",
            rsx! {
                Card {
                    CardHeader {
                        CardTitle { "Title" }
                        CardDescription { "Description" }
                    }
                    CardContent { "Body" }
                    CardFooter { "Footer" }
                }
            },
        ),
        ("card-glass", rsx! { Card { glass: Glass::On, "Glass" } }),
        (
            "card-muted-compact",
            rsx! { Card { density: CardDensity::Compact, variant: CardVariant::Muted, "Muted" } },
        ),
        (
            "card-strong-glass-class",
            rsx! { Card { class: "extra", glass: Glass::Strong, "Strong" } },
        ),
        ("field-error-empty", rsx! { FieldError {} }),
        (
            "field-error-message",
            rsx! { FieldError { message: "Use at least 3 characters." } },
        ),
        (
            "field-plain",
            rsx! { Field { Label { r#for: "email", "Email" } } },
        ),
        (
            "field-invalid",
            rsx! { Field { control_id: "name", described_by: "name-hint", invalid: true, "x" } },
        ),
        (
            "field-span-full",
            rsx! { Field { span: FieldSpan::Full, "x" } },
        ),
        (
            "field-span-half",
            rsx! { Field { control_id: "expiry", span: FieldSpan::Half, "x" } },
        ),
        (
            "field-span-third",
            rsx! { Field { span: FieldSpan::Third, "x" } },
        ),
        (
            "icon-living-copy",
            rsx! { Icon { living: icons::LivingIconPreset::Copy, state: "copied", label: "Copied" } },
        ),
        ("icon-decorative", rsx! { Icon { name: "trash" } }),
        (
            "icon-labelled-lg",
            rsx! { Icon { label: "Search", icon: &icons::lucide::SEARCH, size: IconSize::Lg } },
        ),
        (
            "icon-missing-children",
            rsx! { Icon { class: "extra", name: "not-an-icon", "*" } },
        ),
        ("input-default", rsx! { Input { id: "email" } }),
        (
            "input-sm-email",
            rsx! { Input { placeholder: "you@example.com", r#type: "email", visual_size: ControlSize::Sm } },
        ),
        ("label-for", rsx! { Label { r#for: "email", "Email" } }),
        (
            "progress-62",
            rsx! { Progress { aria_label: "Upload", value: 62.0 } },
        ),
        (
            "progress-clamped",
            rsx! { Progress { max: 50.0, value: 80.0 } },
        ),
        (
            "progress-invalid",
            rsx! { Progress { max: -1.0, value: f64::NAN } },
        ),
        ("separator-horizontal", rsx! { Separator {} }),
        (
            "separator-vertical",
            rsx! { Separator { orientation: Orientation::Vertical } },
        ),
        ("spinner-hidden", rsx! { Spinner {} }),
        ("spinner-named", rsx! { Spinner { aria_label: "Loading" } }),
        (
            "tabs",
            rsx! {
                Tabs { default_value: "activity",
                    TabsList { aria_label: "Sections",
                        TabsTrigger { value: "overview", "Overview" }
                        TabsTrigger { value: "activity", "Activity" }
                        TabsTrigger { disabled: true, value: "settings", "Settings" }
                    }
                    TabsPanel { value: "overview", "One" }
                    TabsPanel { value: "activity", "Two" }
                    TabsPanel { value: "settings", "Three" }
                }
            },
        ),
        ("textarea-default", rsx! { Textarea { id: "bio" } }),
        ("textarea-rows", rsx! { Textarea { rows: 3 } }),
    ]
}

#[test]
fn invalid_field_wires_control_and_error() {
    let html = dioxus_ssr::render_element(rsx! {
        Field { control_id: "name", invalid: true,
            Input { id: "name" }
            FieldError { message: "Required." }
        }
    });

    assert!(html.contains(r#"aria-invalid="true""#), "{html}");
    assert!(html.contains(r#"aria-describedby="name-error""#), "{html}");
    assert!(html.contains(r#"id="name-error""#), "{html}");
}

#[test]
fn checkbox_and_switch_render_as_aria_buttons() {
    let html = dioxus_ssr::render_element(rsx! {
        Checkbox { default_checked: true, aria_label: "Remember me", name: "remember" }
        Checkbox { indeterminate: true, aria_label: "All rows" }
        Switch { aria_label: "Notifications", disabled: true }
    });

    let tokens = tokenize(&html);
    let opens: Vec<&Vec<(String, String)>> = tokens
        .iter()
        .filter_map(|token| match token {
            Token::Open(name, attributes) if name == "button" => Some(attributes),
            _ => None,
        })
        .collect();

    let get = |attributes: &[(String, String)], key: &str| {
        attributes
            .iter()
            .find(|(name, _)| name == key)
            .map(|(_, value)| value.clone())
    };

    assert_eq!(opens.len(), 3, "{html}");
    assert_eq!(get(opens[0], "role").as_deref(), Some("checkbox"));
    assert_eq!(get(opens[0], "aria-checked").as_deref(), Some("true"));
    assert_eq!(get(opens[0], "class").as_deref(), Some("ui-checkbox"));
    assert_eq!(get(opens[1], "aria-checked").as_deref(), Some("mixed"));
    assert_eq!(get(opens[2], "role").as_deref(), Some("switch"));
    assert_eq!(get(opens[2], "aria-checked").as_deref(), Some("false"));
    assert_eq!(get(opens[2], "disabled").as_deref(), Some(""));
    assert!(
        html.contains(r#"name="remember""#),
        "checked box submits its value: {html}"
    );
}

#[test]
fn stylesheet_has_aria_state_aliases() {
    for selector in [
        r#".ui-checkbox[aria-checked="true"]"#,
        r#".ui-checkbox[aria-checked="mixed"]"#,
        r#".ui-switch[aria-checked="true"]"#,
    ] {
        assert!(
            lumen_dioxus::LUMEN_CSS.contains(selector),
            "missing {selector}"
        );
    }

    assert!(
        !lumen_dioxus::LUMEN_CSS.contains("@import"),
        "stylesheet must be self-contained"
    );
}

#[test]
fn invalid_field_merges_the_app_description_with_the_error() {
    let html = dioxus_ssr::render_element(rsx! {
        Field { control_id: "name", invalid: true,
            Input { id: "name", aria_describedby: "name-hint" }
            Textarea { id: "bio", aria_describedby: "bio-hint name-error" }
            FieldError { message: "Required." }
        }
    });

    assert_eq!(html.matches("aria-describedby").count(), 2, "{html}");
    assert!(
        html.contains(r#"aria-describedby="name-hint name-error""#),
        "{html}"
    );
    assert!(
        html.contains(r#"aria-describedby="bio-hint name-error""#),
        "{html}"
    );
}
