import { describe, expect, test as it } from 'vitest'

import {
  createDraftKey,
  createDraftStore,
  createLatestRequestGuard,
  type DraftStorage,
  defaultDraftMaxAgeMs,
  isSensitiveFieldName,
  maxDraftBytes,
  maxDraftValueLength,
  parseDraft,
  pickDraftValues,
  recoverableDraftVersion,
  serializeDraft
} from '../templates/react/recoverable-form/src/lumen/recoverable-form-model.js'

const allowlist = ['projectName', 'summary', 'timeline'] as const
const now = 1_800_000_000_000

const memoryStorage = (): DraftStorage & { entries: Map<string, string> } => {
  const entries = new Map<string, string>()

  return {
    entries,
    getItem: key => entries.get(key) ?? null,
    removeItem: key => {
      entries.delete(key)
    },
    setItem: (key, value) => {
      entries.set(key, value)
    }
  }
}

const stored = (values: Record<string, unknown>, overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({ savedAt: now - 1000, step: 1, values, version: recoverableDraftVersion, ...overrides })

describe('draft allowlist', () => {
  it('keeps only allowlisted string values', () => {
    expect(pickDraftValues({ projectName: 'Atlas', summary: 42, timeline: 'month', unlisted: 'x' }, allowlist)).toEqual(
      { projectName: 'Atlas', timeline: 'month' }
    )
  })

  it('never keeps sensitive names, even when allowlisted', () => {
    for (const name of ['password', 'contactEmail', 'apiToken', 'card_number', 'one-time-OTP', 'accessCode', 'phone']) {
      expect(isSensitiveFieldName(name)).toBe(true)
      expect(pickDraftValues({ [name]: 'value' }, [name])).toEqual({})
    }

    expect(isSensitiveFieldName('projectName')).toBe(false)
  })

  it('drops overlong values instead of truncating them', () => {
    expect(pickDraftValues({ summary: 'a'.repeat(maxDraftValueLength + 1) }, allowlist)).toEqual({})
  })

  it('ignores inherited and prototype keys', () => {
    const values = { ['__proto__']: { projectName: 'polluted' } }

    expect(pickDraftValues(values, [...allowlist, '__proto__'])).toEqual({})
  })
})

describe('draft keys', () => {
  it('are versioned and scoped to one form', () => {
    expect(createDraftKey('project-request')).toBe(`lumen-recoverable-form:v${recoverableDraftVersion}:project-request`)
  })

  it('reject IDs that could collide or grow without bound', () => {
    for (const id of ['', 'Project', 'a:b', '../x', 'a'.repeat(65)]) {
      expect(() => createDraftKey(id)).toThrow()
    }
  })
})

describe('parsing stored drafts', () => {
  const options = { allowlist, now, stepCount: 3 }

  it('round-trips a serialized draft', () => {
    const raw = serializeDraft({ savedAt: now - 10, step: 2, values: { projectName: 'Atlas' } }, allowlist)

    expect(parseDraft(raw, options)).toEqual({ savedAt: now - 10, step: 2, values: { projectName: 'Atlas' } })
  })

  it('rejects malformed, foreign, oversized and empty drafts', () => {
    expect(parseDraft(null, options)).toBeUndefined()
    expect(parseDraft('{not json', options)).toBeUndefined()
    expect(parseDraft('[]', options)).toBeUndefined()
    expect(parseDraft(stored({ projectName: 'Atlas' }, { version: 0 }), options)).toBeUndefined()
    expect(parseDraft(stored({ projectName: 'Atlas' }, { values: ['Atlas'] }), options)).toBeUndefined()
    expect(parseDraft(stored({ projectName: '   ' }), options)).toBeUndefined()
    expect(parseDraft(stored({ contactEmail: 'a@example.com' }), options)).toBeUndefined()
    expect(parseDraft(`"${'a'.repeat(maxDraftBytes)}"`, options)).toBeUndefined()
  })

  it('rejects expired drafts and timestamps from the future', () => {
    expect(
      parseDraft(stored({ projectName: 'Atlas' }, { savedAt: now - defaultDraftMaxAgeMs - 1 }), options)
    ).toBeUndefined()
    expect(parseDraft(stored({ projectName: 'Atlas' }, { savedAt: now + 1 }), options)).toBeUndefined()
    expect(parseDraft(stored({ projectName: 'Atlas' }, { savedAt: 'yesterday' }), options)).toBeUndefined()
    expect(
      parseDraft(stored({ projectName: 'Atlas' }, { savedAt: now - 5000 }), { ...options, maxAgeMs: 1000 })
    ).toBeUndefined()
  })

  it('clamps the step into range', () => {
    expect(parseDraft(stored({ projectName: 'Atlas' }, { step: 99 }), options)?.step).toBe(2)
    expect(parseDraft(stored({ projectName: 'Atlas' }, { step: -4 }), options)?.step).toBe(0)
    expect(parseDraft(stored({ projectName: 'Atlas' }, { step: 1.5 }), options)?.step).toBe(0)
  })

  it('handles adversarial-length input in linear time', () => {
    const started = performance.now()

    parseDraft('{'.repeat(maxDraftBytes), options)
    isSensitiveFieldName(`${'-'.repeat(100_000)}x`)

    expect(performance.now() - started).toBeLessThan(500)
  })
})

describe('draft store', () => {
  it('writes, reads and clears only allowlisted values', () => {
    const storage = memoryStorage()
    const store = createDraftStore({ allowlist, draftId: 'project-request', now: () => now, stepCount: 3, storage })

    expect(
      store.write({ savedAt: now - 1, step: 1, values: { contactEmail: 'a@example.com', projectName: 'Atlas' } })
    ).toBe(true)

    const raw = storage.entries.get(createDraftKey('project-request')) ?? ''

    expect(raw).not.toContain('example.com')
    expect(store.read()?.values).toEqual({ projectName: 'Atlas' })

    store.clear()

    expect(store.read()).toBeUndefined()
  })

  it('removes the stored draft when nothing worth keeping is left', () => {
    const storage = memoryStorage()
    const store = createDraftStore({ allowlist, draftId: 'project-request', stepCount: 3, storage })

    store.write({ savedAt: now, step: 0, values: { projectName: 'Atlas' } })
    store.write({ savedAt: now, step: 0, values: { projectName: '' } })

    expect(storage.entries.size).toBe(0)
  })

  it('drops unreadable drafts on read', () => {
    const storage = memoryStorage()
    const key = createDraftKey('project-request')

    storage.entries.set(key, '{broken')

    const store = createDraftStore({ allowlist, draftId: 'project-request', stepCount: 3, storage })

    expect(store.read()).toBeUndefined()
    expect(storage.entries.has(key)).toBe(false)
  })

  it('never throws when storage is missing, full or blocked', () => {
    const blocked: DraftStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      removeItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      }
    }

    for (const storage of [blocked, undefined]) {
      const store = createDraftStore({ allowlist, draftId: 'project-request', stepCount: 3, storage })

      expect(store.read()).toBeUndefined()
      expect(store.write({ savedAt: now, step: 0, values: { projectName: 'Atlas' } })).toBe(false)
      expect(() => {
        store.clear()
      }).not.toThrow()
    }
  })
})

describe('latest request guard', () => {
  it('lets only the newest request stay current', () => {
    const guard = createLatestRequestGuard()
    const first = guard.begin()
    const second = guard.begin()

    expect(first.signal.aborted).toBe(true)
    expect(first.isCurrent()).toBe(false)
    expect(second.isCurrent()).toBe(true)

    guard.cancel()

    expect(second.signal.aborted).toBe(true)
    expect(second.isCurrent()).toBe(false)
  })

  it('ignores a slow earlier response that settles after a newer one', async () => {
    const guard = createLatestRequestGuard()
    const applied: string[] = []

    const run = async (label: string, wait: number) => {
      const request = guard.begin()

      await new Promise(resolve => setTimeout(resolve, wait))

      if (request.isCurrent()) applied.push(label)
    }

    await Promise.all([run('stale', 20), run('fresh', 1)])

    expect(applied).toEqual(['fresh'])
  })
})
