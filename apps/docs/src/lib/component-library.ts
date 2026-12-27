type Collection = 'favorites' | 'recent'

const memory = new Map<string, string[]>()

export const initComponentLibrary = () => {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-component-favorite]')]
  const history = document.querySelector<HTMLElement>('[data-component-history]')
  const detail = document.querySelector<HTMLButtonElement>('[data-component-visit]')

  if (!buttons.length || window.self !== window.top) return

  const path = window.location.pathname.split('/components')[0]
  const key = (collection: Collection) => `lumen:${path}:${collection}`
  const read = (collection: Collection): string[] => {
    const id = key(collection)

    if (memory.has(id)) return memory.get(id) ?? []
    try {
      const items: unknown = JSON.parse(localStorage.getItem(id) ?? '[]')

      if (Array.isArray(items)) return items.filter((item): item is string => typeof item === 'string')
    } catch {
      // A private window can block storage.
    }

    return []
  }

  const save = (collection: Collection, items: string[]) => {
    const id = key(collection)

    try {
      localStorage.setItem(id, JSON.stringify(items))
      memory.delete(id)
    } catch {
      // Keep the in-memory list available across Astro navigations.
      memory.set(id, items)
    }
  }

  const links = new Map<string, HTMLAnchorElement>()
  for (const button of buttons) {
    const card = button.closest('[data-component-card], [data-native-component]')
    const link = card?.querySelector<HTMLAnchorElement>('h3 a[href]')

    if (link && button.dataset.componentFavorite) links.set(button.dataset.componentFavorite, link)
    button.hidden = false
  }

  const renderList = (collection: Collection, items: string[]) => {
    const group = history?.querySelector<HTMLElement>(`[data-collection="${collection}"]`)
    const template = history?.querySelector('template')?.content.querySelector('a')
    const nav = group?.querySelector('nav')
    const count = group?.querySelector('[data-count]')

    if (!group || !template || !nav || !count) return

    nav.replaceChildren()
    for (const item of items) {
      const source = links.get(item)
      const link = template.cloneNode(false)

      if (!source || !(link instanceof HTMLAnchorElement)) continue
      link.href = source.href
      link.textContent = source.textContent
      nav.append(link)
    }

    count.textContent = String(nav.childElementCount)
    group.hidden = !nav.childElementCount
  }

  const refresh = () => {
    const favorites = read('favorites')
    const saved = new Set(favorites)

    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(saved.has(button.dataset.componentFavorite ?? '')))
    }

    if (!history) return
    renderList('favorites', favorites)
    renderList('recent', read('recent'))
    history.hidden = !history.querySelector('[data-collection]:not([hidden])')
  }

  const slug = detail?.dataset.componentFavorite
  if (slug) save('recent', [slug, ...read('recent').filter(item => item !== slug)].slice(0, 8))

  const controller = new AbortController()
  const { signal } = controller

  document.addEventListener(
    'astro:before-swap',
    () => {
      controller.abort()
    },
    { once: true }
  )
  window.addEventListener('storage', refresh, { signal })
  window.addEventListener('pageshow', refresh, { signal })
  document.addEventListener(
    'click',
    event => {
      const button =
        event.target instanceof Element ? event.target.closest<HTMLElement>('[data-component-favorite]') : null
      const item = button?.dataset.componentFavorite

      if (!item) return
      const favorites = read('favorites')

      save('favorites', favorites.includes(item) ? favorites.filter(value => value !== item) : [item, ...favorites])
      refresh()
    },
    { signal }
  )
  document.addEventListener(
    'keydown',
    event => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        document.querySelector(':modal') ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))
      )
        return

      if (detail && event.altKey && event.shiftKey && event.code === 'KeyS') {
        event.preventDefault()
        detail.click()
      }
      if (history && event.key === '/' && !event.altKey) {
        event.preventDefault()
        document.querySelector<HTMLInputElement>('[data-component-filter], [data-native-component-search]')?.focus()
      }
    },
    { signal, capture: true }
  )
  history?.querySelector('[data-clear-history]')?.addEventListener(
    'click',
    () => {
      save('recent', [])
      refresh()
      document.querySelector<HTMLInputElement>('[data-component-filter], [data-native-component-search]')?.focus()
    },
    { signal }
  )
  refresh()
}
