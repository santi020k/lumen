/**
 * Live preview of a real component example for the studio.
 *
 * Each example loads its own documentation page in a same-origin iframe, so its styles, IDs,
 * scripts and keyboard handlers stay in their own document. The page loads only when `show`
 * asks for it, the frame never adds entries to the session history, and links or forms inside
 * the example can't navigate the frame or the studio.
 */

export interface CatalogPreview {
  /** Remove the frame and return the host to its idle state. */
  clear: () => void
  /** Load the example for a component slug, such as `button`. Showing the current slug again keeps the frame. */
  show: (slug: string, title: string) => void
  /** Apply a theme such as `lumen-dark`, a preset such as `aura`, and reduced motion to the example. */
  theme: (theme: string, preset: string, reduced: boolean) => void
}

export interface CatalogPreviewOptions {
  /** Called when a pointer goes down or focus moves inside the loaded example. */
  onActivate?: () => void
}

type PreviewState = 'failed' | 'idle' | 'loading' | 'ready'

interface PreviewAppearance {
  preset: string
  reduced: boolean
  theme: string
}

interface ActivePreview {
  observer?: ResizeObserver
  frame: HTMLIFrameElement
  path: string
  slug: string
  state: PreviewState
  timer: ReturnType<typeof setTimeout> | undefined
}

const maxTokenLength = 64
const loadTimeoutMs = 20_000
const exampleSelector = '.component-doc-preview'
const loadingMessage = 'Loading example'
const failedMessage = 'Preview unavailable. Open the usage guide to try again.'
const invalidMessage = 'This component has no live example.'

const isLowerAlphanumeric = (code: number): boolean => (code >= 97 && code <= 122) || (code >= 48 && code <= 57)

/** Accept lowercase words joined by single hyphens, checked with a linear scan. */
const isToken = (value: string): boolean => {
  if (value.length === 0 || value.length > maxTokenLength) return false

  let previousHyphen = true

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code === 45) {
      if (previousHyphen) return false

      previousHyphen = true
    } else if (isLowerAlphanumeric(code)) {
      previousHyphen = false
    } else {
      return false
    }
  }

  return !previousHyphen
}

const getExamplePath = (slug: string): string | undefined => {
  if (!isToken(slug)) return undefined

  const url = new URL(`/docs/components/${slug}`, globalThis.location.origin)

  return url.origin === globalThis.location.origin ? url.pathname : undefined
}

/** Read the frame document only while it is still the requested same-origin page. */
const getFrameDocument = (frame: HTMLIFrameElement, path: string): Document | undefined => {
  try {
    const win = frame.contentWindow
    const doc = frame.contentDocument

    if (!win || !doc) return undefined

    if (win.location.origin !== globalThis.location.origin || win.location.pathname !== path) return undefined

    return doc
  } catch {
    return undefined
  }
}

const applyAppearance = (doc: Document, appearance: PreviewAppearance): void => {
  const root = doc.documentElement

  if (appearance.theme) root.dataset.theme = appearance.theme
  else delete root.dataset.theme

  if (appearance.preset) root.dataset.lumenPreset = appearance.preset
  else delete root.dataset.lumenPreset

  if (appearance.reduced) root.dataset.uiMotion = 'reduce'
  else delete root.dataset.uiMotion
}

/** Hide everything around the example without moving it, so custom elements keep their state. */
const isolateExample = (doc: Document): boolean => {
  const example = doc.querySelector<HTMLElement>(exampleSelector)

  if (!example) return false

  let current: HTMLElement = example

  while (current.parentElement) {
    const parent = current.parentElement

    for (const sibling of Array.from(parent.children)) {
      if (sibling !== current) sibling.setAttribute('hidden', '')
    }

    if (parent === doc.body) break

    parent.style.display = 'contents'
    current = parent
  }

  doc.body.style.display = 'block'
  // Astro adds its dev toolbar after load. Keep the outer page's toolbar available.
  if (import.meta.env.DEV) {
    const style = doc.createElement('style')
    style.textContent = 'astro-dev-toolbar { display: none }'
    doc.head.append(style)
  }
  doc.documentElement.style.background = 'transparent'
  doc.body.style.background = 'transparent'
  doc.body.style.margin = '0'
  Object.assign(example.style, {
    background: 'transparent',
    boxShadow: 'none',
    border: 'none',
    padding: '0.25rem',
    margin: '0',
    minHeight: '0',
    height: 'auto',
    borderRadius: '0'
  })

  return true
}

/** Keep the example from navigating or adding session history entries. */
const containNavigation = (frame: HTMLIFrameElement, doc: Document): void => {
  const win = frame.contentWindow

  if (!win) return

  const history = win.history

  history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
    history.replaceState(data, unused, url)
  }

  // Compare event paths with the frame's own links; `instanceof` checks fail across documents.
  win.addEventListener(
    'click',
    event => {
      const path = event.composedPath()

      for (const link of Array.from(doc.querySelectorAll('a[href], area[href]'))) {
        if (path.includes(link)) {
          event.preventDefault()

          return
        }
      }
    },
    { capture: true }
  )

  // Bubble phase on the window runs after the example's own submit handlers.
  win.addEventListener('submit', event => {
    if (!event.defaultPrevented) event.preventDefault()
  })
}

const createFrame = (path: string, title: string): HTMLIFrameElement => {
  const frame = document.createElement('iframe')

  // Same-origin scripts must run; top navigation, popups and downloads stay blocked.
  frame.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms')
  frame.setAttribute('referrerpolicy', 'same-origin')
  frame.loading = 'eager'
  frame.title = `${title} live example`
  frame.style.visibility = 'hidden'
  // Set the source before insertion so the first navigation replaces about:blank instead of adding history.
  frame.src = path

  return frame
}

