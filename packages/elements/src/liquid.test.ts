// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  bindLumenDotEffect: vi.fn<(root: HTMLElement) => () => void>(),
  bindLumenLiquidButton: vi.fn<(element: HTMLElement) => () => void>(),
  bindLumenTabIndicator: vi.fn<(root: HTMLElement) => () => void>(),
  dotCleanup: vi.fn(),
  liquidCleanup: vi.fn(),
  tabCleanup: vi.fn()
}))

vi.mock('@santi020k/lumen-core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  bindLumenTabIndicator: mocks.bindLumenTabIndicator
}))

vi.mock('@santi020k/lumen-core/liquid-button', () => ({ bindLumenLiquidButton: mocks.bindLumenLiquidButton }))

vi.mock('@santi020k/lumen-core/dots', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  bindLumenDotEffect: mocks.bindLumenDotEffect
}))

const { defineLumenElements } = await import('./index.js')

const mount = async (html: string): Promise<HTMLElement> => {
  document.body.innerHTML = html

  await vi.dynamicImportSettled()

  const root = document.body.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('The fixture needs one root element.')

  return root
}

const tabsMarkup = (attributes: string) => `<lumen-tabs ${attributes}>
  <div role="tablist"><button role="tab" id="a" aria-selected="true" aria-controls="a-panel">A</button><button role="tab" id="b" aria-controls="b-panel">B</button></div>
  <section role="tabpanel" id="a-panel">A panel</section>
  <section role="tabpanel" id="b-panel">B panel</section>
</lumen-tabs>`

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  mocks.bindLumenDotEffect.mockReset().mockReturnValue(mocks.dotCleanup)
  mocks.bindLumenLiquidButton.mockReset().mockReturnValue(mocks.liquidCleanup)
  mocks.bindLumenTabIndicator.mockReset().mockReturnValue(mocks.tabCleanup)
  mocks.dotCleanup.mockReset()
  mocks.liquidCleanup.mockReset()
  mocks.tabCleanup.mockReset()
})

afterEach(() => {
  document.body.replaceChildren()
})

test.each(['', 'liquid="false"'])('lumen-button with %j stays plain', async attributes => {
  const button = await mount(`<lumen-button ${attributes}>Save</lumen-button>`)

  expect(button.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenLiquidButton).not.toHaveBeenCalled()
})

test('liquid lumen-button binds once, keeps semantics, and releases on toggle and removal', async () => {
  const button = await mount('<lumen-button liquid>Save</lumen-button>')

  expect(button.getAttribute('data-ui-liquid')).toBe('true')
  expect(button.getAttribute('role')).toBe('button')
  expect(button.getAttribute('tabindex')).toBe('0')
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledExactlyOnceWith(button)

  // Unrelated attribute changes keep the binding.
  button.setAttribute('variant', 'outline')
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledOnce()

  button.setAttribute('liquid', 'false')
  expect(button.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.liquidCleanup).toHaveBeenCalledOnce()

  button.setAttribute('liquid', '')
  expect(button.getAttribute('data-ui-liquid')).toBe('true')
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledTimes(2)

  button.remove()
  expect(mocks.liquidCleanup).toHaveBeenCalledTimes(2)

  document.body.append(button)
  expect(mocks.bindLumenLiquidButton).toHaveBeenCalledTimes(3)
})

test('lumen-progress mirrors liquid to data-ui-liquid without changing its values', async () => {
  const progress = await mount('<lumen-progress value="30"></lumen-progress>')

  expect(progress.hasAttribute('data-ui-liquid')).toBe(false)

  progress.setAttribute('liquid', '')
  expect(progress.getAttribute('data-ui-liquid')).toBe('true')
  expect(progress.getAttribute('aria-valuenow')).toBe('30')
  expect(progress.getAttribute('role')).toBe('progressbar')

  progress.setAttribute('liquid', 'false')
  expect(progress.hasAttribute('data-ui-liquid')).toBe(false)
})

test('lumen-tabs keep the indicator off without indicator or liquid', async () => {
  const tabs = await mount(tabsMarkup(''))

  expect(tabs.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenTabIndicator).not.toHaveBeenCalled()

  tabs.setAttribute('liquid', 'false')
  expect(mocks.bindLumenTabIndicator).not.toHaveBeenCalled()
})

test('liquid lumen-tabs imply the indicator and stop it when liquid turns off alone', async () => {
  const tabs = await mount(tabsMarkup('liquid'))

  expect(tabs.getAttribute('data-ui-liquid')).toBe('true')
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledExactlyOnceWith(tabs)

  tabs.setAttribute('liquid', 'false')
  expect(tabs.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.tabCleanup).toHaveBeenCalledOnce()
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledOnce()

  tabs.setAttribute('indicator', '')
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledTimes(2)
  expect(tabs.hasAttribute('data-ui-liquid')).toBe(false)

  tabs.remove()
  expect(mocks.tabCleanup).toHaveBeenCalledTimes(2)
})

test('lumen-tabs with an indicator keep one binding while liquid toggles the marker', async () => {
  const tabs = await mount(tabsMarkup('indicator'))

  expect(tabs.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledExactlyOnceWith(tabs)

  // The binder watches `data-ui-liquid`, so unset to liquid only updates the attribute it reads.
  tabs.setAttribute('liquid', '')
  expect(tabs.getAttribute('data-ui-liquid')).toBe('true')

  tabs.setAttribute('glass', '')

  tabs.setAttribute('liquid', 'false')
  expect(tabs.hasAttribute('data-ui-liquid')).toBe(false)

  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledOnce()
  expect(mocks.tabCleanup).not.toHaveBeenCalled()
})

test('lumen-tabs going from unset to liquid mark the root before binding the indicator', async () => {
  const tabs = await mount(tabsMarkup(''))
  let markedAtBind: string | null | undefined

  mocks.bindLumenTabIndicator.mockImplementation(root => {
    markedAtBind = root.getAttribute('data-ui-liquid')

    return mocks.tabCleanup
  })

  tabs.setAttribute('liquid', '')

  expect(mocks.bindLumenTabIndicator).toHaveBeenCalledExactlyOnceWith(tabs)
  expect(markedAtBind).toBe('true')
})

test('lumen-dot-transition keeps one binding while liquid toggles the marker', async () => {
  const transition = await mount('<lumen-dot-transition phase="one">Content</lumen-dot-transition>')

  expect(transition.hasAttribute('data-ui-liquid')).toBe(false)
  expect(mocks.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(transition)

  // The binder reads `data-ui-liquid` live, so liquid and phase changes never restart it.
  transition.setAttribute('liquid', '')
  await vi.dynamicImportSettled()
  expect(transition.getAttribute('data-ui-liquid')).toBe('true')

  transition.setAttribute('phase', 'two')
  await vi.dynamicImportSettled()

  transition.setAttribute('liquid', 'false')
  await vi.dynamicImportSettled()
  expect(transition.hasAttribute('data-ui-liquid')).toBe(false)

  expect(mocks.bindLumenDotEffect).toHaveBeenCalledOnce()
  expect(mocks.dotCleanup).not.toHaveBeenCalled()
})

test('lumen-dot-transition starts in liquid mode with a single binding', async () => {
  const transition = await mount('<lumen-dot-transition liquid>Content</lumen-dot-transition>')

  expect(transition.getAttribute('data-ui-liquid')).toBe('true')
  expect(mocks.bindLumenDotEffect).toHaveBeenCalledOnce()
  expect(mocks.dotCleanup).not.toHaveBeenCalled()
})
