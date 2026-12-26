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
  loadedLabel: string
  loadingLabel: string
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

const nativeLivePreviewPath = '/native-previews/react-native-live/index.html'
const nativeLivePreviewPlaygroundHref = '/docs/react-native/playground'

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
    loadedLabel: `Interactive preview of ${subject} loaded`,
    loadingLabel: `Loading interactive preview of ${subject}`,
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

/** Runs once the surface shows its content: at once without a canvas, or when the last dots land. */
const whenSurfaceSettles = (surface: HTMLElement, onSettled: () => void): void => {
  if (surface.dataset.dots !== 'live') {
    onSettled()

    return
  }

  const observer = new MutationObserver(() => {
    if (surface.dataset.dots === 'live') return

    observer.disconnect()

    onSettled()
  })

  observer.observe(surface, { attributeFilter: ['data-dots'], attributes: true })
}

/**
 * Passes focus from the surface to its iframe, unless the reader already moved on. Reduced motion
 * leaves a 1 ms transition on the iframe's visibility, so the first try can come a frame too early.
 */
const passFocus = (surface: HTMLElement, frame: HTMLIFrameElement, retries = 30): void => {
  const { ownerDocument } = surface

  if (ownerDocument.activeElement !== surface) return

  frame.focus()

  if (ownerDocument.activeElement === frame || retries === 0) return

  requestAnimationFrame(() => {
    passFocus(surface, frame, retries - 1)
  })
}

/** Sets the DotSurface status together with the text it announces. */
const setSurfaceStatus = (surface: HTMLElement, status: 'pending' | 'ready', label: string | undefined): void => {
  surface.dataset.status = status

  surface.querySelector('[data-slot="dot-surface-status"]')?.replaceChildren(label ?? '')
}

/**
 * Swaps a poster for the iframe kept in its inert template. The surface holds focus while its dots
 * are loose, because hidden content can't take it, and passes it to the iframe once that shows.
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
  setSurfaceStatus(preview, 'pending', preview.dataset.loadingLabel)

  frame.addEventListener(
    'load',
    () => {
      preview.dataset.nativeLivePreview = 'ready'
      setSurfaceStatus(preview, 'ready', preview.dataset.loadedLabel)

      // The surface notices its new status in a microtask, so wait for that before reading its dots.
      queueMicrotask(() => {
        whenSurfaceSettles(preview, () => {
          passFocus(preview, frame)
        })
      })
    },
    { once: true }
  )

  poster.replaceWith(frame)
  template.remove()
  preview.focus({ preventScroll: true })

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
