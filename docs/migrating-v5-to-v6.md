# Migrating from Lumen 5 to 6

Lumen 6 brings a new default design and removes compatibility aliases kept from earlier majors.
Component APIs, token names and application data stay the same. Most applications upgrade in four
steps: update packages together, run `lumen doctor`, replace removed surfaces, and review the new
default appearance, or opt into Lumen Classic to keep the Lumen 5 look.

The [release notes](releases/v6.0.0.md) and the [versioned contract](../registry/lumen-6-contract.json)
are the source of truth for this guide. Lumen 6 has no `lumen migrate v6` source rewrite: every
change is either a direct replacement that `lumen doctor` reports or an appearance decision you make.

## At a glance

| Area | What changes | Action |
| --- | --- | --- |
| Default appearance | Cool neutral surfaces, graphite primary actions, violet accents, bundled Inter and 8/12/16px corners | Review visual baselines, or opt into [Classic](#keep-the-lumen-5-look-with-classic) |
| Card | `variant="glass"` alias removed | Use `glass`, `glass="subtle"` or `glass="strong"` |
| PhoneInput | `countries` removed | Pass `countryOptions` |
| Web icons | 48 renamed Lucide re-exports removed | Import the current names |
| Compose | Hidden 4.1 `LumenNamedTheme` binary overloads removed | Recompile; source is unchanged |
| CLI | `lumen migrate v2` and `v3` removed | Use the Lumen 5 CLI for projects still on 1.x or 2.x |

## 1. Update packages together

Upgrade the umbrella package and every web adapter in one change. Companion packages, such as React
Native, tokens, Compose and the brand icons, keep independent version numbers: install the versions
listed in the [release manifest](../registry/release-manifest.json) rather than assigning 6.0.0 to
every package.

```bash
pnpm add @santi020k/lumen-astro@6 @santi020k/lumen-react@6 @santi020k/lumen-elements@6
pnpm add -D @santi020k/lumen@6
```

Keep only the adapters your application already uses. Lumen 1.x and 2.x projects should first run
`npx @santi020k/lumen@5 migrate v2 --dry-run`, then `v3`, `v4` and `v5`, before upgrading to 6.

## 2. Run the doctor

```bash
pnpm exec lumen doctor
```

The doctor reports each removed surface that your source still uses:

| Finding | Severity | Meaning |
| --- | --- | --- |
| `removed-icon-export` | Error | An import uses a renamed Lucide icon; the finding names the replacement |
| `removed-card-glass-variant` | Advisory | A Lumen Card still passes `variant="glass"` |
| `removed-phone-countries` | Advisory | A Lumen PhoneInput still passes `countries` |
| `removed-surface-glass`, `removed-datatable-event` | Unchanged | Renamed from `deprecated-surface-glass` and `deprecated-datatable-event`; update any CI allowlist that names them |

## 3. Replace removed surfaces

### Card glass

```diff
- <Card variant="glass">Supporting controls</Card>
+ <Card glass="subtle">Supporting controls</Card>
```

`glass` alone selects the default strength. `Stat variant="glass"` is unchanged.

### PhoneInput countries

```tsx
import { getLumenPhoneCountry, type LumenPhoneCountry } from '@santi020k/lumen-core'

const countryOptions = ['US', 'CA', 'MX']
  .map(code => getLumenPhoneCountry(code))
  .filter((country): country is LumenPhoneCountry => country !== null)

<PhoneInput countryOptions={countryOptions} name="phone" />
```

Per-option `disabled` is no longer supported. When `countryOptions` no longer offers the selected
country, React PhoneInput falls back to the default country, else the first option, and reports
the change through `onValueChange`.

### Renamed web icons

Static web icon exports from `@santi020k/lumen-core/icon-data` and `@santi020k/lumen-react/icons`
use the current Lucide names. For example, `CircleAlert` becomes `CircleExclamationPoint`,
`Trash2` becomes `Trash` and `Bold` becomes `LetterB`. The
[release notes](releases/v6.0.0.md#removed-compatibility-surfaces) list all 48 renames. Native icon
names are unchanged.

### Compose binaries

Compose consumers compiled against Compose 4.1 must recompile because hidden `LumenNamedTheme`
constructor and `copy` overloads were removed. Source code needs no change.

## 4. Review the new default appearance

Applications that use the default Lumen tokens adopt the new design on upgrade; no preset or new
import is needed. The default foundation now uses:

- cool near-white surfaces in light mode and graphite surfaces in dark mode;
- flat ink fills for primary actions, with violet for links, focus, selection and chart emphasis;
- Inter, self-hosted from the shared font catalog on the web and bundled for native adapters;
- 8px, 12px and 16px corner sizes, flatter default cards and opaque tonal grouping for muted cards.

Token names do not change, and custom theme overrides remain authoritative. Named themes such as
Paper, Field, Clay, Luminous, Voltage, Signal, KinJar, Studio and santi020k keep their own palettes.

Review these areas before accepting new visual baselines:

1. Product colors placed beside Lumen surfaces, such as logos, illustrations and charts.
2. Custom `--brand`, `--ui-font` or radius overrides that assumed the Lumen 5 values.
3. Success and danger buttons inside nested custom themes; check the actual foreground/background
   contrast in both schemes.
4. React Native: register Inter with the host if you want it. Without registration, text uses the
   system font. Android keeps its system fallback unless static Inter weights are registered.

## Keep the Lumen 5 look with Classic

Lumen Classic is the Lumen 5 default, shipped as an opt-in named theme: warm paper neutrals, a deep
teal brand, Montserrat and 10px radii. Adopt it when you want the new components and fixes without
an appearance change. See the [Lumen Classic guide](lumen-classic.md) for details.

```astro
---
import '@santi020k/lumen-astro/styles/themes/classic.css'
---

<html data-theme="lumen-light" data-lumen-preset="classic">
```

| Platform | Use Classic |
| --- | --- |
| Astro, React, Elements | Import `styles/themes/classic.css` from your adapter and set `data-lumen-preset="classic"` on the root or a section |
| React Native | `import { classicTheme } from '@santi020k/lumen-react-native/themes/classic'`, then `<LumenProvider definition={classicTheme}>` |
| SwiftUI | `.lumenThemeScope(.classic)` |
| Compose | `LumenThemeScope(theme = LumenNamedThemes.Classic)` |

The full `styles.css` already includes Classic, so only the preset attribute is needed there.

## 5. Adopt new capabilities when ready

None of these is required for the upgrade:

- Button `tone="danger"` or `tone="success"` sets semantic color independently of prominence, for
  example `variant="ghost" tone="danger"` for a quiet destructive action.
- Dialog `layout="responsive"` stays centered on wide screens and becomes a bottom drawer at 40rem
  and below.
- Clay, Luminous, Voltage, Signal and KinJar are optional product themes on web and native.
- `lumen create` and the [Create](create.md) page generate new projects; use `--dry-run` and a new
  destination. Existing applications don't need to regenerate source.

## 6. Verify

- Run your type checks, tests and build with the new versions.
- Compare key screens in light and dark at phone and desktop widths, with and without Classic.
- Check keyboard focus, enlarged text and reduced motion on custom compositions.
- For native apps, rebuild with the new Swift package or Maven artifact and check one screen per theme.

## Roll back

Pin the previously working Lumen 5 versions and revert the source replacements in one change.
Lumen 6 does not migrate application data, so rolling back affects only code and appearance.
