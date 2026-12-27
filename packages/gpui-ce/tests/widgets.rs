//! Renders lumen-gpui-ce in gpui-ce's headless test app, reads the accessibility tree a screen
//! reader would get, and drives the widgets with the mouse, the keyboard, and assistive
//! technology.

use std::cell::RefCell;
use std::rc::Rc;

use gpui::accesskit::{Action, Live, Node, NodeId};
use gpui::{
    AnyWindowHandle, AppContext as _, Context, Entity, IntoElement, KeyDownEvent, KeyUpEvent,
    Keystroke, ParentElement as _, Render, Role, TestApp, TestAppWindow, Toggled, Window, div,
};
use lumen_gpui_ce::lumen_gpui_theme::palette::starters;
use lumen_gpui_ce::prelude::*;

fn app(preset: LumenPreset, scheme: LumenScheme) -> TestApp {
    let mut app = TestApp::new();
    app.update(|cx| lumen_gpui_ce::init_with(LumenGpuiOptions::new(preset).scheme(scheme), cx));
    app
}

/// Turns the accessibility tree on and draws a frame, so the tree reflects the view.
fn draw<V: Render + 'static>(window: &mut TestAppWindow<V>) {
    window.update(|_, window, _| window.set_a11y_forced(true));
    window.draw();
}

fn nodes<V: Render + 'static>(window: &mut TestAppWindow<V>) -> Vec<(NodeId, Node)> {
    draw(window);
    window.update(|_, window, _| {
        window
            .a11y_tree()
            .expect("the tree is built while forced")
            .nodes
            .clone()
    })
}

fn find<V: Render + 'static>(window: &mut TestAppWindow<V>, label: &str) -> (NodeId, Node) {
    nodes(window)
        .into_iter()
        .find(|(_, node)| node.label() == Some(label))
        .unwrap_or_else(|| panic!("no accessible node is named {label:?}"))
}

fn has<V: Render + 'static>(window: &mut TestAppWindow<V>, label: &str) -> bool {
    nodes(window)
        .iter()
        .any(|(_, node)| node.label() == Some(label))
}

/// Activates a node the way a screen reader does.
fn activate<V: Render + 'static>(app: &mut TestApp, window: &mut TestAppWindow<V>, label: &str) {
    let (id, _) = find(window, label);
    let handle: AnyWindowHandle = window.handle().into();
    app.update(|cx| {
        handle.update(cx, |_, window, cx| {
            window.perform_a11y_action(id, Action::Click, None, cx);
        })
    })
    .expect("the window is open");
    window.draw();
}

#[test]
fn init_installs_the_preset_and_switches_live() {
    let mut app = app(LumenPreset::Studio, LumenScheme::Dark);

    let selection = app.read(current_theme);
    assert_eq!(selection.preset, LumenPreset::Studio);
    assert_eq!(selection.scheme, LumenScheme::Dark);
    assert_eq!(selection.custom, None);
    let studio_dark = app.read(|cx| cx.theme().colors);
    assert_eq!(
        studio_dark,
        LumenTheme::preset(LumenPreset::Studio, LumenScheme::Dark).colors
    );

    app.update(|cx| set_scheme(LumenScheme::Light, cx));
    assert_eq!(app.read(current_theme).scheme, LumenScheme::Light);
    assert_ne!(app.read(|cx| cx.theme().colors), studio_dark);

    app.update(|cx| set_preset(LumenPreset::Paper, cx));
    let selection = app.read(current_theme);
    assert_eq!(selection.preset, LumenPreset::Paper);
    assert_eq!(
        selection.scheme,
        LumenScheme::Light,
        "set_preset keeps the scheme"
    );

    app.update(toggle_scheme);
    assert_eq!(app.read(current_theme).scheme, LumenScheme::Dark);

    let palette = create_palette(starters::kinjar());
    app.update(|cx| {
        apply_palette(
            "KinJar",
            &palette,
            LumenPreset::Luminous,
            LumenScheme::Light,
            cx,
        );
    });
    assert_eq!(app.read(current_theme).custom.as_deref(), Some("KinJar"));

    app.update(|cx| set_scheme(LumenScheme::Dark, cx));
    let selection = app.read(current_theme);
    assert_eq!(
        selection.custom.as_deref(),
        Some("KinJar"),
        "a scheme switch keeps the palette"
    );
    assert_eq!(
        app.read(|cx| cx.theme().colors.brand),
        LumenTheme::palette("KinJar", &palette, LumenPreset::Luminous, LumenScheme::Dark)
            .colors
            .brand
    );

    app.update(|cx| set_preset(LumenPreset::Default, cx));
    assert_eq!(
        app.read(current_theme).custom,
        None,
        "a preset replaces the palette"
    );
}

