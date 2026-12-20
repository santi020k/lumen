---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-tokens": minor
---

Add type roles and page rhythm. The canonical tokens gain eleven roles under
`typography.text-style`, from `display` to `micro`, exposed on the web as `--ui-text-<role>` and
`--ui-text-<role>-leading`. Components share these roles, including headings that previously used
local sizes. `Typography` takes a `variant` to apply one role. Heading slots read `--ui-font-heading`,
falling back to the face they inherit, and Paper sets its serif through it, so WorkspacePanel,
ErrorState and Empty titles now share Paper's serif. Spacing gains `4xl`, `5xl` and a fluid `page`
role: Stack and Grid accept them as `gap`, and Hero's block padding uses `page`, which grows from
48px on phones to 96px. Theme presets, theme packs and the theme builder carry `ui-space-4xl` and
`ui-space-5xl` and scale them with density; packs without them still import. Core exports
`lumenTextRoles`, `lumenTextStyles` and `normalizeLumenTextRole`, and React Native gains the text
size, line height and spacing constants.
