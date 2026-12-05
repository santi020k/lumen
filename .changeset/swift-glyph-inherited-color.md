---
"@santi020k/lumen": patch
---

Draw SwiftUI catalog glyphs that have no explicit color in the surrounding foreground style. They
used to reset to the default primary, so ghost icon buttons (calendar, agenda, schedule and carousel
navigation, command palette and tour close, search clear, Kanban moves, media viewport actions),
the sheet close button, chip remove buttons, chart data disclosures, the Kanban column add button
and watch status icons ignored the color their control or row set.
