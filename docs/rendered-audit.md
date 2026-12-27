# Opt-in rendered audit

Use the existing Lumen CLI to inspect an already running loopback route. Install the CLI separately
from the runtime adapter. The audit resolves an existing Playwright development tool from the target
project or an ancestor workspace node_modules directory.

    pnpm add -D @santi020k/lumen @playwright/test
    pnpm exec playwright install chromium
    pnpm exec lumen audit-rendered http://127.0.0.1:4321/ --cwd . --json

Tool and browser installation are explicit operator steps. The audit opens a fresh headless context.
The ordinary source-only doctor command continues to inspect files without loading optional browser
tooling.

## Inputs and output

The default browser is Chromium and the default viewports are 390x844 and 1280x900. Select WebKit or
Firefox through --browser. Repeat --viewport WIDTHxHEIGHT to inspect up to eight viewports. Dimensions
must be from 200 through 4096. --timeout-ms accepts 100 through 60000 and defaults to 10000.
--settle-ms accepts 0 through 5000 and defaults to 200 after the load event.

Each route record contains the requested/final route, viewport, document dimensions, horizontal
overflow, console warnings/errors, page errors, blocked or failed requests, script/style requests,
control and spacing checks, and one polish pass per theme.
Request records distinguish pending, finished, and failed requests and include HTTP status when
observed. The tool records browser name and version.

Exit codes are 0 for measured checks without findings, 1 for issues or incomplete observations, and 2
for invalid configuration or unavailable tooling. --json emits a single structured report. Use
lumen audit-rendered --help for the complete options.

HTTP and HTTPS inputs must use localhost, a 127.x.x.x address, or [::1], with URL credentials omitted.
External HTTP requests and all WebSocket connections are blocked. Use a built preview when an app
requires a development socket. Redirects are recorded and blocked, including local redirects.
Supply the intended canonical loopback destination explicitly for another audit. The report marks
guarded or unfinished observations with observationComplete: false. Console/page errors and
measured overflow are findings even when the observation completes.

Reports omit URL credentials, query strings, and fragments. Console warning/error text is retained
for diagnosis. Review that text before sharing a report.

## Explain a requested JavaScript chunk

For a Vite 8 client build, add the optional plugin from the Lumen CLI package to the app's
`plugins` list. In Astro, put it under `vite.plugins` in `astro.config.mjs`.

```js
import { defineConfig } from 'vite'
import { lumenBuildReport } from '@santi020k/lumen/vite/build-report'

export default defineConfig({ plugins: [lumenBuildReport()] })
```

Build and serve that same output, then run:

    pnpm exec lumen audit-rendered http://127.0.0.1:4321/ --build-report .cache/lumen/build-report.json

Each matched script lists the Lumen modules the bundler associated with that chunk and one
build-time import chain for each. Use the first application module in a chain to investigate
why the dependency is present. A shared chunk may have several import paths. The browser
request establishes which chunks loaded; the chain describes a possible build dependency.
An entry with only a module name means the bundler supplied no path from a client entry.

The report is local to the build and uses origin-relative Vite bases, including subdirectories.
Use a distinct filename for each application build. It recognizes installed packages under
`node_modules/@santi020k/lumen*`. Externalized modules and workspace aliases that bypass the
installed packages require separate evidence. Use an explicit inventory to enforce a route policy.

## Enlarged text

Pass `--text-scale 200` to multiply the page's computed root font size by two after loading.
The accepted integer range is 100 through 200. The audit waits for loaded fonts and the configured
settle period before measuring. Each route reports `textScale` and `clippedControls`, including
control tag, ID, and horizontal/vertical overflow in pixels. Clipped controls cause exit code 1.

    pnpm exec lumen audit-rendered http://127.0.0.1:4321/guides/build-an-editorial-article --viewport 320x844 --text-scale 200 --json

The check examines visible links, buttons, labels, summaries and button/tab roles with text whose
own box uses hidden or clipped overflow. A one-pixel tolerance accommodates rounding. Scrollable
code and tables remain scrollable. Hidden and inert controls are excluded. Reports omit control
text to avoid collecting page content.

