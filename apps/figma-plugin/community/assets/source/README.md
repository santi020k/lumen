# Figma listing artwork sources

These assets support the draft Lumen for Figma 7.0.0 listing. The renderer reads the major
version from the plugin's package manifest. The screenshots show the local preview.

## Shared foundations

`shared-foundations.png` was generated on December 1, 2026 with the built-in
image generation tool. The tool reported no model identifier. It used no reference images
and has an opaque background. The source was copied unchanged from the generated output.

The image is decorative artwork, not a screenshot of the plugin or evidence of its capabilities.
Add the canonical Open light logo and live product captures through the listing generator.

Generation prompt:

> Editorial background artwork for the Lumen UI v6 Figma plugin, landscape 16:9.
> An understated tactile still life expressing shared foundations becoming precise interfaces.
> Cool near-white matte studio floor and wall, seamless and softly lit. Three compact architectural
> blocks with rounded rectangular corners, precise alignment and deliberate spacing: graphite,
> cool-white ceramic, and a translucent violet panel. One tiny warm amber sphere supplies a point
> of light. Place the arrangement in the right third with clean negative space on the left for
> typography added later. Minimalist product photography, ceramic and frosted-glass textures,
> physically plausible contact shadows and soft studio illumination. No UI, text, logos, devices,
> mockups, letters, watermark, neon, chrome, rainbow glass, or busy scenery.

## Plugin captures

`plugin-inspector-light.png` and `plugin-inspector-dark.png` were captured on December 20, 2026
from the plugin's local Vite preview at `http://127.0.0.1:4349/` with Playwright and Chrome.
The viewport and PNG output were 480 × 800 pixels at a device scale factor of 1. Reduced motion
was enabled and the light or dark color scheme was emulated. Both states used the Lumen 7.0.0
Astro target and fit the viewport width without horizontal scrolling.

The light capture shows Setup with the Project/Light/Dark starting-mode selector and
**Brand palette → Custom color** set to `#0f766e`, with no field focused.
The dark capture shows Design review after **Inspect selection** with the default settings.
Both use the unmodified `settingsFixture` in `apps/figma-plugin/src/fixtures.ts`, named
“Workspace settings” by the preview. The visible preview footer identifies this illustrative data.
No Figma file is connected, no private design data is shown, and these captures do not establish
Figma host verification. The source captures retain their captured pixels; the listing generator scales and frames
them in `workflow.png` alongside explanatory copy.

Refresh both captures after changing the plugin interface, then rerun the listing generator in
[the listing instructions](../../LISTING.md#images). Keep the viewport, appearance, fixture and state
consistent, and inspect the resulting workflow image before publication.

## Logo and palettes

The generator uses the path-based Open light mark and wordmark from
`apps/docs/public/icon.svg` and `apps/docs/public/logo.svg`. The logo's CSS color variables are
resolved for the light artwork; its geometry is unchanged.

`themes.png` shows selected light palettes. Lumen comes from
`registry/figma-theme-tokens.json`; Classic, Paper, Voltage, Signal and Studio come from the
`readingThemes` extension in `tokens/lumen.tokens.json`. The five swatches are `surface`,
`surface-muted`, `ink`, `brand-solid` and `accent`. Card backgrounds use `canvas`.

## Listing fonts

The `fonts/` directory contains three static Latin Inter subsets generated from the repository's
canonical `fonts/inter/Inter.ttf`. They retain the SIL Open Font License in `fonts/OFL.txt`.
Satori cannot consume that variable font directly; these subsets preserve the approved typeface
without substituting another font or adding a renderer dependency.

Regenerate only after changing the canonical font, using Python 3.11+ and FontTools 4.69.1:

```bash
python apps/docs/scripts/generate-figma-listing-fonts.py
```

The script fixes every variable axis to its default except weight, which is 400, 600 or 700.
It retains Latin characters, punctuation and arrows needed by the English listing artwork.
The main listing generator uses these committed subsets and requires no Python environment.
