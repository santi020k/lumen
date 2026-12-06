# Lumen ArkUI native playground

<!-- cspell:words DEVECO hvigorw ohpm -->

A native ArkTS consumer for `packages/arkui`, separate from the React Native
[HarmonyOS playground](../playground-harmony/README.md). It exercises every public ArkUI component,
including all 120 phone/tablet catalog examples, selection, editable fields, native overlays, charts,
media, AI surfaces, bundled fonts, and changes between system, light, and dark appearance.

This is verification infrastructure for a pilot adapter. A successful unsigned build establishes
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

The consumer displays the source revision and snapshot hash. Uncommitted input is included and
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

## Verify on a device

Open the prepared `consumer/` directory in DevEco Studio after the build succeeds. Configure
authorized local signing inside that ignored snapshot and run the `entry` module on an available
phone or tablet. Do not copy signing configuration back into the templates. A wearable emulator
does not qualify phone or tablet rendering.

Record observations in `device-verification.md` beside the run's `evidence.json`, including source
revision, snapshot hash, signed HAP hash, device model, OS version, display size, text scale,
assistive technology, screenshots, observed failures, and each scenario's result:

1. Switch between system, light, and dark appearance. Confirm all controls update together and the
   system choice follows an OS appearance change.
2. Activate text buttons, the icon button, and the card with touch and keyboard. Confirm the count
   changes once per activation; disabled actions and loading buttons must not increment it.
3. Enter and edit both text fields, then toggle errors and disabled state. Verify labels, entered
   values, supporting text, and errors remain readable and are announced usefully.
4. Change the checkbox, switch, and both identically labeled radio groups. Confirm independent
   selection, no activation of disabled options, and no duplicate screen-reader announcements.
5. Inspect line icons and wide brand artwork for scale, centering, tint, and contrast. Confirm icon
   buttons expose their action label and decorative artwork does not add an extra announcement.
6. Check progress ranges, loading descriptions, feedback, and skeleton semantics. Repeat at a
   narrow phone width, tablet width, large system text, and the platform's reduced-motion setting.

Keep the adapter labeled pilot until the native verification and publication requirements in
[HarmonyOS documentation](../../docs/harmonyos.md#native-arkui-adapter-pilot) are satisfied.

## Maintain the harness

Edit `harmony/` templates and the package source, then prepare a fresh snapshot. The library and
consumer build profiles are separate so the consumer checks the packaged HAR's public exports
instead of reaching into workspace source. `BuildEvidence.ets` is generated during preparation.

Preparation and toolchain-validation regression tests run without DevEco:

```sh
node --test apps/playground-arkui/scripts/*.test.mjs
```

Follow the repository's validation budget: these tests and native builds run at the push boundary
unless a narrower diagnostic run is explicitly requested.

## Shared catalog examples

Edit `registry/arkui-examples/*.json` and run `pnpm run generate:arkui-examples`. The generator
creates the native example components, the catalog selector and documentation/MCP snippets from
the same input. Do not edit generated `.ets` examples or the generated documentation API by hand.
The app provides one root theme and a picker for all four bundled fonts plus the system font.
EntryAbility publishes its typed context for the native ShareButton example.

The canonical examples use local SVG resources, deterministic chart/data fixtures and explicit
stateful host callbacks. Actions such as source opening and approvals visibly report their request
without pretending to authorize or execute an external operation. The font selector and component
selector remain available when switching examples.
