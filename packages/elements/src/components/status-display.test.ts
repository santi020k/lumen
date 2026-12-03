// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenFormattedNumber, defineLumenMeter, defineLumenStatGroup } from './status-display.js'

const mount = (html: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = html.trim()

  const element = template.content.firstElementChild

  if (!(element instanceof HTMLElement)) throw new Error('Expected an element')

  document.body.append(element)

  return element
}

const fill = (meter: HTMLElement): HTMLElement => {
  const element = meter.querySelector(':scope > [data-slot="meter-fill"]')

  if (!(element instanceof HTMLElement)) throw new Error('Expected the meter fill')

  return element
}

beforeAll(() => {
  defineLumenFormattedNumber()
  defineLumenMeter()
  defineLumenStatGroup()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-meter', () => {
  it('exposes meter semantics and paints the fill', () => {
    const meter = mount('<lumen-meter aria-label="Storage used" value="64"></lumen-meter>')

    expect(meter.getAttribute('role')).toBe('meter')
    expect(meter.classList.contains('ui-meter')).toBe(true)
    expect(meter.getAttribute('aria-valuemin')).toBe('0')
    expect(meter.getAttribute('aria-valuemax')).toBe('100')
    expect(meter.getAttribute('aria-valuenow')).toBe('64')
    expect(meter.hasAttribute('aria-valuetext')).toBe(false)
    expect(fill(meter).style.width).toBe('64%')
    expect(fill(meter).getAttribute('aria-hidden')).toBe('true')
  })

  it('segments a quota and reads "value of max"', () => {
    const meter = mount('<lumen-meter aria-label="Seats used" value="3" max="5" segments="5"></lumen-meter>')

    expect(meter.classList.contains('ui-meter--segmented')).toBe(true)
    expect(meter.style.getPropertyValue('--ui-meter-segments')).toBe('5')
    expect(meter.getAttribute('aria-valuetext')).toBe('3 of 5')
    expect(fill(meter).style.width).toBe('60%')
  })

  it('updates when attributes change and drops segments it cannot draw', () => {
    const meter = mount('<lumen-meter value="3" max="5" segments="5"></lumen-meter>')

    meter.setAttribute('value', '9')

    expect(meter.getAttribute('aria-valuenow')).toBe('5')
    expect(meter.getAttribute('aria-valuetext')).toBe('5 of 5')

    meter.setAttribute('segments', '40')

    expect(meter.classList.contains('ui-meter--segmented')).toBe(false)
    expect(meter.style.getPropertyValue('--ui-meter-segments')).toBe('')
    expect(meter.hasAttribute('aria-valuetext')).toBe(false)
    expect(meter.querySelectorAll('[data-slot="meter-fill"]')).toHaveLength(1)
  })

  it('localizes the value text and keeps an authored aria-valuetext', () => {
    expect(
      mount('<lumen-meter value="3" max="5" value-label="{value} de {max}"></lumen-meter>').getAttribute(
        'aria-valuetext'
      )
    ).toBe('3 de 5')
    expect(
      mount('<lumen-meter value="3" max="5" segments="5" aria-valuetext="Three seats"></lumen-meter>').getAttribute(
        'aria-valuetext'
      )
    ).toBe('Three seats')
  })

  it('is in the optimum region without thresholds', () => {
    expect(mount('<lumen-meter value="64"></lumen-meter>').dataset.state).toBe('optimum')
    expect(mount('<lumen-meter value="0"></lumen-meter>').dataset.state).toBe('optimum')
    expect(mount('<lumen-meter value="100"></lumen-meter>').dataset.state).toBe('optimum')
  })

  it('marks the band around a middle optimum as optimum and both ends as suboptimum', () => {
    const state = (value: number) =>
      mount(`<lumen-meter low="20" high="80" value="${value}"></lumen-meter>`).dataset.state

    expect(state(20)).toBe('optimum')
    expect(state(50)).toBe('optimum')
    expect(state(80)).toBe('optimum')
    expect(state(10)).toBe('suboptimum')
    expect(state(90)).toBe('suboptimum')
  })

  it('reads a high optimum as higher is better', () => {
    const state = (value: number) =>
      mount(`<lumen-meter low="20" high="80" optimum="90" value="${value}"></lumen-meter>`).dataset.state

    expect(state(95)).toBe('optimum')
    expect(state(80)).toBe('optimum')
    expect(state(50)).toBe('suboptimum')
    expect(state(20)).toBe('suboptimum')
    expect(state(10)).toBe('even-less-good')
  })

  it('reads a low optimum as lower is better', () => {
    const state = (value: number) =>
      mount(`<lumen-meter max="500" low="300" high="450" optimum="100" value="${value}"></lumen-meter>`).dataset.state

    expect(state(200)).toBe('optimum')
    expect(state(300)).toBe('optimum')
    expect(state(412)).toBe('suboptimum')
    expect(state(450)).toBe('suboptimum')
    expect(state(480)).toBe('even-less-good')
  })

  it('clamps thresholds into the range and ignores invalid ones', () => {
    // A high below low rises to low, so values past low leave the optimum and suboptimum bands.
    expect(mount('<lumen-meter low="60" high="40" optimum="0" value="70"></lumen-meter>').dataset.state).toBe(
      'even-less-good'
    )
    // Thresholds outside the range clamp to min and max.
    expect(mount('<lumen-meter low="-50" high="900" value="99"></lumen-meter>').dataset.state).toBe('optimum')
    // A hexadecimal optimum is ignored, so the midpoint stays between low and high.
    expect(mount('<lumen-meter low="20" high="80" optimum="0x5A" value="10"></lumen-meter>').dataset.state).toBe(
      'suboptimum'
    )
    // An unparsable low falls back to min.
    expect(mount('<lumen-meter low="abc" high="80" optimum="90" value="10"></lumen-meter>').dataset.state).toBe(
      'suboptimum'
    )
  })

  it('restyles when the value or a threshold changes', () => {
    const meter = mount('<lumen-meter aria-label="Storage used" max="500" value="200"></lumen-meter>')

    expect(meter.dataset.state).toBe('optimum')

    meter.setAttribute('high', '450')
    meter.setAttribute('low', '300')
    meter.setAttribute('optimum', '100')

    expect(meter.dataset.state).toBe('optimum')

    meter.setAttribute('value', '412')

    expect(meter.dataset.state).toBe('suboptimum')

    meter.setAttribute('value', '480')

    expect(meter.dataset.state).toBe('even-less-good')
    expect(fill(meter).style.width).toBe('96%')

    meter.setAttribute('optimum', '500')

    expect(meter.dataset.state).toBe('optimum')

    // The default optimum, the 250 midpoint, sits below low, so lower is better again.
    meter.removeAttribute('optimum')

    expect(meter.dataset.state).toBe('even-less-good')

    meter.removeAttribute('high')

    expect(meter.dataset.state).toBe('suboptimum')

    meter.removeAttribute('low')

    expect(meter.dataset.state).toBe('optimum')
  })
})

