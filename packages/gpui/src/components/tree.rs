//! A controlled, single-selection tree for file browsers and outlines.

use std::collections::HashSet;
use std::rc::Rc;

use gpui::prelude::FluentBuilder as _;
use gpui::{
    AnyElement, App, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement, Styled as _,
    Window, div, px,
};
use gpui_base::TestSupportExt as _;
use gpui_base::{A11yDisabledExt as _, LayoutDirection, LogicalStyledExt as _};
use gpui_component::{ActiveTheme as _, Icon, Sizable as _, h_flex, v_flex};

/// A branch or leaf. IDs must be stable and unique within a tree.
pub struct TreeNode {
    id: SharedString,
    label: SharedString,
    icon: Option<Icon>,
    suffix: Option<AnyElement>,
    children: Vec<Self>,
    disabled: bool,
}

impl TreeNode {
    /// A leaf whose label can change without losing selection.
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            icon: None,
            suffix: None,
            children: Vec::new(),
            disabled: false,
        }
    }

    /// A decorative leading icon.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// A trailing status or count.
    #[must_use]
    pub fn suffix(mut self, suffix: impl IntoElement) -> Self {
        self.suffix = Some(suffix.into_any_element());
        self
    }

    /// Nonempty children turn this node into an expandable branch.
    #[must_use]
    pub fn with_children(mut self, children: Vec<Self>) -> Self {
        self.children = children;
        self
    }

    /// Leave this row visible but skip it in keyboard and pointer interaction.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

type Handler<T> = Rc<dyn Fn(&T, &mut Window, &mut App)>;

#[derive(Default)]
struct Actions {
    expanded: Vec<SharedString>,
    change: Option<Handler<Vec<SharedString>>>,
    select: Option<Handler<SharedString>>,
}

impl Actions {
    fn toggle(&self, id: &SharedString, open: bool, window: &mut Window, cx: &mut App) {
        if let Some(change) = &self.change {
            let mut next = self.expanded.clone();
            if open {
                next.retain(|key| key != id);
            } else {
                next.push(id.clone());
            }
            change(&next, window, cx);
        }
    }
}

/// Branches toggle expansion. Leaves report their ID. The caller supplies both states on each render.
#[derive(IntoElement)]
pub struct Tree {
    id: ElementId,
    label: SharedString,
    nodes: Vec<TreeNode>,
    selected: Option<SharedString>,
    actions: Actions,
}

impl Tree {
    /// An empty tree with a stable element ID.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Tree".into(),
            nodes: Vec::new(),
            selected: None,
            actions: Actions::default(),
        }
    }

    /// Accessible name of the tree.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Root nodes in display order.
    #[must_use]
    pub fn nodes(mut self, nodes: Vec<TreeNode>) -> Self {
        self.nodes = nodes;
        self
    }

    /// Open branch IDs, including branches hidden under a collapsed ancestor.
    #[must_use]
    pub fn expanded(mut self, ids: impl IntoIterator<Item = impl Into<SharedString>>) -> Self {
        let mut seen: HashSet<SharedString> = HashSet::new();
        self.actions.expanded = ids
            .into_iter()
            .map(Into::into)
            .filter(|id| seen.insert(id.clone()))
            .collect();
        self
    }

    /// Selected leaf ID, or no selection.
    #[must_use]
    pub fn selected(mut self, id: Option<impl Into<SharedString>>) -> Self {
        self.selected = id.map(Into::into);
        self
    }

    /// Receives the next set of expanded IDs.
    #[must_use]
    pub fn on_expanded_change(
        mut self,
        handler: impl Fn(&Vec<SharedString>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.actions.change = Some(Rc::new(handler));
        self
    }

    /// Receives the activated leaf's ID.
    #[must_use]
    pub fn on_select(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.actions.select = Some(Rc::new(handler));
        self
    }
}

struct Row {
    node: TreeNode,
    level: usize,
    parent: Option<usize>,
    open: Option<bool>,
    focus: Option<FocusHandle>,
}

