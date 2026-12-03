# Homepage social preview

`home-desktop.webp` is a complete capture of the real `HomeWorkbench` at a 1100 × 1400 CSS-pixel
viewport and 2× device scale. This responsive layout removes the quick-add rail and uses the
compact navigation, giving the dashboard more room in the social image. No product controls
are removed or recreated for the capture. The development toolbar is hidden.

Captured December 3, 2026, from the local docs server in the primary checkout at `123e8ee15`,
in Lumen light mode with reduced motion. The screenshot contains illustrative product data.

With the docs server running, refresh from the repository root:

```bash
LUMEN_OG_PREVIEW_CHANNEL=chrome node apps/docs/scripts/capture-og-home.mjs
```

Use `LUMEN_OG_PREVIEW_URL` for another local server. The script exports WebP at quality 92.
The homepage card pairs this desktop capture with the existing real SwiftUI pie-chart screen
at `public/native-components/apple/pie-chart.webp`. Both screens keep their complete contents
and original aspect ratios inside decorative device frames. The native capture's provenance
is maintained in `src/data/native-component-captures.json`; it is not a mobile browser mockup.

Other social cards continue using the shared README web preview. After refreshing this asset,
regenerate the social images from a current docs build.
