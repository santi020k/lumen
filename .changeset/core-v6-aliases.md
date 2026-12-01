---
"@santi020k/lumen-core": major
---

Remove deprecated core aliases. Use `lumenCssColorTokens.light` and `.dark` instead of `lumenColors` and `lumenDarkColors`, `lumenChartCssColorTokens.light` and `.dark` instead of `lumenChart` and `lumenDarkChart` (now exported from the root entry), `lumenLocales`, `LumenLocale`, and `resolveLumenLocale` instead of `lumenDateLocales`, `LumenDateLocale`, and `resolveLumenDateLocale`. `exportThemeFigmaVariables` is no longer public; export a complete Figma variable collection with `exportLumenThemePackFigma`, or use `exportThemeBuilderValue(tokens, scheme, 'figma')` for the single-mode theme builder output.