fn visible_rows(
    nodes: Vec<TreeNode>,
    expanded: &[SharedString],
    window: &mut Window,
    cx: &mut App,
) -> Vec<Row> {
    let open: HashSet<_> = expanded.iter().collect();
    let mut seen = HashSet::new();
    let mut rows = Vec::new();
    let mut stack: Vec<_> = nodes
        .into_iter()
        .rev()
        .map(|node| (node, 1, None))
        .collect();
    while let Some((mut node, level, parent)) = stack.pop() {
        if !seen.insert(node.id.clone()) {
            continue;
        }
        let branch = (!node.children.is_empty()).then(|| open.contains(&node.id));
        let focus = (!node.disabled).then(|| {
            window
                .use_keyed_state(node.id.clone(), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone()
        });
        if branch == Some(true) {
            let ancestor = if node.disabled {
                parent
            } else {
                Some(rows.len())
            };
            stack.extend(
                node.children
                    .drain(..)
                    .rev()
                    .map(|child| (child, level + 1, ancestor)),
            );
        }
        rows.push(Row {
            node,
            level,
            parent,
            open: branch,
            focus,
        });
    }
    rows
}

fn tab_entry(rows: &[Row], selected: Option<&SharedString>, window: &Window) -> Option<usize> {
    rows.iter()
        .position(|row| {
            row.focus
                .as_ref()
                .is_some_and(|focus| focus.is_focused(window))
        })
        .or_else(|| {
            rows.iter()
                .position(|row| row.focus.is_some() && selected == Some(&row.node.id))
        })
        .or_else(|| rows.iter().position(|row| row.focus.is_some()))
}

struct Target {
    index: usize,
    id: SharedString,
    parent: Option<usize>,
    open: Option<bool>,
}

struct Navigation {
    focus: Vec<Option<FocusHandle>>,
    levels: Vec<usize>,
    actions: Actions,
    /// Right-to-left layouts open branches with Left and close them with Right.
    rtl: bool,
}

impl Navigation {
    fn from_rows(rows: &[Row], actions: Actions, rtl: bool) -> Self {
        Self {
            levels: rows.iter().map(|row| row.level).collect(),
            focus: rows.iter().map(|row| row.focus.clone()).collect(),
            actions,
            rtl,
        }
    }

    fn move_focus(
        &self,
        mut indices: impl Iterator<Item = usize>,
        window: &mut Window,
        cx: &mut App,
    ) {
        if let Some(handle) = indices.find_map(|i| self.focus[i].as_ref()) {
            handle.focus(window, cx);
        }
    }

    fn key(&self, key: &str, target: &Target, window: &mut Window, cx: &mut App) {
        let Target {
            index,
            ref id,
            parent,
            open,
        } = *target;
        let end = self.focus.len();
        let key = match key {
            "left" if self.rtl => "right",
            "right" if self.rtl => "left",
            key => key,
        };
        match key {
            "up" => self.move_focus((0..index).rev(), window, cx),
            "down" => self.move_focus(index + 1..end, window, cx),
            "home" => self.move_focus(0..end, window, cx),
            "end" => self.move_focus((0..end).rev(), window, cx),
            "left" if open == Some(true) => self.actions.toggle(id, true, window, cx),
            "left" => self.move_focus(parent.into_iter(), window, cx),
            "right" if open == Some(false) => self.actions.toggle(id, false, window, cx),
            "right" if open == Some(true) => {
                let children =
                    (index + 1..end).take_while(|&next| self.levels[next] > self.levels[index]);
                self.move_focus(children, window, cx);
            }
            _ => return,
        }
        cx.stop_propagation();
    }
}

impl RenderOnce for Tree {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let rows = window.with_id(self.id.clone(), |window| {
            visible_rows(self.nodes, &self.actions.expanded, window, cx)
        });
        let entry = tab_entry(&rows, self.selected.as_ref(), window);
        let rtl = LayoutDirection::global(cx).is_rtl();
        let nav = Rc::new(Navigation::from_rows(&rows, self.actions, rtl));
        // A collapsed branch points toward the reading direction.
        let collapsed = if rtl { "◂" } else { "▸" };
        let theme = cx.theme();
        let (accent, ring) = (theme.sidebar_accent, theme.ring);
        let mut tree = v_flex()
            .id(self.id)
            .key_context("LumenTree")
            .test_support()
            .role(Role::Tree)
            .aria_label(self.label)
            .w_full();
        for (
            i,
            Row {
                node,
                parent,
                open,
                level,
                focus,
            },
        ) in rows.into_iter().enumerate()
        {
            let selected = self.selected.as_ref() == Some(&node.id);
            let indent = f32::from(u16::try_from(level).unwrap_or(u16::MAX)) * 12.;
            let row = h_flex()
                .id(node.id.clone())
                .test_support()
                .role(Role::TreeItem)
                .aria_label(node.label.clone())
                .aria_level(level)
                .aria_selected(selected)
                .when_some(open, StatefulInteractiveElement::aria_expanded)
                .flex_row_dir(cx)
                .w_full()
                .min_w_0()
                .map(|row| {
                    // Indent from the inline start edge.
                    if rtl {
                        row.pr(px(indent)).pl(px(6.))
                    } else {
                        row.pl(px(indent)).pr(px(6.))
                    }
                })
                .py(px(4.))
                .gap(px(6.))
                .text_sm()
                .rounded(theme.radius)
                .border_1()
                .border_color(gpui::transparent_black())
                .when(selected, |row| {
                    row.bg(accent).text_color(theme.sidebar_accent_foreground)
                })
                .when(node.disabled, |row| row.opacity(0.5))
                .when_some(focus, |row, focus| {
                    let keyboard = nav.clone();
                    let click = nav.clone();
                    let id = node.id;
                    let target = Target {
                        index: i,
                        id: id.clone(),
                        parent,
                        open,
                    };
                    let focus = focus.tab_stop(entry == Some(i));
                    row.track_focus(&focus)
                        .cursor_pointer()
                        .focus_visible(move |s| s.border_color(ring))
                        .hover(move |s| s.bg(accent.opacity(0.7)))
                        .on_key_down(move |event, window, cx| {
                            if !event.keystroke.modifiers.modified() {
                                keyboard.key(&event.keystroke.key, &target, window, cx);
                            }
                        })
                        .on_click(move |_, window, cx| {
                            focus.focus(window, cx);
                            if let Some(expanded) = open {
                                click.actions.toggle(&id, expanded, window, cx);
                            } else if let Some(select) = &click.actions.select {
                                select(&id, window, cx);
                            }
                        })
                })
                .child(div().w(px(12.)).child(match open {
                    Some(true) => "▾",
                    Some(false) => collapsed,
                    None => "",
                }))
                .when_some(node.icon, |row, icon| row.child(icon.small().flex_none()))
                .child(div().flex_1().min_w_0().truncate().child(node.label))
                .children(node.suffix)
                .a11y_disabled(node.disabled);
            tree = tree.child(row);
        }
        tree
    }
}
