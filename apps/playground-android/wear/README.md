# Lumen Wear playground

<!-- cspell:words Pandroid -->

A watch-sized explorer for the Lumen Wear package. The default overview combines a session
example with a component directory. It uses public Lumen components and the shared native theme.
This app is for local testing and captures only; it is not included in Google Play publishing.
The existing phone playground offers **Components → Wearables** for compact interactive previews
without installing a watch app. Use this native gallery to evaluate actual watch interactions.

## Explore

- Start or pause the local session from its progress ring. Advance a running session in five-minute
  steps and reset it. Reaching the goal stops the session; paused sessions cannot advance.
  This is an interaction demo; it does not run a timer or collect activity data.
- Open Action button to compare ready, loading, and disabled states. Loading blocks activation.
- Open Progress ring to inspect empty, partial, and complete values.
- Explore semantic statuses, tabular metrics, and selectable session rows.
- Try full-row actions, reminder toggles, and bounded five-minute adjustments in the three input examples.
- Cycle Lumen, Classic, Studio, Paper, Luminous, Voltage, Signal, Aura, and Dots themes in either appearance.
  The current example stays mounted when the theme changes.
- Use touch or the rotary input to scroll. Use the watch Back action or Back to overview to return
  to the directory.

The scrolling layout keeps its side insets on compact round displays, uses native font scaling,
and provides labeled actions of at least 48 dp. A TalkBack 16.0 pass on an API 37 Wear OS emulator
(454 px round) confirmed spoken names, roles and states, reading order, single activation, disabled
and loading behavior, and bounded one-step value adjustment. Toggling a switch speaks its new state
when the toggle supplies `onLabel` and `offLabel`, as both examples here do. A change to an action
row's label is still not spoken until focus returns to the row. Physical-watch TalkBack acceptance is
still not established, and phone previews do not provide that evidence.

## Local setup and captures

Follow the [Android playground setup](../README.md). This module consumes the matching
`lumen-compose-wear` artifact and the same BOM-managed Compose libraries as the other apps.

With the debug app installed, the existing capture route remains available:

```sh
adb shell am start -n com.santi020k.lumen.playground.wear/.WearMainActivity \
  --es component 'Action button' --es theme Studio --ez darkTheme true
```

The supported `component` values are `Theme`, `Action button`, `Progress ring`, `Status`, `Metric`,
`List row`, `Action row`, `Toggle`, and `Value stepper`. Omit it to open the overview. The `theme`
value is case insensitive; unknown values use Lumen. The default appearance is dark. The repository's
Android component capture script continues to select these fixtures.

The host owns navigation, rotary scrolling, lifecycle, ambient mode, haptics, and any real session
persistence. None of those policies is added by the component package.

## App interaction regression tests

The instrumentation suite launches `WearMainActivity` and exercises the installed playground.
It covers session start, pause, resume, completion and reset; loading and disabled actions;
all nine catalog routes and both Back paths; themes, appearance, rotary scrolling, controlled
inputs, numeric bounds, and activity recreation. It does not replace physical-watch TalkBack
acceptance or prove background process persistence.

With a Wear OS emulator running, from the repository root:

```sh
ANDROID_SERIAL=<wear-emulator-serial> ./packages/compose/gradlew -p apps/playground-android \
  :wear:connectedDebugAndroidTest --max-workers=2 \
  -Pandroid.testInstrumentationRunnerArguments.class=com.santi020k.lumen.playground.wear.WearGalleryInteractionTest
```

For retained screenshots, install the APKs produced above and invoke instrumentation directly.
Gradle normally uninstalls its test application, removing its external files afterward.

```sh
adb -s <wear-emulator-serial> install -r apps/playground-android/wear/build/outputs/apk/debug/wear-debug.apk
adb -s <wear-emulator-serial> install -r apps/playground-android/wear/build/outputs/apk/androidTest/debug/wear-debug-androidTest.apk
adb -s <wear-emulator-serial> shell am instrument -w -r \
  -e class com.santi020k.lumen.playground.wear.WearGalleryInteractionTest \
  -e captureScreenshots true \
  com.santi020k.lumen.playground.wear.test/androidx.test.runner.AndroidJUnitRunner
adb -s <wear-emulator-serial> pull \
  /sdcard/Android/data/com.santi020k.lumen.playground.wear/files/wear-v6-interactions \
  /tmp/lumen-wear-interactions
```

Screenshots are temporary local verification evidence and are not tracked. Repeat the suite at an
enlarged system font scale to check that controls remain reachable, restoring the scale afterward.

Session and appearance state survive navigation and activity recreation. An example's local input
survives appearance changes and recreation while that example is open; reopening an example starts
its demonstration again.
