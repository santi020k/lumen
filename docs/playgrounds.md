# Native playgrounds

The playgrounds use the local workspace adapters. Published adapter versions and playground store
builds have independent release workflows; check the release manifest and store listing for each.

Lumen includes a native playground for each adapter. Use these apps to evaluate the real components,
capture documentation screenshots, and prepare distributable marketing builds. The React Native,
Apple, and Android playgrounds share Home, Examples, Components, and Settings destinations.
Open **Home** to explore the studios. Start with **Dots** to see how a tap changes the field,
then try a different pattern or switch from pending to success. Open **Motion** to replay an
effect and compare it with reduced motion. **Photos** lets you compare two versions of the
same scene. **Data** shows how a change in value affects a visualization. Use **Appearance**
to try the same interactions in a different theme.

The editable project preview, component categories, and product examples are still available.
Examples exposes the same Release, Health, and
Profile patterns with loading, empty, error, and success states. Settings consistently covers
Appearance, Accessibility, Runtime localization, App and platform, and Privacy and resources.
Components starts with a searchable directory grouped by category.
On Apple and Android, open **Library → Gallery**. In React Native, choose **Components → Gallery**.
Tap a control’s style name to choose an appearance directly. The position beside it shows how
many styles you can try. Expand a preview to compare styles side by side when space permits.
Reset a single card to restore its initial appearance and values.
Try the checkbox cards and descriptive rows, horizontal and tiled radio options, and tabs
with icons, counts or a full-width track.
Use the arrow to open the full example. **Preview settings** lets you compare control states,
tighten spacing and preview larger text. The theme button switches between light and dark.
Search covers the full catalog. Back returns to the directory with the search and category preserved.

In **Health**, select a horizontal bar to see the category count, rank, share and comparison with
the catalog average. The largest categories appear first. Wide layouts show the comparison alongside the distribution.

Deterministic component launches still open the requested example directly for capture scripts.

The Apple and Android Components destinations contain two sections: **App UI** keeps the full
phone, tablet, and desktop catalog, while **Wearables** presents eight interactive watch-sized
previews. Switch sections without losing App UI filters or preview state. Both sections use the
playground's appearance settings. Wearable previews use the supported phone components; they do
not emulate watchOS or Wear OS, Digital Crown or rotary input, or watch accessibility behavior.

The native Apple Watch and Wear OS playgrounds remain available for local development and testing.
They are not included in the public playground store releases. Use their native targets when
evaluating actual watch components and device behavior. Adding wearable previews to a phone app
still follows that app's normal store update process.

The shared App UI catalogs are generated from `registry/native-playground-catalog.json`, which
maps every shared phone component from the native contract registry into shared discovery
categories. The Data category also lists nine opt-in summary components under `previewIds`.
Open **Components → Data** and choose **List** to browse them, or search for a component
such as **Waffle chart** or **Progress ring**. These previews appear in React Native, SwiftUI
and Compose without adding entries to the paused ArkUI catalog. The Apple capture suite also
compares all nine previews against light and dark references, even though they have no
individual documentation pages. Run
`pnpm run generate:native-playground-catalogs` after changing that source and
`pnpm run check:native-playground-structure` to verify the shared application structure.

## Desktop and tablet layouts

The playgrounds adapt navigation and content independently. React Native uses a labeled left
sidebar from 768 logical pixels and a bottom bar in compact windows. Its Mac experience is the
browser app; the SwiftUI playground supplies the native Mac application. iPad and Mac use native
split navigation, while iPhone keeps tabs. Android uses a rail from 600dp, including short desktop
windows, and a bottom bar below that width.

Screens measure the space remaining beside navigation before adding columns. Narrow tablet panes
keep readable single-column forms; wider panes pair previews and supporting content. Drafts,
component searches, and selected examples survive window resizing. Navigation remains reachable
in short windows and supports keyboard focus and selection.

The galleries cover semantic Card variants, multiline and
grouped forms, chips, action groups, transient feedback, metrics, rows, empty states, and light/dark
theme behavior. Every phone gallery exercises Picker, Slider, Gauge, DateField, and DateRangeField
through its platform implementation. The galleries also demonstrate React Native pull-to-refresh,
the Compose floating action button and adaptive navigation scaffold, Apple tab accessories, and two
intentionally macOS-specific controls.

