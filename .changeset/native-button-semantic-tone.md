---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-arkui": minor
---

Add optional danger and success button tone independently of primary, secondary, and quiet action
hierarchy. Preserve existing intent defaults and accessible loading/disabled behavior. Matching
SwiftUI and Compose adapters support the same contract. Compose retains its released 4.x function
signatures and adds explicit-tone overloads, preserving binary and source compatibility.

Correct solid success foreground fallback in React Native, SwiftUI, and Compose so default dark
success fills use readable ink while explicit theme on-success overrides remain authoritative.
