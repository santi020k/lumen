---
"@santi020k/lumen-react-native": patch
---

Use bundled Inter for the Glass preset and the santi020k theme on React Native, SwiftUI, and Jetpack
Compose, matching the web. Glass and santi020k previously rendered in the platform system font.
santi020k keeps the default heading weight and tracking, and Paper keeps its system body font with
serif titles. React Native apps that render either appearance on iOS register Inter with their font
loader; `lumenThemeFontSources(santi020kTheme)` now includes it.
