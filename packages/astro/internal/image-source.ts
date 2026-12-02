/**
 * Whether Astro left a string image source untransformed.
 *
 * `getImage` returns the authored URL for files in `public/` and for remote hosts outside
 * `image.domains`. Components render those as a plain `img`, so the file is served byte for byte
 * (keeping embedded metadata such as C2PA provenance) and no `picture` source claims an AVIF or
 * WebP variant that Astro never produced.
 */
export const isLumenImageUntransformed = (source: string, resolved: Readonly<{ src: string }>): boolean =>
  resolved.src === source
