import { act, type ReactElement, StrictMode } from 'react'
import { createRoot, type Root } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { useLumenMotionPreference, useLumenReducedMotion } from './reduced-motion.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface PendingQuery {
  reject: (error: unknown) => void
  resolve: (value: boolean) => void
}

const native = vi.hoisted(() => {
  // Every hook instance asks once per effect run, and StrictMode runs each effect twice.
  const queries: PendingQuery[] = []

  return { listeners: new Set<(value: boolean) => void>(), queries }
})

vi.mock('react-native', () => ({
  AccessibilityInfo: {
    addEventListener: (_event: string, listener: (value: boolean) => void) => {
      native.listeners.add(listener)

      return {
        remove: () => {
          native.listeners.delete(listener)
        }
      }
    },
    isReduceMotionEnabled: () =>
      new Promise<boolean>((resolve, reject) => {
        native.queries.push({ reject, resolve })
      })
  }
}))

interface Seen {
  preference: boolean | undefined
  reduced: boolean
}

const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.listeners.clear()
  native.queries.length = 0
})

const Probe = ({ onRender }: { onRender: (seen: Seen) => void }): ReactElement | null => {
  onRender({ preference: useLumenMotionPreference(), reduced: useLumenReducedMotion() })

  return null
}

const mount = (): Seen => {
  const seen: Seen = { preference: undefined, reduced: false }
  const root = createRoot()

  roots.push(root)

  act(() => {
    root.render(
      <StrictMode>
        <Probe
          onRender={latest => {
            Object.assign(seen, latest)
          }}
        />
      </StrictMode>
    )
  })

  return seen
}

const answer = async (settleQuery: (query: PendingQuery) => void): Promise<void> => {
  await act(async () => {
    for (const query of native.queries) settleQuery(query)

    await Promise.resolve()
    await Promise.resolve()
  })
}

const emit = (value: boolean): void => {
  act(() => {
    for (const listener of native.listeners) listener(value)
  })
}

describe('reduce-motion preference', () => {
  it('is unknown until the platform answers, while the boolean hook reads reduced motion', async () => {
    const seen = mount()

    expect(seen).toEqual({ preference: undefined, reduced: true })

    await answer(query => {
      query.resolve(false)
    })

    expect(seen).toEqual({ preference: false, reduced: false })

    emit(true)

    expect(seen).toEqual({ preference: true, reduced: true })
  })

  it('keeps a change that arrives before a slower query answer', async () => {
    const seen = mount()

    emit(false)
    await answer(query => {
      query.resolve(true)
    })

    expect(seen).toEqual({ preference: false, reduced: false })
  })

  it('reads a failed query as reduced motion', async () => {
    const seen = mount()

    await answer(query => {
      query.reject(new Error('unavailable'))
    })

    expect(seen).toEqual({ preference: true, reduced: true })
  })
})