struct Buttons {
    saves: usize,
}

impl Render for Buttons {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                Button::new("save")
                    .primary()
                    .label("Save")
                    .icon(LumenIcon::new("check").expect("Lumen ships check"))
                    .on_click(cx.listener(|this, _, _, cx| {
                        this.saves += 1;
                        cx.notify();
                    })),
            )
            .child(
                Button::new("archive")
                    .label("Archive")
                    .disabled(true)
                    .on_click(cx.listener(|this, _, _, cx| {
                        this.saves += 100;
                        cx.notify();
                    })),
            )
            .child(Button::new("bold").label("Bold").toggled(true))
            .child(Button::new("more").label("More").expanded(false))
            .child(
                Button::new("close")
                    .ghost()
                    .icon(LumenIcon::new("x").expect("Lumen ships x"))
                    .accessible_label("Close panel"),
            )
            .child(Button::new("busy").label("Publishing").loading(true))
    }
}

#[test]
fn buttons_publish_their_role_name_and_state() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|_, _| Buttons { saves: 0 });

    let (_, save) = find(&mut window, "Save");
    assert_eq!(save.role(), Role::Button);
    assert!(!save.is_disabled());

    assert!(find(&mut window, "Archive").1.is_disabled());
    assert!(
        find(&mut window, "Publishing").1.is_disabled(),
        "a loading button is busy"
    );
    assert_eq!(find(&mut window, "Bold").1.toggled(), Some(Toggled::True));
    assert_eq!(find(&mut window, "More").1.is_expanded(), Some(false));
    assert_eq!(find(&mut window, "Close panel").1.role(), Role::Button);

    activate(&mut app, &mut window, "Save");
    window.read(|view, _| assert_eq!(view.saves, 1));

    activate(&mut app, &mut window, "Archive");
    window.read(|view, _| assert_eq!(view.saves, 1, "a disabled button ignores activation"));
}

#[test]
fn buttons_activate_from_the_keyboard() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|_, _| Buttons { saves: 0 });
    window.draw();

    // Save is the first tab stop; the disabled Archive is skipped.
    window.update(|_, window, cx| window.focus_next(cx));
    window.draw();
    press(&mut window, "enter");
    window.read(|view, _| assert_eq!(view.saves, 1));

    press(&mut window, "space");
    window.read(|view, _| assert_eq!(view.saves, 2));

    // A modified key isn't an activation.
    press(&mut window, "shift-enter");
    window.read(|view, _| assert_eq!(view.saves, 2));
}

/// Presses and releases a key, as the platform reports it. `simulate_keystroke` sends only the
/// key down, and buttons activate on the key up.
fn press<V: Render + 'static>(window: &mut TestAppWindow<V>, key: &str) {
    let keystroke = Keystroke::parse(key).expect("a valid keystroke");
    window.simulate_event(KeyDownEvent {
        keystroke: keystroke.clone(),
        is_held: false,
        prefer_character_input: false,
    });
    window.simulate_event(KeyUpEvent { keystroke });
    window.draw();
}

struct Picker {
    changes: Rc<RefCell<Vec<LumenThemeSelection>>>,
}

impl Render for Picker {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        let changes = Rc::clone(&self.changes);
        LumenThemePicker::new("theme").on_change(move |selection, _, _| {
            changes.borrow_mut().push(selection.clone());
        })
    }
}

