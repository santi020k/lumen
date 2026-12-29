import { maxSavedMixes, parseSavedMixes, type SavedMix } from './button-mixer'
import { buttonLibrary } from './button-mixer-code'
import { setupGallery } from './button-mixer-gallery'
import { setupLibrary } from './button-mixer-library'
import type { Tokens } from './button-mixer-tokens'
import {
  decodeShare,
  exportFileName,
  exportMixes,
  fingerprint,
  type MergeResult,
  maxImportBytes,
  mergeMixes,
  parseImport,
  shareUrl,
  uniqueName
} from './button-mixer-transfer'

const key = 'lumen.button-mixer.v1'
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

interface TransferOptions {
  root: HTMLElement
  name: HTMLInputElement
  status: HTMLElement
  tokens: () => Tokens
  current: () => SavedMix
  items: () => SavedMix[]
  loadShared: (item: SavedMix, shared?: Tokens) => void
  importMixes: (incoming: SavedMix[], shared?: Tokens) => MergeResult | undefined
}

export function download(fileName: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 0)
}

function setupTransfer({ root, name, status, current, items, loadShared, importMixes, tokens }: TransferOptions) {
  const share = root.querySelector<HTMLButtonElement>('[data-share-mix]')
  const shareField = root.querySelector<HTMLInputElement>('[data-share-url]')
  const exportOne = root.querySelector<HTMLButtonElement>('[data-export-mix]')
  const exportAll = root.querySelector<HTMLButtonElement>('[data-export-all]')
  const importFile = root.querySelector<HTMLInputElement>('[data-import-mix]')
  if (shareField) shareField.readOnly = true
  if (importFile) importFile.accept = '.json,application/json'

  const showShareField = (url: string) => {
    if (!shareField) return false
    shareField.value = url
    shareField.hidden = false
    shareField.focus()
    shareField.select()
    return true
  }

  const copyLink = async () => {
    const url = shareUrl(window.location.href, current(), tokens())
    const fallback = () => {
      status.textContent = showShareField(url)
        ? 'Copy the share link below.'
        : 'Could not copy the share link. Check clipboard permissions.'
    }
    if (!navigator.clipboard) {
      fallback()
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      if (shareField) shareField.hidden = true
      status.textContent = 'Link copied with global tokens.'
    } catch {
      fallback()
    }
  }
  share?.addEventListener('click', () => {
    void copyLink()
  })

  exportOne?.addEventListener('click', () => {
    const item = current()
    const named = { ...item, name: item.name || item.design.label }
    download(exportFileName(named.name), exportMixes([named], tokens()))
    status.textContent = `Exported “${named.name}”.`
  })

  exportAll?.addEventListener('click', () => {
    const saved = items()
    if (saved.length === 0) {
      status.textContent = 'There are no saved presets to export yet.'
      return
    }
    download(exportFileName(), exportMixes(saved, tokens()))
    status.textContent = `Exported ${plural(saved.length, 'saved preset')}.`
  })

  const importPresetFile = async () => {
    if (!importFile) return
    const file = importFile.files?.[0]
    importFile.value = ''
    if (!file) return
    if (file.size > maxImportBytes) {
      status.textContent = `That file is too large. Import a JSON file under ${maxImportBytes / 1024} KB.`
      return
    }
    try {
      const text = await file.text()
      const parsed = parseImport(text)
      if (!parsed.ok) {
        status.textContent =
          parsed.reason === 'empty'
            ? 'That file has no valid button presets.'
            : 'That file is not a valid button preset export.'
        return
      }
      const result = importMixes(parsed.mixes, parsed.tokens)
      if (!result) return
      const notes: string[] = []
      if (parsed.tokens && (result.added.length || result.duplicates || !parsed.mixes.length))
        notes.push('Global tokens imported')
      if (result.renamed) notes.push(`${plural(result.renamed, 'name')} changed to avoid overwriting`)
      if (result.duplicates) notes.push(`${plural(result.duplicates, 'duplicate')} skipped`)
      if (result.full) notes.push(`${result.full} left out because all ${maxSavedMixes} slots are full`)
      if (parsed.rejected) notes.push(`${parsed.rejected} invalid skipped`)
      const detail = notes.length ? ` ${notes.join('. ')}.` : ''
      const [first] = result.added
      if (first)
        status.textContent = `Imported ${plural(result.added.length, 'preset')} and loaded “${first.name}”.${detail}`
      else if (result.full)
        status.textContent = `All ${maxSavedMixes} slots are full. Delete a preset before importing.${detail}`
      else status.textContent = `No new presets.${detail}`
    } catch {
      status.textContent = 'Could not read that file.'
    }
  }
  importFile?.addEventListener('change', () => {
    void importPresetFile()
  })

  const openShared = () => {
    if (!root.isConnected) {
      window.removeEventListener('hashchange', openShared)
      return
    }
    const result = decodeShare(window.location.hash)
    if (result.kind === 'none') return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = root.querySelector('.stages') ?? root
    target.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' })
    if (result.kind === 'invalid') {
      status.textContent = 'This share link is invalid or incomplete. The current design is unchanged.'
      return
    }
    loadShared(result.mix, result.tokens)
    status.textContent = `Opened shared preset “${result.mix.name}”. Save it to keep it in this browser.`
    name.focus({ preventScroll: true })
  }
  window.addEventListener('hashchange', openShared)
  document.addEventListener(
    'astro:before-swap',
    () => {
      window.removeEventListener('hashchange', openShared)
    },
    { once: true }
  )
  // Wait until the mixer finishes setting up before applying a shared design.
  queueMicrotask(openShared)
}

