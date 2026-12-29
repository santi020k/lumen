<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../../docs/assets/readme/package-dark.svg">
      <img src="../../docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen Apple Playground</h1>

<p align="center">SwiftUI · iPhone, iPad, Mac, and Apple Watch</p>

<p align="center"><a href="https://apps.apple.com/app/id6805250815">App Store</a> · <a href="https://lumen.santi020k.com/docs/apple/playground">Playground guide</a> · <a href="../../packages/swift/README.md">SwiftUI package</a></p>

**On this page:** [Overview](#overview) · [Run locally](#run-locally) · [Distribution](#distribution) · [Workspace runtime tests](#workspace-runtime-tests) · [Widget component previews](#widget-component-previews) · [Resources](#resources)

<p align="center">
  <img src="../docs/src/assets/platforms/apple.webp" alt="Lumen SwiftUI playground showing a release checklist example" width="220">
</p>

<p align="center"><em>Native playground capture. Store builds follow their own release schedule.</em></p>

## Overview

<!-- cspell:words screencapture simctl UDID -->

Install [Lumen Playground from the App Store](https://apps.apple.com/app/id6805250815)
on iPhone, iPad, or Mac to explore the native gallery without building it locally.
See the [Apple playground guide](https://lumen.santi020k.com/docs/apple/playground)
for component previews and setup instructions.

A SwiftUI reference application for the shared and Apple-specific `LumenUI` components, branded
**Lumen Studio** in the app. Its five primary destinations are Home, Explore, Create, Library, and
Settings. Explore and Library keep the `examples` and `components` launch and accessibility ids:

- Home opens with a live dot field, five studios, and an editable project preview on phones,
  tablets, and Mac. Theme swatches, category shortcuts, and product examples follow the preview.
  Creating a project confirms its name and notification preference locally; editing either clears
  the confirmation, and the draft survives changes between narrow and wide layouts.
- Create hosts the creative editor. Normal entry resumes the latest experiment stored under
  `studio.last`; **Remix in Create** in the Dots, Motion, Photos, and Data studios opens it with
  that studio's current settings as an `effect|amount|tone` seed. Select an effect and drag its
  center. Scrub the timeline or compare linear timing with a custom curve. Save keeps a local
  preset. SwiftUI code copies a call to the playground's StudioCreator view.
- Explore provides interactive release, catalog-health, and contributor-profile patterns,
  including loading, empty, error, success, disabled, validation, and destructive states.
  The Motion pattern adds expandable content, simulated save feedback, and a native sheet. Demo
  effects respect Reduce Motion and a local reduction toggle; sheet presentation follows the system.
  Health derives every figure from the live catalog: a featured total, compact metrics, and a
  category list whose selection, also available from the chart, drives a comparison. Forced
  states sit in a collapsible **Demo controls** panel; in Workspace it opens from **Demo settings**.
  Phone widths show the patterns as wrapping chips instead of a tab strip.
- Library opens a searchable directory grouped by category. Wide content panes show two
  columns of component rows; narrow panes retain one. Select a row to try its
  focused example, then return to the same search and category. **Browse as → Gallery** shows
  cards for the same filtered catalog, with live samples for common controls and a link to every
  full example. A style menu on each control card lists every appearance and SwiftUI variant with
  its position, such as "2 of 9". Cards keep their sample state while you scroll or change
  settings; **Reset** restores one card, and **Expand** opens its sample at full width. **Compare
  states** in the preview settings shows selection, field and action states side by side on wide
  panes and as a stacked checklist on narrow ones. On the Mac, **Shift-Command-G** switches modes and **Command-[** returns from an
  example. Deterministic `--component` launches always use the list and render examples directly
  for screenshot automation.
  Choose **App UI** for the existing catalog or **Wearables** for eight searchable, watch-sized
  previews. Each section retains its filters and demo state when switching sections. Wearable
  previews use public app components and the shared theme; they do not emulate watchOS input or
  accessibility. Launch with `--destination components --section wearables` to open them directly.
- Settings offers Lumen, Classic, Glass, Paper, Luminous, Voltage, Signal, Studio, Aura, Dots and
  santi020k with System, Light and Dark
  appearance. Dots fades brand halftone dots over the top of standard cards and draws dotted
  skeletons; Increase Contrast removes the halftone. Open **Harbor note** for a light preview of a custom theme, type a note and switch the app appearance
  from the sheet. The draft persists while the playground is running. The settings also cover
  accessibility, runtime localization, app information and privacy resources.

> This checkout uses the local Lumen 7 adapter. Search accepts component IDs and
> supports filter reset. See the [Lumen 7 playground guide](../../docs/playgrounds.md#repository-playground)
> for release-version display and capture behavior.

## Run locally

Use the [declared Apple toolchain](../../docs/native-compatibility.md) and open this app directory.

To run on iOS, open `LumenApplePlayground.xcodeproj`, select an iPhone simulator, and press
`Command-R`. Simulator builds do not require an Apple Developer account. The iOS application embeds
the `LumenWidgetPlayground` extension, a small WidgetKit host for the public `LumenWidgetUI` product.
After installing the application, add **Lumen Widget** from the Home Screen or Lock Screen widget
gallery to verify full-color, accented, increased-contrast, and accessibility-text rendering on the
actual device. The widget keeps its timeline, supported families, and container background in the
playground rather than moving product policy into Lumen.

The widget's Focus demo adapts to small and medium Home Screen widgets and rectangular, circular,
and inline accessories. It shows a sample snapshot, with a placeholder supplied by the host;
it does not run a background timer. The medium composition includes all five WidgetKit primitives.

Select the `LumenWatchPlayground` scheme for local watch testing. The watch app is not included
in phone store releases. Normal launch opens a navigable component catalog, a local Focus session,
and appearance controls. Start, pause, advance, and reset explore
application-owned state without scheduling background work. Component examples include loading and
disabled actions. Existing `--component "Wearable action"` and other capture names still open the
focused examples directly.

Run the macOS gallery from the repository root as a Swift Package executable:

```bash
pnpm playground:apple:build
swift run --package-path apps/playground-apple LumenApplePlayground
```

The home screen presents a live editable project preview and category cards that open the
corresponding component directory. iPad uses a native List sidebar; Mac uses the Lumen sidebar
described below. Both include destination descriptions, the adapter version, and author attribution. On iPad, the same split navigation collapses in a narrow
window; selecting a destination opens its detail, with native navigation back to the sidebar.
iPhone keeps its compact tab navigation. Resizing does not replace the active destination. Visited
destinations retain their drafts, searches, and focused examples when switching through the sidebar;
inactive content is hidden from interaction and accessibility.

Theme and appearance pickers stay in the Mac toolbar. On iPad, the palette button opens both
controls in a popover, or a system sheet when space is limited. Sidebar destinations support
**Command-1** through **Command-4** with a hardware keyboard. Native sheets and popovers keep
keyboard navigation on their presenting destination until dismissed. The home composition and Settings
appearance preview use the content width remaining after the sidebar, stacking when space is limited.
The same editable preview remains available at every width. Deterministic `--component` captures keep their existing launch behavior.
The preview is local and in-memory: Create confirms the entered project name without creating a
persisted project.

Home opens with the **Lumen Studio** wordmark, the release mark, and a live preview of the latest
Create experiment over a live accent dot field. The preview and **Start creating** open Create. Presses
ripple through the dots, and Reduce Motion keeps the field still. Below it, a component search,
favorites and recent pages, the **New in 7.2** highlights and the **Studios** lead to five focused
pages: **Dots**, **Motion**, **Photos**, **Data** and **Appearance**. A studio replaces Home in place.
Back, Escape or choosing Home again returns to it with drafts intact. Each studio links to its catalog
examples. Favorites and recent pages last for the session only. Home and the studios follow the
app-wide English or Spanish choice in Settings. They start in the reader's first preferred language.

For a local Mac app with the Lumen icon, application name, About metadata, and native menus:

```bash
pnpm playground:mac:app
open "apps/playground-apple/.build/mac-app/Build/Products/Debug/Lumen Playground.app"
```

This command uses the existing Xcode target and icon catalog, then signs the local Debug bundle
ad hoc without requiring a development team. The local bundle identifier is separate from the
App Store app, so development builds do not replace it. Set `LUMEN_MAC_BUILD_PATH` to use a different
build directory. A raw `swift run` executable remains useful for development but does not include
application-bundle metadata or the Dock icon.

The local identifier override is scoped to the Mac application target through
`LUMEN_MAC_BUNDLE_IDENTIFIER`. Do not override `PRODUCT_BUNDLE_IDENTIFIER` globally: that also
renames Swift package resource bundles, causing their asset catalogs to collide with the app's
catalog and leaving shared icons blank. The build command verifies distinct identifiers before
signing. The default App Store identifier remains unchanged.

The Navigate menu supports **Command-1** through **Command-5** for Home, Explore, Create, Library,
and Settings. **Command-comma** opens Settings in the active playground window. The View menu provides
the native sidebar toggle, and Help links to the playground guide and component documentation.
Navigation commands are disabled in deterministic component captures, while a native Mac sheet or
alert is presented, and when no gallery window is active. Each window keeps its own destination and theme controls.

Choose **Examples → Open Desktop Recipes** to try the searchable native sidebar. In that window,
enable **Preferences → Show in menu bar** to try the activity panel with its pinned footer.

For the distributable macOS application, open `LumenApplePlayground.xcodeproj`, select the shared
`LumenMacPlayground` scheme, and run on **My Mac**. The target reuses the same gallery sources while
adding the App Sandbox, hardened runtime, application metadata, and complete Mac icon set required
for Mac App Store distribution.

Select a development team in Signing & Capabilities only when installing on a physical device or
archiving for TestFlight. Update `project.yml` and regenerate the Xcode project with XcodeGen when
project structure changes.

## Distribution

Run the local preflight from the repository root with
`pnpm playground:apple:release-preflight`. It checks release metadata, runs Swift tests, and builds
unsigned iOS Simulator, iPhone, and macOS archive candidates. It verifies the iPhone release
metadata, rejects embedded watch payloads, and checks that every macOS app file is readable and
every directory is traversable by ordinary users.

For this public repository, **Launch Apple playground release** and **Launch Mac playground release**
route delivery through the [Public Apple store delivery workflow](../../.github/workflows/apple-store-release.yml)
on standard GitHub-hosted macOS runners. It requires approved, merged `main`, passing checks, and
protected Infisical signing credentials. Private repository deployments use Xcode Cloud through
the workflows' visibility gates. Store review and customer rollout remain separate from upload.

Delivery imports credentials into a temporary keychain with access restricted to Apple's signing
tools. macOS also authorizes the installer signing tools so package export can run unattended;
the keychain and newly installed distribution profiles are removed when delivery exits. Signing
credentials remain private under `umask 077`; Xcode archive and export subprocesses use `umask 022`
so packaged resources remain readable after installation. The macOS archive permissions check runs
before export and upload. Mac archives use the validated distribution identity from the outset,
including Swift resource bundles. A second guard verifies the archive signature and checks every
nested signed bundle against the selected profile certificate before upload. The profile is scoped
to the app target so resource bundles do not inherit an unsupported provisioning profile.

### Apple Watch local testing

`LumenWatchPlayground` is a separate local testing target using
`com.santi020k.lumen.playground.apple.watch`. Its scheme remains available for simulator and
physical-device development. The iPhone target does not depend on or embed it, and the watch
scheme does not build an archive. The public phone app includes the App UI and Wearables sections;
wearable previews there do not install an app on Apple Watch.

The iOS delivery job selects distribution profiles only for the phone and WidgetKit extension.
The phone archive guard rejects any `Watch` payload before export or upload. Watch App Store
profiles, screenshots, review metadata, and TestFlight delivery are not part of the playground
release process. Keep the existing phone and widget signing, review, and approval gates.

The watch icon is generated from the existing shared artwork with
`apps/playground-apple/scripts/generate-app-icons.sh --watch-only`. Xcode derives watch icon sizes
from the opaque 1024px asset. See the [native release runbook](../../docs/native-release-runbook.md#local-wearable-playgrounds)
for the publication boundary and [watch and wearables guide](https://lumen.santi020k.com/docs/wearables)
for consumer setup.

The `LumenWatchPlayground` scheme includes watch UI tests. With a watchOS simulator runtime
installed, run `apps/playground-apple/scripts/test-watch-playground.sh`. Set
`LUMEN_WATCH_SIMULATOR_UDID` to select a specific watch. The script boots the simulator,
builds the tests once and runs them. The first app launch on the watchOS 27 simulator can time
out while the system settles after installation. `WatchAppLaunchTests` runs first and accepts
only that specific Xcode timeout on its first attempt. Its second launch must succeed. If the
runner never connects and no test starts, the script restarts the simulator and tries once more.
All runs share a 40-minute test budget, configurable with `LUMEN_WATCH_TEST_SECONDS`. If the
budget expires, the script stops `xcodebuild` and fails in time for CI to retain the logs.

On GitHub, the watch suite runs on a fresh watchOS 27.2 simulator in parallel with the Swift
package checks. Each uses a separate standard macOS runner. The required **Apple swift** check
verifies both results on Linux. Xcode Cloud still runs the two checks in sequence.

Simulator tests do not establish physical-watch behavior. Use local development signing for
physical-watch testing; no watch store submission is configured.

The watch UI-test runner requires watchOS 10 or later to match Xcode's XCTest frameworks. The
playground application and LumenUI library retain their watchOS 9 minimum.

`WatchControlsVoiceOverTests` exercises the actual guest VoiceOver service on watchOS 27 or later
with Xcode 27 and Swift 6.4. It checks spoken names, roles, values, disabled states, focus traversal,
double-tap activation, and adjustable gestures for the action row, toggle, and value stepper.
The tests retain speech and accessibility-tree attachments and restore the initial VoiceOver
setting. Older SDKs and operating systems explicitly skip this suite; a skip is not VoiceOver
verification.

On the watchOS 27 simulator, guest VoiceOver resolves a double tap as its Activate command but
presses the gesture's location instead of the focused element. The activation tests therefore
double-tap the focused control and assert exactly one state change; a double tap that bypassed
VoiceOver would change it twice. VoiceOver there also speaks nothing after a switch changes, even
when the press lands on the native track, so the toggle test rereads the focused toggle to check its
new state. The first move after VoiceOver starts there can fail with "Failed to send moveForward
command". The tests resend a move that was not sent, after a pause, and still check the speech that
comes back. Before a test touches the app, they confirm that VoiceOver moves in one direction or
the other, and restart VoiceOver and the app when it moves in neither. A timeout while enabling
VoiceOver counts toward the same three setup attempts. Each attempt checks the current state
before asking the simulator to enable VoiceOver again. A focus search treats a
refused move as a boundary and reverses once. After action row activation, the test waits for
VoiceOver to speak the updated status. If the focus search runs out of directions and a move
still fails to send, the test reconnects VoiceOver once, keeping the app open. The updated
status must still be visible and spoken. Each test also prints its VoiceOver evidence to the
console, so the CI log shows every move and utterance.
`testVoiceOverRoutesOffTargetDoubleTapToTheFocusedAction` first double-taps outside a
focused native `NavigationLink`. When that link does not open, the test skips and routing an
off-target double tap to the focused control stays unverified on that runtime; check it on a
physical watch. Use a dedicated simulator or test watch:

```bash
xcodebuild -project apps/playground-apple/LumenApplePlayground.xcodeproj \
  -scheme LumenWatchPlayground \
  -destination 'platform=watchOS Simulator,id=<owned-simulator-udid>' \
  -only-testing:LumenWatchPlaygroundUITests/WatchControlsVoiceOverTests \
  -parallel-testing-enabled NO \
  CODE_SIGNING_ALLOWED=NO test
```

See [`docs/playgrounds.md`](../../docs/playgrounds.md) for prerequisites and the complete Xcode,
device, signing, and TestFlight workflow.

## Workspace runtime tests

The separate `LumenApplePlaygroundPerformance` scheme runs Release-mode UI tests for responsive
application launch, list scrolling and saving long notes while the keyboard is visible. The test
requests scrolling-hitch measurements on iOS 26 or later alongside the scrolling duration.
Its runner requires iOS 17 or later; the playground application's iOS 16 minimum is unchanged.
See [native runtime performance](../../docs/native-runtime-performance.md) for the local command,
metric interpretation and result-bundle inspection. This scheme does not change archive or
distribution schemes.

The same scheme includes `AdvancedInputTests` for native password reveal/reset, exact number
stepping, Spanish drafts, autocomplete selection and captures of all six advanced controls. Run
only these tests on a dedicated simulator with:

```bash
xcodebuild -project apps/playground-apple/LumenApplePlayground.xcodeproj \
  -scheme LumenApplePlaygroundPerformance \
  -destination 'platform=iOS Simulator,id=<owned-simulator-udid>' \
  -only-testing:LumenApplePlaygroundUITests/AdvancedInputTests \
  CODE_SIGNING_ALLOWED=NO test
```

Simulator results complement the unit tests and do not replace physical-device autofill,
VoiceOver, TalkBack or minimum-operating-system qualification.

## Widget component previews

Generate WidgetKit primitive and state previews with the actual `LumenWidgetUI` views:

```bash
swift run --package-path apps/playground-apple LumenWidgetCaptures apps/playground-apple/Screenshots/widgets
```

These macOS SwiftUI previews cover light/dark appearance, progress, placeholder content, accented
and vibrant environments, and large text. They do not establish real WidgetKit
host behavior, App Intents, timelines, or device qualification. Run the command on macOS from the
repository root; its PNG files remain local verification evidence.

Published component images use actual Home Screen widget captures, saved separately under
`Screenshots/widget-host/`. After capturing the real host, synchronize its five component images:

```bash
pnpm run sync:native-captures -- --platform=apple --components=widget-text,widget-icon,widget-badge,widget-compact-stat,widget-progress
```

See the [capture provenance rules](../../docs/playgrounds.md#documentation-captures) before updating
published images. The preview renderer cannot replace host evidence.

## Mac appearance and secondary views

The Mac shell resolves System from the application's effective appearance, independently of the
window override. Switching Dark → System or Light → System updates native window chrome and Lumen
surfaces together, and System follows subsequent macOS appearance changes. Theme changes preserve
mounted controls and example state.

Examples, Components, and Settings share the home's semantic backdrop and desktop heading style.
Settings places appearance controls beside a live surface preview when space permits, then groups
accessibility, build details, localization, and resources in responsive cards. Narrow windows stack
those groups. Component launch filters retain the compact deterministic capture layout.

Home's product-example rows, component-directory rows, and theme swatches keep their native button
activation while showing neutral hover and pressed feedback on Mac. Keyboard focus has a separate
ring around the whole button; a selected theme keeps its tile outline and contrasting check badge.
macOS 13 retains the native focus halo. With macOS Keyboard navigation enabled, verify Tab and
Shift-Tab visit each control once, Space activates the focused button, and focusing a theme does not
select it. Restore the original system preference after the check.
The Icon button example shows primary, secondary, outline, quiet, loading, and disabled controls
together so their pointer feedback and icon contrast can be compared in either appearance.

For regression verification, switch Dark → System → Light → System on Settings and through the
toolbar on Examples and Components. Confirm selected menu values remain visible, entered demo
values survive appearance changes, and light/dark chrome matches the preview. Inspect both the
1240 × 860 default window and the 760 × 620 minimum content size (plus native window chrome). On iPad, check portrait, landscape,
and a narrow multitasking window; enter a project draft and a catalog search before resizing,
then verify the draft, search, and selected example remain intact.

## Mac sidebar selection

The Mac sidebar uses quiet Lumen buttons with a neutral selected surface, a small accent marker,
and full-strength label colors. Selection, hover, and keyboard focus have distinct treatments;
the selected destination is also exposed to assistive technology. Descriptions wrap at narrow
sidebar widths, and the header keeps the release below the app name instead of crowding a badge
beside it. Up/Down moves between focused destinations; Command-1 through Command-5 still work.

Keep row fill, text, and icon colors under the same owner. Native `List(selection:)` can supply
an operating-system accent fill while `LumenText` and `LumenIcon` retain their explicit semantic
foregrounds, creating unreadable selected labels. Use system-inherited labels in native selection
containers, or own the complete row treatment as the Mac sidebar does.

For a visual regression pass, inspect every destination at the default and minimum Mac window
sizes in light and dark, with focus both inside the sidebar and in the content. Include a narrow
sidebar, alternate themes, keyboard navigation, and Increased Contrast. Tab to an unselected row
and use Space to activate it; focus alone must not navigate. On macOS 14 and later, Return also
activates the focused row. Keep focus and activation connected: adding keyboard focus alone does
not activate a nested button. The app's Swift package includes rendered sidebar regressions for
themes, wrapping, and selection geometry; run them at the repository's validation boundary.

## Component screenshots

Every catalog entry accepts a launch filter so visual evidence is deterministic. In Xcode, add
`--component` and a component name such as `Navigation bar` to the scheme's launch arguments.
Filtered launches open the component catalog directly rather than the five-destination application
shell. For deterministic full-page verification, pass `--destination` with `home`, `examples`,
`create`, `components`, or `settings`; `--component` continues to take precedence when both are supplied.
Add `--studio` with `dots`, `motion`, `photos`, `data` or `appearance` to open a Home studio, and
`--language es` or `--language en` to fix the copy language.

To build the iOS playground, boot the first available iPhone simulator, and capture one PNG for
each component usage:

```bash
apps/playground-apple/scripts/capture-component-screenshots.sh
```

Screenshots are written to `apps/playground-apple/Screenshots` and remain local verification
artifacts. Pass a destination directory as the first argument when preparing release evidence. Set
`LUMEN_SIMULATOR_UDID` to capture with a specific available simulator. Set
`LUMEN_CAPTURE_SETTLE_SECONDS=10` if a cold launch needs longer than the default six seconds to finish its initial layout. The script uses the checked-in
Xcode project, disables code signing for the simulator build, and waits for each filtered gallery
state before capture.

For dark component captures, pass `LUMEN_CAPTURE_APPEARANCE=dark` and a separate output folder.
The script waits for the SwiftUI playground view to appear before its layout settling delay;
an app that never renders fails capture instead of publishing a blank launch screen.
`LUMEN_CAPTURE_THEME=classic` selects Classic for a focused card comparison. For repeated local passes, `LUMEN_CAPTURE_APP=/absolute/path/to/LumenApplePlayground.app`
reuses a simulator bundle you just built from the intended source; the caller owns that source
match. CI continues to use its verified `LUMEN_CAPTURE_PRODUCTS` bundle. The script restores
the simulator appearance after capture; it never writes Store screenshots by default. For example:

```bash
CI=true LUMEN_CAPTURE_APPEARANCE=dark apps/playground-apple/scripts/capture-component-screenshots.sh apps/playground-apple/Screenshots/dark Stat Sheet Schedule
```

The macOS gallery supports the same filter. Launch each macOS-only component, then use the standard
window-capture cursor to select the playground window:

```bash
mkdir -p apps/playground-apple/Screenshots/macOS
swift run --package-path apps/playground-apple LumenApplePlayground --component "Shortcut recorder"
screencapture -w apps/playground-apple/Screenshots/macOS/shortcut-recorder.png

swift run --package-path apps/playground-apple LumenApplePlayground --component "Symbol picker"
screencapture -w apps/playground-apple/Screenshots/macOS/symbol-picker.png
```

macOS requests Screen Recording permission the first time `screencapture` runs. Window selection is
intentionally interactive so the script does not require Accessibility permission to control other
applications.

The v5 release kit includes six Mac store images, exported from the actual desktop app after
verifying its bundled icons. Use the [release asset capture guide](../../docs/assets/releases/v5.0.0/README.md#regenerate)
for the exact window size, raw filenames, proportional 16:10 crop, and provenance update command.
The export removes native window chrome; it does not redraw application content.

The repository also includes a watchOS gallery for local testing. Capture every wearable component on a
booted watch simulator with:

```bash
apps/playground-apple/scripts/capture-watch-component-screenshots.sh
```

The watch gallery includes interactive action-row, toggle, and integer value-stepper examples.
Their captures use `--controls-only` to show the control without the gallery heading on small
screens. Launch them with `--component "Wearable action row"`, `"Wearable toggle"`, or
`"Wearable value stepper"`. Optional fixture flags are `--disabled`, `--long-labels`, and
`--large-text` (the largest standard Dynamic Type size); the value stepper also accepts
`--at-minimum` and `--at-maximum`. These flags set initial presentation state; actions and bindings
remain interactive. Use `LUMEN_WATCH_SIMULATOR_UDID` to select a specific watch for the capture script.

After iPhone, macOS, and watchOS evidence is current, run `pnpm run sync:native-captures` from the
repository root to update the optimized documentation gallery.

Pass `--dark` to launch either gallery in its deterministic dark appearance. The Apple playground
also accepts `--destination settings --theme paper` and the theme IDs `lumen`, `glass` and
`santi020k`. An unknown theme opens Normal. Public App Store copy,
review notes, and phone, tablet, and Mac screenshot candidates live in `Store`; the opaque application
icon is generated from the shared Lumen mark with `scripts/generate-app-icons.sh`. Follow
[`docs/playground-publication.md`](../../docs/playground-publication.md) before building a signed
TestFlight or App Store archive.

Capture the ordered App Store set from Apple's current highest-resolution required iPhone and iPad
simulator classes with:

```bash
pnpm playground:apple:capture-store
```

The command produces six 1320×2868 iPhone screenshots and six 2064×2752 iPad screenshots across
Home, Examples, Components, and Settings, including light and dark appearances.

## Resources

- [Repository overview](../../README.md) — framework packages, demos, and the project map.
- [Contributing](../../CONTRIBUTING.md) — workspace setup, validation, and release workflow.
- [Feedback and support](https://lumen.santi020k.com/support) — questions, ideas, and bug reports.

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](../../LICENSE); third-party artwork retains its own notices.

## Button tone visual fixture

Launch with `--component button-tone-audit-ready` to show primary, secondary, and quiet
danger/success actions, including icon buttons. Replace `ready` with `disabled` or `loading`.
Use `--dark` for dark appearance, and the simulator's Dynamic Type setting for enlarged text.
