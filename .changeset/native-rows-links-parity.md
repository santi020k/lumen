---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Fill native component gaps across React Native, SwiftUI, and Jetpack Compose so apps no longer rebuild
them:

- List rows take a press action and a selected state: React Native `onPress` and `selected`, SwiftUI
  `action` and `isSelected`, Compose `onClick` and `selected`. A pressable row is one button with
  surface-muted pressed, hover and focus fills; a selected row fills with brand-soft, like web list
  options. Trailing controls keep their own actions.
- Settings rows take a navigation action (`onPress`, `action`, `onClick`) that turns the whole row into a
  button with a trailing chevron, which mirrors in right-to-left layouts. React Native settings groups
  now inset their dividers to the row text.
- Segmented controls size to their segments, matching the web control and SwiftUI, on React Native and
  Compose. Stretch them (`alignSelf: 'stretch'` or a width on React Native, `Modifier.fillMaxWidth()` on
  Compose) to fill the available width with equal segments.
- React Native adds `LumenLink`, a theme-colored text link that opens only absolute http or https URLs
  through `Linking`, or runs `onPress` instead. React Native section headers use the theme heading font,
  weight and tracking, loading buttons report busy state on the web, and QR codes and charts no longer
  pass the native `accessible` prop to web SVG elements.
- SwiftUI section headers are announced as headings, `LumenWatchStatus` accepts Lumen catalog icons, and
  `LumenToggle` honors `.labelsHidden()`. Inside a settings row a toggle draws only its track, since the
  row title names it.
- Compose adds a vertical `LumenDivider` orientation, an `AnnotatedString` overload of `LumenText` for
  inline links, and an unframed `LumenDisclosure` variant. `LumenAdaptiveListDetailScaffold` no longer
  draws a hidden pane on single-pane layouts.