export function setupShelf(
  root: HTMLElement,
  snapshot: () => SavedMix,
  load: (item: SavedMix) => void,
  tokens: () => Tokens,
  receive: (next: Tokens, preview: boolean) => void,
  refresh: () => void,
  compare: (item: SavedMix) => void
) {
  const list = root.querySelector<HTMLElement>('[data-saved-list]')
  const template = root.querySelector<HTMLTemplateElement>('[data-saved-template]')
  const name = root.querySelector<HTMLInputElement>('[data-save-name]')
  const status = root.querySelector<HTMLElement>('[data-save-status]')
  const save = root.querySelector<HTMLButtonElement>('[data-save]')
  const remove = root.querySelector<HTMLButtonElement>('[data-remove]')
  if (!list || !template || !name || !status || !save || !remove) return

  let draft: SavedMix | undefined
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
    draft = undefined
    active = item
    name.value = item?.name ?? ''
    status.textContent = ''
    updateActions()
    manager.select(item)
  }

  const exportCss = root.querySelector<HTMLButtonElement>('[data-export-library]')
  let library = buttonLibrary(items)
  let exported = false
  const draw = () => {
    library = buttonLibrary(items)
    exported = false
    if (exportCss) exportCss.disabled = !items.length
    manager.draw(items, library.classes, active)
  }
  const manager = setupLibrary(root, list, template, {
    compare,
    status,
    choose: item => {
      select(item)
      load(item)
    },
    commit: (next, copy) => {
      const selected = active?.name
      if (!persist(next)) return false
      active = items.find(item => item.name === selected)
      status.textContent = ''
      draw()
      if (copy) {
        select(copy)
        load(copy)
        status.textContent = `Created “${copy.name}”.`
      } else refresh()
      return true
    }
  })
  draw()
  exportCss?.addEventListener('click', () => {
    if (!items.length) return
    library = buttonLibrary(items, tokens())
    download('lumen-buttons.css', `${library.css}\n`, 'text/css')
    exported = true
    const useCss = root.querySelector<HTMLInputElement>('[data-use-css]')
    const global = root.querySelector<HTMLInputElement>('[data-global-tokens]')
    if (global) global.checked = false
    if (useCss) {
      useCss.checked = true
      useCss.dispatchEvent(new Event('input', { bubbles: true }))
    }
    status.textContent = `Downloaded ${plural(items.length, 'preset')} in lumen-buttons.css. Select a saved preset for its markup.`
  })
  setupGallery(root, item => {
    select()
    draft = item
    name.value = uniqueName(item.name, new Set(items.map(entry => entry.name)))
    load(item)
    status.textContent = `${item.name} applied.`
  })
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
    const item = { ...(updating ? active : {}), ...snapshot(), name: title }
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
    refresh()
    status.textContent = `“${title}” deleted. The current design is still available.`
    name.focus()
  })
  remove.addEventListener('blur', updateActions)
  setupTransfer({
    root,
    tokens,
    name,
    status,
    current: () => {
      const title = name.value.trim()
      return { ...active, ...snapshot(), name: title || active?.name || '' }
    },
    items: () => items,
    loadShared: (item, shared) => {
      if (shared) receive(shared, true)
      select()
      name.value = item.name
      load(item)
      updateActions()
    },
    importMixes: (incoming, shared): MergeResult | undefined => {
      const result = mergeMixes(items, incoming, maxSavedMixes)
      const first = result.added[0]
      if (!first) {
        if (shared && (result.duplicates || !incoming.length)) {
          receive(shared, false)
          exported = false
          refresh()
        }
        return result
      }
      if (!persist(result.next)) return undefined
      if (shared) receive(shared, false)
      draw()
      select(first)
      load(first)
      return result
    }
  })
  return {
    clear: () => {
      select()
    },
    selection: () => ({ items, saved: active?.name, draft, name: name.value }),
    restore: (selection: {
      items: SavedMix[]
      saved: string | undefined
      draft: SavedMix | undefined
      name: string
    }) => {
      if (JSON.stringify(items) !== JSON.stringify(selection.items)) {
        if (!persist(selection.items)) return false
        draw()
      }
      select(items.find(item => item.name === selection.saved))
      draft = selection.draft
      name.value = selection.name
      exported = false
      updateActions()
      return true
    },
    selected: () => active ?? draft,
    className: () => (active && name.value.trim() === active.name ? library.classes[items.indexOf(active)] : undefined),
    usesLibrary: () => exported && active && fingerprint({ ...snapshot(), name: active.name }) === fingerprint(active),
    selectSingleFile: () => {
      exported = false
    }
  }
}
