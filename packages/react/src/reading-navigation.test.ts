// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

import { ScrollProgress } from './reading-navigation.js'

let root: Root | undefined

afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('keeps the server-rendered progress track pending until the first measured frame', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const frames: FrameRequestCallback[] = []
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frames.push(callback)
    return frames.length
  })
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(1600)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
  vi.spyOn(document.documentElement, 'scrollTop', 'get').mockReturnValue(400)
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = renderToStaticMarkup(createElement(ScrollProgress))
  expect(container.querySelector('[data-ui-scroll-progress-pending]')).not.toBeNull()

  root = createRoot(container)
  await act(async () => root?.render(createElement(ScrollProgress)))
  const progress = container.querySelector<HTMLElement>('[data-ui-scroll-progress]')
  if (!progress) throw new Error('Missing progress control')
  expect(progress.hasAttribute('data-ui-scroll-progress-pending')).toBe(true)

  await act(async () => {
    for (const frame of frames.splice(0)) frame(0)
  })
  expect(progress.hasAttribute('data-ui-scroll-progress-pending')).toBe(false)
  expect(progress.getAttribute('aria-valuenow')).toBe('50')
  expect(progress.querySelector<HTMLElement>('.ui-scroll-progress__bar')?.style.transform).toBe('scaleX(0.5)')
})
