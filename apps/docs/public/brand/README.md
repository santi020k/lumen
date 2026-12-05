# Brand assets

[Documentation app](../../README.md) · [Brand guidelines](../../../../docs/brand-guidelines.md)

## Lu idle master

`lu-idle-4x.png` is a 1280 × 1408 transparent master of Lu’s idle pose for marketing, slides, and
print. It is four times the size of the animation frames in `@santi020k/lumen/lu`, and the site
serves it at `/brand/lu-idle-4x.png`. Follow the Lu rules in the brand guidelines: keep the artwork,
proportions, and palette intact, and never use Lu in place of the logo.

Only the idle pose has a master. The thinking and celebration frames are still 320 × 352 cells in
the sprite atlas.

## Provenance

Lu’s artwork is AI-generated. On 2026-12-05 the idle still (`packages/lumen/mascot/lu-still.webp`,
320 × 352) was upscaled four times with Recraft Crisp Upscale through Figma Weave. The upscaler
flattened the image onto white, and its output carries a Figma Weave C2PA manifest whose
`c2pa.created` action declares the `trainedAlgorithmicMedia` digital source type.

The master restores transparency from the original still’s alpha channel, resampled with Lanczos
and with slightly tightened edges, and removes the white that the upscaler blended into edge
pixels. It then received its own C2PA manifest, made with `c2patool` 0.29. That manifest names the
Weave output as its `parentOf` ingredient and records the `c2pa.transcoded` and `c2pa.edited`
actions, so the AI disclosure stays in the chain. Neither signing certificate is on the default
C2PA trust list, so verifiers report `signingCredential.untrusted`.

Figma’s acceptable use policy forbids removing or altering metadata that marks output as AI-made.
Check the file with:

```bash
c2patool apps/docs/public/brand/lu-idle-4x.png
```

## Rules for changes

- Keep the master in `public/` and link to it by URL. Importing it through `astro:assets` or any
  other optimizer re-encodes it and drops the manifest.
- Don’t edit, crop, or re-export the file in place. Rebuild it from the Weave output and sign it
  again, with thumbnails turned off and the Weave output as the parent:

  ```bash
  printf 'version = 1\n\n[builder.thumbnail]\nenabled = false\n' > c2pa.toml
  c2patool lu-idle-4x.png --settings c2pa.toml -m manifest.json -p recraft-output.webp -o signed.png
  ```

- Confirm that `c2patool` reports `Valid` and a `parentOf` ingredient before you copy it here.
