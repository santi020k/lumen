//! Row content components: `Avatar` sizes, the `Badge` info tone and status dot, and `Progress`
//! with a visible value. Each case matches lumen-react's `renderToStaticMarkup` output exactly
//! (see `tests/support/mod.rs` for the normalization rules).

// cspell:words valuetext

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{normalize_generated_ids, render, tokenize};

fn assert_react(dioxus: Element, react: &str) {
    let dioxus = render(dioxus);

    assert_eq!(
        tokenize(&normalize_generated_ids(&dioxus)),
        tokenize(&normalize_generated_ids(react)),
        "\n dioxus: {dioxus}\n  react: {react}"
    );
}

#[test]
fn avatar_sizes_match_lumen_react() {
    assert_react(
        rsx! { Avatar { class: "extra", fallback: "SL", size: AvatarSize::Sm } },
        r#"<span class="ui-avatar ui-avatar--sm extra"><span>SL</span></span>"#,
    );
    assert_react(
        rsx! { Avatar { fallback: "SL", size: AvatarSize::Md } },
        r#"<span class="ui-avatar"><span>SL</span></span>"#,
    );
    assert_react(
        rsx! { Avatar { alt: "Ada", size: AvatarSize::Lg, src: "/ada.png" } },
        r#"<span class="ui-avatar ui-avatar--lg"><img alt="Ada" src="/ada.png"/></span>"#,
    );
}

#[test]
fn badge_info_tone_and_status_dot_match_lumen_react() {
    assert_react(
        rsx! { Badge { variant: BadgeVariant::Info, "Beta" } },
        r#"<span class="ui-badge ui-badge--info" data-variant="info">Beta</span>"#,
    );
    assert_react(
        rsx! { Badge { class: "extra", dot: true, variant: BadgeVariant::Success, "Active" } },
        r#"<span class="ui-badge ui-badge--success extra" data-variant="success"><span aria-hidden="true" class="ui-status-dot"></span>Active</span>"#,
    );
}

#[test]
fn progress_values_match_lumen_react() {
    assert_react(
        rsx! { Progress { aria_label: "Upload", show_value: true, value: 62.4 } },
        r#"<div aria-valuemax="100" aria-valuemin="0" aria-valuenow="62.4" class="ui-progress ui-progress--with-value" role="progressbar" aria-label="Upload"><span class="ui-progress__track"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:62.4%"></span></span><span aria-hidden="true" class="ui-progress__value">62%</span></div>"#,
    );
    assert_react(
        rsx! { Progress { class: "extra", max: 5.0, show_value: true, value: 3.0, value_label: "3 of 5 files" } },
        r#"<div aria-valuemax="5" aria-valuemin="0" aria-valuenow="3" aria-valuetext="3 of 5 files" class="ui-progress ui-progress--with-value extra" role="progressbar"><span class="ui-progress__track"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:60%"></span></span><span aria-hidden="true" class="ui-progress__value">3 of 5 files</span></div>"#,
    );
    // An empty label falls back to the percentage, without an empty aria-valuetext.
    assert_react(
        rsx! { Progress { aria_label: "Upload", show_value: true, value: 62.4, value_label: "" } },
        r#"<div aria-valuemax="100" aria-valuemin="0" aria-valuenow="62.4" class="ui-progress ui-progress--with-value" role="progressbar" aria-label="Upload"><span class="ui-progress__track"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:62.4%"></span></span><span aria-hidden="true" class="ui-progress__value">62%</span></div>"#,
    );
    // Without `show_value`, the markup stays as before and `value_label` is ignored.
    assert_react(
        rsx! { Progress { value: 62.0, value_label: "Most of it" } },
        r#"<div aria-valuemax="100" aria-valuemin="0" aria-valuenow="62" class="ui-progress" role="progressbar"><span class="ui-progress__bar" data-slot="progress-indicator" style="width:62%"></span></div>"#,
    );
}
