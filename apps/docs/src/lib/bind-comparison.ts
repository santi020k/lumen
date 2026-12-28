/** Copy the rendered example only on demand. Keep all controls and events on the live side. */
export const bindComparison = (example: HTMLElement, preview: HTMLElement): void => {
  const toggle = example.querySelector<HTMLButtonElement>('[data-pin-preview]')
  const reference = example.querySelector<HTMLElement>('[data-reference]')
  const label = example.querySelector<HTMLElement>('[data-reference-label]')
  const live = example.querySelector<HTMLElement>('[data-live-label]')
  const host = example.querySelector<HTMLElement>('[data-reference-host]')
  const status = example.querySelector<HTMLElement>('[data-comparison-status]')
  if (!toggle || !reference || !host || !live || !label || !status) return

  let observer: ResizeObserver | undefined
  let generation = 0

  const clear = () => {
    generation++
    observer?.disconnect()
    host.replaceChildren()
    reference.hidden = true
    live.hidden = true
    status.textContent = ''
    toggle.textContent = 'Compare'
    toggle.title = 'Pin this preview for comparison'
    toggle.setAttribute('aria-expanded', 'false')
  }

  const pin = async () => {
    const request = ++generation
    const { pinPreview } = await import('./preview-comparison')
    if (request !== generation || !example.isConnected) return
    const source = preview.hidden ? example.querySelector<HTMLElement>('[data-studio-runtime]') : preview
    if (!source) throw new Error('No rendered preview')
    const frame = document.createElement('iframe')
    frame.title = 'Pinned preview'
    frame.setAttribute('sandbox', 'allow-same-origin')
    frame.setAttribute('aria-hidden', 'true')
    frame.dataset.pinnedFrame = ''
    host.append(frame)
    if (!pinPreview(source, frame) || !frame.contentDocument) throw new Error('Cannot copy preview')

    const scheme = document.documentElement.dataset.theme?.endsWith('dark') ? 'Dark' : 'Light'
    label.textContent = [
      scheme,
      preview.dataset.playgroundViewport,
      preview.dataset.uiDensity ?? 'default density',
      preview.dataset.playgroundZoom,
      preview.dir,
      source.dataset.studioState
    ]
      .filter(Boolean)
      .join(' · ')
    toggle.textContent = 'Unpin'
    toggle.title = 'End comparison'
    toggle.setAttribute('aria-expanded', 'true')
    reference.hidden = false
    live.hidden = false
    const body = frame.contentDocument.body
    const size = () => {
      frame.style.height = `${Math.max(1, Math.ceil(body.getBoundingClientRect().height))}px`
    }
    observer = new ResizeObserver(size)
    observer.observe(body)
    size()
  }

  toggle.title = 'Pin this preview for comparison'
  toggle.hidden = false
  toggle.addEventListener('click', () => {
    if (!reference.hidden) {
      clear()
      return
    }
    pin().catch(() => {
      clear()
      status.textContent = 'This example could not be pinned. The live preview is still available.'
    })
  })
  example.querySelector('[data-playground-reset]')?.addEventListener('click', clear)
  document.addEventListener('astro:before-swap', clear, { once: true })
}
