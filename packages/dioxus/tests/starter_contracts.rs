//! Starter composition preserves single text copies and explicit announcement ownership.
// cspell:words Unsync

use std::rc::Rc;
use std::task::{Context, Poll};

use dioxus::dioxus_core::current_owner;
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// A renderer that either answers the existing motion probe or has no JavaScript support.
struct MotionDocument {
    browser: bool,
    reduced: bool,
}

impl Document for MotionDocument {
    fn eval(&self, _: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = Box::new(MotionEvaluator {
            browser: self.browser,
            reduced: self.reduced,
        });

        Eval::new(current_owner::<UnsyncStorage>().insert(evaluator))
    }
}

struct MotionEvaluator {
    browser: bool,
    reduced: bool,
}

impl Evaluator for MotionEvaluator {
    fn send(&self, _: serde_json::Value) -> Result<(), EvalError> {
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        if self.browser {
            // No observer: the text must remain visible without depending on reveal timers.
            Poll::Ready(Ok(serde_json::json!([u8::from(self.reduced), 0, 0.5])))
        } else {
            Poll::Ready(Err(EvalError::Unsupported))
        }
    }
}

#[derive(Props, Clone, PartialEq)]
struct SplitFixtureProps {
    browser: bool,
    reduced: bool,
    by: SplitTextBy,
    trigger: SplitTextTrigger,
    text: String,
}

fn split_fixture(props: SplitFixtureProps) -> Element {
    use_context_provider(|| {
        Rc::new(MotionDocument {
            browser: props.browser,
            reduced: props.reduced,
        }) as Rc<dyn Document>
    });

    rsx! {
        SplitText {
            text: props.text,
            by: props.by,
            trigger: props.trigger,
            element: SplitTextElement::H2,
        }
    }
}

fn mounted_split_text(props: SplitFixtureProps) -> String {
    let mut dom = VirtualDom::new_with_props(split_fixture, props);
    dom.rebuild_in_place();

    // Flush the capability effects and the render scheduled by their answers.
    for _ in 0..16 {
        let _ = dom.render_immediate_to_vec();
    }

    dioxus_ssr::render(&dom)
}

#[test]
fn split_text_has_one_readable_copy_and_empty_decorative_fragments() {
    let html = dioxus_ssr::render_element(rsx! {
        SplitText { text: "Ship calm", trigger: SplitTextTrigger::None }
    });

    assert_eq!(html.matches("Ship calm").count(), 1);
    assert!(html.contains("data-ui-split-value=\"Ship\""));
    assert!(html.contains("data-ui-split-value=\" \""));
    assert!(html.contains("data-ui-split-value=\"calm\""));
    assert!(!html.contains(">Ship</span>"));
    assert!(!html.contains(">calm</span>"));
}

#[test]
fn unsupported_renderers_show_one_visible_unsplit_copy_for_every_trigger() {
    let text = "Ship 👩‍💻 e\u{301}\u{a0}calm";

    for trigger in [
        SplitTextTrigger::None,
        SplitTextTrigger::Load,
        SplitTextTrigger::Visible,
    ] {
        for by in [SplitTextBy::Word, SplitTextBy::Char, SplitTextBy::Line] {
            let html = mounted_split_text(SplitFixtureProps {
                browser: false,
                reduced: false,
                by,
                trigger,
                text: text.to_string(),
            });

            assert!(html.starts_with("<h2 "), "{html}");
            assert_eq!(html.matches(text).count(), 1, "{html}");
            assert!(!html.contains("ui-sr-only"), "{html}");
            assert!(!html.contains("ui-split-text__visual"), "{html}");
            assert!(!html.contains("data-ui-split-value"), "{html}");
            assert!(!html.contains("aria-hidden"), "{html}");
        }
    }
}

#[test]
fn browsers_keep_one_readable_copy_and_decorative_fragments_after_the_probe() {
    for reduced in [false, true] {
        let html = mounted_split_text(SplitFixtureProps {
            browser: true,
            reduced,
            by: SplitTextBy::Word,
            trigger: SplitTextTrigger::Visible,
            text: "Ship calm".to_string(),
        });

        assert_eq!(html.matches("Ship calm").count(), 1, "{html}");
        assert!(html.contains("ui-sr-only ui-split-text__label"), "{html}");
        assert!(html.contains("aria-hidden=\"true\""), "{html}");
        assert!(html.contains("data-ui-split-value=\"Ship\""), "{html}");
        assert!(!html.contains(">Ship</span>"), "{html}");
    }
}

#[test]
fn silent_toast_has_no_implicit_live_role() {
    let html = dioxus_ssr::render_element(rsx! {
        Toast { announce: ToastAnnounce::Off, variant: ToastVariant::Destructive, "Failed" }
    });

    assert!(html.contains("aria-live=\"off\""));
    assert!(html.contains("role=\"group\""));
    assert!(html.contains("Failed"));
}

