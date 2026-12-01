---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Polish overlays, dated controls, and navigation weight.

- **Dialog, AlertDialog, Drawer and Sheet**
  - Titles get a semibold heading scale, with the following text as a muted description.
  - Compound headers, bodies, and footers share one even frame, and a close button in the header sits in the top inline-end corner.
  - Section dividers appear only while the body scrolls under them.
  - The backdrop is a neutral 48% scrim with a light blur.
  - Sheet uses logical placement, so it opens from the start edge in RTL.
- **Popover, Popconfirm and Tour**
  - Shadows come from the shadow tokens, so dark mode no longer gets a light glow.
  - Tour actions align to the end edge.
- **DropdownMenu and ContextMenu**
  - Compact 2rem rows with 4px panel padding and a neutral highlight.
  - Separators run edge to edge, with a minimum width.
- **Tooltip**
  - Medium weight and tighter padding.
- **FilterBar**
  - A compact icon disclosure with a rotating chevron, a single control row, and pill chips with an icon remove button.
- **ShareLinks, SecretValue and InstallCommand**
  - Actions are icon buttons inside or beside the field.
  - InstallCommand fades long commands at the clipped edge.
- **MediaViewport**
  - Controls become a floating icon toolbar over the stage, with a zoom readout pill.
  - Enabled buttons stay clickable after hydration; the runtime now keeps `ui-button--disabled` in sync.
- **PromptComposer**
  - Sends from an icon button inside the composer frame.
- **AppHeader and Kbd**
  - AppHeader leading icon buttons are compact.
  - Kbd uses the interface font with a hairline key edge.
- **Breadcrumb and Pagination**
  - Medium weight, with only the current item at semibold.
  - Pagination uses ghost page links: a neutral hover, and the brand tint only on the current page.
