---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-mcp": patch
---

Draw component chrome with the shared icon catalog on every adapter.

- Web: Calendar and Cascader chevrons, the DatePicker calendar, the FileUpload upload icon,
  HeadingAnchor copy states, PageNav arrows, WorldMap zoom buttons and ReorderableList controls
  render catalog icons instead of text glyphs or hand-drawn paths, and the React Rating star
  matches Astro. Calendar and Cascader chevrons mirror in right-to-left layouts. The missing-data
  `×` in heatmap legends and the comparison legend arrow are hidden from screen readers.
- Core adds `createLumenIconElement(document, icon, options)`, which builds a catalog SVG with DOM
  APIs, and exports the `LumenIconSvgOptions` type from the root. `lumenReorderableListIcons` is
  deprecated; render `grip-vertical`, `chevron-up` and `chevron-down` instead.
- React Native: navigation items accept `iconName` and `selectedIconName`. Date and date-range
  triggers show a calendar, the time trigger uses the field look with a clock, number fields step
  with minus and plus icon buttons, the selected media thumbnail shows a check icon, menu triggers
  keep a 44-point target, and decorative icons are hidden from assistive technology on every
  platform. `LumenNavigationItem` is now a type alias rather than an interface.
- SwiftUI and Compose replace their remaining text glyphs and SF Symbols in shared components with
  catalog icons, align banner and status-bar tone icons across adapters, and add catalog-name
  APIs: SwiftUI `icon:` initializers and `Image(lumenIcon:)`; Compose `lumenIconPainter`,
  `lumenNavigationItem`, `LumenMenuItem.leadingIconName` and a `LumenFloatingActionButton` name
  overload.
