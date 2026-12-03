---
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-react-native": minor
---

Give TagGroup tags the control radius and keep the 6/10/12px corner scale under the new foundation.

- The default radius scale stays 6/10/12px (`--ui-radius-sm`, `--ui-radius`, `--ui-radius-lg`).
  Buttons and fields use 6px, panels such as alerts, menus and accordion items use 10px, and cards
  and dialogs use 12px. The token document, generated SwiftUI, Compose, React Native, ArkUI and core
  values, and the Glass preset that scales from it all follow.
- TagGroup tags are 6px rounded rectangles instead of full pills, so selectable and removable tags
  share the button corner. Read-only Badge, Pill, switches and segmented controls keep their rounded
  shape, which keeps status labels distinct from actions.
- Named themes with their own radii (Paper, Luminous, Voltage, Signal, Studio and Classic) are
  unchanged.
