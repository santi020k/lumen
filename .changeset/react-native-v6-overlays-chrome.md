---
"@santi020k/lumen-react-native": minor
---

Bring React Native overlays, navigation chrome and scheduling surfaces to the v6 web look.

- Alert dialogs, sheets, adaptive modals and the tour share one scrim: an ink wash at 48% in light
  schemes and black at 60% in dark ones, replacing the separate 50% and 40% black backdrops.
- Dialogs and sheets use the surface line, an 18pt semibold title over a 14pt ink-soft description,
  and keep actions 24pt below the content. Docked sheets draw only their top edge. A scrolling sheet
  body shows a hairline under the heading and above the actions only while content runs beneath them.
- `LumenMenu` uses a 4pt inset, the surface line and 44pt rows; destructive items mix danger into ink
  and disabled items mute. Tooltips are compact inverted bubbles with 12pt medium copy, at most 256pt
  wide, on the medium shadow.
- The selected `LumenNavigationBar` destination sits on a brand-soft pill with a brand icon and an
  ink label; labels are 12pt medium and the bar's top hairline uses the surface line.
- `LumenSectionHeader` titles in 18pt bold with a muted count pill and a 14pt description.
  `LumenSettingsRow` uses a 15pt semibold label, a 13pt description and 12pt vertical padding.
- `LumenSkeleton` pulses between full and 55% opacity over 1.6 seconds and holds still at full
  opacity when reduce motion is on; rectangles use the small radius.
- `LumenAgenda` and `LumenSchedule` render in a framed surface panel with ghost chevron navigation.
  Agenda rows put a muted tabular time after the title and divide with hairlines. Schedule events
  are brand-soft blocks with a 3pt brand bar and show their time; columns divide with surface-line
  rules and the move controls are arrow icon buttons.
- Kanban columns are muted panels with a count pill, and cards carry quiet icon buttons for dragging
  and moving that keep their localized accessible labels. Add and open actions are quiet buttons.
