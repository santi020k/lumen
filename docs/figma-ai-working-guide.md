# Lumen Figma Library — AI Working Guide

This is the operational guide for AI agents maintaining the Lumen Figma library. It records the
historical release baselines, the current working-source contract, safe editing conventions, audit procedures,
publishing workflow, and tool limitations discovered while preparing the library.

Use this guide for code-to-Figma library maintenance. For implementing a Figma design in code, use
[figma-design-to-code.md](figma-design-to-code.md) instead.

## File identity

- File: [Lumen UI Library](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9)
- File key: `luQW2pTQ3jGGxSFPAAsfa9`
- Team/project: `Lumen`
- Published first-release entry: `Components published`
- Named release-candidate snapshot: `Lumen UI Library v0.1.0 — Release Candidate 1`

Treat the file key and Figma node IDs as opaque identifiers. Copy them exactly; never derive or
guess them.

## Required Figma workflow

Before any Figma Plugin API write:

1. Load the `figma-use` skill.
2. Load `figma-generate-library` when changing variables, styles, components, variants, or library
   structure.
3. Inspect the target nodes before editing.
4. Make the smallest coherent mutation.
5. Query the changed nodes again and visually inspect representative instances.

Maintain canonical component and variable identities in the existing library. Build editable examples in the [Templates and Playgrounds companions](figma.md#design-files). Reuse linked library instances across files.

## Sources of truth

Use sources in this order:

| Concern                                     | Source of truth                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Public component catalog                    | [`registry/lumen.registry.json`](../registry/lumen.registry.json)                           |
| Figma component coverage and semantic roles | [`registry/figma-design-map.json`](../registry/figma-design-map.json)                       |
| Canonical Lumen theme values                | [`tokens/lumen.tokens.json`](../tokens/lumen.tokens.json)                                   |
| Web theme variables                         | [`packages/lumen/styles.css`](../packages/lumen/styles.css)                                 |
| Theme font catalog                          | [`fonts/lumen.fonts.json`](../fonts/lumen.fonts.json)                                       |
| Astro component appearance and behavior     | [`packages/astro`](../packages/astro)                                                       |
| Shared component contracts and metadata     | [`packages/core`](../packages/core)                                                         |
| santi020k theme values                      | Pinned `@santi020k/theme/site.css` and the generated Lumen theme stylesheet                 |
| Figma integration and Code Connect          | [figma.md](figma.md), [`figma.config.json`](../figma.config.json), and [`figma/`](../figma) |
| Brand voice and visual guidance             | [brand-guidelines.md](brand-guidelines.md)                                                  |

Use the release branch's canonical tokens and resolved CSS for each theme and color scheme.
Keep previously pinned website color modes compatible with existing frames. Compare the actual
Figma variables and styled instances with the matching release source before changing the contract.

## First-release baseline

The first release had the following verified baseline:

- 123 public component assets.
- 36 hidden icon-support components named `__IconAsset/*`.
- 159 top-level local component/component-set assets in total.
- 120 public assets with component properties.
- Three intentional property-free public assets: `ColorPicker`, `Slider`, and `GradientDivider`.
- 53 variables across three collections.
- 38 text styles.
- 8 effect styles.
- 59 nodes with prototype reactions and 63 reactions in total.
- No duplicate public asset names.
- No missing public component descriptions.
- No unused non-variant component properties.
- No visible detached solid paints.
- No variables missing descriptions or `WEB` code syntax.

After that publication, the library panel reported `No changes`. The historical count of
123 public assets excludes the 36 hidden icon components.

## Published v5 team library

On November 6, 2026, the Lumen project published the v5 team library. The source library
reported **No changes**. Both [companion files](figma.md#design-files) had the team library
enabled and reported **No updates available** with all pages selected.

- The catalog contains 196 registry families, six presentation sets and the preserved legacy Sonner asset.
  All 203 assets imported into Templates with their expected keys, variant counts and public properties.
- All 149 original asset IDs and 401 existing public property IDs were preserved.
- The library has 301 variables across Color, Radius, Effects, Theme and Foundations.
- The Analytics desktop frame resolved the expected canvas across six appearances in both schemes
  without losing the tested Button and Card overrides. React Native, SwiftUI and Compose Settings
  explicitly use Field and Dark from the published library.

For future updates, compare the live catalog with the release registry. Publish the team library,
accept applicable updates on all pages of both companions, and verify a new variable and component
from a consuming file. Record Community publication separately.

## Visual QA update

On November 13, 2026, a visual QA pass published 38 component changes with no invalid assets, and
both companions accepted the update on all pages. It fixed clipped and stacked variant sets,
spacing and contrast defects, unbound chart paints and stray Inter text. That structural audit
returned 239 assets (203 public, 36 hidden) with no missing descriptions or unused properties.

Keep these findings in mind for future passes:

- The library LineChart and BarChart are fixed sample drawings without axes or labels. Template
  charts stay as drawn artwork bound to chart tokens so their real data survives.
- Template status tables use the records layout on narrow screens, matching `StatusTable`.
- At that QA revision, the React Native, SwiftUI and Compose pages in Playgrounds were static
  captures of the running apps. The v6 source previews described below supersede those interiors;
  their version labels still follow each native package version.
- That published QA revision used Instrument Serif, DM Sans and Montserrat on companion covers.
  Current cover work follows the v6 brand guide; do not restore the historical font pairing as a rule.

## Published v5 Community file

On November 6, 2026, Santi020k updated the existing
[Lumen UI Library listing](https://www.figma.com/community/file/1662337342676541513), then titled
Lumen UI Library v5. The published thumbnail showed the v5 cover. The description and Getting Started page link to the
companion files. Following the public listing links while signed out exposed all six Templates
pages and the Web, React Native, SwiftUI and Compose pages in Playgrounds.

## Published v6 team library and Community files

On December 5, 2026, the Lumen project published the team library with the December 3 and
December 5 updates. Templates and Playgrounds accepted all updates on all pages, and no instance
lost its main component. After two successful publishes the library panel still listed 53 modified
components with no visible differences. Treat that list as a Figma display issue unless a component
comparison shows a real change.

The same day, Santi020k updated the three existing Community listings in place, so their likes,
users and earlier links carry over:

- [Lumen UI Library v6](https://www.figma.com/community/file/1662337342676541513/lumen-ui-library-v6) was renamed from Lumen UI Library v5, and its description was updated
  for v6. The old `lumen-ui-library-v5` address redirects to it.
- [Lumen Templates](https://www.figma.com/community/file/1700607667944072280/lumen-templates) and
  [Lumen Playgrounds](https://www.figma.com/community/file/1700608473577262170/lumen-playgrounds)
  keep their names, addresses and descriptions.

Each listing uses its file thumbnail, the v6 cover, and the four gallery images in the
[Community artwork](../apps/docs/src/assets/figma-community/README.md), exported on December 5. The
library cover's second gallery frame shows the eleven appearances. Figma Community pages refuse
scripted requests, so check listing links in a browser.

A follow-up library publish the same day closed the last UI-only items. The DataTable amount cells
use a new `Doc/body-numeric` text style, `Doc/body` with tabular lining figures, matching
`tabular-nums`. Option order now follows the code: Stack Gap runs None, Xs, Sm, Md, Lg, Xl, 2xl, 3xl,
Related, Group, Section; Card Variant runs Default, Interactive, Muted, Unstyled; ButtonLink Variant
runs Primary, Secondary, Outline, Ghost, Inline, Unstyled; and DeviceFrame lists Laptop, Desktop,
iPhone, Android, Tablet and then the legacy devices, with Tone Dark before Light. Templates accepted
the ButtonLink update; Playgrounds uses none of these components.

## V6 working-source update

The December 1–2, 2026 source update refreshed foundation values and local interface text styles for
v6 while preserving existing component and variable IDs. The original 203 public assets were
retained. Adding 38 registry families and `Button / Tone` brings the working catalog to 242 public
assets: 234 registry families, seven presentation sets and the preserved legacy Sonner asset.
The final source inventory confirms 303 top-level assets, including 61 private dependencies, and
893 variables. Its 816 component nodes include variants within 142 component sets; do not count
those variants as additional public assets. The earlier property audit covered 294 assets without
unused properties or missing descriptions; it remains historical evidence. Rerun that audit before
recording a new property count.

The December 5 working-source inventory has 247 public assets: all 239 registry families, the seven
presentation sets and Legacy/Sonner. It also has 63 private dependencies (310 top-level assets),
967 component nodes in 151 component sets, 1,123 variables and 12 effect styles. The property audit
found no unused properties and no missing public descriptions. Eight public assets have no component
properties by design: `ColorPicker`, `Slider`, `GradientDivider`, and the `CardFooter`, `DialogBody`,
`DialogFooter`, `DescriptionDetail` and `StatIcon` slot parts. Sheet (`Side=End|Start`) and
SectionHeader (`Size=Md|Sm`) became component sets. Their original components are the first
variants and keep their keys, which the plugin's `catalogFormerKeys` still resolves. The Card and
Dialog presentation sets now expose `Glass=False|True|Subtle|Strong`, and the plugin reads both that
axis and the older shapes.

A follow-up pass added the remaining v6 variant axes without removing variants or changing keys:
Graphic `Tone` and `Size`, Illustration and Backdrop `Tone`, LineChart `Dash`, and DeviceFrame
`Laptop`, `Android`, `Desktop` and `Tablet` devices with `Orientation` and `Tone`. DeviceFrame now
defaults to Laptop, Landscape and Dark, matching the code. Graphic and Backdrop gradients bind to the
brand or accent role, line chart areas fade from 20% of the series color, and the Backdrop sample
cards lost a raw teal overlay. Select, Combobox, Cascader, TreeSelect, DatePicker and
DateRangePicker triggers use the `color/line` border and `radius/sm`, and the open Select, Combobox,
Cascader and TreeSelect states add the brand focus ring. NativeSelect's default size is 40px, like
Input. Remaining Inter labels bind `font/body`; code, terminal and secret values keep the fixed mono
face. Catalog coverage does not establish complete runtime behavior parity.

The plugin API has no direct way to reorder variant values. Figma keeps that order separately
from layer order and appends a value when its last variant is renamed to a new name. Renaming each
value away and back, in the target order, rebuilds the list without changing variant names, keys or
defaults. A value with a single variant is renamed in place, so give it a temporary second variant
first. The API also can't set OpenType features, so tabular figures come from a text style edited in
the Figma UI.

The December 2 v6 team library was published, including chart palettes and axis gutters, surface-line and
Alert/Toast roles, and the latest radius, Badge and native-control alignment. Templates and
Playgrounds accepted all-page updates and show no pending library updates. The covers and gallery
images exported on December 2, 2026 were replaced by the December 5 exports recorded in
[Published v6 team library and Community files](#published-v6-team-library-and-community-files).

The December 3 working update retains the Themes specimen frame (`600:3`) on page `600:2` with
ten paired Light/Dark rows and 40 linked Button/Card instances (eleven rows and 44 instances after
the December 5 Aura row). Studio follows the current product
theme and Santi020k Mono has a new extension mode. Field, Clay and KinJar retain their identities
under Legacy modes and the separate migration reference (`811:604`). This update was published
with the December 5 team library and accepted by both companion files. Use the collection selectors described below. Main-theme
variable IDs and the pinned santi020k Color modes remain intact. Update existing variables in place
and keep linked instances and theme font bindings; do not recreate the library to refresh its look.

The December 5 working update re-resolved every Theme and Theme extension value from the release
CSS and corrected the drifted ones, including the Glass font (Inter). Two deviations are deliberate:
Lumen dark `on-danger` keeps the token-document value because the CSS override is a library bug, and
Paper's reading-heading weight keeps its declared 500 because of a `paper.css` specificity bug. The
update adds the Aura extension mode, the multi-layer elevation and brand-fill variables described
below, an Aura row and an Aura brand-fill/Shadow row in the Themes frame, and the component changes
from the v6 catalog audit. It was published on December 5 and accepted by both companion files.

The Library, Templates and Playgrounds covers use the canonical Open light vector logo, Inter
typography and the shared decorative artwork. Their navigation remains editable. Both companion
covers now bind to published Color roles; the hidden `Lumen 6 cover preview` collection is unused
historical staging and does not need removal. Templates and Playgrounds retain their published
component references. All six template families have refreshed editable desktop and mobile
compositions. Both companions have accepted the current published library update.

The working library exposes eleven appearances, including Aura and the optional Glass effect. The
native Playgrounds working file aligns menus with Lumen, Classic, Glass, Paper, Luminous, Voltage,
Signal, Studio, Aura and santi020k. On December 5 the native Theme mode `55:7` (formerly Legacy /
Field) was renamed Aura and re-pointed to new `Aura/*` palette variables; the unused `Legacy / Field/*`
palette variables remain. `native/color/actionFillStart|End` and `progressFillStart|End` drive a
135° gradient layer on primary actions and progress bars, equal to the solid fill outside Aura;
disabled actions stay solid. The Playgrounds Community listing includes it since December 5. All
published adapters share major 6; preview labels must still match their actual source revision.

Native Home and Settings, plus all six Examples and Components (Catalog) screens across React
Native, SwiftUI and Compose, are rebuilt editable source previews, not runtime captures. Catalog
previews include discovery controls and initial source sections; remaining component demonstrations
stay in the apps. Preview modes do not execute system appearance, platform actions, screen-reader
behavior or Dynamic Type. Theme typography follows the declared Inter, Geist, Montserrat, Manrope and
Bricolage Grotesque assignments, with Paper's Tinos heading substitute preserved. No Apple font spans remain: unused SF Symbols text placeholders
were removed while their visible editable Lumen vector substitutes stayed intact. Android keeps its
source font roles, and Compose uses documented Lumen icon substitutes. These design-preview choices
do not change the native runtime's platform fonts or icons. The Figma audit passed 42 native radius
and font checks and found no Apple or missing fonts across 728 text spans.

The four-option native State selectors and the Harbor segmented control use 8px horizontal padding
in Figma to show complete labels; the runtime source retains its 14px padding. This is a preview
adaptation.

The native string-variable audit resolved alternate preset/scheme text correctly in the API and SVG
export, while MCP raster screenshots retained the initial glyphs. Keep the variable/property bindings;
do not detach or hardcode alternate-mode text to compensate for this renderer limitation. The native
selling previews were exported from the matching Normal/Light default state.

The new `Reasoning`, `MessageActions` and `PromptSuggestions` sets reuse public Button/Icon
instances and inherited theme roles. Keep their source states and editable content; do not claim
that static shimmer, clipboard results, retry actions, feedback or prompt submission execute in
Figma. PromptSuggestions' Wide/Compact axis is a container example, not an API prop.

The source Button uses theme-aware paint roles for each prominence and semantic tone. Card borders
and both shadow layers follow resolved release CSS, including Signal's offset shadow and the second
Luminous/Kinjar outline shadow. Icon buttons keep their own size role, separate from the default
labelled button's height. Collapsible, CardHeader, Progress and ErrorState retain their original IDs
with responsive sizing; ErrorState has neutral surfaces and optional graphic, reference and actions.

## Page organization

Keep the library ordered as follows:

1. Cover, Getting Started, Foundations, Themes.
2. Glass Components and Icons.
3. After the first divider: Components, Form Controls, Content Primitives, Navigation Primitives, Data Display and Charts & Maps.
4. Overlays and Menus, Selection and Dates, Messaging and Layout, Rich Content and Tools, Media and AI Workflows.
5. After the second divider: Utilities.

New public components belong on the matching category page, inside the existing page frame and
layout system. Do not leave new components loose outside the page frame. Keep headings, explanatory
copy, specimen spacing, and component rows consistent with nearby sections.

Use:

- `Cover` for release identity and high-level status.
- `Getting Started` for consumption instructions and theme guidance.
- `Foundations` for color, radius, effect and typography references.
- `Themes` for the eleven supported paired appearance specimens using linked Button and Card
  instances, plus the Aura brand-fill and Shadow specimen row.
- `Icons` for the public icon specimen and icon guidance.
- Category pages for canonical component assets and their nearby specimens.
- `Utilities` for cross-cutting and helper primitives.

## Variables and themes

### Collections

- **Color** exposes public semantic roles. Light and Dark select the scheme and resolve through
  **Theme extension**. The two original santi020k modes retain their stored values for older designs.
- **Theme** retains ten identities: Lumen, Studio, Paper, Legacy / Field, santi020k, Glass, Classic,
  Legacy / Clay, Luminous and Voltage. Studio now matches the v6 product theme.
- **Theme extension** contains Inherit, Signal, Legacy / KinJar, santi020k Mono and Aura. Inherit
  remains the default alias to **Theme**. Public Light/Dark colors and shared font/radius roles use it.
- **Button tone** contains Default, Danger and Success. Its public paint roles forward through the
  selected appearance and color scheme. `Button / Tone` exposes a canonical nested Button; keep its
  prominence, size and content controls independent from the tone.
- **Radius**, **Effects** and **Foundations** hold dimensions, glass settings, fonts and shadow
  geometry. Use the public roles on component layers. Keep a description, suitable scopes and
  the matching web code syntax on every variable.

The current workspace enforces ten modes per collection. Preserve the ten existing **Theme** modes
and use **Theme extension** for Signal, santi020k Mono and Aura; do not delete or repurpose a main mode
to make space. Keep Inherit as the extension's default and preserve its aliases to the main
collection. This is the observed limit for this workspace, not a claim about every Figma plan.

Aura is a **Theme extension** mode whose values were resolved from the release CSS
(`styles/themes/aura.css`). Its brand gradient can't live in a COLOR variable, so filled brand
surfaces use two fills: the solid bound fill, then a `GRADIENT_LINEAR` paint at 135° whose three
stops bind `color/brand-fill/start|mid|end` (Button variants bind `button/default/fill-*`, which is
transparent in the Danger and Success tones). The stops are transparent outside Aura. Apply the same
pair to any new brand-filled surface, compute the transform for the node's size, and keep the solid
fill first. Disabled specimens keep the gradient; the CSS turns it off only for high contrast and
forced colors.

Elevation variables mirror each CSS shadow layer. Slot `1` reuses the original `sm`, `md`, `lg`,
`card` and `primary` variables (with shared `offsetX` and themeable `spread` added); further outer
layers are `sm-2`, `md-2`, `md-3`, `lg-2`, `lg-3`, `lg-4`, `card-secondary` and `primary-2`, and the
inset highlights are `sm-inset`, `md-inset`, `lg-inset`, `card-inset` and `primary-inset-1|2|3`
(color only; geometry is fixed in the style). Each slot has Theme and Theme extension Light/Dark
values, public `color/shadow/<slot>` and hidden `scheme/effect/shadow/<slot>/*` Color variables, and
`effect/shadow/<slot>/*` Foundations aliases. Unused layers are transparent with zero geometry. Bind
new effects to these layers or apply the `Shadow/*` styles; `Shadow/overlay` stacks sm and lg for
floating surfaces.

For a supported main appearance, set **Theme** to that appearance, **Theme extension** to
Inherit, and **Color** to Light or Dark. For Signal, santi020k Mono or Aura, select that extension
mode and use **Color** for its scheme. Children inherit these choices. A nested main appearance must
explicitly select Inherit to stop an inherited extension mode masking its **Theme** choice.

Test both schemes for all eleven supported appearances on real instances, including nested overrides and
editable component properties. Check the two pinned website colors separately. For new branded
frames use Theme=santi020k, Theme extension=Inherit, and Color=Light/Dark. See
[the file guide](figma.md#design-files) for designer instructions.

The core Lumen semantic names are:

`canvas`, `surface`, `surface-muted`, `surface-strong`, `line`, `ink`, `ink-soft`, `ink-muted`,
`brand`, `brand-solid`, `brand-soft`, `accent`, `success`, `warning`, and `danger`.

Use `color/on-danger` (`--ui-on-danger`) for text and icons on solid danger surfaces, including
destructive buttons and floating badges. Resolve its foreground from the matching release theme
and scheme instead of hard-coding white, dark ink or a canvas alias. The v6 canonical light
palette uses white on danger; dark and named-theme values must follow their own tokens. Verify
contrast on the actual resolved pair, including the retained website color modes.

## Typography

- Runtime default: `"Lumen Inter", "Inter", ui-sans-serif, system-ui, sans-serif`.
- Current canonical Figma interface family and local interface text styles: `Inter`.
- Preserve variable-bound theme typography. Classic retains Montserrat, Signal uses Bricolage
  Grotesque, and Luminous and Kinjar use Manrope according to their release sources. Aura uses
  Geist, the fifth bundled theme font, once it has a mode. Do not flatten those bindings to Inter
  when refreshing the default.
- Preserve intentional code specimens and their code-only style; the v6 interface-style migration
  excludes `Code/md`.
- Read the [font catalog](../fonts/lumen.fonts.json) and theme stylesheets before changing a family.
  Load the exact available Figma font style before editing text; style spelling can differ by family.
- Audit text-style counts after a change rather than treating the historical count as a v6 target.

## Effects and visual bindings

- The file contains 11 effect styles.
- Component fills, strokes, radii, and effects should bind to local variables or styles.
- Hidden accessibility labels may still be bound to semantic colors; hidden does not mean detached.
- QR codes should use `ink` for the modules and `canvas` for the background.
- Code-window traffic lights use `danger`, `warning`, and `success`.
- Skeleton and Spinner accessibility text uses a semantic ink token.
- Icon strokes nested inside destructive components must use `color/on-danger`, not a detached
  solid paint.

When auditing paints, distinguish intentionally non-solid content such as gradients and images from
detached solid colors. The release baseline had zero visible detached solid paints.

## Public components and hidden support assets

A canonical public asset is:

- A `COMPONENT_SET`, or
- A `COMPONENT` whose parent is not a `COMPONENT_SET`,
- Excluding names beginning with `__` or `.`.

The original 36 `__IconAsset/*` components and newer private helpers support instance swaps and
compositions. Keep all 61 private assets hidden and exclude them from public catalog coverage.

Do not count individual variants inside a component set as separate public assets.

## Component API conventions

- Mirror meaningful code props with Figma variant, text, boolean, or instance-swap properties.
- Use code-facing names and values. Example: `Variant=Destructive, Size=Sm` maps to
  `<Button variant="destructive" size="sm" />`.
- Bind every non-variant component property to at least one real descendant property.
- Remove dead properties that cannot affect the component.
- Do not share one text-property default across variants that must display different computed
  output. Number formats, timer states and character counts retain their own resolved text.
- Do not expose a shared instance-swap default when it replaces a nested variant selected by the
  parent. FeatureGrid Card items, reorder controls and testimonial emphasis must follow the outer
  variant while keeping nested content editable.
- After adding a specimen section, let its category page grow with content. A fixed parent height
  can clip valid component sets even when their own layout is correct.
- Keep component descriptions concise and include the relevant code component or prop vocabulary.
- Prefer component sets for state, size, orientation, and visual-variant axes.
- Use instance swaps for replaceable controls or icons.
- Use booleans for optional, show/hide, loading, and disabled content.
- Use text properties for editable labels, placeholders, titles, descriptions, and helper text.

Figma refuses to publish components with unused properties. During the first release, the following
were corrected:

- `Mentions`: bound `Placeholder`; removed the unused `Trigger` text property.
- `BackToTop`: bound `Text` in both state variants.
- `SkipLink`: bound `Text` in both state variants.
- `LanguageToggle`: bound `Label` in both state variants.

Do not recreate those dead bindings.

## Intentional property-free assets

`ColorPicker`, `Slider`, and `GradientDivider` intentionally have no properties in the release.
Their current artwork does not contain a meaningful editable text or swap target, and the available
Plugin API does not provide a general slot property. Do not add decorative or fake properties only
to make the property count non-zero.

## Prototyping and interactions

Interactive primitives should contain representative prototype behavior when the state transition
can be expressed safely in the library:

- Toggles and switches change state.
- Disclosures expand and collapse.
- Tabs switch the active tab.
- Selection controls change selected state.
- Menus and overlays open or reveal a representative panel.
- Theme controls demonstrate their mode/state behavior.
- Reveal-oriented utilities show the intended transition.

The release baseline contains 63 reactions on 59 nodes. This is not a
requirement that every component be interactive; static display primitives should remain static.

After editing reactions, test them in Present mode and confirm there are no links to temporary QA
pages or deleted nodes.

## Visual QA

For any theme or shared component change:

1. Create a temporary QA page or frame.
2. Place actual component instances, not reconstructed lookalikes.
3. Render the same grid in both schemes across all eleven supported appearances: eight main Theme modes
   with Theme extension=Inherit, then the Signal, santi020k Mono and Aura extension modes. Check nested mode resets and
   historical pinned colors separately.
4. Compare backgrounds, borders, primary text, muted text, brand actions, status colors, and danger
   surfaces.
5. Inspect focus, disabled, hover, selected, and open states where available.
6. Check text and icons on solid danger fills.
7. Delete the temporary QA page after the audit.

The release QA page was named `__Release QA` and was removed. A page with that name in the final
file is stale test material and should not be published.

## Reusable Plugin API audit

Run a structural audit before publication. The following pattern correctly counts public and hidden
assets and detects unused component properties:

```js
const startPage = figma.currentPage;
const seen = new Set();
const assets = [];

for (const page of figma.root.children) {
  await figma.setCurrentPageAsync(page);

  for (const node of page.findAllWithCriteria({
    types: ["COMPONENT", "COMPONENT_SET"],
  })) {
    if (node.type === "COMPONENT" && node.parent?.type === "COMPONENT_SET")
      continue;
    if (seen.has(node.id)) continue;

    seen.add(node.id);
    const definitions = node.componentPropertyDefinitions || {};
    const usedKeys = new Set();

    for (const descendant of node.findAll()) {
      for (const key of Object.values(
        descendant.componentPropertyReferences || {},
      )) {
        usedKeys.add(key);
      }
    }

    const unused = Object.entries(definitions)
      .filter(([, value]) => value.type !== "VARIANT")
      .map(([key]) => key)
      .filter((key) => !usedKeys.has(key));

    assets.push({
      id: node.id,
      name: node.name,
      hidden: node.name.startsWith("__") || node.name.startsWith("."),
      description: node.description || "",
      unused,
    });
  }
}

await figma.setCurrentPageAsync(startPage);

return {
  total: assets.length,
  public: assets.filter((asset) => !asset.hidden).length,
  hidden: assets.filter((asset) => asset.hidden).length,
  missingDescriptions: assets
    .filter((asset) => !asset.hidden && !asset.description)
    .map((asset) => asset.name),
  unusedProperties: assets
    .filter((asset) => asset.unused.length)
    .map((asset) => ({ name: asset.name, keys: asset.unused })),
};
```

Expected v5 team-release result:

```json
{
  "total": 239,
  "public": 203,
  "hidden": 36,
  "missingDescriptions": [],
  "unusedProperties": []
}
```

Also audit:

- Variable count and collection modes.
- Missing variable descriptions.
- Missing `codeSyntax.WEB`.
- Text-style and effect-style counts.
- Duplicate public names.
- Detached visible solid paints.
- Reaction node and reaction counts.
- Temporary pages and legacy specimens.

## Plugin API limitations and gotchas

- Use `await figma.setCurrentPageAsync(page)` to change pages.
- `loadAllPagesAsync` is not supported.
- `figma.getLocalComponentsAsync()` is not available in this environment.
- `figma.saveVersionHistoryAsync()` is not available.
- `PageNode.backgrounds` cannot be bound to variables. Figma throws
  `page backgrounds cannot be bound to variables`. Set every library page background to the exact
  resolved `color/surface-muted` Light RGB value instead, and re-sync it whenever that token
  changes.
- Version-history snapshots and library publication must be completed through the Figma UI.
- `figma.getNodeByIdAsync(id)` is file-wide. Calling it once for every page can produce duplicate
  audit output unless results are deduplicated.
- Preserve the starting page and restore it after a multi-page audit.
- Do not reuse stale accessibility element indexes when automating Figma in a browser. Query the
  current UI state after each action.
- Publication can take time. Wait for the progress counter to finish, then reopen the dialog and
  confirm it reports `Unchanged`.

## Publishing workflow

Before publishing:

1. Compare public assets with the release registry. Account separately for any legacy, internal or behavior-only assets.
2. Confirm no invalid assets, unused properties, missing descriptions, or duplicate names.
3. Confirm all intended variables, styles, and assets are selected.
4. Run the theme and scheme visual checks above and capture each completed page.
5. At the push or publication boundary, run the repository validations below under the active AGENTS.md policy.
6. Add concise release notes.

Figma UI paths:

- Version history: file-name menu → `Show version history` → `Add to version history`.
- Library publication: file-name menu → `Publish library…`.

If the publish dialog shows `Invalid assets`, expand it and fix every listed item. Do not publish by
excluding a canonical component to bypass validation.

After publishing:

1. Wait until the publishing progress completes.
2. Reopen `Publish library…`.
3. Confirm the dialog reports all intended items as `Unchanged`.
4. Check version history for the publication entry.
5. Remove temporary QA material.

## Code Connect

The local Code Connect setup uses the HTML parser, language `html`, and label `Lumen Astro`.

The initial templates are:

| Component     | Figma node | Template                                                    |
| ------------- | ---------- | ----------------------------------------------------------- |
| Button        | `6:69`     | [`figma/Button.figma.ts`](../figma/Button.figma.ts)         |
| Button / Tone | `748:375`  | [`figma/ButtonTone.figma.ts`](../figma/ButtonTone.figma.ts) |
| Input         | `14:21`    | [`figma/Input.figma.ts`](../figma/Input.figma.ts)           |
| Field         | `14:22`    | [`figma/Field.figma.ts`](../figma/Field.figma.ts)           |
| Card          | `14:27`    | [`figma/Card.figma.ts`](../figma/Card.figma.ts)             |
| Tabs          | `355:43`   | [`figma/Tabs.figma.ts`](../figma/Tabs.figma.ts)             |
| Dialog        | `45:12`    | [`figma/Dialog.figma.ts`](../figma/Dialog.figma.ts)         |

At the validation boundary, validate locally:

```bash
pnpm dlx @figma/code-connect@1.5.0 connect parse --config figma.config.json
pnpm exec tsc -p figma/tsconfig.json
```

Recheck [Figma’s Code Connect requirements](https://developers.figma.com/docs/code-connect/quickstart-guide/)
for the current plan and seat. Verify local mappings independently of Dev Mode publication.
Validate published mappings on an instance after the team library receives its release update.

## Repository validation

Follow the active [AGENTS.md](../AGENTS.md) validation budget. During local implementation, write
regression coverage and run required committed-source generators; defer builds, type checks, lint
and test suites until the push boundary. Rendered Figma inspection and screenshots are not deferred.
For an authorized push or publication, run the relevant checks from the repository root:

```bash
pnpm dlx @figma/code-connect@1.5.0 connect parse --config figma.config.json
pnpm exec tsc -p figma/tsconfig.json
pnpm run check:registry
pnpm --filter @santi020k/lumen test
pnpm --filter @santi020k/lumen typecheck
```

For a broad component or token release, also run:

```bash
pnpm run validate
```

If components, tokens, the root `README.md`, `docs/ai-usage.md`, or `llms.txt` change, regenerate
the MCP snapshot during implementation:

```bash
pnpm --filter @santi020k/lumen-mcp run generate
```

Documentation-only changes do not need a change file. User-visible package changes normally do.

## Change checklist

- [ ] Read `git status --short` and preserve unrelated work.
- [ ] Read the current code component and token sources.
- [ ] Compare the Figma asset to nearby canonical components.
- [ ] Keep the asset inside the correct page frame.
- [ ] Use semantic variables and published styles.
- [ ] Add only meaningful component properties.
- [ ] Bind every non-variant property.
- [ ] Add representative interactions when behavior benefits from a prototype.
- [ ] Test representative instances in both schemes for each theme, including nested scopes and legacy pins.
- [ ] Check accessibility contrast, focus, and disabled states.
- [ ] Run the structural Figma audit.
- [ ] Run repository validation at the required push or publication boundary; record deferred checks for local work.
- [ ] Publish only when the dialog has no invalid assets.
- [ ] Confirm the post-publication dialog reports `Unchanged`.
- [ ] Update this guide if the workflow or release baseline changes.
