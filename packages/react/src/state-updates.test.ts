// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { expect, test, vi } from 'vitest'

import { useTabs } from './hooks.js'

const run = async (action: () => void) => {
  await act(async () => {
    await Promise.resolve()
    action()
  })
}

const UncontrolledFixture = ({ changed }: { changed: (value: string) => void }) => {
  const tabs = useTabs({ defaultValue: 'start', onValueChange: changed })

  return createElement(
    'button',
    {
      type: 'button',
      onClick: () => {
        tabs.setValue(previous => `${previous} one`)
        tabs.setValue(previous => `${previous} two`)
      }
    },
    tabs.value
  )
}

test('uncontrolled public setters compose consecutive updates without replaying notifications', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')

  document.body.append(container)
  const root = createRoot(container)
  const changed = vi.fn<(value: string) => void>()
  try {
    await run(() => {
      root.render(createElement(StrictMode, {}, createElement(UncontrolledFixture, { changed })))
    })
    const button = container.querySelector('button')

    if (!button) throw new Error('Expected control')

    await run(() => {
      button.click()
    })
    expect(button.textContent).toBe('start one two')
    expect(changed.mock.calls).toEqual([['start one'], ['start one two']])
    await run(() => {
      button.click()
    })
    expect(button.textContent).toBe('start one two one two')
  } finally {
    await run(() => {
      root.unmount()
    })
    container.remove()
    vi.unstubAllGlobals()
  }
})

interface ControlledFixtureProps {
  changed: (value: string) => void
  value?: string | undefined
}

const ControlledFixture = ({ changed, value }: ControlledFixtureProps) => {
  const tabs = useTabs({ defaultValue: 'a', onValueChange: changed, value })

  return createElement(
    'button',
    {
      type: 'button',
      onClick: () => {
        tabs.setValue('replace')
        tabs.setValue(previous => `${previous}+`)
      }
    },
    tabs.value
  )
}

test('mixed updates compose locally while controlled setters retain the current prop as authority', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')

  document.body.append(container)
  const root = createRoot(container)
  const changed = vi.fn<(value: string) => void>()
  try {
    await run(() => {
      root.render(createElement(ControlledFixture, { changed }))
    })
    const button = container.querySelector('button')

    if (!button) throw new Error('Expected control')

    await run(() => {
      button.click()
    })
    expect(button.textContent).toBe('replace+')
    expect(changed.mock.calls).toEqual([['replace'], ['replace+']])
    await run(() => {
      root.render(createElement(ControlledFixture, { changed, value: 'server' }))
    })
    changed.mockClear()
    await run(() => {
      button.click()
    })
    expect(button.textContent).toBe('server')
    expect(changed.mock.calls).toEqual([['replace'], ['server+']])
    await run(() => {
      root.render(createElement(ControlledFixture, { changed, value: 'external' }))
    })
    changed.mockClear()
    await run(() => {
      button.click()
    })
    expect(changed.mock.calls).toEqual([['replace'], ['external+']])
  } finally {
    await run(() => {
      root.unmount()
    })
    container.remove()
    vi.unstubAllGlobals()
  }
})
