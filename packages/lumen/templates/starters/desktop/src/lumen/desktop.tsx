import {
  Badge,
  Button,
  DropdownMenuItem,
  DropdownMenuRowActions,
  Field,
  Input,
  Label,
  Resizable,
  Stack,
  Textarea
} from '@santi020k/lumen-react'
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
const narrow = window.matchMedia('(max-width: 48rem)')

const readNotes = (): typeof initialNotes => {
  const raw = localStorage.getItem(storageKey)
  if (!raw) return initialNotes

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

  return notes
}

export const StarterApp = () => {
  const [{ stored, readFailed }] = useState(() => {
    try {
      return { stored: readNotes(), readFailed: false }
    } catch {
      return { stored: initialNotes, readFailed: true }
    }
  })
  const [notes, setNotes] = useState(stored)
  const [selected, setSelected] = useState(stored[0]?.id ?? 1)
  const [saved, setSaved] = useState(stored)
  const [message, setMessage] = useState(
    readFailed ? 'Could not open saved notes. Saving is disabled to protect your data.' : ''
  )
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
  }, [])

  if (!note) return null

  const update = (patch: Partial<Pick<typeof note, 'title' | 'body'>>) => {
    setNotes(notes.map(entry => (entry.id === selected ? { ...entry, ...patch } : entry)))
    setMessage('')
  }

  const add = (copy: boolean) => {
    const id = notes.reduce((max, item) => Math.max(max, item.id), 0) + 1
    setNotes([...notes, { id, title: copy ? `${note.title} copy` : '', body: copy ? note.body : '' }])
    setSelected(id)
    setMessage(copy ? 'Note duplicated.' : 'New note created.')
    requestAnimationFrame(() => titleRef.current?.focus())
  }

  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes))
      setSaved(notes)
      setMessage('Saved on this device.')
    } catch {
      setMessage('Storage unavailable. Your edits are still here. Try saving again.')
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
          <Button disabled={readFailed} onClick={save}>
            Save all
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
        <Resizable
          direction={vertical ? 'vertical' : 'horizontal'}
          defaultSizes={inspecting ? [24, 52, 24] : [28, 72]}
          minSize={16}
          style={{ height: 'max(64vh, 30rem)' }}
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
              <Field>
                <Label htmlFor="note-title">Title</Label>
                <Input
                  id="note-title"
                  ref={titleRef}
                  value={note.title}
                  maxLength={120}
                  onChange={event => {
                    update({ title: event.currentTarget.value })
                  }}
                />
              </Field>
              <Field>
                <Label htmlFor="note-body">Note</Label>
                <Textarea
                  id="note-body"
                  value={note.body}
                  rows={vertical ? 5 : 14}
                  onChange={event => {
                    update({ body: event.currentTarget.value })
                  }}
                />
              </Field>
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
