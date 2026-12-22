//! Mount a Kit root in a synchronous test window so fixtures can borrow local state.

use gpui_kit::base::Root;
use gpui_kit::{
    AnyWindowHandle, App, Context, Entity, Pixels, Render, Size, TestAppContext, Window,
};

pub fn open_window<V: Render>(
    cx: &mut TestAppContext,
    dimensions: Option<Size<Pixels>>,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V>,
) -> (AnyWindowHandle, Entity<V>) {
    let mut content = None;
    let root = |window: &mut Window, cx: &mut Context<Root>| {
        let view = build(window, cx);
        content = Some(view.clone());
        Root::new(view, window, cx)
    };
    let handle = match dimensions {
        Some(size) => cx.open_window(size, root),
        None => cx.add_window(root),
    };
    (
        handle.into(),
        content.expect("the test window mounted its view"),
    )
}
