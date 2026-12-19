---
"@santi020k/lumen": patch
---

`lumen create` starts React Native projects on Expo 58.1.4 and React Native 0.88.2, the versions
`expo install --check` expects for Expo SDK 58, instead of 58.1.0 and 0.88.1. TypeScript stays at
`~6.0.3`, the version Expo SDK 58 expects. The React Native and React starters pin `@types/react`
19.3.4 instead of 19.3.3.
