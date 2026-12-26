//! Renders field looks and form layout in headless windows.

mod common;

use gpui_kit::base::LayoutDirection;
use gpui_kit::test::{TestQueryExt as _, TestWindowExt as _};
use gpui_kit::{
    AnyWindowHandle, App, AppContext as _, Bounds, Context, Entity, IntoElement,
    ParentElement as _, Pixels, Render, Role, SharedString, Styled as _, TestAppContext, Window,
    div, point, px, size,
};
use lumen_gpui::prelude::*;

const LOOKS: [(&str, LumenFieldVariant); 6] = [
    ("Outline", LumenFieldVariant::Outline),
    ("Filled", LumenFieldVariant::Filled),
    ("Underline", LumenFieldVariant::Underline),
    ("Quiet", LumenFieldVariant::Quiet),
    ("Soft", LumenFieldVariant::Soft),
    ("Inset", LumenFieldVariant::Inset),
];

fn open<V: Render>(
    cx: &mut TestAppContext,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V>,
) -> (AnyWindowHandle, Entity<V>) {
    cx.update(|cx| {
        lumen_gpui::init_with(
            LumenGpuiOptions::new(LumenPreset::Studio).scheme(LumenScheme::Light),
            cx,
        );
    });
    common::open_window(cx, Some(size(px(900.), px(700.))), build)
}

fn input_state(window: &mut Window, cx: &mut App) -> Entity<InputState> {
    cx.new(|cx| InputState::new(window, cx))
}

struct Looks {
    states: [Entity<InputState>; 6],
    invalid: bool,
}

impl Render for Looks {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().size_full().flex().flex_col().gap_4().children(
            LOOKS
                .into_iter()
                .zip(&self.states)
                .map(|((label, variant), state)| {
                    Input::new(state)
                        .aria_label(label)
                        .field_variant(variant)
                        .invalid(self.invalid)
                }),
        )
    }
}

fn text_bounds(window: &Window) -> [Bounds<Pixels>; 6] {
    LOOKS.map(|(label, _)| window.find_by_label(label).bounds())
}

#[gpui_kit::test]
fn text_stays_in_place_through_focus_and_errors(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |window, cx| {
        let states = std::array::from_fn(|_| input_state(window, cx));
        cx.new(|_| Looks {
            states,
            invalid: false,
        })
    });
    let states = cx.read(|cx| view.read(cx).states.clone());
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let rest = text_bounds(window);
        let [outline, filled, underline, quiet, soft, inset] = rest;
        assert_eq!(filled.left(), outline.left());
        assert_eq!(filled.size, outline.size);
        assert!(underline.left() < quiet.left());
        assert!(quiet.left() < outline.left());
        // Soft and inset fields keep the default box's text inset.
        for boxed in [soft, inset] {
            assert_eq!(boxed.left(), outline.left());
            assert_eq!(boxed.size, outline.size);
        }

        for invalid in [false, true] {
            view.update(cx, |view, cx| {
                view.invalid = invalid;
                cx.notify();
            });
            window.render_frame(cx);
            assert_eq!(text_bounds(window), rest);
            for ((label, _), state) in LOOKS.into_iter().zip(&states) {
                state.update(cx, |state, cx| state.focus(window, cx));
                window.render_frame(cx);
                assert_eq!(window.find_by_label(label).focused(), Some(true));
                assert_eq!(text_bounds(window), rest);
            }
        }

        // The last field, an inset one with a well over its top edge, still takes text.
        window.input("main", cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(states[5].read(cx).value().as_ref(), "main"));
}

struct Address {
    street: Entity<InputState>,
    city: Entity<InputState>,
    code: Entity<InputState>,
    country: Entity<InputState>,
    width: Pixels,
}

impl Render for Address {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().w(self.width).child(
            LumenFieldSet::new("address")
                .legend("Address")
                .field_variant(LumenFieldVariant::Filled)
                .field(LumenFieldSetItem::new("Street", Input::new(&self.street)))
                .fields([
                    LumenFieldSetItem::new("City", Input::new(&self.city))
                        .span(LumenFieldSpan::Half),
                    LumenFieldSetItem::new(
                        "Code",
                        Input::new(&self.code)
                            .aria_label("Postal code")
                            .invalid(true),
                    )
                    .span(LumenFieldSpan::Half),
                ])
                .field(LumenFieldSetItem::new(
                    "Country",
                    Input::new(&self.country).disabled(true),
                )),
        )
    }
}