This is root-relative text enlargement. Fixed-pixel text, clipping by ancestor boxes, text covered
by other elements, and unopened overlays require separate interaction and visual checks. The tool
measures the loaded state. Repeat the route without the flag for its original size, and verify
keyboard paths and content manually. A passing result covers only the reported measurements.

## Polish checks

After the layout measurement, the audit runs one pass per theme on the loaded page at each
viewport. The default is a light pass and a dark pass. Repeat `--theme light` or `--theme dark` to
choose. Each pass sets `prefers-color-scheme` and the `data-theme` attribute on `<html>`, then waits
for the settle period. A suffixed theme keeps its family: `santi020k-light` becomes
`santi020k-dark`. The pass also updates `data-lumen-scheme` and a `light` or `dark` class on
`<html>` when the page uses them, and finishes running CSS transitions. Overflow, console and
request records come from the first load.

    pnpm exec lumen audit-rendered http://127.0.0.1:5173/ --viewport 390x844 --theme dark --json

Each pass reports:

- Mid-word breaks. A word whose letters render on more than one line is a finding. Breaks at
  hyphens, dashes, slashes and soft hyphens are allowed. The check skips `pre`, `code`, `kbd` and
  `samp` text, URL-like tokens, tokens longer than 30 characters, scripts written without spaces,
  and hidden, inert or visually hidden elements. Automatic hyphenation counts as a break.
- Low text contrast. The audit blends the text color, including opacity, over the nearest opaque
  ancestor background and the canvas, then computes the WCAG 2 contrast ratio. Text needs 4.5:1,
  or 3:1 when it is at least 24px, or at least 18.66px at weight 700 or more. Disabled controls are
  skipped. Text over a background image, gradient, filter, blend mode or backdrop filter counts as
  unmeasured.
- A consistency summary: distinct text colors, background colors, font sizes, border radii, button
  heights and text-input heights, with the most frequent values first. Colors are matched to the
  public Lumen color tokens, resolved through `hsl(var(--token))` on the page. A match allows two
  units per RGB channel, and an alpha variant prints as `ink/0.45`. Colors that match no token are
  listed as off-token. Pages that don't define the tokens print "not checked".

Mid-word breaks and low-contrast texts are findings and set exit code 1. The consistency summary is
information. Turn checks off with `--skip words`, `--skip contrast` or `--skip consistency`, or
comma-separate them: `--skip words,consistency`.

Findings identify an element by a short CSS path: tag, ID, up to two classes with `ui-*` classes
first, and one `data-ui-*` attribute. Reports omit the text itself, and a mid-word break gives only
the word's letter count. Contrast findings list the measured ratio, the required ratio, both blended
colors with their token names, the font size and the weight. Repeated findings with the same path and
colors are merged into one entry with a count.

Text output lists findings first, then one line per consistency measure. It shows up to 20 findings
of each kind per pass and ends the list with "+N more":

    Theme dark (data-theme=dark): 1 mid-word break; 3 low-contrast texts (10 measured, 1 unmeasured)
      Mid-word break: main#app > section.ui-card.card[data-ui-variant="feature"] > h2.ui-card-title (13-letter word)
      Low contrast: main#app > section.ui-card.card[data-ui-variant="feature"] > p.muted 1.95:1 (needs 4.5:1), text ink-muted rgb(73 73 80), background surface rgb(25 25 31), 16px 400
      Low contrast: main#app > p.off 1.07:1 (needs 4.5:1), text rgb(17 24 39), background canvas rgb(16 16 20), 16px 400
      Low contrast: main#app > button 3.56:1 (needs 4.5:1), text on-brand rgb(255 255 255), background brand rgb(138 117 240), 13.3px 400 x2
      Text colors: 5 distinct: ink x4, on-brand x2, ink-muted, rgb(17 24 39), ink/0.45
      Background colors: 3 distinct: surface x3, brand x2, canvas
      Font sizes: 3 distinct: 13.3px x2, 16px x6, 28px
      Border radii: 2 distinct: 8px x2, 12px
      Button heights: 2 distinct: 36px, 44px
      Input heights: 1 distinct: 44px x2
      Off-token colors: 1: text rgb(17 24 39)

