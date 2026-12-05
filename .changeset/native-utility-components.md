---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Add eight native contracts in React Native, SwiftUI and Compose: animated number, theme toggle,
language toggle, toolbar, secret value, change summary, toast viewport, and list box. Animated
numbers count up or roll odometer reels once and expose only the final value; theme and language
toggles report the next scheme or locale for the host to apply; secret values mask without revealing
the length, load on demand, auto-hide, and hide when the app leaves the foreground; toast viewports
own a queue that stacks, times, pauses, and dismisses toasts inside the safe area; list boxes offer
sectioned single or multiple selection with empty and loading states.

Core adds the `@santi020k/lumen-core/odometer` and `/secret-value` entry points so native adapters can
share these rules without the root bundle.