describe('lumen-formatted-number', () => {
  it('formats the value attribute for the locale', () => {
    const number = mount('<lumen-formatted-number value="1234.5" locale="de-DE"></lumen-formatted-number>')

    expect(number.classList.contains('ui-formatted-number')).toBe(true)
    expect(number.dataset.slot).toBe('formatted-number')
    expect(number.textContent).toBe('1.234,5')
    expect(number.hasAttribute('data-invalid')).toBe(false)
  })

  it('adds the full currency name for screen readers when the symbol is ambiguous', () => {
    const number = mount(
      '<lumen-formatted-number value="1234.5" format="currency" currency="USD" locale="en-US"></lumen-formatted-number>'
    )

    expect(number.querySelector('[data-slot="formatted-number-text"]')?.textContent).toBe('$1,234.50')
    expect(number.querySelector('[data-slot="formatted-number-text"]')?.getAttribute('aria-hidden')).toBe('true')
    expect(number.querySelector('.ui-sr-only')?.textContent).toBe('1,234.50 US dollars')
  })

  it('reads numeric attributes such as fraction digits', () => {
    const number = mount(
      '<lumen-formatted-number value="0.256" format="percent" maximum-fraction-digits="1" locale="en-US"></lumen-formatted-number>'
    )

    expect(number.textContent).toBe('25.6%')

    number.setAttribute('sign-display', 'always')

    expect(number.textContent).toBe('+25.6%')
  })

  it('renders the fallback for invalid values', () => {
    const number = mount('<lumen-formatted-number value="12abc" fallback="Unavailable"></lumen-formatted-number>')

    expect(number.textContent).toBe('Unavailable')
    expect(number.hasAttribute('data-invalid')).toBe(true)

    number.setAttribute('value', '12')

    expect(number.hasAttribute('data-invalid')).toBe(false)
    expect(number.textContent).toBe('12')
  })
})

describe('lumen-stat-group', () => {
  it('is a group with an optional dividers modifier', () => {
    const group = mount('<lumen-stat-group aria-label="Usage"><lumen-stat></lumen-stat></lumen-stat-group>')

    expect(group.getAttribute('role')).toBe('group')
    expect(group.classList.contains('ui-stat-group')).toBe(true)
    expect(group.classList.contains('ui-stat-group--dividers')).toBe(false)

    group.setAttribute('dividers', '')

    expect(group.classList.contains('ui-stat-group--dividers')).toBe(true)
  })
})
