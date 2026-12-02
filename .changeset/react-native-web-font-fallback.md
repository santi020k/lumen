---
"@santi020k/lumen-react-native": patch
---

Render the theme font with a sans fallback on the web renderer. The v6 default theme sets
`fontFamily: 'Inter'`; react-native-web passed that single family to CSS, so a browser without
Inter registered or installed drew its default serif. On `Platform.OS === 'web'`, Lumen now appends
the token sans stack (`"Lumen Inter", ui-sans-serif, system-ui, sans-serif`). iOS and Android keep
the single family name.
