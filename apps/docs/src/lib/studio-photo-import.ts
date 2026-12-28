import { type DotComposition, pictureCount } from '@santi020k/lumen-core/dot-studio'
import { photoControls } from './studio-photo-controls.js'
import { afterglowImageStyle } from './studio-presets.js'

export type StudioImageStyle = NonNullable<DotComposition['imageStyle']>

/** Reads the Import style choice. Anything unexpected falls back to Photo. */
export const readImageStyle = (value: unknown): StudioImageStyle => (value === 'afterglow' ? 'afterglow' : 'photo')

/** `?upload=1` (the homepage “Try your photo” link) moves focus to the image picker once. */
export const readUploadIntent = (url: URL) => url.searchParams.get('upload') === '1'

/** The same address without the upload request, so reloads and shared links don't repeat it. */
export const withoutUploadIntent = (url: URL) => {
  const next = new URL(url)
  next.searchParams.delete('upload')
  return `${next.pathname}${next.search}${next.hash}`
}

/** Images saved before import styles existed were sampled as photos. */
export const storedImageStyle = (art: Pick<DotComposition, 'imageStyle'>): StudioImageStyle =>
  readImageStyle(art.imageStyle)

const neutralGrading = (): Partial<DotComposition> => {
  const grading: Partial<DotComposition> = {}
  for (const { key, initial } of photoControls) grading[key] = initial
  return grading
}

/**
 * Settings for a freshly sampled image, merged over the current design so motion,
 * keyframes, duration and layers stay untouched.
 */
export const photoImport = (
  previous: DotComposition,
  data: { pixels: string; density: number },
  style: StudioImageStyle
): Partial<DotComposition> => {
  const count = pictureCount(previous.pixels)
  // Replacing a detailed source of the same style keeps its edits and density ratio.
  if (count && storedImageStyle(previous) === style)
    return { ...data, imageStyle: style, density: Math.round((data.density * previous.density) / count) }
  if (style === 'afterglow')
    return {
      ...data,
      ...afterglowImageStyle,
      tint: 0,
      colors: [...afterglowImageStyle.colors],
      imageStyle: 'afterglow',
      backdrop: 0,
      dispersion: 0
    }
  return {
    ...data,
    ...neutralGrading(),
    imageStyle: 'photo',
    scale: 1.2,
    size: 1.5,
    glow: 2,
    brilliance: 0.5,
    gesture: 'swirl'
  }
}
