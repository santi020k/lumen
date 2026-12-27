// @vitest-environment jsdom
import { beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  applyLumenMotionPause,
  commitLumenMotionPause,
  isLumenMotionPaused,
  type LumenMotionChangeEvent,
  observeLumenMotionPause,
  restoreLumenMotionPause
} from './motion-pause.js'

const root = document.documentElement

beforeEach(() => {
  localStorage.clear()

  root.removeAttribute('data-ui-motion')

  root.removeAttribute('data-ui-motion-previous')

  document.body.replaceChildren()
})

describe('motion pause', () => {
  it('pauses the page and puts nothing behind when it resumes', () => {
    applyLumenMotionPause(root, true)

    expect(root.dataset.uiMotion).toBe('reduce')
    expect(isLumenMotionPaused(root)).toBe(true)

    applyLumenMotionPause(root, false)

    expect(root.hasAttribute('data-ui-motion')).toBe(false)
    expect(root.hasAttribute('data-ui-motion-previous')).toBe(false)
  })

  it('returns to the intensity the page chose, even after a repeated pause', () => {
    root.dataset.uiMotion = 'calm'

    applyLumenMotionPause(root, true)

    applyLumenMotionPause(root, true)

    applyLumenMotionPause(root, false)

    expect(root.dataset.uiMotion).toBe('calm')
  })

  it('saves the choice and announces it from the control', () => {
    const button = document.body.appendChild(document.createElement('button'))
    const details: unknown[] = []

    window.addEventListener('ui:motion-change', event => details.push((event as LumenMotionChangeEvent).detail), {
      once: true
    })

    commitLumenMotionPause(root, true, { source: button, storageKey: 'site-motion' })

    expect(localStorage.getItem('site-motion')).toBe('paused')
    expect(details).toEqual([{ paused: true, storageKey: 'site-motion' }])

    commitLumenMotionPause(root, false, { storageKey: 'site-motion' })

    expect(localStorage.getItem('site-motion')).toBeNull()
  })

  it('restores only a saved pause', () => {
    localStorage.setItem('lumen-motion', 'something else')

    expect(restoreLumenMotionPause(root)).toBe(false)

    localStorage.setItem('lumen-motion', 'paused')

    expect(restoreLumenMotionPause(root)).toBe(true)
  })

  it('still pauses when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(restoreLumenMotionPause(root)).toBe(false)

    commitLumenMotionPause(root, true)

    expect(isLumenMotionPaused(root)).toBe(true)
  })

  it('reports changes until it is stopped', async () => {
    const onChange = vi.fn()
    const stop = observeLumenMotionPause(root, onChange)

    applyLumenMotionPause(root, true)

    await Promise.resolve()

    expect(onChange).toHaveBeenCalledTimes(1)

    stop()

    applyLumenMotionPause(root, false)

    await Promise.resolve()

    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
