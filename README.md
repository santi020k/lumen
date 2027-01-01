<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/hero-dark.svg">
      <img src="./docs/assets/readme/hero-light.svg" alt="Lumen UI — A shared language. Every interface." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI</h1>

<p align="center">
  <strong>Accessible primitives. Native authoring. Shared foundations.</strong><br>
  An open-source UI system for Astro, React, Web Components, Dioxus, React Native, SwiftUI, and Jetpack Compose.
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs">Documentation</a> ·
  <a href="https://lumen.santi020k.com/docs/components">Components</a> ·
  <a href="./docs/playgrounds.md#try-lumen-and-use-it-as-a-reference">Playgrounds</a> ·
  <a href="https://lumen.santi020k.com/support">Support</a>
</p>

<p align="center">
  <strong>Figma Community</strong> ·
  <a href="https://www.figma.com/community/file/1662337342676541513/lumen-ui-library-v6">Lumen UI Library</a> ·
  <a href="https://www.figma.com/community/file/1700607667944072280/lumen-templates">Lumen Templates</a> ·
  <a href="https://www.figma.com/community/file/1700608473577262170/lumen-playgrounds">Lumen Playgrounds</a>
</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/actions/workflows/ci.yml"><img alt="CI status on main" src="https://img.shields.io/github/actions/workflow/status/santi020k/lumen/ci.yml?branch=main&amp;style=flat-square&amp;label=CI"></a>
  <a href="https://github.com/santi020k/lumen/actions/workflows/codeql.yml"><img alt="CodeQL status" src="https://github.com/santi020k/lumen/actions/workflows/codeql.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/@santi020k/lumen-astro"><img alt="Published Astro package version" src="https://img.shields.io/npm/v/@santi020k/lumen-astro?style=flat-square&amp;label=npm"></a>
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-036b8c?style=flat-square"></a>
</p>

## One system, your framework

Build web and native interfaces with shared design tokens, accessible components, and each
platform's own authoring conventions. Astro is the reference implementation.

<p>
  <a href="https://lumen.santi020k.com/docs/web/playground">
    <img src="./apps/docs/src/assets/platforms/web.webp" alt="A Lumen web workspace with navigation, metric cards, an interactive chart, and a task form" width="1184">
  </a>
</p>

