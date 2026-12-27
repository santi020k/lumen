// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'

import { pinPreview } from './preview-comparison'

const required = <Value>(value: Value | null | undefined): Value => {
  if (value === null || value === undefined) throw new Error('Expected a value.')

  return value
}

const element = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Record<string, string> = {},
  children: Node[] = []
): HTMLElementTagNameMap[Tag] => {
  const node = document.createElement(tag)

  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)

  node.append(...children)

  return node
}

const mountFrame = (sandbox: string | null = 'allow-same-origin'): HTMLIFrameElement => {
  const frame = element('iframe')

  if (sandbox !== null) frame.setAttribute('sandbox', sandbox)

  document.body.append(frame)

  return frame
}

const buildSource = () => {
  const checkbox = element('input', { name: 'agree', type: 'checkbox' })
  const mixed = element('input', { name: 'mixed', type: 'checkbox' })
  const radio = element('input', { name: 'size', type: 'radio', value: 'large' })
  const text = element('input', { name: 'title', value: 'initial' })
  const password = element('input', { name: 'secret', type: 'password' })
  const code = element('input', { autocomplete: 'one-time-code', name: 'code' })
  const hidden = element('input', { name: 'token', type: 'hidden', value: 'csrf-token' })
  const textarea = element('textarea', { name: 'notes' })
  const select = element('select', { name: 'plan' }, [
    element('option', { value: 'free' }, [document.createTextNode('Free')]),
    element('option', { value: 'pro' }, [document.createTextNode('Pro')])
  ])

  const form = element('form', { action: '/submit', method: 'post' }, [
    checkbox,
    mixed,
    radio,
    text,
    password,
    code,
    hidden,
    textarea,
    select,
    element('button', { formaction: '/steal', onclick: 'alert(1)', type: 'submit' }, [document.createTextNode('Save')])
  ])

  const source = element('div', { class: 'framework-example__preview', 'data-playground-preview': '' }, [
    form,
    element('script', {}, [document.createTextNode('window.ran = true')]),
    element('noscript', {}, [document.createTextNode('No scripts')]),
    element('iframe', { src: 'https://example.com/embed' }),
    element('object', { data: 'https://example.com/movie' }),
    element('embed', { src: 'https://example.com/plugin' }),
    element('meta', { content: '0;url=https://example.com', 'http-equiv': 'refresh' }),
    element('a', { href: ' java\tscript:alert(1)', target: '_top' }, [document.createTextNode('Link')]),
    element('a', { href: '/docs/' }, [document.createTextNode('Docs')]),
    element('div', { autofocus: '', contenteditable: 'true', onmouseover: 'alert(2)' })
  ])

  checkbox.checked = true
  mixed.indeterminate = true
  radio.checked = true
  text.value = 'Typed title'
  password.value = 'hunter2'
  code.value = '123456'
  textarea.value = 'Live notes'
  select.value = 'pro'

  return { source }
}

afterEach(() => {
  document.head.replaceChildren()
  document.body.replaceChildren()

  for (const { name } of [...document.documentElement.attributes]) document.documentElement.removeAttribute(name)

  vi.restoreAllMocks()
})

