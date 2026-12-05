---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Add eleven native contracts for forms, files and bulk actions: input group, character count, error
summary, filter bar, selection bar, attachment, attachment list, floating badge, stat group, steps, and
speed dial, in React Native, SwiftUI and Compose. Character counts count graphemes and announce only at
thresholds and the limit; error summaries can take focus and hand each error to the host to focus its
field; selection bars hide at zero and throttle their announcements; speed dials close after an
action, on an outside press, and on Back or Escape.

Core adds the `@santi020k/lumen-core/character-count`, `/selection-bar`, `/forms` and `/content-lists`
entry points so native adapters can share these rules without the root bundle.
