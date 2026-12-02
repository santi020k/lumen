---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react-native": minor
---

Tighten the default corner radius scale and give TagGroup tags the control radius.

- The default radius scale is 6/10/12px (`--ui-radius-sm`, `--ui-radius`, `--ui-radius-lg`), down
  from 8/12/16px. Buttons and fields use 6px, panels such as alerts, menus and accordion items use
  10px, and cards and dialogs use 12px. The token document, generated SwiftUI, Compose, React Native,
  ArkUI and core values, and the Studio and Glass presets that scale from it all follow.
- TagGroup tags are 6px rounded rectangles instead of full pills, so selectable and removable tags
  share the button corner. Read-only Badge, Pill, switches and segmented controls keep their rounded
  shape, which keeps status labels distinct from actions.
- Reading themes with their own radii (Paper, Field, Clay, Luminous, Voltage, Signal, KinJar and
  Classic) are unchanged.

Migration: layouts that matched the old corners can set `--ui-radius-sm: 0.5rem`, `--ui-radius:
0.75rem` and `--ui-radius-lg: 1rem` on their theme scope to restore them.
