import type { NativeComponentCapture } from '../data/native-component-captures'

/** A still image shown in place of the Expo web iframe until a reader asks for it. */
export interface NativeLivePreviewPoster {
  alt: string
  /** Short label that marks the image as a capture, not the live preview. */
  badge: string
  /** Where the capture came from, such as the renderer or device. */
  caption: string
  height: number
  src: string
  width: number
}

export interface NativeLivePreviewLabels {
  frameTitle: string
  loadLabel: string
  openLabel: string
}

interface NativeLivePreviewSourceOptions {
  componentName?: string | undefined
  embedded: boolean
}

interface NativeLivePreviewLabelOptions {
  componentName?: string | undefined
  platformLabel: string
}

export const nativeLivePreviewPath = '/native-previews/react-native-live/index.html'
export const nativeLivePreviewPlaygroundHref = '/docs/react-native/playground'

export const getNativeLivePreviewSource = ({ componentName, embedded }: NativeLivePreviewSourceOptions): string => {
  const search = new URLSearchParams({ embed: String(embedded), scheme: 'light', theme: 'lumen' })

  if (componentName !== undefined) search.set('component', componentName)

  return `${nativeLivePreviewPath}?${search.toString()}`
}

/** The standalone page that shows the same preview, used when the poster can't load it in place. */
export const getNativeLivePreviewFallbackHref = (slug?: string): string =>
  slug === undefined ? nativeLivePreviewPlaygroundHref : `/docs/react-native/demos/${encodeURIComponent(slug)}`

export const getNativeLivePreviewLabels = ({
  componentName,
  platformLabel
}: NativeLivePreviewLabelOptions): NativeLivePreviewLabels => {
  const subject = componentName ?? `the ${platformLabel} component gallery`

  return {
    frameTitle:
      componentName === undefined
        ? `${platformLabel} interactive component gallery`
        : `${componentName} interactive preview`,
    loadLabel: `Load interactive preview of ${subject}`,
    openLabel: `Open interactive preview of ${subject}`
  }
}

export const getNativeLivePreviewCapturePoster = (
  capture: Pick<NativeComponentCapture, 'alt' | 'device' | 'height' | 'src' | 'width'>
): NativeLivePreviewPoster => ({
  alt: capture.alt,
  badge: 'Captured example',
  caption: capture.device,
  height: capture.height,
  src: capture.src,
  width: capture.width
})

const posterPreviewSelector = '[data-native-live-preview="poster"]'

/**
 * Swaps a poster for the iframe kept in its inert template and moves focus to the iframe.
 * Returns the inserted iframe, or undefined when the preview was already loaded or is incomplete.
 */
export const loadNativeLivePreview = (preview: HTMLElement): HTMLIFrameElement | undefined => {
  if (preview.dataset.nativeLivePreview !== 'poster') return undefined

  const poster = preview.querySelector('[data-native-live-preview-poster]')
  const template = preview.querySelector<HTMLTemplateElement>('template[data-native-live-preview-frame]')

  if (!poster || !template) return undefined

  const source = template.content.querySelector('iframe')

  if (!source) return undefined

  // Template content is inert, so the iframe only starts loading once it's imported and inserted.
  const frame = preview.ownerDocument.importNode(source, true)

  preview.dataset.nativeLivePreview = 'loading'

  frame.addEventListener(
    'load',
    () => {
      preview.dataset.nativeLivePreview = 'ready'
    },
    { once: true }
  )

  poster.replaceWith(frame)
  template.remove()
  frame.focus()

  return frame
}

/**
 * Replaces each poster's fallback link with its load button. Without JavaScript the link stays
 * visible and opens the standalone demo page instead. Safe to call again after a page swap.
 */
export const enhanceNativeLivePreviews = (root: ParentNode): void => {
  for (const preview of root.querySelectorAll<HTMLElement>(posterPreviewSelector)) {
    if (preview.dataset.nativeLivePreviewBound === 'true') continue

    const button = preview.querySelector<HTMLButtonElement>('button[data-native-live-preview-load]')

    if (!button) continue

    preview.dataset.nativeLivePreviewBound = 'true'
    button.addEventListener('click', () => {
      loadNativeLivePreview(preview)
    })
    button.hidden = false

    const link = preview.querySelector<HTMLElement>('[data-native-live-preview-link]')

    if (link) link.hidden = true
  }
}