#[test]
fn theme_picker_switches_presets_and_schemes() {
    let mut app = app(LumenPreset::Studio, LumenScheme::Light);
    let changes = Rc::new(RefCell::new(Vec::new()));
    let mut window = app.open_window({
        let changes = Rc::clone(&changes);
        move |_, _| Picker { changes }
    });

    assert_eq!(find(&mut window, "Theme").1.role(), Role::Group);
    assert_eq!(find(&mut window, "Studio").1.toggled(), Some(Toggled::True));
    assert_eq!(find(&mut window, "Paper").1.toggled(), Some(Toggled::False));

    activate(&mut app, &mut window, "Paper");
    assert_eq!(app.read(current_theme).preset, LumenPreset::Paper);
    assert_eq!(find(&mut window, "Paper").1.toggled(), Some(Toggled::True));
    assert_eq!(
        find(&mut window, "Studio").1.toggled(),
        Some(Toggled::False)
    );

    activate(&mut app, &mut window, "Dark");
    assert_eq!(app.read(current_theme).scheme, LumenScheme::Dark);
    assert!(
        has(&mut window, "Light"),
        "the toggle now offers light mode"
    );

    let changes = changes.borrow();
    assert_eq!(changes.len(), 2);
    assert_eq!(changes[0].preset, LumenPreset::Paper);
    assert_eq!(changes[1].scheme, LumenScheme::Dark);
}

struct Agent {
    reasoning: ReasoningDisclosure,
    tool_open: bool,
    approval: ApprovalCardStatus,
    responses: Vec<ApprovalCardResponseDetail>,
}

impl Render for Agent {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                Reasoning::new("reasoning", "Thinking…")
                    .disclosure(&self.reasoning)
                    .on_toggle(cx.listener(|this, _: &bool, _, cx| {
                        this.reasoning.toggle();
                        cx.notify();
                    }))
                    .child("Comparing the two plans."),
            )
            .child(
                ToolActivity::new("search", "Searched the docs")
                    .status(ToolActivityStatus::Success)
                    .open(self.tool_open)
                    .on_toggle(cx.listener(|this, open: &bool, _, cx| {
                        this.tool_open = *open;
                        cx.notify();
                    }))
                    .child("3 results"),
            )
            .child(ToolActivity::new("lint", "Ran the linter").status(ToolActivityStatus::Running))
            .child(
                ApprovalCard::new("deploy", "Deploy the release", "req-42")
                    .status(self.approval)
                    .on_response(
                        cx.listener(|this, detail: &ApprovalCardResponseDetail, _, cx| {
                            this.responses.push(detail.clone());
                            this.approval = detail.response.resulting_status();
                            cx.notify();
                        }),
                    )
                    .child("Push release/v6.0.0."),
            )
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
            .child(SourceCitation::new("reference", "Build log", "log:42").on_open(|_, _, _| {}))
            .child(Stat::new("Pass rate", "98.4%").trend("+2.1%", StatTrendTone::Success))
            .child(Badge::new("Beta").tone(BadgeTone::Brand).dot(true))
    }
}

fn agent(app: &mut TestApp) -> TestAppWindow<Agent> {
    app.open_window(|_, _| Agent {
        reasoning: ReasoningDisclosure::default(),
        tool_open: false,
        approval: ApprovalCardStatus::Pending,
        responses: Vec::new(),
    })
}

#[test]
fn response_controls_expose_names_and_feedback_state() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = agent(&mut app);
    assert_eq!(find(&mut window, "Build log").1.role(), Role::Button);
    assert_eq!(find(&mut window, "Summarize").1.role(), Role::Button);
    assert_eq!(
        find(&mut window, "Helpful").1.toggled(),
        Some(Toggled::True)
    );
    assert_eq!(
        find(&mut window, "Unhelpful").1.toggled(),
        Some(Toggled::False)
    );
}

