---
"@santi020k/lumen-react-native": major
---

Render the system font in React Native themes unless the app opts in to bundled fonts. `createLumenTheme` takes `fonts: 'system' | 'bundled'` and `LumenProvider` a `fonts` prop, both defaulting to `system`; `LumenThemeScope` follows its provider. With `system`, typography that names a bundled font is ignored with its heading weight and tracking, and typography with the app's own family still applies. Apps that register fonts with `lumenThemeFontSources` pass `fonts="bundled"` to keep them.
