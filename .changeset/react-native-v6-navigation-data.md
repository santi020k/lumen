---
"@santi020k/lumen-react-native": minor
---

Bring React Native navigation, selection and data components to the v6 web look.

- `LumenTabs` sits on a muted, rounded track; the selected tab lifts onto the surface with the small
  shadow instead of a brand underline, and its label no longer turns bold. `LumenSegmentedControl`
  uses the strong track with a lifted selected option and 14pt medium labels.
- `LumenCheckbox` draws an 18pt box with a check icon instead of a text glyph.
- `LumenStepper` draws 28pt markers: a line ring for upcoming steps, a soft brand fill with a faint
  ring for the current step and a brand fill with a check for complete steps, joined by connectors
  that turn brand once a step is complete. State words are announced but no longer drawn.
- `LumenTimeline` uses hollow brand dots on a continuous 2pt rail. `LumenBreadcrumb` separates
  soft-ink links with muted chevrons and shows the current page in semibold ink.
- `LumenTree` rows are quiet pressable rows with rotating disclosure chevrons, 20pt indentation with
  guide lines and a soft brand selection fill; the level is announced instead of drawn.
  `LumenTreeSelect` uses a field-style trigger and option rows.
- `LumenCascader` now opens its drill-down panel from a field-style trigger, closed by default, and
  closes it after a leaf selection.
- `LumenCommand` is one framed panel with quiet result rows and icon buttons for close, previous and
  next. `LumenTransfer`, `LumenCarousel` and `LumenTour` navigate with chevron and close icon buttons.
- `LumenTable` and `LumenDataTable` render in one framed container with quiet headers, soft row
  dividers and inline sort headers with chevron indicators; selected rows use the soft brand fill.
  Columns accept `align: 'end'` to right-align numbers with tabular digits.
- `LumenCalendar` sits in a framed surface with ghost chevron navigation, 36pt day cells, a brand dot
  for today and a solid brand selection.
