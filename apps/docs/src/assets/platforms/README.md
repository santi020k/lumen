# Homepage platform previews

[Documentation app](../../../README.md) · [Web preview](../../../../../README.md#one-system-your-framework) · [Native previews](../../../../../README.md#try-it-on-native)

## Capture sources

These WebP images show real Lumen interfaces. Keep each capture at its original aspect ratio;
the homepage displays the complete image without a cover crop or a fading overlay.

- `web.webp`: the homepage `HomeWorkbench` canvas, captured in the Lumen light theme at a
  1440 px viewport. Only the canvas bounds are captured (1184 × 744 px).
- `react-native.webp`: the local Expo browser preview at
  `/native-previews/react-native-live/index.html?destination=examples&pattern=profile`, captured
  at 390 × 844 px. The caption explicitly identifies this as a browser preview.
- `apple.webp`: `apps/playground-apple/Store/Screenshots/iphone-02-examples-light.png`, resized to
  792 px wide.
- `android.webp`: `apps/playground-android/Store/Screenshots/phone-02-examples-light.png`, resized
  to 720 px wide.

## Provenance and refresh

The web screenshot was refreshed for Lumen 6 on December 1, 2026, from the docs dev server with
the Astro dev toolbar hidden. The React Native and native screenshots were refreshed for the local
v5 candidate on November 6, 2026; their source revisions and capture environments are recorded in
the [v5 asset kit](../../../../../docs/assets/releases/v5.0.0/README.md).
Native images reuse current simulator/emulator store captures; they do not establish device qualification.
All images use WebP quality 88, generated with the docs app's existing Sharp dependency. Refresh
them from these sources when the showcased compositions change. Do not recreate native controls
in HTML or generate illustrative replacements for product screenshots.

The root README and playground app READMEs reuse these same assets. Keep their captions aligned
with the capture platform and refresh the image in one place when the reference changes.
