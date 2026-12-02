It is easy for a design system to end up with two palettes: the one in the Figma file and the one in the stylesheet. They start identical and drift one hex value at a time. Lumen keeps one token source, has Figma and code read the same role names from it, and makes the remaining gaps visible instead of quiet.

## Where drift starts

Drift rarely starts with a decision. It starts with a convenience: a designer picks a color in a frame, an engineer copies the hex into a stylesheet, and from then on two values agree only by accident. A dark-mode adjustment on one side or a rename on the other, and the design file and the product disagree without anyone noticing.

Lumen's first guard is vocabulary. Components in code read seventeen semantic roles, such as `canvas`, `surface`, `ink`, `brand-solid`, `on-brand` and `danger`. The Figma library's **Color** collection exposes the same role names, and each variable carries its web CSS name as code syntax, so Dev Mode shows the variable an engineer will write. Two people can disagree about a hex value indefinitely. A role gives them something to agree on.

## One source, mirrored in Figma

The canonical values live in the repository, in `tokens/lumen.tokens.json`. Web stylesheets and the SwiftUI, Compose and React Native theme sources are generated from that document. The Figma library is maintained to match it: variables are updated in place from the release sources rather than recreated, so the component and variable IDs that existing design files depend on survive a refresh.

The mirror is checked where a check is possible. `registry/figma-theme-tokens.json` records the values the Figma **Color** collection should hold for the default Light and Dark modes and the two pinned santi020k modes, and `pnpm run check:figma-tokens` compares them with the resolved CSS in `packages/lumen/styles.css`. Named themes aren't in that contract; maintainers compare them with the token document by hand, and the documentation says so.

Appearances map to modes. The **Theme** collection holds ten: Lumen, Studio, Paper, Field, santi020k, Glass, Classic, Clay, Luminous and Voltage. The workspace that hosts the library allows ten modes per collection, so Signal and Kinjar live in a second **Theme extension** collection whose default, Inherit, forwards the main choice. [Six themes, one set of roles](/blog/six-themes-one-set-of-roles) describes how those themes are built in code. **Color** selects Light or Dark independently. A Themes page lays out twelve appearances in both schemes with linked Button and Card instances, so a designer can check a nested override before relying on it.

Some differences are documented rather than hidden. Paper's reading headings use a serif stack on the web; Figma uses Tinos as a stand-in.

## Custom themes travel as packs

When your palette isn't one of Lumen's, the interchange format is a portable theme pack: one validated JSON document that holds both modes.

```tsx
import {
  createLumenThemePack,
  createThemeBuilderTokens,
  exportLumenThemePackFigma,
  importLumenThemePackFigma
} from '@santi020k/lumen-core'

const pack = createLumenThemePack({
  name: 'Harbor',
  rootFontSize: 16,
  modes: {
    light: createThemeBuilderTokens({ hue: 215, scheme: 'light' }).tokens,
    dark: createThemeBuilderTokens({ hue: 215, scheme: 'dark' }).tokens
  }
})

// Paired Light and Dark variables for a design-tool adapter.
const collection = exportLumenThemePackFigma(pack)

// After design review, the collection returns as a validated pack.
const reviewed = importLumenThemePackFigma(collection)
```

The export contains semantic colors, dimensions converted to pixels using the pack's explicit `rootFontSize`, and CSS-only values such as shadows and font stacks as strings. Those strings still need a mapping to Figma effect or text styles; they aren't executable.

The return trip is where the guard matters. Unchanged values come back exactly, with their original HSL channels and CSS units. Edited colors come back as HSL after Figma's 8-bit rounding, and edited dimensions as pixels. The importer validates names, variable types, value bounds and CSS safety before anything reaches a stylesheet or native code. The same pack exports scoped CSS and React Native, SwiftUI or Compose configuration, and the [portable theme packs page](/docs/theme-packs) runs these exports in the browser. It is a file format: it doesn't read or write a live Figma file.

## From frame to components

In the other direction, the rule is role over name and component over div. A filled rectangle with a label is a `Button` whatever the layer is called; a bordered group of content is a `Card`; a text node paired with an input rectangle is a `Field`. Colors map to roles. A color that matches no role is a conversation with the design owner, not a hard-coded hex. Auto layout becomes flex or grid, fixed frame widths are treated as canvas artifacts, and hover, focus and disabled states come from the components rather than exported CSS.

The same rules are machine-readable in `registry/figma-design-map.json`, so a coding agent connected to the Figma MCP server can apply them after pulling a node's design context, screenshot and variable definitions. Component variants are named after code props. `Variant=Destructive, Size=Sm` in the library corresponds to:

```astro
<Button variant="destructive" size="sm">Delete project</Button>
```

Code Connect templates for Button, Input, Field, Card, Tabs and Dialog live in the repository's `figma/` directory. Publishing them requires the components in a published team library and an eligible seat under Figma's [Code Connect requirements](https://developers.figma.com/docs/code-connect/).

## The plugin's review step

Lumen for Figma turns a selected frame or instance into a starter for Astro, React, Web Components, React Native, Jetpack Compose or SwiftUI on iPhone and Mac. Its flow has three steps: **Setup**, **Design review** and **Handoff**. In Setup you choose the target, the Lumen release your project uses and, for web targets, a project appearance. The default is the Lumen 6.0.0 preview contract, with 5.0.0 and 4.4.0 retained for web. **Use project appearance** keeps your own palette.

Design review is where a second palette gets caught. The plugin matches components by their library keys, never by layer name alone, so a renamed instance still matches and a detached copy is flagged for review. It reports every visible solid paint that isn't bound to a variable, and every color variable it doesn't recognize, across the whole selection. Custom layers stay in the handoff and are explicitly left out of the starter. Image and gradient fills don't need a solid-color binding.

The handoff records the target package version, structure, layout values, visible text, component properties, paint-variable names and findings, ready for a coding agent working in your repository. The plugin runs offline: its manifest declares no network access, no model runs inside it, and it doesn't modify the selection. You decide what to share. It builds from the repository and loads in Figma desktop as a development plugin; the [Figma page](/docs/figma) has the current setup.

## Who owns what

One source only works if everyone knows which side of it they edit.

Designers own:

- Composition and hierarchy, built from linked library instances rather than detached copies.
- Variable bindings for every solid paint, and the appearance choice through **Theme**, **Theme extension** and **Color**.
- Proposed palette changes, made in an exported collection so they return through validation.

Engineers own:

- The token source: Lumen's token document for built-in themes, or your committed theme pack for a custom one.
- Behavior the plugin deliberately doesn't infer: actions, validation, data, routes and authorization.
- Accessibility and contrast in the rendered application, in both schemes.

Both own the role vocabulary and the review findings. A color that seems to need a new role is a conversation about the library, never a one-off hex in a frame or a stylesheet.

Start with one screen. Open the [Lumen UI library](https://www.figma.com/community/file/1662337342676541513) on Figma Community to get your own copy, build a frame only from linked instances and bound variables, and run it through the plugin's design review. When that review reports no unbound paints or unknown variables, every color in the frame is a role your code already has. The [Figma page](/docs/figma) and the [component catalog](/docs/components) cover the rest.
