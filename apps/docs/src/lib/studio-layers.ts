import { createDotRenderer } from '@santi020k/lumen-core/dot-studio'
import { type StudioScene, sceneTitle } from './dot-studio-scenes.js'
import { maxStudioLayers } from './studio-document.js'
import { layerFromArt, projectFor, type StudioLayer } from './studio-presets.js'

interface LayerEditor {
  backgrounds: () => StudioLayer[]
  active: () => number
  foreground: () => StudioScene
  record: () => void
  refresh: (active: number) => void
  edit: (active: number) => void
}

const thumbnail = (canvas: HTMLCanvasElement, scene: StudioScene) => {
  createDotRenderer(projectFor([scene]), 350)(canvas, 0)
}

/** The dialog selects a row for management. Only an explicit edit switches the inspector target. */
export const bindStudioLayers = (root: HTMLElement, editor: LayerEditor, signal: AbortSignal) => {
  const requirePart = <T extends HTMLElement>(parent: ParentNode, selector: string, element: new () => T): T => {
    const node = parent.querySelector(selector)
    if (!(node instanceof element)) throw new Error(`Missing layer control ${selector}`)
    return node
  }
  const dialog = requirePart(root, '#studio-layers', HTMLDialogElement)
  const part = (selector: string) => requirePart(dialog, selector, HTMLElement)
  const button = (selector: string) => requirePart(dialog, selector, HTMLButtonElement)
  const listen = (selector: string, fn: () => void) => {
    button(selector).addEventListener('click', fn, { signal })
  }
  const list = part('[data-slot=reorderable-list-items]')
  const template = requirePart(dialog, '[data-layer-template]', HTMLTemplateElement)
  const name = requirePart(dialog, '#layer-name', HTMLInputElement)
  const status = part('[data-layer-status]')
  const top = button('[data-layer-foreground]')
  const input = button('[data-layer-apply]')
  let choice: string | undefined
  let serial = 0
  const selected = () => editor.backgrounds().find(item => item.id === choice)
  const activeId = () => editor.backgrounds()[editor.active()]?.id
  const rowFor = (id: string) =>
    Array.from(list.children).find(
      (row): row is HTMLLIElement => row instanceof HTMLLIElement && row.dataset.value === id
    )
  const focusChoice = () => {
    const row = choice ? rowFor(choice) : undefined
    if (row) requirePart(row, '[data-layer-select]', HTMLButtonElement).focus()
    else top.focus()
  }
  const render = (rebuild = false) => {
    if (!dialog.open) return
    const layers = editor.backgrounds()
    const current = selected()
    if (!current) choice = undefined
    const full = layers.length >= maxStudioLayers
    if (rebuild) list.replaceChildren()
    const foreground = editor.foreground()
    top.setAttribute('aria-pressed', String(!current))
    part('[data-foreground-name]').textContent = sceneTitle(foreground)
    thumbnail(requirePart(top, 'canvas', HTMLCanvasElement), foreground)
    part('[data-background-count]').textContent = `${layers.length} / ${maxStudioLayers}`
    button('[data-layer-add]').disabled = full
    part('[data-layer-empty]').hidden = layers.length > 0
    part('[data-layer-list]').hidden = !layers.length
    for (const layer of layers) {
      let row = rowFor(layer.id)
      if (!row) {
        const clone = template.content.cloneNode(true)
        if (!(clone instanceof DocumentFragment)) continue
        row = requirePart(clone, 'li', HTMLLIElement)
        row.dataset.value = layer.id
        list.append(clone)
      }
      row.dataset.label = layer.name
      row.toggleAttribute('data-disabled', layer.locked)
      row.toggleAttribute('data-muted', layer.hidden)
      const select = requirePart(row, '[data-layer-select]', HTMLButtonElement)
      select.setAttribute('aria-pressed', String(layer === current))
      requirePart(row, 'strong', HTMLElement).textContent = layer.name
      requirePart(row, '[data-layer-meta]', HTMLElement).textContent = [
        layer.hidden ? 'Hidden' : '',
        layer.locked ? 'Locked' : '',
        sceneTitle(layer.scene)
      ]
        .filter(Boolean)
        .join(' · ')
      thumbnail(requirePart(row, 'canvas', HTMLCanvasElement), layer.scene)
    }
    part('[data-layer-details]').hidden = !current
    input.textContent = current ? 'Edit layer' : 'Edit foreground'
    input.disabled = current ? current.locked || current.hidden : false
    if (current) {
      name.value = current.name
      name.disabled = current.locked
      part('[data-visibility-label]').textContent = current.hidden ? 'Show' : 'Hide'
      part('[data-lock-label]').textContent = current.locked ? 'Unlock' : 'Lock'
      button('[data-layer-duplicate]').disabled = full
      button('[data-layer-remove]').disabled = current.locked
    }
  }
  const choose = (id?: string) => {
    choice = id
    render()
    const layer = selected()
    status.textContent = layer?.locked ? 'Unlock to edit or remove this layer.' : ''
    if (layer?.hidden) status.textContent = 'Hidden layers stay in local files. Show this layer to edit or share it.'
  }
  const rebuildList = (id?: string) => {
    list.replaceChildren()
    choose(id)
    focusChoice()
  }
  const commit = (beforeId: string | undefined, message: string, rebuild = true) => {
    const active = editor.backgrounds().findIndex(layer => layer.id === beforeId && !layer.hidden && !layer.locked)
    editor.refresh(active)
    render(rebuild)
    status.textContent = message
  }
  const insert = (source?: StudioLayer) => {
    const layers = editor.backgrounds()
    if (layers.length >= maxStudioLayers) return
    const id = `new-${++serial}`
    const next = source
      ? structuredClone(source)
      : layerFromArt(id, `Layer ${layers.length + 1}`, {
          pattern: 'starfield',
          colors: ['#ad98ff', '#69c7ff', '#ffffff'],
          density: 540,
          opacity: 0.65,
          size: 1.3,
          speed: 0.5
        })
    if (source) {
      next.id = id
      next.name = `${source.name.slice(0, 35)} copy`
      next.locked = false
    }
    const before = activeId()
    editor.record()
    layers.splice(source ? layers.indexOf(source) : 0, 0, next)
    choice = id
    commit(
      before,
      next.hidden
        ? `${next.name} is hidden. Show this layer to edit or share it.`
        : `${next.name} added. Choose Edit layer to change its artwork.`
    )
    focusChoice()
  }
  requirePart(root, '[data-layers]', HTMLButtonElement).addEventListener(
    'click',
    () => {
      dialog.showModal()
      rebuildList(activeId())
    },
    { signal }
  )
  listen('[data-layer-foreground]', () => {
    choose()
  })
  list.addEventListener(
    'click',
    event => {
      if (!(event.target instanceof Element)) return
      const row = event.target.closest('[data-layer-select]')?.closest<HTMLElement>('[data-value]')
      if (row) choose(row.dataset.value)
    },
    { signal }
  )
  listen('[data-layer-add]', () => {
    insert()
  })
  listen('[data-layer-duplicate]', () => {
    const layer = selected()
    if (layer) insert(layer)
  })
  listen('[data-layer-remove]', () => {
    const layer = selected()
    if (!layer || layer.locked) return
    const layers = editor.backgrounds()
    const before = activeId()
    editor.record()
    const index = layers.indexOf(layer)
    layers.splice(index, 1)
    choice = layers[Math.min(index, layers.length - 1)]?.id
    commit(before, `${layer.name} removed. Use Undo to restore it.`)
    focusChoice()
  })
  listen('[data-layer-toggle]', () => {
    const layer = selected()
    if (!layer) return
    editor.record()
    layer.hidden = !layer.hidden
    commit(
      activeId(),
      layer.hidden
        ? 'Hidden layers stay in local files and are excluded from shared artwork.'
        : `${layer.name} is visible.`,
      false
    )
  })
  listen('[data-layer-lock]', () => {
    const layer = selected()
    if (!layer) return
    editor.record()
    layer.locked = !layer.locked
    commit(activeId(), layer.locked ? 'Unlock to edit or remove this layer.' : `${layer.name} unlocked.`)
  })
  name.addEventListener(
    'change',
    () => {
      const layer = selected()
      const value = name.value.trim().slice(0, 40)
      if (!layer || layer.locked) return
      if (!value || value === layer.name) {
        name.value = layer.name
        return
      }
      editor.record()
      layer.name = value
      commit(activeId(), `Layer renamed to ${value}.`)
    },
    { signal }
  )
  name.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Enter') {
        event.preventDefault()
        name.blur()
        focusChoice()
      }
    },
    { signal }
  )
  listen('[data-layer-apply]', () => {
    const layer = selected()
    if (layer?.locked || layer?.hidden) return
    dialog.close()
    editor.edit(layer ? editor.backgrounds().indexOf(layer) : -1)
  })
  dialog.addEventListener(
    'ui:reorder',
    event => {
      if (!(event instanceof CustomEvent)) return
      const detail: unknown = event.detail
      if (!detail || typeof detail !== 'object' || !('from' in detail) || !('to' in detail)) return
      const { from, to } = detail
      const layers = editor.backgrounds()
      if (typeof from !== 'number' || typeof to !== 'number' || !layers[to] || !layers[from] || from === to) return
      const moving = layers[from]
      if (moving.locked) {
        event.preventDefault()
        return
      }
      const before = activeId()
      editor.record()
      layers.splice(from, 1)
      layers.splice(to, 0, moving)
      commit(before, `${moving.name} moved to position ${to + 1}.`, false)
    },
    { signal }
  )
  return () => {
    if (!dialog.open) return
    // Undo can move a row while the inspector still edits a different layer.
    // Keep the dialog selection by ID unless history removed that layer.
    rebuildList(choice !== undefined && !selected() ? activeId() : choice)
  }
}
