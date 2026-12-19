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
`--ui-text-<role>-leading`. Every component reads its text sizes from them, and sizes render as
before. `Typography` takes a `variant` to apply one role. Heading slots read `--ui-font-heading`,
falling back to the face they inherit, and Paper sets its serif through it, so WorkspacePanel,
ErrorState and Empty titles now share Paper's serif. Spacing gains `4xl`, `5xl` and a fluid `page`
role: Stack and Grid accept them as `gap`, and Hero's block padding uses `page`, which grows from
48px on phones to 96px. Core exports `lumenTextRoles`, `lumenTextStyles` and
`normalizeLumenTextRole`, and React Native gains the text size, line height and spacing constants.
