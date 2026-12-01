//! Menus: `DropdownMenu` with its trigger, content, items, and separators, and `ContextMenu` with
//! [`use_context_menu`] and `ContextMenuTrigger`.
//!
//! Items register with their menu, so arrow keys, Home, End, and typeahead move focus without
//! querying the DOM, which Dioxus Native cannot do.

// cspell:words oncontextmenu

use std::rc::Rc;
use std::time::Duration;

use dioxus::prelude::*;

use super::shared::{
    OpenState, button_class, css_pixels, element_text, focus_stored, menu_key_index, surface,
    typeahead_character, typeahead_index, use_open_state,
};
use crate::class::{Glass, compose};
use crate::hooks::use_unique_id;
use crate::overlay::{DismissLayer, is_escape};
use crate::time::sleep;
use crate::{ButtonSize, ButtonVariant};

const TYPEAHEAD_RESET: Duration = Duration::from_millis(500);

/// Who owns a menu's open state.
#[derive(Clone, Copy)]
enum MenuOpen {
    /// A `DropdownMenu`'s controlled or uncontrolled state.
    Local(OpenState),
    /// A `ContextMenu` driven by a controller.
    Context(ContextMenuController),
    /// A static `ContextMenu` that is always shown.
    Static,
}

impl MenuOpen {
    fn get(self) -> bool {
        match self {
            Self::Local(state) => state.get(),
            Self::Context(controller) => controller.is_open(),
            Self::Static => true,
        }
    }

    fn set(self, open: bool) {
        match self {
            Self::Local(state) => state.set(open),
            Self::Context(controller) => controller.set_open(open),
            Self::Static => {}
        }
    }
}

#[derive(Clone)]
struct MenuEntry {
    order: usize,
    label: String,
    disabled: bool,
    node: Option<Rc<MountedData>>,
}

/// Shared state of a menu and its items.
#[derive(Clone, Copy)]
struct MenuContext {
    open: MenuOpen,
    entries: CopyValue<Vec<MenuEntry>>,
    next_order: CopyValue<usize>,
    active: CopyValue<Option<usize>>,
    trigger: Signal<Option<Rc<MountedData>>>,
    restore_focus: CopyValue<bool>,
    query: CopyValue<String>,
    query_generation: CopyValue<u64>,
}

impl MenuContext {
    fn new(open: MenuOpen, trigger: Signal<Option<Rc<MountedData>>>) -> Self {
        Self {
            open,
            entries: CopyValue::new(Vec::new()),
            next_order: CopyValue::new(0),
            active: CopyValue::new(None),
            trigger,
            restore_focus: CopyValue::new(true),
            query: CopyValue::new(String::new()),
            query_generation: CopyValue::new(0),
        }
    }

    fn set_open(self, open: bool, restore_focus: bool) {
        let mut restore = self.restore_focus;
        restore.set(restore_focus);
        self.open.set(open);
    }

    fn claim_order(self) -> usize {
        let mut next = self.next_order;
        let order = *next.peek();
        next.set(order + 1);
        order
    }

    fn upsert(self, order: usize, label: String, disabled: bool) {
        let mut entries = self.entries;
        let mut list = entries.write();

        if let Some(entry) = list.iter_mut().find(|entry| entry.order == order) {
            entry.label = label;
            entry.disabled = disabled;
        } else {
            list.push(MenuEntry {
                order,
                label,
                disabled,
                node: None,
            });
            list.sort_by_key(|entry| entry.order);
        }
    }

    fn set_node(self, order: usize, node: Rc<MountedData>) {
        let mut entries = self.entries;

        if let Some(entry) = entries
            .write()
            .iter_mut()
            .find(|entry| entry.order == order)
        {
            entry.node = Some(node);
        }
    }

    fn remove(self, order: usize) {
        let mut entries = self.entries;

        if let Ok(mut entries) = entries.try_write() {
            entries.retain(|entry| entry.order != order);
        }
    }

    /// Enabled, mounted items in render order.
    fn enabled(self) -> Vec<MenuEntry> {
        self.entries
            .peek()
            .iter()
            .filter(|entry| !entry.disabled && entry.node.is_some())
            .cloned()
            .collect()
    }