#[test]
fn reasoning_follows_the_stream_and_the_person() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = agent(&mut app);

    let (_, header) = find(&mut window, "Thinking…");
    assert_eq!(header.role(), Role::Button);
    assert_eq!(header.is_expanded(), Some(false));

    window.update(|view, _, cx| {
        view.reasoning.set_status(StreamMessageStatus::Streaming);
        cx.notify();
    });
    assert_eq!(find(&mut window, "Thinking…").1.is_expanded(), Some(true));

    activate(&mut app, &mut window, "Thinking…");
    assert_eq!(find(&mut window, "Thinking…").1.is_expanded(), Some(false));
    window.read(|view, _| assert!(!view.reasoning.is_open()));
}

#[test]
fn tool_activity_discloses_its_body() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = agent(&mut app);

    let groups: Vec<Node> = nodes(&mut window)
        .into_iter()
        .filter(|(_, node)| node.role() == Role::Group)
        .map(|(_, node)| node)
        .collect();
    assert!(
        groups
            .iter()
            .any(|node| node.label() == Some("Searched the docs"))
    );
    assert!(
        groups
            .iter()
            .any(|node| node.label() == Some("Ran the linter"))
    );

    let toggles = nodes(&mut window)
        .into_iter()
        .filter(|(_, node)| {
            node.role() == Role::Button && node.label() == Some("Searched the docs")
        })
        .count();
    assert_eq!(
        toggles, 1,
        "only the call with a body and a handler is a button"
    );
    assert!(
        !nodes(&mut window)
            .iter()
            .any(|(_, node)| node.role() == Role::Button && node.label() == Some("Ran the linter")),
        "a call without a body is not interactive"
    );

    let button = nodes(&mut window)
        .into_iter()
        .find(|(_, node)| node.role() == Role::Button && node.label() == Some("Searched the docs"))
        .expect("the toggle exists");
    assert_eq!(button.1.is_expanded(), Some(false));

    let handle: AnyWindowHandle = window.handle().into();
    app.update(|cx| {
        handle.update(cx, |_, window, cx| {
            window.perform_a11y_action(button.0, Action::Click, None, cx);
        })
    })
    .expect("the window is open");
    window.read(|view, _| assert!(view.tool_open));
}

#[test]
fn approval_card_emits_the_decision_once() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = agent(&mut app);

    assert_eq!(
        find(&mut window, "Deploy the release").1.role(),
        Role::Group
    );
    assert!(!find(&mut window, "Approve").1.is_disabled());
    assert!(!find(&mut window, "Reject").1.is_disabled());

    activate(&mut app, &mut window, "Approve");
    window.read(|view, _| {
        assert_eq!(
            view.responses,
            vec![ApprovalCardResponseDetail {
                request_id: "req-42".to_string(),
                response: ApprovalCardResponse::Approve,
            }]
        );
        assert_eq!(view.approval, ApprovalCardStatus::Approved);
    });

    assert!(find(&mut window, "Approve").1.is_disabled());
    assert!(find(&mut window, "Reject").1.is_disabled());
    activate(&mut app, &mut window, "Reject");
    window.read(|view, _| assert_eq!(view.responses.len(), 1, "a decided card ignores clicks"));
}

#[test]
fn stream_message_announces_its_status_politely() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = agent(&mut app);

    assert_eq!(find(&mut window, "Assistant").1.role(), Role::Article);
    let status = nodes(&mut window)
        .into_iter()
        .find(|(_, node)| node.role() == Role::Status)
        .expect("the status line is a live region");
    assert_eq!(status.1.live(), Some(Live::Polite));
}

struct Chat {
    composer: Entity<PromptComposer>,
    events: Rc<RefCell<Vec<PromptComposerEvent>>>,
}

impl Chat {
    fn new(limit: u32, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let composer = cx.new(|cx| PromptComposer::new("Ask Lumen…", cx).max_length(limit));
        let events = Rc::new(RefCell::new(Vec::new()));
        let sink = Rc::clone(&events);
        cx.subscribe(&composer, move |_, _, event: &PromptComposerEvent, _| {
            sink.borrow_mut().push(event.clone());
        })
        .detach();
        composer.update(cx, |composer, cx| composer.focus(window, cx));
        Self { composer, events }
    }

    fn submitted(&self) -> Vec<String> {
        self.events
            .borrow()
            .iter()
            .filter_map(|event| match event {
                PromptComposerEvent::Submit(detail) => Some(detail.text.clone()),
                _ => None,
            })
            .collect()
    }
}

