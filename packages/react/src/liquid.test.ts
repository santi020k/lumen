// @vitest-environment jsdom
import { act, createElement, createRef, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  bindLumenDotEffect: vi.fn<(root: HTMLElement) => () => void>(),
  bindLumenLiquidButton: vi.fn<(element: HTMLElement) => () => void>(),
  bindLumenTabIndicator: vi.fn<(root: HTMLElement) => () => void>(),
  dotCleanup: vi.fn(),
  dotsLoaded: vi.fn(),
  liquidCleanup: vi.fn(),
  tabCleanup: vi.fn()
}))

vi.mock('@santi020k/lumen-core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  bindLumenTabIndicator: mocks.bindLumenTabIndicator
}))

vi.mock('@santi020k/lumen-core/liquid-button', () => ({ bindLumenLiquidButton: mocks.bindLumenLiquidButton }))

vi.mock('@santi020k/lumen-core/dot-effects', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  bindLumenDotEffect: mocks.bindLumenDotEffect
}))

// DotTransition imports the effect module directly, so the `/dots` entry must never load.
vi.mock('@santi020k/lumen-core/dots', async importOriginal => {
  mocks.dotsLoaded()

  return importOriginal<Record<string, unknown>>()
})

const { Button, Progress, Tabs, TabsList, TabsPanel, TabsTrigger } = await import('./components.js')
const { DotTransition } = await import('./dot-effects.js')

let container: HTMLDivElement
let root: Root