The native Apple and Android galleries are also prepared as one public **Lumen Playground** product.
See [Publishing Lumen Playground](playground-publication.md) for listing copy, shared assets,
privacy declarations, signed release candidates, staged testing, and production gates.

## Appearance comparison

In the Apple, Compose and React Native phone playgrounds, open **Settings → Appearance**
and select **Lumen**, **Classic**, **Glass**, **Paper**, **Luminous**, **Voltage**, **Signal**, **Studio**, **Aura** or **santi020k**. Change the appearance separately
to compare the same screen in light and dark. Try Paper's serif headings and small corners,
Studio's compact flat surfaces, Aura's gradient primary button and glow, and the ink-colored action
in santi020k.
Open the scoped preview, enter a draft, then dismiss and reopen the sheet to check the draft.

Glass uses the shared rounded appearance. Apple Settings includes an explicit supporting material
preview with Reduce Transparency and increased-contrast fallbacks; Compose and React Native use
opaque material fallbacks. Dense content and status surfaces remain legible. See
[appearance presets](appearance-presets.md) for the public theme APIs and customization options.

The React Native web preview also accepts `?destination=settings&theme=paper` or `theme=glass`
for reproducible appearance review. Existing `theme=lumen` and `theme=santi020k` links still work.
With the React Native web preview running, verify keyboard selection, retained input and responsive
layouts with `pnpm --filter @santi020k/lumen-playground-react-native test:appearance:web`.
Set `LUMEN_REACT_NATIVE_URL` when the preview uses a different port.

## Repository playground

The repository playground consumes the current local Lumen adapter; it does not depend on
a published adapter artifact. The Components header displays the adapter release version generated
from the workspace manifest. Search accepts labels and component IDs (for example,
`date-range-field` or `DateRangeField`), ignores surrounding whitespace, and supports
case-insensitive partial matches. Reset filters returns to the complete catalog. Deterministic
capture launches match a complete component name. Store and Expo updates require the separate
publication workflow.

## Try Lumen and use it as a reference

Choose a browser preview for a quick evaluation or install a native gallery to explore device interactions.

