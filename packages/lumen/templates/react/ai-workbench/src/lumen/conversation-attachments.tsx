import { Alert, Attachment, Button, FileUpload, Stack } from '@santi020k/lumen-react'
import { useEffect, useRef, useState } from 'react'

import type { ConversationAttachment } from './conversation.js'

export interface ConversationUploadOptions {
  upload: (file: File, signal: AbortSignal) => Promise<ConversationAttachment>
  /** Return safe localized feedback, or undefined to accept. */
  validate?: (file: File) => string | undefined
  accept?: string
  maxFiles?: number
  maxBytes?: number
}

interface UploadEntry {
  id: number
  file: File
  phase: 'pending' | 'ready' | 'error'
  attachment?: ConversationAttachment
}

const english = {
  choose: 'Attach files',
  remove: 'Remove attachment',
  retry: 'Retry upload',
  pending: 'Uploading',
  ready: 'Ready',
  error: 'Upload failed. Retry or remove the file.',
  limits: 'Too many files or a file exceeds the upload size limit.'
}

/** Selection starts the host upload. Removal/unmount abort it; stale results never reappear. */
export const ConversationAttachments = ({
  options,
  onChange,
  disabled = false,
  labels
}: {
  options: ConversationUploadOptions
  onChange: (attachments: ConversationAttachment[], pending: boolean) => void
  disabled?: boolean
  labels?: Partial<typeof english>
}) => {
  const text = { ...english, ...labels }
  const [entries, setEntries] = useState<UploadEntry[]>([])
  const latestRef = useRef<UploadEntry[]>([])
  const controllersRef = useRef(new Map<number, AbortController>())
  const nextIdRef = useRef(0)
  const mountedRef = useRef(false)
  const [message, setMessage] = useState('')
  const [inputRevision, setInputRevision] = useState(0)
  const maxFiles = options.maxFiles ?? 5
  const maxBytes = options.maxBytes ?? 10 * 1024 * 1024

  if (!Number.isSafeInteger(maxFiles) || maxFiles < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1)
    throw new RangeError('Attachment limits must be positive integers.')

  useEffect(() => {
    mountedRef.current = true

    const active = controllersRef.current

    return () => {
      mountedRef.current = false

      for (const controller of active.values()) controller.abort()

      active.clear()
    }
  }, [])

  const commit = (next: UploadEntry[]) => {
    latestRef.current = next

    if (!mountedRef.current) return

    setEntries(next)

    onChange(
      next.flatMap(entry => (entry.attachment ? [entry.attachment] : [])),
      next.some(entry => entry.phase !== 'ready')
    )
  }

  const upload = async (entry: UploadEntry) => {
    const controller = new AbortController()

    controllersRef.current.set(entry.id, controller)

    try {
      const attachment = await options.upload(entry.file, controller.signal)

      if (!mountedRef.current || controller.signal.aborted || controllersRef.current.get(entry.id) !== controller)
        return

      if (!attachment.id.trim() || typeof attachment.name !== 'string')
        throw new TypeError('Invalid uploaded attachment.')

      commit(
        latestRef.current.map(item =>
          item.id === entry.id
            ? { ...item, phase: 'ready', attachment: { id: attachment.id, name: attachment.name } }
            : item
        )
      )
    } catch {
      if (!mountedRef.current || controller.signal.aborted) return

      commit(latestRef.current.map(item => (item.id === entry.id ? { ...item, phase: 'error' } : item)))
    } finally {
      if (controllersRef.current.get(entry.id) === controller) controllersRef.current.delete(entry.id)
    }
  }

  return (
    <Stack gap="related">
      <FileUpload
        key={inputRevision}
        label={text.choose}
        accept={options.accept}
        multiple
        disabled={disabled}
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? [])

          setInputRevision(current => current + 1)

          const issue = files.map(file => options.validate?.(file)).find(Boolean)

          if (latestRef.current.length + files.length > maxFiles || files.some(file => file.size > maxBytes) || issue) {
            setMessage(issue || text.limits)

            return
          }

          setMessage('')

          const additions: UploadEntry[] = files.map(file => ({ id: ++nextIdRef.current, file, phase: 'pending' }))

          commit([...latestRef.current, ...additions])

          for (const entry of additions) upload(entry).catch(reportError)
        }}
      />
      {message && (
        <Alert role="alert" variant="warning">
          {message}
        </Alert>
      )}
      {entries.map(entry => (
        <Attachment key={entry.id}>
          <Stack direction="horizontal" gap="related" wrap>
            <span>{entry.file.name}</span>
            <span role="status">{text[entry.phase]}</span>
            {entry.phase === 'error' && (
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => {
                  commit(latestRef.current.map(item => (item.id === entry.id ? { ...item, phase: 'pending' } : item)))

                  upload(entry).catch(reportError)
                }}
              >
                {text.retry}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              aria-label={`${text.remove}: ${entry.file.name}`}
              onClick={() => {
                controllersRef.current.get(entry.id)?.abort()

                controllersRef.current.delete(entry.id)

                commit(latestRef.current.filter(item => item.id !== entry.id))
              }}
            >
              {text.remove}
            </Button>
          </Stack>
        </Attachment>
      ))}
    </Stack>
  )
}
