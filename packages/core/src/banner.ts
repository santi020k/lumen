interface BannerStack {
  banners: Set<HTMLElement>
  previous: string
  priority: string
}

const stacks = new WeakMap<HTMLElement, BannerStack>()

/** Reserve space for sticky notices, including wrapped text and banners mounted out of order. */
export function connectLumenBanner(root: HTMLElement): () => void {
  const doc = root.ownerDocument
  const scope = root.closest<HTMLElement>('[data-ui-banner-scope]') ?? doc.documentElement
  const style = scope.style
  const key = '--ui-banner-height'
  const stack = stacks.get(scope) ?? {
    banners: new Set<HTMLElement>(),
    previous: style.getPropertyValue(key),
    priority: style.getPropertyPriority(key)
  }
  stacks.set(scope, stack)
  stack.banners.add(root)
  const measure = () => {
    if (stacks.get(scope) !== stack) return
    let offset = 0
    const ordered = [...stack.banners].sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))
    for (const banner of ordered) {
      banner.style.setProperty('--ui-banner-offset', `${offset}px`)
      offset += banner.getBoundingClientRect().height
    }
    style.setProperty(key, `${offset}px`)
  }
  const win = doc.defaultView
  const observer = win?.ResizeObserver ? new win.ResizeObserver(measure) : undefined
  observer?.observe(root, { box: 'border-box' })
  if (!observer) win?.addEventListener('resize', measure)
  measure()
  return () => {
    if (!stack.banners.delete(root)) return
    observer?.disconnect()
    win?.removeEventListener('resize', measure)
    root.style.removeProperty('--ui-banner-offset')
    if (stack.banners.size) measure()
    else {
      stacks.delete(scope)
      style.setProperty(key, stack.previous, stack.priority)
    }
  }
}
