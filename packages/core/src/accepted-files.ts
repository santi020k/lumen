const matchesAcceptToken = (file: File, token: string): boolean => {
  if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token)

  // The browser reports no type for formats it doesn't know, so only the server can judge the file.
  if (!file.type || token === '*/*') return true

  const type = file.type.toLowerCase()

  return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token
}

/**
 * Keeps the files that match a file input's `accept` value. The system file picker applies `accept`
 * itself, but files dropped on the page skip that check.
 */
export const filterLumenAcceptedFiles = (files: Iterable<File>, accept: string): File[] => {
  const tokens = accept
    .split(',')
    .map(token => token.trim().toLowerCase())
    .filter(Boolean)

  if (!tokens.length) return [...files]

  return [...files].filter(file => tokens.some(token => matchesAcceptToken(file, token)))
}

export interface LumenFileDropResult {
  /** Whether the input received files and dispatched its events. */
  applied: boolean
  /** Whether `accept` excluded at least one dropped file. */
  rejected: boolean
}

const createFileList = (files: readonly File[]): FileList | undefined => {
  try {
    const transfer = new DataTransfer()

    for (const file of files) transfer.items.add(file)

    return transfer.files
  } catch {
    return undefined
  }
}

/**
 * Puts dropped files into a file input as if the person had picked them, and dispatches its `input` and
 * `change` events. Files that `accept` excludes are left out, and a single-file input keeps the first
 * match. The current selection stays when no dropped file can be used.
 */
export const dropLumenFiles = (input: HTMLInputElement, files: FileList | null | undefined): LumenFileDropResult => {
  if (!files?.length || input.matches(':disabled')) return { applied: false, rejected: false }

  const accepted = filterLumenAcceptedFiles(files, input.accept)
  const rejected = accepted.length < files.length
  const selected = input.multiple ? accepted : accepted.slice(0, 1)
  const list = selected.length === files.length ? files : createFileList(selected)

  if (!list?.length) return { applied: false, rejected }

  input.files = list

  input.dispatchEvent(new Event('input', { bubbles: true }))

  input.dispatchEvent(new Event('change', { bubbles: true }))

  return { applied: true, rejected }
}

/**
 * Keeps a file dragged over a disabled upload from being opened by the browser, which would leave the
 * page. Returns whether the upload is disabled, so the caller can ignore the event.
 */
export const blockLumenDisabledFileDrag = (input: HTMLInputElement, event: DragEvent): boolean => {
  if (!input.matches(':disabled')) return false

  const types: readonly string[] = event.dataTransfer?.types ?? []

  if (event.dataTransfer && types.includes('Files')) {
    event.preventDefault()

    event.dataTransfer.dropEffect = 'none'
  }

  return true
}
