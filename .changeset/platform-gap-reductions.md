---
"@santi020k/lumen-core": minor
"@santi020k/lumen-react-native": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Reduce differences between native adapters and the web component contracts.

- Compose `LumenIconButton` supports loading with a localized state description, a decorative
  spinner, preserved action name and tone, and blocked activation.
- React Native, SwiftUI, and Compose add `LumenTimer`: absolute countdown and elapsed time,
  localized clock/unit output, background pause and foreground refresh, and opt-in polite
  completion or minute announcements. A running countdown reports completion once per target;
  initially expired and invalid targets remain silent.
- Native `LumenGauge` accepts 2–24 visual segments while retaining precise fractional progress.
- Native Kanban boards and columns add `onMove` with the card, source and destination IDs, and
  zero-based indices after source removal. Existing controlled state callbacks and bindings remain.
  A local move does not confirm that application persistence succeeded.
- Core exposes focused `/timer` and `/status-display` imports for native consumers.

Native component documentation, registry entries, playgrounds and regression coverage accompany
the contracts. Compose consumers must rebuild against the updated v6 signatures. Android API 23
uses the Timer `formatUnit` callback for translated duration units; API 24+ uses platform ICU.
