# Homepage social previews

`home-desktop.webp` is a complete capture of the real `HomeWorkbench` at a 1100 × 1400 CSS-pixel
viewport and 2× device scale. This responsive layout removes the quick-add rail and uses the
compact navigation, giving the dashboard more room in the social image. No product controls
are removed or recreated for the capture. The development toolbar is hidden.

`home-mobile.webp` captures the real `/templates/commerce-dashboard` at a 390 × 844 CSS-pixel
viewport and 3× device scale. It shows the complete viewport, including the navigation, store
summary, and sales chart. Only the documentation preview toolbar and development toolbar are hidden.

Both images were captured December 3, 2026, from the local Lumen 6 docs server, in Lumen light
mode with reduced motion. They contain illustrative product data and are encoded losslessly.

With the docs server running, refresh from the repository root:

```bash
LUMEN_OG_PREVIEW_CHANNEL=chrome node apps/docs/scripts/capture-og-home.mjs
```

Use `LUMEN_OG_PREVIEW_URL` for another local server. Both screens retain their complete captured
bounds and original aspect ratios inside decorative device frames. The visual is labeled
"Desktop + mobile web" because these are responsive web products.

The homepage card renders its original 1200 × 630 composition as vectors at 2400 × 1260 and
exports lossless WebP. This avoids enlarging an already rasterized card and preserves small UI
labels and chart lines. `getSocialImageSize` supplies the same dimensions to the generator,
Open Graph metadata, and structured data, including pages that reuse the homepage image.

Other social cards continue using the shared README web preview. After refreshing this asset,
regenerate the social images from a current docs build.
