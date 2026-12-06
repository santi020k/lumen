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
installed package before generating code. Icons take a canonical catalog `name` or an
application-provided native graphic component with the documented `color`, `size`, and
`strokeWidth` contract.

Use `lumen_get_setup` with `target: "react-native"` and native component lookup with
`platform: "react-native"`. Confirm React, React Native, and SVG peer ranges for the installed
version. Date fields use the `/datetime` entry and its optional `@react-native-community/datetimepicker`
peer; add it only when needed. Keep required native font assets aligned with the package README.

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
