<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../../docs/assets/readme/package-dark.svg">
      <img src="../../docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen React Native Playground</h1>

<p align="center">Expo · iOS, Android, and browser previews</p>

<p align="center"><a href="https://lumen.santi020k.com/docs/react-native/playground#preview">Browser preview</a> · <a href="../../docs/playgrounds.md">Setup guide</a> · <a href="../../packages/react-native/README.md">React Native package</a></p>

**On this page:** [Overview](#overview) · [Run locally](#run-locally) · [Native host configuration](#native-host-configuration) · [Open the published playground](#open-the-published-playground) · [App branding](#app-branding) · [Resources](#resources)

<p align="center">
  <img src="../docs/src/assets/platforms/react-native.webp" alt="Lumen react-native playground showing a contributor profile example" width="220">
</p>

<p align="center"><em>Expo browser preview; native rendering is verified separately.</em></p>

## Overview

<!-- cspell:words screencap simctl -->

An Expo reference app for every public component in `@santi020k/lumen-react-native`. It runs on
web, iOS, and Android with four focused destinations: Home, Examples, Components, and Settings.
Phones use bottom navigation. At 768 points and wider, the same public `LumenNavigationBar`
becomes a labeled left rail with its own scrolling region. Screen layouts use their measured
remaining width: tablet previews stay in one column, while wider browser windows can show a
second column. Resizing preserves the mounted screen, project draft, catalog search, and focused
detail. Web navigation supports arrow keys along its orientation, Home/End, and visible focus.
Open a studio from Home or use `?studio=dots`, `?studio=motion`, `?studio=photos`, `?studio=data`,
or `?studio=appearance` in the browser. The editable project preview lets you change the project
name, complete the review step, and compare the same composition across themes.
Every preview uses the public adapter components.
Examples provides Release, Health, Profile, and Workspace patterns with switchable loading, empty, error, and
success states. The pattern choices wrap so every example stays in view on phones.
Health leads with a featured component total above the category count and mean components per category. It reads its
categories from the live catalog, and a chip, list row or chart bar selects one for a share and
comparison detail. On tablets the category list sits beside that detail. Workspace keeps compact
record rows and moves its language, direction, and example-state controls into a settings sheet.
The Motion pattern demonstrates expandable content, simulated save feedback, and
a native sheet. Demo effects respect the system motion preference and a local reduction toggle;
sheet presentation follows the operating system. Components combines
search and category filters with compact grouped rows. Switch to the live gallery (`?destination=components&mode=gallery`)
to try a few interactive highlights from each category in place, each with its detail page and a
route to the category's full list. Choose a style in a card header, then select **Expand and compare**
to try a second interactive sample. The two samples stack on narrow screens. **Reset** restores
that card’s defaults. Searching always lists matching names. Categories use two columns once the available
content reaches 900 points, returning to one column at doubled text size. Row order and focus stay
stable as the layout changes. Open a row to mount its interactive detail.
Back to catalog retains the search, category, scroll position, and originating control focus.
Details and embedded component previews isolate the selected control; category embeds keep the
composed section.
Exact component links still open directly. Settings includes twelve themes, a locally themed Harbor sheet, system/light/dark appearance, live accessibility context, runtime
localization, app details, privacy, and resources.

> This checkout uses the local Lumen 7 React Native adapter. Search accepts component IDs and
> supports filter reset. See the [Lumen 7 playground guide](../../docs/playgrounds.md#repository-playground)
> for release-version display and capture behavior.

## Run locally

Install the repository dependencies once from the repository root:

```bash
pnpm install --frozen-lockfile
```

Then start Expo:

```bash
pnpm playground:react-native
pnpm playground:react-native:web
```

Scan the Expo QR code, or press `i`, `a`, or `w` to choose iOS, Android, or web. See
[`docs/playgrounds.md`](../../docs/playgrounds.md) for prerequisites, EAS setup, APK generation, and
store distribution profiles.

## Native host configuration

Expo SDK 58 enables iOS scene support by default, so the previous scene opt-in is removed.
Regenerate the native host after upgrading the SDK or changing plugin settings.
The source-build settings retain the font-scale renderer correction described below.
See Expo's [scene lifecycle migration](https://github.com/expo/fyi/blob/main/ios-scene-lifecycle.md).

The local Android splash plugin runs after Expo's resource generation. Expo SDK 58's splash plugin
places `android:windowSplashScreenBehavior` in the base style even though that attribute requires
API 33. Lumen moves it to a complete `values-v33` splash style while preserving the common items
for older Android versions. Keep the Android minimum SDK unchanged and regenerate the native host
after plugin changes. Remove this local plugin once an SDK update generates correctly qualified
resources, then regenerate a clean Android host to retire its generated file. The plugin leaves
already-qualified styles intact and remains safe when applied more than once.
Plugin tests run with the playground tests, and the separate plugin type check uses Node types
without adding Node globals to the React Native app.

## Open the published playground

The public React Native playground runs in Expo Go rather than using an App Store or Google Play
listing. Open the stable link below on a device with Expo Go installed; it always resolves to the
latest update on the `expo-go` branch:

```text
exp://u.expo.dev/669035f0-04c0-41cd-9ca6-73d99bdb7dce/branch/01a03c76-64c5-7c07-ba75-43f815735357
```

The current app targets Expo SDK 58 and therefore requires an Expo Go client that supports SDK 58.
Check the installed Expo Go client's supported SDK before opening the link. If it does not
support SDK 58, use the local native development build described in the playground guide.
The browser preview remains available without an Expo Go installation.

Publish a new version from an authenticated Expo session with:

```bash
pnpm --filter @santi020k/lumen-playground-react-native run publish:expo-go -- --message "Describe the update"
```

This command changes the public playground. Run the app checks and native exports before publishing.

## App branding

Expo uses the canonical Lumen playground artwork for its project icon, iOS icon, Android legacy and
adaptive icons, splash screen, and web favicon. Regenerate those PNG assets after changing the
shared SVG sources:

```bash
pnpm --filter @santi020k/lumen-playground-react-native run generate:assets
```

The adaptive and splash artwork stays transparent over the configured Lumen background. The main
1024-pixel icon stays opaque for iOS and Expo project surfaces.

## Home and studios

Home opens on a tappable dot-field hero, then links to five studios: Dots, Motion, Photos, Data and
Appearance. Each studio is its own page with a back button (and the Android Back gesture) that returns
to Home. Home also lists the release highlights and your favorite and recently opened components. A
component's detail page can add itself to favorites. Shortcuts last for the session only; the
playground stores nothing.

## Component coverage

The gallery includes every primary public React Native component: foundations, inputs and
selection, feedback, structured content, visual treatments, controlled overlays, operating-system
sharing, pull-to-refresh, and static or collapsible bottom navigation. Composite contracts such as
`LumenAlertTitle` and `LumenAlertDescription` appear inside their parent example. Search uses the
same names as the public API matrix and keeps every example interactive. The Empty state example
owns a small `hasProject` toggle: pressing Create project swaps the initial `LumenEmptyState` for a
`LumenCard` showing a sample project, and Reset example restores the initial empty view.

On web, add `?component=<name>` to open a screenshot-ready focused view. Use `category=<name>` for
category discovery, `destination=home|examples|components|settings` to open an application
destination, `pattern=release|health|profile|workspace|motion` to select an Examples pattern, and
`state=loading|empty|error|success` to prepare its state lab. On Home, `studio=dots|motion|photos|data|appearance`
opens a studio page with its back button, and `locale=es` switches Home, the studios and the navigation to
Spanish. For example:

```text
http://localhost:8081/?studio=dots
http://localhost:8081/?studio=photos&locale=es
http://localhost:8081/?component=Alert%20dialog
http://localhost:8081/?component=Empty%20state
http://localhost:8081/?component=Illustration
http://localhost:8081/?component=Navigation%20bar
http://localhost:8081/?destination=examples&state=error
http://localhost:8081/?destination=examples&pattern=profile
http://localhost:8081/?destination=components&category=forms
```

The existing `embed=true`, `scheme=light|dark|system`, and
`theme=lumen|classic|glass|paper|luminous|voltage|signal|studio|mono|aura|dots|santi020k` parameters are
available for documentation previews. Embedded component captures continue to match component names
exactly and omit the application shell.

After starting `pnpm playground:react-native:web`, capture every documented component from the
repository root:

```bash
pnpm playground:react-native:capture
```

Each capture uses a 390pt phone viewport at 2x and grows to fit tall examples. Pass an output
directory first, then `--components=button,badge` to capture a subset or `--scheme=dark` for the
dark appearance. Image, avatar and media demos paint their art from the active theme's brand and
accent colors (`src/demo-art.ts`) instead of loading photos.

Use the gallery search before capturing a native simulator or device so one component family fills
the viewport. Native captures retain platform rendering and system sheets that Expo Web cannot
prove:

```bash
xcrun simctl io booted screenshot test-results/react-native-components/ios-illustration.png
adb exec-out screencap -p > test-results/react-native-components/android-illustration.png
```

The capture command deep-links each catalog entry, opens deterministic dialog, sheet, and menu
states, and writes PNG sources beneath `test-results/react-native-components`. Those sources are
ignored verification evidence; `pnpm run sync:native-captures` publishes optimized WebP copies and
the checked-in integrity manifest. The operating-system share sheet must still be verified on iOS
or Android because browser support is environment-dependent.

## Appearance comparison

Open Settings to switch between Lumen, Classic, Glass, Paper, Luminous, Voltage, Signal, Studio, Mono, Aura, Dots and santi020k while editing a note.
Classic retains full card borders without a card shadow.
Studio also keeps cards flat and fully bordered. It fills primary actions with ink, keeps one blue for links, focus and
the first chart series, and tightens control padding while touch targets stay 44pt.
Mono pairs square corners and compact controls with JetBrains Mono on hosts that register the font.
Aura sets type in Geist, fills primary actions, badges, progress, selected days and the web switch track with a
violet-to-blue gradient, and lifts surfaces with a brand-tinted glow. Native switches keep the solid brand track. Turn on Increase Contrast (iOS) or High contrast text (Android)
to see the solid brand fallback.
Dots fades still brand halftone dots over the top of standard cards and draws skeletons as dotted grids. Increase
Contrast or High contrast text removes the halftone.
The Harbor preview demonstrates an app-owned theme. Choose **Follow playground** or **Always light**, then open the sheet, edit its note, and reopen it to see the draft. Light, dark and system appearance remain independent. Glass keeps the adapter's opaque
material fallback. See [the playground guide](../../docs/playgrounds.md#appearance-comparison)
for browser regression checks and reproducible preview links.

## Live iOS text resizing

The workspace applies `patches/react-native@0.88.2.patch` through pnpm's exact-version
`patchedDependencies`. The Expo build-properties configuration builds React Native from source
and disables precompiled modules, so the corrected Fabric/Yoga layout code reaches iOS builds.
Installing a JavaScript update alone cannot update the native renderer. Regenerate native projects
and rebuild the app after installing dependencies.

The patch invalidates Yoga configuration and paragraph/prepared-layout caches when the system
font multiplier changes. It retains mounted input state and native text scaling; it does not
remount screens or disable accessibility scaling. `src/fixtures/TextLayoutProbe.tsx` is the local
regression fixture. On an already mounted screen, edit the draft, grow system Text Size from the
standard setting to its maximum, scroll to the paragraph's final sentence, and restore the standard
setting. Both plain React Native and Lumen text must wrap and the edited draft must survive.

This correction is specific to React Native 0.88.2, whose patched renderer files match 0.88.1.
Reevaluate it against upstream changes before upgrading. Native iOS source compilation takes longer
than using the prebuilt renderer. The patch is local application configuration, not a fix
automatically installed by the published Lumen package. Downstream apps affected by this version must apply the patch and rebuild their native
iOS renderer themselves. Android source builds and physical-device behavior need separate checks.

## Resources

- [Repository overview](../../README.md) — framework packages, demos, and the project map.
- [Contributing](../../CONTRIBUTING.md) — workspace setup, validation, and release workflow.
- [Feedback and support](https://lumen.santi020k.com/support) — questions, ideas, and bug reports.

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](../../LICENSE); third-party artwork retains its own notices.

## Button tone visual fixture

In a development native session, open the Metro deep link
`exp://127.0.0.1:8091/--/button-tone-audit?state=ready` (adjust host and port).
Use `state=disabled` or `state=loading` for the other states. The fixture follows system
appearance and text scaling. All three hierarchies and both semantic tones include icon
buttons; these are disabled during loading because their public API has no loading indicator.
