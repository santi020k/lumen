# Lumen Playground for HarmonyOS

<!-- cspell:words DEVECO fonttools FONTTOOLS hvigorw ohpm openharmony ohpmrc -->

**Experimental · development paused.** These instructions preserve the existing project for
future testing. No build, device check or store submission is due for a Lumen release.
See the [HarmonyOS policy](../../docs/harmonyos.md).

An offline, native ArkTS app for `packages/arkui`, separate from the React Native
[HarmonyOS playground](../playground-harmony/README.md). It exercises every public ArkUI component,
with 131 selectable examples and the app-wide theme, selection, editable fields, native overlays, charts,
media, AI surfaces, bundled fonts, and changes between system, light, and dark appearance.

The app opens on a Home page: a **Lumen** hero over an accent dot field you can tap, the 7.2 mark,
**Studios** cards with live previews, a curated **New in 7.2** list, and favorite and recent
shortcuts. Each studio is its own page with a back button. The system back gesture works too.

- **Dots**: DotField density, tone and calm area, DotStatus pattern and state, DotShape and
  DotSurface.
- **Motion**: a token-timed entrance at calm, standard or expressive intensity, and dot replays.
- **Photos**: ImageComparison views, fit and aspect ratio.
- **Data**: a Gauge driven by a slider, and a LineChart that takes new readings.
- **Appearance**: Default or Dots theme, color scheme, font, theme preview and accessibility notes.
- **Catalog**: browse by category or search by component name. Star an example to save it. Expand the
  source to read and copy the exact ArkTS used in the demo.
- **Settings**: system language, English, Spanish or Simplified Chinese, reduced motion, local
  shortcuts and links to documentation, support and privacy.

Photo adjustment editing ships only in SwiftUI and Compose, so the Photos page says so. HarmonyOS
API 12 has no reduced-motion query, so motion starts reduced and the setting turns it on.
The shell uses HarmonyOS string resources. Component names and sample code stay in English.
Debug builds also expose the English device checklist and the snapshot details. Language,
favorites and recent items persist across launches. Theme and motion start from defaults.
The Button page has a live editor for its label, intent, size, disabled state and loading state.
Search accepts English API names and Chinese labels from `resources/rawfile/catalog-zh.json`.
Run `pnpm run generate:native-playground-catalogs` to refresh shared categories.

See the [AppGallery review checklist and listing drafts](Store/README.md) for store preparation.
The ArkUI adapter remains a pilot. A successful unsigned build establishes
compilation only. Rendering, keyboard interaction, touch targets, and screen-reader behavior still
need a supported HarmonyOS NEXT phone or tablet. See [HarmonyOS status](../../docs/harmonyos.md).

## Prepare a source snapshot

From the repository root:

```sh
node apps/playground-arkui/scripts/prepare-native.mjs
```

Preparation requires Git and the repository-supported Node version, but no HarmonyOS SDK. It creates
a new ignored `apps/playground-arkui/.native-build/run-*/` directory without replacing earlier runs:

| Path            | Purpose                                                                        |
| --------------- | ------------------------------------------------------------------------------ |
| `source/`       | Exact package, consumer-template, and script inputs used for the snapshot      |
| `library/`      | Standalone DevEco project that builds the ArkUI HAR                            |
| `consumer/`     | DevEco application that consumes the built HAR                                 |
| `evidence.json` | Git revision, dirty-tree indicator, input hashes, SDK target, and build status |

The debug consumer displays the source revision and snapshot hash. Uncommitted input is included and
clearly marked; a dirty snapshot does not qualify an exact-commit release. Build from a clean final
revision for release evidence. Generated build state, dependencies, and local signing material are
excluded from source snapshots. Do not place credentials in the tracked `harmony/` templates.

## Build the HAR and unsigned application

The harness targets HarmonyOS **6.1.1 / API 24**, following the previously successful SDK 24
compilation probe. Its minimum compatibility remains **HarmonyOS NEXT 5.0 / API 12**. This does not
change the separate RNOH playground's SDK 26 requirement.

Select a Node version allowed by the repository's root `package.json`. Configure the installed
DevEco Studio location and run:

```sh
export LUMEN_DEVECO_CONTENTS='<DevEco Studio Contents directory>'
node apps/playground-arkui/scripts/build-native.mjs
```

The script uses Studio's `sdk`, `tools/ohpm/bin/ohpm`, `tools/hvigor/bin/hvigorw`, and bundled
`jbr/Contents/Home`. For Command Line Tools or another layout, set `DEVECO_SDK_HOME`, `JAVA_HOME`,
`LUMEN_OHPM`, and `LUMEN_HVIGORW` explicitly. The SDK root must contain `default/sdk-pkg.json` for
API 24. Missing tools or a mismatched SDK stop the command before preparation or package fetching.

Each build creates a fresh snapshot, installs its native dependencies with `ohpm`, builds the HAR,
then copies that HAR into the consumer and builds an unsigned HAP. Hvigor bootstraps its own native
plugins through `hvigor.dependency.useNpm`; the workspace continues to use pnpm. No account sign-in,
signing, device installation, or publication occurs.

