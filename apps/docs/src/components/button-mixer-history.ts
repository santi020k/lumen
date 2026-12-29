export function createHistory<T>(initial: T) {
  const past: T[] = []
  const future: T[] = []
  let current = structuredClone(initial)
  let group: unknown
  return {
    get canUndo() {
      return past.length > 0
    },
    get canRedo() {
      return future.length > 0
    },
    record(value: T, source?: unknown) {
      if (JSON.stringify(current) === JSON.stringify(value)) return
      if (!source || group !== source) {
        past.push(current)
        if (past.length > 100) past.shift()
      }
      group = source
      current = structuredClone(value)
      future.length = 0
    },
    endGroup: () => {
      group = undefined
    },
    move(redo: boolean) {
      group = undefined
      const next = (redo ? future : past).pop()
      if (next === undefined) return
      const other = redo ? past : future
      other.push(current)
      current = next
      return structuredClone(current)
    }
  }
}

export function setupHistory<T>(root: HTMLElement, read: () => T, restore: (entry: T) => boolean) {
  const history = createHistory(read())
  const undo = root.querySelector<HTMLButtonElement>('[data-undo]')
  const redo = root.querySelector<HTMLButtonElement>('[data-redo]')
  let restoring = false
  function sync() {
    if (undo) undo.disabled = !history.canUndo
    if (redo) redo.disabled = !history.canRedo
  }
  function move(forward: boolean) {
    const entry = history.move(forward)
    if (entry === undefined) return
    restoring = true
    try {
      if (!restore(entry)) history.move(!forward)
    } finally {
      restoring = false
      sync()
    }
  }
  undo?.addEventListener('click', () => {
    move(false)
  })
  redo?.addEventListener('click', () => {
    move(true)
  })
  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || !(event.metaKey || event.ctrlKey)) return
    if (event.target instanceof HTMLInputElement && ['text', 'search', 'url'].includes(event.target.type)) return
    const key = event.key.toLowerCase()
    if (key !== 'z' && key !== 'y') return
    event.preventDefault()
    move(event.shiftKey || key === 'y')
  })
  root.addEventListener('change', history.endGroup)
  root.addEventListener('focusout', history.endGroup)
  sync()
  return (input?: HTMLInputElement) => {
    if (restoring) return
    const group = input && ['range', 'color', 'text'].includes(input.type) ? input : undefined
    history.record(read(), group)
    sync()
  }
}
