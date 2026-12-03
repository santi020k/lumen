# Lumen Wear playground

A watch-sized explorer for the Lumen 6 Wear package. The default overview combines a session
example with a component directory. It uses public Lumen components and the shared native theme.

## Explore

- Start or pause the local session from its progress ring. Advance a running session in five-minute
  steps and reset it. Reaching the goal stops the session; paused sessions cannot advance.
  This is an interaction demo; it does not run a timer or collect activity data.
- Open Action button to compare ready, loading, and disabled states. Loading blocks activation.
- Open Progress ring to inspect empty, partial, and complete values.
- Explore semantic statuses, tabular metrics, and selectable session rows.
- Cycle Lumen, Classic, Studio, Paper, Luminous, Voltage, and Signal themes in either appearance.
  The current example stays mounted when the theme changes.
- Use touch or the rotary input to scroll. Use the watch Back action or Back to overview to return
  to the directory.

The scrolling layout keeps its side insets on compact round displays, uses native font scaling,
and provides labeled actions of at least 48 dp. TalkBack and physical-watch acceptance remain part
of the native release qualification.

## Local setup and captures

Follow the [Android playground setup](../README.md). This module consumes the matching
`lumen-compose-wear` artifact and the same BOM-managed Compose libraries as the other apps.

With the debug app installed, the existing capture route remains available:

```sh
adb shell am start -n com.santi020k.lumen.playground.wear/.WearMainActivity \
  --es component 'Action button' --es theme Studio --ez darkTheme true
```

The supported `component` values are `Theme`, `Action button`, `Progress ring`, `Status`, `Metric`,
and `List row`. Omit it to open the overview. The `theme` value is case insensitive; unknown values
use Lumen. The default appearance is dark. The repository's Android component capture script
continues to select these fixtures.

The host owns navigation, rotary scrolling, lifecycle, ambient mode, haptics, and any real session
persistence. None of those policies is added by the component package.
