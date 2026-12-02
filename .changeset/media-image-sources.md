---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-mcp": patch
---

Make media components predictable with any image source.

- **MediaThumbnail** is 9rem wide by default, set by the new `--ui-media-thumbnail-size` variable.
  A standalone thumbnail used to grow to its image's intrinsic width, so a 1440 px photo filled the
  row. `MediaFilmstrip` items use the same variable. To fill a grid cell as before, set
  `--ui-media-thumbnail-size: 100%` on the thumbnail or a parent.
- **CoverImage** (Astro) accepts a URL string for `image`, with `imageWidth` and `imageHeight` for
  its intrinsic size. Imported images still go through `astro:assets`.
- **CoverImage and AnimatedPortrait** (Astro) render a string source that Astro can't transform,
  such as a file in `public/` or a remote host outside `image.domains`, as a plain `img`. The file
  is served unchanged and keeps embedded metadata such as C2PA provenance. AnimatedPortrait used to
  wrap such files in `picture` sources labelled AVIF and WebP whatever their real format.
