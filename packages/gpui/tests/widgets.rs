//! Renders lumen-gpui in gpui-kit's headless test windows and drives it like a person would.

mod common;

use std::cell::RefCell;
use std::rc::Rc;

use gpui_kit::component::{ActiveTheme as _, Theme, ThemeMode};
use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _,
    Render, TestAppContext, Window, div, px, size,
};
use lumen_gpui::prelude::*;
use lumen_gpui_theme::palette::starters;

fn open<V: Render>(
    cx: &mut TestAppContext,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V>,
) -> (AnyWindowHandle, Entity<V>) {
    common::open_window(cx, Some(size(px(900.), px(700.))), build)
}

fn init(cx: &mut TestAppContext, preset: LumenPreset, scheme: LumenScheme) {
    cx.update(|cx| lumen_gpui::init_with(LumenGpuiOptions::new(preset).scheme(scheme), cx));
}

fn theme_name(cx: &mut TestAppContext) -> String {
    cx.read(|cx| cx.theme().theme_name().to_string())
}

#[gpui_kit::test]
fn init_installs_the_preset_and_survives_mode_changes(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Studio, LumenScheme::Dark);

    let selection = cx.read(current_theme);
    assert_eq!(selection.preset, LumenPreset::Studio);
    assert_eq!(selection.scheme, LumenScheme::Dark);
    assert_eq!(selection.custom, None);
    assert_eq!(theme_name(cx), "Lumen Studio Dark");

    cx.update(|cx| set_scheme(LumenScheme::Light, cx));
    assert_eq!(theme_name(cx), "Lumen Studio Light");

    // gpui-component's own mode switch, as system-appearance sync does, keeps Lumen's colors.
    cx.update(|cx| Theme::change(ThemeMode::Dark, None, cx));
    assert_eq!(theme_name(cx), "Lumen Studio Dark");

    cx.update(|cx| set_preset(LumenPreset::Paper, cx))
        .expect("the Paper preset installs");
    let selection = cx.read(current_theme);
    assert_eq!(selection.preset, LumenPreset::Paper);
    assert_eq!(
        selection.scheme,
        LumenScheme::Light,
        "set_scheme recorded light"
    );
    assert_eq!(theme_name(cx), "Lumen Paper Light");

    cx.update(toggle_scheme);
    assert_eq!(cx.read(current_theme).scheme, LumenScheme::Dark);
    assert_eq!(theme_name(cx), "Lumen Paper Dark");
}

#[gpui_kit::test]
fn every_preset_installs_in_both_schemes(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);

    for &preset in LumenPreset::ALL {
        for scheme in LumenScheme::ALL {
            cx.update(|cx| apply_preset(preset, scheme, cx))
                .expect("every embedded preset installs");
            assert_eq!(
                theme_name(cx),
                gpui_component_theme_name(preset, scheme),
                "{} {}",
                preset.slug(),
                scheme.as_str()
            );
            assert_eq!(cx.read(|cx| cx.theme().is_dark()), scheme.is_dark());
        }
    }
}

#[gpui_kit::test]
fn custom_palettes_install_under_their_name(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);
    let palette = create_palette(starters::clay());

    cx.update(|cx| {
        apply_palette(
            "Acme",
            &palette,
            LumenPreset::Studio,
            LumenScheme::Light,
            cx,
        )
    })
    .expect("a generated palette installs");

    let selection = cx.read(current_theme);
    assert_eq!(selection.custom.as_deref(), Some("Acme"));
    assert_eq!(selection.preset, LumenPreset::Studio);
    assert_eq!(theme_name(cx), "Acme Light");

    cx.update(toggle_scheme);
    assert_eq!(theme_name(cx), "Acme Dark");
}

struct PickerView {
    changes: Rc<RefCell<Vec<LumenThemeSelection>>>,
}

impl Render for PickerView {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        let changes = Rc::clone(&self.changes);
        div().child(
            LumenThemePicker::new("picker").on_change(move |selection, _, _| {
                changes.borrow_mut().push(selection.clone());
            }),
        )
    }
}

