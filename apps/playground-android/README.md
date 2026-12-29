<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../../docs/assets/readme/package-dark.svg">
      <img src="../../docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen Android Playground</h1>

<p align="center">Jetpack Compose · Phones, tablets, and Wear OS</p>

<p align="center"><a href="https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose">Google Play</a> · <a href="https://lumen.santi020k.com/docs/android/playground">Playground guide</a> · <a href="../../packages/compose/README.md">Compose package</a></p>

**On this page:** [Overview](#overview) · [Run locally](#run-locally) · [Candidate artifact checks](#candidate-artifact-checks) · [Process-death restoration test](#process-death-restoration-test) · [Isolated runtime measurements](#isolated-runtime-measurements) · [Resources](#resources)

<p align="center">
  <img src="../docs/src/assets/platforms/android.webp" alt="Lumen Compose playground showing a release checklist example" width="220">
</p>

<p align="center"><em>Native playground capture. Store builds follow their own release schedule.</em></p>

## Overview

<!-- cspell:words screencap Automator Pandroid keyboardqualification performancequalification -->

A polished Jetpack Compose reference application for `lumen-compose` with the icons, phone and QR
artifacts, plus a local Wear application that compiles the separate `lumen-compose-wear` artifact.
Both draw the system font; neither depends on `lumen-compose-fonts`. Only the phone application
is published; the Wear OS application stays available for local testing and captures. The phone
experience is called **Lumen Studio**. It has five adaptive destinations, Home, Explore, Create,
Library and Settings. Explore and Library keep the examples and components launch ids.
Install the phone gallery from
[Google Play](https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose),
or build it locally using the instructions below.
Home previews the latest experiment. Tap the preview to open **Create**, or choose **Remix in Create**
from Dots, Motion, Photos or Data to use the current controls as starting values.
Choose an effect, drag its center and scrub the timeline. Compare shows linear timing alongside
your curve. Save keeps a local preset. Compose code copies a call to the app's StudioCreator.

A search field finds studios and components, and favorite and recent shortcuts appear once
you use them. **Studios** opens five pages, each with its own back button: Dots (field density,
tone, status patterns and states, surfaces and shapes), Motion (replayable entrances and an animated
gauge that respect reduced motion), Photos (an interactive full-bleed comparison with precision
sliders and undo), Data (gauge sizes, segments and loading beside a live synthetic chart) and
Appearance (themes, schemes, light and dark previews, text size, narrow width and language).
**New in 7.2** links to the studios that show the release's comparison, precision slider and gauge
APIs. The interactive project card, theme swatches, category shortcuts, and example links follow.
App copy for Home, the studios, the Library gallery and Health switches between English and
Spanish; Spanish devices start in Spanish, and **Settings → Runtime localization** or the
Appearance studio changes it. Component names stay in English, as in the API. One reduce
motion setting, shared by Settings and the studios, also follows Android's Remove animations setting.
Explore includes
interactive release-readiness, catalog-health, and profile patterns with representative product
states. The Motion pattern demonstrates expandable content, simulated save feedback, and a native
sheet. Its local reduction toggle disables demo effects; native sheet motion follows Android's
animation scale. In **Library**, choose **Gallery** to try the controls on each card and open
the full demo. Cards with styles have a **Style** picker that shows the position, such as
"Style 2 of 8", and each card keeps its style and example state while you scroll or open a demo.
**Reset** returns one card to its first style and fresh state. **Expand** gives a card the full
width with three views: **Live**, **Compare** for every style side by side, and **States** for
default, selected and disabled renderings. Comparisons stack on phones and sit two or three
across on wider windows. Search returns matching names across the full catalog. In
**Explore → Health**, select a category to compare it with the catalog: categories rank largest
first, equal counts share a place, shares and the average gap show one decimal, and the accent
badge names the selected category. The workspace keeps record filters and preview options in
**Demo controls**.

Settings demonstrates
Lumen, Classic, Glass, Paper, Luminous, Voltage, Signal, Studio, Aura, Dots and santi020k. Choose System,
Light or Dark independently. Dots fades brand halftone dots over the top of standard cards and draws
dotted skeletons; a raised Android contrast level or High contrast text removes the halftone.
Open **Open Harbor note** to edit a draft in an app-owned theme. The note follows the
playground, or you can turn off **Match note to app appearance** to keep it light while
changing the surrounding scheme. The draft survives closing the sheet and changing the selected theme.
An Android launch may select Settings with `--es destination settings`, choose a theme with
`--es theme paper`, and pin appearance with `--ez darkTheme true` or `false`. Omit the
appearance extra to follow the system. Settings also groups accessibility, platform,
privacy, and support information. Wide windows use paired panes alongside
the adaptive navigation rail instead of stretching the phone layout. The app uses a bottom bar below
600 dp and a rail at 600 dp or wider, including short desktop windows; the rail scrolls when needed.
Paired Home, Examples, and Settings panes require enough usable width after the rail and gutters for
two readable columns, including Android font scaling. Theme swatch columns adapt to the available
width and Android font scale, including narrow settings panes.

Destination selection, catalog filters and focus, Home inputs, example drafts, and Settings drafts
survive switching destinations and window resizing. Explicit Home category shortcuts start a fresh
catalog request. These are saved session states, not durable storage after removing the app task.

The Components destination has **App UI** and **Wearables** sections. App UI starts with searchable
component rows grouped by category. Select a row to open its interactive demo; Back restores the
current search and category. Wide catalogs arrange
component rows in two columns while keeping a bounded reading width. Deterministic component
launches retain the direct capture layout. The catalog covers foundations, actions, forms,
feedback, visual content, structured data, controlled overlays, Android sharing, bottom
navigation, navigation accessories, and adaptive navigation within the same discovery categories
used by the other phone playgrounds.

Wearables includes searchable Action, Progress, Status, Metric, List row, Action row, Toggle, and
Value stepper previews. Select a row to open its focused example; **Back to wearables** restores the
filtered directory. These use public phone components in compact layouts, with local interactive
state and the same theme and appearance as the rest of the app. Previews expand with larger text,
and the directory uses paired columns where space allows. Each section keeps its search, scroll
position, and demo state when switching sections or destinations. The previews do not reproduce
rotary input or establish watch accessibility behavior. The phone app does not depend on the
Wear-only artifact.
To open this section directly on a connected phone or emulator:

```bash
adb shell am start -n com.santi020k.lumen.playground.compose/.MainActivity \
  --es destination components --es section wearables
```

The separate local Wear gallery renders every API
in its intentionally smaller package. Its Home screen connects action, progress, status, and metric
components in a local session example with start/pause, advance, and reset controls. The catalog
opens focused examples, including loading and disabled actions; theme and light/dark controls let
you compare the same state. Existing `component` intent routes remain available for captures, and
`darkTheme` and `theme` extras select their appearance. Session state is local and does not schedule
background work.

> This checkout uses the local Lumen 7 Compose adapter. The catalog
> header displays its manifest version. Search accepts component IDs and supports filter reset. See the [Lumen 7 playground guide](../../docs/playgrounds.md#repository-playground)
> for release-version display and capture behavior.

## Run locally

Open this directory, not the repository root, in Android Studio. Wait for Gradle sync, select an
emulator or connected device, and run the `app` configuration. Android SDK 37.1 and JDK 21
are required.

Alternatively, build an installable debug APK from the repository root:

```bash
pnpm playground:android:build
```

The phone and watch APKs are written beneath `app/build/outputs/apk/debug` and
`wear/build/outputs/apk/debug`. See
[`docs/playgrounds.md`](../../docs/playgrounds.md) for prerequisites, device installation, signing,
and Google Play distribution.

## Candidate artifact checks

Release canaries first publish the candidate AARs to the local staging repository, then force both
consumers to resolve those artifacts instead of the included source build. The isolation task also
fails if the phone app resolves an artifact it doesn't use, such as `lumen-compose-wear` or
`lumen-compose-fonts`:

```bash
(cd packages/compose && ./gradlew verifyMavenPublication)
./packages/compose/gradlew -p apps/playground-android \
  -PlumenComposeRepository=../../packages/compose/build/central-staging \
  assembleDebug :app:verifyLumenArtifactIsolation
```

## Process-death restoration test

The `restoration-driver` module runs instrumentation in a separate process so it can terminate the
playground process without terminating its own assertions. It uses test-only UI Automator 2.4.0.
The explicit debug qualification profile installs a separate app ID and does not change the
normal debug or release application. Select one task-owned emulator with `ANDROID_SERIAL`.

```bash
ANDROID_SERIAL=<emulator-serial> ./packages/compose/gradlew -p apps/playground-android \
  :app:installDebug -PlumenQualification=true
ANDROID_SERIAL=<emulator-serial> ./packages/compose/gradlew -p apps/playground-android \
  :restoration-driver:connectedDebugAndroidTest :restoration-driver:lintDebug \
  -PlumenQualification=true \
  -Pandroid.testInstrumentationRunnerArguments.class=com.santi020k.lumen.playground.restoration.WorkspaceProcessDeathTest \
  -Pandroid.testInstrumentationRunnerArguments.targetPackage=com.santi020k.lumen.playground.compose.keyboardqualification
```

The target must already be installed. The driver accepts only that isolated qualification package,
starts a fresh task, edits the last workspace record with a 1,160-character unsaved note, then
backgrounds the target and uses `am kill`. It requires the old PID to disappear and the restored
activity to run in a new process before checking the exact draft. It saves the record, repeats the
process kill, and checks saved feedback and the exact reopened note. It does not clear app storage,
kill the public installation or use force-stop as restoration evidence. Instrumentation results
are written beneath `restoration-driver/build/outputs/androidTest-results`. This emulator test
does not establish physical-device qualification, persistent storage across removed tasks, or
startup/scrolling performance.

## Isolated runtime measurements

The `benchmark` variant inherits release settings, disables debugging, uses the standard development
certificate and installs as a separate `.performancequalification` application. The runtime test
runs in the driver process and only accepts that package. It makes five process-cold launches,
then collects frame snapshots for six workspace list scrolls and checks that visible records move.

```bash
ANDROID_SERIAL=<emulator-serial> ./packages/compose/gradlew -p apps/playground-android \
  :app:installBenchmark
ANDROID_SERIAL=<emulator-serial> ./packages/compose/gradlew -p apps/playground-android \
  :restoration-driver:connectedDebugAndroidTest :restoration-driver:lintDebug \
  -Pandroid.testInstrumentationRunnerArguments.class=com.santi020k.lumen.playground.restoration.WorkspaceRuntimePerformanceTest \
  -Pandroid.testInstrumentationRunnerArguments.targetPackage=com.santi020k.lumen.playground.compose.performancequalification
```

Select the test class explicitly: process restoration and runtime measurement use different
isolated installations. The test log records the exact `/data/local/tmp/lumen-workspace-runtime-*`
sample directory and before/after record ranges. Pull that directory using the selected emulator:

```bash
adb -s <emulator-serial> pull <recorded-sample-directory> .build/workspace-runtime-samples
node scripts/report-android-workspace-runtime.mjs --input .build/workspace-runtime-samples \
  --output .build/workspace-runtime-report.json
```

Preserve the benchmark APK, installed checksum, source revision, device settings, instrumentation
results and raw samples together. The reporter reuses the strict Android timing/frame parsers,
deduplicates snapshots and marks future completion timestamps as Partial. It does not establish a
passing budget or hardware qualification. See [runtime performance](../../docs/native-runtime-performance.md)
for metric definitions and remaining boundaries.

## Component screenshots

Install both debug applications on a phone emulator and a Wear emulator (or run the command once
per connected target), then capture deterministic component states with:

```bash
./scripts/capture-component-screenshots.sh
```

The default phone component list is generated from `registry/native-playground-catalog.json` by
`pnpm run generate:native-playground-catalogs`, alongside the app catalogs. Explicit component
arguments still select a focused capture.

Captures temporarily disable Android transition animations and restore the original settings on
exit, including failures. CI retains capture PNGs with the Android test reports for visual failure
diagnosis. Before each phone screenshot, the script inspects visible window headers for a
not-responding dialog. It stops before saving that screenshot if a dialog is visible or the window
inspection fails. Choose Wait on the emulator and retry after it recovers; check the device
connection if inspection fails. Historical dialog titles in auxiliary diagnostic text do not block
captures, and the script does not send Back or try to dismiss system dialogs.

The script writes one phone PNG per public component and a Wear catalog PNG beneath
`build/screenshots`. It starts the phone activity with the `component` intent extra, which filters
the gallery to the relevant section and opens the alert dialog, sheet, or menu when that overlay is
the requested capture. Component-intent launches render the catalog directly so reference-app
navigation does not alter deterministic documentation captures. The output is temporary
verification evidence and is intentionally kept out of source control. Run
`pnpm run sync:native-captures` from the repository root after both device sets are current to update
the optimized documentation gallery and integrity manifest.

To capture one state manually:

```bash
adb shell am start -W \
  -n com.santi020k.lumen.playground.compose/.MainActivity \
  --es component '"Adaptive navigation scaffold"'
adb exec-out screencap -p > adaptive-navigation-scaffold.png
```

Add `--ez darkTheme true` to the activity launch command for a deterministic dark appearance.

Production delivery uses the **Release Android playground beta** GitHub workflow from merged
`main`. It verifies the approved Lumen source before loading signing credentials from Infisical;
dispatches from other branches are skipped. Store delivery uses `--require-current-approval`, so
publishing a library tag does not exempt later uploads from exact-source approval. A source change
requires a fresh matching approval before delivery. Local signed builds are development preflight only.
Lumen Playground requires Android 7.0 (API 24) for Google Play automatic protection. The Compose
library still supports Android 6.0 (API 23).
Google Play automatically submits committed changes for review. Prepare the listing before dispatch
and keep managed publishing enabled to hold approved changes for the intended rollout.

Public Google Play copy, the data-safety declaration, feature graphic, icon, and phone screenshot
candidates live in `Store`; regenerate raster assets from the shared Lumen mark with
`scripts/generate-app-icons.sh`. Follow
[`docs/playground-publication.md`](../../docs/playground-publication.md) before building a signed
closed-testing or production bundle. Use `pnpm playground:android:bundle:signed` for an upload
candidate. The command injects the four upload-key values from Infisical path
`dev:/playground/google-play`, decodes the keystore only for the duration of the build, and fails
unless every signing value is present and valid.

With the phone app installed on a booted emulator, capture the ordered Google Play set with:

```bash
pnpm playground:android:capture-store
```

The command temporarily configures a 2160×3840 9:16 viewport, captures six native Home, Examples,
Components, and Settings screens in light and dark appearances, and restores the emulator display.
Set `LUMEN_ANDROID_STORE_SCALE=1` for a native 1080×1920 capture when emulator graphics resources
are constrained. The default scale of `2` preserves 2160×3840 output; both use the same layout density.

## Resources

- [Repository overview](../../README.md) — framework packages, demos, and the project map.
- [Contributing](../../CONTRIBUTING.md) — workspace setup, validation, and release workflow.
- [Feedback and support](https://lumen.santi020k.com/support) — questions, ideas, and bug reports.

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](../../LICENSE); third-party artwork retains its own notices.

## Button tone visual fixture

Launch MainActivity with string extra `component=button-tone-audit-ready` and boolean
extra `darkTheme=true` or `false`. Replace `ready` with `disabled` or `loading`.
The fixture shows all three hierarchies and both semantic tones, including icon buttons.
Use Android font scaling for enlarged text. Icon buttons are disabled during loading;
the current public icon-button API has no loading indicator.

### Documentation capture color scheme

Use `LUMEN_CAPTURE_DARK=true` with `scripts/capture-component-screenshots.sh` to capture dark
phone examples. The default is explicitly light. Set `LUMEN_CAPTURE_THEME=Classic` for a
Classic comparison; theme selection defaults to the normal Lumen theme.
`LUMEN_CAPTURE_SETTLE_SECONDS` adds a settling delay on a busy emulator (default: one second). Write dark evidence to a separate output directory,
for example `build/screenshots-dark`, to preserve the light captures used by the docs sync. The
capture script never writes Store screenshots unless that directory is explicitly passed.
Copy the dark phone PNGs into `build/screenshots/phone/dark` before syncing the docs gallery;
the sync command associates them with the matching light capture by component filename.
