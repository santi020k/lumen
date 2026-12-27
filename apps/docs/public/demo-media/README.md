# Docs demo media

[Documentation app](../../README.md) · [Brand guidelines](../../../../docs/brand-guidelines.md)

## What these files are

These images are **AI-generated** sample content for the media component examples. The scenes are
not real places and the portraits are not real people. Don't use them to represent a real person,
customer, or product photo.

`chime.mp3` is a nine-second chime that a script built from sine tones on 2026-12-25. No recording,
sample or generative audio model was used, so it has no C2PA manifest.

| File                    | Used by                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `lake-dusk.webp`        | Parallax, ImageComparison, AspectRatio, MediaFilmstrip, MediaThumbnail, studio workspace, editorial guide, DotImage |
| `lake-dusk-muted.webp`  | ImageComparison (before), studio workspace                                                                          |
| `coast-morning.webp`    | AttachmentPreview, MediaFilmstrip, MediaThumbnail, studio workspace, DotImage                                       |
| `highland-path.webp`    | MediaViewport, MediaFilmstrip, MediaThumbnail (error state)                                                         |
| `portrait-beard.webp`   | AnimatedPortrait                                                                                                    |
| `portrait-curly.webp`   | Avatar, component stress test                                                                                       |
| `portrait-glasses.webp` | Avatar, component stress test                                                                                       |
| `workspace-desk.webp`   | CoverImage                                                                                                          |
| `chime.mp3`             | DotWave, VoiceRecorder                                                                                              |

The [layout guide](../../src/pages/guides/design-with-lumen.astro),
[Design playground](../../src/pages/guides/design-playground.astro) and
[motion cover picker](../../src/components/MotionCoverPicker.astro) use the same original coast,
highland and lake WebP files for a fictional walk and field journal. The
[design gallery](../../src/components/ChallengeGallery.astro) and
[Cape Alder rail guide](../../src/components/challenges/Travel.astro) also use the original coast image.

## Provenance

The source images were generated on 2026-12-01 with Figma AI image generation (model
`gpt-image-2.5-flare`) in the private Figma file "Lumen docs demo media". Each source PNG carries an
OpenAI-signed C2PA manifest whose `c2pa.created` action declares the `trainedAlgorithmicMedia`
digital source type.

The WebP files here were resized and encoded with `sharp`. `lake-dusk-muted.webp` is the lake image
with lower saturation and contrast, so both sides of the comparison share one frame. Each WebP then
received its own C2PA manifest, made with `c2patool` 0.29. It names the source PNG as its `parentOf`
ingredient and records the `c2pa.transcoded`, `c2pa.resized` and, for the muted copy,
`c2pa.color_adjustments` actions. The parent's AI disclosure stays in the chain. The derivative
signature uses `c2patool`'s development certificate, so verifiers report
`signingCredential.untrusted`; the embedded OpenAI signature is unaffected.

Figma's acceptable use policy forbids removing or altering metadata that marks output as AI-made.
Check a file with:

```bash
c2patool apps/docs/public/demo-media/lake-dusk.webp
```

## Rules for changes

- Keep these files in `public/` and reference them by URL string (`src`, or `image` on
  `CoverImage`). Importing them through `astro:assets` or any other optimizer re-encodes them and
  drops the manifest.
- Don't edit, crop, or re-export a file in place. Regenerate it from the source PNG and sign it
  again.
- Write alt text that describes the scene. Keep person names fictional.

## Add or replace an image

1. Generate the image in the Figma file with the shared style: a calm, natural-light editorial
   photograph with soft contrast and cool blue-violet shadows, plus no people, text, logos or
   watermarks for scenes. Portraits are fictional people, head and shoulders, on a plain light-grey
   background.
2. Download the full-resolution PNG unchanged.
3. Resize and encode it to WebP with `sharp`: 1440 px wide for scenes, 640 to 800 px for portraits.
4. Sign the WebP with thumbnails turned off so the manifest stays near 30 KB:

   ```bash
   printf 'version = 1\n\n[builder.thumbnail]\nenabled = false\n' > c2pa.toml
   c2patool image.webp --settings c2pa.toml -m manifest.json -p source.png -o signed.webp
   ```

   `manifest.json` holds a `claim_generator_info` entry, the output `title` and `format`, and a
   `c2pa.actions` assertion that lists every edit made after generation.

5. Confirm that `c2patool signed.webp` reports `Valid` and a `parentOf` ingredient, then copy it here.
