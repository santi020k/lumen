/**
 * Draft storage and request ordering for the recoverable form. Nothing here touches React or the
 * DOM, so the rules that keep drafts safe can be tested and changed in one place.
 *
 * Drafts hold only fields you allowlist. Treat everything read back from storage as untrusted: it
 * may be stale, edited by hand, written by an older version, or larger than you expect.
 */

/** Bump this when the stored shape changes; older drafts are then ignored instead of misread. */
export const recoverableDraftVersion = 1

/** Drafts older than this are dropped on read. Seven days. */
export const defaultDraftMaxAgeMs = 7 * 24 * 60 * 60 * 1000

/** The largest stored draft that is parsed at all. */
export const maxDraftBytes = 16_384

/** The longest value kept for one field. Longer values are dropped, not truncated. */
export const maxDraftValueLength = 4000

/** The subset of Web Storage the draft store uses, so tests and apps can pass their own. */
export type DraftStorage = Pick<Storage, 'getItem' | 'removeItem' | 'setItem'>

export type DraftValues = Readonly<Record<string, string>>

export interface RecoverableDraft {
  /** Index of the step the person was on. Restoring may still start earlier. */
  step: number
  /** Milliseconds since the epoch. */
  savedAt: number
  values: DraftValues
}

// Names that commonly hold credentials, payment, or identity data. They are never stored, even
// when an allowlist names them by mistake. Your allowlist stays the primary control.
// cspell:words iban
const sensitiveNameParts = [
  'password',
  'passcode',
  'secret',
  'token',
  'otp',
  'pin',
  'cvc',
  'cvv',
  'card',
  'iban',
  'ssn',
  'tax',
  'email',
  'phone',
  'access'
] as const

const normalizeName = (name: string): string => name.toLowerCase().replaceAll(/[^a-z\d]/gu, '')

/** True for field names that look like credentials, payment, or contact details. */
export const isSensitiveFieldName = (name: string): boolean => {
  const normalized = normalizeName(name)

  return sensitiveNameParts.some(part => normalized.includes(part))
}

const draftIdPattern = /^[a-z\d][a-z\d-]{0,63}$/u

/** The storage key for one form. IDs are short kebab-case names so keys never collide or grow. */
export const createDraftKey = (draftId: string): string => {
  if (!draftIdPattern.test(draftId)) throw new Error('Use a short kebab-case draft ID, such as project-request.')

  return `lumen-recoverable-form:v${recoverableDraftVersion}:${draftId}`
}

/** Keeps only allowlisted, non-sensitive string values within the length limit. */
export const pickDraftValues = (
  values: Readonly<Record<string, unknown>>,
  allowlist: readonly string[]
): Record<string, string> => {
  const picked: Record<string, string> = {}

  for (const name of allowlist) {
    if (isSensitiveFieldName(name) || !Object.hasOwn(values, name)) continue

    const value = values[name]

    if (typeof value !== 'string' || value.length > maxDraftValueLength) continue

    picked[name] = value
  }

  return picked
}

/** True when at least one stored value has content worth offering back. */
export const hasDraftContent = (values: DraftValues): boolean =>
  Object.values(values).some(value => value.trim() !== '')

export const serializeDraft = (draft: RecoverableDraft, allowlist: readonly string[]): string =>
  JSON.stringify({
    savedAt: draft.savedAt,
    step: draft.step,
    values: pickDraftValues(draft.values, allowlist),
    version: recoverableDraftVersion
  })

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export interface ParseDraftOptions {
  allowlist: readonly string[]
  maxAgeMs?: number
  now?: number
  stepCount: number
}

/** Reads a stored draft. Anything malformed, foreign, expired, or empty returns undefined. */
export const parseDraft = (raw: string | null, options: ParseDraftOptions): RecoverableDraft | undefined => {
  if (raw === null || raw.length === 0 || raw.length > maxDraftBytes) return undefined

  let parsed: unknown

  try {
    parsed = JSON.parse(raw)
  } catch {
    return undefined
  }

  if (!isRecord(parsed) || parsed.version !== recoverableDraftVersion || !isRecord(parsed.values)) return undefined

  const { savedAt, step } = parsed
  const now = options.now ?? Date.now()
  const maxAgeMs = options.maxAgeMs ?? defaultDraftMaxAgeMs

  if (typeof savedAt !== 'number' || !Number.isFinite(savedAt) || savedAt > now || now - savedAt > maxAgeMs) {
    return undefined
  }

  const values = pickDraftValues(parsed.values, options.allowlist)

  if (!hasDraftContent(values)) return undefined

  const lastStep = Math.max(0, options.stepCount - 1)
  const safeStep = typeof step === 'number' && Number.isInteger(step) ? Math.min(Math.max(step, 0), lastStep) : 0

  return { savedAt, step: safeStep, values }
}

export interface DraftStore {
  clear: () => boolean
  read: () => RecoverableDraft | undefined
  /** Returns false when storage refused the write, for example when it is full or disabled. */
  write: (draft: RecoverableDraft) => boolean
}

export interface DraftStoreOptions extends Omit<ParseDraftOptions, 'now'> {
  draftId: string
  now?: () => number
  storage: DraftStorage | undefined
}

/** A draft store that never throws: private browsing, quotas, and blocked storage all degrade quietly. */
export const createDraftStore = ({
  draftId,
  now = Date.now,
  storage,
  ...parseOptions
}: DraftStoreOptions): DraftStore => {
  const key = createDraftKey(draftId)

  const clear = (): boolean => {
    try {
      if (!storage) return false
      storage.removeItem(key)
      return true
    } catch {
      return false
    }
  }

  return {
    clear,
    read: () => {
      let raw: string | null = null

      try {
        raw = storage?.getItem(key) ?? null
      } catch {
        return
      }

      const draft = parseDraft(raw, { ...parseOptions, now: now() })

      // Drop unreadable or expired drafts so they are not parsed again on every visit.
      if (raw !== null && !draft) clear()

      return draft
    },
    write: draft => {
      if (!storage) return false

      const values = pickDraftValues(draft.values, parseOptions.allowlist)

      if (!hasDraftContent(values)) {
        return clear()
      }

      const serialized = serializeDraft({ ...draft, values }, parseOptions.allowlist)

      if (serialized.length > maxDraftBytes) return false

      try {
        storage.setItem(key, serialized)

        return true
      } catch {
        return false
      }
    }
  }
}

/** Reads `localStorage` only in a browser and only when the page may use it. */
export const getBrowserDraftStorage = (): DraftStorage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

export interface LatestRequest {
  /** True while no newer request has started and this one has not been cancelled. */
  isCurrent: () => boolean
  signal: AbortSignal
}

export interface LatestRequestGuard {
  /** Starts a request and aborts the previous one. */
  begin: () => LatestRequest
  /** Aborts the current request, for example when the form unmounts. */
  cancel: () => void
}

/** Lets only the newest request change the screen; older responses are ignored when they arrive. */
export const createLatestRequestGuard = (): LatestRequestGuard => {
  let current: AbortController | null = null

  return {
    begin: () => {
      current?.abort()

      const controller = new AbortController()

      current = controller

      return { isCurrent: () => current === controller && !controller.signal.aborted, signal: controller.signal }
    },
    cancel: () => {
      current?.abort()

      current = null
    }
  }
}

/** Reads one control's text from FormData; files and missing names read as an empty string. */
export const readFormText = (data: FormData, name: string): string => {
  const value = data.get(name)

  return typeof value === 'string' ? value : ''
}