    fn focus(self, entry: &MenuEntry) {
        let mut active = self.active;
        active.set(Some(entry.order));
        focus_stored(entry.node.clone());
    }

    fn focus_first(self) {
        if let Some(entry) = self.enabled().first() {
            self.focus(entry);
        }
    }

    fn current_index(self, enabled: &[MenuEntry]) -> Option<usize> {
        let active = *self.active.peek();
        active.and_then(|order| enabled.iter().position(|entry| entry.order == order))
    }

    fn typeahead(self, character: &str) {
        let mut query = self.query;
        let mut generation = self.query_generation;
        let next_query = format!("{}{character}", query.peek());
        query.set(next_query.clone());
        let current_generation = *generation.peek() + 1;
        generation.set(current_generation);

        spawn(async move {
            sleep(TYPEAHEAD_RESET).await;

            if *generation.peek() == current_generation {
                query.set(String::new());
            }
        });

        let enabled = self.enabled();
        let labels: Vec<String> = enabled.iter().map(|entry| entry.label.clone()).collect();
        let current = self.current_index(&enabled);

        if let Some(index) = typeahead_index(&labels, current, &next_query) {
            self.focus(&enabled[index]);
        }
    }

    /// Keyboard handling for an open menu panel.
    fn handle_key(self, event: &KeyboardEvent, closable: bool) {
        if !event.default_action_enabled() {
            return;
        }

        if is_escape(event) {
            if closable {
                event.prevent_default();
                event.stop_propagation();
                self.set_open(false, true);
            }

            return;
        }

        if event.key() == Key::Tab {
            if closable {
                self.set_open(false, false);
            }

            return;
        }

        let enabled = self.enabled();
        let current = self.current_index(&enabled);

        if let Some(index) = menu_key_index(&event.key(), current, enabled.len()) {
            event.prevent_default();
            self.focus(&enabled[index]);
            return;
        }

        if let Some(character) = typeahead_character(event) {
            event.prevent_default();
            self.typeahead(&character);
        }
    }
}

fn use_menu(component: &str) -> MenuContext {
    try_use_context::<MenuContext>().unwrap_or_else(|| {
        panic!("{component} must be used inside a Lumen DropdownMenu or ContextMenu.")
    })
}

/// Moves focus to the first item when the menu opens and back to the trigger when it closes.
fn use_menu_focus(menu: &MenuContext, open: bool) {
    let menu = *menu;
    let mut was_open = use_hook(|| CopyValue::new(open));

    use_effect(use_reactive((&open,), move |(open,)| {
        let previous = *was_open.peek();
        was_open.set(open);

        if open && !previous {
            menu.focus_first();
        } else if !open && previous {
            let mut active = menu.active;
            active.set(None);

            if *menu.restore_focus.peek() {
                focus_stored(menu.trigger.peek().clone());
            }
        }
    }));
}

