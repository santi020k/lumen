---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Add a responsive mode to `Sidebar` and a new `SidebarTrigger`.

- `Sidebar collapse="sheet"` stays in the page flow from 48rem and becomes an off-canvas drawer below
  that width. It needs an `id`. The drawer is a native popover, so it opens from its trigger, closes on
  Escape or a press outside, and returns focus to the trigger without script. The Lumen runtime, the
  React component, and the `lumen-sidebar` element also close it after a link inside is followed, when
  focus moves outside it, and when the viewport grows past 48rem. Browsers without the Popover API keep
  the sidebar in the page flow and hide the trigger. Without `collapse`, the markup is unchanged.
- `SidebarTrigger` is a ghost icon `Button` that opens the sidebar named by `target`. It shows only while
  the sidebar is collapsed. Put it in the `AppHeader` `leading` slot. `action="close"` hides the drawer
  from inside it. `label` names the default icon (`Menu` or `Close menu`); children replace the icon.
- Core exports `createLumenSidebarController`, `lumenSidebarCollapseQuery`,
  `resolveLumenSidebarCollapse`, `resolveLumenSidebarTriggerAction`, and
  `resolveLumenSidebarTriggerLabel`.
- React `SidebarProps` is now a type alias, so the sheet mode can require `id`. Code that declares
  `interface X extends SidebarProps` must use an intersection type instead.
- Astro `Button` now takes a `data-slot` from the component that composes it instead of rendering a
  second attribute that the browser ignored, so `DialogClose`, `SelectionBar`'s clear button, and
  `SidebarTrigger` expose their own slot.