describe('pinPreview', () => {
  it('copies the live preview with its theme, context, width, styles and control states', () => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.lang = 'en'
    document.body.className = 'docs-body'

    const style = element('style', {}, [document.createTextNode('.a { color: red; }')])

    document.head.append(
      style,
      element('link', { href: '/styles/site.css', media: 'screen', rel: 'stylesheet' }),
      element('link', { href: 'https://cdn.example.com/remote.css', rel: 'stylesheet' })
    )

    const dynamic = element('style')
    document.head.append(dynamic)
    required(dynamic.sheet).insertRule('.b { color: blue; }', 0)

    const { source } = buildSource()

    source.dir = 'rtl'

    document.body.append(element('section', { 'data-ui-density': 'compact' }, [source]))
    vi.spyOn(source, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ height: 200, width: 384 }))

    const frame = mountFrame()

    expect(pinPreview(source, frame)).toBe(true)

    const frameDocument = required(frame.contentDocument)
    const copy = required(frameDocument.querySelector<HTMLElement>('[data-playground-preview]'))

    expect(frameDocument.documentElement.dataset.theme).toBe('dark')
    expect(frameDocument.documentElement.lang).toBe('en')
    expect(frameDocument.body.className).toBe('docs-body')
    expect(frameDocument.body.hasAttribute('inert')).toBe(true)
    expect(copy.dir).toBe('rtl')
    expect(copy.dataset.uiDensity).toBe('compact')
    expect(copy.style.width).toBe('384px')
    expect(copy.style.maxWidth).toBe('100%')

    const styleText = Array.from(frameDocument.head.querySelectorAll('style'), node => node.textContent).join('\n')

    expect(styleText).toContain('.a')
    expect(styleText).toContain('.b')

    const links = frameDocument.head.querySelectorAll('link')

    expect(links).toHaveLength(1)
    expect(links[0]?.getAttribute('href')).toBe(new URL('/styles/site.css', document.baseURI).href)
    expect(links[0]?.getAttribute('media')).toBe('screen')

    const field = (name: string) => required(frameDocument.querySelector(`[name="${name}"]`))

    expect(field('agree').hasAttribute('checked')).toBe(true)
    expect(Reflect.get(field('mixed'), 'indeterminate')).toBe(true)
    expect(field('size').hasAttribute('checked')).toBe(true)
    expect(field('title').getAttribute('value')).toBe('Typed title')
    expect(field('notes').textContent).toBe('Live notes')
    expect(frameDocument.querySelector('option[value="pro"]')?.hasAttribute('selected')).toBe(true)
    expect(frameDocument.querySelector('option[value="free"]')?.hasAttribute('selected')).toBe(false)
  })

  it('leaves out scripts, embeds, handlers, refreshes, form actions and sensitive values', () => {
    const { source } = buildSource()

    document.body.append(source)

    const frame = mountFrame()

    expect(pinPreview(source, frame)).toBe(true)
    expect(frame.hasAttribute('inert')).toBe(true)
    expect(frame.tabIndex).toBe(-1)

    const frameDocument = required(frame.contentDocument)

    expect(frameDocument.querySelector('script, noscript, iframe, object, embed, meta, base')).toBeNull()

    for (const node of frameDocument.querySelectorAll('*')) {
      for (const { name } of node.attributes) expect(name.startsWith('on')).toBe(false)
    }

    expect(frameDocument.querySelector('[action], [formaction], [target], [autofocus], [contenteditable]')).toBeNull()

    const anchors = frameDocument.querySelectorAll('a')

    expect(anchors[0]?.hasAttribute('href')).toBe(false)
    expect(anchors[1]?.getAttribute('href')).toBe('/docs/')

    for (const name of ['secret', 'code', 'token']) {
      const input = required(frameDocument.querySelector<HTMLInputElement>(`[name="${name}"]`))
      expect(input.hasAttribute('value')).toBe(false)
      expect(input.value).toBe('')
    }

    expect(frameDocument.body.textContent).not.toContain('hunter2')
    expect(frameDocument.body.textContent).not.toContain('csrf-token')
  })

  it('redacts revealed and mirrored values without changing live controls', () => {
    const password = element('input', { type: 'text', value: 'sample-password' })
    const notes = element('textarea', { autocomplete: 'cc-number' })
    notes.value = 'sample-card'
    const source = element('div', {}, [
      element('div', { 'data-ui-password-field': '' }, [password]),
      element('div', { 'data-ui-input-otp': '', value: '123456' }, [
        element('input', { type: 'text', value: '123456' }),
        element('span', { 'data-ui-input-otp-char': '' }, [document.createTextNode('123456')])
      ]),
      element('div', { 'data-ui-secret-value': '', 'data-state': 'revealed' }, [
        element('span', { 'data-slot': 'secret-value-mask', hidden: '' }),
        element('span', { 'data-slot': 'secret-value-text' }, [document.createTextNode('sample-secret')]),
        element('template', { 'data-slot': 'secret-value-source' })
      ]),
      notes
    ])
    document.body.append(source)
    const frame = mountFrame()
    expect(pinPreview(source, frame)).toBe(true)
    const body = required(frame.contentDocument).body
    expect(body.innerHTML).not.toMatch(/sample-password|sample-secret|123456|sample-card/u)
    expect(body.querySelector('[data-slot="secret-value-source"]')).toBeNull()
    expect(required(body.querySelector('[data-slot="secret-value-mask"]')).hasAttribute('hidden')).toBe(false)
    for (const field of body.querySelectorAll('input, textarea')) expect(Reflect.get(field, 'value')).toBe('')
    expect(password.value).toBe('sample-password')
    expect(notes.value).toBe('sample-card')
    expect(source.textContent).toContain('sample-secret')
  })

  it('leaves the live preview untouched', () => {
    const { source } = buildSource()

    document.body.append(source)

    const before = source.outerHTML

    pinPreview(source, mountFrame())

    expect(source.outerHTML).toBe(before)
    expect(source.querySelector('script')).not.toBeNull()
  })

  it('refuses frames that could run scripts', () => {
    const { source } = buildSource()

    document.body.append(source)

    expect(pinPreview(source, mountFrame('allow-same-origin allow-scripts'))).toBe(false)
    expect(pinPreview(source, mountFrame(null))).toBe(false)
  })

  it('returns false when the frame has no document', () => {
    const { source } = buildSource()

    expect(pinPreview(source, element('iframe', { sandbox: 'allow-same-origin' }))).toBe(false)
  })
})