In JSON, each route has a `polish` array with one entry per theme. An entry holds `theme`,
`themeAttribute`, `midWordBreaks`, `contrast`, `consistency` and `scanLimitReached`. A skipped check
is `null`. Totals count every finding. The finding lists keep up to 100 entries: contrast findings
with the lowest ratio first and mid-word breaks with the highest count first. Each consistency
measure keeps its 20 most frequent values. A pass stops scanning after 20,000 text nodes, 50,000
words or 20,000 elements, and then reports `scanLimitReached: true`.

The checks read the light DOM of the loaded state. They don't enter shadow roots, open overlays or
measure text drawn in images. The contrast check uses the WCAG 2 formula, not APCA. A passing result
covers only the measured text.

## Controls and spacing

After the layout measurement and before the theme passes, the audit checks controls and sibling
spacing once per viewport. Neither check depends on the color scheme.

Inaccessible controls are findings and set exit code 1. The check examines links, buttons, form
fields, `summary` and elements with a widget role such as `button`, `checkbox`, `tab`, `slider` or
`combobox`. It reports:

- Unnamed control. No `aria-label`, `aria-labelledby` text, `title`, associated `<label>`,
  placeholder, input value or, for buttons, links, tabs, options and similar roles, readable content.
  Content counts text, image `alt`, SVG `<title>`, descendant `aria-label` and generated `::before`
  or `::after` text, and skips `aria-hidden` and hidden descendants. A submit or reset input has a
  default name. A `select` takes its name only from a label, not from its options.
- Not keyboard focusable. An element with a widget role that is not natively focusable, has no
  `tabindex` and is not disabled. Items inside a `menu`, `menubar`, `listbox`, `tablist`,
  `radiogroup`, `tree`, `treegrid`, `grid` or `toolbar`, or under `aria-activedescendant`, are
  skipped, because the container may manage focus. So is a widget that wraps a focusable element.
- Focusable inside `aria-hidden`. A control in the tab order whose subtree is hidden from assistive
  technology. Focus guards (`data-focus-guard`, `data-radix-focus-guard`, `data-focus-trap-sentinel`)
  and boxes one pixel or smaller are skipped.
- Positive tabindex. A `tabindex` above 0, which moves the control ahead of the reading order.
- Click handler without role or focus. An element with an inline `onclick` attribute, no role, no
  focusable descendant and no native focus. Listeners added from script can't be seen, so this only
  covers inline handlers.

Hidden, inert and undisplayed controls are skipped. Transparent controls are kept, because they stay
operable. The name check is a conservative approximation of the accessible name computation: when
it can't tell, such as past 200 descendants or 16 `aria-labelledby` references, the control counts
as named. The audit never focuses, clicks or types, so focus indicators, focus traps and key
handlers need a manual keyboard pass.

Uneven spacing is information and doesn't change the exit code, because layout intent can't be
inferred. The check measures flex and grid containers whose in-flow children sit on a single row or
column and reports a gap that breaks the prevailing rhythm. A strict majority of gaps must agree
within one pixel, the container needs at least four items, and an outlier differs by 4px or more.
Much larger gaps, more than three times the usual gap plus 24px, read as an intentional split such
as a spacer and are not reported. Flush layouts, alternating rhythms, wrapped or two-dimensional
grids, overlapping items, containers with loose text or generated content, and containers with a
transformed or `display: contents` child are skipped. Absolutely and fixed positioned children
are ignored. The summary also counts every measured sibling gap. `--skip consistency` turns the
spacing check off; the control check always runs.

    Controls: 2 inaccessible controls (48 examined)
      Unnamed control: main#app > button.ui-button.icon (button) x2
      Not keyboard focusable: main#app > div.card (div role=button)
    Spacing: 1 uneven gap (12 flex/grid containers measured)
      Uneven gap: main#app > ul.ui-stack (column): 16px expected, 4px in 1 of 3 gaps
      Sibling gaps: 3 distinct: 4px, 8px x9, 16px x6

