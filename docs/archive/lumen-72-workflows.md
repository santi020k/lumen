# Lumen 7.2 application workflows

## Local observations through `ce5326657`

- The project generator wrote all six React apps and three native settings projects without a
  skipped file or conflict. With workspace source aliases and React Strict Mode, each web app fit
  a 390 CSS pixel viewport. The notebook created a 128 × 128 PNG and an ICO. A second run kept
  the existing files.
- In Chrome, the dashboard at 900 CSS pixels changed from a 256 pixel sidebar to a 104 pixel rail.
  Astro, React and Elements kept the focused link when switching between rail and sidebar. At
  390 pixels focus moved to the navigation trigger. Enter opened the sheet. The original check
  then assigned focus to a link before widening and confirmed that the link kept focus. The checks included a long German label, dark mode and reduced motion.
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

## Keyboard observations at `f80847c75`

Chrome used local synthetic data at 390 and 1440 CSS pixels with reduced motion enabled.
These are desktop browser observations at two viewport sizes. They do not cover screen readers.

- In the delivery city Combobox, typing `medellin`, pressing Arrow Down and Enter, then searching
  for an unknown city and pressing Escape restored the selection. The form submitted `mde` for Medellín.
- In SearchDialog, an unknown query returned zero links. Searching for `dialog` and pressing
  Arrow Down focused the Dialog result. Escape returned focus to the search trigger.
- In the dashboard shell for Astro, React and Elements, Enter opened the phone sheet and kept
  focus on the trigger. Tab reached Close. Widening to 900 pixels while either button had focus
  moved focus to the document body. The original link check missed this case.

## Dashboard keyboard follow-up at `3cce8f8db`

Chrome used the Astro, React and Elements dashboard shells with reduced motion enabled.
At 390 CSS pixels, Enter on the menu button opened the sheet and Tab reached Close.
Widening to 900 pixels from either button focused Overview. The same held after Escape.
Tabbing through Close and Overview to Projects before widening kept focus on Projects.
The header search kept its query, focus and selected text while resizing through 390, 320,
480 and 1440 pixels. These checks used the local templates and workspace sources.

## React recipe playback at `35594f956`

With local HTTP fixtures in Chromium, Firefox and WebKit, Shift and Right Arrow moved
the workspace split from 60% to 70%. Collapsing and reopening the second panel kept
its notes. Reloading restored the split. Two additions in a single event produced
three distinct row IDs including the initial row. Continuing with a blank project name
focused the invalid field and set `aria-invalid`. After reload, restoring the draft at
390 CSS pixels recovered the project name without horizontal page overflow.
Firefox also restored the layout and draft with the same fixture over HTTPS.

## DotSurface and SeatMap keyboard review at `44aa003ac`

Local Chromium, Firefox and WebKit previews used synthetic data. The 390 CSS pixel
viewport used reduced motion. Screen reader speech and physical devices remain unchecked.

- The DotSurface fixture included a button that overrides inherited visibility.
  Focus skipped the button while pending and after failure. Once ready, the button
  received focus. This worked with a canvas at 1280 CSS pixels and without one at
  390 CSS pixels. The Astro preview exposed one status region on failure.
- In the Astro SeatMap preview, arrow keys skipped the occupied B3 seat.
  With four seats selected, trying B6 kept focus there and showed the limit.
  After deselecting B5, a form reset cleared the selection and kept focus on B5.
  One seat remained in the tab order.

## React effect loading at `ce7a08559`

A local Chromium fixture rendered CanvasToolbar with two buttons through the React
package's public source entry. Arrow Right moved focus from the first button to the
second on both revisions. The general dots entry stopped loading for this fixture.

With esbuild 0.28.2, minified browser ESM and code splitting enabled, the requested
JavaScript outside the main entry fell from 28,546 gzip bytes at `d51c2844e` to
18,580 at `ce7a08559`. The main entry grew from 224,439 to 224,487 raw bytes.
These figures use Node's default gzip on each requested chunk and exclude HTTP headers.
The quality dashboard bundles each export into a single file including lazy imports,
so its totals answer a different question.

