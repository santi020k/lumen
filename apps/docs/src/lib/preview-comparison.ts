/**
 * Pins a static copy of a live FrameworkExample preview inside a sandboxed `about:blank` iframe,
 * so readers can compare it with the live preview after they change controls.
 *
 * The copy is built with `importNode`, never by parsing HTML strings. It keeps the root theme
 * attributes, inherited direction, density and theme, the preferred width, the page stylesheets,
 * and the live state of form controls. It is static and inert: no scripts, embeds, event
 * attributes, refreshes, form actions, or sensitive values are copied.
 *
 * Limitations:
 * - Shadow roots, custom element behavior, canvas pixels, scroll positions and media playback
 *   state are not copied.
 * - Selectors that depend on ancestors between `<body>` and the source do not match, because only
 *   the root and body attributes are copied, not the page around the preview.
 * - Cross-origin stylesheets and constructed (adopted) stylesheets are skipped.
 * - SVG `<use>` references to sprites outside the source do not resolve.
 * - Relative URLs resolve against the frame's inherited base URL.
 */

const blockedElements = new Set([
  'applet',
  'base',
  'embed',
  'frame',
  'frameset',
  'iframe',
  'link',
  'meta',
  'noscript',
  'object',
  'portal',
  'script'
])

const blockedAttributes = new Set([
  'action',
  'autofocus',
  'autoplay',
  'contenteditable',
  'formaction',
  'formenctype',
  'formmethod',
  'formtarget',
  'http-equiv',
  'ping',
  'srcdoc',
  'target'
])

const urlAttributes = new Set(['data', 'href', 'poster', 'src', 'srcset', 'xlink:href'])
const unsafeSchemes = ['javascript:', 'vbscript:', 'data:text/html']
const sensitiveTypes = new Set(['file', 'hidden', 'password'])
const sensitiveAutocomplete = ['cc-', 'current-password', 'new-password', 'one-time-code']
const contextAttributes = [
  'dir',
  'lang',
  'data-theme',
  'data-ui-density',
  'data-ui-motion',
  'data-lumen-preset',
  'data-lumen-scheme',
  'data-lumen-palette'
]

// Browsers ignore whitespace and control characters in URL schemes, so drop them before comparing.
const isUnsafeUrl = (value: string): boolean => {
  let compact = ''

  for (const character of value) {
    if (character.charCodeAt(0) > 32) compact += character.toLowerCase()
  }

  return unsafeSchemes.some(scheme => compact.startsWith(scheme))
}

const sensitiveFields = '[data-ui-password-field], lumen-password-field, [data-ui-input-otp], lumen-input-otp'

const isSensitive = (input: HTMLInputElement | HTMLTextAreaElement): boolean => {
  const autocomplete = (input.getAttribute('autocomplete') ?? '').toLowerCase()

  return (
    sensitiveTypes.has(input.type) ||
    input.closest(sensitiveFields) !== null ||
    sensitiveAutocomplete.some(token => autocomplete.includes(token))
  )
}

const allowsScripts = (frame: HTMLIFrameElement): boolean => {
  const sandbox = frame.getAttribute('sandbox')

  return sandbox === null || sandbox.toLowerCase().split(/\s+/).includes('allow-scripts')
}

const sanitize = (root: Element): void => {
  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (element !== root && blockedElements.has(element.localName)) {
      element.remove()

      continue
    }

    for (const { name, value } of [...element.attributes]) {
      const lower = name.toLowerCase()

      if (lower.startsWith('on') || blockedAttributes.has(lower) || (urlAttributes.has(lower) && isUnsafeUrl(value))) {
        element.removeAttribute(name)
      }
    }
  }
}

const syncControlState = (source: Element, clone: Element): void => {
  const selector = 'input, textarea, option'
  const liveControls = source.querySelectorAll(selector)
  const copiedControls = clone.querySelectorAll(selector)

  liveControls.forEach((live, index) => {
    const copy = copiedControls[index]

    if (!copy) return

    // The copies belong to the frame's realm, so only the live controls are type-checked.
    if (live instanceof HTMLInputElement) {
      copy.toggleAttribute('checked', live.checked)

      if (live.indeterminate) Reflect.set(copy, 'indeterminate', true)

      if (isSensitive(live)) {
        Reflect.set(copy, 'value', '')
        copy.removeAttribute('value')
      } else if (live.type !== 'checkbox' && live.type !== 'radio') copy.setAttribute('value', live.value)
    } else if (live instanceof HTMLTextAreaElement) {
      const value = isSensitive(live) ? '' : live.value
      copy.textContent = value
      Reflect.set(copy, 'value', value)
    } else if (live instanceof HTMLOptionElement) {
      copy.toggleAttribute('selected', live.selected)
    }
  })
}

