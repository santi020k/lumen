// @vitest-environment jsdom
import { describe, expect, test as it } from 'vitest'

import { ChevronDown, Copy, GripVertical } from './icon-data.generated.js'
import { createLumenIconElement, renderLumenIconDataSvg, resolveLumenIconSvgAttributes } from './icon-element.js'
import { type LumenIconData, registerLumenIconPack, renderLumenIconSvg } from './icons.js'

const parseSvg = (html: string): SVGSVGElement => {
  const template = document.createElement('template')

  template.innerHTML = html

  const svg = template.content.firstElementChild

  if (!(svg instanceof SVGSVGElement)) throw new Error('Expected an <svg> element')

  return svg
}

const attributesOf = (element: Element): Record<string, string> =>
  Object.fromEntries(
    Array.from(element.attributes)
      .filter(attribute => attribute.name !== 'key' && attribute.name !== 'xmlns')
      .map(attribute => [attribute.name, attribute.value])
  )

/** Tag names and attributes of every descendant, in document order. */
const shapesOf = (svg: SVGSVGElement): [string, Record<string, string>][] =>
  Array.from(svg.querySelectorAll('*')).map(element => [element.tagName, attributesOf(element)])

describe('createLumenIconElement', () => {
  it('builds the same decorative svg as renderLumenIconSvg without parsing HTML', () => {
    for (const [name, icon] of [
      ['copy', Copy],
      ['grip-vertical', GripVertical]
    ] as const) {
      const element = createLumenIconElement(document, icon, { className: 'ui-test__icon' })
      const rendered = parseSvg(renderLumenIconSvg(name, { className: 'ui-test__icon' }))

      expect(element.namespaceURI).toBe('http://www.w3.org/2000/svg')
      expect(attributesOf(element)).toEqual(attributesOf(rendered))
      expect(shapesOf(element)).toEqual(shapesOf(rendered))
    }
  })

  it('names the artwork with ui-icon__svg and its catalog class before any hook class', () => {
    const plain = createLumenIconElement(document, ChevronDown)
    const hooked = createLumenIconElement(document, ChevronDown, { className: 'ui-hook' })

    expect(plain.getAttribute('class')).toBe('ui-icon__svg lucide-chevron-down')
    expect(hooked.getAttribute('class')).toBe('ui-icon__svg lucide-chevron-down ui-hook')
    expect(plain.getAttribute('aria-hidden')).toBe('true')
    expect(plain.getAttribute('focusable')).toBe('false')
    expect(plain.getAttribute('width')).toBe('1em')
  })

  it('draws only shapes from a pack that holds scripts, links or event handlers', () => {
    const icon: LumenIconData = {
      name: 'untrusted',
      node: [
        ['script', {}],
        ['a', { href: 'javascript:alert(1)' }, [['path', { d: 'M0 0' }]]],
        ['foreignObject', {}, [['img', { onerror: 'alert(1)', src: 'x' }]]],
        ['path onload=alert(1)', { d: 'M0 0' }],
        [
          'g',
          { ONCLICK: 'alert(1)', fill: 'url(#shade)', onload: 'alert(1)' },
          [
            ['script', {}],
            ['circle', { cx: 12, 'cy=1 onload': 'alert(1)', r: 4 }]
          ]
        ],
        ['use', { href: '#dot', 'xlink:href': 'https://example.com/icon.svg#dot' }],
        ['feGaussianBlur', { stdDeviation: 2 }]
      ]
    }
    const shapes = [
      ['g', { fill: 'url(#shade)' }],
      ['circle', { cx: '12', r: '4' }],
      ['use', { href: '#dot' }],
      ['feGaussianBlur', { stdDeviation: '2' }]
    ]

    expect(shapesOf(createLumenIconElement(document, icon))).toEqual(shapes)
    expect(shapesOf(parseSvg(renderLumenIconDataSvg(icon)))).toEqual(shapes)
  })

  it('serializes only known SVG tag names and escapes hostile names and values', () => {
    const icon: LumenIconData = {
      name: 'x" onload="alert(1)',
      node: [
        ['feFoo', {}],
        ['fe<img src=x onerror=alert(1)>', {}],
        ['path', { d: '"/><script>alert(1)</script>' }],
        ['feTurbulence', { baseFrequency: 0.5 }]
      ]
    }

    expect(renderLumenIconDataSvg(icon, { className: '"><script>' })).toBe(
      '<svg aria-hidden="true" class="ui-icon__svg lucide-x&quot; onload=&quot;alert(1) &quot;&gt;&lt;script&gt;" ' +
        'fill="none" focusable="false" height="1em" stroke="currentColor" stroke-linecap="round" ' +
        'stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="&quot;/&gt;&lt;script&gt;alert(1)&lt;/script&gt;" /><feTurbulence baseFrequency="0.5" /></svg>'
    )
    expect(shapesOf(createLumenIconElement(document, icon))).toEqual([
      ['path', { d: '"/><script>alert(1)</script>' }],
      ['feTurbulence', { baseFrequency: '0.5' }]
    ])
  })

  it('keeps React keys out of the DOM and draws filled icons without a stroke', () => {
    const dot: LumenIconData = {
      name: 'dot',
      node: [['circle', { cx: 12, cy: 12, key: 'a', r: 4 }]],
      source: 'test',
      style: 'fill',
      width: 20,
      height: 16
    }

    registerLumenIconPack('test', { dot })

    const element = createLumenIconElement(document, dot)

    expect(attributesOf(element)).toEqual(attributesOf(parseSvg(renderLumenIconSvg('test:dot'))))
    expect(element.getAttribute('fill')).toBe('currentColor')
    expect(element.getAttribute('stroke')).toBe('none')
    expect(element.getAttribute('viewBox')).toBe('0 0 20 16')
    expect(element.querySelector('circle')?.hasAttribute('key')).toBe(false)
  })

  it('falls back to a generic catalog class for unnamed artwork', () => {
    const icon: LumenIconData = { node: [['path', { d: 'M0 0h24' }]] }

    expect(resolveLumenIconSvgAttributes(icon, icon.name ?? 'icon').class).toBe('ui-icon__svg lucide-icon')
    expect(createLumenIconElement(document, icon).getAttribute('class')).toBe('ui-icon__svg lucide-icon')
  })
})