On success, `artifacts/` contains `lumen_arkui.har` and `entry-default-unsigned.hap`. The evidence
manifest records artifact sizes and SHA-256 values, SDK version, commands, and stage outcomes.
Numbered logs preserve compiler output, including warnings; inspect them before accepting the
build. A failed build leaves its evidence and logs available with `status: "failed"`. Compilation
never changes `deviceVerification: "not-performed"`.

The build uses the retained SDK 24 probe's two-project structure. Each revision requires its own
source snapshot and compiler evidence; earlier probes do not validate later changes.

## Preview Dots in DevEco Studio

On macOS, the HarmonyOS 6.1.1 (API 24) Previewer can show garbled text with variable fonts
and make colors look too saturated. Run this command from the repository root to prepare a local preview.

```sh
pnpm run playground:arkui:preview
```

The command uses fontTools from the local uv cache in offline mode. To use an existing Python
environment with fontTools, set `LUMEN_FONTTOOLS_PYTHON` to its Python executable.

Open the printed `consumer/` directory in DevEco Studio, let it sync, then open
`entry/src/main/ets/pages/Index.ets` in Previewer. Open **Appearance**, choose **Dots** and switch
between **Light**, **Dark** and **System**. The library is a local module in this project.

Each run creates a new `.native-build/preview-*/` directory. Its copy of the library uses
static instances of the bundled fonts at their default weights. On macOS, it also converts
the built-in sRGB palettes to Display P3 for the Previewer. Runtime color values and SVG
assets keep their original colors. The original font files and
tokens stay unchanged in the source snapshot and in device builds.

The on-screen snapshot label and `evidence.json` identify the preview. Release checks reject
preview evidence. Check variable font weights and final colors on a device using the normal build.

## Verify on a device

Open the prepared `consumer/` directory in DevEco Studio after the build succeeds. Configure
authorized local signing inside that ignored snapshot and run the `entry` module on an available
phone or tablet. Do not copy signing configuration back into the templates. A wearable emulator
does not qualify phone or tablet rendering.

Record observations in `device-verification.md` beside the run's `evidence.json`, including source
revision, snapshot hash, signed HAP hash, device model, OS version, display size, text scale,
assistive technology, screenshots, observed failures, and each scenario's result:

1. On the Appearance page, switch between system, light, and dark appearance in both the Default
   and Dots themes. Confirm all controls update together, the page stays open, and the system
   choice follows an OS appearance change. In the theme preview, the default skeleton is dotted
   only in Dots and the solid one stays solid.
2. In a debug build, open Settings, then Verification, for scenarios 2 to 4 and 6. Activate text buttons, the icon
   button, and the card with touch and keyboard. Confirm the count
   changes once per activation; disabled actions and loading buttons must not increment it.
3. Enter and edit both text fields, then toggle errors and disabled state. Verify labels, entered
   values, supporting text, and errors remain readable and are announced usefully.
4. Change the checkbox, switch, and both identically labeled radio groups. Confirm independent
   selection, no activation of disabled options, and no duplicate screen-reader announcements.
5. Inspect line icons and wide brand artwork for scale, centering, tint, and contrast. Confirm icon
   buttons expose their action label and decorative artwork does not add an extra announcement.
6. Check progress ranges, loading descriptions, feedback, and skeleton semantics. Repeat at a
   narrow phone width, tablet width, large system text, and the platform's reduced-motion setting.
7. Walk Home, each studio, the catalog search and a component page in all three languages. Use
   the on-screen and system back actions. Star a component and confirm it appears under
   favorites. Turn Reduce motion off and on and confirm the hero, dots and entrance follow it.

