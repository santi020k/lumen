# Figma Integration

Lumen connects Figma and code through semantic theme tokens, Code Connect mappings, and an offline
plugin for inspecting a selection and preparing a web or native handoff.

For the reverse direction — implementing Figma designs with Lumen components — see
[figma-design-to-code.md](figma-design-to-code.md) and the machine-readable mapping in
[`registry/figma-design-map.json`](../registry/figma-design-map.json).

AI agents maintaining the library itself should follow the reusable
[Figma AI working guide](figma-ai-working-guide.md).

## Figma plugin

Lumen for Figma 1.1.0 exports an Astro component, React TSX component or Web Components HTML fragment with its app setup and structured handoff. The default **6.0.0 preview** adds the current named appearances and independent Button tones. Select retained **5.0.0** for its selective styles and appearances or **4.4.0** for full adapter CSS. The 4.4.0 release uses Astro 4.4.0 and the published React and Elements 4.3.0 adapters. The plugin matches 21 components by library key, including controls, editorial content, timelines and reveal groups. Review detached instances, custom layers, responsive behavior and application actions before integration.

Native previews use React Native **4.3.0**, Android Compose **5.0.0** and Swift **v6.0.0** for iPhone or Mac. The selector also retains React Native and Compose 4.1.0 and Swift v5.0.0. Candidate labels describe bundled APIs, not public artifact availability.
Native exports support linked components including labels and checkboxes, text and nested layouts. Unmapped components and
custom layers stay in the handoff with review findings.

The seven export targets share a three-step flow: **Setup → Design review → Handoff**. Select one
frame or instance, choose the target, installed version and project appearance in Setup, then choose
**Inspect selection**. Review the findings before choosing **Open handoff**. Copy the framework setup
alongside the starter. Changing the selection or export settings clears the previous output.
The plugin runs offline; review selected text before sharing it with an agent. See
[setup, component coverage and version compatibility](../apps/figma-plugin/README.md).

