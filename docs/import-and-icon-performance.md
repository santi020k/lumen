# Import and icon performance

Use the repeatable local measurements before changing Lumen's import guidance or generating icon
subsets:

```bash
pnpm run measure:imports
pnpm run measure:react-icons
pnpm run measure:react-server
pnpm run measure:elements-registration
pnpm run measure:selective-imports
pnpm run measure:route-delivery
pnpm run check:route-delivery
```

The Astro and React commands default to three builds per scenario and report median wall time,
output bytes, and their raw samples as JSON. Set `LUMEN_BENCHMARK_ITERATIONS` to increase the sample
count. The Elements command builds the package once and compares complete-catalog registration with
an explicit Card, Input, and Button set through the same minified browser bundler.

## Packed subscribe-form quick start

Run `pnpm run measure:subscribe-form` with Chromium installed. The fixture extracts the React and
Elements examples from the [selective installation guide](selective-installation.md#consumer-form-measurement), installs packed Lumen packages, and builds each
example twice with Vite. Only the imports change between the catalog and granular cases. Each run
opens a cold browser page, fills the email control and records requested JS and CSS response bodies.
Gzip totals compress each response locally at level 9; React totals include React and React DOM.

| Adapter  | Traversed modules, catalog → granular | Requested JS + CSS gzip, catalog → granular |
| -------- | ------------------------------------: | ------------------------------------------: |
| React    |                            2,364 → 35 |                           66,564 → 66,564 B |
| Elements |                            2,217 → 22 |                          509,741 → 14,110 B |

These November 6, 2026 measurements use candidate fce87932. The React fixture also includes Field, FieldError and Checkbox. These are development measurements on packed candidates. React's improvement is in the build graph.
Both Elements costs fell. The fixture checks for an unexpected catalog import and compares the module
counts on every run. Actual route requests depend on the consumer's bundler and shared chunks.

On December 26, 2026 the same fixture measured these totals for the published 7.0.0 packages and
the 7.1.0 packages packed at `33c62827c`. Both runs used React and React DOM 19.2.3.

| Granular build | 7.0 gzip | 7.1 raw | 7.1 gzip | 7.1 modules | Gzip limit |
| -------------- | -------: | ------: | -------: | ----------: | ---------: |
| React          |   70,948 | 266,426 |   74,429 |          44 |     75,000 |
| Elements       |   20,208 |  97,723 |   22,719 |          39 |     23,900 |

The Elements button now includes liquid interaction support. Its 20,300-byte limit rose to 23,900
bytes, allowing about 5% for variation. The React byte limit and both 45-module limits stayed the same.

## Docs page sizes in 7.2

The Cloudflare build at `7762cfe1f` measured 1,110 public pages with
`measurePageSizes` on Node 22.23.5. Component routes now import only the interactive
widgets they render. The mobile drawer reuses the sidebar links. The playground adds
scene and modal studios, and the Astro starter templates include new layouts and motion styles.

The 21 routes below still exceeded their earlier budgets. Each new limit adds 5% to
the measured total and rounds up to the next 50 bytes. HTML and each distinct linked
stylesheet are gzipped separately. The shared 132,036-byte limit and Lighthouse targets
stay unchanged.

| Route                                                         |    HTML |    CSS |   Total | Old limit | New limit |
| ------------------------------------------------------------- | ------: | -----: | ------: | --------: | --------: |
| `/docs/components`                                            | 111,122 | 59,673 | 170,795 |   162,700 |   179,350 |
| `/docs/components/button`                                     |  87,431 | 66,058 | 153,489 |   132,036 |   161,200 |
| `/docs/components/data-table`                                 |  73,625 | 64,669 | 138,294 |   132,036 |   145,250 |
| `/docs/components/line-chart`                                 |  67,068 | 65,180 | 132,248 |   132,036 |   138,900 |
| `/docs/components/phone-input`                                |  70,221 | 63,758 | 133,979 |   132,036 |   140,700 |
| `/docs/components/table`                                      |  88,861 | 62,233 | 151,094 |   148,950 |   158,650 |
| `/docs/forms`                                                 |  74,376 | 63,758 | 138,134 |   132,036 |   145,050 |
| `/docs/motion-playground`                                     |  71,072 | 70,742 | 141,814 |   132,036 |   148,950 |
| `/docs/parity`                                                |  81,948 | 58,208 | 140,156 |   132,036 |   147,200 |
| `/docs/web/consumer-workflows`                                |  52,871 | 84,722 | 137,593 |   132,036 |   144,500 |
| `/playground`                                                 |  99,698 | 77,574 | 177,272 |   141,900 |   186,150 |
| `/starters/astro`                                             |  49,208 | 46,686 |  95,894 |    87,950 |   100,700 |
| `/starters/astro/blog`                                        |  32,428 | 37,783 |  70,211 |    61,750 |    73,750 |
| `/starters/astro/blog/a-design-process-that-fits-on-one-page` |  34,166 | 39,877 |  74,043 |    66,850 |    77,750 |
| `/starters/astro/blog/accessible-defaults`                    |  34,407 | 39,877 |  74,284 |    67,150 |    78,000 |
| `/starters/astro/blog/start-with-the-page-you-need`           |  34,107 | 39,877 |  73,984 |    67,000 |    77,700 |
| `/starters/astro/blog/theme-with-semantic-tokens`             |  34,342 | 39,877 |  74,219 |    67,250 |    77,950 |
| `/starters/astro/blog/write-posts-in-markdown`                |  34,334 | 39,877 |  74,211 |    67,150 |    77,950 |
| `/starters/astro/dashboard`                                   |  54,102 | 42,458 |  96,560 |    84,714 |   101,400 |
| `/starters/astro/ecommerce`                                   |  42,791 | 38,768 |  81,559 |    72,550 |    85,650 |
| `/starters/astro/portfolio`                                   |  47,281 | 40,025 |  87,306 |    75,350 |    91,700 |

## Docs page sizes in 7.1

On December 26, 2026, the Cloudflare build at `e14a2f435` produced 1,100 public pages.
The table lists the pages that exceeded their previous limits. The deployment check runs
`measurePageSizes` from `scripts/lib/docs-performance.mjs` against `apps/docs/cloudflare/dist`.
With Node 22.23.5, it gzips the HTML and each distinct linked Astro stylesheet separately at the
default compression level. All sizes are bytes. The new limits allow 5% above the measured total,
rounded up to the next 50 bytes.

| Route                                                         |    HTML |    CSS |   Total | Old limit | New limit |
| ------------------------------------------------------------- | ------: | -----: | ------: | --------: | --------: |
| `/docs/components`                                            | 103,666 | 51,248 | 154,914 |   132,036 |   162,700 |
| `/docs/components/qrcode`                                     |  83,562 | 55,517 | 139,079 |   132,036 |   146,050 |
| `/docs/components/seat-map`                                   |  86,208 | 57,647 | 143,855 |   132,036 |   151,050 |
| `/docs/components/table`                                      |  86,308 | 55,517 | 141,825 |   132,036 |   148,950 |
| `/docs/components/world-map`                                  | 435,279 | 55,517 | 490,796 |   358,256 |   515,350 |
| `/playground`                                                 |  69,790 | 65,321 | 135,111 |   132,036 |   141,900 |
| `/starters/astro`                                             |  48,252 | 35,474 |  83,726 |    83,683 |    87,950 |
| `/starters/astro/blog`                                        |  29,846 | 28,955 |  58,801 |    54,265 |    61,750 |
| `/starters/astro/blog/a-design-process-that-fits-on-one-page` |  33,058 | 30,578 |  63,636 |    55,476 |    66,850 |
| `/starters/astro/blog/accessible-defaults`                    |  33,345 | 30,578 |  63,923 |    55,777 |    67,150 |
| `/starters/astro/blog/start-with-the-page-you-need`           |  33,210 | 30,578 |  63,788 |    55,642 |    67,000 |
| `/starters/astro/blog/theme-with-semantic-tokens`             |  33,426 | 30,578 |  64,004 |    55,809 |    67,250 |
| `/starters/astro/blog/write-posts-in-markdown`                |  33,362 | 30,578 |  63,940 |    55,744 |    67,150 |
| `/starters/astro/ecommerce`                                   |  40,043 | 29,010 |  69,053 |    66,942 |    72,550 |
| `/starters/astro/portfolio`                                   |  41,179 | 30,555 |  71,734 |    65,279 |    75,350 |

The catalog includes 295 components, up from 242. QRCode and SeatMap now show more examples,
and WorldMap renders four maps with country geometry. The playground includes Dot Studio and forms.
Shared component styles and the Dots theme also ship in the starter previews. The shared limit
remains 132,036 bytes. The other 1,085 pages keep their previous limits, including the dashboard
starter. The mobile Lighthouse limits are unchanged.

The QR code page includes the expanded fallback and styling examples. On the hosted
Linux build with Node 22.24.0, the page and linked CSS measured 146,059 gzip bytes
against the 146,050-byte limit in the table. The hosted measurement sets the final
limit for this route at 153,400 bytes, including 5% headroom rounded up to 50 bytes.
The shared limit and Lighthouse targets stay unchanged.

## Route and subscribe-form sizes in 7.2

The 7.2 Button adds composable motion effects, fills and variants. Dialog adds layout
and transition styles. These shared styles also reach the selective subscribe forms.
The table compares gzip bytes from the 7.1 Astro fixtures and the packed forms above
with `fea367263` on Node 22.23.5. The affected limits add 5%, rounded up to 50 bytes.

| Fixture                 | 7.1 gzip | 7.2 gzip | Old limit | New limit |
| ----------------------- | -------: | -------: | --------: | --------: |
| Static CSS              |    9,574 |   11,422 |     9,600 |    12,000 |
| Static runtime CSS      |    9,685 |   11,533 |    10,100 |    12,150 |
| Dialog CSS              |   13,319 |   17,831 |    13,400 |    18,750 |
| React subscribe form    |   74,429 |   76,928 |    75,000 |    80,800 |
| Elements subscribe form |   22,719 |   25,061 |    23,900 |    26,350 |

Run `pnpm run measure:route-delivery` and `pnpm run measure:subscribe-form` to repeat.
For 7.1 route measurements, set `LUMEN_DELIVERY_ASTRO_DIR=apps/figma-plugin/node_modules/lumen-astro-v7-1`
and `LUMEN_DELIVERY_LABEL=lumen-7.1.0`. React still traverses 44 modules and Elements 39.
Route JavaScript limits and the 45-module ceiling are unchanged. The forms route now
loads the separate field description controller alongside validation, so standalone
fields can associate hints and errors without loading form submission code.

Grouping selectors that share a source rule and a component reduced the Code fixture from
11,184 to 11,085 gzip bytes and Calendar from 7,928 to 7,886. Dialog fell to 17,819 bytes,
still 4,500 above 7.1. Static and Static runtime stayed at 11,422 and 11,533 bytes. The
comparison used the same six fixtures before and after grouping on top of `96f4fc9ad`.
All six fit the existing 7.2 limits.

## December 26, 2026 Astro route delivery

The same six cold Chromium fixtures ran against the installed 7.0.0 Astro and Core packages and
revision `33c62827c` with Node 22.23.5, pnpm 12.30.1 and Astro 7.5.3. Run
`pnpm run measure:route-delivery` for the workspace. Set
`LUMEN_DELIVERY_ASTRO_DIR=apps/figma-plugin/node_modules/lumen-astro-v7` and
`LUMEN_DELIVERY_LABEL=lumen-7.0.0` for the published version.

The table lists every exceeded limit in bytes after the first interaction. The fixture compresses
each response separately with gzip level 9. Each new limit adds 5% to the measured gzip size and
rounds up to the next 50 bytes.

| Route            | Asset | 7.0 gzip | 7.1 raw | 7.1 gzip | Old limit | New limit |
| ---------------- | ----- | -------: | ------: | -------: | --------: | --------: |
| `static-runtime` | JS    |    5,948 |  22,899 |    6,453 |     6,300 |     6,800 |
| `dialog`         | JS    |    7,190 |  25,478 |    7,697 |     7,500 |     8,100 |
| `code`           | JS    |   10,676 |  33,247 |   11,186 |    11,000 |    11,750 |
| `code`           | CSS   |    9,193 |  65,401 |   11,047 |     9,900 |    11,600 |
| `forms`          | JS    |   12,284 |  52,321 |   18,057 |    12,500 |    19,000 |
| `forms`          | CSS   |    7,419 |  57,030 |    9,369 |     8,300 |     9,850 |
| `calendar`       | JS    |   10,113 |  32,603 |   10,654 |    10,400 |    11,200 |
| `calendar`       | CSS   |    6,903 |  33,728 |    7,918 |     7,800 |     8,350 |

The shared runtime registers the new features. The forms fixture also loads validation, submission
and button loading helpers. The code and calendar styles include living icons, and the forms styles
include required and error states. All six controller lists stayed the same. The static fixture still
loads zero JavaScript. The other four limits are unchanged.

## November 5, 2026 Astro route delivery

The modular candidate (`b328b53f`) is measured against published v4.4.0 (`fc264ae2`) using the same six cold
Chromium routes, Node 22.23.4, pnpm 12.8.1, and Astro 7.3.5. Each row sums requested assets,
compressed individually with gzip level 9. CSS inlining is disabled so the stylesheet totals include
all styles. These are local fixture bytes, not production traffic or measured network transfer.

| Route                            | v4 JS gzip | v5 JS gzip | v4 CSS gzip | v5 CSS gzip |
| -------------------------------- | ---------: | ---------: | ----------: | ----------: |
| Static Card/Button, no runtime   |        0 B |        0 B |    35,620 B |     7,025 B |
| Static Card/Button, root runtime |   35,300 B |    4,763 B |    36,026 B |     7,472 B |
| Dialog                           |   35,985 B |    5,448 B |    36,026 B |     8,705 B |
| CodeTabs with scroll cues        |   35,300 B |    9,638 B |    36,026 B |     8,071 B |
| Form, Field, Input, Select       |   35,300 B |    8,734 B |    36,026 B |     6,501 B |
| Calendar                         |   35,300 B |    8,768 B |    36,026 B |     6,132 B |

No additional assets were requested during the measured first interaction. Simple routes contain no
phone, map, rich-text, or scheduler controller. Dynamic toasts separately load their controller and
stylesheet when first requested, including when the initial page has no toast markup.

`measure:route-delivery` defaults to selective CSS and writes `.cache/route-delivery/candidate/report.json`.
Use `LUMEN_DELIVERY_CSS=full` for full-catalog setup. `check:route-delivery` enforces byte budgets and
allowed controller lists, delayed first clicks and native Enter/Space activation, Astro client
navigation, failed-chunk reload recovery, and deferred dynamic toast styling. The default fixtures
exercise a multi-route build; shared chunk composition can change these totals in another app.

Pass `--render` to capture computed properties and screenshots for seven routes, including composed
components in forward/reversed import order, across mobile/desktop themes and mobile RTL at 200% text.
Set `LUMEN_DELIVERY_COMPARE` to a previous fixture directory to require identical styles and pixels.
Archived source is selected through `LUMEN_DELIVERY_ASTRO_DIR`, with a separate `LUMEN_DELIVERY_LABEL`.
A v4 baseline needs its archived shared stylesheet as well as its Astro sources. Keep the same
consumer markup, shared behavior builds, and toolchain when comparing revisions.

Run delivery budgets with `--check` and the rendering comparison separately with `--render`.
The latter adds composition routes, which changes shared chunk composition. All 35 rendering
comparisons match the v4 baseline. Navigation checks include a dynamically created toast before
and after an Astro page swap, retaining its stylesheet without another download.

## Optional appearance CSS in v5

With Node 22.23.4, Astro 7.4.5 and the same six cold routes, the base Card/Button page
requested 5,180 gzip bytes of CSS, down from 7,025 at `b3c9194b` (1,845 bytes or 26.3%).
Uncompressed CSS went from 36,421 to 18,218 bytes. Both builds requested zero JavaScript for
this route. The dialog went from 8,705 to 6,975 gzip bytes and CodeTabs from 8,069 to 6,065.
The static fixture has a 5,500-byte gzip budget. These totals apply to selective imports.

## November 5, 2026 production installation footprint

Ten empty projects compared published Core/Astro/CLI 4.4.0 and React/Elements 4.3.0 with fresh packs
from candidate `dba0dbfa`. Node 22.23.4, pnpm 12.8.1, external dependency versions, and security
policies were identical. Production-only installs disabled scripts and automatic peer installation;
host frameworks and optional peers are excluded, so this is not a complete application measurement.

| Direct package | Production packages | Installed content MB | Compressed tarballs MB |
| -------------- | ------------------: | -------------------: | ---------------------: |
| Core           |               3 → 3 |        41.98 → 42.76 |            5.46 → 5.59 |
| Astro          |               8 → 5 |        68.30 → 43.63 |           10.39 → 5.78 |
| React          |             13 → 10 |        69.80 → 45.07 |           10.71 → 6.08 |
| Elements       |               7 → 4 |        68.09 → 43.38 |           10.35 → 5.72 |
| CLI            |               6 → 6 |        67.55 → 68.51 |          10.22 → 10.39 |

MB means 1,000,000 bytes. Installed content is logical regular-file bytes, excluding links, store
metadata, and allocated-disk overhead. Tarballs are distinct compressed package lengths; network
traffic depends on caching. Each adapter removes the umbrella CLI, TypeScript, and semver, saving
about 35% of installed content in this snapshot. Generated component CSS adds files and increases
Core and CLI sizes. Later layer-order headers add small CSS costs; these exact installation figures
belong to `dba0dbfa`, not every later candidate. Browser bytes are measured separately above.

All ten installs and exact export-target checks passed. Intentionally omitted host peers produced
the expected peer diagnostics. Installed-consumer behavior is covered by separate browser and
server-boundary checks.

## November 5, 2026 React Native import graph

The navigation fixture previously traversed web icon metadata through Core's root entry. Focused
public Core entries keep that metadata outside native imports. With the same Hermes toolchain,
the root-navigation bundle changed from 6,639,170 to 4,412,414 bytes (about 33.5%). The unchanged
6,291,456-byte budget and all three canonical native import fixtures pass. This measures that
fixture's bundle, not application startup, memory, or every native consumer.

The earlier barrel regression below no longer reproduces at v4.4.0: root and component imports each
emit 684 bytes for Card/Button/Icon, or 287 bytes without Icon, across three builds. Prefer granular
imports for predictable dependency graphs, while measuring output before claiming browser savings.

## July 30, 2026 baseline

The Astro fixture renders the same `Card`, `Button`, and `Icon` through package-root and
per-component imports.

| Scenario                   | Median build | Peak RSS | Static output |
| -------------------------- | -----------: | -------: | ------------: |
| Per-component with Icon    |       729 ms | 127.3 MB |         596 B |
| Per-component without Icon |       900 ms | 127.1 MB |         199 B |
| Root with Icon             |       913 ms | 127.0 MB |      80,323 B |
| Root without Icon          |     1,306 ms | 129.3 MB |      79,926 B |

At this historical baseline, the root barrel caused the Astro runtime asset to be emitted even
when the selected primitives were static. The November measurement above supersedes this behavior.

The 397-byte Astro output delta is the rendered icon SVG, not a server-side Lucide registry bundle.

The Next.js client fixture produced the same 1,301,831-byte complete `.next/static` directory with
and without `Icon`. Median builds were 5.70 s with Icon and 4.81 s without it in this three-sample
run; the time difference is too noisy to justify generated subsets, while identical client output
shows no measurable emitted-directory cost in this fixture. Rerun the benchmark after icon-registry
changes; current size enforcement follows the [bundle size policy](../CONTRIBUTING.md#bundle-size-policy).

These are local regression measurements, not universal performance claims. Keep the JSON output in
release evidence when an import or icon change is proposed.

## August 26, 2026 React server-boundary baseline

The Next.js fixture renders the same stateless `Badge`, `Progress`, and `Skeleton` primitives from
the client package root and the implementation-level `@santi020k/lumen-react/server` entrypoint.
Each scenario was built three times with Next.js 16.3.2:

| Scenario               | Median build | `.next/static` |
| ---------------------- | -----------: | -------------: |
| Client package root    |     3,682 ms |    1,497,737 B |
| Server-safe entrypoint |     2,379 ms |      566,254 B |

The server-safe entrypoint reduced emitted static output by 931,483 bytes in this fixture. It owns
the stateless implementations directly and contains no `"use client"` directive; the client root
reuses those exact implementations and keeps the complete interactive catalog. Prefer `/server`
for its documented stateless primitives in React Server Components, while keeping event handlers,
hooks, and interactive primitives behind the root Client Component boundary. Build duration is
recorded for reproducibility but remains environment-sensitive.

## August 27, 2026 Elements registration baseline

The additive component-set API limits which constructors enter a custom element registry, but the
`define` entry remains a monolithic implementation module. Badge, Button, Card, and Combobox now
also expose implementation-level entrypoints. The repeatable measurement covers both stateless and
behavior-backed granular registration:

| Scenario                                     | Minified bundle |      Gzip |
| -------------------------------------------- | --------------: | --------: |
| Complete catalog                             |     1,039,784 B | 248,372 B |
| Badge, Button, and Card through `define`     |     1,039,809 B | 248,384 B |
| Badge, Button, and Card granular entrypoints |         4,793 B |   1,835 B |
| Combobox granular entrypoint                 |         5,966 B |   2,384 B |

The selected `define` scenario still includes the full catalog and adds 25 raw bytes for its
component-name arguments. The stateless granular path is 1,034,991 raw bytes and 246,537 gzip bytes
smaller for the same components in this fixture. The behavior-backed Combobox entrypoint is
1,033,818 raw bytes and 245,988 gzip bytes smaller than complete-catalog registration. A clean
application built from the packed npm tarball imports each granular entrypoint and verifies all four
tags. Keep complete-catalog registration supported for the rest of the catalog and expand granular
coverage only with the same constructor-identity, package-consumer, and measurement evidence.

## August 27, 2026 foundation delivery expansion

The React server entrypoint now owns 22 server-safe component and type exports, including compound
Card composition and the layout/accessibility foundations. The package root reuses those exact
implementations. The same Next.js measurement remains at 566,254 bytes of emitted static output for
the server-entry scenario, versus 1,500,057 bytes for the complete client root in this run.

Elements now exposes a grouped `components/foundations` implementation entrypoint for fifteen
stateless components. The repeatable registration measurement reports 6,050 minified bytes and
2,209 gzip bytes for the complete foundation group, while complete-catalog registration is
1,039,784 minified bytes and 248,372 gzip bytes in the current run.

Astro now selector-loads phone normalization; dialog, alert-dialog, drawer, and sheet behavior; and
Anchor and ScrollProgress document-navigation behavior separately from the shared runtime. The base
`UIPrimitives` source decreased from 163.2 KiB raw and 32.3 KiB gzip to 155.9 KiB raw and 30.8 KiB
gzip. Pages without those component contracts do not load their controller chunks; the overlay
controller is 3.0 KiB raw and 0.9 KiB gzip, while document navigation is 3.5 KiB raw and 1.1 KiB
gzip.

The generated critical CSS entry is 50,116 raw bytes versus 170,526 bytes for the full standalone
catalog, a 70.6% reduction. It retains the canonical token/base layers plus the essential forms,
feedback, tabs, dialogs, calendar, and data-table selectors. Identical exports ship from the
umbrella, Astro, React, and Elements packages, and `pnpm run check:critical-web-css` rejects stale or
accidentally expanded generated output.

## V4 selective component entries

React exposes existing standalone component modules under `/components/*` and behavior hooks under
`/hooks`. Elements adds `/components/virtual-list`, using the same constructor as full registration.
Core exposes image-comparison and virtual-windowing helpers through dedicated entry points. Root imports
remain supported. Interactive React entries preserve their client boundary for Next.js consumers.

The minified equivalent-consumer benchmark uses external React and reports module graph size as
well as raw/gzip output. In the final October 4 run, ImageComparison traversed 2,026 modules from
root and five from its selective entry, with identical 4,599-byte raw output (1,979 vs 1,985 gzip).
VirtualList registration measured 1,474,882 raw / 488,079 gzip through the full catalog and
7,215 raw / 2,973 gzip through its granular entry. These are synthetic consumer measurements,
not application download sizes or a promise that every selective import reduces final output.
Run the benchmark against the final candidate after rebuilding packages; output varies with
bundler symbol naming and subsequent component changes.