_Real Lumen components with illustrative data. [Open the web playground →](https://lumen.santi020k.com/docs/web/playground)_

## New in Lumen 7

**Lumen 7 is published** on npm, crates.io, Maven Central and Swift Package Manager. It loads large
catalogs only when a page or app needs them.

- **Web** — Load phone data and icons on demand, link translated routes in the site header,
  and submit searchable choices through a native select.
- **Native** — Choose which icons, fonts and phone resources to include in React Native,
  SwiftUI and Compose apps.
- **Rust and tooling** — Review Dioxus font loading, GPUI controls, the CLI's TypeScript peer
  dependency and the MCP server's text responses.

See the [v7 release notes](docs/releases/v7.0.0.md) for examples and the
[v6 to v7 guide](docs/migrating-v6-to-v7.md) for every breaking change.

## Start building

**Starting a new Astro site?** The [free Astro starter](https://lumen.santi020k.com/starters/astro)
includes landing page, storefront, dashboard, portfolio, and blog templates. It comes with a shared theme
picker, light and dark modes, and an MIT license for personal and commercial projects.

The Astro CLI requires Node.js 22.23.4 or newer.

```bash
npm create astro@latest my-lumen-site -- --template santi020k/lumen/examples/astro-starter --install
cd my-lumen-site
npm run dev
```

The wizard copies the starter from GitHub and installs its dependencies.

[Download the starter](https://lumen.santi020k.com/downloads/lumen-astro-starter.zip) ·
[Follow the walkthrough](https://lumen.santi020k.com/guides/build-an-astro-starter) ·
[Read the starter README](examples/astro-starter/README.md) ·
[View on Astro Themes](https://astro.build/themes/details/lumen-astro-starter/)

**Adding Lumen to an existing app?** [Copy the install command for your platform](https://lumen.santi020k.com/docs/packages).
The directory links to npm, crates.io, Maven Central, Swift Package Manager and OHPM.
Each framework guide covers supported toolchains and a first example.

| Framework guide                                                            | Package README                                                                                                       |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [Astro](https://lumen.santi020k.com/docs/frameworks/astro)                 | [Astro](packages/astro/README.md)                                                                                    |
| [React](https://lumen.santi020k.com/docs/frameworks/react)                 | [React](packages/react/README.md)                                                                                    |
| [Web Components](https://lumen.santi020k.com/docs/frameworks/elements)     | [Elements](packages/elements/README.md)                                                                              |
| [React Native](https://lumen.santi020k.com/docs/react-native/installation) | [React Native](packages/react-native/README.md)                                                                      |
| [SwiftUI](https://lumen.santi020k.com/docs/apple/installation)             | [SwiftUI](packages/swift/README.md#install) · [WidgetKit](packages/swift-widget/README.md#install)                   |
| [Jetpack Compose](https://lumen.santi020k.com/docs/android/installation)   | [Compose](packages/compose/README.md#install) · [Wear OS](packages/compose/wear/README.md#install)                   |
| [Dioxus](https://lumen.santi020k.com/docs/frameworks/dioxus)               | [Dioxus](packages/dioxus/README.md)                                                                                  |
| [GPUI](https://lumen.santi020k.com/docs/frameworks/gpui)                   | [Theme](packages/gpui-theme/README.md) · [gpui-kit](packages/gpui/README.md) · [GPUI CE](packages/gpui-ce/README.md) |
| [HarmonyOS (experimental, paused)](docs/harmonyos.md)                      | [ArkUI](packages/arkui/README.md)                                                                                    |

For a Tauri desktop app, follow the [Tauri v2 guide](https://lumen.santi020k.com/docs/frameworks/tauri)
and the [AI workbench example](examples/tauri-ai-workbench/README.md).

Load only the styles your components need with [selective installation](docs/selective-installation.md).
For the v6 release line, see [what changed in Lumen 6](https://lumen.santi020k.com/docs/whats-new#lumen-6)
and [upgrading from v5](docs/migrating-v5-to-v6.md).

## Explore the system

| I want to…                           | Go to                                                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Configure a starter                  | [Create a project](https://lumen.santi020k.com/create)                                                                            |
| Export paired web/native themes      | [Portable theme packs](https://lumen.santi020k.com/docs/theme-packs)                                                              |
| Find a component and its API         | [Component catalog](https://lumen.santi020k.com/docs/components)                                                                  |
| Try components, states, and themes   | [Web playground](https://lumen.santi020k.com/docs/web/playground)                                                                 |
| Start from a complete product layout | [Dashboard and app templates](https://lumen.santi020k.com/templates)                                                              |
| Customize colors and appearance      | [Web themes](https://lumen.santi020k.com/docs/web/themes) · [Theme playground](https://lumen.santi020k.com/docs/theme-playground) |
| Choose fonts and customize type      | [Fonts and typography](https://lumen.santi020k.com/docs/fonts)                                                                    |
| Use Tailwind alongside Lumen         | [Tailwind integration](https://lumen.santi020k.com/docs/web/tailwind)                                                             |
| Build a real screen step by step     | [Practical guides](https://lumen.santi020k.com/guides)                                                                            |
| Understand the shared foundations    | [Tokens and platform contracts](https://lumen.santi020k.com/docs/foundations)                                                     |

### Lint Lumen usage

Use the [ESLint plugin](./packages/eslint-plugin-lumen/README.md) or the
[Biome plugin](./packages/lumen-biome/README.md) to catch private imports, find replacements
for deprecated APIs and get suggestions for Lumen primitives and design tokens in JSX. Both work
independently of Pawl. Run `lumen doctor` for
project-wide checks such as stylesheet order and duplicate runtime mounts.

## Typography included

Lumen's web foundation self-hosts variable Inter, so the default needs no font service or extra
setup. Theme fonts include Manrope, Bricolage Grotesque, Montserrat, and Geist; each ships with its open
license and loads when used. Choose a family independently with a `fonts/<family>.css` import from
`@santi020k/lumen` or `@santi020k/lumen-core`, then set `--ui-font` in your application CSS.
Set `--ui-font-heading` to give titles their own face. Eleven type roles, from `display` to
`micro`, size every component; use `Typography variant` or `--ui-text-<role>` for your own text.

[Compare live specimens and follow web or native setup](https://lumen.santi020k.com/docs/fonts).

## Try it on native

<table>
  <tr>
    <th>SwiftUI</th>
    <th>Jetpack Compose</th>
    <th>React Native</th>
  </tr>
  <tr>
    <td><a href="https://lumen.santi020k.com/docs/apple/playground"><img src="./apps/docs/src/assets/platforms/apple.webp" alt="Native SwiftUI release checklist example" width="220"></a></td>
    <td><a href="https://lumen.santi020k.com/docs/android/playground"><img src="./apps/docs/src/assets/platforms/android.webp" alt="Native Compose release checklist example" width="220"></a></td>
    <td><a href="https://lumen.santi020k.com/docs/react-native/playground"><img src="./apps/docs/src/assets/platforms/react-native.webp" alt="Expo browser preview of the contributor profile example" width="220"></a></td>
  </tr>
  <tr>
    <td>Native app capture</td>
    <td>Native app capture</td>
    <td>Expo browser preview</td>
  </tr>
</table>

See [capture provenance](apps/docs/src/assets/platforms/README.md) for sources and verification scope.

[Apple App Store](https://apps.apple.com/app/id6805250815) ·
[Google Play](https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose) ·
[React Native browser preview](https://lumen.santi020k.com/docs/react-native/playground#preview)

For local setup and source, see the [playground guide](docs/playgrounds.md).
Check [native compatibility](docs/native-compatibility.md) and
[device validation evidence](docs/native-device-validation.md) for your target.

## Build with AI and Figma

Give your coding agent Lumen's component selection, composition, and verification guidance:

```bash
npx skills add santi020k/lumen --skill lumen-ui
```

[Agent skill guide](https://lumen.santi020k.com/docs/ai-skill) ·
[MCP catalog](https://lumen.santi020k.com/docs/mcp) ·
[Lumen UI plugin for ChatGPT and Codex](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)

Use the [Figma integration guide](https://lumen.santi020k.com/docs/figma) to connect the
[Figma Community library](https://www.figma.com/community/file/1662337342676541513) to code.
The [local Figma plugin](apps/figma-plugin/README.md) exports web and native starters and generated
brand palettes. Its README lists the supported frameworks and release versions.

## Contribute and connect

Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, workspace commands, tests, and release rules.
To run the docs site or edit a guide, see the [documentation app README](apps/docs/README.md).
The [architecture guide](docs/cross-platform.md) explains package boundaries and platform responsibilities.

[Feedback and support](https://lumen.santi020k.com/support) ·
[Public roadmap](https://lumen.santi020k.com/support#roadmap) ·
[Community showcase](https://lumen.santi020k.com/community) ·
[Changelog](https://lumen.santi020k.com/changelog)

## License

Lumen's original code and artwork are available under the [MIT License](./LICENSE). Generated
interface icons retain the Lucide ISC or Feather MIT terms, and generated brand icons retain Font
Awesome Free's CC BY 4.0 terms. The native packages include the required attribution and license
notices; see [`icons/THIRD_PARTY_NOTICES.md`](./icons/THIRD_PARTY_NOTICES.md).
Bundled fonts retain the SIL Open Font License 1.1; see
[`FONT_NOTICES.md`](./packages/lumen/FONT_NOTICES.md).

Created and maintained by [Santiago Molina](https://santi020k.com).
