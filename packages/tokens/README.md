<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Design Tokens</h1>

<p align="center">Semantic colors · Shared foundations · Platform-neutral JSON</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-tokens"><img src="https://img.shields.io/npm/v/@santi020k/lumen-tokens?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/foundations">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-tokens">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/tokens">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-tokens`

**On this page:** [Install](#install) · [Resources](#resources)

The canonical, platform-neutral foundations for Lumen UI. `lumen.tokens.json` uses Design Tokens
Community Group token types and carries the semantic light and dark colors, spacing, radii,
typography, motion, and elevation shared by every adapter.

## Install

Install the published JSON document directly. It has no dependencies and works without
a Lumen framework adapter.

```bash
pnpm add @santi020k/lumen-tokens
```

## Read the token document

Use a runtime or bundler that supports JSON import attributes:

```js
import tokens from '@santi020k/lumen-tokens' with { type: 'json' }

tokens.color.light.brand.$value
```

The root export and `@santi020k/lumen-tokens/lumen.tokens.json` both resolve to the same JSON
document. Read each token through `$value`; semantic names with hyphens require bracket notation:

```js
tokens.color.dark['on-brand'].$value
```

Motion springs live in `motion.spring`. Their `$value` is a unit-mass `{ dampingRatio, stiffness }`
pair that the Lumen adapters turn into SwiftUI, Compose and React Native springs and into a CSS
`linear()` easing:

```js
tokens.motion.spring.standard.$value // { dampingRatio: 0.9, stiffness: 700 }
```

The package contains data only. It does not load CSS, apply a theme, or register components.

Platform packages expose native generated values, so most application code should consume
`@santi020k/lumen-react-native`, `LumenUI`, or the Compose module instead of parsing this file.

The `$extensions["com.santi020k.lumen"].readingThemes` object contains Paper, Luminous, Voltage,
Signal, Classic, Studio, Mono, Aura and Dots light and dark colors as opaque HSL channels, corner radii in
logical pixels, and the editorial heading preference. The optional `motionIntensity` field sets
the default to `expressive` for Aura and Signal and `calm` for Studio. An omitted field means
`standard`. A theme can also carry an optional
`brandGradient`: an angle and two or three HSL stops per scheme. Aura's is a violet-to-blue
gradient; `brandSolid` stays the solid fallback for adapters that can't draw it. See the [appearance guide](../../docs/appearance-presets.md#named-themes-on-mobile)
to use the generated definitions on a phone or tablet.

## Resources

| Guide                                                                                              | What you will find                                         |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [Cross-platform architecture](https://github.com/santi020k/lumen/blob/main/docs/cross-platform.md) | Shared foundations, adapter boundaries, and support tiers. |
| [Figma token export](https://github.com/santi020k/lumen/blob/main/docs/figma.md)                   | Variables, token export, and Code Connect workflows.       |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                       | Setup, checks, and contribution workflow.                  |
| [Release history](https://github.com/santi020k/lumen/releases)                                     | Published releases and version notes.                      |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

## Shared control labels

Import `@santi020k/lumen-tokens/lumen.strings.json` for common action, status and search
labels. Each key has English and Spanish values. For example, `labels.clear_search.es` is
`Borrar búsqueda`. Hosts choose the language and can override any label.

The source is `tokens/lumen.strings.json`. Run `pnpm run generate:native-strings` from the
repository root after changes. It updates this package, Android and ArkUI string resources,
the React Native label map and the optional Swift string catalog. The Swift catalog also includes
literal English defaults from Swift sources. Copy it into an application before adding translations.