const render = async (element: Parameters<Root['render']>[0]): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    root.render(element)
  })
  // Let the dynamic dot import settle.
  await act(async () => {
    await vi.dynamicImportSettled()
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  mocks.bindLumenDotEffect.mockReset().mockReturnValue(mocks.dotCleanup)
  mocks.bindLumenLiquidButton.mockReset().mockReturnValue(mocks.liquidCleanup)
  mocks.bindLumenTabIndicator.mockReset().mockReturnValue(mocks.tabCleanup)
  mocks.dotCleanup.mockReset()
  mocks.liquidCleanup.mockReset()
  mocks.tabCleanup.mockReset()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

test('Button keeps its default markup and binds nothing unless liquid is set', async () => {
  await render(createElement(Button, {}, 'Save'))

  expect(container.querySelector('button')?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenLiquidButton).not.toHaveBeenCalled()

  await render(createElement(Button, { liquid: false }, 'Save'))

  expect(container.querySelector('button')?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenLiquidButton).not.toHaveBeenCalled()
})

test('liquid Button marks and binds the native button, keeps the forwarded ref and cleans up', async () => {
  const ref = createRef<HTMLButtonElement>()
  const onClick = vi.fn()

  await render(createElement(Button, { liquid: true, onClick, ref, type: 'submit' }, 'Save'))

  const button = container.querySelector('button')

  expect(button?.getAttribute('data-ui-liquid')).toBe('true')
  expect(button?.getAttribute('type')).toBe('submit')
  expect(ref.current).toBe(button)
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledExactlyOnceWith(button)

  button?.click()
  expect(onClick).toHaveBeenCalledOnce()

  button?.focus()
  await render(createElement(Button, { liquid: false, ref }, 'Save'))
  expect(ref.current).toBe(button)
  expect(document.activeElement).toBe(button)
  expect(container.querySelector('button')?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.liquidCleanup).toHaveBeenCalledOnce()

  await render(createElement(Button, { liquid: true, ref }, 'Save'))
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledTimes(2)

  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  expect(mocks.liquidCleanup).toHaveBeenCalledTimes(2)
  root = createRoot(container)
})

test('a change to the button label keeps the active wave', async () => {
  const ref = createRef<HTMLButtonElement>()
  await render(createElement(Button, { liquid: true, ref }, 'Save'))
  await render(createElement(Button, { liquid: true, ref }, 'Saved'))
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledOnce()
  expect(mocks.liquidCleanup).not.toHaveBeenCalled()
})

test('liquid asChild Button binds the slotted child and follows a replaced child', async () => {
  const childRef = createRef<HTMLAnchorElement>()

  await render(
    createElement(Button, { asChild: true, liquid: true }, createElement('a', { href: '/a', ref: childRef }, 'A'))
  )

  const link = container.querySelector('a')

  expect(link?.getAttribute('data-ui-liquid')).toBe('true')
  expect(childRef.current).toBe(link)
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledExactlyOnceWith(link)

  await render(createElement(Button, { asChild: true, liquid: true }, createElement('span', { role: 'link' }, 'B')))

  const span = container.querySelector('span[role="link"]')

  expect(mocks.liquidCleanup).toHaveBeenCalledOnce()
  expect(mocks.bindLumenLiquidButton).toHaveBeenLastCalledWith(span)
  expect(span?.getAttribute('data-ui-liquid')).toBe('true')
})

test('liquid Button binds once under StrictMode and releases every binding', async () => {
  await render(createElement(StrictMode, {}, createElement(Button, { liquid: true }, 'Save')))

  const calls = mocks.bindLumenLiquidButton.mock.calls.length

  expect(calls).toBeGreaterThan(0)
  expect(mocks.liquidCleanup).toHaveBeenCalledTimes(calls - 1)

  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  expect(mocks.liquidCleanup).toHaveBeenCalledTimes(calls)
  root = createRoot(container)
})

test('Progress adds data-ui-liquid only when liquid is set', () => {
  expect(renderToStaticMarkup(createElement(Progress, { value: 40 }))).not.toContain('data-ui-liquid')
  expect(renderToStaticMarkup(createElement(Progress, { liquid: false, value: 40 }))).not.toContain('data-ui-liquid')

  const markup = renderToStaticMarkup(createElement(Progress, { liquid: true, value: 40 }))

  expect(markup).toContain('data-ui-liquid="true"')
  expect(markup).toContain('role="progressbar"')
  expect(markup).toContain('aria-valuenow="40"')
})

const tabs = (props: { indicator?: boolean; liquid?: boolean }) =>
  createElement(
    Tabs,
    { defaultValue: 'a', ...props },
    createElement(
      TabsList,
      {},
      createElement(TabsTrigger, { value: 'a' }, 'a'),
      createElement(TabsTrigger, { value: 'b' }, 'b')
    ),
    createElement(TabsPanel, { value: 'a' }, 'Panel A'),
    createElement(TabsPanel, { value: 'b' }, 'Panel B')
  )

test('Tabs keep the default markup without indicator or liquid', async () => {
  await render(tabs({}))

  const tabsRoot = container.querySelector('[data-ui-tabs]')

  expect(tabsRoot?.hasAttribute('data-ui-tab-indicator')).toBe(false)
  expect(tabsRoot?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenTabIndicator).not.toHaveBeenCalled()
})

test('indicator Tabs bind the indicator without the liquid marker', async () => {
  await render(tabs({ indicator: true }))

  const tabsRoot = container.querySelector('[data-ui-tabs]')

  expect(tabsRoot?.hasAttribute('data-ui-tab-indicator')).toBe(true)
  expect(tabsRoot?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledExactlyOnceWith(tabsRoot)
})

test('liquid Tabs imply the indicator and keep the binding while liquid toggles', async () => {
  await render(tabs({ liquid: true }))

  const tabsRoot = container.querySelector('[data-ui-tabs]')

  expect(tabsRoot?.getAttribute('data-ui-liquid')).toBe('true')
  expect(tabsRoot?.hasAttribute('data-ui-tab-indicator')).toBe(true)
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledExactlyOnceWith(tabsRoot)

  // The indicator stays on, and the binder reads `data-ui-liquid` live, so nothing rebinds.
  await render(tabs({ indicator: true, liquid: false }))

  expect(tabsRoot?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(tabsRoot?.hasAttribute('data-ui-tab-indicator')).toBe(true)
  expect(mocks.tabCleanup).not.toHaveBeenCalled()
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledOnce()

  await render(tabs({ indicator: true, liquid: true }))

  expect(tabsRoot?.getAttribute('data-ui-liquid')).toBe('true')
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledOnce()

  // Turning the indicator off stops the binder.
  await render(tabs({}))

  expect(tabsRoot?.hasAttribute('data-ui-tab-indicator')).toBe(false)
  expect(mocks.tabCleanup).toHaveBeenCalledOnce()
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledOnce()

  await render(tabs({ liquid: true }))

  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledTimes(2)
})

test('DotTransition keeps one binding while liquid toggles the marker', async () => {
  await render(createElement(DotTransition, { phase: 'one' }, 'Content'))

  const transition = container.querySelector<HTMLElement>('[data-slot="dot-transition"]')

  expect(transition?.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(transition)

  // The binder reads `data-ui-liquid` live, so liquid and phase changes never restart it.
  await render(createElement(DotTransition, { liquid: true, phase: 'one' }, 'Content'))
  expect(transition?.getAttribute('data-ui-liquid')).toBe('true')

  await render(createElement(DotTransition, { liquid: true, phase: 'two' }, 'Content'))

  await render(createElement(DotTransition, { liquid: false, phase: 'two' }, 'Content'))
  expect(transition?.hasAttribute('data-ui-liquid')).toBe(false)

  expect(mocks.bindLumenDotEffect).toHaveBeenCalledOnce()
  expect(mocks.dotCleanup).not.toHaveBeenCalled()
  expect(mocks.dotsLoaded).not.toHaveBeenCalled()
})

test('DotTransition starts in liquid mode with a single binding', async () => {
  await render(createElement(DotTransition, { liquid: true }, 'Content'))

  const transition = container.querySelector<HTMLElement>('[data-slot="dot-transition"]')

  expect(transition?.getAttribute('data-ui-liquid')).toBe('true')
  expect(mocks.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(transition)
  expect(mocks.dotsLoaded).not.toHaveBeenCalled()

  await render(null)
  expect(mocks.dotCleanup).toHaveBeenCalledOnce()
})
