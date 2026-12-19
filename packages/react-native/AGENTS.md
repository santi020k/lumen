# Lumen React Native: guide for coding agents

Don't read the whole README (about 95,000 characters) or the compiled `dist/*.js` files. This file
says where each fact lives.

## Usage contracts

The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) returns usage contracts for the installed
version: call `lumen_check_compatibility`, then `lumen_get_setup` with `target: "react-native"`,
then one `lumen_get_native_components` call with every component you need (up to 30 names).
`lumen_list_native_components` lists names by category. The `lumen-ui` skill
(`npx skills add santi020k/lumen --skill lumen-ui`) carries the workflow and rules.

## Setup

- Install with `pnpm add @santi020k/lumen-react-native react-native-svg`. The app provides React
  19.2 and React Native 0.86.2 or newer.
- Date fields come from `@santi020k/lumen-react-native/datetime` and also need
  `@react-native-community/datetimepicker`.
- Mount one `LumenProvider` near the root, for example `<LumenProvider scheme="system">`. No
  stylesheet, safe-area package or web runtime is needed.
- Themes render the system font by default. To use the bundled fonts, register them with the
  app's font loader using `lumenThemeFontSources` or `lumenThemeFonts` from
  `@santi020k/lumen-react-native/fonts`, then pass `fonts="bundled"` to `LumenProvider`.
- Icons: root `LumenIcon`, `LumenIconButton` and component icon props take a graphic, such as
  `LumenSearchIconGraphic` from `@santi020k/lumen-react-native/icons/search`. Drawing by `name`
  needs `@santi020k/lumen-react-native/icons`, which bundles the whole catalog.
- The phone field, flags and country helpers come from `@santi020k/lumen-react-native/phone`.
- Themes: pass a definition such as `paperTheme` from `@santi020k/lumen-react-native/themes/paper`
  to `LumenProvider` as `definition`. For brand colors, start from `createLumenTheme(scheme)` and
  replace semantic roles such as `brand`.

## Component API

Components are named `Lumen<Name>`, and each has a `Lumen<Name>Props` type with JSDoc. List them
without reading an index:

```bash
grep -o "Lumen[A-Za-z0-9]*Props" node_modules/@santi020k/lumen-react-native/dist/index.d.ts | sort -u
```

Props live in family declaration files such as `dist/calendar-components.d.ts`. Find the file and
line for one component, then read only that declaration:

```bash
grep -n "interface LumenCalendarProps\|type LumenCalendarProps =" node_modules/@santi020k/lumen-react-native/dist/*.d.ts
```

A missing `supportedPlatforms` entry in an MCP contract means unspecified, not every OS.