#[test]
fn explicit_aria_overrides_the_announcement_mode() {
    let html = dioxus_ssr::render_element(rsx! {
        Toast { announce: ToastAnnounce::Off, aria_live: "polite", role: "status", "Saved" }
    });

    assert!(html.contains("aria-live=\"polite\""));
    assert!(html.contains("role=\"status\""));
}

#[test]
fn toast_viewport_leaves_announcements_to_its_children() {
    let html = dioxus_ssr::render_element(rsx! { ToastViewport { "Notifications" } });

    assert!(html.contains("aria-live=\"off\""));
}

#[derive(Clone, Copy, PartialEq)]
enum ProgressBehavior {
    Waiting,
    Measured,
    SendUnsupported,
    ReceiveUnsupported,
    InvalidMeasurement,
}

struct ProgressDocument(ProgressBehavior);

impl Document for ProgressDocument {
    fn eval(&self, _: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = Box::new(ProgressEvaluator {
            behavior: self.0,
            measurement_sent: false,
        });
        Eval::new(current_owner::<UnsyncStorage>().insert(evaluator))
    }
}

struct ProgressEvaluator {
    behavior: ProgressBehavior,
    measurement_sent: bool,
}

impl Evaluator for ProgressEvaluator {
    fn send(&self, _: serde_json::Value) -> Result<(), EvalError> {
        if self.behavior == ProgressBehavior::SendUnsupported {
            Err(EvalError::Unsupported)
        } else {
            Ok(())
        }
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        match self.behavior {
            ProgressBehavior::ReceiveUnsupported => Poll::Ready(Err(EvalError::Unsupported)),
            ProgressBehavior::Measured | ProgressBehavior::InvalidMeasurement
                if !self.measurement_sent =>
            {
                self.measurement_sent = true;
                let value = if self.behavior == ProgressBehavior::Measured {
                    serde_json::json!(0.42)
                } else {
                    serde_json::json!("not a number")
                };
                Poll::Ready(Ok(value))
            }
            _ => Poll::Pending,
        }
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }
}

#[derive(Props, Clone, Copy, PartialEq)]
struct ProgressFixtureProps {
    behavior: ProgressBehavior,
    value: Option<f64>,
}

fn progress_fixture(props: ProgressFixtureProps) -> Element {
    use_context_provider(|| Rc::new(ProgressDocument(props.behavior)) as Rc<dyn Document>);
    rsx! { ScrollProgress { value: props.value } }
}

fn mounted_progress(props: ProgressFixtureProps) -> String {
    let mut dom = VirtualDom::new_with_props(progress_fixture, props);
    dom.rebuild_in_place();
    for _ in 0..16 {
        let _ = dom.render_immediate_to_vec();
    }
    dioxus_ssr::render(&dom)
}

#[test]
fn uncontrolled_scroll_progress_waits_for_its_first_measurement() {
    let html = dioxus_ssr::render_element(rsx! { ScrollProgress {} });
    assert!(html.contains("data-ui-scroll-progress-pending=\"true\""));

    let waiting = mounted_progress(ProgressFixtureProps {
        behavior: ProgressBehavior::Waiting,
        value: None,
    });
    assert!(waiting.contains("data-ui-scroll-progress-pending=\"true\""));

    let measured = mounted_progress(ProgressFixtureProps {
        behavior: ProgressBehavior::Measured,
        value: None,
    });
    assert!(!measured.contains("data-ui-scroll-progress-pending"));
    assert!(measured.contains("aria-valuenow=\"42\""));
    assert!(measured.contains("transform:scaleX(0.42)"));
}

#[test]
fn unsupported_or_failed_progress_tracking_reveals_the_static_fallback() {
    for behavior in [
        ProgressBehavior::SendUnsupported,
        ProgressBehavior::ReceiveUnsupported,
        ProgressBehavior::InvalidMeasurement,
    ] {
        let html = mounted_progress(ProgressFixtureProps {
            behavior,
            value: None,
        });
        assert!(!html.contains("data-ui-scroll-progress-pending"), "{html}");
        assert!(html.contains("aria-valuenow=\"0\""), "{html}");
    }
}

#[test]
fn controlled_scroll_progress_is_visible_without_a_renderer_measurement() {
    let initial = dioxus_ssr::render_element(rsx! { ScrollProgress { value: 0.25 } });
    assert!(!initial.contains("data-ui-scroll-progress-pending"));
    assert!(initial.contains("aria-valuenow=\"25\""));

    let mounted = mounted_progress(ProgressFixtureProps {
        behavior: ProgressBehavior::Waiting,
        value: Some(0.25),
    });
    assert!(!mounted.contains("data-ui-scroll-progress-pending"));
    assert!(mounted.contains("aria-valuenow=\"25\""));
}
