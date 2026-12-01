---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Flatten composite components so each nesting level draws at most one border. Inner rows now use
hairline dividers or spacing instead of their own boxes.

- **Agenda and Schedule**
  - Rows and events are flat.
  - Headings are semibold and times are muted, tabular figures.
  - Schedule shows day columns, with events as tinted blocks with a leading tone bar.
- **Calendar**
  - Ghost navigation buttons and a quieter weekday row.
  - Today shows as a brand dot.
  - Selected days use the on-brand text color, so the number stays readable in dark mode.
- **Timeline**
  - The title leads and the time sits on its own muted line.
  - Placement uses logical properties for RTL.
- **TreeGrid**
  - Rows share a column grid, with a muted header row and hairline dividers.
  - Children indent by `aria-level`, and expandable rows get a rotating chevron.
  - Two new variables control the layout: `--ui-tree-grid-columns` and `--ui-tree-grid-indent`.
- **VirtualList and Tree**
  - Rows are flat with hairline dividers.
  - The VirtualList root shows a focus indicator.
  - Tree rows are 2rem.
- **Transfer**
  - Panels drop the grey header band and show item counts.
- **Message, Bubble and MessageScroller**
  - One bubble per message, with no border, sized to its content.
  - User messages align to the inline end.
  - MessageScroller drops its frame, with an edge fade set by `--ui-message-scroller-fade-size`.
- **StreamMessage**
  - Renders as plain prose with a small status dot.
- **Attachment, AttachmentList and AttachmentPreview**
  - Each attachment has a file-type tile, name and meta.
  - AttachmentList is one bordered list.
  - AttachmentPreview frames its media and puts the caption and actions on one row.
- **KanbanBoard**
  - Columns are quiet fills with a semibold heading.
- **Carousel**
  - Drops its outer frame; slides are surface cards.
- **Command**
  - The search input becomes the palette's header row.
  - Items gain icon and shortcut slots and a neutral highlight.
- **Badge**
  - Stays tag-sized inside flex and grid parents.
