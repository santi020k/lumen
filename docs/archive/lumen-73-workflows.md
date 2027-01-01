# Lumen 7.3 workflow review

## Installed packages

The local candidate at `79446d632` includes the 7.3.0 CLI, ESLint plugin and Biome plugin.
The React and core packages remain at 7.2.0. The checks used macOS 27.2.1, Node 22.23.5,
pnpm 12.30.1 and synthetic records. These are local results. No publication was measured.

For a fresh consumer, pack each built package with `pnpm pack --pack-destination "$archives"`.
From an empty npm project install the archives with `npm install --ignore-scripts --no-audit --no-fund`.
The [starter runner](../../scripts/starter-consumer.mjs) generates each application with
`lumen create --framework react --template <template> --cwd <directory>`. The browser and
linter checks below are part of `pnpm run measure:subscribe-form` and
`pnpm run check:consumer-packages`, respectively.

- The AI, commerce, desktop, finance, productivity and SaaS starters built from their generated
  manifests. All six loaded at 1280 pixels, resized to 390 and returned to 1280 without horizontal
  overflow or page errors in Chromium, Firefox and WebKit. The Vite builds warned that bundling
  may drop the client directive.
- The [installed plugin checks](../../scripts/consumer-linters.mjs) ran in the SaaS starter.
  Both tools rejected a private React icon import. ESLint suggested the public icons entry.
  Applying the suggestion produced a loadable import that both tools accepted. A native button,
  link and checkbox passed. Hand-built button and switch roles each produced a warning.
- The [records checks](../../scripts/consumer-records-browser.mjs) covered invalid filter links,
  paste rejection, undo, redo, keyboard resizing, email correction and draft focus. A long Spanish
  overlay trigger initially made a 390 pixel page 420 pixels wide. Wrapping the label removed the
  overflow. Matched 1280 pixel light and dark captures were unchanged. The same dialog kept its
  draft and focus at 1280, 900 and 390 pixels.
- The [keyboard checks](../../scripts/consumer-focus-browser.mjs) covered the dashboard, Combobox,
  SearchDialog, SeatMap and DotSurface with German labels, dark mode, reduced motion and a 20 pixel
  root font. Widening the dashboard from the menu button, Close or a navigation link always left
  focus on a visible control. WebKit uses Option+Tab to include buttons and links.

## Notebook recovery

The Tauri 2.13.1 fixture ran the generated desktop app in separate macOS WebViews. A failed
storage write preserved the draft for retry. Deleting the saved notebook in another context
prevented a stale save from recreating it.

A Web Lock alone allowed two native windows to report success because the second window could
still see an older local storage value. The starter now compares a revision in an IndexedDB
transaction. Note contents stay in local storage. In 20 paired launches with simultaneous
edits, exactly one save succeeded each time. The other window kept its draft and reported a
conflict. The packed browser check repeats the race with two pages in one context.

## Native settings

The settings sources used for the device review match the generated starters in this candidate.
The fixtures changed a local display name, simulated an offline save and retried the same draft.
Elapsed time includes two simulated 600 ms requests.

| Fixture                      | Observation                                                                          | Scope                                      |
| ---------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------ |
| SwiftUI on iPhone 17 Pro Max | Retry saved the draft in 1.22 seconds. A fresh model restored the encoded draft.     | Instrumented app                           |
| Expo on iPhone 17 Pro Max    | Retry saved the draft in 1.25 seconds.                                               | Instrumented app                           |
| Compose on the JVM           | The failed request left the saved profile unchanged. Retry saved the original draft. | Extracted model with in-memory preferences |

Apple UI automation failed during authentication. The phone fixtures drove the form models
directly. They do not establish native keyboard input, operating system scene restoration or
screen reader speech. No physical Android device was connected. These observations do not
supply component-level device measurements for the quality dashboard.

## Release checks

All 81 targeted checks passed at `79446d632`. These included 15 recovery and overlay checks,
18 CI selection and reuse checks and 48 deployment, retry and release timing checks.

Local fixtures exercised the Quality 6 planner with unchanged inputs, one-file changes,
renames and failed lanes. The records and focus helpers now select the browser job. Changes
to unrelated native adapters can reuse successful browser work. Deployment fixtures covered
transient and persistent revision mismatches and retrying verified artifacts. Production
timings remain open in the [roadmap](../feature-roadmap.md#lumen-73-priorities).

## Orbit comparison

The [Orbit protocol](../../examples/ai-benchmark/v7-round/README.md) ran three times per
configuration with Claude Sonnet 5.5 at medium effort. The subscription runs used a local
7.3.0 candidate. The React and core archives matched the final package contents. The CLI
archive differed from `79446d632` in the desktop notebook and adaptive overlay styles.
The table reports medians. The blind judge used Claude Opus 5.5 at high effort.

| Configuration       | Minutes | Total tokens | Runtime errors | Blind score out of 10 |
| ------------------- | ------: | -----------: | -------------: | --------------------: |
| No library          |    3.72 |      288,091 |              0 |                  8.17 |
| Lumen 6             |    2.77 |    1,244,684 |              0 |                  7.67 |
| Lumen 7.3 candidate |    3.37 |    1,057,076 |              0 |                  7.83 |

All nine builds passed all 24 behavior checks without horizontal overflow. In rounds two
and three, axe flagged the Fleet table caption in light mode at both widths. The generated
Lumen 7 apps applied 80% and 85% opacity to the already muted caption, reducing contrast to
3.85 and 4.24 respectively. Keep the default caption color at full opacity.

Compared with the [December 18 Lumen 7 median](lumen-72-workflows.md#saved-agent-comparison-reviewed-for-72),
the candidate took 55 seconds longer and used 92,558 more tokens. Both had zero runtime
errors. The blind score moved from 8.00 to 7.83. Each configuration won one of the three
new rounds. Three runs per configuration cannot establish a trend.