Keep the adapter labeled pilot until the native verification and publication requirements in
[HarmonyOS documentation](../../docs/harmonyos.md#native-arkui-adapter-pilot) are satisfied.

## Release a pilot HAR

The [manual workflow](../../.github/workflows/publish-arkui.yml) covers an initial major release
on its protected umbrella tag, such as `v7.0.0`. It checks the tag against the checkout, the
approved release contract and the history of `main`. The Lumen 7 contract was approved for the tagged source.
Runner licensing, provisioning, the Lumen 7 build, physical phone review and delivery are pending.
The [public registry](https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui) returned 6.0.0 on
December 20, 2026. The 1,789,117-byte download matched its published SHA-512 integrity value.

### Provisioning

1. Confirm licensing for the SDK and CI use. Restrict both ephemeral runner groups to this workflow
   at the protected release tag. Keep pull requests and unrelated workflows off these runners.
   Configure `arkui-sdk` and `arkui-ohpm` as protected environments limited to release tags.
   Require independent reviewers on `arkui-ohpm` and prohibit self-review.
   Reserve `ARKUI_REVIEWED_REPORT_SHA256` for the `arkui-ohpm` environment. Keep the reviewer
   in control of that variable and leave it unset at repository and organization level.
2. Provision the `lumen-arkui-sdk` group with the documented SDK 24 toolchain and no publisher or
   signing credentials. Both groups need Git, Bash, tar, a supported Node version and an absolute
   `LUMEN_OHPM` path. Use a fresh home directory and clean workspace for each job.
3. The isolated `lumen-arkui-publisher` group needs an authorized, noninteractive
   [ohpm publisher](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/ide-ohpm-publish/)
   for the [public registry](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/ide-ohpmrc/).
   Provision its publisher configuration outside the checkout only for the protected publication
   job. Mount reviewed evidence read-only at `LUMEN_ARKUI_DEVICE_EVIDENCE`. Keep keys, signed
   apps and phone captures off GitHub. Only after provisioning set the repository variable
   `ARKUI_SDK_LICENSED` to `true`.

### Dispatch and review

Run **Verify or publish the ArkUI pilot** from the approved release tag. Leave `publish` off
for a build alone. To request delivery, enable it when starting a new run and keep the publication
job waiting for approval. Review that run's diagnostics and download its artifact within 30 days.
Use the unsigned HAP from the artifact for authorized local signing. Verify its SHA-256 before
signing. Run the device checklist above on a physical phone and confirm that the displayed
revision and snapshot match the job summary. Discard evidence after any build change.

Under `$LUMEN_ARKUI_DEVICE_EVIDENCE/<harSha256>/`, retain the signed HAP, the observations in
`device-verification.md` and light and dark screenshots. Create `device-verification.json`
beside them with the four identity fields from the candidate summary and the following fields.
Fill in the actual results and SHA-256 digests of all four files. Record `passed` only after
observing a successful scenario. A missing or failed scenario blocks publication.

```json
{
  "sourceRevision": "",
  "snapshotSha256": "",
  "harSha256": "",
  "unsignedHapSha256": "",
  "deviceType": "physical-phone",
  "reviewer": "",
  "model": "",
  "osVersion": "",
  "displaySize": "",
  "screenReader": "",
  "results": {
    "rendering": "",
    "touch": "",
    "keyboard": "",
    "screenReader": "",
    "largeText": "",
    "lightDarkSystem": "",
    "reducedMotion": "",
    "controlStates": ""
  },
  "files": {
    "entry-signed.hap": "",
    "device-verification.md": "",
    "light.png": "",
    "dark.png": ""
  }
}
```

An independent reviewer verifies the phone observations, captures, HAP signature and origin
against the candidate. The reviewer computes the SHA-256 of the exact reviewed JSON bytes and
sets `ARKUI_REVIEWED_REPORT_SHA256` to that lowercase hexadecimal digest in the protected
`arkui-ohpm` environment before approving the pending job. Keep that value independent of
the mounted files. Recompute it after reviewing any changes.

Publication downloads the original artifact by ID and checks the source, HAR and HAP hashes.
It requires the approved report digest, checks all recorded file hashes and results, and rejects
the unsigned HAP passed off as the signed app. Signature validity and physical phone observations
remain the reviewer's responsibility. A matching public version skips submission. A different
digest stops the job. The final job compares the registry metadata and the downloaded public
HAR's SHA-512 with the original build, then installs the exact version anonymously in a clean
consumer. If registry review delays availability, rerun only the failed verification job after
it resolves.

## Maintain the harness

Edit `harmony/` templates and the package source, then prepare a fresh snapshot. The library and
consumer build profiles are separate so the consumer checks the packaged HAR's public exports
instead of reaching into workspace source. `BuildEvidence.ets` is generated during preparation.

The preparation, preview and toolchain tests run without DevEco or Python.

```sh
node --test apps/playground-arkui/scripts/*.test.mjs
```

Follow the repository's validation budget: these tests and native builds run at the push boundary
unless a narrower diagnostic run is explicitly requested.

## Shared catalog examples

Edit `registry/arkui-examples/*.json` and run `pnpm run generate:arkui-examples`. The generator
creates the native example components, catalog and documentation/MCP snippets from
the same input. Do not edit generated `.ets` examples or the generated documentation API by hand.
The app provides one root theme and a picker for all five bundled fonts plus the system font.
A Theme choice switches between the default palette and `LumenNamedThemes.Dots`. `LumenTheme` reads
`namedTheme` once, so each choice mounts its own `LumenTheme`. It sits beside the navigation stack
rather than wrapping it, so a switch keeps the open pages and their state. Dots sets Geist, so the
font picker is disabled while it is selected. Catalog search and component pages reuse the
generated `arkuiCatalogOptions` and `ArkUICatalog`, opened at the chosen example. The shell lives in
`entry/src/main/ets/playground/`; `playground-shell.test.mjs` checks its copy, routes, storage keys
and catalog links.
EntryAbility publishes its typed context for the native ShareButton example.

The canonical examples use local SVG resources, deterministic chart/data fixtures and explicit
stateful host callbacks. Actions such as source opening and approvals visibly report their request
without pretending to authorize or execute an external operation. The snapshot script bundles the English example files under
`rawfile/examples` so the source panel works offline.
