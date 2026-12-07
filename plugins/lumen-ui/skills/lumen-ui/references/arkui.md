# HarmonyOS ArkUI Pilot

Use this reference for native ArkTS/ArkUI. For React Native on HarmonyOS NEXT, use
[React Native](react-native.md); these adapters have different contracts and installation paths.

`@santi020k/lumen-arkui` has source implementations for the full phone/tablet native catalog.
It is a pilot published to ohpm without a stability guarantee; wearable components are outside its
scope. Source coverage and publication do not establish native runtime qualification.
Use `lumen_get_setup` with `target: "harmonyos"` and native component lookup with
`platform: "harmonyos"`. Read the selected component's usage contract and `supportedPlatforms`.

For an explicitly selected pilot, run `ohpm install @santi020k/lumen-arkui` from the consuming
module's directory. The minimum is HarmonyOS NEXT 5.0 (API 12), and npm does not distribute ArkUI.
To build against a pinned Lumen checkout instead, add the source module to the consumer's
`oh-package.json5` as a `file:` dependency, then run `ohpm install`, and keep that revision
reproducible. Follow the
[ArkUI package README](https://github.com/santi020k/lumen/blob/main/packages/arkui/README.md)
for the module layout and installed version's exports.

Render one `LumenTheme` inside the entry component's built-in root container. Its palette is
application-wide through AppStorage; a second theme replaces it rather than scoping a subtree.
`colorScheme` and `fontFamily` react to changes; `lightColors` and `darkColors` are read when the
theme appears. Use the exported semantic token groups and actual ArkTS props. Named theme presets
are not exported. Do not translate React, Swift, CSS, or DOM APIs into ArkUI.

`LumenTheme` defaults to bundled Inter. Its `fontFamily` accepts `LumenFontFamily.Inter`, `.Manrope`,
`.BricolageGrotesque`, `.Montserrat`, or `.System`; custom family strings must already be registered
by the host. Bundled-font registration failure falls back to the system font and calls
`onFontRegistrationError`. Keep the packaged font resources and notices; platform dialogs and
Hyperlink retain their native typography.

Use `LumenIcon` with a verified `LumenIconName`, `iconSize`, and `label`; a native `Resource` supplied
through `source` retains its own artwork. `LumenIconButton` requires a nonblank `label` and exposes
`controlSize`, `isDisabled`, `loading`, and `onPress`. Retrieve the usage contract rather than
copying web or other native prop names. Public contracts and matching consumer examples live in
the [ArkUI contracts guide](https://github.com/santi020k/lumen/blob/main/packages/arkui/docs/contracts.md)
and `registry/arkui-examples/` at the selected source revision.

Compile the consuming `.ets` source with its DevEco SDK and test the requested screen on a
compatible HarmonyOS target. TypeScript resolver tests do not compile ArkTS components.
Use the native ArkUI playground to compile the packaged HAR and canonical consumer examples,
retaining the tested source revision. Device rendering and accessibility remain unverified.
Check font scaling, semantic labels, focus/touch behavior, loading, and error states
on the target when available; report unavailable device evidence explicitly.
