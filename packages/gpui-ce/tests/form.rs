//! Drives lumen-gpui-ce's text fields and form state in gpui-ce's headless test app, through the
//! keyboard and the accessibility tree a screen reader would get.

use gpui::accesskit::{Live, Node, NodeId, Rect};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Role, TestApp,
    TestAppWindow, Window,
};
use lumen_gpui_ce::prelude::*;

const LOOKS: [LumenFieldVariant; 6] = [
    LumenFieldVariant::Outline,
    LumenFieldVariant::Filled,
    LumenFieldVariant::Underline,
    LumenFieldVariant::Quiet,
    LumenFieldVariant::Soft,
    LumenFieldVariant::Inset,
];
const HINT: &str = "We send one message a month. Required.";

fn app() -> TestApp {
    let mut app = TestApp::new();
    app.update(|cx| {
        lumen_gpui_ce::init_with(
            LumenGpuiOptions::new(LumenPreset::Default).scheme(LumenScheme::Light),
            cx,
        );
    });
    app
}

fn nodes<V: Render + 'static>(window: &mut TestAppWindow<V>) -> Vec<(NodeId, Node)> {
    window.update(|_, window, _| window.set_a11y_forced(true));
    window.draw();
    window.update(|_, window, _| {
        window
            .a11y_tree()
            .expect("the tree is built while forced")
            .nodes
            .clone()
    })
}

fn find<V: Render + 'static>(window: &mut TestAppWindow<V>, label: &str) -> Node {
    nodes(window)
        .into_iter()
        .map(|(_, node)| node)
        .find(|node| node.label() == Some(label))
        .unwrap_or_else(|| panic!("no accessible node is named {label:?}"))
}

fn bounds<V: Render + 'static>(window: &mut TestAppWindow<V>, label: &str) -> Rect {
    find(window, label).bounds().expect("the field is laid out")
}

struct Signup {
    email: Entity<InputState>,
    name: Entity<InputState>,
    country: Entity<InputState>,
    form: LumenFormState,
    variant: LumenFieldVariant,
    outcomes: Vec<LumenFormSubmit>,
}

impl Signup {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let email = cx.new(|cx| InputState::new(cx).placeholder("you@example.com"));
        let name = cx.new(InputState::new);
        let country = cx.new(InputState::new);
        cx.subscribe(&email, |signup, _, event: &InputEvent, cx| match event {
            InputEvent::Change => {
                if signup.form.edit("email") {
                    cx.notify();
                }
            }
            InputEvent::PressEnter => signup.submit(cx),
        })
        .detach();
        email.update(cx, |email, cx| email.focus(window, cx));
        Self {
            email,
            name,
            country,
            form: LumenFormState::new(),
            variant: LumenFieldVariant::Outline,
            outcomes: Vec::new(),
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let email = self.email.read(cx).value(cx);
        let mut validation = LumenFormErrors::new();
        if !email.contains('@') {
            validation = validation.field("email", "Enter an email address");
        }
        self.outcomes.push(self.form.submit(validation));
        cx.notify();
    }

    fn started(&self) -> Option<LumenFormSubmission> {
        self.outcomes
            .iter()
            .rev()
            .find_map(|outcome| match outcome {
                LumenFormSubmit::Started(submission) => Some(*submission),
                _ => None,
            })
    }
}

impl Render for Signup {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        lumen_gpui_ce::root(cx)
            .child(
                LumenTextField::new(
                    "email-field",
                    "Email",
                    Input::new(&self.email).field_variant(self.variant),
                )
                .required(true)
                .hint("We send one message a month.")
                .error(self.form.field_error("email")),
            )
            .child(LumenTextField::new(
                "name-field",
                "Name",
                Input::new(&self.name),
            ))
            .child(LumenTextField::new(
                "country-field",
                "Country",
                Input::new(&self.country).disabled(true),
            ))
    }
}

fn value(window: &TestAppWindow<Signup>, field: fn(&Signup) -> &Entity<InputState>) -> String {
    window.read(|signup, cx| field(signup).read(cx).value(cx).to_string())
}

#[test]
fn a_text_field_names_and_describes_its_input() {
    let mut app = app();
    let mut window = app.open_window(Signup::new);

    let email = find(&mut window, "Email");
    assert_eq!(email.role(), Role::TextInput);
    assert_eq!(email.description(), Some(HINT));
    assert!(!email.is_disabled());
    assert_eq!(find(&mut window, "Name").description(), None);
    assert!(find(&mut window, "Country").is_disabled());

    // The error region is in the tree before there is an error, so the first one is announced.
    let region = nodes(&mut window)
        .into_iter()
        .map(|(_, node)| node)
        .find(|node| node.role() == Role::Status)
        .expect("the error is a live region");
    assert_eq!(region.live(), Some(Live::Polite));
}

