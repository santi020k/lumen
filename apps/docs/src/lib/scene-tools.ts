import { scenes } from './scene-options'

const shelfKey = 'lumen:scene-shelf:1'
interface Saved {
  name: string
  scene: string
}
interface Studio {
  settings: () => URLSearchParams
  load: (params: URLSearchParams) => void
  update: () => void
}

const readShelf = (): Saved[] => {
  const data: unknown = JSON.parse(localStorage.getItem(shelfKey) ?? '[]')
  if (!Array.isArray(data)) throw new Error('Invalid scene shelf')
  return data.filter((item: unknown): item is Saved =>
    Boolean(
      item &&
        typeof item === 'object' &&
        'name' in item &&
        typeof item.name === 'string' &&
        'scene' in item &&
        typeof item.scene === 'string'
    )
  )
}

export const bindSceneTools = (root: HTMLElement, studio: Studio) => {
  const dialog = root.querySelector('#scene-tools')
  const opener = root.querySelector('[data-tools-open]')
  const stage = root.querySelector('[data-stage]')
  const exit = root.querySelector('[data-exit-preview]')
  const name = root.querySelector('#save-name')
  const code = root.querySelector('[data-export-code]')
  if (
    !(
      dialog instanceof HTMLDialogElement &&
      stage instanceof HTMLElement &&
      opener instanceof HTMLElement &&
      exit instanceof HTMLElement &&
      name instanceof HTMLInputElement &&
      code instanceof HTMLTextAreaElement
    )
  )
    return
  const get = (selector: string) => {
    const el = dialog.querySelector<HTMLElement>(selector)
    if (!el) throw new Error(`Missing studio tool ${selector}`)
    return el
  }
  const clone = (selector: string) => {
    const template = get(selector)
    const node = template instanceof HTMLTemplateElement && template.content.firstElementChild?.cloneNode(true)
    if (!(node instanceof HTMLElement)) throw new Error('Invalid tool template')
    return node
  }
  const status = get('[data-tools-status]')
  const press = (key: string, value: string) => {
    for (const button of dialog.querySelectorAll(`[data-${key}]`))
      button.setAttribute('aria-pressed', String(button.getAttribute(`data-${key}`) === value))
  }
  const sync = () => {
    press('arrange', stage.dataset.arrange ?? 'stack')
    press('gap', stage.dataset.gap ?? 'auto')
    press('device', stage.dataset.device ?? 'desktop')
  }
  const shelf = (change?: (list: Saved[]) => void) => {
    try {
      const entries = readShelf()
      if (change) {
        change(entries)
        localStorage.setItem(shelfKey, JSON.stringify(entries))
      }
      const list = get('[data-saved-list]')
      list.replaceChildren()
      entries.forEach((entry, index) => {
        const row = clone('[data-saved-template]')
        const label = row.querySelector('[data-entry-name]')
        if (label) label.textContent = entry.name
        row.dataset.entry = String(index)
        for (const action of row.querySelectorAll<HTMLButtonElement>('button[title]'))
          action.setAttribute('aria-label', `${action.title} ${entry.name}`)
        list.append(row)
      })
    } catch {
      status.textContent = 'Storage unavailable. Share a link to keep your scene.'
    }
  }
  let platform = ''
  let generation = 0
  const showCode = async () => {
    const current = ++generation
    status.textContent = 'Preparing code…'
    code.value = ''
    try {
      const { exportFrameworks, generateCode } = await import('./scene-code')
      const platforms = get('[data-platforms]')
      if (!platforms.childElementCount)
        for (const item of exportFrameworks) {
          const button = clone('[data-platform-template]')
          button.dataset.platform = item.id
          const label = button.querySelector('span')
          if (label) label.textContent = item.label
          platforms.append(button)
        }
      platform ||= exportFrameworks[0]?.id ?? 'astro'
      press('platform', platform)
      const settings = studio.settings()
      const text = await generateCode(root, settings, platform)
      if (current !== generation) return
      code.value = text
      status.textContent = ''
    } catch {
      status.textContent = 'Code unavailable. Reopen export to retry.'
    }
  }
  const page = (id: string) => {
    status.textContent = ''
    const back = get('[data-tool=home]')
    back.hidden = id === 'home'
    get('#tools-title').textContent = id === 'home' ? 'Studio tools' : get(`[data-tool="${id}"]`).textContent
    for (const panel of dialog.querySelectorAll<HTMLElement>('[data-tool-page]'))
      panel.hidden = panel.dataset.toolPage !== id
    if (id === 'saved') {
      name.value = studio.settings().get('title') || 'Untitled'
      shelf()
    }
    if (id === 'export') void showCode()
    sync()
    if (dialog.open) (back.hidden ? get('[data-tool=templates]') : back).focus()
  }
  const leave = () => {
    if (document.fullscreenElement === stage) void document.exitFullscreen()
    if (stage.matches(':popover-open')) stage.hidePopover()
    stage.removeAttribute('popover')
    exit.hidden = true
    opener.focus({ preventScroll: true })
  }
  const full = async () => {
    dialog.close()
    exit.hidden = false
    try {
      await stage.requestFullscreen()
    } catch {
      stage.popover = 'manual'
      stage.showPopover()
    }
    exit.focus({ preventScroll: true })
  }
  stage.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) leave()
  })
  exit.addEventListener('click', leave)
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !exit.hidden) leave()
  })
  opener.addEventListener('click', () => {
    page('home')
    dialog.showModal()
  })
  const handleClick = async (event: MouseEvent) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null
    if (!button) return
    const data = button.dataset
    if (data.tool === 'fullscreen') {
      await full()
    } else if (data.tool) page(data.tool)
    else if (data.arrange || data.gap || data.device) {
      if (data.arrange) stage.dataset.arrange = data.arrange
      if (data.gap) stage.dataset.gap = data.gap
      if (data.device) stage.dataset.device = data.device
      sync()
      studio.update()
    } else if (data.template) {
      const preset = scenes.find(item => item.id === data.template)
      if (!preset || !('add' in preset)) return
      studio.load(
        new URLSearchParams({
          scene: preset.id,
          add: preset.add,
          order: preset.order,
          layout: preset.id === 'dashboard' ? 'grid' : 'stack',
          Glass: 'true',
          Dots: 'true',
          Ribbons: 'true'
        })
      )
      dialog.close()
    } else if ('saveNew' in data) {
      const title = name.value.trim()
      if (!title) {
        name.focus()
        status.textContent = 'Enter a name.'
        return
      }
      status.textContent = 'Saved'
      shelf(entries => {
        entries.unshift({ name: title, scene: studio.settings().toString() })
      })
    } else if (data.platform) {
      platform = data.platform
      await showCode()
    } else if ('copyCode' in data && code.value) {
      try {
        await navigator.clipboard.writeText(code.value)
        status.textContent = 'Copied'
      } catch {
        code.select()
        status.textContent = 'Select Copy to copy the code.'
      }
    } else {
      const index = Number(button.closest<HTMLElement>('[data-entry]')?.dataset.entry)
      if (!Number.isInteger(index)) return
      status.textContent = ''
      if ('openSaved' in data) {
        try {
          const entry = readShelf()[index]
          if (!entry) return
          studio.load(new URLSearchParams(entry.scene))
          dialog.close()
        } catch {
          status.textContent = 'Scene unavailable.'
        }
      } else if ('copySaved' in data)
        shelf(entries => {
          const entry = entries[index]
          if (entry) entries.unshift({ ...entry, name: `${entry.name} copy` })
        })
      else if ('deleteSaved' in data) {
        if (button.dataset.confirm)
          shelf(entries => {
            entries.splice(index, 1)
          })
        else {
          button.dataset.confirm = 'true'
          status.textContent = 'Press delete again to confirm.'
        }
      }
    }
  }
  dialog.addEventListener('click', event => {
    void handleClick(event)
  })
}
