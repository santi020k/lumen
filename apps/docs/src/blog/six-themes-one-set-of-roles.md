Paper, Luminous, Voltage, Signal, Studio, Classic, Mono and Aura are Lumen's eight named themes, and they look nothing alike on purpose. Every one of them is built from the same seventeen semantic roles, so a component never needs to know which theme it is in. This post covers where the themes are stored, what each one changes and how they stay readable in light and dark.

## Roles, not colors

Every Lumen component reads color through a role: `canvas`, `surface`, `surface-muted`, `surface-strong`, `line`, `ink`, `ink-soft`, `ink-muted`, `brand`, `brand-solid`, `brand-soft`, `on-brand`, `accent`, `success`, `warning`, `danger` and `on-danger`. A Button fills with `brand-solid` and labels with `on-brand`. A Card sits on `surface` and draws its edge with `line`. No component says "burgundy" or "indigo."

A theme is a set of values for those names plus a few appearance decisions. It can't add a role or rename one. That constraint lets a Paper article and a Voltage dashboard share every component, and it turns a theme switch into a stylesheet import and an attribute instead of a migration. [Semantic tokens that survive every theme](/blog/semantic-tokens-that-survive-every-theme) explains why the roles are named by job; this post is about what a theme may change around them.

## One document, every platform

The themes live in the canonical token document, `tokens/lumen.tokens.json`, under the `readingThemes` extension. Each entry holds a light palette, a dark palette and three corner radii. The newer product themes add typography and shape settings. Here is Signal's entry with its two color palettes omitted:

```json
{
  "signal": {
    "radii": { "sm": 6, "md": 10, "lg": 14 },
    "serifHeadings": false,
    "typography": {
      "font": "bricolage-grotesque",
      "headingWeight": 800,
      "headingTracking": -0.035
    },
    "controlShape": "rounded",
    "elevation": "offset",
    "borderWidth": 1.5,
    "density": "comfortable"
  }
}
```

`pnpm run generate:platform-tokens` reads that extension and writes the generated blocks in `packages/lumen/styles/themes/<name>.css`, the SwiftUI `LumenNamedTheme` definitions, the Compose `LumenNamedThemes` object and the React Native theme entries. The generator rejects an unknown theme name, a color that isn't an opaque HSL value, an invalid radius, a font missing from the catalog, or a heading weight outside that font's range. A check mode fails when a generated file has drifted from the source.

Paper arrived in Lumen 5. Luminous, Voltage and Signal are new in Lumen 6, Studio returns as a full product theme instead of a color-only preset, and Classic keeps the Lumen 5 default look as an opt-in theme. Aura and Mono complete the set. All eight follow the same rules.

## Eight characters

**Paper** is for reading: warm ivory surfaces, a burgundy action color and nearly square corners of about 3.5px. Headings in Prose and Typography, card titles and dialog titles switch to a serif stack. Tabs lose their filled track and mark the selected tab with an underline, so the text leads. Dark mode moves to espresso surfaces with a rose action.

**Luminous** pairs cool neutrals with a cyan-teal action and a violet accent. Headings use Manrope at weight 700, buttons become pills, corners grow to 10/14/20px, and shadows carry a faint tint of the brand color.

**Voltage** is for dense tools: graphite neutrals, electric indigo actions, a lime accent, Inter headings at 600 and tighter 6/8/12px corners. Shadows become 1px rings, stat values and table cells use tabular numbers, and controls are compact on fine pointers while coarse pointers keep 44px targets.

**Signal** is the expressive one: a warm light canvas, vermilion actions, a cobalt accent, Bricolage Grotesque headings at weight 800, 1.5px ink borders and solid offset shadows. A pressed button settles into its shadow, unless the visitor prefers reduced motion.

**Studio** is the quiet tool theme: pure gray surfaces, ink-black primary actions, and a blue brand kept for links, selection, focus and the first chart series, with a violet accent for the second. Corners tighten to 4/6/8px, cards drop their shadow, elevation becomes a 1px ring and Inter headings sit at weight 600. Like Voltage it is compact on fine pointers and keeps 44px targets on coarse ones, but it stays monochrome, flatter and squarer.

**Classic** is the Lumen 5 default, kept as an opt-in theme: warm paper neutrals, deep teal actions, Montserrat headings at weight 700 and 6/10/12px corners.

**Mono** sets the interface in JetBrains Mono: gray surfaces, near-black primary actions, a teal brand for selection, square corners, flat cards and compact controls that keep 44px targets on coarse pointers.

**Aura** is the lit one: a faintly violet canvas, a violet-to-blue gradient on filled brand surfaces, a coral accent, Geist headings at weight 600, 8/12/20px corners and a brand-tinted glow for elevation.

The brand guidelines treat three of these as starting points for whole screens: Voltage or the default for product work, Paper for editorial pages and Signal for expressive surfaces. They are directions, not additional theme names.

