import { Badge, Button, DropdownMenuItem, DropdownMenuRowActions, Resizable, Stack } from '@santi020k/lumen-react'
import { TextareaField, TextField } from '@santi020k/lumen-react/form-controls'
import { useEffect, useRef, useState } from 'react'

const initialNotes = [
  {
    id: 1,
    title: 'Studio journal',
    body: 'Collect references for the autumn collection.\n\nStart with texture, light and movement.'
  },
  { id: 2, title: 'Interview notes', body: 'Which part of the review process takes the most time?' },
  { id: 3, title: 'Next steps', body: 'Send a revised outline to the team on Thursday.' }
]
const storageKey = 'notebook.documents.v1'

const readNotes = (raw: string | null): typeof initialNotes => {
  if (raw === null) return initialNotes

  const notes: unknown = JSON.parse(raw)

  if (
    !Array.isArray(notes) ||
    notes.length === 0 ||
    !notes.every(
      (note: unknown): note is (typeof initialNotes)[number] =>
        typeof note === 'object' &&
        note !== null &&
        'id' in note &&
        typeof note.id === 'number' &&
        Number.isSafeInteger(note.id) &&
        'title' in note &&
        typeof note.title === 'string' &&
        'body' in note &&
        typeof note.body === 'string'
    )
  )
    throw new Error('Invalid notebook')

  // IDs are local to the notebook. Repair collisions without dropping either note.
  const ids = new Set(notes.map(note => note.id))
  return ids.size === notes.length ? notes : notes.map((note, index) => ({ ...note, id: index + 1 }))
}

export const StarterApp = () => {
  const [{ stored, unreadable, loadedRaw }] = useState(() => {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(storageKey)
      return { stored: readNotes(raw), unreadable: null, loadedRaw: raw }
    } catch {
      return { stored: initialNotes, unreadable: { raw }, loadedRaw: raw }
    }
  })
  const [recovery, setRecovery] = useState(unreadable)
  // The stored text this window last read or wrote. Another window may have saved since.
  const [storedRaw, setStoredRaw] = useState(loadedRaw)
  const [notes, setNotes] = useState(stored)
  const [selected, setSelected] = useState(stored[0]?.id ?? 1)
  const [saved, setSaved] = useState(stored)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [narrow] = useState(() => window.matchMedia('(max-width: 48rem)'))
  const [vertical, setVertical] = useState(narrow.matches)
  const [inspecting, setInspecting] = useState(true)
  const titleRef = useRef<HTMLInputElement>(null)
  const note = notes.find(entry => entry.id === selected) ?? notes[0]
  const dirty = saved !== notes

  useEffect(() => {
    const adapt = () => {
      setVertical(narrow.matches)
    }
    narrow.addEventListener('change', adapt)
    return () => {
      narrow.removeEventListener('change', adapt)
    }
  }, [narrow])

  if (!note) return null

  const update = (patch: Partial<Pick<typeof note, 'title' | 'body'>>) => {
    setNotes(notes.map(entry => (entry.id === selected ? { ...entry, ...patch } : entry)))
    setMessage('')
  }

  const add = (copy: boolean) => {
    const ids = new Set(notes.map(item => item.id))
    let id = 1
    while (ids.has(id)) id += 1
    setNotes([...notes, { id, title: copy ? `${note.title} copy` : '', body: copy ? note.body : '' }])
    setSelected(id)
    setMessage(copy ? 'Note duplicated.' : 'New note created.')
    requestAnimationFrame(() => titleRef.current?.focus())
  }

  const write = () => {
    if (localStorage.getItem(storageKey) !== storedRaw) {
      setMessage('Saved notes changed. Copy your edits before reloading.')
      return
    }
    if (recovery && recovery.raw !== null) {
      const backup = `${storageKey}.unreadable`
      const original = localStorage.getItem(backup)
      if (original !== null && original !== recovery.raw) {
        setMessage('A different backup already exists. Copy your edits before clearing it.')
        return
      }
      localStorage.setItem(backup, recovery.raw)
    }
    const raw = JSON.stringify(notes)
    localStorage.setItem(storageKey, raw)
    setStoredRaw(raw)
    setRecovery(null)
    setSaved(notes)
    setMessage('Saved on this device.')
  }

  // Serialize the version check and write together across windows sharing this origin.
  const save = async () => {
    if (saving) return
    try {
      if (navigator.locks) {
        setSaving(true)
        await navigator.locks.request(storageKey, write)
      } else {
        write()
      }
    } catch {
      setMessage('Storage unavailable. Your edits are still here. Try saving again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="starter-app">
      <Stack gap="lg">
        <header className="starter-actions">
          <h1 style={{ margin: 0, marginInlineEnd: 'auto' }}>Notebook</h1>
          <Button
            variant="outline"
            onClick={() => {
              add(false)
            }}
          >
            New note
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {recovery && recovery.raw !== null ? 'Back up original and save' : 'Save all'}
          </Button>
          <DropdownMenuRowActions label="Notebook actions">
            <DropdownMenuItem
              onClick={() => {
                add(true)
              }}
            >
              Duplicate note
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setInspecting(!inspecting)
              }}
            >
              {inspecting ? 'Hide inspector' : 'Show inspector'}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!dirty}
              onClick={() => {
                setNotes(saved)
                setSelected(saved[0]?.id ?? 1)
                setMessage('Restored the last saved notebook.')
              }}
            >
              Undo all unsaved edits
            </DropdownMenuItem>
          </DropdownMenuRowActions>
        </header>
        {recovery && (
          <p role="alert">
            {recovery.raw === null
              ? 'Could not read device storage. Your edits are in this window until you save.'
              : 'Could not open saved notes. Saving will keep the original data in a separate backup.'}
          </p>
        )}
        <Resizable
          direction={vertical ? 'vertical' : 'horizontal'}
          defaultSizes={inspecting ? [24, 52, 24] : [28, 72]}
          minSize={16}
          style={{ height: vertical ? 'max(80vh, 46rem)' : 'max(64vh, 30rem)' }}
        >
          <nav aria-label="Notes">
            <Stack gap="sm">
              {notes.map(entry => (
                <Button
                  key={entry.id}
                  variant={selected === entry.id ? 'secondary' : 'ghost'}
                  aria-pressed={selected === entry.id}
                  onClick={() => {
                    setSelected(entry.id)
                  }}
                  style={{ justifyContent: 'start', whiteSpace: 'normal', height: 'auto' }}
                >
                  {entry.title.trim() || 'Untitled'}
                </Button>
              ))}
            </Stack>
          </nav>
          <section aria-label="Editor">
            <Stack gap="lg">
              <TextField
                label="Title"
                name="title"
                id="note-title"
                ref={titleRef}
                value={note.title}
                maxLength={120}
                onChange={event => {
                  update({ title: event.currentTarget.value })
                }}
              />
              <TextareaField
                label="Note"
                name="body"
                id="note-body"
                value={note.body}
                rows={vertical ? 5 : 14}
                onChange={event => {
                  update({ body: event.currentTarget.value })
                }}
              />
            </Stack>
          </section>
          {inspecting && (
            <aside aria-label="Inspector">
              <Stack gap="md" align="start">
                <h2>Inspector</h2>
                <Badge variant="secondary">{dirty ? 'Unsaved changes' : 'Up to date'}</Badge>
                <span>{note.body.trim().split(/\s+/u).filter(Boolean).length} words</span>
                <span>{Array.from(note.body).length} characters</span>
              </Stack>
            </aside>
          )}
        </Resizable>
        <span role="status">{message}</span>
      </Stack>
    </main>
  )
}
