# Wear OS Setup

Use the separate Maven artifact `com.santi020k:lumen-compose-wear:<version>` in the Wear module.
Verify that the chosen version is published and keep it aligned with the Lumen Compose foundation.
Do not add the Wear artifact to a phone-only module. Follow the installed artifact's Android and
Wear Compose compatibility requirements; the current baseline is Wear OS API 30.

Use `lumen_get_setup` with `target: "wearos"`. Native component lookup uses
`platform: "compose"`; select contracts whose artifact is `lumen-compose-wear` and check
`supportedPlatforms`. Wear has a focused theme, tone, action, progress, status, metric, and list-row
tier, not every phone/tablet control. Wrap wearable content in `LumenWearTheme` inside the
application's chosen Wear Material theme; preserve that Material version.

Select appearance from the installed catalog's `availableThemes`. Lumen 6's shared theme scope
supports bundled Inter and named-theme typography through `LumenWearTheme(theme =
LumenNamedThemes.Studio)`. Pass `darkTheme = false` for light appearance; explicit `values`
override the named theme's palette. Verify that the installed Wear API exposes `theme` before
applying this to an older consumer, and retrieve the selected theme's exact symbol and imports.

Keep navigation, rotary input, haptics, tiles, complications, data synchronization, lifecycle,
and background behavior in the host application. Use only the selected wearable contract's icon
parameters; do not infer that phone icon APIs are re-exported from the Wear artifact.
See the [Wear package README](https://github.com/santi020k/lumen/blob/main/packages/compose/wear/README.md)
for exact imports and composition.

Compile and test the Wear module with the consumer's Gradle tasks. Verify round-screen clipping,
enlarged text, target sizes, TalkBack, and the changed touch/rotary interactions on a watch emulator
or device. Phone emulator checks do not verify Wear behavior; compilation alone does not establish
physical-watch evidence. `lumen_validate` does not validate Kotlin.
