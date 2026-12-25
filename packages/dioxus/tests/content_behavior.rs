//! Behavior of content components that lumen-react has no fixture for: Rust-only conveniences,
//! controlled states, and safety properties of the rendered markup.
// cspell:words Csvg

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn render(build: fn() -> Element) -> String {
    fn root(build: fn() -> Element) -> Element {
        build()
    }

    let mut dom = VirtualDom::new_with_props(root, build);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

#[test]
fn formatted_date_formats_iso_dates_without_intl() {
    let html = render(|| {
        rsx! { FormattedDate { date_time: "2026-12-01", date_style: FormattedDateStyle::Medium, "ignored" } }
    });
    assert!(html.contains(">Dec 1, 2026</time>"), "{html}");

    let html = render(|| {
        rsx! {
            FormattedDate {
                date_time: "2026-12-01T15:04:00Z",
                date_style: FormattedDateStyle::Long,
                time_style: FormattedDateTimeStyle::Short,
            }
        }
    });
    assert!(html.contains("December 1, 2026 at 3:04 PM"), "{html}");

    let html = render(|| {
        rsx! { FormattedDate { date_time: "not a date", date_style: FormattedDateStyle::Full, "Someday" } }
    });
    assert!(html.contains(">Someday</time>"), "{html}");
}

#[test]
fn qr_code_falls_back_to_children_when_the_value_does_not_fit() {
    let html = render(|| {
        rsx! { QRCode { value: "9".repeat(8000), span { "Too long" } } }
    });

    assert!(opening_tags(&html, "img").is_empty(), "{html}");
    assert!(html.contains("<span>Too long</span>"), "{html}");

    let url = qr_code_data_url("Lumen").unwrap_or_default();
    assert!(
        url.starts_with("data:image/svg+xml;utf8,%3Csvg%20xmlns"),
        "{url}"
    );
    assert_eq!(qr_code_data_url(&"9".repeat(8000)), None);
}

#[test]
fn qr_code_explains_a_value_that_does_not_fit_without_children() {
    let html = render(|| {
        rsx! { QRCode { value: "9".repeat(8000), show_value: false } }
    });

    assert!(html.contains("Unable to generate QR code"), "{html}");
    assert!(!html.contains("figcaption"), "{html}");
}

#[test]
fn qr_code_keeps_a_private_value_out_of_the_text() {
    let html = render(|| {
        rsx! {
            QRCode {
                value: "WIFI:T:WPA;S:Guest;P:secret-pass;;",
                label: "Join the guest Wi-Fi",
                caption: "Guest Wi-Fi",
            }
        }
    });

    assert_eq!(
        attribute(&opening_tags(&html, "img")[0], "alt").as_deref(),
        Some("Join the guest Wi-Fi")
    );
    assert!(html.contains(">Guest Wi-Fi</figcaption>"), "{html}");
    assert!(!html.contains("secret-pass"), "{html}");
}

#[test]
fn secret_value_keeps_the_value_out_of_the_hidden_markup() {
    let html = render(|| rsx! { SecretValue { label: "API key", value: "sk_live_secret" } });

    assert!(!html.contains("sk_live_secret"), "{html}");
    assert!(html.contains(r#"data-state="hidden""#), "{html}");
    assert!(
        opening_tags(&html, "button").len() == 1,
        "only the toggle renders while hidden"
    );
}

#[test]
fn image_comparison_follows_a_controlled_value_and_mode() {
    let html = render(|| {
        rsx! {
            ImageComparison {
                after: rsx! { img { alt: "After", src: "/a.png" } },
                before: rsx! { img { alt: "Before", src: "/b.png" } },
                label: "Compare",
                mode: ImageComparisonMode::After,
                value: 74.6,
            }
        }
    });
    let inputs = opening_tags(&html, "input");

    assert_eq!(attribute(&inputs[0], "value").as_deref(), Some("75"));
    assert_eq!(
        attribute(&inputs[0], "aria-valuetext").as_deref(),
        Some("75% After")
    );
    assert!(
        html.contains("--ui-image-comparison-position: 75%"),
        "{html}"
    );
    assert!(
        html.contains(r#"class="ui-image-comparison__before" hidden"#),
        "{html}"
    );
}

#[test]
fn media_viewport_renders_a_controlled_zoom() {
    let html = render(|| {
        rsx! {
            MediaViewport {
                label: "Map",
                value: MediaViewportValue { x: -1.0, y: 0.5, zoom: 3.0 },
                img { alt: "Map", src: "/map.png" }
            }
        }
    });

    assert!(html.contains(">300%</span>"), "{html}");
    assert!(html.contains("translate(-100%, 50%) scale(3)"), "{html}");
    assert!(html.contains("touch-action: none"), "{html}");

    let disabled: Vec<String> = opening_tags(&html, "button")
        .into_iter()
        .filter(|button| attribute(button, "disabled").is_some())
        .filter_map(|button| attribute(&button, "data-ui-media-viewport-action"))
        .collect();
    assert_eq!(disabled, vec!["left".to_string()]);
}

#[test]
fn testimonial_groups_render_repeated_authors() {
    let html = render(|| {
        rsx! {
            TestimonialGroup {
                items: vec![
                    TestimonialGroupItem::new("Ada Lovelace", "First"),
                    TestimonialGroupItem::new("Ada Lovelace", "Second"),
                ],
            }
        }
    });

    assert_eq!(opening_tags(&html, "figure").len(), 2);
    assert!(
        html.contains("--ui-testimonial-count: 2; --ui-testimonial-rows: 1"),
        "{html}"
    );
    assert!(
        !html.contains(r#"role="region""#),
        "unlabelled groups are not landmarks"
    );
}

#[test]
fn schedule_slots_drive_the_grid() {
    let events = vec![ScheduleEvent {
        id: "standup".into(),
        title: "Standup".into(),
        start: "2026-12-01T09:00:00Z".into(),
        end: "2026-12-01T09:15:00Z".into(),
        resource_id: None,
    }];
    let dates = vec!["2026-12-01".to_string(), "2026-12-02".to_string()];
    let slots = create_schedule_slots(&dates, &events, &[]);

    assert_eq!(slots.len(), 2);
    assert_eq!(slots[0].events.len(), 1);
    assert!(can_place_schedule_event(
        &events,
        &ScheduleEvent {
            id: "review".into(),
            start: "2026-12-01T09:15:00Z".into(),
            end: "2026-12-01T10:00:00Z".into(),
            ..ScheduleEvent::default()
        }
    ));
}

#[test]
fn code_blocks_wrap_without_a_scroll_region() {
    let html = render(|| {
        rsx! { lumen_dioxus::Code { code: "x", variant: CodeVariant::Block, wrap: true, recovery_label: "Copy manually" } }
    });
    let pre = opening_tags(&html, "pre");

    assert_eq!(attribute(&pre[0], "role"), None);
    assert!(
        opening_tags(&html, "textarea").is_empty(),
        "recovery shows only after a failure"
    );
}

#[test]
fn terminal_lines_skip_the_prompt_when_it_is_empty() {
    let html = render(|| {
        rsx! { Terminal { lines: vec![TerminalLine::command("ls")], prompt: "" } }
    });

    assert!(!html.contains("ui-terminal__prompt"), "{html}");
    assert_eq!(terminal_copy_value(&[TerminalLine::command("ls")]), "ls");
}
