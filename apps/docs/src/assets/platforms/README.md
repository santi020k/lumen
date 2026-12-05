# README platform previews

<!-- cspell:words lsappinfo prebuild screencapture -->

[Documentation app](../../../README.md) · [Web preview](../../../../../README.md#one-system-your-framework) · [Native previews](../../../../../README.md#try-it-on-native)

## Capture sources

These WebP images show real Lumen interfaces in the root and playground READMEs. The generated
social cards also reuse the web preview; the [homepage card](../og/README.md) has dedicated sources.
Keep each capture at its original aspect ratio and display the complete image without a cover
crop or a fading overlay.

- `web.webp`: the homepage `HomeWorkbench` canvas, captured in the Lumen light theme at a
  1440 px viewport. Only the canvas bounds are captured (1184 × 744 px).
- `react-native.webp`: the local Expo browser preview at
  `/native-previews/react-native-live/index.html?destination=examples&pattern=profile&scheme=light`,
  captured at 390 × 844 px inside an iframe, as the docs page embeds it, so the standalone
  documentation banner stays hidden. The caption explicitly identifies this as a browser preview.
- `apple.webp`: `apps/playground-apple/Store/Screenshots/iphone-02-examples-light.png`, resized to
  792 px wide.
- `android.webp`: `apps/playground-android/Store/Screenshots/phone-02-examples-light.png`, resized
  to 720 px wide.

## Provenance and refresh

The web screenshot was refreshed for Lumen 6 on December 2, 2026, from the docs dev server at local
`release/v6.0.0` `b7aa0cfef`, after the radius, badge, font, and surface passes. It was captured in
Chrome through Playwright at device scale 1 with reduced motion and the Astro dev toolbar hidden. The
React Native and native screenshots were refreshed for Lumen 6 on
December 2, 2026, from local `release/v6.0.0` at `4e6cd031a`, with the default foundation in light
mode:

- React Native: the Expo web export of `apps/playground-react-native`, built from the workspace
  package and prepared with `prepare:native-live-previews`, served from `apps/docs/public`, and
  captured in Chrome through Playwright at device scale 1 with reduced motion.
- SwiftUI: `pnpm playground:apple:capture-store` with `LUMEN_IPHONE_STORE_UDID` and
  `LUMEN_IPAD_STORE_UDID` set to the iPhone 18 Pro Max and iPad Pro 13-inch (M5) simulators on
  iOS 27.0, built with Xcode 27.2 on macOS 27.2.1. Without those variables the script picks the
  same simulators on the newest installed iOS runtime and logs the name, runtime, and UDID it used.
  It waits for a stable frame and rejects blank launch frames (under 100 KB after the alpha strip)
  and frames taken after the app stopped.
- Compose: `LUMEN_ANDROID_STORE_SCALE=1 pnpm playground:android:capture-store` with a local Debug
  APK on the `LumenReleaseAssets` emulator (Android 17, API 37, Google Play arm64 system image),
  overridden to 1080 × 1920 at density 420. The script waits for a stable frame, rejects frames
  covered by a not-responding dialog, and hides the emulator's cellular and satellite indicators
  before it shows the demo Wi-Fi network; in the other order a freshly booted emulator drops the
  Wi-Fi glyph. Run it on an emulator no other process is driving.

The Google Play phone set and `android.webp` were recaptured on December 4, 2026, from local
`release/v6.0.0` at `dec8e5b96`, after the Android Home redesign ("Explore Lumen"), with the same
command, emulator, and display override. The iPhone and iPad store sets and `apple.webp` followed the
same day from `ef34ddc99`, with `pnpm playground:apple:capture-store` on private clones of the same
iPhone 18 Pro Max and iPad Pro 13-inch (M5) iOS 27.0 simulators, passed through
`LUMEN_IPHONE_STORE_UDID` and `LUMEN_IPAD_STORE_UDID` so no other process drove them.

The same pass refreshed both store sets and the native documentation previews in
`apps/docs/public/native-previews`, at their existing sizes:

- `apple-native.png`: rendered by the `apps/docs/native-previews/apple` host with SwiftUI's
  `ImageRenderer`. SwiftPM names local packages after their folder, so build the host from a
  checkout named `lumen`; a worktree with another folder name fails with `unknown package 'lumen'`.
- `android-compose.png`: the `apps/docs/native-previews/android-compose` Debug host on the same
  emulator, display override, and demo status bar as the store set.
- `react-native-android.png`: a local release build of `apps/playground-react-native` from
  `expo prebuild --platform android` (generated `android/` folder removed afterwards) on the same
  emulator, showing the Components destination that the docs live preview opens. Android draws the
  system font because the bundled Inter is a variable font without registered static weights.

The Mac store set in `apps/playground-apple/Store/macOS/Screenshots` was recaptured on December 4,
2026, from `649dff2db`, with the `pnpm playground:mac:app` Debug build on macOS 27.2.1 and Xcode 27.2.
Each scene launched the app with `-ApplePersistenceIgnoreState YES` and its `--destination` (plus
`--dark`), in a 1240 × 818 point window on the built-in 2× display. Light scenes also pass
`-NSRequiresAquaSystemAppearance YES`, so they stay light when macOS is in dark mode. The pointer was
parked on the menu bar before each launch, because moving it later doesn't clear a hover highlight.
After activation, `lsappinfo front` confirmed the app was in front, so the window rendered active.
`screencapture -o -l` then captured the window once two captures about 150 ms apart matched; a
focused text field blinks its caret, so captures a second apart rarely match.
`apps/docs/scripts/prepare-mac-release-screenshots.mjs` then cropped and exported the 1280 × 800 PNGs.
The capturing shell needs macOS Screen Recording permission, and nothing else may click on screen
during the run. The checksums and capture records in the
[v5 asset kit](../../../../../docs/assets/releases/v5.0.0/README.md) describe the earlier images and no
longer match these files; that export script also rewrites the kit's `native-captures.json`, so restore
it afterwards.
Native images reuse current simulator/emulator store captures; they do not establish device qualification.
All images use WebP quality 88, generated with the docs app's existing Sharp dependency. Refresh
them from these sources when the showcased compositions change. Do not recreate native controls
in HTML or generate illustrative replacements for product screenshots.

The root README and playground app READMEs reuse these same assets. Keep their captions aligned
with the capture platform and refresh the image in one place when the reference changes.
