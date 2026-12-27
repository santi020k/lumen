// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import { RecoverableForm } from '../templates/react/recoverable-form/src/lumen/recoverable-form.js'
import { createDraftKey } from '../templates/react/recoverable-form/src/lumen/recoverable-form-model.js'

const key = createDraftKey('project-request')

afterEach(() => {
  localStorage.removeItem(key)
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

test('saves only opted-in answers, restores focus and waits for availability before advancing', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const projectName = () => {
    const field = container.querySelector('input[name="projectName"]')
    if (!(field instanceof HTMLInputElement)) throw new Error('Missing project name')
    return field
  }
  const click = async (label: string) => {
    const button = [...container.querySelectorAll('button')].find(item => item.textContent?.trim() === label)
    if (!button) throw new Error(`Missing ${label}`)
    await act(async () => {
      button.click()
      await Promise.resolve()
    })
  }
  const onCheckName = vi.fn(async () => {
    await Promise.resolve()
    return 'taken' as const
  })
  const render = () => { root.render(createElement(RecoverableForm, { onCheckName })); }
  try {
    act(render)
    act(() => {
      projectName().value = 'Atlas'
      projectName().dispatchEvent(new Event('input', { bubbles: true }))
      window.dispatchEvent(new Event('pagehide'))
    })
    expect(localStorage.getItem(key)).toBeNull()
    act(() => container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click())
    expect(localStorage.getItem(key)).toContain('Atlas')
    act(() => { root.render(null); })
    act(render)
    await click('Restore draft')
    expect(projectName().value).toBe('Atlas')
    expect(document.activeElement).toBe(projectName())
    await click('Continue')
    expect(onCheckName).toHaveBeenCalledOnce()
    expect(projectName().getAttribute('aria-invalid')).toBe('true')
    expect(projectName().closest('fieldset')?.hidden).toBe(false)
  } finally {
    act(() => { root.unmount(); })
  }
})
