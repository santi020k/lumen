//! Behavior of the public hooks that every stateful component builds on.

use dioxus::prelude::*;
use lumen_dioxus::hooks::{Controllable, use_controllable};

#[derive(Clone, Copy)]
struct OpenContext(Controllable<bool>);

#[component]
fn Part() -> Element {
    let OpenContext(open) = use_context::<OpenContext>();

    rsx! { span { "open={open.get()}" } }
}

#[component]
fn Root(open: bool) -> Element {
    let state = use_controllable(Some(open), || false, None);
    use_context_provider(|| OpenContext(state));

    rsx! { Part {} }
}

#[component]
fn App() -> Element {
    let mut open = use_signal(|| false);

    use_hook(move || {
        spawn(async move {
            open.set(true);
        });
    });

    rsx! { Root { open: open() } }
}

#[tokio::test]
async fn controlled_prop_changes_reach_parts_that_read_through_context() {
    let mut dom = VirtualDom::new(App);
    dom.rebuild_in_place();

    assert!(dioxus_ssr::render(&dom).contains("open=false"));

    dom.wait_for_work().await;
    dom.render_immediate(&mut dioxus::dioxus_core::NoOpMutations);

    assert!(
        dioxus_ssr::render(&dom).contains("open=true"),
        "{}",
        dioxus_ssr::render(&dom)
    );
}

#[component]
fn Uncontrolled() -> Element {
    let state = use_controllable(None, || 2_u8, None);

    use_hook(move || {
        spawn(async move {
            state.set(5);
        });
    });

    rsx! { span { "value={state.get()} controlled={state.is_controlled()}" } }
}

#[tokio::test]
async fn uncontrolled_values_update_internally() {
    let mut dom = VirtualDom::new(Uncontrolled);
    dom.rebuild_in_place();

    assert!(dioxus_ssr::render(&dom).contains("value=2 controlled=false"));

    dom.wait_for_work().await;
    dom.render_immediate(&mut dioxus::dioxus_core::NoOpMutations);

    assert!(
        dioxus_ssr::render(&dom).contains("value=5"),
        "{}",
        dioxus_ssr::render(&dom)
    );
}
