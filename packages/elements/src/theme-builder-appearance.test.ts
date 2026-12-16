import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { LumenTextareaElement, LumenThemeBuilderElement } from './define.js'

beforeAll(() => {
  if (!customElements.get('lumen-theme-builder')) customElements.define('lumen-theme-builder', LumenThemeBuilderElement)
})

afterEach(() => {
  document.body.replaceChildren()
})

test('appearance controls update live and reconnect without duplicate listeners', () => {
  document.body.innerHTML = `
    <div id="appearance-preview"></div>
    <lumen-theme-builder data-ui-theme-target="#appearance-preview">
      <select data-ui-theme-font-family><option value="sans">Sans</option><option value="mono">Mono</option></select>
      <select data-ui-theme-elevation><option value="default">Default</option><option value="flat">Flat</option></select>
      <textarea data-ui-theme-output></textarea>
    </lumen-theme-builder>`
  const root = document.querySelector<HTMLElement>('lumen-theme-builder')
  const preview = document.querySelector<HTMLElement>('#appearance-preview')
  const font = document.querySelector<HTMLSelectElement>('[data-ui-theme-font-family]')
  const elevation = document.querySelector<HTMLSelectElement>('[data-ui-theme-elevation]')
  const output = document.querySelector<HTMLTextAreaElement>('[data-ui-theme-output]')
  if (!root || !preview || !font || !elevation || !output) throw new Error('Missing appearance fixture')

  expect(preview.style.getPropertyValue('--ui-font')).toBe('ui-sans-serif, system-ui, sans-serif')
  const originalShadow = preview.style.getPropertyValue('--ui-shadow-md')
  font.value = 'mono'
  font.dispatchEvent(new Event('input'))
  expect(output.value).toContain('--ui-font: ui-monospace, monospace;')
  elevation.value = 'flat'
  elevation.dispatchEvent(new Event('input'))
  expect(preview.style.getPropertyValue('--ui-shadow-md')).toBe('none')

  root.remove()
  document.body.append(root)
  const changed = vi.fn()
  root.addEventListener('ui:theme-change', changed)
  elevation.value = 'default'
  elevation.dispatchEvent(new Event('input'))
  expect(changed).toHaveBeenCalledOnce()
  expect(preview.style.getPropertyValue('--ui-shadow-md')).toBe(originalShadow)
  expect(preview.style.getPropertyValue('--ui-font')).toBe('ui-monospace, monospace')
})

// Needs Textarea unregistered, so it stays ahead of the tests that register it.
test('a Textarea output registered after the builder keeps its authored reset default', async () => {
  expect(customElements.get('lumen-textarea')).toBeUndefined()
  document.body.innerHTML = `
    <form>
      <div id="late-preview"></div>
      <lumen-theme-builder data-ui-theme-target="#late-preview">
        <lumen-textarea data-ui-theme-output aria-label="Theme CSS">Authored</lumen-textarea>
      </lumen-theme-builder>
    </form>
    <form id="retained">
      <div id="retained-preview"></div>
      <lumen-theme-builder data-ui-theme-target="#retained-preview">
        <lumen-textarea data-ui-theme-output aria-label="Notes">Notes</lumen-textarea>
      </lumen-theme-builder>
    </form>`
  const form = document.querySelector('form')
  const builder = document.querySelector('lumen-theme-builder')
  const original = document.querySelector('lumen-textarea')
  const retainedForm = document.querySelector('#retained')
  const retainedBuilder = retainedForm?.querySelector('lumen-theme-builder')
  const former = retainedForm?.querySelector('lumen-textarea')
  if (!form || !builder || !original || !retainedForm || !retainedBuilder || !former)
    throw new Error('Missing late Textarea fixture')

  // The other builder reconnects with a native output and keeps its former output as a plain field.
  const native = document.createElement('textarea')
  native.setAttribute('data-ui-theme-output', '')
  retainedBuilder.remove()
  former.removeAttribute('data-ui-theme-output')
  retainedBuilder.append(native)
  retainedForm.append(retainedBuilder)
  expect(native.value).toContain('--ui-')

  expect(original.hasAttribute('value')).toBe(false)

  // The builder reconnects with a replacement output while Textarea is still unregistered.
  const output = document.createElement('lumen-textarea')
  output.setAttribute('data-ui-theme-output', '')
  output.setAttribute('aria-label', 'Theme CSS')
  output.textContent = 'Authored'
  builder.remove()
  original.replaceWith(output)
  form.append(builder)

  customElements.define('lumen-textarea', LumenTextareaElement)
  await customElements.whenDefined('lumen-textarea')

  const control = output.querySelector('textarea')
  if (!control) throw new Error('Textarea did not upgrade')

  expect(control.value).toContain('--ui-')
  expect(output.hasAttribute('value')).toBe(false)
  expect(control.defaultValue).toBe('Authored')
  expect(former.querySelector('textarea')?.value).toBe('Notes')
})

