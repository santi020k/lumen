# Brand gradient fills, glow elevation and the Aura theme

Status: implemented in Lumen 6.0.0. Proposed on 2026-12-04 for 6.1 and moved into 6.0 before the
release. The change is additive: themes and palettes that don't opt in render exactly as before.

This is the design record. Consumer guidance lives in
[appearance presets](appearance-presets.md#brand-gradient-fills).

Lumen 6.0 adds three things:

1. **Brand gradient fills.** A named theme or a [generated palette](appearance-presets.md#custom-palettes)
   can paint its filled brand surfaces with a gradient.
2. **A `glow` elevation mode**, next to `soft`, `ring` and `offset`.
3. **Aura**, a named theme built on both. It changes elevation, shape and typography as well as
   color, so it meets the rule that a theme must change more than color.

## Why

Gradient brand fills and lit, glowing surfaces are common in current product UI, especially AI and
developer tools. Before this change Lumen couldn't express either without per-component overrides:
every brand fill used `hsl(var(--brand-solid))` or `hsl(var(--brand))` directly, and the three
elevation modes had no brand-tinted light.

A theme that only swaps a solid brand for a gradient would be a color-only look, which Lumen ships
as a palette. So the gradient is a capability that palettes and themes share, and Aura is a full
theme that also changes elevation, shape and type. The [brand guidelines](brand-guidelines.md) keep
"avoid gradients" for the default look and every other theme; Aura is the deliberate exception.

## Resolved decisions

| Question                | Decision                                                                                                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                    | **Aura**, over Prism and Halo.                                                                                                                                                                                              |
| Font                    | **Geist** (OFL-1.1), the fifth bundled theme font. It keeps Aura's type distinct from Luminous (Manrope) and from Voltage and Studio (Inter).                                                                               |
| Colors                  | **Violet to blue**, over magenta to violet, because it gives higher label and link contrast.                                                                                                                                |
| Badge and calendar days | **Included.** The default Badge tone and selected Calendar and RangeCalendar days take the gradient, so every filled brand surface with an on-brand label matches.                                                          |
| Hover                   | **No hover gradient.** Browsers can't transition between two gradient images, and Lumen 6 already keeps contrast-fitted fills unchanged on hover. Elevation gives hover feedback, so there is no `--ui-brand-fill-hover`.   |
| High contrast           | A private gate, `--_ui-brand-fill-off`, is `none` under `prefers-contrast: more` and `forced-colors: active`. Components read it before `--ui-brand-fill`, so it wins wherever a theme or palette sets the public property. |
| Theme packs             | **Not yet.** Theme packs accept only known HSL color tokens, so `lumenPaletteToThemePack` and its Figma and native exports use the solid brand. Tracked in the [open backlog](feature-roadmap.md#themes).                   |

## Brand gradient fills

### Token contract

`brandGradient` is an optional field of `readingThemes` in `tokens/lumen.tokens.json`: an angle and
two or three `H S% L%` stops per scheme.

```json
"brandGradient": {
  "angle": 135,
  "light": ["262 72% 52%", "245 67% 55%", "222 82% 46%"],
  "dark": ["262 88% 76%", "241 87% 77%", "222 90% 70%"]
}
```

`scripts/lib/named-themes.mjs` validates it and throws on failure:

- Two or three stops, and an angle from 0 to 360.
- Two stops gain their Oklab midpoint, so every adapter draws three stops. Every adapter, the web
  included, interpolates in sRGB; the explicit midpoint keeps that close to the Oklab path.
- `onBrand` must reach 4.5:1 at 21 points (every 5%) of every segment, in both
  Oklab and sRGB interpolation and in both schemes. Contrast can dip between two passing stops, so
  checking the ends isn't enough.
- `brandSolid` should be the middle stop. It is what a surface shows wherever the gradient can't be
  drawn, and focus rings, borders, links, text and charts keep using it.

### Web

One public custom property, unset by default: `--ui-brand-fill`, a full `<image>`, normally
`linear-gradient(<angle>deg, …)`. Each surface that takes it keeps its solid color and
layers the image:

```css
.ui-button--primary {
  background-color: hsl(var(--brand-solid));
  background-image: var(--_ui-brand-fill-off, var(--ui-brand-fill, none));
  background-origin: border-box;
  border-color: transparent;
}
```

- Rules that set the `background` shorthand on these surfaces became `background-color`, because
  the shorthand resets `background-image`.
- Primary and default buttons now have a transparent border over the fill, so solid and gradient
  fills reach the edge. Solid fills look the same as before.
- Gradients carry no interpolation space. The generators already insert the Oklab midpoint as an
  explicit stop, so sRGB interpolation draws nearly the same path, and older browsers and Dioxus
  Native, which drop a gradient that names `in oklab`, still draw it. A renderer that can't draw the
  image shows the solid color.
- `--ui-scroll-progress-color` and `--ui-route-progress-color` are colors, not images. When one is
  set, it also invalidates the gradient layer, so the hook replaces the gradient.
- SpeedDial's trigger icon now uses `on-brand` instead of white, so the light dark-scheme fills stay
  legible.
- A preset nested inside Aura resets `--ui-brand-fill` to `initial` with the rest of its appearance.

| Takes the gradient                              | Stays solid                                          |
| ----------------------------------------------- | ---------------------------------------------------- |
| Button primary and default, including icon-only | Checkbox and Radio: too small for a visible gradient |
| Badge, default tone                             | Slider: native `accent-color` only takes a color     |
| Switch, checked                                 | Pill, Tabs indicator and other thin marks            |
| Progress bar and Meter value                    | Disabled buttons: they keep their flat neutral fill  |
| ScrollProgress and RouteProgress                | Danger, success and other status tones               |
| SpeedDial trigger                               |                                                      |
| Calendar and RangeCalendar selected days        |                                                      |

Meter and RouteProgress keep `--brand` as their `background-color`, as before; the gradient appears
only where a theme or palette defines one.

A loading primary button keeps the gradient, and a disabled selected day keeps it at the day's
reduced opacity, on the web and every native adapter.

### Palette generator

`createLumenPalette` in `packages/core/src/theme-palette.ts` accepts
`brandGradient?: { to: string; via?: string; angle?: number }`:

- `brand` is the first stop and `to` the last. The middle stop is the Oklab midpoint unless `via`
  is given. The angle defaults to 135.
- The result gains `gradient?: { light: LumenPaletteGradient; dark: LumenPaletteGradient }`, where
  `LumenPaletteGradient` is `{ angle: number; stops: readonly [string, string, string] }`. It sits
  next to the color records, not inside them.
- **A gradient never changes the 17 color tokens.** `brand-solid` and `on-brand` are chosen exactly
  as without one. Each stop's lightness then moves until that label meets the contrast target at
  every sampled point; dark stops start from the same light tone as the dark fill.
- `brandGradient` with `actions: 'ink'` throws a `TypeError`: an ink action can't also be a gradient.
- `exportLumenPaletteCss` writes `--ui-brand-fill` through a private `--_palette-<name>-fill`, in
  the same scheme blocks as the colors.
- `auditLumenPalette` reports gradient points where the label falls below the contrast target.

### Adapters

| Adapter      | Gradient                                                                   | Fallback                    |
| ------------ | -------------------------------------------------------------------------- | --------------------------- |
| Web          | `--ui-brand-fill`                                                          | Solid `background-color`    |
| Dioxus       | The same CSS, from the generated `assets/lumen.css`                        | Solid `background-color`    |
| SwiftUI      | `LumenBrandGradient` on `LumenNamedTheme`                                  | `brandSolid`                |
| Compose      | `LumenBrandGradient` on the named theme                                    | `brandSolid`                |
| React Native | `brandGradient` on the theme definition                                    | `brandSolid`                |
| GPUI         | None: `gpui-component` `ThemeSet` JSON holds only flat colors              | `brandSolid`                |
| Figma        | None: COLOR variables can't hold a gradient, and there are no paint styles | `brandSolid` variable       |
| ArkUI        | None: no named themes yet                                                  | Solid custom palette colors |

## The `glow` elevation mode

`glow` lights raised layers with brand-tinted light instead of only darkening below them. Only
raised layers glow: cards use the small level, which has no bloom, and menus, popovers and dialogs
use the medium and large levels. Every brand-tinted value follows `--brand-solid`, so a palette
applied over a glow theme changes the glow color too. In the table, `brand / 0.10` means
`hsl(var(--brand-solid) / 0.10)`.

| Level | Light                                            | Dark                                                                      |
| ----- | ------------------------------------------------ | ------------------------------------------------------------------------- |
| sm    | `0 0 0 1px brand / 0.10`, `0 1px 2px ink / 0.06` | `0 0 0 1px brand / 0.22`, `inset 0 1px 0 white / 0.08`                    |
| md    | sm, plus `0 8px 24px -8px brand / 0.22`          | sm, plus `0 0 24px -6px brand / 0.35` and `0 12px 32px -12px black / 0.6` |
| lg    | md, plus `0 24px 56px -16px brand / 0.28`        | md, plus `0 0 48px -12px brand / 0.40`                                    |

The 1px hairline stays distinct from the 2px focus outline. An interactive card lifts into the
medium glow on hover. Natives expose the mode as `LumenThemeElevation.glow` (SwiftUI),
`LumenThemeElevation.Glow` (Compose) and `elevation: 'glow'` (React Native); GPUI's
`LumenElevation::Glow` is metadata, and its JSON keeps `shadow: true`.

## Aura

`data-lumen-preset="aura"`, from `styles/themes/aura.css` in `@santi020k/lumen`,
`@santi020k/lumen-core`, `@santi020k/lumen-astro`, `@santi020k/lumen-react` and
`@santi020k/lumen-elements`.

| Trait      | Aura                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Fill       | Violet-to-blue `brandGradient` at 135°                                                         |
| Light      | Faintly violet near-white canvas, white surfaces, deep indigo ink, white label on the gradient |
| Dark       | Deep indigo-black canvas, light violet-to-blue gradient with a dark indigo label               |
| Accent     | Coral, for the second chart series                                                             |
| Elevation  | `glow`                                                                                         |
| Shape      | 8/12/20px radii, `rounded` controls, 1px borders, raised cards                                 |
| Typography | Geist, heading weight 600, tracking -0.03em                                                    |
| Density    | `comfortable`                                                                                  |

| Scheme | Canvas        | Gradient stops                                | `brandSolid`  | `onBrand`     | Label contrast |
| ------ | ------------- | --------------------------------------------- | ------------- | ------------- | -------------- |
| Light  | `248 33% 98%` | `262 72% 52%` → `245 67% 55%` → `222 82% 46%` | `245 67% 55%` | White         | 6.75–6.98:1    |
| Dark   | `246 30% 6%`  | `262 88% 76%` → `241 87% 77%` → `222 90% 70%` | `241 87% 77%` | `248 50% 12%` | 6.53–7.05:1    |

Dark mode uses light stops with a dark label, the way `createLumenPalette` builds dark palettes.
With a white label the dark stops would have to stay mid-tone, and `brandSolid` would then reach
only about 3.4:1 on the canvas, which fails for links.

Native names: `LumenNamedTheme.aura` (SwiftUI), `LumenNamedThemes.Aura` (Compose), `auraTheme` from
`@santi020k/lumen-react-native/themes/aura`, and `LumenPreset::Aura` in Dioxus and GPUI. ArkUI has no
named themes and bundles only the Geist font. `lumen create` and ThemeBuilder don't offer product
themes, so they don't offer Aura.

## Compatibility

Every addition is opt-in. The release contract, the 6.0 release notes and `CONTRIBUTING.md` say that
minor releases can add named themes and theme values, and how consumers keep an exhaustive `switch`
or `when` compiling. GPUI's `LumenPreset`, `LumenControlShape`, `LumenElevation` and `LumenDensity`
are `#[non_exhaustive]`, and `LumenPreset::ALL` and `fonts::ALL` are slices, so adding Aura, Glow and
Geist didn't change their types.

## Non-goals and later work

Not planned: gradient text, animated gradients, gradient focus rings, gradients on outline,
secondary, ghost, soft or status controls, a page background built into the theme (pair Aura with
the existing `VisualEffect` mesh and aurora effects or the aurora `Backdrop`), OKLCH color tokens,
and changes to the default look or other themes.

Later, tracked in the [open backlog](feature-roadmap.md#themes): `brandGradient` in theme packs,
Figma gradient paint and glow effect styles with an Aura library mode, named themes for ArkUI,
gradient borders if rendered review shows a need, and a Mono theme.
