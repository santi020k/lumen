import { maxCollectionLength, maxSavedMixes, type SavedMix } from './button-mixer'
import { uniqueName } from './button-mixer-transfer'

function reorder(items: SavedMix[], from: SavedMix, to: SavedMix) {
  const next = items.slice()
  const a = next.indexOf(from)
  const b = next.indexOf(to)
  if (a !== -1 && b !== -1) {
    next[a] = to
    next[b] = from
  }
  return next
}

function duplicate(items: SavedMix[], item: SavedMix) {
  const name = uniqueName(item.name, new Set(items.map(entry => entry.name)))
  const copy = { ...structuredClone(item), name }
  const next = items.slice()
  next.splice(next.indexOf(item) + 1, 0, copy)
  return { copy, next }
}

interface Actions {
  choose: (item: SavedMix) => void
  compare: (item: SavedMix) => void
  commit: (next: SavedMix[], copy?: SavedMix) => boolean
  status: HTMLElement
}
export function setupLibrary(root: HTMLElement, list: HTMLElement, template: HTMLTemplateElement, actions: Actions) {
  const panel = root.querySelector<HTMLElement>('[data-library]')
  const filters = root.querySelector('[data-filters]')
  const folders = root.querySelector('[data-folders]')
  const chip = root.querySelector<HTMLTemplateElement>('[data-chip]')
  const organizer = root.querySelector<HTMLElement>('[data-organize]')
  const field = root.querySelector<HTMLInputElement>('[data-folder-name]')
  const moving = root.querySelector('[data-moving]')
  const empty = root.querySelector<HTMLElement>('[data-empty]')
  let items: SavedMix[] = []
  let classes: string[] = []
  let active: SavedMix | undefined
  let editing: SavedMix | undefined
  let filter: string | undefined
  let favorites = false
  const groupNames = () => Array.from(new Set(items.flatMap(item => (item.collection ? [item.collection] : []))))
  const visible = () => items.filter(item => (!favorites || item.favorite) && (!filter || item.collection === filter))
  const button = (slot: Element | null, label: string, selected: boolean, click: () => void) => {
    const el = chip?.content.firstElementChild?.cloneNode(true)
    if (!(el instanceof HTMLButtonElement)) return
    el.textContent = label
    el.setAttribute('aria-pressed', String(selected))
    el.addEventListener('click', click)
    slot?.append(el)
  }
  function close() {
    if (organizer) organizer.hidden = true
    editing = undefined
  }
  function focus(item: SavedMix, action?: string) {
    const index = visible().indexOf(item)
    const row = list.children.item(index)
    const control = action ? row?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`) : undefined
    if (control && !control.disabled) control.focus()
    else row?.querySelector<HTMLButtonElement>('[data-choice]')?.focus()
  }
  function change(item: SavedMix, replacement: SavedMix, action: string) {
    const next = items.map(entry => (entry === item ? replacement : entry))
    if (!actions.commit(next)) return
    close()
    if (visible().includes(replacement)) focus(replacement, action)
    else filters?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  }
  function move(collection?: string) {
    if (!editing) return
    const replacement = { ...editing }
    if (collection) replacement.collection = collection
    else delete replacement.collection
    change(editing, replacement, 'collection')
  }
  function organize(item: SavedMix) {
    if (!field || !moving || !organizer) return
    editing = item
    moving.textContent = `Move “${item.name}”`
    folders?.replaceChildren()
    button(folders, 'No collection', !item.collection, () => {
      move()
    })
    for (const group of groupNames())
      button(folders, group, group === item.collection, () => {
        move(group)
      })
    organizer.hidden = false
    field.value = ''
    field.focus()
  }
  const create = () => {
    const label = field?.value.trim()
    if (!label || label.length > maxCollectionLength) {
      field?.focus()
      return
    }
    move(label)
  }
  const cancel = () => {
    if (editing) focus(editing, 'collection')
    close()
  }
  root.querySelector('[data-close-folder]')?.addEventListener('click', cancel)
  root.querySelector('[data-create-folder]')?.addEventListener('click', create)
  field?.addEventListener('keydown', event => {
    if (event.isComposing) return
    if (event.key === 'Escape') cancel()
    if (event.key === 'Enter') {
      event.preventDefault()
      create()
    }
  })
  function filterBy(group?: string, starred = false) {
    filter = group
    favorites = starred
    render()
    filters?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  }
  function render() {
    close()
    if (panel) panel.hidden = !items.length
    filters?.replaceChildren()
    const groups = groupNames()
    if (filter && !groups.includes(filter)) filter = undefined
    button(filters, `All · ${items.length}`, !favorites && !filter, () => {
      filterBy()
    })
    button(filters, 'Favorites', favorites, () => {
      filterBy(undefined, true)
    })
    for (const group of groups)
      button(filters, group, group === filter, () => {
        filterBy(group)
      })
    const shown = visible()
    if (empty) empty.hidden = Boolean(shown.length)
    list.replaceChildren()
    for (const [index, item] of shown.entries()) {
      const row = template.content.firstElementChild?.cloneNode(true)
      if (!(row instanceof HTMLElement)) continue
      row.setAttribute('aria-label', item.name)
      const choice = row.querySelector<HTMLButtonElement>('[data-choice]')
      const label = row.querySelector('[data-item-name]')
      const group = row.querySelector('[data-group-name]')
      const dot = row.querySelector<HTMLElement>('[data-dot]')
      if (!choice || !label || !group || !dot) continue
      const { design } = item
      dot.style.background = design.gradient
        ? `linear-gradient(${design.angle}deg,${design.from},${design.to})`
        : 'hsl(var(--ink))'
      label.textContent = item.name
      group.textContent = item.collection ?? ''
      choice.title = `${item.name} · .${classes[items.indexOf(item)]}`
      choice.setAttribute('aria-label', item.name)
      choice.setAttribute('aria-pressed', String(active === item))
      choice.addEventListener('click', () => {
        actions.choose(item)
      })
      for (const control of row.querySelectorAll<HTMLButtonElement>('[data-action]')) {
        const action = control.dataset.action
        if (action === 'favorite') control.setAttribute('aria-pressed', String(Boolean(item.favorite)))
        if (action === 'up') control.disabled = index === 0
        if (action === 'down') control.disabled = index === shown.length - 1
        control.addEventListener('click', () => {
          if (action === 'compare') actions.compare(item)
          if (action === 'collection') organize(item)
          if (action === 'favorite') change(item, { ...item, favorite: !item.favorite }, action)
          if (action === 'duplicate') {
            if (items.length >= maxSavedMixes) {
              actions.status.textContent = `All ${maxSavedMixes} slots are full. Delete a preset first.`
              return
            }
            const { copy, next } = duplicate(items, item)
            if (actions.commit(next, copy)) focus(copy)
          }
          if (action === 'up' || action === 'down') {
            const other = shown[index + (action === 'up' ? -1 : 1)]
            if (other && actions.commit(reorder(items, item, other))) focus(item, action)
          }
        })
      }
      list.append(row)
    }
  }
  return {
    draw: (saved: SavedMix[], names: string[], selected?: SavedMix) => {
      items = saved
      classes = names
      active = selected
      render()
    },
    select: (item?: SavedMix) => {
      active = item
      if (item && !visible().includes(item)) {
        filter = undefined
        favorites = false
        render()
      }
      for (const el of list.querySelectorAll('[data-choice]'))
        el.setAttribute('aria-pressed', String(el.getAttribute('aria-label') === item?.name))
    }
  }
}
