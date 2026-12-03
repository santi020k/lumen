---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Add eleven everyday native contracts: accordion, popover, toggle button, toggle group, checkbox group,
checkbox card, radio card, tag group, descriptions, status dot, and timer. The native playground catalog
and documentation expose these controls alongside the web catalog.

Compose keeps an empty tag group measurable and visibly focused after its final tag is removed, so
keyboard users can continue to the next control.

React Native adds controlled and local selection APIs, named accessible controls, disabled choices,
radio keyboard navigation, host-owned tag removal with focus recovery, and reduced-motion-aware status
and popover animation. Its anchored popover uses the native `Modal` to preserve declaration-site React
contexts, with native modal interaction and accessibility semantics. Trigger content is non-interactive,
and `initialFocusRef` can target the first panel control.

The new `@santi020k/lumen-core/timer` subpath shares countdown, elapsed-time, locale formatting, and
announcement rules without importing the core root. Native timers pause polling in the background,
resynchronize on return, and report completion only after a running countdown reaches its target.