#[gpui_kit::test]
fn the_picker_switches_presets_and_schemes(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);
    let changes = Rc::new(RefCell::new(Vec::new()));
    let recorded = Rc::clone(&changes);
    let (window, _) = open(cx, |_, cx| cx.new(|_| PickerView { changes: recorded }));

    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(
            window.within("picker").find("default").checked(),
            Some(true)
        );
        assert_eq!(window.within("picker").find("paper").checked(), Some(false));

        window.within("picker").click("paper", cx);
        assert_eq!(window.within("picker").find("paper").checked(), Some(true));
        assert_eq!(
            window.within("picker").find("default").checked(),
            Some(false)
        );

        window.within("picker").click("scheme", cx);
    })
    .expect("the window is open");

    let selection = cx.read(current_theme);
    assert_eq!(selection.preset, LumenPreset::Paper);
    assert_eq!(selection.scheme, LumenScheme::Dark);
    assert_eq!(theme_name(cx), "Lumen Paper Dark");

    let changes = changes.borrow();
    assert_eq!(changes.len(), 2);
    assert_eq!(changes[0].preset, LumenPreset::Paper);
    assert_eq!(changes[0].scheme, LumenScheme::Light);
    assert_eq!(changes[1].scheme, LumenScheme::Dark);
}

struct ApprovalView {
    status: ApprovalCardStatus,
    responses: Vec<ApprovalCardResponseDetail>,
}

impl Render for ApprovalView {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div().child(
            ApprovalCard::new("deploy", "Deploy the release branch", "req-42")
                .status(self.status)
                .on_response(
                    cx.listener(|view, detail: &ApprovalCardResponseDetail, _, cx| {
                        view.responses.push(detail.clone());
                        view.status = detail.response.resulting_status();
                        cx.notify();
                    }),
                )
                .child("Push release/v6.0.0 and open the pull request."),
        )
    }
}

#[gpui_kit::test]
fn the_approval_card_emits_one_decision(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);
    let (window, view) = open(cx, |_, cx| {
        cx.new(|_| ApprovalView {
            status: ApprovalCardStatus::Pending,
            responses: Vec::new(),
        })
    });

    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        // Snapshots report `disabled` only when the control is disabled.
        assert_eq!(window.within("deploy").find("approve").disabled(), None);

        window.within("deploy").click("approve", cx);
        window.render_frame(cx);
        assert_eq!(
            window.within("deploy").find("approve").disabled(),
            Some(true)
        );
        assert_eq!(
            window.within("deploy").find("reject").disabled(),
            Some(true)
        );

        // A decided request ignores further clicks.
        window.within("deploy").click("reject", cx);
    })
    .expect("the window is open");

    cx.read(|cx| {
        let view = view.read(cx);
        assert_eq!(view.status, ApprovalCardStatus::Approved);
        assert_eq!(
            view.responses,
            vec![ApprovalCardResponseDetail {
                request_id: "req-42".to_string(),
                response: ApprovalCardResponse::Approve,
            }]
        );
    });
}

struct RunView {
    reasoning: ReasoningDisclosure,
    tool_open: bool,
}

impl Render for RunView {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                Reasoning::new("reasoning", "Thinking…")
                    .disclosure(&self.reasoning)
                    .on_toggle(cx.listener(|view, _: &bool, _, cx| {
                        view.reasoning.toggle();
                        cx.notify();
                    }))
                    .child("Comparing the two migration plans."),
            )
            .child(
                ToolActivity::new("search", "Searched the docs")
                    .status(ToolActivityStatus::Success)
                    .open(self.tool_open)
                    .on_toggle(cx.listener(|view, open: &bool, _, cx| {
                        view.tool_open = *open;
                        cx.notify();
                    }))
                    .child("3 results"),
            )
            .child(ToolActivity::new("lint", "Ran the linter").status(ToolActivityStatus::Running))
    }
}

#[gpui_kit::test]
fn disclosures_follow_streaming_and_the_person(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);
    let (window, view) = open(cx, |_, cx| {
        cx.new(|_| RunView {
            reasoning: ReasoningDisclosure::default(),
            tool_open: false,
        })
    });

    cx.update_window(window, |_, window, cx| {
        view.update(cx, |view, cx| {
            view.reasoning.set_status(StreamMessageStatus::Streaming);
            cx.notify();
        });
        window.render_frame(cx);
        assert_eq!(window.find("reasoning").expanded(), Some(true));

        view.update(cx, |view, cx| {
            view.reasoning.set_status(StreamMessageStatus::Complete);
            cx.notify();
        });
        window.render_frame(cx);
        assert_eq!(window.find("reasoning").expanded(), Some(false));

        window.click("reasoning", cx);
        assert_eq!(window.find("reasoning").expanded(), Some(true));

        assert_eq!(window.find("search").expanded(), Some(false));
        window.click("search", cx);
        assert_eq!(window.find("search").expanded(), Some(true));

        // A tool call without a body or toggle handler renders no button.
        assert!(window.try_find("lint").is_none());
    })
    .expect("the window is open");

    cx.read(|cx| {
        let view = view.read(cx);
        assert!(view.reasoning.is_open());
        assert!(view.tool_open);
    });
}

