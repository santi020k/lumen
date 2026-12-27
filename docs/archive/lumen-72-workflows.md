# Lumen 7.2 application workflows

## Local observations through `ce5326657`

- The project generator wrote all six React apps and three native settings projects without a
  skipped file or conflict. With workspace source aliases and React Strict Mode, each web app fit
  a 390 CSS pixel viewport. The notebook created a 128 × 128 PNG and an ICO. A second run kept
  the existing files.
- In Chrome, the dashboard at 900 CSS pixels changed from a 256 pixel sidebar to a 104 pixel rail.
  Astro, React and Elements kept the focused link when switching between rail and sidebar. At
  390 pixels focus moved to the navigation trigger. Enter opened the sheet and focused a link.
  Widening preserved link focus. The checks included a long German label, dark mode and reduced motion.
- Local fixtures covered checkout, billing, CSV export, stopping an AI response, calendar navigation,
  keyboard commands and notebook recovery after corrupt storage. Records checks included paste,
  undo and redo, filter restoration on reload and recovery from an invalid URL.
- The quality dashboard listed 295 components. A listed test describes available coverage.
  It does not establish that the test passed on this revision.

These observations used local sources. Packaged installs, native builds, physical devices,
screen readers and new authenticated benchmark runs remain outside this evidence.

## Reproducing the workflows

### Interaction and typography

Use the [appearance workbench](../appearance-workbench.md) to change the preset, density,
typography, colors and motion. Add a task to the launch checklist, toggle it and reset the list.
Check the heading wrap and counter alignment. Follow the [motion review](component-motion-7.2.md)
to reverse an expanding disclosure and switch on reduced motion while it closes.

### Adaptive layouts

Install `lumen add adaptive-overlay dashboard --target react` in a fixture project.
Type a draft in the overlay and resize from anchored panel to centered dialog to sheet and back.
Check the draft and focus at each width. Repeat the [navigation](../consumer-ui-recipes.md#responsive-navigation)
sequence above, including Escape from the phone sheet.

### Application controls

Install `lumen add operational-records --target react`. Paste a tab-separated block with one
negative monthly revenue value. Confirm the entire block is rejected. Correct the value, paste
again and exercise undo and redo. Save a nested filter, reload its URL, resize the table into
cards and expand an activity group. Try the [retry example](../consumer-ui-recipes.md#asynchronous-actions-and-recovery)
and check that a second submission while pending does not start another request.

### Consumer adoption

Repeat the [form and search comparison](lumen-7-consumer-survey.md#browser-comparison-for-72)
with local data. Edit a whole-peso amount in the middle, recover from a search with no matches,
choose a result with the keyboard and verify focus after dismissal.

### Agents

Ask [MCP](../../packages/mcp/README.md) for `editable-customer-dashboard` through
`lumen_get_components`. Check the target imports, styles, props, icon examples and wiring.
Pass a misspelled component to `lumen_validate`, apply the correction and repeat.
Use the [rendered audit](../rendered-audit.md) on a local preview to inspect overflow, spacing,
accessibility and theme issues. [Compare saved reports](../ai-efficiency.md#compare-saved-runs-over-time)
only when the model, tasks and measurement protocol match.

### Developer tools

In a disposable [consumer project](../../packages/lumen/README.md), run `lumen init`,
`lumen add dashboard`, `lumen inspect Button` and `lumen theme import brand.json --dry-run`.
Duplicate an adapter stylesheet import and inspect `lumen doctor --fix --dry-run` before applying
the repair. Give `lumen audit-unused` a local build report to see bundle contributions. Compare
two local screenshots with `lumen upgrade --preview --before old.png --after new.png --out diff.html`.

### Application starters

Follow the [Create guide](../create.md#react-application-starters). Try team and billing edits,
export transactions, open nested commands and recent actions, and retry checkout. Preview an
attachment and watch upload progress before stopping a streamed reply. Reload an edited notebook.
For [native settings](../create.md#native-settings-starters), enable **Simulate offline**, save,
turn it off and retry with the same draft.

### Quality dashboard

Open the parity page, select a component and compare the reported adapters and nine evidence
categories with its JSON report. The [dashboard source](../../apps/docs/src/data/quality-dashboard.ts)
distinguishes measurements, test coverage, documentation and gaps. Check that unavailable
screen reader and device results remain marked as missing.
