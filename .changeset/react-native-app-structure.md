---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen": patch
---

Add `LumenScreen`, `LumenAdaptiveModal`, and `LumenEntrance` to React Native for the screen structure
you used to rebuild in each app. `LumenScreen` paints the theme canvas, applies the safe-area insets
you pass in, avoids the keyboard, centers content at a readable 720-point width on tablets, pins an
optional header and footer above the home indicator, and adds pull-to-refresh when you pass
`onRefresh`; set `scroll={false}` for a static body. `LumenAdaptiveModal` shows a bottom sheet on
compact windows and a centered dialog from 768 points, focuses its title when it opens, and uses the
alert dialog's cancel, confirm, loading, and destructive props; it ignores dismissal while the
confirm action is loading. `LumenEntrance` fades and rises content once with React Native
`Animated`, staggers list items through `index`, and shows the final state at once when reduce
motion is on. None of them adds a dependency. The `lumen` CLI native registry lists all three.
