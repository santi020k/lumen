import type { LumenNumberFormat } from '@santi020k/lumen-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it } from 'vitest'

import { FormattedNumber, Meter, Stat, StatGroup } from './index.js'
import {
  FormattedNumber as ServerFormattedNumber,
  Meter as ServerMeter,
  StatGroup as ServerStatGroup
} from './server.js'

/** Simulates untyped JavaScript or MDX callers that bypass the TypeScript contract. */
const invalidFormat = (value: string): LumenNumberFormat => value as LumenNumberFormat

describe('Meter', () => {
  it('keeps the plain native meter when it is not segmented', () => {
    expect(
      renderToStaticMarkup(
        <Meter aria-label="Storage used" max={100} min={0} value={64}>
          64%
        </Meter>
      )
    ).toBe('<meter class="ui-meter" aria-label="Storage used" max="100" min="0" value="64">64%</meter>')
  })

  it('draws one mark per slot and reads the value as "value of max"', () => {
    const markup = renderToStaticMarkup(
      <Meter aria-label="Seats used" max={5} segments={5} style={{ width: '10rem' }} value={3} />
    )

    expect(markup).toContain('<meter aria-valuetext="3 of 5" class="ui-meter ui-meter--segmented" data-segments="5"')
    expect(markup).toContain('style="width:10rem;--ui-meter-segments:5"')
    expect(markup).toContain('>3 of 5</meter>')
  })

  it('falls back to the continuous bar for counts it cannot draw', () => {
    for (const segments of [1, 2.5, 25, Number.NaN]) {
      const markup = renderToStaticMarkup(<Meter max={100} segments={segments} value={40} />)

      expect(markup).not.toContain('ui-meter--segmented')
      expect(markup).not.toContain('aria-valuetext')
      expect(markup).not.toContain('--ui-meter-segments')
    }
  })

  it('localizes the value text and lets an explicit aria-valuetext win', () => {
    expect(
      renderToStaticMarkup(<Meter max={5} segments={5} value={3} valueLabel="{value} of {max} seats" />)
    ).toContain('aria-valuetext="3 of 5 seats"')
    expect(renderToStaticMarkup(<Meter aria-valuetext="Three seats used" max={5} segments={5} value={3} />)).toContain(
      'aria-valuetext="Three seats used"'
    )
  })

  it('is exported from the server entry', () => {
    expect(ServerMeter).toBe(Meter)
  })
})

describe('FormattedNumber', () => {
  it('renders a data element with the machine-readable value', () => {
    expect(renderToStaticMarkup(<FormattedNumber locale="de-DE" value={1234.5} />)).toBe(
      '<data class="ui-formatted-number" data-slot="formatted-number" value="1234.5">1.234,5</data>'
    )
  })

  it('formats currencies across locales and names ambiguous symbols for screen readers', () => {
    const dollars = renderToStaticMarkup(
      <FormattedNumber currency="USD" format="currency" locale="en-US" value={1234.5} />
    )

    expect(dollars).toContain('<span aria-hidden="true" data-slot="formatted-number-text">$1,234.50</span>')
    expect(dollars).toContain('<span class="ui-sr-only">1,234.50 US dollars</span>')
    expect(
      renderToStaticMarkup(<FormattedNumber currency="EUR" format="currency" locale="en-US" value={5} />)
    ).toContain('>€5.00</data>')
  })

  it('reads compact numbers in full', () => {
    const markup = renderToStaticMarkup(<FormattedNumber locale="en-US" notation="compact" value={1_250_000} />)

    expect(markup).toContain('>1.3M</span>')
    expect(markup).toContain('>1.3 million</span>')
    expect(markup).toContain('value="1250000"')
  })

  it('renders the fallback in a span for invalid input', () => {
    expect(renderToStaticMarkup(<FormattedNumber value="not a number" />)).toBe(
      '<span class="ui-formatted-number" data-invalid="" data-slot="formatted-number">—</span>'
    )
    expect(renderToStaticMarkup(<FormattedNumber fallback="Unavailable" value="" />)).toContain('>Unavailable</span>')
  })

  it('treats unknown formats as decimals', () => {
    expect(
      renderToStaticMarkup(<FormattedNumber format={invalidFormat('money')} locale="en-US" value={12} />)
    ).toContain('>12</data>')
  })

  it('is exported from the server entry', () => {
    expect(ServerFormattedNumber).toBe(FormattedNumber)
  })
})

describe('StatGroup', () => {
  it('renders a named group of Stats', () => {
    expect(
      renderToStaticMarkup(
        <StatGroup aria-label="Usage">
          <Stat label="Seats" value="3 of 5" />
        </StatGroup>
      )
    ).toContain('<div class="ui-stat-group" data-slot="stat-group" role="group" aria-label="Usage">')
  })

  it('adds the dividers modifier', () => {
    const markup = renderToStaticMarkup(<StatGroup dividers />)

    expect(markup).toContain('class="ui-stat-group ui-stat-group--dividers"')
    expect(markup).toContain('data-dividers=""')
  })

  it('is exported from the server entry', () => {
    expect(ServerStatGroup).toBe(StatGroup)
  })
})
