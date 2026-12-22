<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Wear OS</h1>

<p align="center">At-a-glance actions · Progress · Round-screen presentation</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/compose/wear"><img src="https://img.shields.io/badge/platform-Wear%20OS-0369a0?style=flat-square" alt="Wear OS package"></a>
  <a href="https://central.sonatype.com/artifact/com.santi020k/lumen-compose-wear"><img src="https://img.shields.io/maven-central/v/com.santi020k/lumen-compose-wear?style=flat-square&amp;color=0369a0" alt="lumen-compose-wear version on Maven Central"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/wearables">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/compose/wear">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `Lumen UI for Wear OS`

**On this page:** [Install](#install) · [Usage](#usage) · [Resources](#resources)

> The Wear theme, tone, and wearable components have Supported API status in Lumen 6. This describes
> API maturity, not publication or physical-device verification; emulator captures do not establish
> a hardware pass.

## Install

Wear OS requires Android API 30 or newer. Lumen 7 requires
[compile SDK 37.1 or newer](https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md#jetpack-compose).
Enable `google()` and `mavenCentral()` in
`settings.gradle.kts`. Add the dependency to your watch module's `build.gradle.kts` alongside
your existing Wear Compose libraries.

The example targets Lumen 7. Until it appears on [Maven Central](https://central.sonatype.com/artifact/com.santi020k/lumen-compose-wear),
use version `6.1.0` for the Wear dependency and skip the separate icon artifact.

```kotlin
dependencies {
    implementation("com.santi020k:lumen-compose-wear:7.0.0")
}
```

Wear includes the Compose foundation. Sync Gradle and try the [first screen](#usage).
In Lumen 7, add the following line inside `dependencies` only if you use the icon catalog.

```kotlin
implementation("com.santi020k:lumen-compose-icons:7.0.0")
```

Add `lumen-compose-fonts` only for bundled theme fonts. Wear supports apps using either Wear
Compose Material 2.5 or Wear Material 3.

See the [watch and wearables guide](https://lumen.santi020k.com/docs/wearables) for complete screens,
component references, platform requirements, and the boundary between Lumen presentation and watch
lifecycle behavior.

## What changes in Lumen 6

Wear now uses the shared theme scope, including named-theme typography and component shapes. Metrics use opaque tonal surfaces and tabular values; rows retain a minimum
48 dp target. Status labels keep text readable without depending on color alone. The default
remains dark, while `darkTheme = false` and `theme = LumenNamedThemes.Studio` opt into other looks.
Explicit `values` still take precedence over a named theme's palette.

Round actions add `loading` and a caller-localized `loadingLabel`. Busy actions keep their tone,
show a spinner, and block repeat activation. Explicitly disabled actions use neutral opaque colors,
even while loading. Each tone chooses readable action content, including custom palettes. Lumen
text, icons, and Material text inherit this content color through the shared control scope. Explicit
text tones and icon tints remain authoritative. A supplied action name owns the accessibility label,
so its decorative content does not repeat it.

Progress values normalize invalid or negative input and clamp to the maximum. A ring smaller than
its stroke skips drawing instead of passing negative geometry to Canvas; its accessible range is
still available. Metric and status text follow the shared typography and font scaling.

Recompile Wear consumers for v6: the theme and action signatures gain defaulted parameters.
Existing named-argument calls with trailing content lambdas continue to work. Calls that pass the
content lambda positionally should use `content = ...` or a trailing lambda.

## Usage

```kotlin
import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenWearActionButton
import com.santi020k.lumen.LumenWearProgressRing
import com.santi020k.lumen.LumenWearTheme
import com.santi020k.lumen.LumenWearTone

@Composable
fun SessionScreen(elapsed: Float, threshold: Float, saving: Boolean, startSession: () -> Unit) {
    LumenWearTheme {
        LumenWearProgressRing(value = elapsed, maximum = threshold, tone = LumenWearTone.Accent) {
            LumenWearActionButton(
                accessibilityLabel = "Start session",
                loading = saving,
                loadingLabel = "Saving session",
                onClick = startSession
            ) {
                LumenText("Start")
            }
        }
    }
}
```

Use the same time unit for `elapsed` and `threshold` and localize the labels in your app.
With the optional icon artifact you can replace `LumenText("Start")` with
`LumenIcon(LumenIcons.Play, contentDescription = null)` from `com.santi020k.lumen`.

`LumenWearTheme` defaults to `darkTheme = true`; it does not follow system appearance automatically.
Pass `darkTheme = false` for light appearance, `theme = LumenNamedThemes.Studio` for a named theme,
or `values = LumenThemeValues(...)` for explicit semantic values. Explicit `values` take precedence
over the palette selected by `theme` and `darkTheme`.

The provider delegates to `LumenThemeScope`, which installs `LocalLumenTheme` and maps colors,
typography, and shapes into `androidx.compose.material3.MaterialTheme`, including named-theme
typography where defined. Themes draw the system font; pass `theme.withBundledFont()` from
`lumen-compose-fonts` to draw a theme's bundled family. The application's separate Wear
Material provider, navigation, and system chrome remain application-owned.

The supported tier includes:

- Supported: `LumenWearTheme`, `LumenWearTone`, `LumenWearActionButton`,
  `LumenWearProgressRing`, `LumenWearStatus`, `LumenWearMetric`, `LumenWearListRow`,
  `LumenWearActionRow`, `LumenWearToggle`, and `LumenWearValueStepper`.

### In-app controls

Use `LumenWearActionRow` for a labeled action with optional detail and a decorative leading slot.
Use `LumenWearToggle` for a controlled boolean setting. Both rows wrap their text and provide one
target at least 48 dp tall; disabled controls remain discoverable and do not request changes.
Pass localized `onLabel` and `offLabel` to a toggle so TalkBack announces each change while the row
keeps focus. Without them, TalkBack reads its own on/off wording on focus but says nothing when the
switch changes.

```kotlin
LumenWearActionRow(
    label = "Resume session",
    detail = "Ten minutes remaining",
    onClick = ::resumeSession
)
LumenWearToggle(
    label = "Reminders",
    checked = reminders,
    onCheckedChange = { reminders = it },
    onLabel = stringResource(R.string.state_on),
    offLabel = stringResource(R.string.state_off)
)
LumenWearValueStepper(
    label = "Focus duration",
    value = minutes,
    onValueChange = { minutes = it },
    valueRange = 5..30,
    step = 5,
    formatValue = { "$it min" }
)
```

`LumenWearValueStepper` adjusts an integer; it is separate from the workflow `LumenStepper`.
The host owns state, units, persistence, and localization through `label`, `formatValue`,
`decrementLabel`, and `incrementLabel`. The component orders reversed range endpoints, clamps
the displayed value, treats a nonpositive step as one, and clamps an adjustment to either bound.
Resolving invalid input never calls `onValueChange`. A single-value range disables both actions.
Integer adjustment is safe across the full `Int` range. Accessibility exposes the formatted named
value and a normalized progress position. Each forward/back request changes one configured step,
including when the platform chooses its own progress delta; named increment/decrement actions
also preserve exact integer steps. The normalized range avoids losing available adjustments when
large integer endpoints round to the same platform floating-point value. Both adjustment buttons
also expose the formatted value as their state, so TalkBack announces the result while a button
keeps focus.

No control starts a timer, schedules a reminder, connects to a phone, or requests a permission.

The host application owns round-screen navigation, rotary input, haptics, tiles, complications,
ambient presentation, data synchronization, background work, and domain behavior. Use Lumen for
semantic presentation, not for watch lifecycle or health and safety policy.

## Validation and playground

The reviewed ABI inventory lives in `api/wear.api`, and the Supported and Internal
decisions live in `registry/wear-api-classification.json` at the repository root. Run
`./gradlew apiCheck` from the parent `packages/compose` directory to check both artifacts, then run
`pnpm run check:wear-api-classification` from the repository root.

The Wear artifact also has device-side accessibility contract tests for the Supported theme,
action, progress, status, and in-app control surface.
`./gradlew :wear:assembleDebugAndroidTest` compiles that suite;
`./gradlew :wear:connectedDebugAndroidTest` runs it against a connected Wear OS target. Automated
checks complement, but do not replace, TalkBack and round-screen validation on physical hardware.

The [Wear playground](../../../apps/playground-android/wear/README.md) opens a browsable catalog
with a local session example: start/pause, manually advance progress, and reset. Focused pages
show action loading/disabled states, progress boundaries, status tones, metrics, and selectable
rows. Seven named/default theme choices and light/dark controls are available on every page.
Changing appearance retains the current example's state. Existing `component` intent extras still
open focused capture fixtures; `theme` and `darkTheme` extras now set the initial appearance. With
that debug application installed on a Wear emulator, run
`apps/playground-android/scripts/capture-component-screenshots.sh` from the repository root. The
script detects the wearable target and captures theme, action, progress, status, metric, list-row,
action-row, toggle, and value-stepper states separately beneath
`apps/playground-android/build/screenshots/wear`. The new control examples update local state so
actions, toggles, and bounded numeric adjustments can be exercised on the watch.

## Resources

| Guide                                                                                                           | What you will find                                         |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [Compose installation](https://github.com/santi020k/lumen/blob/main/packages/compose/README.md)                 | Maven coordinates and application theme setup.             |
| [Native device evidence history](https://github.com/santi020k/lumen/blob/main/docs/native-device-validation.md) | Historical device observations; not current release gates. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                                    | Setup, checks, and contribution workflow.                  |
| [Release history](https://github.com/santi020k/lumen/releases)                                                  | Published releases and version notes.                      |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.
