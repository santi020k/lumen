---
"@santi020k/lumen": patch
"@santi020k/lumen-react-native": patch
---

Make native playground navigation and layouts work across desktop, tablet, and compact windows.
React Native NavigationBar supports a vertical rail layout with keyboard navigation and visible
focus. Compose adaptive navigation accepts an explicit layout policy while preserving its default
Material adaptation, and keeps navigation reachable in short windows.

The reference apps use side navigation on large screens, measure the remaining content space before
adding columns, and preserve draft and catalog state while resizing. iPad uses native split
navigation with compact-window detail access; iPhone retains its tab navigation.