Plugin 1.1.0 remains a local candidate. Its bundled version choices do not establish npm, Maven or
Swift tag availability. The design files, Figma plugin, AI plugin and framework packages have
separate publication steps; the [AI client guide](https://lumen.santi020k.com/docs/mcp/clients)
covers the ChatGPT, Codex and Claude Code plugin.

GitHub Actions prepares the versioned ZIP, revision and checksum for desktop verification. Community submission and installation verification follow the [publication checklist](../apps/figma-plugin/README.md#figma-community-publication). The Community links below open the three design files.

## Design files

Open a Community listing to get your own copy, or use the working file to inspect the source.

| Community resource                                                                                  | What you can do                                                                                                                  | Working file                                                              |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Lumen UI Library v5](https://www.figma.com/community/file/1662337342676541513/lumen-ui-library-v5) | Explore reusable components, variables and [theme specimens](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=600-3). | [Library source](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9)     |
| [Lumen Templates](https://www.figma.com/community/file/1700607667944072280)                         | Adapt one of six desktop and mobile layouts from the [template gallery](https://lumen.santi020k.com/templates).                  | [Templates source](https://www.figma.com/design/DX5clPFAvKTjrSe4wyfMe3)   |
| [Lumen Playgrounds](https://www.figma.com/community/file/1700608473577262170)                       | Compare web and native screens with the [running playgrounds](playgrounds.md).                                                   | [Playgrounds source](https://www.figma.com/design/G0NjJ4eAci1013PaLmseXI) |

The [Community artwork](../apps/docs/src/assets/figma-community/README.md) contains each cover and its four gallery screenshots.

The working library source now uses the v6 foundation values and Inter text styles while preserving
existing component and variable IDs. This source update has not been published to the team library
or Community; the v5 Community listing above remains the last recorded public release. The update
refreshes foundations and theme specimens, and does not establish full v6 component-catalog parity.

The current Figma workspace allows ten modes per collection, so appearances use two selectors:

| Appearance                                                                        | Theme                                     | Theme extension |
| --------------------------------------------------------------------------------- | ----------------------------------------- | --------------- |
| Lumen, Studio, Paper, Field, santi020k, Glass, Classic, Clay, Luminous or Voltage | Choose that appearance                    | Inherit         |
| Signal                                                                            | Keep the underlying Theme, normally Lumen | Signal          |
| Kinjar                                                                            | Keep the underlying Theme, normally Lumen | Kinjar          |

Set **Color** to Light or Dark independently. **Theme extension → Inherit** is the default and
forwards values from **Theme**. Signal and Kinjar override that underlying appearance. Child
instances inherit the selectors; when nesting one of the ten main themes inside Signal or Kinjar,
explicitly set **Theme extension → Inherit** on the nested frame as well as its **Theme**.
Public Light/Dark colors and shared font and radius variables resolve through this extension.

The existing santi020k Light and Dark **Color** modes retain their pinned values for older designs.
For a new branded frame, use **Theme → santi020k**, **Theme extension → Inherit**, and
**Color → Light** or **Dark** to change its colors, type and corner treatments together.

The [Themes specimen](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=600-3)
contains twelve appearance rows, each paired in Light and Dark, with 48 linked Button and Card
instances. Use these instances to compare the source update and check inherited or nested modes.

The variables expose web CSS names in Dev Mode. The [appearance guide](appearance-presets.md)
documents the matching runtime choices and component-level glass treatment. Paper reading headings
use Tinos in Figma as a substitute for the web serif fallback. The
[base and website token contract](../registry/figma-theme-tokens.json) covers the two Lumen and two
pinned website color modes; it is not the complete appearance catalog. Compare each named theme
with the canonical token document and its resolved release CSS, preserving its font bindings.

The component catalog includes editable text, boolean, instance-swap, and variant properties where
the code API has a meaningful match. `Button`, for example, provides 24 `Variant` x `Size`
combinations plus editable label, icon, loading, and disabled properties. Variant names mirror code
props, so `Variant=Destructive, Size=Sm` corresponds to
`<Button variant="destructive" size="sm" />`. Interactive primitives also include representative
prototype transitions for toggles, disclosures, tabs, selection controls, menus, theme controls,
and reveal behavior.

Chart components share categorical series, sequential and diverging scales, axis, grid,
reference, selection and tooltip roles. Use the semantic variables when adapting a chart.

## Theme Tokens

Use a portable theme pack to export a complete light/dark pair from the current Core API:

```ts
import {
  createLumenThemePack,
  createThemeBuilderTokens,
  exportLumenThemePackFigma,
  exportThemeDesignTokens
} from '@santi020k/lumen-core'

const light = createThemeBuilderTokens({ hue: 215, scheme: 'light' }).tokens
const dark = createThemeBuilderTokens({ hue: 215, scheme: 'dark' }).tokens
const pack = createLumenThemePack({
  name: 'Harbor',
  rootFontSize: 16,
  modes: { light, dark }
})

const figmaVariables = exportLumenThemePackFigma(pack)
const designTokens = exportThemeDesignTokens(light)
```

`exportLumenThemePackFigma` returns matching named variables in Light and Dark modes: semantic
colors, numeric dimensions in pixels, and preserved CSS-only values as strings. The pack's
explicit `rootFontSize` converts rem dimensions. Strings for shadows, motion and font stacks
require a consumer mapping to appropriate Figma styles; they are not executable expressions.
`exportThemeDesignTokens` returns design-token JSON, including semantic colors as hex values,
for token importers. The single-mode `exportThemeFigmaVariables` API was removed in Lumen 6; migrate
to the paired theme-pack exporter.

Keep the validated JSON pack as the interchange source of truth. `serializeLumenThemePack` and
`parseLumenThemePack` preserve its original values and units. To return a reviewed collection from
a design-tool adapter, call `importLumenThemePackFigma(collection)`. The exported collection keeps
`rootFontSize` and each variable's `cssValue`; unchanged values round trip exactly. Edited COLOR,
FLOAT and STRING values take precedence over that metadata. A changed dimension becomes pixels,
and a changed color becomes HSL; Figma color exports round RGB channels to 8-bit values. Both modes
must retain matching known names and variable types. Import validates edited values before they
reach web CSS or native code.

Exporting or importing this offline collection format does not read or write a live Figma file.
See the
[portable theme pack examples](../packages/core/README.md#portable-light-and-dark-theme-packs)
for web and native consumer configuration.

## Component Mapping

Figma Code Connect connects published design components in Dev Mode to real Astro snippets from
this repo. The root [`figma.config.json`](../figma.config.json) and initial templates in
[`figma/`](../figma) cover `Button`, `Input`, `Field`, `Card`, `Tabs`, and `Dialog`.

The project uses the HTML parser with the `Lumen Astro` label:

```json
{
  "codeConnect": {
    "include": ["figma/**/*.figma.ts"],
    "exclude": ["**/dist/**", "**/node_modules/**"],
    "parser": "html",
    "label": "Lumen Astro",
    "language": "html"
  }
}
```

Validate the templates without publishing:

```bash
pnpm dlx @figma/code-connect connect parse --config figma.config.json
```

Publishing the mappings requires the Figma components to be published as a team library and the
account to have an eligible Dev or Full seat under the current [Code Connect requirements](https://developers.figma.com/docs/code-connect/quickstart-guide/). Once those prerequisites
are available, run the official Code Connect publish command and verify each mapping from an
instance in Dev Mode.

Official references:

- [Figma Code Connect](https://developers.figma.com/docs/code-connect/)
- [Figma Code Connect config](https://developers.figma.com/docs/code-connect/api/config-file/)
- [Figma variables](https://developers.figma.com/docs/rest-api/variables/)