| Platform                     | Try it                                                                                              | Guide and implementation reference                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Astro, React, Web Components | [Web playground](https://lumen.santi020k.com/docs/web/playground)                                   | [Component examples](https://lumen.santi020k.com/docs/components) and [example source](../apps/docs/src/examples)                   |
| iPhone, iPad, Mac            | [App Store](https://apps.apple.com/app/id6805250815)                                                | [Apple guide](https://lumen.santi020k.com/docs/apple/playground#reference) and [SwiftUI app source](../apps/playground-apple)       |
| Android phones and tablets   | [Google Play](https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose) | [Android guide](https://lumen.santi020k.com/docs/android/playground#reference) and [Compose app source](../apps/playground-android) |
| React Native and Expo        | [Browser preview](https://lumen.santi020k.com/docs/react-native/playground#preview)                 | [Local Expo guide](https://lumen.santi020k.com/docs/react-native/playground#run) and [app source](../apps/playground-react-native)  |

The web playground opens with a live release workspace. Switch between Astro, React, and Web
Components, choose a scoped Lumen appearance and a light or dark scheme for the
preview, advance the readiness state, and try keyboard navigation in the detail tabs. The preview
applies the theme with `data-lumen-preset` and `data-lumen-scheme`, the same attributes an
application uses on any container. The illustrated cards below lead to component examples, theme
customization, and complete templates. The [theme playground](https://lumen.santi020k.com/docs/theme-playground)
starts with a gallery of the same appearances, in light and dark, before its token workbench.

Use the playgrounds as a practical adoption path:

1. Find a component and try its input, focus, loading, disabled, or error states where available.
2. Compare themes and layout on the platform you intend to ship.
3. Read the matching component API and app source, then adapt the example to your own application.

The browser previews are available without a local setup. The Apple and Android store galleries
work offline without an account. React Native native-device evaluation uses the local Expo workflow
below; its Expo Go link is subject to SDK compatibility and is not a separate public store app.
Store versions are released independently from this repository, so use the local workspace when
evaluating candidate-only components or patterns.

## First-time repository setup

Install the shared repository dependencies before running any playground:

```bash
git clone https://github.com/santi020k/lumen.git
cd lumen
corepack enable
pnpm install
```

Use the Node.js and pnpm versions in the [workspace setup requirements](../CONTRIBUTING.md#local-setup).
The Apple playground additionally needs macOS and Xcode. The Android
playground needs Android Studio, Android SDK 37.1, and JDK 21. The packed React Native Android smoke
test also supports Android Studio's newer bundled JDK by enabling the native access required by
Expo's CMake configuration step.

Choose one platform below after the installation completes. You do not need an Expo, Apple
Developer, or Google Play account to run the local galleries.

The native Apple gallery is available on the
[App Store](https://apps.apple.com/app/id6805250815) for iPhone, iPad, and Mac. The native Compose
gallery is available on
[Google Play](https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose)
for Android phones and tablets. Both galleries also remain available as local builds for development
and validation.

## React Native and Expo

### Run locally

Start the Expo development server from the repository root:

```bash
pnpm playground:react-native
```

The terminal shows a QR code and keyboard shortcuts:

- Scan the QR code with Expo Go to open the app on a physical device.
- Press `i` to open the iOS simulator. This requires macOS and Xcode.
- Press `a` to open an Android emulator. Start an emulator in Android Studio first.
- Press `w` to open the React Native Web version in a browser.

To start the browser target directly, run:

```bash
pnpm playground:react-native:web
```

With that server running, capture every documented React Native component from another terminal:

```bash
pnpm playground:react-native:capture
```

Create a static web export with:

```bash
pnpm --filter @santi020k/lumen-playground-react-native run build
```

The static site is written to `apps/playground-react-native/dist`.

### Open or publish the Expo Go playground

The public React Native playground is distributed through Expo Go instead of the App Store or
Google Play. Open this stable link on a device with Expo Go installed; it always resolves to the
latest update on the `expo-go` branch:

```text
exp://u.expo.dev/669035f0-04c0-41cd-9ca6-73d99bdb7dce/branch/01a03c76-64c5-7c07-ba75-43f815735357
```

The playground targets Expo SDK 58. Expo Go must support the same SDK to load it. Verify the
installed client supports SDK 58 before using or promoting this link; no public-client compatibility
is established by this dependency upgrade. Native development and store builds must be rebuilt.

After validating a new playground version, publish it from an authenticated Expo session:

```bash
pnpm --filter @santi020k/lumen-playground-react-native run publish:expo-go -- --message "Describe the update"
```

The project is owned by the `santi020k` Expo account. Keep `runtimeVersion`, `updates.url`, and the
EAS project identifier in `app.json`; the Expo Go launch link depends on that project and branch.
Native builds and updates use the `fingerprint` runtime policy so SDK or native dependency changes
receive a different runtime. Do not send the SDK 58 bundle to an older native build. See
[Expo runtime version guidance](https://docs.expo.dev/eas-update/runtime-versions/).
Run the app's `generate:assets` script whenever the shared Lumen playground icon artwork changes.

### Create an APK or store build

Remote builds use Expo Application Services. The package scripts run the repository's verified EAS
CLI version without installing it into the Expo app. Authenticate and connect the app once:

```bash
cd apps/playground-react-native
pnpm dlx eas-cli@28.5.0 login
pnpm dlx eas-cli@28.5.0 init
```

After `eas init`, keep the generated EAS project identifier in `app.json`. Build a directly
installable Android APK with:

```bash
pnpm run build:android:apk
```

The checked-in `eas.json` provides three profiles:

- `development` creates an internal development client.
- `preview` creates a directly installable Android APK.
- `production` creates store-ready Android and iOS artifacts.

Run `pnpm run build:android:store` for a production Android artifact or `pnpm run build:ios` for an
iOS archive. EAS requests the relevant Google or Apple signing credentials during the first
production build.

### Run on HarmonyOS NEXT (preview)

Both HarmonyOS playgrounds are [experimental and paused](harmonyos.md).

`apps/playground-harmony` hosts the same React Native playground on HarmonyOS through React Native
for OpenHarmony. Run `pnpm run check:harmony-bundle` to verify the JavaScript bundle without
HarmonyOS tooling. The [playground README](../apps/playground-harmony/README.md) covers DevEco
Studio, signing and device setup; [HarmonyOS NEXT (preview)](harmonyos.md) records versions and
verification status.

## Apple and SwiftUI

For v6 projects, keep the original `santi020k/lumen` repository. The instructions below use the
[v7 Swift package](migrating-v6-to-v7.md#swiftui-package-url). Confirm the tag is available first.

### Install LumenUI in another Xcode project

1. In Xcode, choose File → Add Package Dependencies.
2. Paste `https://github.com/santi020k/lumen-swift` into the search field.
3. Choose Exact Version and enter `7.2.0`. Use Up to Next Major Version from `7.2.0` only when the
   application intentionally accepts compatible updates.
4. Select the `LumenUI` product and add it to your application target.
5. Add `import LumenUI` to the SwiftUI view that uses Lumen components.
6. Apply `.lumenTheme(.light)`, `.lumenTheme(.dark)`, or your chosen theme near the root view.

LumenUI is a Swift Package. It does not require npm, CocoaPods, or copying the Swift sources into
the application. Commit `Package.resolved` and verify its version and revision match the intended
release tag before shipping.

### Run on an iOS simulator

1. Open `apps/playground-apple/LumenApplePlayground.xcodeproj` in Xcode.
2. Wait for Xcode to resolve the local `LumenUI` Swift package.
3. Select the `LumenApplePlayground` scheme.
4. Choose an iPhone simulator from the run destination menu.
5. Press Run or use `Command-R`.

Simulator builds do not require an Apple Developer account or a signing team.

### Run the macOS gallery

Build and launch the same gallery as a local Swift Package executable:

```bash
pnpm playground:apple:build
swift run --package-path apps/playground-apple LumenApplePlayground
```

To exercise the distributable application target, open
`apps/playground-apple/LumenApplePlayground.xcodeproj`, select `LumenMacPlayground`, choose **My Mac**,
and press Run. This target shares the gallery implementation with the package executable and adds
the App Sandbox bundle used for TestFlight and Mac App Store archives.

### Install on a device or publish to TestFlight

For a physical device or TestFlight build:

1. Open the project in Xcode and select the application target.
2. Open Signing & Capabilities and select your Apple Developer team.
3. Replace the default bundle identifier if it is not available to your team.
4. Select Any iOS Device as the destination.
5. Choose Product → Archive, then Distribute App from the Organizer window.

`project.yml` is the source for the generated Xcode project. After changing project structure,
install XcodeGen and regenerate the project:

```bash
cd apps/playground-apple
brew install xcodegen
xcodegen generate
```

Commit both `project.yml` and the generated Xcode project when its structure changes.

## Android and Compose

### Run from Android Studio

1. Open Android Studio and choose Open.
2. Select `apps/playground-android`, not the repository root.
3. Allow the Gradle project and Android SDK to synchronize.
4. Create or start an Android emulator, or connect a device with USB debugging enabled.
5. Select the `app` run configuration and press Run.

The phone playground opens as an adaptive reference application with Home, Examples, Components,
and Settings destinations. Components retains the searchable catalog used by documentation capture
automation; launches with the `component` intent extra continue to open that filtered catalog
directly. Normal launches add category filters, three interactive example patterns, and responsive
two-pane layouts beside the tablet navigation rail. The playground references `packages/compose` as
a local Gradle module, so no Maven installation is required inside this repository.

### Build and install the debug APK

From the repository root, run:

```bash
pnpm playground:android:build
```

The APK is written to:

```text
apps/playground-android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on a connected device with Android Debug Bridge:

```bash
adb install -r apps/playground-android/app/build/outputs/apk/debug/app-debug.apk
```

Debug APKs do not require a keystore or Google Play account.

### Publish through Google Play

Google Play requires a signed release Android App Bundle rather than the debug APK. Configure a
release keystore outside the repository, add a release signing configuration, then generate the
bundle from Android Studio with Build → Generate Signed App Bundle or APK. Upload the resulting
`.aab` file to a Play Console application.

The repository intentionally does not contain production keystores, passwords, Apple certificates,
Expo credentials, or store account identifiers.

## Installing Lumen in another application

The playgrounds consume local workspace packages. Applications outside this repository install or
link the platform package differently:

- React Native installs `@santi020k/lumen-react-native` from npm and mounts one `LumenProvider`.
- Apple applications add `https://github.com/santi020k/lumen-swift` through Swift Package Manager and
  select the `LumenUI` product.
- Android applications install `com.santi020k:lumen-compose:7.2.0` from Maven Central. The repository
  playground intentionally references the local module so it can exercise unreleased changes.

See the corresponding React Native, Apple, or Android documentation page for complete application
integration examples.

## Documentation captures

Use stable light-theme content, default font scaling, and the same representative state when
capturing documentation images. React Native Web is interactive and useful for experimentation,
but Android emulator and iOS simulator captures remain the source of truth for native rendering.

Per-component documentation should pair a native capture with its platform code example. Avoid
cropping away focus, loading, error, or disabled state when that state is the subject of the page.

After capturing all three adapters, optimize the PNG sources into the checked-in WebP gallery and
refresh its integrity manifest:

```bash
pnpm run sync:native-captures
pnpm run check:native-captures
```

For a separate visual review, run one of the following commands with a dedicated simulator,
emulator or local Expo web server. Use an existing Apple simulator build, an installed Android
playground or a running React Native Web development server. Set the device variables before
launching the capture. The Android capture uses the selected emulator and temporarily disables
its animations. The Apple capture installs the specified app on the selected simulator.

```sh
LUMEN_SIMULATOR_UDID="$UDID" LUMEN_CAPTURE_APP="$APP_PATH" bash scripts/capture-playground-matrix.sh apple
ANDROID_SERIAL="$EMULATOR" bash scripts/capture-playground-matrix.sh android
LUMEN_REACT_NATIVE_URL=http://localhost:8081 bash scripts/capture-playground-matrix.sh react-native
```

The matrix covers Stat group, Line chart, Data table, Form section, Error state and Button in
every playground preset, both appearances and two text sizes. Inspect the results under
`test-results/playground-matrix/<platform>/<theme>/<scheme>/<size>`. The large variant uses
accessibility text on iOS and 1.6× text in Compose. React Native Web scales rendered text for a
layout preview. Check native font scaling separately on a device. These local files stay outside
the documentation baseline.

Phone verification captures light and dark examples for iPhone, Android and React Native Web.
It compares PNGs without updating the gallery. Successful local runs remove their temporary
images. Failed runs leave evidence under `test-results/` or, for scheduled local pushes,
`.cache/native-captures/`. Inspect the actual PNG, expected WebP
and highlighted difference. A large local difference in a 40-pixel tile or a change in aspect ratio
also appears in the log for review. The existing whole-image tolerance determines the visual pass.

The push hook can reuse a device job while all its inputs match. When the job runs again,
individual Apple and Android PNGs remain reusable without an age limit. A full comparison
on a clean local push can restore verified images from `lumen/cache/native-captures/` in Git's
common directory. This cache survives task worktree removal and dependency reinstalls. The log
reports how many images it restored for each appearance.

The local schedule records a separate pass for iPhone and iPad navigation or Android
instrumentation. When that pass matches, a gallery change can compare the complete set of
light and dark images before starting a device. The launch settings, installed system image
and toolchain must match the previous live run for the same destination branch. If any image
is missing, the device starts and captures only the missing views. A pixel mismatch starts
the device for the usual live retake. Other comparison failures stop the check.

A missing screenshot alone does not repeat verified iPhone and iPad navigation or Compose
instrumentation. The hook still runs those tests whenever their inputs change. For example,
an edit to the Android playground app requires a screenshot check but leaves the separate
Compose test APKs unchanged. An edit to the comparator reruns the comparison against the
current gallery. Watch-only changes and Compose JVM unit tests do not invalidate phone
screenshots. The Watch and Compose package checks still cover their own changes.

When more than 40 Apple or Android images need a live capture, the run takes them in groups of
40 in catalog order. Each group except the last is compared on its own at the same tolerance and
saved only if it passes and the inputs still match, so an interrupted push resumes after the last
saved group. A group with a pixel mismatch stays unsaved until the full comparison and its
single retake pass. Capture failures and comparator errors stop the run immediately.

Only a live capture that passes comparison updates the cache. An isolated example edit invalidates
its own images. Changes to shared native code, the catalog, toolchain or device configuration
require fresh captures. Missing or damaged entries also run live.
Every required image is compared with the current gallery and a pixel mismatch still gets one live
retake. Device navigation and Android instrumentation keep their own checks.

Hosted jobs, filtered runs and standalone commands always take fresh screenshots. To reproduce a
full run locally, use `bash scripts/pre-push-apple.sh captures` or
`bash scripts/pre-push-android.sh device`.

Apple CI builds the simulator products once. Full runs spread the three XCTest interactions
across separate groups and reserve time for iPad and iPhone navigation. Focused selections
keep their two groups. Each group validates the archive digest, captures
and compares its assigned views, then uploads a compact report for 14 days. The final job
requires complete coverage of one run, revision, build and baseline. It downloads the exact
artifact ID each successful group reported and checks the attempt for that group.

For a simulator outage, use **Re-run failed jobs** while the original build archive is available
(one day). An expired archive requires a fresh build and all its groups. A code change needs
a new run. On macOS, `bash scripts/pre-push-apple.sh capture-group 2` reproduces group 2 of the
full catalog. Replace `2` with the failed group number from 0 to 3. The push hook always checks
the complete catalog. Failed captures stay available for three days. Compare the
capture and comparison times, image bytes and overall job durations in the Actions summary
before changing concurrency or readiness thresholds.

After refreshing the real WidgetKit host in both appearances, macOS, watchOS and Wear OS,
run `pnpm run check:native-special-captures` with those local inputs present. It compares the
specialized images separately from phone captures. Manifest integrity alone cannot tell whether
a device still renders the same view.

Documentation sync caches raw image and output hashes in `.cache/native-component-encodings.json`.
A change to the PNG, encoder, script or existing output triggers encoding again. The cache is
disposable and never supplies comparison results.

React Native parity examples use a 390-pixel phone viewport and capture the focused example.
Tooltip captures explicitly open the help text; Tour captures include the open dialog and its
surrounding page. Keep these states in the capture script so local regeneration and CI reproduce
the same documentation images. React Native component captures use the phone viewport; explicitly requested desktop comparisons remain separate verification artifacts.

Phone examples require a dark companion for comparison. Save Apple PNGs in
`apps/playground-apple/Screenshots/dark/` and Android PNGs in
`apps/playground-android/build/screenshots/phone/dark/`, using the same component slug and state.
The sync command records separate hashes and dimensions and exposes a dark-appearance link on the
component page. Never synthesize a dark capture by recoloring a light image.
Light refreshes keep existing dark companions when their source PNGs are absent, including full
syncs from a fresh worktree. A new dark PNG replaces its companion on the next sync.
Add `--dark-only` with `--platform` and `--components` to publish dark companions while preserving
the existing light captures and their hashes. This mode requires every selected dark PNG to exist.

To repair capture hashes or dimensions after an image-only Git change, run the same script with
`--metadata-only --platform=<platform> --components=<slugs>`. It reads the existing gallery WebPs
without rewriting images or requiring source PNGs. Only the selected light metadata changes;
add `--dark-only` to repair selected dark metadata instead. Run `--check` afterward.

For a focused refresh, run `node apps/docs/scripts/sync-native-component-captures.mjs
--components=stat,sheet,settings-row,schedule,kanban-board,kanban-column`. Add `--platform=apple`,
`--platform=android`, or `--platform=react-native` when refreshing one adapter. Specialized device
captures retain their declared device provenance; WidgetKit primitive previews do not establish
widget-host or physical-device qualification. Keep Store screenshots separate from docs refreshes.

Widget component images use the real medium WidgetKit widget on the iPhone simulator Home Screen.
It contains the text, icon, badge, compact-stat and progress primitives in one shared example. Save crops
from the actual host in `apps/playground-apple/Screenshots/widget-host/<slug>.png`, with optional
dark companions in its `dark/` directory. Keep the full-device screenshot and crop bounds as
verification evidence. The standalone SwiftUI renderer writes to `Screenshots/widgets/`; those
primitive previews are kept separate so they cannot replace images labeled as WidgetKit host captures.
