//! Shared-element SSR, renderer detection, and list observer lifecycle.
// cspell:words Unsync

mod support;

use std::cell::RefCell;
use std::rc::Rc;
use std::task::{Context, Poll};

use dioxus::core::NoOpMutations;
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use serde_json::{Value, json};
use support::{attribute, opening_tags, render};

#[test]
fn transition_names_reach_the_actual_surface_and_preserve_explicit_styles() {
    let html = render(rsx! {
        Card { transition_name: "project/42", style: "color: red; view-transition-name: own",
            CardTitle { transition_name: "title/42", "Billing" }
            Avatar { transition_name: "user/42", fallback: "SM" }
            MediaThumbnail { transition_name: "thumbnail/42", label: "Project photo",
                Image { transition_name: "42", src: "/photo.jpg", alt: "" }
            }
        }
    });

    let cards = opening_tags(&html, "div");
    assert_eq!(
        attribute(&cards[0], "style").as_deref(),
        Some(
            "view-transition-name:project-42;view-transition-class:ui-shared;color:red;view-transition-name:own"
        )
    );
    for (tag, name) in [
        ("div", "title-42"),
        ("span", "user-42"),
        ("button", "thumbnail-42"),
        ("img", "ui-42"),
    ] {
        assert!(
            opening_tags(&html, tag).iter().any(|attrs| {
                attribute(attrs, "style").is_some_and(|style| {
                    style.contains(&format!("view-transition-name:{name}"))
                        && style.contains("view-transition-class:ui-shared")
                })
            }),
            "{html}"
        );
    }
}

#[test]
fn unusable_names_leave_the_style_alone() {
    let html = render(rsx! {
        Card { transition_name: "REVERT", style: "color: red",
            Avatar { transition_name: "x".repeat(129), fallback: "SM" }
        }
    });

    assert_eq!(
        attribute(&opening_tags(&html, "div")[0], "style").as_deref(),
        Some("color:red")
    );
    assert!(!html.contains("view-transition"));
}

// The document records commands a webview receives. Keep the evaluator alive through
// unmount so the test can also see its teardown message.
type Commands = Rc<RefCell<Vec<Value>>>;

struct Browser {
    owner: Owner<UnsyncStorage>,
    commands: Commands,
}

struct Script(Commands);

impl Document for Browser {
    fn eval(&self, _: String) -> Eval {
        let script: Box<dyn Evaluator> = Box::new(Script(self.commands.clone()));
        Eval::new(self.owner.insert(script))
    }
}

impl Evaluator for Script {
    fn send(&self, value: Value) -> Result<(), EvalError> {
        self.0.borrow_mut().push(value);
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Pending
    }
}

fn lists() -> Element {
    let state = use_context::<Signal<usize>>();
    let step = state();
    let sorting = if step == 0 {
        Vec::new()
    } else {
        vec![DataTableSort::ascending("name")]
    };

    rsx! {
        if step < 3 {
            MotionGroup { duration: MotionGroupDuration::Slow, enter_exit: false,
                span { "data-ui-motion-key": "a", "A" }
            }
            ToastProvider { "Messages" }
            TagGroup { id: "filters",
                TagGroupItem { value: "rust", "Rust" }
                TagGroupItem { value: "swift", "Swift" }
            }
            DataTable {
                columns: vec![DataTableColumn::new("name", "Name").sortable_text()],
                rows: vec![
                    DataTableRow::new("b").cell("name", "Beta"),
                    DataTableRow::new("a").cell("name", "Alpha"),
                ],
                sorting,
                sort_mode: if step == 2 { DataTableSortMode::Manual } else { DataTableSortMode::Client },
                default_expanded_row_ids: vec!["a".to_string()],
                render_details: move |_: DataTableRow| rsx! { "Details" },
            }
        }
    }
}

fn settle(dom: &mut VirtualDom) -> String {
    for _ in 0..8 {
        dom.render_immediate(&mut NoOpMutations);
    }
    dioxus_ssr::render(dom)
}

#[test]
fn native_lists_settle_without_browser_bindings() {
    let mut dom = VirtualDom::new(lists);
    let mut step = dom.in_scope(ScopeId::ROOT, || Signal::new(0_usize));
    dom.provide_root_context(step);
    dom.rebuild_in_place();

    dom.in_scope(ScopeId::ROOT, || step.set(1));
    let html = settle(&mut dom);
    assert!(html.contains("Alpha"));
    assert!(html.contains("Details"));
    assert!(!html.contains("data-ui-list-motion"));
    assert!(!html.contains("data-ui-motion-sort"));
}

#[test]
fn observers_bind_per_list_and_follow_controlled_sorting_and_unmount() {
    let commands = Commands::default();
    let mut dom = VirtualDom::new(lists);
    let mut step = dom.in_scope(ScopeId::ROOT, || Signal::new(0_usize));
    dom.provide_root_context(step);
    dom.provide_root_context(Rc::new(Browser {
        owner: UnsyncStorage::owner(),
        commands: commands.clone(),
    }) as Rc<dyn Document>);
    dom.rebuild_in_place();
    assert!(!dioxus_ssr::render(&dom).contains("data-ui-list-motion"));

    let initial = settle(&mut dom);
    assert!(initial.contains(r#"id="filters""#));
    assert!(initial.contains(r#"data-ui-motion-sort="0""#));
    assert_eq!(commands.borrow().len(), 4);
    for settings in [
        json!(["group", "slow", false]),
        json!(["tags", "standard", true]),
        json!(["toasts", "standard", false]),
        json!(["sort", "standard", false]),
    ] {
        let log = commands.borrow();
        let entry = log.iter().find(|entry| entry[1] == settings).unwrap();
        let marker = format!("data-ui-list-motion={}", entry[0]);
        assert_eq!(initial.matches(&marker).count(), 1, "{initial}");
    }

    commands.borrow_mut().clear();
    dom.in_scope(ScopeId::ROOT, || step.set(1));
    let sorted = settle(&mut dom);
    assert!(sorted.contains(r#"data-ui-motion-sort="1""#));
    assert!(sorted.find("Alpha").unwrap() < sorted.find("Beta").unwrap());
    assert!(sorted.find("Details").unwrap() < sorted.find("Beta").unwrap());
    assert!(commands.borrow().is_empty(), "sort retained its observer");

    dom.in_scope(ScopeId::ROOT, || step.set(2));
    let manual = settle(&mut dom);
    assert!(!manual.contains("data-ui-motion-sort"));
    assert_eq!(commands.borrow().as_slice(), &[json!("stop")]);

    dom.in_scope(ScopeId::ROOT, || step.set(3));
    settle(&mut dom);
    assert_eq!(commands.borrow().as_slice(), vec![json!("stop"); 4]);
}
