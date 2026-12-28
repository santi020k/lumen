# Figma Integration

Lumen connects Figma and code through semantic theme tokens, Code Connect mappings, and an offline
plugin for inspecting a selection and preparing a web or native handoff.

For the reverse direction — implementing Figma designs with Lumen components — see
[figma-design-to-code.md](figma-design-to-code.md) and the machine-readable mapping in
[`registry/figma-design-map.json`](../registry/figma-design-map.json).

AI agents maintaining the library itself should follow the reusable
[Figma AI working guide](figma-ai-working-guide.md).

## Figma plugin

Lumen for Figma 7.2 defaults to 7.2.0 for Astro, React, Web Components, React Native, Android
Compose and SwiftUI on iPhone or Mac. The 7.1.0 and 7.0.0 targets remain selectable. Verify the installed
version before using a starter. The [target tables](../apps/figma-plugin/README.md) list earlier
versions. Web exports for v6 and v7 include named appearances, santi020k Mono, brand palettes and
independent Button tones. The Dots appearance requires web 7.1 or later. Native handoffs for v7
describe the Swift mirror, Compose modules and React Native subpaths. The plugin recognizes canonical library keys and maps properties for supported
components. Other recognized components become named placeholders for manual review.

Native packages share the Lumen major with the web packages, with independent minor versions; see [shared major versions](../CONTRIBUTING.md#shared-major-versions).
Native exports support linked components including labels and checkboxes, text and nested layouts. Unmapped components and
custom layers stay in the handoff with review findings.

The seven export targets share a three-step flow: **Setup → Design review → Handoff**. Select one
frame or instance, choose the target, installed version and project appearance in Setup, then choose
**Inspect selection**. Select a finding to zoom to the layer in Figma. Choose **Open handoff**
and inspect **Design data** before saving individual files or using **Export all** for a ZIP.
Figma client storage remembers export settings between sessions. Changing the selection or export settings clears the previous output.
The plugin runs offline; review selected text before sharing it with an agent. See
[setup, component coverage and version compatibility](../apps/figma-plugin/README.md).

Plugin 7.2.0 remains a local build until its Community submission is approved. Its bundled version
choices do not establish npm, Maven or Swift tag availability. The design files, Figma plugin, AI plugin and framework packages have
separate publication steps; the [AI client guide](https://lumen.santi020k.com/docs/mcp/clients)
covers the ChatGPT, Codex and Claude Code plugin.

GitHub Actions prepares the versioned ZIP, revision and checksum for desktop verification. Community submission and installation verification follow the [publication checklist](../apps/figma-plugin/README.md#figma-community-publication). The Community links below open the three design files.

## Design files

Open a Community listing to get your own copy, or use the working file to inspect the source.

| Community resource                                                                                  | What you can do                                                                                                                  | Working file                                                              |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Lumen UI Library v6](https://www.figma.com/community/file/1662337342676541513/lumen-ui-library-v6) | Explore reusable components, variables and [theme specimens](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=600-3). | [Library source](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9)     |
| [Lumen Templates](https://www.figma.com/community/file/1700607667944072280)                         | Adapt one of six desktop and mobile layouts from the [template gallery](https://lumen.santi020k.com/templates).                  | [Templates source](https://www.figma.com/design/DX5clPFAvKTjrSe4wyfMe3)   |
| [Lumen Playgrounds](https://www.figma.com/community/file/1700608473577262170)                       | Compare web and native screens with the [running playgrounds](playgrounds.md).                                                   | [Playgrounds source](https://www.figma.com/design/G0NjJ4eAci1013PaLmseXI) |

The [Community artwork](../apps/docs/src/assets/figma-community/README.md) contains each cover and its four gallery screenshots.

The working library source uses the v6 foundation values and Inter text styles while preserving
existing component and variable IDs. Its 247 public assets cover 239 of the 242 registry component
families, plus seven presentation sets and the preserved legacy Sonner asset. Banner, WorkspacePanel and
SiteFooterGroup still need live assets. The [local installer](../apps/figma-plugin/library-v7/README.md)
adds their editable source components using existing library styles and variables. The December 5 update added
SearchDialog, SearchDialogTrigger, DialogForm, InlineEdit and SidebarTrigger. The source has 310
top-level assets in total, including 63 private dependencies, and 1,123 variables. Sheet and
SectionHeader are now component sets with Side and Size axes. Glass treatments use a `Glass` variant
axis on Attachment, Empty, Calendar, Sidebar and the Card and Dialog presentations, replacing the
earlier `Surface` axis and Card's combined Glass variants. Instance overrides keyed on the old names
need review after the library update. Graphic, Illustration, Backdrop and DeviceFrame have `Tone`
axes, DeviceFrame adds Laptop, Android, Desktop and Tablet devices with an `Orientation` axis, and
LineChart has a `Dash` axis.
Catalog presence does not imply that every runtime interaction is reproduced in Figma. Motion,
timers, route loading and platform actions use documented static states.

The December 2 v6 team-library update added chart palettes, surface borders, separate Alert/Toast
treatments and the latest radius, Badge and native-control alignment. The December 3 theme
reconciliation made Studio match the product theme, added Santi020k Mono, and separated retired
theme specimens into a legacy migration reference.

The December 5 update brings the library to the Lumen 6 release design: an Aura appearance,
multi-layer elevation styles, the Aura brand gradient on filled brand surfaces, theme values
re-resolved from the release CSS, and the component changes from the v6 catalog audit. On
December 5, 2026 the team library was published with the December 3 and December 5 changes, and
Templates and Playgrounds accepted all updates on all pages.

The three Community listings were updated in place the same day, with v6 covers and four new
gallery images each. The library listing is now titled Lumen UI Library v6. Its earlier
`lumen-ui-library-v5` address redirects to the same listing, so likes, users and existing links
carry over. The Templates and Playgrounds addresses are unchanged.

The working library theme sheet supports eleven appearances, including Aura and Glass as an
optional effect. The native Playgrounds working file previews ten playground themes: Lumen,
Classic, Glass, Paper, Luminous, Voltage, Signal, Studio, Aura and santi020k. On December 5 the
legacy Field mode became Aura, with Geist type, its palette, and gradient-filled primary actions and
progress bars; the unused Legacy / Field palette variables remain for migration references. The
Playgrounds Community listing includes this update. This describes the preview controls, not the
full native adapter theme API.
Home and Settings, plus all six Examples and Components (Catalog) screens across React Native,
SwiftUI and Compose, are rebuilt editable source previews, not device captures. Figma Light/Dark
preview modes do not execute the app's System/Light/Dark preference, accessibility settings or
platform interactions. See the [native theme APIs](appearance-presets.md#named-themes-on-mobile)
for adapter-specific configuration.

Native preview typography follows the React Native, SwiftUI and Compose theme font assignments,
using Inter, Geist, Montserrat, Manrope and Bricolage Grotesque. Paper retains Tinos as a Figma heading
substitute, and editable Lumen vector icons stand in for native symbol glyphs. Those substitutions
do not change runtime font registration or platform icons. Native elevation remains a design-reference
approximation; the previews do not establish equivalent runtime shadows or material behavior.

During earlier alternate-mode checks, the MCP raster renderer retained initial selector labels,
while API and SVG text resolved the selected string variables correctly. The December 2 native
selling previews used the then-current Normal/Light default. The December 3 working-file update
restores all default frames to Lumen/Light.

The current Figma workspace allows ten modes per collection, so appearances use two selectors:

| Appearance                                                           | Theme                                     | Theme extension |
| -------------------------------------------------------------------- | ----------------------------------------- | --------------- |
| Lumen, Studio, Paper, santi020k, Glass, Classic, Luminous or Voltage | Choose that appearance                    | Inherit         |
| Signal                                                               | Keep the underlying Theme, normally Lumen | Signal          |
| santi020k Mono                                                       | Keep the underlying Theme, normally Lumen | santi020k Mono  |
| Aura                                                                 | Keep the underlying Theme, normally Lumen | Aura            |

Set **Color** to Light or Dark independently. **Theme extension → Inherit** is the default and
forwards values from **Theme**. Signal, santi020k Mono and Aura override that underlying appearance.
Child instances inherit the selectors; when nesting a main theme inside an extension appearance,
explicitly set **Theme extension → Inherit** on the nested frame as well as its **Theme**.
Public Light/Dark colors and shared font and radius variables resolve through this extension.

The **Studio** Theme mode now follows the Lumen 6 product theme: pure grays, ink actions, blue
selection, Inter, 4/6/8px radii and 32px desktop controls. Token values were derived from the rendered
source, including button tone and card treatments. Existing main-variable identities were preserved.
The retired Field, Clay and KinJar modes are labelled **Legacy** and their specimens live in the
[legacy migration reference](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=811-604).
They are not supported v6 named themes; use their palette starters when migrating.

The **Aura** product theme (`data-lumen-preset="aura"`) is the **Theme extension → Aura** mode:
Geist, 8/12/20px radii, violet surfaces and brand-tinted glow elevation, resolved from
`styles/themes/aura.css`. Figma COLOR variables can't hold a gradient, so each filled brand surface
keeps its solid fill and adds a 135° linear gradient layer whose three stops bind
`color/brand-fill/start`, `mid` and `end`, matching `--ui-brand-fill`. The stops are transparent in
every other appearance, so the solid fill shows. Button variants bind `button/default/fill-*`
instead: the brand fill in the Default tone, transparent for Danger and Success. The release CSS
turns the gradient off for high contrast and forced colors; Figma has no such switch.

Shadow styles mirror the release elevation tokens layer for layer. `Shadow/sm`, `Shadow/md` and
`Shadow/lg` hold up to two, three and four outer layers plus the dark-scheme inset highlight.
`Shadow/card` and `Shadow/primary-button`, the solid Button bevel, follow the same rule, and
`Shadow/overlay` stacks the sm and lg layers for dialogs, sheets, popovers and menus. Every layer
binds theme variables, so a layer an appearance doesn't use resolves transparent; Signal's offset
shadow binds `offsetX`. The pinned santi020k Color modes keep their original single-layer values.

The existing santi020k Light and Dark **Color** modes retain their pinned values for older designs.
For a new branded frame, use **Theme → santi020k**, **Theme extension → Inherit**, and
**Color → Light** or **Dark** to change its colors, type and corner treatments together.

The [Themes specimen](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=600-3)
contains eleven appearance rows, each paired in Light and Dark, with 44 linked Button and Card
instances, and an Aura row of brand-filled controls and Shadow samples. Use these instances to
compare the source update and check inherited or nested modes.

**Button tone** is independent of the appearance and color scheme. Use the
[Button / Tone presentation](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9?node-id=748-375)
for Default, Danger or Success, then edit its nested Button's variant, size, label, icon, loading
and disabled controls. The plugin exports the wrapper as one Button with its supported `tone` prop.
Default preserves the selected variant's normal colors, including the destructive variant.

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

Computed examples such as `FormattedNumber`, `Timer` and `CharacterCount` keep their format/state
variants distinct. Their displayed output is editable text; Figma does not execute number formatting,
countdowns or character counting. Composite families expose nested reusable instances. Change a
nested instance's content without replacing the structural variant selected by its parent.

`Reasoning`, `MessageActions` and `PromptSuggestions` include editable source states and nested
Button/Icon instances. Streaming shimmer is a static frame; clipboard actions, retries, feedback,
prompt submission and accessibility announcements remain runtime behavior. PromptSuggestions'
Wide/Compact variants demonstrate container widths, not a code prop.

Chart components share categorical series, sequential and diverging scales, axis, grid,
reference, selection and tooltip roles. Use the semantic variables when adapting a chart.

## Theme Tokens

Use a portable theme pack to export a complete light/dark pair from the current Core API:

```ts
import {
  createLumenReadingThemePack,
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
const auraLibrary = exportLumenThemePackFigma(createLumenReadingThemePack('aura'))
const designTokens = exportThemeDesignTokens(light)
```

Each mode in `exportLumenThemePackFigma` includes variables and three derived style lists.

- `textStyles` maps the 11 type roles to a font family, weight, pixel size and percentage leading.
  Fluid roles retain the upper size as `maxFontSize`. The pack's `rootFontSize` scales the sizes.
- `paintStyles` contains the brand gradient, when supplied, with its angle, colors and variable
  bindings. Solid packs have an empty list.
- `effectStyles` describes the three glow elevations with the mode's brand color, depth and edge.
  Apply these styles to raised layers that use glow. Exporting them leaves flat surfaces alone.

Import reads the variables. Regenerate the derived styles after editing variables. To prepare
a named pair, use `createLumenReadingThemePack('aura')` or `createLumenReadingThemePack('mono')`.
The names identify the CSS palettes, type families and radii. Component styling and density
still come from the matching theme stylesheet.

`exportThemeDesignTokens` returns design-token JSON, including semantic colors as hex values,
for token importers. The single-mode `exportThemeFigmaVariables` API was removed in Lumen 6; migrate
to the paired theme-pack exporter.

For a [palette with a brand gradient](appearance-presets.md#brand-gradient-fills), pass
`lumenPaletteToThemePack('Harbor', palette)` to the same exporter. Each mode includes three opaque
`COLOR` variables named `color/brand-fill/start`, `color/brand-fill/mid` and `color/brand-fill/end`
and a `FLOAT` named `appearance/brand-fill/angle` in CSS degrees. Bind the colors to the 0%, 50%
and 100% stops of a linear gradient above the solid fill. Use the exported paint descriptor to
create the paint in the design tool. Keep all four variables in
both modes and check label contrast after editing the colors.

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
[`figma/`](../figma) cover `Button`, `Button / Tone`, `Input`, `Field`, `Card`, `Tabs`, and `Dialog`.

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