/** Report activity inside the example; the listeners go away with the frame's window. */
const watchActivity = (frame: HTMLIFrameElement, onActivate: () => void): void => {
  const win = frame.contentWindow

  if (!win) return

  win.addEventListener('pointerdown', onActivate, { capture: true, passive: true })
  win.addEventListener('focusin', onActivate, { capture: true })
}

/**
 * Create one preview per host. Several previews can live side by side, including two of the
 * same component, because each one owns its frame and document.
 */
export const createCatalogPreview = (host: HTMLElement, options: CatalogPreviewOptions = {}): CatalogPreview => {
  let inline = ''
  const status = document.createElement('p')
  const appearance: PreviewAppearance = { preset: '', reduced: false, theme: '' }
  let active: ActivePreview | undefined

  status.setAttribute('role', 'status')
  status.dataset.catalogPreviewStatus = ''

  const setState = (state: PreviewState, message: string): void => {
    host.dataset.catalogPreviewState = state
    host.setAttribute('aria-busy', String(state === 'loading'))
    status.textContent = message
    status.hidden = state === 'ready' || state === 'idle'

    if (active) active.state = state
  }

  const stopTimer = (): void => {
    if (active?.timer !== undefined) clearTimeout(active.timer)

    if (active) active.timer = undefined
  }

  const fail = (preview: ActivePreview): void => {
    if (active !== preview) return

    stopTimer()
    preview.observer?.disconnect()
    preview.frame.remove()
    setState('failed', failedMessage)
  }

  const clear = (): void => {
    stopTimer()
    inline = ''
    active?.observer?.disconnect()
    active?.frame.remove()
    active = undefined
    host.replaceChildren(status)
    setState('idle', '')
  }

  const handleLoad = (preview: ActivePreview): void => {
    if (active !== preview || !preview.frame.isConnected) return

    // A second load means the example navigated despite the guards; drop it.
    if (preview.state !== 'loading') {
      fail(preview)

      return
    }

    const doc = getFrameDocument(preview.frame, preview.path)

    if (!doc || !isolateExample(doc)) {
      fail(preview)

      return
    }

    stopTimer()
    containNavigation(preview.frame, doc)

    if (options.onActivate) watchActivity(preview.frame, options.onActivate)

    applyAppearance(doc, appearance)
    const example = doc.querySelector<HTMLElement>(exampleSelector)
    if (example) {
      const resize = () => {
        if (host.hidden || active !== preview) return
        const height = Math.ceil(example.getBoundingClientRect().height)
        if (height) preview.frame.style.height = `${Math.max(44, Math.min(height, 320))}px`
      }
      preview.observer = new ResizeObserver(resize)
      preview.observer.observe(example)
      resize()
    }
    doc.addEventListener(
      'click',
      () => {
        host.dispatchEvent(new Event('studio-click', { bubbles: true }))
      },
      true
    )
    for (const type of ['pointerenter', 'pointerleave']) {
      doc.documentElement.addEventListener(type, () => {
        host.dispatchEvent(
          new CustomEvent('studio-hover', { bubbles: true, detail: { hovering: type === 'pointerenter' } })
        )
      })
    }
    preview.frame.contentWindow?.scrollTo(0, 0)
    preview.frame.style.visibility = 'visible'
    setState('ready', '')
  }

  const show = (slug: string, title: string): void => {
    const name = title.trim() || slug
    if (inline && inline === slug) return

    if (active?.slug === slug && active.state !== 'failed') {
      active.frame.title = `${name} live example`

      return
    }

    clear()

    const path = getExamplePath(slug)

    if (!path) {
      setState('failed', invalidMessage)

      return
    }

    const template = host.closest('[data-scene-studio]')?.querySelector(`template[data-example="${slug}"]`)
    if (template instanceof HTMLTemplateElement) {
      const content = document.importNode(template.content, true)
      const prefix = crypto.randomUUID()
      for (const el of content.querySelectorAll('[id], [for], [aria-describedby], [aria-controls]')) {
        for (const attr of ['id', 'for', 'aria-describedby', 'aria-controls']) {
          const value = el.getAttribute(attr)
          if (value) el.setAttribute(attr, `${prefix}-${value}`)
        }
      }
      content.querySelector('form')?.addEventListener('submit', event => {
        event.preventDefault()
      })
      host.append(content)
      inline = slug
      setState('ready', '')
      return
    }

    const preview: ActivePreview = {
      frame: createFrame(path, name),
      path,
      slug,
      state: 'loading',
      timer: undefined
    }

    active = preview
    setState('loading', loadingMessage)
    preview.frame.addEventListener('load', () => {
      handleLoad(preview)
    })
    preview.frame.addEventListener('error', () => {
      fail(preview)
    })
    preview.timer = setTimeout(() => {
      if (preview.state === 'loading') fail(preview)
    }, loadTimeoutMs)
    host.append(preview.frame)
  }

  const theme = (nextTheme: string, preset: string, reduced: boolean): void => {
    if (appearance.theme === nextTheme && appearance.preset === preset && appearance.reduced === reduced) return
    appearance.theme = isToken(nextTheme) ? nextTheme : ''
    appearance.preset = isToken(preset) ? preset : ''
    appearance.reduced = reduced

    if (active?.state !== 'ready') return

    const doc = getFrameDocument(active.frame, active.path)

    if (doc) applyAppearance(doc, appearance)
    else fail(active)
  }

  clear()

  return { clear, show, theme }
}
