# Appearance presets

Choose a starting appearance once, then customize semantic tokens and compose the same public
components. Presets change presentation; they preserve component behavior and application data.

| Preset    | Appearance                                                                                                              | Recommended surface material          |
| --------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `default` | Cool near-white or graphite surfaces, graphite primary actions, violet focus and selection, Inter and 6/10/12px corners | Solid                                 |
| `glass`   | Default semantic colors and Inter with more generous radii and glass effect tokens                                      | Glass on selected supporting surfaces |

Status colors retain their semantic roles. Light and dark schemes remain independent from the
preset. To use your own brand colors with any preset, generate a [custom palette](#custom-palettes).

## Web

To generate colors from a brand color, see [custom palettes](#custom-palettes). To combine several themes on one site or release your own stylesheet, follow [Create and share a Lumen web theme](community-web-themes.md).

The selective web foundation provides Lumen light and dark. Import the optional CSS you use from
your web adapter, Core, or the umbrella package. Each entry works independently.

| Optional import               | How to use it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `styles/themes/paper.css`     | Use `data-lumen-preset="paper"` for warm ivory surfaces, burgundy actions, and serif headings in Prose and Typography. Dark mode pairs espresso surfaces with a rose action.                                                                                                                                                                                                                                                                                                                                                                          |
| `styles/themes/luminous.css`  | Use `data-lumen-preset="luminous"` for cool neutrals, bright cyan-teal actions, a violet accent, Manrope headings, larger radii, pill-shaped buttons and soft brand-tinted shadows. Dark mode uses deep navy surfaces.                                                                                                                                                                                                                                                                                                                                |
| `styles/themes/voltage.css`   | Use `data-lumen-preset="voltage"` for dense product UI: graphite neutrals, electric indigo actions, a lime accent, Inter with tabular numbers, tighter radii and 1px ring outlines instead of blurred shadows. Controls are compact on fine pointers; coarse pointers keep 44px targets. Dark mode uses near-black surfaces.                                                                                                                                                                                                                          |
| `styles/themes/signal.css`    | Use `data-lumen-preset="signal"` for an expressive, graphic look: warm light canvas, vermilion actions, a cobalt accent, heavy Bricolage Grotesque headings, ink borders and solid offset shadows. Pressed buttons shift into their shadow unless reduced motion is requested. Dark mode uses warm charcoal surfaces.                                                                                                                                                                                                                                 |
| `styles/themes/classic.css`   | Use `data-lumen-preset="classic"` to keep the Lumen 5 default look: warm paper neutrals, a deep teal brand, Montserrat, 6/10/12px radii, the v5 shadows and teal chart palette, and the v6 accessible status colors. Controls use the shared v6 shape: 40px fields and buttons, 44px on touch screens and phones. Dark mode uses teal-tinted charcoal surfaces.                                                                                                                                                                                       |
| `styles/themes/studio.css`    | Use `data-lumen-preset="studio"` for dense, quiet pro tools such as editors, consoles and admin workspaces: pure grays, ink primary actions, one blue for links, selection, focus and the first chart series, a violet accent for the second series, Inter with tabular figures, 4/6/8px radii and flat surfaces with full-strength hairline borders. Menus, popovers and dialogs keep a ring and shadow. Controls are 32px with 13px text on fine pointers; touch screens keep 44px targets and 16px field text. Dark mode uses near-black surfaces. |
| `styles/themes/mono.css`      | Use `data-lumen-preset="mono"` for JetBrains Mono, square corners, flat cards, teal selection and compact controls. Coarse pointers keep 44px targets. The existing `santi020k-mono-light` and `santi020k-mono-dark` color themes remain separate.                                                                                                                                                                                                                                                                                                    |
| `styles/themes/aura.css`      | Use `data-lumen-preset="aura"` for AI products, developer tools and launch pages: a faintly violet canvas, a violet-to-blue [brand gradient](#brand-gradient-fills) on filled brand surfaces, a coral accent, Geist headings at weight 600, 8/12/20px radii, rounded controls, 1px borders, raised cards and the [`glow` elevation](#glow-elevation). Dark mode uses deep indigo-black surfaces and a light gradient with a dark label.                                                                                                               |
| `styles/themes/dots.css`      | Use `data-lumen-preset="dots"` for orange actions on porcelain or near-black surfaces, Geist, pill controls and 8/14/22px corners. See [Dots](#dots) for the grid, halftone cards and progress indicators.                                                                                                                                                                                                                                                                                                                                            |
| `styles/effects/glass.css`    | Set the component's `glass` prop for a translucent surface with any palette. This entry also supplies the `glass` appearance preset and glass variables.                                                                                                                                                                                                                                                                                                                                                                                              |
| `styles/themes/santi020k.css` | Set `data-theme="santi020k-light"` or `data-theme="santi020k-dark"` on the document root for the website’s violet palette and editorial components. Set `data-theme="santi020k-mono-light"` or `data-theme="santi020k-mono-dark"` for the monochrome palette: ink on white, white on near-black, ink actions (`--brand-solid` is ink, not violet), and violet kept for charts through `--ui-website-brand`. This entry also styles `Code` with `theme="santi020k"`.                                                                                   |

Astro components load the foundation automatically. For React and Elements, import
`styles/foundation.css` once and the CSS for each component. The full `styles.css` includes
every web appearance. A scoped preset follows the nearest light or dark boundary, including named themes such as `santi020k-dark`. Set `data-lumen-scheme` when the section owns its scheme.

```astro
---
import { Button, Card } from '@santi020k/lumen-astro'
import '@santi020k/lumen-astro/styles/effects/glass.css'
---

<section data-lumen-preset="glass" data-lumen-scheme="light">
  <Card>
    <h2>Photo workspace</h2>
    <Button>Export</Button>
  </Card>
  <Card glass="subtle">Supporting controls</Card>
</section>
```

Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura and Dots have optional web stylesheets. Import any of them from the adapter already in the app.
For example, import `@santi020k/lumen-react/styles/themes/paper.css` and set
`data-lumen-preset="paper"` on the article or application root. Switch the surrounding
`data-theme` between `lumen-light` and `lumen-dark`, or set `data-lumen-scheme="dark"`
on the preset itself. The same markup works for a form. Paper uses system fonts and solid
surfaces. The Core preset builder accepts `default` and `glass`. Mobile adapters also expose
Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Dots and santi020k as named themes.

To choose a product theme, start from the interface rather than the brand color. Luminous is an
optional bright, friendly look; the Lumen 6 default uses cool
neutrals, graphite primary actions, violet selection accents and Inter. Voltage suits data-heavy
tools, tables and dashboards where density and aligned numbers matter. Studio suits pro tools such
as editors, consoles and admin workspaces that want a quieter, monochrome interface with one blue for
selection. Aura suits AI products, developer tools and launch pages that want a bright, lit look with
a brand gradient. Dots highlights selections and progress on dashboards with orange accents and dot patterns. Signal suits marketing
pages, launches and other expressive surfaces. Classic keeps the Lumen 5 default look for apps that want
to retain the earlier palette and typography while adopting v6 behavior and accessibility updates.
Each keeps the same components and semantic token roles, so switching is a stylesheet and attribute
change.

Luminous, Voltage, Studio, Signal, Classic, Mono, Aura and Dots each self-host one open-licensed font with `@font-face`
(Manrope for Luminous, Inter for Voltage and Studio, Bricolage Grotesque for Signal, Montserrat
for Classic, JetBrains Mono for Mono and Geist for Aura and Dots, in latin
and latin-ext WOFF2 subsets with `font-display: swap`). The browser downloads a file only when
text in that theme renders. The faces use private family names such as `Lumen Manrope`, so they
never replace a font your app already loads or installs. The files ship in the `fonts/` directory
of `@santi020k/lumen-core` and `@santi020k/lumen`, where the stylesheets reference them, and their
licenses are listed in each package's `FONT_NOTICES.md`. The full `styles.css` includes these eight font themes and the system-font Paper theme. The default foundation also bundles Inter, including with selective component imports.
A preset nested inside one of these themes starts again from the foundation font, borders,
shadows, density and solid brand fill.

Use `--ui-font` for interface text and `--ui-font-mono` for code and terminal output.
Set `--ui-font-heading` to give component titles and article headings their own face; unset,
they keep the face they inherit. Paper sets it to a serif and a nested preset resets it.
The monospace token defaults to the system stack and inherits across nested presets,
so a product can choose one code face without overriding each component. See the
[fonts and typography guide](https://lumen.santi020k.com/docs/fonts) for font-only imports,
preloading and custom typefaces.

The same attributes work on a React container and around registered Web Components. `glass`,
`glass="subtle"` and `glass="strong"` retain their existing component contracts. Dense content and
destructive or status surfaces should remain opaque when transparency would weaken readability.

Override tokens in application CSS, which takes precedence over Lumen's cascade layers:

```css
[data-lumen-preset="glass"] {
  --brand: 260 70% 40%;
  --brand-solid: 260 70% 40%;
  --on-brand: 0 0% 100%;
  --ui-radius: 0.75rem;
  --ui-border-width: 1px;
  --ui-space-lg: 1.25rem;
  --ui-font: system-ui, sans-serif;
}
```

Keep foreground/background pairs readable when changing action colors. `--ui-border-width`
controls structural line borders; keyboard focus indicators remain independent. Radius and
spacing tokens customize components that consume those roles, rather than scaling text or touch
targets indiscriminately. A nested preset resets its own palette and surface appearance.

For generated configuration, use the public Core helpers:

```ts
import { createThemePreset, exportThemeCss } from '@santi020k/lumen-core'

const tokens = createThemePreset('default', {
  scheme: 'dark',
  overrides: { 'ui-radius': '0.75rem', 'ui-shadow-md': 'none' }
})
const css = exportThemeCss(tokens, '[data-product-theme]')
```

ThemeBuilder accepts preset buttons with `data-ui-theme-preset="default|glass|custom"`.
`custom` restores hue-generated colors. Use Manual mode for explicit action colors on a preset.
Number inputs with `data-ui-theme-radius-scale`, `data-ui-theme-spacing-scale` and
`data-ui-theme-border-width` adjust appearance and export the resulting tokens. Invalid numeric
values fall back to the preset's unscaled dimensions. Scales that overflow any derived dimension
also fall back as a group, preserving finite CSS values. The existing CSS and JSON exports include
appearance tokens; Figma export continues to export colors. The live
[theme playground](https://lumen.santi020k.com/docs/theme-playground) shows these controls.
Its Typography control starts at **Theme default**, preserving the preset's font. Choose
System sans, Editorial serif or Monospace only when you want to override that choice; switching
back to Theme default restores it in both the preview and exported CSS.

React's `useThemeBuilder` accepts controlled `preset`, `radiusScale`, `spacingScale` and
`borderWidth` options. `defaultPreset`, `onPresetChange`, `setPreset` and `getPresetProps` support
local or application-owned preset selection. Passing `undefined` to `setPreset` restores the
existing generated mode. Existing calls without a preset keep generated color behavior.

### Brand gradient fills

A brand gradient is a capability, not a theme. Aura and [generated palettes](#custom-palettes) can
paint filled brand surfaces with one; the default look and every other theme keep solid fills.

The web contract is one public custom property, `--ui-brand-fill`. It holds a full `<image>`,
normally `linear-gradient(<angle>deg, …)`, and is unset by default. Filled brand surfaces
keep `background-color: hsl(var(--brand-solid))` and layer the property as their
`background-image`, so with nothing set they render exactly as before. `--brand-solid` remains the
single brand color: focus rings, borders, links, text and charts keep using it, and it should sit
near the middle of the gradient.

To set one by hand, write the image on any scope. The value below is Aura's light gradient. Pair it
with a matching `--brand-solid` and `--on-brand`, and give the dark scheme its own value. For your
own colors, prefer a [palette](#custom-palettes) with `brandGradient`, which checks the label in
both schemes.

```css
.launch-hero {
  --ui-brand-fill: linear-gradient(135deg, hsl(262 72% 52%), hsl(245 67% 55%), hsl(222 82% 46%));
}
```

These surfaces take the gradient:

- Button in the primary and default variants, including icon-only buttons.
- Badge in the default tone.
- Switch when checked.
- The Progress bar and the Meter value.
- ScrollProgress and RouteProgress. Setting `--ui-scroll-progress-color` or
  `--ui-route-progress-color` replaces the gradient with that color.
- The SpeedDial trigger.
- Selected days in Calendar and RangeCalendar.

Checkbox, Radio, Slider (its native `accent-color` only takes a color), Pill, the Tabs indicator and
other thin marks stay solid. Disabled buttons keep their flat neutral fill, loading buttons keep the
gradient, and danger, success and other status tones stay solid. Fills don't change on hover; the
elevation step gives hover feedback. A nested `data-theme` section inside Aura brings its own colors,
so it shows its solid brand instead of Aura's gradient.

The solid fill returns automatically when the visitor asks for more contrast
(`prefers-contrast: more`), in forced-colors mode, and in any renderer that can't draw the image. Keep `--on-brand` readable along the whole gradient, not only at its ends: Aura's
label is checked at five points on each segment, in both Oklab and sRGB interpolation, and stays at
or above 4.5:1.

Native adapters carry the gradient in the named theme. Aura's `LumenBrandGradient` in SwiftUI and
Compose and `brandGradient` in React Native hold the angle and three stops, with `brandSolid` as the
fallback. Dioxus uses the same CSS as the web. GPUI themes and Figma variables hold only flat colors,
so they use `brandSolid`. ArkUI named themes also use the solid fill.

### Glow elevation

Named themes choose one of four elevation modes: `soft` blurred shadows (Luminous), `ring` 1px
outlines (Voltage, Studio and Dots), `offset` solid shadows (Signal) and `glow` (Aura). Glow lights raised
layers with brand-tinted light instead of only darkening below them:

- **Light scheme:** a brand-tinted 1px hairline, a short neutral contact shadow, and brand-tinted
  ambient light on the medium and large levels.
- **Dark scheme:** the same hairline, a lit top edge, and a centered brand bloom on the medium and
  large levels.

Cards use the small level, so they get the hairline without a bloom; menus, popovers and dialogs use
the larger levels. The glow follows `--brand-solid`, so a [palette](#custom-palettes) applied over
Aura changes the glow color along with the rest of the brand. The 1px hairline stays distinct from
the 2px focus outline. In SwiftUI and Compose it's `LumenThemeElevation.glow` and
`LumenThemeElevation.Glow`, in React Native `elevation: 'glow'`, and in GPUI `LumenElevation::Glow`.

### Dots

Import `styles/themes/dots.css` from your web adapter and set `data-lumen-preset="dots"`.
The [interactive example](https://lumen.santi020k.com/docs/dots) shows both schemes.

On the document root, Dots paints a faint grid on the canvas. Use `background-color` when
painting your own page so the grid remains visible. A scoped section keeps its own background.
Raised cards have a halftone edge. Dotted dividers, progress tracks and selection marks take
their colors from the nearest palette. Focus rings stay solid. Higher contrast and forced
colors remove decorative patterns.

Geist sets the interface text. Use `DotText` for short display words, `DotStatus` for feedback
and `DotProgress` for quantities. These components own their motion and reduced-motion behavior.
The preset itself needs no JavaScript.

Use `dotsTheme` from `@santi020k/lumen-react-native/themes/dots`, `LumenNamedTheme.dots` in SwiftUI,
`LumenNamedThemes.Dots` in Compose and ArkUI, or `LumenPreset::Dots` in Dioxus and GPUI.
Native themes use the shared colors and typography with the shape and elevation each adapter
supports. SwiftUI, Compose, React Native and ArkUI also draw the fading dot band on standard
cards. Web and these native adapters default to dotted skeletons in Dots. In SwiftUI and
Compose, increasing system contrast removes the card band and makes default skeletons solid.
An explicit solid or dotted pattern overrides the preset. Only the loading layer gets the
pattern, so revealed text and images stay clear.

### Motion character

Aura and Signal default to the expressive [motion intensity](visual-interactions.md#motion-intensity):
longer durations, a deeper press and a bouncy move spring. Studio defaults to calm: shorter
durations, a shallow press and no hover lift. Other presets move at standard intensity. A
`data-ui-motion` value on the root or a subtree overrides the preset default, and reduced motion
overrides both.

### Coordinated web density

Set `data-ui-density="compact|comfortable|spacious"` on an application root or a section to
coordinate control height, input padding, field gaps, card spacing, menu rows, and table cells.
Density is independent of the color theme and does not scale text or icons. The foundation
includes its scoped tokens, so the same attribute works with full or selective web styles.

```astro
---
import { Button, Card, Field, Input, Label } from '@santi020k/lumen-astro'
---

<section data-ui-density="compact">
  <Card>
    <Field>
      <Label for="workspace-name">Workspace name</Label>
      <Input id="workspace-name" value="Design team" />
    </Field>
    <Button>Save workspace</Button>
  </Card>
  <section data-ui-density="comfortable">
    <Card>Nested content uses comfortable spacing.</Card>
  </section>
</section>
```

| Density       | Default control height on desktop | Default card padding | Table cell padding |
| ------------- | --------------------------------- | -------------------- | ------------------ |
| `compact`     | 2.25rem                           | `lg` spacing         | 0.5rem × 0.75rem   |
| `comfortable` | 2.75rem                           | `inset` spacing      | 0.75rem × 1rem     |
| `spacious`    | 3.25rem                           | `2xl` spacing        | 1rem × 1.25rem     |

A nested density resets all density dimensions. Explicit component sizes, such as Input's
`visualSize` and Card's `density`, keep priority. On coarse-pointer devices or viewports up to
40rem, density scopes preserve at least 2.75rem targets for buttons, inputs, selects, and menu
options; input text uses 1rem to remain readable. Link-style buttons retain their inline layout.
Mobile record tables keep their existing layout. Outside a density scope, buttons and fields share
a 2.5rem height, which becomes 2.75rem on coarse-pointer devices and viewports up to 40rem, where
field text also grows to 1rem so iOS does not zoom the page on focus. Application CSS can still
override the public tokens.

Surfaces, overlays and the dividers inside them, such as cards, tables, dialogs, menus, accordions
and code blocks, use a line a step lighter than controls: the theme line mixed toward the surface.
Fields, checkboxes, switches, buttons and chips keep the full line. Override the surface line with
`--ui-surface-border-color`, or a card's with `--ui-card-border-color` and `--ui-card-shadow`.
High-contrast mode restores the full line, and Classic, Signal and Studio keep it everywhere. Focused fields
and open pickers draw a 2px brand edge with a soft halo attached to the field.

Readonly inputs remain focusable and selectable, with a muted surface.
Disabled inputs keep their native behavior and do not gain hover emphasis. Invalid controls
retain error borders during hover and show an error-colored focus ring; native validation
uses `:user-invalid` so untouched required fields do not show errors immediately. Always pair
invalid styling with a useful error message and `aria-describedby`. Menu and select options
use a visible keyboard outline distinct from the selected background.

### The santi020k website appearance

Lumen generates the named light and dark palettes from the shared website colors in
`@santi020k/theme/site.css`. Import the Lumen appearance once in your root layout, or use
the full Lumen stylesheet, which includes it. Primary actions use the site’s ink color. Violet
marks emphasized headings and focus. Small text uses the site’s lighter accent for dark links
and its soft ink for light captions so both stay readable on cards. Supply Montserrat in your
application for the site typography.

```astro
---
import { ButtonLink, Card, CardDescription, CardFooter, CardHeader, CardTitle, Eyebrow } from '@santi020k/lumen-astro'
import '@santi020k/lumen-astro/styles/themes/santi020k.css'
---

<html lang="en" data-theme="santi020k-light">
  <body>
    <Card as="article">
      <CardHeader>
        <Eyebrow>Selected work</Eyebrow>
        <CardTitle as="h2">Lumen UI</CardTitle>
        <CardDescription>One component library for three web frameworks.</CardDescription>
      </CardHeader>
      <CardFooter><ButtonLink href="/portfolio/lumen-ui/">Read the case study</ButtonLink></CardFooter>
    </Card>
  </body>
</html>
```

The ordinary Card becomes a flat sheet with a shorter lower-right corner. Primary actions use
surface-colored text on ink; secondary actions stay outlined.
Card titles, eyebrows and bare statistics follow the website's type hierarchy. An emphasized
phrase in a title uses violet; the rest stays in ink. For a landing
section, use a direct heading inside `Typography` and `Stack` or `Grid` with `gap="section"`
for 4.5rem between sections on mobile and 7rem from 48rem. Article prose keeps its own scale.
Increased contrast follows the visitor's system preference. Nested themes and preset previews
retain their component styling. No JavaScript or extra font request is required by the appearance.

For a future website migration, keep the stored light/dark preference and map it to the named
mode before first paint. Update site selectors that currently match the plain `dark` value.
Replace matching action, card and heading rules with the public components; keep routing, font
loading, page compositions, print styles and product imagery in the website. Do not load a second
root palette over Lumen. See the [web theme example](https://lumen.santi020k.com/docs/web#website-theme-title).

## Custom palettes

A palette changes colors only. `createLumenPalette` from `@santi020k/lumen-core` generates light and
dark semantic colors from one brand color, given as `#rrggbb` or `H S% L%` channels. Optional seeds
add an accent color, the neutral hue and its tint strength, and `actions: 'ink'` for monochrome
primary actions. Text and action pairs target 4.5:1 contrast; pass `contrast: 'AAA'` for 7:1.

```ts
import { createLumenPalette, exportLumenPaletteCss, lumenPaletteStarters } from '@santi020k/lumen-core'

const tide = createLumenPalette({ brand: '#0f6e74', neutralTint: 0.4 })
const tideCss = exportLumenPaletteCss('tide', tide)

const field = createLumenPalette(lumenPaletteStarters.field.seeds)
```

Load the exported CSS after the Lumen stylesheet and set `data-lumen-palette="tide"` on the root
or a section. One attribute covers both schemes: the palette follows the nearest light or dark
boundary. In engines without CSS `@scope`, repeat `data-lumen-palette` on every nested scheme or
preset boundary. It works on top of any style preset, so `data-lumen-preset="luminous"` with
`data-lumen-palette="tide"` keeps Luminous typography, shape and elevation with the Tide colors.
Chart colors stay with the theme.

Add `brandGradient` to give the palette a [brand gradient](#brand-gradient-fills). `brand` is the
first stop and `to` the last. The middle stop is the Oklab midpoint unless you pass `via`, and the
angle defaults to 135 degrees.

```ts
const dusk = createLumenPalette({ brand: '#7c3aed', brandGradient: { to: '#2563eb' } })
const duskCss = exportLumenPaletteCss('dusk', dusk)
```

A gradient never changes the 17 semantic colors: `brand-solid` and `on-brand` are chosen exactly as
without one, and the generator moves each stop's lightness until that label meets the contrast
target at every sampled point. The result gains `palette.gradient`, with a `light` and a `dark`
value, each an `angle` and three `stops`. `exportLumenPaletteCss` writes `--ui-brand-fill` for both
schemes. A palette without a gradient writes `--ui-brand-fill: initial`, so it never shows Aura's
gradient, or an outer palette's, under its own label color. `auditLumenPalette` reports any point
along the gradient where the label falls below the contrast target. `brandGradient` with
`actions: 'ink'` throws a `TypeError`, because an ink action can't also be a gradient.
`lumenPaletteToThemePack` keeps the fitted stops and angle for each scheme in `pack.brandGradient`.
CSS, [Figma variables](figma.md#theme-tokens) and the native theme exports use those values and
retain the solid fallback.

`lumenPaletteStarters` has four starting points, `field`, `clay`, `kinjar` and `studio`, based on
the retired Field, Clay and KinJar themes and the Lumen 5 Studio preset. They keep each theme's hues
and character, not its exact values. For a dense pro-tool look, use the Studio product theme
(`data-lumen-preset="studio"`). For a look closer to the Lumen 5 Studio preset, apply the `studio`
palette with ThemeBuilder's `elevation: 'flat'` and `radiusScale: 0.6`. For Figma and native apps, wrap a palette with
`lumenPaletteToThemePack(name, palette)` and pass the pack to `exportLumenThemePackFigma` or
`exportLumenThemePackNative`. See the [palette generator](https://lumen.santi020k.com/docs/palettes/).

## Named themes on mobile

For a custom light/dark pair, the [portable theme pack API](../packages/core/README.md#portable-light-and-dark-theme-packs)
retains colors and appearance tokens in validated JSON. It exports scoped web CSS, paired Figma
variables including numeric dimensions, and editable native theme configuration. Inspect the
returned unsupported-token list before using native output: CSS effects and typography do not
translate automatically, and the named SwiftUI/Compose APIs do not accept arbitrary spacing or
border overrides. Existing single-mode ThemeBuilder export remains compatible.

Paper pairs warm surfaces with serif titles. Luminous, Voltage, Signal and Studio match their web
themes and bundle their variable fonts: import `luminousTheme`, `voltageTheme`, `signalTheme` or
`studioTheme` from `@santi020k/lumen-react-native/themes/<name>`, or use `LumenNamedTheme.luminous`
in SwiftUI and `LumenNamedThemes.Luminous` in Compose. Studio also keeps its compact controls and flat
bordered cards on native, with `LumenNamedTheme.studio` and `LumenNamedThemes.Studio`. Aura bundles
Geist and keeps its gradient and glow on native: import `auraTheme` from
`@santi020k/lumen-react-native/themes/aura`, or use `LumenNamedTheme.aura` in SwiftUI and
`LumenNamedThemes.Aura` in Compose. React Native renders these fonts once the app registers them
and passes `fonts="bundled"` to `LumenProvider`; until then it keeps the system font. For generated
colors on native, see [custom palettes](#custom-palettes).
Classic keeps the Lumen 5 default look with bundled Montserrat: import `classicTheme` from
`@santi020k/lumen-react-native/themes/classic`, or use `LumenNamedTheme.classic` in SwiftUI and
`LumenNamedThemes.Classic` in Compose. Its success buttons keep a white label in light mode and a
dark label in dark mode.
The santi020k theme uses ink for filled primary actions and violet for emphasis and charts.
In light mode status labels use ink on pale surfaces. Success buttons use a white label in light mode
and a dark label in dark mode.
Each has a light and a dark palette. Use a named theme at the root or give a single section its
own theme. Let a child follow the parent scheme or pin its scheme for a reading view.
The application owns the user's appearance preference.

| Platform     | Follow the system at the root                                                                                                            | Pin a reading view to light                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| React Native | Import `santi020kTheme` from `@santi020k/lumen-react-native/themes/santi020k` and pass `definition={santi020kTheme}` to `LumenProvider`. | Import `paperTheme` from the matching `/themes/paper` entry and wrap the view in `<LumenThemeScope definition={paperTheme} scheme="light">`. |
| SwiftUI      | Apply `.lumenThemeScope(.santi020k)` to the root.                                                                                        | Apply `.lumenThemeScope(.paper, scheme: .light)` to the reading view.                                                                        |
| Compose      | Wrap the root in `LumenThemeScope(theme = LumenNamedThemes.Santi020k)`.                                                                  | Wrap the reading view in `LumenThemeScope(theme = LumenNamedThemes.Paper, darkTheme = false)`.                                               |

For a product theme such as Harbor, define its light and dark colors in your app. The adapter
READMEs show how to compose a typed definition and reuse it across screens:
[React Native](../packages/react-native/README.md), [SwiftUI](../packages/swift/README.md) and
[Compose](../packages/compose/README.md). Try the named themes in [Playground Settings](playgrounds.md#appearance-comparison).

## SwiftUI

```swift
let theme = LumenTheme(preset: .glass, scheme: .light)

LumenSurface {
    LumenText("Photo workspace", variant: .title)
    LumenCard(material: .glass) { LumenText("Supporting controls") }
}
.lumenTheme(theme)
```

`LumenAppearance` provides radius and spacing multipliers, border width, elevation metadata and
the recommended material. `LumenSurface` and `LumenCard` consume surface dimensions;
`LumenTextStyles` customizes body, caption, label and title fonts while allowing Dynamic Type.
Custom palettes can still use `colors.overriding(...)`; pass the preset's appearance when creating
the customized `LumenTheme`. Glass is explicitly selected per Surface or default Card and uses
SwiftUI's standard material where available; watchOS before 10 retains solid surfaces. Reduce Transparency and increased contrast select the solid palette
fallback. Status cards retain their solid semantic fill.

## React Native

```tsx
const theme = createLumenTheme('light', {
  preset: 'glass',
  colors: { brand: '#663399', brandSolid: '#663399', onBrand: '#FFFFFF' },
  radii: { md: 12 },
  spacing: { lg: 20 },
  fontSizes: { md: 18 },
  appearance: { borderWidth: 1 }
})

<LumenProvider theme={theme}>{children}</LumenProvider>
```

For the unmodified preset, use `<LumenProvider preset="glass" scheme="system">`.
Explicit `theme` takes precedence. Numeric theme scales now accept application values without
literal-type casts. The material is a recommendation; the adapter retains an opaque fallback
without adding a blur dependency. Applications that already own a native blur surface can compose
Lumen controls inside it.

## Compose

```kotlin
LumenTheme(preset = LumenThemePreset.Glass) {
    LumenCard { LumenText("Photo workspace") }
}
```

Use `LumenThemeValues.preset(LumenThemePreset.Glass, isDark = false)` and `.copy(...)` for
application-owned colors or `LumenAppearance` values. Surface and Card consume radius and spacing
multipliers; Card uses the appearance border width. Existing Material typography and shapes remain
application-owned. A supplied `values` or Material color scheme retains precedence over preset
colors. Compose uses a solid material fallback; it does not blur its own content to imitate a
backdrop. Applications may compose their existing backdrop implementation around Lumen content.

## Qualification

Use the same representative controls to check every preset in light and dark, at phone and
desktop widths, with keyboard focus and state feedback. Glass needs a legible fallback when blur
is unavailable or transparency is reduced. Web and native materials intentionally use their
platform conventions; shared names do not promise identical pixels or Apple Liquid Glass effects.

For an interactive editor composition, use the [Studio media workspace recipes](studio-media-workspaces.md).