/// Props for [`DropdownMenu`].
#[derive(Props, Clone, PartialEq)]
pub struct DropdownMenuProps {
    /// Controlled open state.
    pub open: Option<bool>,
    /// Initial open state when uncontrolled.
    #[props(default)]
    pub default_open: bool,
    /// Called with the requested open state.
    pub on_open_change: Option<EventHandler<bool>>,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<menu>` or global attribute.
    #[props(extends = GlobalAttributes, extends = menu)]
    pub attributes: Vec<Attribute>,
    /// A [`DropdownMenuTrigger`] and a [`DropdownMenuContent`].
    pub children: Element,
}

#[derive(Clone)]
struct DropdownMenuIds {
    panel: String,
}

/// A button that opens a menu of actions.
///
/// The trigger toggles the menu; `ArrowDown` opens it and focuses the first item. In the menu,
/// arrow keys, Home, End, and typeahead move focus, Escape closes it and returns focus to the
/// trigger, Tab closes it, and choosing an item closes it.
#[component]
pub fn DropdownMenu(props: DropdownMenuProps) -> Element {
    let uid = use_unique_id();
    let state = use_open_state(props.open, props.default_open, props.on_open_change);
    let trigger = use_signal(|| None::<Rc<MountedData>>);
    let menu = use_hook(|| MenuContext::new(MenuOpen::Local(state), trigger));
    use_context_provider(|| menu);
    use_context_provider(|| DropdownMenuIds {
        panel: format!("ui-menu-{uid}"),
    });
    use_menu_focus(&menu, state.get());

    let glass = props.glass.class("ui-menu");
    let class = compose([Some("ui-menu"), glass.as_deref(), props.class.as_deref()]);

    rsx! {
        menu {
            class,
            "data-surface": surface(props.glass),
            "data-ui-dropdown-menu": "true",
            ..props.attributes,
            {props.children}
        }
    }
}

fn dropdown_ids(component: &str) -> DropdownMenuIds {
    try_use_context::<DropdownMenuIds>()
        .unwrap_or_else(|| panic!("{component} must be used inside a Lumen DropdownMenu."))
}

/// Props for [`DropdownMenuTrigger`].
#[derive(Props, Clone, PartialEq)]
pub struct DropdownMenuTriggerProps {
    /// Click handler. Call `prevent_default()` to keep the menu as it is.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Classes for the button. lumen-react adds none, so pass Lumen button classes such as
    /// `"ui-button ui-button--outline"` for a styled trigger.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// Trigger label.
    pub children: Element,
}

/// The button that opens a [`DropdownMenu`].
#[component]
pub fn DropdownMenuTrigger(props: DropdownMenuTriggerProps) -> Element {
    let menu = use_menu("DropdownMenuTrigger");
    let ids = dropdown_ids("DropdownMenuTrigger");
    let open = menu.open.get();
    let onclick = props.onclick;
    let mut trigger = menu.trigger;

    rsx! {
        button {
            aria_controls: ids.panel,
            aria_expanded: if open { "true" } else { "false" },
            aria_haspopup: "menu",
            class: props.class,
            "data-ui-trigger": "true",
            r#type: "button",
            onclick: move |event: MouseEvent| {
                if let Some(handler) = onclick {
                    handler.call(event.clone());
                }

                if event.default_action_enabled() {
                    let next = !menu.open.get();
                    menu.set_open(next, true);
                }
            },
            onkeydown: move |event: KeyboardEvent| {
                if !event.default_action_enabled() {
                    return;
                }

                let open = menu.open.get();

                if is_escape(&event) && open {
                    event.prevent_default();
                    menu.set_open(false, true);
                } else if event.key() == Key::ArrowDown {
                    event.prevent_default();

                    if open {
                        menu.focus_first();
                    } else {
                        menu.set_open(true, true);
                    }
                }
            },
            onmounted: move |event| trigger.set(Some(event.data())),
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DropdownMenuContent`].
#[derive(Props, Clone, PartialEq)]
pub struct DropdownMenuContentProps {
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute. Name the menu with `aria_label`.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// [`DropdownMenuItem`]s and [`DropdownMenuSeparator`]s.
    pub children: Element,
}