## Saved agent comparison reviewed for 7.2

The [December 18 round](../../examples/ai-benchmark/v7-round/README.md#results-18-december-2026)
used the same task, model and effort across three runs per configuration. The medians below
come from the [saved results](../../examples/ai-benchmark/v7-round/results/2026-12-18/results.json).
The error column counts runtime and navigation errors recorded by the verifier.

| Configuration                       | Minutes | Total tokens | Errors | Blind score out of 10 |
| ----------------------------------- | ------: | -----------: | -----: | --------------------: |
| Lumen 6                             |    3.13 |    1,469,199 |      0 |                  7.83 |
| Lumen 7                             |    2.45 |      964,518 |      0 |                  8.00 |
| Lumen 7 with the revised MCP server |    2.75 |      991,610 |      0 |               Unrated |

All three configurations had a median of 24 of 24 checks. The revised server used fewer
MCP result characters but took 18 seconds longer and used 27,092 more total tokens at the
median than the original Lumen 7 configuration. Only three runs informed each median.
These runs predate the 7.2 candidate. A comparison with 7.2 needs matching runs and a
blind review of the new output.

## React starter and records playback from `cf1331efc`

Local Vite pages loaded the React and core JavaScript from workspace source. The templates
and styles came from local package archives, repacked after each CSS fix. The observations
below include those fixes. The release check still needs to run with compiled packages.

- Chromium, Firefox and WebKit kept the value and focus when changing the viewport from
  1280 to 390 CSS pixels and back. The fields were the sign-in email, transaction description,
  product search, message draft, command search and notebook text. After a simulated outage,
  retrying sign-in opened workspace setup. Retrying a failed local AI response completed it,
  and saved notebook text survived a reload in the browser.
- In WebKit the finance form legend kept its desktop width after a resize, making the page
  442 px wide at 390 px. Letting the grid size the legend kept the page at 390 px.
- In all three engines, opening a broken filter showed four of six customers. The repaired
  address kept an unrelated query parameter and fragment. Reloading cleared the warning.
  An invalid email exposed a field error. Escape restored the original value.
- With records in the primary workspace panel, the table initially had zero width. After
  sizing the section to its grid area, End set the panel to 75% and the table measured
  1,006 px at a 1600 px viewport. Home set it to 25% and displayed cards. Shift and Right
  Arrow moved it to 35%. The separator kept focus and the email edit stayed in place.
  Reloading restored the 35% split.
- A synthetic paste with a negative revenue left both rows unchanged. Pasting two valid
  amounts changed both together. Keyboard undo and redo restored both sets of values.
  Firefox needed a synthetic event carrying the data explicitly. These observations do
  not cover operating system clipboard access.
- In dark mode with reduced motion and a 20 px root font, both the records editor and
  finance form kept a long Spanish entry and input focus when narrowed to 390 px. The
  document stayed at 390 px in all three engines.

## Starter recovery review from `bc00869d4`

In two browser windows on the same origin, a save in the second window replaced the
first window's newer notes. With the storage comparison in place, the second window
kept its draft, reported the conflict and left the first window's saved text intact.
Two consecutive saves in the same window and a save after reloading still worked.
Chromium, Firefox and WebKit showed the same results at 1120 and 390 CSS pixels.

In a separate 390 px dark viewport with reduced motion, all three engines kept the
original unreadable text in a backup. A simulated storage failure preserved the edit.
Retrying after storage recovered wrote the edit, and deleting the stored notebook
before a subsequent save triggered the conflict message. These cases used the React
starter in browsers. Simultaneous writes and the Tauri shell remain unverified.

A Chromium fixture mounted the generated Expo form hook with its local profile store.
Updating the name and email together originally lost the name. After the fix both
fields survived a simulated offline failure. A bio edit during retry stayed unsaved
when the first request finished. Two immediate submit calls after a name change made
one request with the new name. This exercised the hook without React Native views.
Native input events, SwiftUI scene restoration and Android activity recreation still
need device review.