#[test]
fn enter_submits_and_errors_follow_the_form_state() {
    let mut app = app();
    let mut window = app.open_window(Signup::new);
    window.draw();

    window.simulate_input("ada");
    window.simulate_keystroke("enter");
    window.read(|signup, _| assert_eq!(signup.outcomes, [LumenFormSubmit::Invalid]));
    assert_eq!(
        find(&mut window, "Email").description(),
        Some("Enter an email address. Required."),
        "the error replaces the hint"
    );
    assert_eq!(
        find(&mut window, "Enter an email address").role(),
        Role::Status
    );

    // Editing the field clears its error.
    window.simulate_input("@example.com");
    assert_eq!(find(&mut window, "Email").description(), Some(HINT));
    assert_eq!(value(&window, |signup| &signup.email), "ada@example.com");

    // A second Enter while the first submit is pending sends nothing.
    window.simulate_keystroke("enter");
    window.simulate_keystroke("enter");
    window.read(|signup, _| {
        assert!(matches!(signup.outcomes[1], LumenFormSubmit::Started(_)));
        assert_eq!(signup.outcomes[2], LumenFormSubmit::Busy);
        assert!(signup.form.is_pending());
    });

    window.update(|signup, _, cx| {
        let submission = signup.started().expect("a submit started");
        let taken = LumenFormErrors::new().field("email", "That address is taken.");
        assert!(signup.form.finish(submission, taken));
        cx.notify();
    });
    assert_eq!(
        find(&mut window, "Email").description(),
        Some("That address is taken. Required.")
    );

    // A result that arrives after a reset is ignored.
    window.simulate_keystroke("enter");
    window.update(|signup, _, cx| {
        let submission = signup.started().expect("a submit started");
        signup.form.reset();
        assert!(
            !signup
                .form
                .finish(submission, LumenFormErrors::new().form_error("Offline"))
        );
        cx.notify();
    });
    window.read(|signup, _| {
        assert!(signup.form.errors().is_empty());
        assert!(!signup.form.is_pending());
    });
}

#[test]
fn tab_moves_between_fields_and_disabled_fields_take_no_text() {
    let mut app = app();
    let mut window = app.open_window(Signup::new);
    window.draw();

    window.simulate_input("ada@example.com");
    window.simulate_keystroke("tab");
    window.draw();
    window.simulate_input("Ada");
    assert_eq!(
        value(&window, |signup| &signup.email),
        "ada@example.com",
        "Tab moves focus instead of typing a tab"
    );
    assert_eq!(value(&window, |signup| &signup.name), "Ada");

    // Even with focus, a disabled field takes no text.
    window.update(|signup, window, cx| {
        signup
            .country
            .update(cx, |country, cx| country.focus(window, cx));
    });
    window.draw();
    window.simulate_input("Ecuador");
    assert_eq!(value(&window, |signup| &signup.country), "");

    window.update(|signup, window, cx| {
        signup.name.update(cx, |name, cx| name.focus(window, cx));
    });
    window.draw();
    window.simulate_keystroke("shift-tab");
    window.draw();
    window.simulate_input("!");
    assert_eq!(value(&window, |signup| &signup.email), "ada@example.com!");
}

#[test]
fn text_stays_in_place_through_focus_and_errors_in_every_look() {
    let mut app = app();
    let mut window = app.open_window(Signup::new);

    for variant in LOOKS {
        window.update(|signup, window, cx| {
            signup.variant = variant;
            signup.form.reset();
            signup.name.update(cx, |name, cx| name.focus(window, cx));
            cx.notify();
        });
        let rest = bounds(&mut window, "Email");

        window.update(|signup, window, cx| {
            signup.email.update(cx, |email, cx| email.focus(window, cx));
            cx.notify();
        });
        assert_eq!(bounds(&mut window, "Email"), rest, "{variant:?} with focus");

        window.update(|signup, _, cx| {
            signup
                .form
                .set_errors(LumenFormErrors::new().field("email", "Enter an email address"));
            cx.notify();
        });
        assert_eq!(
            bounds(&mut window, "Email"),
            rest,
            "{variant:?} with focus and an error"
        );
    }
}