impl Render for Chat {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        lumen_gpui_ce::root(cx).child(self.composer.clone())
    }
}

fn value(window: &TestAppWindow<Chat>) -> String {
    window.read(|chat, cx| chat.composer.read(cx).value(cx).to_string())
}

#[test]
fn prompt_composer_sends_on_enter_and_breaks_lines_on_shift_enter() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|window, cx| Chat::new(0, window, cx));
    window.draw();

    let field = find(&mut window, "Prompt").1;
    assert_eq!(field.role(), Role::MultilineTextInput);
    assert!(
        find(&mut window, "Send").1.is_disabled(),
        "an empty prompt can't be sent"
    );

    window.simulate_input("hi");
    window.simulate_keystroke("shift-enter");
    window.simulate_input("there");
    assert_eq!(value(&window), "hi\nthere");
    assert!(!find(&mut window, "Send").1.is_disabled());

    window.simulate_keystroke("enter");
    window.read(|chat, _| {
        assert_eq!(chat.submitted(), vec!["hi\nthere".to_string()]);
        assert!(chat.events.borrow().contains(&PromptComposerEvent::Change));
    });
    assert_eq!(
        value(&window),
        "",
        "the composer clears itself after sending"
    );

    // A blank prompt is never sent.
    window.simulate_keystroke("space");
    window.simulate_keystroke("enter");
    window.read(|chat, _| assert_eq!(chat.submitted().len(), 1));
}

#[test]
fn prompt_composer_holds_prompts_over_the_limit() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|window, cx| Chat::new(3, window, cx));
    window.draw();

    window.simulate_input("four");
    window.simulate_keystroke("enter");
    window.read(|chat, _| assert_eq!(chat.submitted(), Vec::<String>::new()));
    assert_eq!(
        value(&window),
        "four",
        "an over-limit prompt stays for editing"
    );
    assert!(find(&mut window, "Send").1.is_disabled());
}

#[test]
fn prompt_composer_stops_a_pending_response() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|window, cx| Chat::new(0, window, cx));

    window.update(|chat, _, cx| {
        chat.composer.update(cx, |composer, cx| {
            composer.set_value("Draft", cx);
            composer.set_pending(true, cx);
        });
    });
    assert!(!has(&mut window, "Send"));

    window.simulate_keystroke("enter");
    window.read(|chat, _| assert!(chat.submitted().is_empty(), "nothing sends while pending"));

    activate(&mut app, &mut window, "Stop");
    window.read(|chat, _| {
        assert!(chat.events.borrow().contains(&PromptComposerEvent::Stop));
    });

    window.update(|chat, _, cx| {
        chat.composer
            .update(cx, |composer, cx| composer.set_disabled(true, cx));
    });
    window.update(|chat, _, cx| {
        chat.composer
            .update(cx, |composer, cx| composer.set_pending(false, cx));
    });
    assert!(
        find(&mut window, "Send").1.is_disabled(),
        "a disabled composer can't send"
    );
}

#[test]
fn prompt_composer_hands_tab_to_the_send_button() {
    let mut app = app(LumenPreset::Default, LumenScheme::Light);
    let mut window = app.open_window(|window, cx| Chat::new(0, window, cx));
    window.draw();

    window.simulate_input("hi");
    window.draw();
    window.simulate_keystroke("tab");
    assert_eq!(
        value(&window),
        "hi",
        "Tab moves focus instead of typing a tab"
    );
    window.draw();

    // Focus is on Send now, so Enter activates the button, and focus returns to the field.
    press(&mut window, "enter");
    window.read(|chat, _| assert_eq!(chat.submitted(), vec!["hi".to_string()]));
    window.simulate_input("ok");
    assert_eq!(value(&window), "ok");

    // Shift+Tab from Send returns to the field.
    window.draw();
    window.simulate_keystroke("tab");
    window.draw();
    window.simulate_keystroke("shift-tab");
    window.draw();
    window.simulate_input("!");
    assert_eq!(value(&window), "ok!");
}