In JSON, each route has `controls` and `spacing`. `controls` holds `examined`, `total`, `findings`
and `scanLimitReached`; each finding has `kind` (`unnamed`, `not-focusable`, `hidden-focusable`,
`positive-tabindex` or `click-without-role`), `path`, `control` and `count`. `control` is the tag,
input type and role, such as `input type=checkbox` or `div role=button`. `spacing` holds
`containers`, `total`, `findings`, `gaps` and `scanLimitReached`; each finding has `path`, `axis`,
`expected`, `outliers`, `gaps`, `uneven` and `count`. A skipped check is `null`. Findings use the
same short CSS paths as the polish checks and merge repeats into a count. Reports omit control text,
labels and form values; a path carries only the tag, ID, classes and one `data-ui-*` hint. The lists keep up to 100 findings, and text output shows
up to 20 per check. Each scan stops after 20,000 elements, and the spacing check after 2,000
containers or at containers with more than 200 children, and then reports `scanLimitReached: true`.

## Explicit asset expectations

Pass --asset-expectations ./lumen-assets.json to classify known Lumen request URLs.

    {
      "knownLumenAssets": [
        "/_astro/dialog.a1b2.js",
        "/_astro/phone-input.c3d4.js",
        "/_astro/controls.e5f6.css"
      ],
      "allowedLumenAssets": [
        "/_astro/dialog.a1b2.js",
        "/_astro/controls.e5f6.css"
      ]
    }

Build this inventory from bundler metadata with verified Lumen ownership. Matching uses exact
origin-relative paths or absolute loopback URLs. Entries omit query strings and fragments.
Allowed assets must be included in the known list.

Observed known assets outside the allowlist are findings. Allowed assets that were not requested
are reported separately, because they may belong to another route or later interaction. Other
script/style paths remain unclassified, including hashed filenames. Without supplied expectations,
the asset audit scope is unknown. The report makes no complete-delivery-conformance assertion from
that request list.

The audit captures the bounded load state at each viewport. HTTP responses are buffered through
Playwright to enforce the redirect boundary. This tool supports layout, console, and request
inspection. Use the repository's route-delivery benchmarks for timing and transfer-performance
measurements.

## Validation

Run pnpm run test:rendered-audit from the repository root. Its controlled local HTTP fixture checks
Chromium and WebKit reports, overflow, console/page errors, explicit asset inventories, redirects,
blocked external requests, and JSON exit behavior. Separate unit tests cover URL/options validation
and missing tooling/browser diagnostics. The polish unit tests cover color parsing, blending, contrast
thresholds, word scanning, paths and text output, and run the page script under jsdom with stubbed
layout. The structure unit tests cover gap detection, tabindex parsing, normalization of untrusted
page output and text output, and run the control and spacing page script under jsdom with stubbed
boxes. The source-only doctor regression installs a sentinel
browser module and verifies that doctor never imports it.

## Stylesheet provenance

The build plugin records CSS import chains from Vite's chunk metadata and emitted asset ownership,
including Astro pages that emit CSS without client JavaScript. A requested stylesheet can carry
`importChains` and `fullStylesheet: true` when a chain includes the adapter's complete stylesheet.
This recognizes both public `styles.css` paths and Astro's resolved `styles/lumen.css`. Inspect the
application modules in the chain to locate the importing layout.

Vite's PostCSS pipeline can inline CSS `@import` statements before building the module graph. To
retain those dependency messages, append the report's optional collector to the application's
existing PostCSS plugin list:

```js
const report = lumenBuildReport()

export default defineConfig({
  plugins: [report],
  css: { postcss: { plugins: [report.api.postcss] } }
})
```

In Astro, place both `plugins` and `css` under `vite`. Preserve all existing PostCSS options and
plugins. When using an external `postcss.config` file, append `report.api.postcss` there using the
same report instance rather than replacing that configuration with an inline object. The collector
observes the existing compiler; it does not run a second CSS compilation.

Associations describe build provenance for shared assets and can include several contributing
paths. They do not measure which CSS rules the route uses. CSS produced by external pipelines or
preprocessors that do not emit supported import messages requires separate evidence. An absent
association or `fullStylesheet` flag leaves ownership unknown.
Compare the same route and viewport before and after adopting selective imports. Preserve explicit
styles for Markdown, manually produced markup, themes and runtime-created content. Use cold loads
and client navigation to verify requested assets. Full CSS remains a supported delivery choice.