#[gpui_kit::test]
fn a_field_set_names_its_group_and_fields_and_shares_rows(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |window, cx| {
        let [street, city, code, country] = std::array::from_fn(|_| input_state(window, cx));
        cx.new(|_| Address {
            street,
            city,
            code,
            country,
            width: px(401.),
        })
    });
    let cells = |window: &mut Window| {
        [0usize, 1, 2, 3].map(|index| window.within("address").find(index).bounds())
    };
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("address").role(), Some(Role::Group));
        assert_eq!(window.find("address").label(), Some("Address"));

        let [street, city, code, country] = cells(window);
        assert!(city.top() >= street.bottom());
        assert_eq!(city.top(), code.top());
        assert_eq!(city.size.width, code.size.width);
        assert_eq!(city.right(), code.left());
        assert_eq!(code.right(), street.right());
        assert!(country.top() >= code.bottom());

        // The label belongs to the field, so pressing it moves focus to the text.
        window
            .within("address")
            .click_at(1usize, point(px(20.), px(12.)), cx);
        window.render_frame(cx);
        assert_eq!(window.find_by_label("City").focused(), Some(true));
        assert_ne!(window.find_by_label("Postal code").focused(), Some(true));
        assert_eq!(cells(window), [street, city, code, country]);
        window.input("Quito", cx);

        window
            .within("address")
            .click_at(3usize, point(px(20.), px(12.)), cx);
        window.render_frame(cx);
        assert_ne!(window.find_by_label("Country").focused(), Some(true));
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).city.read(cx).value().as_ref(), "Quito"));
}

#[gpui_kit::test]
fn a_field_set_mirrors_and_stacks_its_rows(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |window, cx| {
        let [street, city, code, country] = std::array::from_fn(|_| input_state(window, cx));
        cx.new(|_| Address {
            street,
            city,
            code,
            country,
            width: px(401.),
        })
    });
    cx.update_window(window, |_, window, cx| {
        LayoutDirection::Rtl.set_global(cx);
        window.render_frame(cx);
        let city = window.within("address").find(1usize).bounds();
        let code = window.within("address").find(2usize).bounds();
        assert_eq!(city.top(), code.top());
        assert_eq!(code.right(), city.left());

        view.update(cx, |view, cx| {
            view.width = px(200.);
            cx.notify();
        });
        window.render_frame(cx);
        let city = window.within("address").find(1usize).bounds();
        let code = window.within("address").find(2usize).bounds();
        assert!(code.top() >= city.bottom());
        assert_eq!(code.size.width, city.size.width);
    })
    .expect("the window is open");
}

struct Settings {
    width: Pixels,
    status: SharedString,
    saves: usize,
}

impl Render for Settings {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .w(self.width)
            .child(
                LumenFormSection::new("profile", "Profile")
                    .description("Shown to everyone in the workspace.")
                    .divider(false)
                    .child("Fields"),
            )
            .child(
                LumenFormActions::new("actions")
                    .status(self.status.clone())
                    .sticky(true)
                    .child(Button::new("save").label("Save").on_click(cx.listener(
                        |view, _, _, cx| {
                            view.saves += 1;
                            view.status = "Saved".into();
                            cx.notify();
                        },
                    ))),
            )
    }
}

#[gpui_kit::test]
fn form_layout_follows_the_space_it_has(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |_, cx| {
        cx.new(|_| Settings {
            width: px(800.),
            status: "Unsaved changes".into(),
            saves: 0,
        })
    });
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("profile").role(), Some(Role::Group));
        assert_eq!(window.find("profile").label(), Some("Profile"));
        let title = window.within("profile").find("title");
        assert_eq!(title.role(), Some(Role::Heading));
        assert_eq!(title.label(), Some("Profile"));
        let fields = window.within("profile").find("fields").bounds();
        assert!(fields.left() > title.bounds().right());
        assert!(fields.size.width > title.bounds().size.width);

        let ends_the_row = |window: &mut Window| {
            let row = window.find("actions").bounds();
            let save = window.within("actions").find("save").bounds();
            // The bar keeps 16 px of its own padding.
            assert!((row.right() - px(16.) - save.right()).abs() <= px(1.));
            row.size.height
        };
        let one_line = ends_the_row(window);

        view.update(cx, |view, cx| {
            view.width = px(200.);
            cx.notify();
        });
        window.render_frame(cx);
        let title = window.within("profile").find("title").bounds();
        let fields = window.within("profile").find("fields").bounds();
        assert!(fields.top() >= title.bottom());
        assert_eq!(fields.left(), title.left());
        assert!(ends_the_row(window) > one_line);

        window.within("actions").click("save", cx);
        window.render_frame(cx);
        view.update(cx, |view, cx| {
            view.status = SharedString::default();
            cx.notify();
        });
        window.render_frame(cx);
        assert_eq!(ends_the_row(window), one_line);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).saves, 1));
}

