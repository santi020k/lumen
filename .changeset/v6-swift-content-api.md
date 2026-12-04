---
"@santi020k/lumen": minor
---

Extend the SwiftUI content contracts without replacing existing localized-key calls. DateField,
EmptyState, ErrorState, SectionHeader, Toast and IconButton accept `LumenTextContent` for runtime,
verbatim and localized copy. DateField accepts a custom native label with a required
`accessibilityLabel: LumenTextContent` applied directly to its native picker. Earlier v6 preview
custom-label calls must add that argument; title-based calls are unchanged. SectionHeader accepts
decorative leading content, and Toast accepts a caller-supplied dismiss label.

Divider supports explicit horizontal and vertical orientation. TextField and Textarea accept a
validation-only grapheme `characterLimit` and a localized or caller-formatted counter. Text,
selection, paste and IME composition remain host-owned; limits do not truncate input. The public
`LumenCharacterCountSnapshot` reports count, remaining characters and over-limit state for host
submission rules.