/// The `menu` panel of a [`DropdownMenu`]. A click outside the open panel closes it.
#[component]
pub fn DropdownMenuContent(props: DropdownMenuContentProps) -> Element {
    let menu = use_menu("DropdownMenuContent");
    let ids = dropdown_ids("DropdownMenuContent");
    let open = menu.open.get();
    let class = compose([Some("ui-menu__content"), props.class.as_deref()]);

    rsx! {
        if open {
            DismissLayer { on_dismiss: move |()| menu.set_open(false, true) }
        }
        div {
            class,
            "data-state": if open { "open" } else { "closed" },
            hidden: !open,
            id: ids.panel,
            role: "menu",
            onkeydown: move |event: KeyboardEvent| menu.handle_key(&event, true),
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DropdownMenuItem`] and [`ContextMenuItem`].
#[derive(Props, Clone, PartialEq)]
pub struct DropdownMenuItemProps {
    /// Disables the item and skips it during keyboard navigation.
    #[props(default)]
    pub disabled: bool,
    /// Trailing text, such as a shortcut.
    #[props(into)]
    pub status: Option<String>,
    /// Text used for typeahead. Defaults to the plain text of the children.
    #[props(into)]
    pub text_value: Option<String>,
    /// Click handler. The menu closes afterwards unless it calls `prevent_default()`.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// Item label.
    pub children: Element,
}

/// A `menuitem` button. Choosing it closes the menu.
#[component]
pub fn DropdownMenuItem(props: DropdownMenuItemProps) -> Element {
    let menu = use_menu("DropdownMenuItem");
    let order = use_hook(|| menu.claim_order());
    let label = props
        .text_value
        .clone()
        .unwrap_or_else(|| element_text(&props.children));
    menu.upsert(order, label, props.disabled);
    use_drop(move || menu.remove(order));

    let disabled = props.disabled;
    let onclick = props.onclick;
    let class = compose([Some("ui-menu__item"), props.class.as_deref()]);

    rsx! {
        button {
            aria_disabled: disabled.then_some("true"),
            class,
            disabled,
            role: "menuitem",
            r#type: "button",
            onclick: move |event: MouseEvent| {
                if let Some(handler) = onclick {
                    handler.call(event.clone());
                }

                if event.default_action_enabled() && !disabled {
                    menu.set_open(false, true);
                }
            },
            onfocus: move |_| {
                let mut active = menu.active;
                active.set(Some(order));
            },
            onmounted: move |event| menu.set_node(order, event.data()),
            ..props.attributes,
            span { class: "ui-menu__item-label", {props.children} }
            if let Some(status) = props.status.filter(|status| !status.is_empty()) {
                span { class: "ui-menu__item-status", {status} }
            }
        }
    }
}

/// Props for [`DropdownMenuSeparator`].
#[derive(Props, Clone, PartialEq)]
pub struct DropdownMenuSeparatorProps {
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// A line between groups of menu items.
#[component]
pub fn DropdownMenuSeparator(props: DropdownMenuSeparatorProps) -> Element {
    let class = compose([Some("ui-menu__separator"), props.class.as_deref()]);

    rsx! {
        div { class, role: "separator", ..props.attributes }
    }
}

/// Open state, position, and trigger of a [`ContextMenu`], like `useContextMenu` in lumen-react.
///
/// Create it with [`use_context_menu`] and pass it to a [`ContextMenuTrigger`] and its
/// [`ContextMenu`]. It is `Copy`, so event handlers can capture it.
#[derive(Clone, Copy, PartialEq)]
pub struct ContextMenuController {
    open: Signal<bool>,
    position: Signal<(f64, f64)>,
    id: Signal<String>,
    trigger: Signal<Option<Rc<MountedData>>>,
}

impl ContextMenuController {
    /// Whether the menu is open. Reading it subscribes the component.
    pub fn is_open(&self) -> bool {
        *self.open.read()
    }

    /// Opens the menu at a viewport point, kept at least 8 pixels from the top-left edges.
    pub fn open_at(&self, x: f64, y: f64) {
        let clamp = |value: f64| {
            if value.is_finite() {
                value.max(8.0)
            } else {
                8.0
            }
        };
        let mut position = self.position;
        position.set((clamp(x), clamp(y)));
        self.set_open(true);
    }

    /// Closes the menu. Focus returns to the trigger.
    pub fn close(&self) {
        self.set_open(false);
    }

    fn set_open(&self, open: bool) {
        let mut state = self.open;

        if *state.peek() != open {
            state.set(open);
        }
    }

    /// The menu element id, `ui-context-menu-…`.
    pub fn id(&self) -> String {
        self.id.peek().clone()
    }
}

/// A closed context menu controller.
pub fn use_context_menu() -> ContextMenuController {
    let uid = use_unique_id();

    use_hook(|| ContextMenuController {
        open: Signal::new(false),
        position: Signal::new((0.0, 0.0)),
        id: Signal::new(format!("ui-context-menu-{uid}")),
        trigger: Signal::new(None),
    })
}

/// Props for [`ContextMenuTrigger`].
#[derive(Props, Clone, PartialEq)]
pub struct ContextMenuTriggerProps {
    /// The menu this element opens.
    pub menu: ContextMenuController,
    /// Visual treatment.
    #[props(default)]
    pub variant: ButtonVariant,
    /// Control size.
    #[props(default)]
    pub size: ButtonSize,
    /// Disables the trigger.
    #[props(default)]
    pub disabled: bool,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// Button label.
    pub children: Element,
}

/// A Lumen button that opens its [`ContextMenu`] on right-click, the `ContextMenu` key, or
/// Shift+F10.
#[component]
pub fn ContextMenuTrigger(props: ContextMenuTriggerProps) -> Element {
    let menu = props.menu;
    let id = menu.id();
    let disabled = props.disabled;
    let mut trigger = menu.trigger;
    let class = button_class(props.variant, props.size, disabled, props.class.as_deref());

    rsx! {
        button {
            aria_controls: id.clone(),
            aria_haspopup: "menu",
            class,
            "data-slot": "button",
            "data-ui-context-menu-trigger": id,
            disabled,
            r#type: "button",
            oncontextmenu: move |event: MouseEvent| {
                if disabled || !event.default_action_enabled() {
                    return;
                }

                event.prevent_default();
                let point = event.client_coordinates();
                menu.open_at(point.x, point.y);
            },
            onkeydown: move |event: KeyboardEvent| {
                let key = event.key();
                let shortcut = key == Key::ContextMenu || (key == Key::F10 && event.modifiers().shift());

                if disabled || !shortcut || !event.default_action_enabled() {
                    return;
                }

                event.prevent_default();
                let node = menu.trigger.peek().clone();

                spawn(async move {
                    let rect = match node {
                        Some(node) => node.get_client_rect().await.ok(),
                        None => None,
                    };
                    let (x, y) = rect.map_or((8.0, 8.0), |rect| {
                        (rect.origin.x + 16.0, rect.origin.y + 16.0)
                    });
                    menu.open_at(x, y);
                });
            },
            onmounted: move |event| trigger.set(Some(event.data())),
            ..props.attributes,
            span { class: "ui-button__content", {props.children} }
        }
    }
}

/// Props for [`ContextMenu`].
#[derive(Props, Clone, PartialEq)]
pub struct ContextMenuProps {
    /// The controller from [`use_context_menu`]. Without it the menu renders statically, always
    /// shown, like lumen-react's `ContextMenu` without `useContextMenu`.
    pub menu: Option<ContextMenuController>,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<menu>` or global attribute. Name the menu with `aria_label`.
    #[props(extends = GlobalAttributes, extends = menu)]
    pub attributes: Vec<Attribute>,
    /// [`ContextMenuItem`]s and [`DropdownMenuSeparator`]s.
    pub children: Element,
}

/// A menu of actions for an element, opened at the pointer by a [`ContextMenuTrigger`].
///
/// Arrow keys, Home, End, and typeahead move focus between items; Escape closes it and returns
/// focus to the trigger; a click outside or choosing an item closes it.
#[component]
pub fn ContextMenu(props: ContextMenuProps) -> Element {
    let fallback_trigger = use_signal(|| None::<Rc<MountedData>>);
    let controller = props.menu;
    let menu = use_hook(|| {
        controller.map_or_else(
            || MenuContext::new(MenuOpen::Static, fallback_trigger),
            |controller| MenuContext::new(MenuOpen::Context(controller), controller.trigger),
        )
    });
    use_context_provider(|| menu);
    let open = menu.open.get();
    use_menu_focus(&menu, open);

    let glass = props.glass.class("ui-menu");
    let class = compose([Some("ui-menu"), glass.as_deref(), props.class.as_deref()]);
    let data_surface = surface(props.glass);
    let closable = controller.is_some();

    let Some(controller) = controller else {
        return rsx! {
            menu {
                class,
                "data-surface": data_surface,
                "data-ui-context-menu": "true",
                role: "menu",
                onkeydown: move |event: KeyboardEvent| menu.handle_key(&event, closable),
                ..props.attributes,
                {props.children}
            }
        };
    };

    let (left, top) = *controller.position.read();
    let style = format!(
        "left:{};position:fixed;top:{};z-index:60",
        css_pixels(left),
        css_pixels(top)
    );

    rsx! {
        if open {
            DismissLayer { on_dismiss: move |()| menu.set_open(false, true) }
        }
        menu {
            class,
            "data-state": if open { "open" } else { "closed" },
            "data-surface": data_surface,
            "data-ui-context-menu": "true",
            hidden: !open,
            id: controller.id(),
            role: "menu",
            style,
            onkeydown: move |event: KeyboardEvent| menu.handle_key(&event, closable),
            ..props.attributes,
            {props.children}
        }
    }
}

/// A `menuitem` button for a [`ContextMenu`]. It renders like [`DropdownMenuItem`].
#[component]
pub fn ContextMenuItem(props: DropdownMenuItemProps) -> Element {
    DropdownMenuItem(props)
}
