/** Keep the example's rem units, direction and viewport independent of the surrounding guide. */
export const initComponentStress = (): void => {
  const form = document.querySelector<HTMLFormElement>('#stress-settings')
  const frame = document.querySelector<HTMLIFrameElement>('#stress-frame')
  const result = document.querySelector<HTMLElement>('#stress-result')
  const share = document.querySelector<HTMLButtonElement>('#stress-link')

  if (!form || !frame || !result || !share || form.dataset.bound) return

  form.dataset.bound = 'true'
  const url = new URL(window.location.href)
  const inputs = form.querySelectorAll<HTMLInputElement>('input[name]')
  const choose = (params: URLSearchParams) => {
    for (const input of inputs) {
      if (params.get(input.name) === input.value) input.checked = true
    }
  }

  choose(url.searchParams)
  url.hash = ''
  url.search = ''

  const measure = () => {
    const doc = frame.contentDocument
    const content = doc?.getElementById('stress-content')
    if (!doc || !content) return

    const viewport = doc.documentElement
    const height = Math.ceil(content.getBoundingClientRect().height)
    if (height > 0 && frame.height !== String(height)) frame.height = String(height)

    const width = viewport.clientWidth
    const overflow = Math.max(0, viewport.scrollWidth - width)
    const message = overflow > 0 ? `${overflow} px of overflow` : 'No horizontal overflow'
    const measurement = `${width} px · ${message}`

    result.dataset.overflow = String(overflow > 0)
    if (result.textContent !== measurement) result.textContent = measurement
  }

  const syncTheme = () => {
    const target = frame.contentDocument?.documentElement
    if (!target) return

    const root = document.documentElement
    for (const attribute of ['data-theme', 'data-lumen-preset']) {
      const value = root.getAttribute(attribute)
      if (value) target.setAttribute(attribute, value)
      else target.removeAttribute(attribute)
    }
    target.classList.toggle('dark', root.classList.contains('dark'))
    measure()
  }

  const render = () => {
    const params = new URLSearchParams()
    for (const input of inputs) {
      if (input.checked) params.set(input.name, input.value)
    }

    url.search = params.toString()
    share.dataset.copyValue = url.href
    const width = params.get('width')
    const fixedWidth = width === '320' ? '320px' : '480px'
    frame.style.width = width === 'fit' ? '100%' : fixedWidth

    const doc = frame.contentDocument
    if (!doc?.getElementById('stress-content')) return

    const root = doc.documentElement
    const language = params.get('language') ?? 'en'
    const state = params.get('state')?.toLowerCase()
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
    root.style.fontSize = params.get('size') ?? '100%'
    root.toggleAttribute('data-fallback', params.has('fallback'))

    for (const sample of doc.querySelectorAll<HTMLElement>('[data-language]')) {
      sample.hidden = sample.dataset.language !== language
      for (const panel of sample.querySelectorAll<HTMLElement>(':scope > [data-state]')) {
        panel.hidden = panel.dataset.state !== state
      }
    }
    measure()
  }

  const dimensions = new ResizeObserver(measure)
  const theme = new MutationObserver(syncTheme)
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-lumen-preset', 'class']
  })

  const attach = () => {
    const doc = frame.contentDocument
    if (doc?.readyState !== 'complete') return
    const content = doc.getElementById('stress-content')
    if (!content || content.dataset.bound) return

    content.dataset.bound = 'true'
    dimensions.disconnect()
    dimensions.observe(content)
    const notifications = content.querySelectorAll<HTMLInputElement>('[name="notifications"]')
    for (const control of notifications) {
      control.addEventListener('change', () => {
        for (const copy of notifications) copy.checked = control.checked
      })
    }
    for (const button of content.querySelectorAll('[data-restore]')) {
      button.addEventListener('click', () => {
        choose(new URLSearchParams({ state: 'Ready' }))
        render()
        content.querySelector<HTMLElement>('[data-language]:not([hidden]) [data-restored-focus]')?.focus()
      })
    }
    syncTheme()
    render()
    form.dataset.ready = 'true'
  }

  frame.addEventListener('load', attach)
  form.addEventListener('change', render)
  form.addEventListener('reset', () => {
    requestAnimationFrame(render)
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
  })
  form.querySelector('#stress-combination')?.addEventListener('click', () => {
    choose(new URLSearchParams({ width: '320', size: '200%', language: 'de', state: 'Ready' }))
    render()
  })
  document.addEventListener(
    'astro:before-swap',
    () => {
      dimensions.disconnect()
      theme.disconnect()
    },
    { once: true }
  )
  render()
  attach()
}
