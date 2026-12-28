import { maxSavedMixes, parseSavedMixes, type SavedMix } from './button-mixer'

const key = 'lumen.button-mixer.v1'

export function setupShelf(root: HTMLElement, snapshot: () => SavedMix, load: (item: SavedMix) => void) {
  const list = root.querySelector<HTMLElement>('[data-saved-list]')
  const template = root.querySelector<HTMLTemplateElement>('[data-saved-template]')
  const name = root.querySelector<HTMLInputElement>('[data-save-name]')
  const status = root.querySelector<HTMLElement>('[data-save-status]')
  const save = root.querySelector<HTMLButtonElement>('[data-save]')
  const remove = root.querySelector<HTMLButtonElement>('[data-remove]')
  if (!list || !template || !name || !status || !save || !remove) return

  let active: SavedMix | undefined
  let items: SavedMix[] = []
  let stored: string | null = null
  const unavailable = 'Browser storage is unavailable. You can still copy the code below.'
  try {
    stored = localStorage.getItem(key)
    items = parseSavedMixes(stored ?? '[]')
  } catch {
    status.textContent = unavailable
  }

  const persist = (next: SavedMix[]) => {
    try {
      if (localStorage.getItem(key) !== stored) {
        status.textContent = 'Presets changed in another tab. Copy your code and reload before saving.'
        return false
      }
      const serialized = JSON.stringify(next)
      localStorage.setItem(key, serialized)
      stored = serialized
      items = next
      return true
    } catch {
      status.textContent = 'Could not save changes. Check browser storage or copy the code below.'
      return false
    }
  }

  const updateActions = () => {
    const updating = active && name.value.trim() === active.name
    save.textContent = updating ? 'Update preset' : 'Save preset'
    remove.hidden = !updating
    remove.textContent = 'Delete'
  }

  const select = (item?: SavedMix) => {
    active = item
    name.value = item?.name ?? ''
    status.textContent = ''
    updateActions()
    for (const choice of list.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice.textContent === item?.name))
    }
  }

  const draw = () => {
    list.replaceChildren()
    list.hidden = items.length === 0
    for (const item of items) {
      const choice = template.content.firstElementChild?.cloneNode(true)
      if (!(choice instanceof HTMLButtonElement)) continue
      choice.textContent = item.name
      choice.setAttribute('aria-pressed', String(item === active))
      choice.addEventListener('click', () => {
        select(item)
        load(item)
      })
      list.append(choice)
    }
  }
  draw()
  name.addEventListener('input', updateActions)
  name.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      save.click()
    }
  })
  save.addEventListener('click', () => {
    const title = name.value.trim()
    if (!title) {
      status.textContent = 'Enter a preset name.'
      name.focus()
      return
    }
    const updating = active?.name === title
    if (!updating && items.some(item => item.name === title)) {
      status.textContent = 'Choose another name or load that preset to update it.'
      name.focus()
      return
    }
    if (!updating && items.length >= maxSavedMixes) {
      status.textContent = `All ${maxSavedMixes} slots are full. Update or delete a preset first.`
      return
    }
    const item = { ...snapshot(), name: title }
    const next = updating ? items.map(entry => (entry === active ? item : entry)) : [...items, item]
    if (!persist(next)) return
    draw()
    select(item)
    load(item)
    status.textContent = `“${title}” saved in this browser.`
  })
  remove.addEventListener('click', () => {
    if (!active) return
    if (remove.textContent !== 'Confirm delete') {
      remove.textContent = 'Confirm delete'
      return
    }
    const title = active.name
    if (!persist(items.filter(item => item !== active))) return
    draw()
    select()
    status.textContent = `“${title}” deleted. The current design is still available.`
    name.focus()
  })
  remove.addEventListener('blur', updateActions)
  return {
    clear: () => {
      select()
    },
    selected: () => active
  }
}
