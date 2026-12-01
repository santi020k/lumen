---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `SettingsRow` and `SidebarItem`. `SettingsRow` puts a label and description on the start side and a
control on the end side, and moves the control under the text when its container is narrower than
28rem. Pass `controlId` and the label points at the control with `for`; the description id is the
`controlId` followed by `-description`, for the control's `aria-describedby`. In React, pass the control
as a function child to get `id`, `aria-labelledby`, and `aria-describedby` without wiring them yourself.
Consecutive rows draw a separator, so a Card with a SectionHeader is a titled settings group.
`SidebarItem` is a link for `Sidebar` with an optional icon, a second line, and a trailing count that
screen readers hear in parentheses. `current` sets `aria-current="page"`, and `disabled` removes the
`href` and sets `aria-disabled`. Each item is at least 44px tall. Sidebar's own link styles no longer
apply to `SidebarItem`. Core exports `resolveLumenSettingsRowIds`, `normalizeLumenElementId`,
`resolveLumenSidebarItemLink`, and `resolveLumenSidebarItemBadge`.

`SidebarItem` drops unsafe destinations with the same policy as `PageNav` and `Pagination`: executable
schemes such as `javascript:`, protocol-relative URLs, and URLs with credentials render without `href`.
