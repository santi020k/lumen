# HarmonyOS NEXT (preview)

<!-- cspell:words openharmony -->

Lumen's React Native adapter targets HarmonyOS NEXT through
[React Native for OpenHarmony](https://gitcode.com/OpenHarmony-RN/ohos_react_native) (RNOH).
Support is a **preview**: `@santi020k/lumen-react-native` needs React Native 0.86.2 or newer, and
RNOH's 0.86 line is still a release candidate. The latest stable RNOH line, 0.82, is below the
adapter's minimum peer. A native ArkTS and ArkUI adapter has started as a
[eighteen-component pilot](#native-arkui-adapter-pilot).

## Status

| Layer                              | State                            | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JavaScript bundle                  | Verified in CI                   | `pnpm run check:harmony-bundle` bundles the complete React Native playground for the `harmony` platform, and the React Native job in `.github/workflows/ci.yml` runs it on every pull request that changes the adapter, either playground or the workspace catalog. React, React Native, React Native SVG, Safe Area Context and the date picker each resolve to one copy, and those three libraries are redirected to their RNOH ports. |
| Hermes bytecode                    | Verified                         | `pnpm run playground:harmony:bundle` compiles the release `hermes_bundle.hbc` the host loads.                                                                                                                                                                                                                                                                                                                                            |
| Playground types and lint          | Verified                         | `tsc --noEmit` and ESLint pass for `apps/playground-harmony`, including the shared playground source.                                                                                                                                                                                                                                                                                                                                    |
| DevEco Studio native build         | Experimental SDK 24 build passed | An unsigned ARM64 HAP built with the precompiled RNOH HAR; the committed SDK 26 source-HAR target remains unverified. See the [compatibility probe](#sdk-24-compatibility-probe).                                                                                                                                                                                                                                                        |
| Device rendering and accessibility | Not yet verified                 | Needs a supported HarmonyOS NEXT phone emulator or device. The SDK 24 phone emulator was unavailable for the testing account's region, and no device was connected.                                                                                                                                                                                                                                                                      |

### SDK 24 compatibility probe

On December 3, 2026, an isolated project built with DevEco Studio 6.1.1.300, HarmonyOS SDK
6.1.1.125 (API 24), Node 24.21.0, and the bundled Java 21 runtime. Native harness sources came
from revision `123e8ee1554c2dbd7cf3cf982be37023bf0ba4a2`; the shared JavaScript packages were
rebuilt from the live workspace before bundling. This is local compatibility evidence, not an
exact-revision release qualification.

- The ArkUI HAR and a consuming app compiled all sixteen pilot components. The consuming app
  produced no ArkTS diagnostics and only the expected missing-signing-configuration warning.
- The React Native playground compiled ArkTS, linked its native libraries, and packaged an
  unsigned ARM64 HAP. Inspection verified the 5,065,404-byte Hermes bundle, native Inter font,
  theme font assets, and native libraries inside the HAP. The patched CLI's `tar` 8.0.4 extracted
  the real ArkUI HAR and rejected missing and corrupt archives.
- The React Native probe used `react_native_openharmony_release2.har`, its prebuilt CMake
  integration, application-local code generation, normalized module URLs, and an API 24 build
  profile. Those experimental substitutions are not the committed SDK 26/source-HAR setup.
- Upstream diagnostics remain: 62 ArkTS warnings and 18 resource collisions, plus notices about
  the vendor bytecode HAR without obfuscation and the unsigned package. Safe-area `px2vp` calls need runtime
  checks. The eight Hermes compiler warnings refer to runtime-provided globals.
- The precompiled HAR declares compiler 26.0.0.105, minimum API 12, and Ark bytecode 12.0.2.0.
  The generated Hermes bytecode is version 98. Successful compilation and packaging do not
  establish native engine/bytecode compatibility, startup, rendering, or accessibility.

Artifact SHA-256 values for the retained local evidence:

| Unsigned app            | SHA-256                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| ArkUI pilot consumer    | `e8e64d175383ed494808d78151802857abf92f6badb3e52b227e24bbab7e7467` |
| React Native playground | `7829d845e993d3a2ad622b34cb8140b7c503aac9016900005f2bee5062066504` |

The emulator CLI refused the API 24 phone image with "Currently, this capability is available
only in the Chinese mainland." Device Manager offered only wearable images for the testing
account. No phone emulator or device run was performed. Keep the SDK 24 fallback experimental;
the playground README documents the [normal toolchain and next device steps](../apps/playground-harmony/README.md#command-line-build-and-device-preparation).
These limits apply to HarmonyOS; the repository's [current release policy](native-release-runbook.md#current-release-policy)
continues to govern the other release checks.

## Versions

These are the versions the `harmony` catalog in `pnpm-workspace.yaml` pins. Upgrade them together and
rerun the checks above.

| Package                                                                                | Version                  | Note                                                      |
| -------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------- |
| `react-native`                                                                         | 0.86.3                   | Peer of RNOH 0.86.1                                       |
| `@react-native-oh/react-native-harmony`                                                | 0.86.1                   | Release candidate (`0.86-rc` tag)                         |
| `@react-native-oh/react-native-harmony-cli`                                            | 0.86.1                   | Provides `init-harmony` and `bundle-harmony`              |
| `react-native-svg` / `@react-native-ohos/react-native-svg`                             | 15.15.5 / 15.14.0-beta.4 | Port is tagged for RNOH 0.84                              |
| `react-native-safe-area-context` / `@react-native-ohos/react-native-safe-area-context` | 5.8.0 / 5.6.5            | Port is tagged for RNOH 0.84; only the playground uses it |
| `@react-native-community/datetimepicker` / `@react-native-ohos/datetimepicker`         | 9.1.0 / 9.0.0-beta.1     | Optional; port is tagged for RNOH 0.84                    |

No RNOH port is tagged for 0.86 yet. Expect the third-party ports to be the first place a native
build fails.

## Use Lumen in a HarmonyOS application

Start from a React Native 0.86.3 application, then add RNOH and Lumen:

```bash
pnpm add react-native@0.86.3 @react-native-oh/react-native-harmony@0.86.1
pnpm add -D @react-native-oh/react-native-harmony-cli@0.86.1
pnpm add @santi020k/lumen-react-native react-native-svg@15.15.5 @react-native-ohos/react-native-svg@15.14.0-beta.4
```

Date fields from `@santi020k/lumen-react-native/datetime` also need the picker and its port:

```bash
pnpm add @react-native-community/datetimepicker@9.1.0 @react-native-ohos/datetimepicker@9.0.0-beta.1
```

Generate the DevEco Studio project and the Metro configuration:

```bash
pnpm exec react-native init-harmony --bundle-name com.example.app --app-name ExampleApp
```

The generated `metro.config.js` wraps `createHarmonyMetroConfig`. It redirects `react-native` to RNOH
and each package with a `harmony.alias` field to its port, so application code and Lumen keep
importing `react-native-svg` and the date picker by their usual names. Then follow the CLI's
instructions to open `harmony/` in DevEco Studio, sign in, generate a signature, and run the `entry`
module.

## Platform behavior

RNOH reports `Platform.OS` as `harmony`. Lumen's platform branches compare against `ios`, `android`
and `web`, so HarmonyOS takes the shared path:

- Date and time fields render the picker inline instead of opening Android's modal dialog.
- Toasts use Lumen's own duration. Android's recommended accessibility timeout isn't queried.
- Error states rely on live regions instead of iOS's explicit announcement.
- Serif headings request the generic `serif` family.

## Run the playground

`apps/playground-harmony` hosts the React Native playground on HarmonyOS. It reuses
`apps/playground-react-native/src`, replaces `expo-status-bar` with React Native's status bar, and
adapts `expo-font` to Inter registered by the native host. Unsupported font requests use the shared
playground's system-font fallback. See its [README](../apps/playground-harmony/README.md) for setup.

```bash
pnpm run check:harmony-bundle       # JavaScript bundle check, no HarmonyOS tooling required
pnpm run playground:harmony:bundle  # release Hermes bundle into the DevEco project
pnpm run playground:harmony         # Metro server for debug builds
```

## Native ArkUI adapter (pilot)

[`packages/arkui`](../packages/arkui/README.md) is a HarmonyOS library module written in ArkTS. It
doesn't use React Native. The pilot covers `LumenTheme`, `LumenText`, `LumenSurface`,
`LumenButton`, `LumenTextField`, `LumenTextarea`, `LumenCard`, `LumenAlert`, `LumenBadge`,
`LumenDivider`, `LumenSkeleton`, `LumenSpinner`, `LumenCheckbox`, `LumenRadioGroup`, `LumenToggle`,
`LumenProgress`, `LumenIcon`, and `LumenIconButton`, plus every foundation token group.

The [native ArkUI playground](../apps/playground-arkui/README.md) is a separate consumer of this
library. It provides repeatable source preparation and an unsigned SDK 24 build; it does not use
React Native or establish a device pass. The earlier compatibility probe below does not validate
the new icon primitives or the current accessibility fixes.

| Layer                            | State                               | Evidence                                                                                                                                            |
| -------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tokens                           | Generated and verified              | `pnpm run check:platform-tokens` keeps `Tokens.generated.ts` in step with `tokens/lumen.tokens.json`.                                               |
| Theme values and style resolvers | Automated coverage                  | Package `test` and `typecheck` scripts plus repository-root linting cover the `.ts` color, size, and error-state decisions.                         |
| Registry and MCP catalog         | Automated coverage                  | `pnpm run check:native-contracts` requires each pilot symbol to be an exported struct. The MCP catalog lists the pilot as the `harmonyos` platform. |
| ArkUI components                 | Current native verification pending | The historical SDK 24 probe compiled sixteen components. The current eighteen-component consumer needs a fresh build and device run.                |

The package isn't published to ohpm, and its API can change. `registry/native-components.json`
marks the adapter `"maturity": "pilot"`, which lets it cover part of the catalog. The pilot
graduates when:

1. The module and repository consumer build from the final release revision with the documented SDK.
2. Device rendering, interaction, font scaling, light/dark, and accessibility results are recorded
   with that revision and the device/OS. Exercise enabled, disabled, loading, error, and selection
   states, including named and decorative icons. Compilation is not runtime evidence.
3. An authorized ohpm publisher and GitHub release workflow publish the verified HAR, followed by
   a clean consumer install of that immutable version. No publishing identity or workflow is
   configured yet; npm publication does not distribute the ArkUI library.
4. The declared supported catalog and shared font registration are complete. Icon and IconButton
   now have source implementations; the universal Tour and Mentions entries remain absent. The repository's
   graduated-adapter contract also requires every non-wearable shared component; completing only
   the universal tier does not satisfy it. Keep partial coverage explicitly marked as pilot.

## Graduating from preview

Two criteria are met:

- `pnpm run check:harmony-bundle` runs in CI with the React Native checks.
- The playground declares HarmonyOS NEXT 5.0 (API 12) as its minimum `compatibleSdkVersion`.
  The isolated SDK 24 probe establishes native build feasibility with the precompiled RNOH package.

Three remain:

1. RNOH publishes a stable 0.86 or newer line, and the svg and date-picker ports publish releases
   for it.
2. The committed SDK 26/source-HAR project builds and runs with its matching DevEco toolchain.
3. HarmonyOS NEXT rendering, interaction, and accessibility checks pass on a supported phone,
   with the tested source revision and OS recorded. Historical device matrices are not current
   release gates.
