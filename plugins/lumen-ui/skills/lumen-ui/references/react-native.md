# React Native and Expo Setup

Install the package in the existing application:

```bash
pnpm add @santi020k/lumen-react-native react-native-svg
```

Mount one provider near the application root:

```tsx
import { LumenButton, LumenProvider, LumenSurface, LumenText } from '@santi020k/lumen-react-native'

export function App() {
  return (
    <LumenProvider scheme="system">
      <LumenSurface>
        <LumenText variant="title">Welcome</LumenText>
        <LumenButton onPress={() => {}}>Continue</LumenButton>
      </LumenSurface>
    </LumenProvider>
  )
}
```

React and React Native are application-provided peers. Do not import web styles or mount the Astro
runtime. Keep navigation and state in the host app. Verify public component props against the
installed package before generating code. Root icons and component icon props take a graphic
component: import each icon the app draws from `@santi020k/lumen-react-native/icons/<name>`, such
as `LumenSearchIconGraphic` from `/icons/search`, or pass an application graphic with the
documented `color`, `size`, and `strokeWidth` contract. Import `LumenIcon` with a `name` from
`@santi020k/lumen-react-native/icons` only when icons are chosen at runtime; Metro bundles the
whole catalog wherever that entry is imported.

Use `lumen_get_setup` with `target: "react-native"` and native component lookup with
`platform: "react-native"`. Confirm React, React Native, and SVG peer ranges for the installed
version. When using date or time fields from `/datetime`, add the optional picker with
`pnpm add @react-native-community/datetimepicker@^9.1.0`. The phone field, flags and country helpers
use the `/phone` entry.
Themes render the system font by default; pass `fonts="bundled"` to `LumenProvider` only after
registering the fonts from `/fonts`, as the package README shows. For v7’s compact Mono preset,
import `monoTheme` from `@santi020k/lumen-react-native/themes/mono` and pass
`definition={monoTheme}` to the provider. Its bundled family is JetBrains Mono.

## HarmonyOS preview

React Native on HarmonyOS NEXT uses React Native for OpenHarmony (RNOH), not the separate
[ArkUI pilot](arkui.md). Keep MCP setup and component lookup on `react-native`. Use the
[HarmonyOS guide](https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md) for the matching
RNOH, React Native, SVG and optional date-picker ports, Metro aliases, and DevEco toolchain.
Preserve compatible pins; do not assume the latest stable RNOH satisfies Lumen's React Native peer.

This route remains a preview. The documented experimental SDK 24 unsigned build does not qualify
the normal source-HAR toolchain or establish startup, rendering, accessibility, or device support.
Use the consuming app's JavaScript bundle and native DevEco build, then the actual HarmonyOS target
when available. For iOS and Android, verify their native builds and relevant VoiceOver/TalkBack,
text scaling, focus, touch, and system-back behavior. An Expo web preview does not prove native
behavior, and `lumen_validate` does not validate React Native JSX.
