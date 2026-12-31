import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements } from './define.js'

beforeAll(() => {
  defineLumenElements(['QRCode'])
})

afterEach(() => {
  document.body.replaceChildren()
})

const mount = (attributes: Record<string, string>, content = ''): HTMLElement => {
  const element = document.createElement('lumen-qr-code')

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  element.innerHTML = content

  document.body.append(element)

  return element
}

const image = (element: HTMLElement): HTMLImageElement | null => element.querySelector('.ui-qr-code__image')

const drawn = (element: HTMLElement): Promise<string> =>
  vi.waitFor(() => {
    const src = image(element)?.src

    if (!src) throw new Error('Expected a drawn code')

    return src
  })

test('draws its value and follows later changes', async () => {
  const element = mount({ size: '120', value: 'https://example.com' })
  const frame = element.querySelector('.ui-qr-code__frame')

  // The frame and caption take their space before the encoder loads.
  expect(frame).not.toBeNull()
  expect(element.style.getPropertyValue('--ui-qr-code-size')).toBe('120px')
  expect(element.querySelector('.ui-qr-code__value')?.textContent).toBe('https://example.com')

  const first = await drawn(element)

  element.setAttribute('shape', 'dots')
  await vi.waitFor(() => {
    expect(image(element)?.src).not.toBe(first)
  })

  element.setAttribute('caption', 'Open the site')
  expect(element.querySelector('.ui-qr-code__value')?.textContent).toBe('Open the site')
  expect(element.querySelector('.ui-qr-code__frame')).toBe(frame)
})

test('draws the last of several quick changes', async () => {
  const element = mount({ value: 'one' })

  element.setAttribute('value', 'two')
  element.setAttribute('value', 'three')
  await drawn(element)

  expect(image(element)?.alt).toBe('QR code for three')
})

test('adds the logo and background', async () => {
  const element = mount({ background: '#faf5ff', logo: '/logo.svg', value: 'https://example.com' })

  await drawn(element)

  expect(element.querySelector<HTMLImageElement>('.ui-qr-code__logo')?.style.width).toMatch(/%$/u)
  expect(element.style.getPropertyValue('--ui-qr-code-background')).toBe('#faf5ff')
})

test('shows its children when the value does not fit', async () => {
  const element = mount({ 'show-value': 'false', value: 'a'.repeat(5000) }, '<a href="/join">Join</a>')

  await vi.waitFor(() => {
    expect(element.querySelector('.ui-qr-code__frame a')?.textContent).toBe('Join')
  })

  element.removeAttribute('value')
  expect(element.innerHTML).toBe('<a href="/join">Join</a>')
})

test('keeps an authored image as the fallback and drops blank text, comments and drawn parts', async () => {
  const element = mount(
    { value: 'a'.repeat(5000) },
    '\n  <!-- note -->\n  <img alt="Scan at the desk" src="/desk.png">\n  Ask staff\n'
  )

  await vi.waitFor(() => {
    expect(element.querySelector('.ui-qr-code__frame img')?.getAttribute('alt')).toBe('Scan at the desk')
  })

  const frame = element.querySelector('.ui-qr-code__frame')

  expect([...(frame?.childNodes ?? [])].map(node => node.nodeName)).toEqual(['IMG', '#text'])
  expect(frame?.textContent?.trim()).toBe('Ask staff')

  element.removeAttribute('value')

  expect(element.querySelector('.ui-qr-code__frame, .ui-qr-code__value')).toBeNull()
  expect([...element.childNodes].map(node => node.nodeName)).toEqual(['IMG', '#text'])
})

test('leaves authored children alone without a value', () => {
  expect(mount({}, '<span>Pending</span>').innerHTML).toBe('<span>Pending</span>')
})