struct ChatView {
    composer: Entity<PromptComposer>,
    events: Vec<PromptComposerEvent>,
}

impl ChatView {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let composer = cx.new(|cx| PromptComposer::new("Ask Lumen…", window, cx).max_length(20));
        cx.subscribe(&composer, |view, _, event: &PromptComposerEvent, _| {
            if *event != PromptComposerEvent::Change {
                view.events.push(event.clone());
            }
        })
        .detach();

        Self {
            composer,
            events: Vec::new(),
        }
    }
}

impl Render for ChatView {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().child(self.composer.clone())
    }
}

#[gpui_kit::test]
fn the_prompt_composer_sends_trimmed_prompts_and_stops(cx: &mut TestAppContext) {
    init(cx, LumenPreset::Default, LumenScheme::Light);
    let (window, view) = open(cx, |window, cx| cx.new(|cx| ChatView::new(window, cx)));
    let composer = cx.read(|cx| view.read(cx).composer.clone());

    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(
            window.find("send").disabled(),
            Some(true),
            "a blank prompt can't be sent"
        );

        composer.update(cx, |composer, cx| composer.focus(window, cx));
        window.input("  ship it  ", cx);
        window.render_frame(cx);
        assert_eq!(
            window.find("send").disabled(),
            None,
            "a typed prompt can be sent"
        );

        window.press("enter", cx);
        window.render_frame(cx);
    })
    .expect("the window is open");

    cx.read(|cx| {
        assert_eq!(
            composer.read(cx).value(cx).as_ref(),
            "",
            "sending clears the field"
        );
        assert_eq!(
            view.read(cx).events,
            vec![PromptComposerEvent::Submit(PromptComposerSubmitDetail {
                text: "ship it".to_string(),
            })]
        );
    });

    cx.update_window(window, |_, window, cx| {
        composer.update(cx, |composer, cx| composer.set_pending(true, cx));
        window.render_frame(cx);
        assert!(window.try_find("send").is_none());

        window.click("stop", cx);

        // While pending, Enter never sends.
        composer.update(cx, |composer, cx| composer.focus(window, cx));
        window.input("next", cx);
        window.press("enter", cx);
    })
    .expect("the window is open");

    cx.read(|cx| {
        let events = &view.read(cx).events;
        assert_eq!(events.len(), 2);
        assert_eq!(events[1], PromptComposerEvent::Stop);
    });

    cx.update_window(window, |_, window, cx| {
        composer.update(cx, |composer, cx| {
            composer.set_pending(false, cx);
            composer.set_value("x".repeat(21), window, cx);
        });
        window.render_frame(cx);
        assert_eq!(
            window.find("send").disabled(),
            Some(true),
            "a prompt over the limit can't be sent"
        );
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn display_widgets_render(cx: &mut TestAppContext) {
    struct Display;

    impl Render for Display {
        fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
            div()
                .child(
                    StreamMessage::new("reply")
                        .status(StreamMessageStatus::Streaming)
                        .status_label("Writing a reply")
                        .child("The release branch is green."),
                )
                .child(
                    MessageActions::new("response-actions")
                        .feedback(Some(MessageFeedback::Positive))
                        .on_action(|_, _, _| {}),
                )
                .child(
                    PromptSuggestions::new("starters", [PromptSuggestion::new("Summarize")])
                        .on_select(|_, _, _| {}),
                )
                .child(
                    SourceCitation::new("reference", "Build log", "log:42").on_open(|_, _, _| {}),
                )
                .child(
                    Stat::new("Pass rate", "98.4%")
                        .description("Last 7 days")
                        .trend("+2.1%", StatTrendTone::Success)
                        .variant(StatVariant::Accent),
                )
        }
    }

    init(cx, LumenPreset::Signal, LumenScheme::Dark);
    let (window, _) = open(cx, |_, cx| cx.new(|_| Display));

    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert!(window.find("reply").visible());
        assert!(window.find("response-actions").visible());
        assert!(window.find("starters").visible());
    })
    .expect("the window is open");
}