const copyStylesheets = (sourceDocument: Document, source: HTMLElement, head: HTMLHeadElement): void => {
  const frameDocument = head.ownerDocument
  const origin = sourceDocument.location.origin

  for (const node of sourceDocument.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
    'link[rel~="stylesheet"], style'
  )) {
    // Styles inside the source travel with the clone.
    if (node instanceof HTMLStyleElement && source.contains(node)) continue

    const media = node.getAttribute('media')
    let copy: HTMLLinkElement | HTMLStyleElement | undefined

    if (node instanceof HTMLStyleElement) {
      copy = frameDocument.createElement('style')

      // WebKit can lose border widths and nested declarations when serializing live CSS rules.
      // Only read live rules for stylesheets populated exclusively through insertRule.
      copy.textContent = node.textContent || Array.from(node.sheet?.cssRules ?? [], rule => rule.cssText).join('\n')
    } else {
      const url = new URL(node.href, sourceDocument.baseURI)

      if (url.origin !== origin || (url.protocol !== 'https:' && url.protocol !== 'http:')) continue

      const link = frameDocument.createElement('link')
      link.rel = 'stylesheet'
      link.href = url.href
      copy = link
    }

    if (media) copy.setAttribute('media', media)

    head.append(copy)
  }
}

export const pinPreview = (source: HTMLElement, frame: HTMLIFrameElement): boolean => {
  const frameDocument = frame.contentDocument
  const sourceDocument = source.ownerDocument

  if (!frameDocument || !sourceDocument.body || allowsScripts(frame)) return false

  const html = frameDocument.importNode(sourceDocument.documentElement, false)
  const head = frameDocument.createElement('head')
  const body = frameDocument.importNode(sourceDocument.body, false)
  const clone = frameDocument.importNode(source, true)

  syncControlState(source, clone)

  // Enhanced controls can mirror sensitive input outside the native field.
  for (const field of clone.querySelectorAll(sensitiveFields)) field.removeAttribute('value')
  for (const digit of clone.querySelectorAll('[data-ui-input-otp-char]')) digit.textContent = '\u00a0'
  for (const secret of clone.querySelectorAll('[data-ui-secret-value], lumen-secret-value')) {
    secret.setAttribute('data-state', 'hidden')
    secret.removeAttribute('value')
    for (const node of secret.querySelectorAll('[data-slot="secret-value-source"], [data-slot="secret-value-text"]')) {
      node.remove()
    }
    secret.querySelector('[data-slot="secret-value-mask"]')?.removeAttribute('hidden')
    secret.querySelector('[data-slot="secret-value-actions"]')?.setAttribute('hidden', '')
  }

  for (const name of contextAttributes) {
    const holder = source.closest(`[${name}]`)
    const value = holder?.getAttribute(name)

    if (
      value !== null &&
      value !== undefined &&
      holder !== sourceDocument.documentElement &&
      !clone.hasAttribute(name)
    ) {
      clone.setAttribute(name, value)
    }
  }

  const { width } = source.getBoundingClientRect()
  const scale = Number.parseFloat(getComputedStyle(source).zoom) || 1

  if (width > 0) {
    clone.style.boxSizing = 'border-box'
    clone.style.width = `${width / scale}px`
    clone.style.maxWidth = `${100 / scale}%`
  }

  sanitize(html)
  sanitize(body)
  sanitize(clone)
  copyStylesheets(sourceDocument, source, head)

  body.toggleAttribute('inert', true)
  const canvas = source.closest<HTMLElement>('[data-playground-canvas]')
  if (canvas) {
    const surface = frameDocument.importNode(canvas, false)
    sanitize(surface)
    surface.removeAttribute('id')
    surface.style.padding = '0'
    surface.style.gridTemplateColumns = 'minmax(0, 1fr)'
    clone.style.padding = getComputedStyle(source).padding
    surface.style.minHeight = '0'
    surface.append(clone)
    body.append(surface)
  } else {
    body.append(clone)
  }
  body.style.margin = '0'
  body.style.minHeight = '0'
  body.style.display = 'block'
  const frozen = frameDocument.createElement('style')
  frozen.textContent =
    '*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }'
  head.append(frozen)
  html.append(head, body)
  frameDocument.replaceChild(html, frameDocument.documentElement)

  frame.toggleAttribute('inert', true)
  frame.tabIndex = -1

  return true
}