test('an upgraded Textarea that connects with the builder keeps its authored reset default', async () => {
  // Registers Textarea itself when it runs alone, such as under a name filter.
  if (!customElements.get('lumen-textarea')) customElements.define('lumen-textarea', LumenTextareaElement)
  document.body.innerHTML = '<form><div id="joint-preview"></div></form>'
  const form = document.querySelector('form')
  if (!form) throw new Error('Missing joint fixture')

  // createElement upgrades the Textarea, but it creates its control only when it connects.
  const builder = document.createElement('lumen-theme-builder')
  builder.setAttribute('data-ui-theme-target', '#joint-preview')
  const output = document.createElement('lumen-textarea')
  output.setAttribute('data-ui-theme-output', '')
  output.setAttribute('aria-label', 'Theme CSS')
  output.textContent = 'Authored'
  builder.append(output)
  // The builder connects first and writes its export before the Textarea connects.
  form.append(builder)
  await Promise.resolve()
  await Promise.resolve()

  const control = output.querySelector('textarea')
  if (!control) throw new Error('Textarea did not connect')

  expect(control.value).toContain('--ui-')
  expect(output.hasAttribute('value')).toBe(false)
  expect(control.defaultValue).toBe('Authored')
  form.reset()
  expect(control.value).toBe('Authored')
})

test('a Textarea in another registry gets the export without the global registry', async () => {
  // Registers Textarea itself when it runs alone, such as under a name filter.
  if (!customElements.get('lumen-textarea')) customElements.define('lumen-textarea', LumenTextareaElement)
  // A scoped registry's definitions never reach the global one, so its whenDefined never settles.
  const whenDefined = vi.spyOn(customElements, 'whenDefined').mockReturnValue(new Promise(() => undefined))

  try {
    document.body.innerHTML = '<form><div id="scoped-preview"></div></form>'
    const form = document.querySelector('form')
    if (!form) throw new Error('Missing scoped fixture')
    const builder = document.createElement('lumen-theme-builder')
    builder.setAttribute('data-ui-theme-target', '#scoped-preview')
    const output = document.createElement('lumen-textarea')
    output.setAttribute('data-ui-theme-output', '')
    output.setAttribute('aria-label', 'Theme CSS')
    output.textContent = 'Authored'
    builder.append(output)
    form.append(builder)
    await Promise.resolve()
    await Promise.resolve()

    const control = output.querySelector('textarea')
    if (!control) throw new Error('Textarea did not connect')

    expect(control.value).toContain('--ui-')
    form.reset()
    expect(control.value).toBe('Authored')
  } finally {
    whenDefined.mockRestore()
  }
})

test('a cloned builder writes its export after the copied Textarea takes its control', async () => {
  // Registers Textarea itself when it runs alone, such as under a name filter.
  if (!customElements.get('lumen-textarea')) customElements.define('lumen-textarea', LumenTextareaElement)
  document.body.innerHTML =
    '<form id="source"><div id="clone-preview"></div><lumen-theme-builder data-ui-theme-target="#clone-preview"><lumen-textarea data-ui-theme-output aria-label="Theme CSS">Authored</lumen-textarea></lumen-theme-builder></form><form id="copy"></form>'
  await Promise.resolve()
  await Promise.resolve()
  const source = document.querySelector('#source lumen-theme-builder')
  const copy = document.querySelector<HTMLFormElement>('#copy')
  if (!source || !copy) throw new Error('Missing clone fixture')

  // The clone holds a copied control child but takes it only when it connects, after the builder.
  copy.append(source.cloneNode(true))
  await Promise.resolve()
  await Promise.resolve()

  const output = copy.querySelector('lumen-textarea')
  const control = output?.querySelector('textarea')
  if (!output || !control) throw new Error('Clone did not connect')

  expect(control.value).toContain('--ui-')
  expect(output.hasAttribute('value')).toBe(false)
  copy.reset()
  expect(control.value).toBe('Authored')
})