struct Signup {
    email: Entity<InputState>,
    form: LumenFormState,
    variant: LumenFieldVariant,
}

impl Signup {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let email = input_state(window, cx);
        cx.subscribe(&email, |signup, _, event: &InputEvent, cx| {
            if matches!(event, InputEvent::Change) && signup.form.edit("email") {
                cx.notify();
            }
        })
        .detach();
        Self {
            email,
            form: LumenFormState::new(),
            variant: LumenFieldVariant::Outline,
        }
    }

    fn submit(&mut self, cx: &App) -> LumenFormSubmit {
        let email = self.email.read(cx).value();
        let mut validation = LumenFormErrors::new();
        if !email.contains('@') {
            validation = validation.field("email", "Enter an email address");
        }
        self.form.submit(validation)
    }
}

impl Render for Signup {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().w(px(400.)).child(
            LumenTextField::new(
                "email-field",
                "Email",
                Input::new(&self.email).field_variant(self.variant),
            )
            .required(true)
            .hint("We send one message a month.")
            .error(self.form.field_error("email")),
        )
    }
}

#[gpui_kit::test]
fn a_text_field_labels_its_input_and_shows_form_errors(cx: &mut TestAppContext) {
    const HINT: &str = "We send one message a month. Required.";

    let (window, view) = open(cx, |window, cx| cx.new(|cx| Signup::new(window, cx)));
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let field = window.find("email-field");
        assert_eq!(field.role(), Some(Role::Group));
        assert_eq!(field.description(), Some(HINT));
        assert_ne!(window.find_by_label("Email").focused(), Some(true));

        // Pressing the label moves focus to the text.
        window.within("email-field").click("label", cx);
        window.render_frame(cx);
        assert_eq!(window.find_by_label("Email").focused(), Some(true));
        window.input("ada", cx);
    })
    .expect("the window is open");

    let outcome = cx.update(|cx| view.update(cx, |signup, cx| signup.submit(cx)));
    assert_eq!(outcome, LumenFormSubmit::Invalid);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let rest = window.find_by_label("Email").bounds();
        for (_, variant) in LOOKS {
            view.update(cx, |signup, cx| {
                signup.variant = variant;
                cx.notify();
            });
            window.render_frame(cx);
            assert_eq!(
                window.find("email-field").description(),
                Some("Enter an email address. Required."),
                "the error replaces the hint in every look"
            );
        }
        view.update(cx, |signup, cx| {
            signup.variant = LumenFieldVariant::Outline;
            cx.notify();
        });
        window.render_frame(cx);
        assert_eq!(window.find_by_label("Email").bounds(), rest);

        // Editing the field clears its error.
        window.input("@example.com", cx);
    })
    .expect("the window is open");
    // The input's change event reaches the form once the update that typed it finishes.
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("email-field").description(), Some(HINT));
    })
    .expect("the window is open");

    let submission = cx.update(|cx| {
        view.update(cx, |signup, cx| match signup.submit(cx) {
            LumenFormSubmit::Started(submission) => submission,
            other => panic!("expected a started submit, got {other:?}"),
        })
    });
    cx.update(|cx| {
        view.update(cx, |signup, cx| {
            assert!(signup.form.is_pending());
            assert_eq!(signup.submit(cx), LumenFormSubmit::Busy);
            let taken = LumenFormErrors::new().field("email", "That address is taken.");
            assert!(signup.form.finish(submission, taken));
            cx.notify();
        });
    });
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(
            window.find("email-field").description(),
            Some("That address is taken. Required.")
        );
    })
    .expect("the window is open");
    cx.read(|cx| {
        assert_eq!(
            view.read(cx).email.read(cx).value().as_ref(),
            "ada@example.com"
        );
    });
}