## Type and shape

After color, typography is the most visible way a theme changes character, and it is also where a theme most easily leaks into its surroundings. Lumen keeps fonts in a separate catalog, `fonts/lumen.fonts.json`. It lists Inter, Manrope, Bricolage Grotesque, Montserrat, Geist and JetBrains Mono, each under the SIL Open Font License and each with SHA-256 checksums for its variable font and its latin and latin-ext WOFF2 subsets. A theme refers to a font by catalog id, never by file path.

On the web, each themed stylesheet declares its face under a private family name such as `Lumen Manrope`, with `font-display: swap`. An app that already loads Manrope keeps its own copy, and the browser fetches a theme's font only when text in that theme renders. SwiftUI and Compose bundle the same variable fonts. React Native ships the files and leaves registration to the host app; until then, and on Android without registered static weights, text uses the system font.

Shape follows the same pattern. Control shape (rounded or pill), elevation (soft, ring, offset or glow), border width and density each accept a short list of values that the generator validates. When you nest another preset inside Luminous, Voltage or Signal, the nested section starts again from the foundation font, borders, shadows and density instead of inheriting half of its parent's personality.

## Contrast in both schemes

Each theme defines its own dark palette; none is an automatic inversion. Some decisions only make sense in the dark. Seven of the eight switch `on-brand` to a dark label in dark mode, because their dark actions are lighter fills; Classic keeps the white label Lumen 5 used. Signal draws its offset shadows in the `line` color, so the same graphic edge becomes a pale offset on charcoal.

`scripts/named-themes.test.mjs` checks every named theme in both schemes. It requires 4.5:1 for `ink` on `canvas`, `surface` and `surface-muted`, for `ink-soft` and `ink-muted` on `surface`, for the labels on brand, danger and success fills, and for success, warning and danger text on `surface`. It measures the 8-bit hex values the native adapters receive rather than the HSL source, so rounding can't push a pair below the threshold.

Scheme resolution is part of the design. Each stylesheet resolves private values at the nearest `data-theme` or `data-lumen-scheme` boundary, maps them to the public roles at the preset boundary, and sets `color-scheme` as it goes. That is how a light Paper article and a dark Voltage panel share one page:

```astro
---
import { Button, Card, CardContent, CardHeader, CardTitle } from '@santi020k/lumen-astro'
import '@santi020k/lumen-astro/styles/themes/paper.css'
import '@santi020k/lumen-astro/styles/themes/voltage.css'
---

<html lang="en" data-theme="lumen-light">
  <body>
    <article data-lumen-preset="paper">
      <Card>
        <CardHeader><CardTitle as="h2">Margin notes</CardTitle></CardHeader>
        <CardContent><Button>Continue reading</Button></CardContent>
      </Card>
    </article>
    <section data-lumen-preset="voltage" data-lumen-scheme="dark">
      <Card>
        <CardHeader><CardTitle as="h2">Usage this week</CardTitle></CardHeader>
        <CardContent><Button>Export report</Button></CardContent>
      </Card>
    </section>
  </body>
</html>
```

To check your own scopes, `inspectLumenTheme` from `@santi020k/lumen-core` runs the core text and action pairs against the rendered DOM. Treat it as a floor: focus rings, hover states, charts and overlays still need a rendered review.

## Choosing, and keeping Classic

Start from the interface, not the brand color. Voltage suits tables and dashboards where aligned numbers matter, and Studio suits pro tools that want quieter, denser screens. Paper suits long reading, Luminous is a bright general-purpose look, and Signal suits launches and marketing pages.

On native platforms the names carry over. SwiftUI scopes a theme to a view and can pin its scheme:

```swift
ReaderView()
  .lumenThemeScope(.paper, scheme: .light)
```

Compose wraps a subtree:

```kotlin
LumenThemeScope(theme = LumenNamedThemes.Signal) {
  LaunchScreen()
}
```

React Native imports `signalTheme` from `@santi020k/lumen-react-native/themes/signal` and passes it to `LumenProvider` as its `definition`.

If you are upgrading and aren't ready to review a new appearance, set `data-lumen-preset="classic"`. Lumen Classic keeps the Lumen 5 look: warm paper, deep teal actions, Montserrat and 6/10/12px corners, with Lumen 6's accessible status colors. It restores the appearance, not removed APIs. The [Classic guide](/docs/classic) covers web and native setup, and the [v5 to v6 migration guide](/docs/migrations/v5-to-v6) covers the rest of the upgrade.

Open **Choose theme** in the docs header and move between Paper, Voltage and Signal on the same page: the components and their markup stay where they are. When you want a theme of your own, the [theme playground](/docs/theme-playground) and the [web theme guide](/docs/web/themes) start from the same seventeen roles.
