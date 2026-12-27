// @vitest-environment jsdom
import { createLumenSeatRows, type LumenSeatRow } from '@santi020k/lumen-core'
import { act, type ReactNode, StrictMode, useState } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { SeatMap, type SeatMapChangeDetails, type SeatMapProps } from './seat-map.js'

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

let host: HTMLElement
let root: Root | undefined

/** Two pairs beside an aisle in three rows, such as `1A` to `3D`. */
const cabin = createLumenSeatRows({ pattern: 'AB CD', rows: 3 })

const settle = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()

    await new Promise(resolve => {
      setTimeout(resolve, 0)
    })
  })
}

const render = async (node: ReactNode): Promise<void> => {
  root ??= createRoot(host)

  const current = root

  await settle(() => {
    current.render(node)
  })
}

const hydrate = async (node: ReactNode, onRecoverableError: () => void): Promise<void> => {
  await settle(() => {
    root = hydrateRoot(host, node, { onRecoverableError })
  })
}

const element = (selector: string): HTMLElement => {
  const found = host.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Expected ${selector}`)

  return found
}

const inputs = (): HTMLInputElement[] => [...host.querySelectorAll<HTMLInputElement>('.ui-seat-map__input')]

const seat = (id: string): HTMLInputElement => {
  const found = inputs().find(input => input.value === id)

  if (!found) throw new Error(`Expected seat ${id}`)

  return found
}

const checked = (): string[] => inputs().flatMap(input => (input.checked ? [input.value] : []))
const summary = (): string | null => element('.ui-seat-map__summary').textContent
const tabStops = (): string[] => inputs().flatMap(input => (input.tabIndex === 0 ? [input.value] : []))

const focused = (): string | undefined => {
  const { activeElement } = document

  return activeElement instanceof HTMLInputElement ? activeElement.value : undefined
}

const press = async (id: string): Promise<void> => {
  await settle(() => {
    seat(id).click()
  })
}

const focusSeat = async (id: string): Promise<void> => {
  await settle(() => {
    seat(id).focus()
  })
}

/** Sends a key to the focused element. Returns whether the browser would still act on it. */
const type = async (key: string, options: KeyboardEventInit = {}): Promise<boolean> => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options })

  await settle(() => {
    document.activeElement?.dispatchEvent(event)
  })

  return !event.defaultPrevented
}

const Cabin = (props: Partial<SeatMapProps>) => (
  <SeatMap label="Choose your seats" layout="cabin" rows={cabin} {...props} />
)

const ControlledCabin = ({
  initial = [],
  onValueChange,
  ...props
}: Partial<SeatMapProps> & { initial?: readonly string[] }) => {
  const [value, setValue] = useState(initial)

  return (
    <Cabin
      {...props}
      onValueChange={(selected, details) => {
        setValue(selected)

        onValueChange?.(selected, details)
      }}
      value={value}
    />
  )
}

beforeEach(() => {
  host = document.body.appendChild(document.createElement('div'))
})

afterEach(async () => {
  await settle(() => {
    root?.unmount()
  })

  root = undefined

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

/** A consumer that builds every array again on each render. */
const Booking = ({ onRender }: { onRender: () => void }) => {
  const [selected, setSelected] = useState<string[]>([])

  onRender()

  return (
    <SeatMap
      label="Seats"
      onValueChange={setSelected}
      rows={createLumenSeatRows({ pattern: 'AB', rows: 2 })}
      tiers={[]}
      value={[...selected]}
    />
  )
}

describe('SeatMap markup', () => {
  it('renders the shared markup on the server', () => {
    const rows: LumenSeatRow[] = [
      {
        label: '12',
        note: 'Exit',
        seats: [
          { id: '12A', label: 'A', note: 'Window', tier: 'legroom' },
          null,
          { accessible: true, id: '12B', label: 'B', status: 'taken' }
        ]
      }
    ]

    const html = renderToString(
      <SeatMap
        className="flight"
        defaultValue={['12A']}
        disabled
        id="seats"
        label="Choose your seats"
        layout="cabin"
        max={2}
        name="seats"
        required
        rows={rows}
        stage="Front"
        tiers={[{ id: 'legroom', label: 'Extra legroom', price: '$24', tone: 'accent' }]}
      />
    )

    expect(html).toBe(
      [
        '<fieldset id="seats" class="ui-seat-map flight" data-layout="cabin" data-size="md" data-slot="seat-map"',
        ' data-full-label="You can choose up to {max}" data-max="2" data-none-label="No seats selected" data-required=""',
        ' data-required-label="Choose a seat" data-selected-label="{count} selected: {seats}" data-ui-owner="react"',
        ' data-ui-seat-map="" disabled="">',
        '<legend class="ui-seat-map__legend">Choose your seats</legend>',
        '<div aria-label="Choose your seats" class="ui-seat-map__viewport" data-slot="seat-map-viewport" role="region" tabindex="0">',
        '<div class="ui-seat-map__plan" data-slot="seat-map-plan" style="--ui-seat-map-width:5;--ui-seat-map-height:2">',
        '<span aria-hidden="true" class="ui-seat-map__stage">Front</span>',
        '<span aria-hidden="true" class="ui-seat-map__column-label" style="--ui-seat-x:1.5;--ui-seat-y:0.5">A</span>',
        '<span aria-hidden="true" class="ui-seat-map__column-label" style="--ui-seat-x:3.5;--ui-seat-y:0.5">B</span>',
        '<div aria-label="Row 12, 1 of 2 free, Exit" class="ui-seat-map__row" role="group">',
        '<span aria-hidden="true" class="ui-seat-map__row-label" style="--ui-seat-x:2.5;--ui-seat-y:1.5">12</span>',
        '<span aria-hidden="true" class="ui-seat-map__note" style="--ui-seat-x:0.5;--ui-seat-y:1.5">Exit</span>',
        '<span aria-hidden="true" class="ui-seat-map__note" style="--ui-seat-x:4.5;--ui-seat-y:1.5">Exit</span>',
        '<label class="ui-seat-map__seat" data-seat="12A" data-status="available" data-tier-tone="accent" style="--ui-seat-x:1.5;--ui-seat-y:1.5">',
        '<input aria-label="Seat A, Window, Extra legroom, $24" class="ui-seat-map__input" type="checkbox" name="seats" checked="" value="12A"/>',
        '<span aria-hidden="true" class="ui-seat-map__dot"></span></label>',
        '<label class="ui-seat-map__seat" data-accessible="" data-seat="12B" data-status="taken" style="--ui-seat-x:3.5;--ui-seat-y:1.5">',
        '<input aria-label="Seat B, Wheelchair place, Taken" class="ui-seat-map__input" disabled="" type="checkbox" name="seats" value="12B"/>',
        '<span aria-hidden="true" class="ui-seat-map__dot"></span></label>',
        '</div></div></div>',
        '<div aria-hidden="true" class="ui-seat-map__key" data-slot="seat-map-key">',
        '<span class="ui-seat-map__key-item"><span class="ui-seat-map__seat" data-status="available" data-tier-tone="accent">',
        '<span class="ui-seat-map__dot"></span></span>Extra legroom, $24</span>',
        '<span class="ui-seat-map__key-item"><span class="ui-seat-map__seat" data-status="taken">',
        '<span class="ui-seat-map__dot"></span></span>Taken</span>',
        '<span class="ui-seat-map__key-item"><span class="ui-seat-map__seat" data-accessible="" data-status="available">',
        '<span class="ui-seat-map__dot"></span></span>Wheelchair place</span>',
        '</div>',
        '<output class="ui-seat-map__summary" data-slot="seat-map-summary">1 selected: 12A</output></fieldset>'
      ].join('')
    )
  })

  it('renders a read-only map as a named picture with no controls', async () => {
    await render(<Cabin defaultValue={['1A']} disabled max={2} name="seats" readOnly required />)

    const figure = element('.ui-seat-map')

    expect(figure.tagName).toBe('FIGURE')
    expect(figure.getAttributeNames().sort()).toEqual([
      'class',
      'data-layout',
      'data-readonly',
      'data-size',
      'data-slot'
    ])
    expect(element('figcaption.ui-seat-map__legend').textContent).toBe('Choose your seats')
    expect(element('.ui-seat-map__plan').getAttribute('role')).toBe('img')
    expect(element('.ui-seat-map__plan').getAttribute('aria-label')).toBe('Choose your seats, 0 of 12 taken')
    expect(host.querySelectorAll('span.ui-seat-map__seat[data-seat]')).toHaveLength(12)
    expect(host.querySelector('input, label')).toBeNull()
    expect(summary()).toBe('0 of 12 taken')
  })

  it('shows a capacity without asking for readOnly', async () => {
    await render(<SeatMap capacity={{ held: 8, taken: 52, total: 80 }} label="Main hall" />)

    expect(element('.ui-seat-map').tagName).toBe('FIGURE')
    expect(element('.ui-seat-map__plan').getAttribute('aria-label')).toBe('Main hall, 52 of 80 taken, 8 held')
    expect(summary()).toBe('52 of 80 taken, 8 held')
  })

  it('renders a map without seats', async () => {
    await render(<SeatMap label="Main hall" required rows={[]} />)

    expect(inputs()).toEqual([])
    expect(element('.ui-seat-map__plan').getAttribute('style')).toBe('--ui-seat-map-width: 0; --ui-seat-map-height: 0;')
    expect(summary()).toBe('No seats selected')
  })

  it('keeps the summary for screen readers when it is not shown, and drops the key', async () => {
    await render(<Cabin showKey={false} showSummary={false} />)

    expect(element('.ui-seat-map__summary').className).toBe('ui-seat-map__summary ui-sr-only')
    expect(host.querySelector('.ui-seat-map__key')).toBeNull()
  })
})

describe('SeatMap selection', () => {
  it('keeps its own selection and reports each press in map order', async () => {
    const onValueChange = vi.fn<(selected: string[], details: SeatMapChangeDetails) => void>()

    await render(<Cabin defaultValue={['2C']} onValueChange={onValueChange} />)

    expect(summary()).toBe('1 selected: 2C')

    await press('1A')
    await press('2C')

    expect(onValueChange.mock.calls).toEqual([
      [['1A', '2C'], { result: 'added' }],
      [['1A'], { result: 'removed' }]
    ])
    expect(checked()).toEqual(['1A'])
    expect(summary()).toBe('1 selected: 1A')
  })

  it('leaves a controlled selection to the application', async () => {
    const onValueChange = vi.fn()

    await render(<Cabin onValueChange={onValueChange} value={['1A']} />)

    await press('1B')

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['1A', '1B'], { result: 'added' })
    expect(checked()).toEqual(['1A'])

    await render(<Cabin onValueChange={onValueChange} value={['1A', '1B']} />)

    expect(checked()).toEqual(['1A', '1B'])
    expect(onValueChange).toHaveBeenCalledOnce()
  })

  it('replaces the seat when only one can be chosen', async () => {
    const onValueChange = vi.fn()

    await render(<ControlledCabin initial={['1A']} max={1} onValueChange={onValueChange} />)

    await press('3D')

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['3D'], { result: 'replaced' })
    expect(checked()).toEqual(['3D'])
  })

  it('refuses a seat above the maximum and announces it every time', async () => {
    const onValueChange = vi.fn()

    await render(<Cabin defaultValue={['1A', '1B']} max={2} onValueChange={onValueChange} />)
    await focusSeat('1C')

    await press('1C')

    expect(onValueChange).toHaveBeenLastCalledWith(['1A', '1B'], { result: 'full' })
    expect(checked()).toEqual(['1A', '1B'])
    expect(focused()).toBe('1C')

    const first = summary()

    await press('1C')

    const second = summary()

    await press('1D')

    expect(first).toBe('You can choose up to 2')
    expect(second).not.toBe(first)
    expect(second?.trim()).toBe(first)
    expect(summary()).toBe(first)

    await press('1B')

    expect(summary()).toBe('1 selected: 1A')

    await press('1B')

    expect(summary()).toBe('2 selected: 1A, 1B')
  })

  it('clears a refusal when the limit or the seats change, even with a count-only summary', async () => {
    const cabinWithLimit = (max: number | undefined, value = ['1A', '1B']) => (
      <Cabin labels={{ selected: '{count} chosen' }} max={max} value={value} />
    )

    await render(cabinWithLimit(2))
    await press('1C')
    expect(summary()).toBe('You can choose up to 2')

    await render(cabinWithLimit(3))
    expect(summary()).toBe('2 chosen')
    await render(cabinWithLimit(2))
    expect(summary()).toBe('2 chosen')

    await press('1C')
    await render(cabinWithLimit(undefined))
    expect(summary()).toBe('2 chosen')

    await render(cabinWithLimit(2))
    await press('1C')
    await render(cabinWithLimit(2, ['1A', '1C']))
    expect(summary()).toBe('2 chosen')
  })

  it('keeps a selection that a lower maximum no longer allows', async () => {
    await render(<Cabin defaultValue={['1A', '1B', '1C']} max={4} />)
    await render(<Cabin defaultValue={['1A', '1B', '1C']} max={2} />)

    expect(checked()).toEqual(['1A', '1B', '1C'])

    await press('1D')

    expect(checked()).toEqual(['1A', '1B', '1C'])
  })

  it('works in StrictMode', async () => {
    const onValueChange = vi.fn()

    await render(
      <StrictMode>
        <Cabin max={1} onValueChange={onValueChange} />
      </StrictMode>
    )

    expect(onValueChange).not.toHaveBeenCalled()

    await press('1A')
    await press('1B')

    expect(onValueChange.mock.calls).toEqual([
      [['1A'], { result: 'added' }],
      [['1B'], { result: 'replaced' }]
    ])
    expect(checked()).toEqual(['1B'])
  })
})

describe('SeatMap keyboard', () => {
  it('has one tab stop, which follows focus and starts at the selection', async () => {
    await render(<Cabin defaultValue={['2B']} />)

    expect(tabStops()).toEqual(['2B'])

    await focusSeat('3A')

    expect(tabStops()).toEqual(['3A'])
  })

  it('moves through a row, its aisle and over seats that are not free', async () => {
    const rows = createLumenSeatRows({ pattern: 'AB CD', rows: 2, taken: ['1C'] })

    await render(<Cabin rows={rows} />)
    await focusSeat('1A')

    await type('ArrowRight')

    expect(focused()).toBe('1B')

    await type('ArrowRight')

    expect(focused()).toBe('1D')
    expect(await type('ArrowRight')).toBe(false)
    expect(focused()).toBe('1D')

    await type('Home')

    expect(focused()).toBe('1A')

    await type('End')

    expect(focused()).toBe('1D')

    await type('ArrowLeft')

    expect(focused()).toBe('1B')
    expect(checked()).toEqual([])
  })

  it('returns to its column after a row without a seat there', async () => {
    const rows = createLumenSeatRows({ pattern: 'AB CD', rows: 3, skip: ['2C', '2D'] })

    await render(<Cabin rows={rows} />)
    await focusSeat('1D')

    await type('ArrowDown')

    expect(focused()).toBe('2B')

    await type('ArrowDown')

    expect(focused()).toBe('3D')
  })

  it('scrolls the whole seat into view, only after a key', async () => {
    const scrolled = vi.fn()

    // jsdom has no scrollIntoView.
    Object.defineProperty(HTMLInputElement.prototype, 'scrollIntoView', {
      configurable: true,
      value(this: HTMLInputElement, options: ScrollIntoViewOptions) {
        scrolled(this.value, options)
      }
    })

    try {
      await render(<Cabin defaultValue={['1A']} />)
      await focusSeat('1A')
      await press('1B')

      await render(
        <Cabin defaultValue={['1A']} rows={createLumenSeatRows({ pattern: 'AB CD', rows: 3, taken: ['1A'] })} />
      )

      expect(focused()).toBe('1B')
      expect(scrolled).not.toHaveBeenCalled()

      await type('ArrowRight')
      await type('ArrowUp')

      expect(scrolled).toHaveBeenCalledExactlyOnceWith('1C', { block: 'nearest', inline: 'nearest' })
    } finally {
      Reflect.deleteProperty(HTMLInputElement.prototype, 'scrollIntoView')
    }
  })

  it('leaves other keys and shortcuts to the browser', async () => {
    await render(<Cabin />)
    await focusSeat('1A')

    expect(await type('Tab')).toBe(true)
    expect(await type('ArrowRight', { altKey: true })).toBe(true)
    expect(focused()).toBe('1A')
  })
})

describe('SeatMap availability', () => {
  const withTaken = (...taken: string[]): LumenSeatRow[] => createLumenSeatRows({ pattern: 'AB CD', rows: 3, taken })

  it('leaves controlled choices with the application across availability changes', async () => {
    const onValueChange = vi.fn()

    await render(<Cabin onValueChange={onValueChange} rows={withTaken('2B')} value={['2B']} />)
    expect(checked()).toEqual([])

    await render(<Cabin onValueChange={onValueChange} rows={withTaken()} value={['2B']} />)
    expect(checked()).toEqual(['2B'])
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('moves focus to the closest free seat when the focused one becomes taken', async () => {
    await render(<Cabin defaultValue={['2B']} rows={withTaken()} />)
    await focusSeat('2B')

    await render(<Cabin defaultValue={['2B']} rows={withTaken('2B')} />)

    expect(focused()).toBe('2A')
    expect(tabStops()).toEqual(['2A'])
    expect(checked()).toEqual([])
    expect(summary()).toBe('No seats selected')
  })

  it('moves focus to the plan when no seat can take it', async () => {
    await render(<Cabin />)
    await focusSeat('1A')

    await render(<Cabin disabled />)

    expect(document.activeElement).toBe(element('.ui-seat-map__viewport'))
  })

  it('leaves focus alone when it is somewhere else', async () => {
    const button = document.body.appendChild(document.createElement('button'))

    await render(<Cabin rows={withTaken()} />)
    await focusSeat('2B')

    await settle(() => {
      button.focus()
    })

    await render(<Cabin rows={withTaken('2B')} />)

    expect(document.activeElement).toBe(button)
  })
})

describe('SeatMap in a form', () => {
  const form = (): HTMLFormElement => {
    const found = document.querySelector('form')

    if (!found) throw new Error('Expected a form')

    return found
  }

  const submitted = (): FormDataEntryValue[] => new FormData(form()).getAll('seats')

  const reset = async (): Promise<void> => {
    await settle(() => {
      form().reset()
    })
  }

  it('drops unavailable choices until they are chosen again or reset to a free default', async () => {
    const booking = (rows: readonly LumenSeatRow[]) => (
      <form>
        <Cabin defaultValue={['1A']} name="seats" rows={rows} />
      </form>
    )

    await render(booking([]))
    await render(booking(cabin))
    await press('1B')
    await press('1C')
    expect(submitted()).toEqual(['1A', '1B', '1C'])

    await render(booking(createLumenSeatRows({ pattern: 'AB CD', rows: 3, taken: ['1A', '1B'] })))
    expect(submitted()).toEqual(['1C'])
    await render(booking(cabin))
    expect(submitted()).toEqual(['1C'])
    expect(summary()).toBe('1 selected: 1C')

    await reset()
    expect(submitted()).toEqual(['1A'])
  })

  it('submits the selected seats and returns to the default on reset', async () => {
    const onValueChange = vi.fn()

    await render(
      <form>
        <Cabin defaultValue={['1A']} name="seats" onValueChange={onValueChange} />
      </form>
    )

    await press('1B')
    await press('1A')
    await press('3C')

    expect(submitted()).toEqual(['1B', '3C'])

    onValueChange.mockClear()

    await reset()

    expect(submitted()).toEqual(['1A'])
    expect(summary()).toBe('1 selected: 1A')
    expect(onValueChange).not.toHaveBeenCalled()

    await press('1A')

    expect(submitted()).toEqual([])
  })

  it('ignores a canceled reset', async () => {
    await render(
      <form
        onReset={event => {
          event.preventDefault()
        }}
      >
        <Cabin name="seats" />
      </form>
    )

    await press('2A')
    await reset()

    expect(submitted()).toEqual(['2A'])
    expect(summary()).toBe('1 selected: 2A')
  })

  it('keeps a controlled selection on reset', async () => {
    await render(
      <form>
        <ControlledCabin initial={['1A']} name="seats" />
      </form>
    )

    await press('1B')
    await press('1A')
    await reset()

    expect(submitted()).toEqual(['1B'])
    expect(summary()).toBe('1 selected: 1B')
  })

  it('belongs to a form elsewhere on the page through its id', async () => {
    await render(
      <>
        <form id="booking" />
        <Cabin form="booking" name="seats" />
      </>
    )

    await press('1A')

    expect(submitted()).toEqual(['1A'])

    await reset()

    expect(submitted()).toEqual([])
    expect(summary()).toBe('No seats selected')
  })

  it('asks for a seat while none is chosen', async () => {
    const rows = createLumenSeatRows({ pattern: 'AB', rows: 1, taken: ['1A'] })

    await render(
      <form>
        <SeatMap label="Seats" name="seats" required rows={rows} />
      </form>
    )

    expect(form().checkValidity()).toBe(false)
    expect(seat('1B').validationMessage).toBe('Choose a seat')

    await press('1B')

    expect(form().checkValidity()).toBe(true)

    await press('1B')

    expect(form().checkValidity()).toBe(false)

    await render(
      <form>
        <SeatMap label="Seats" name="seats" rows={rows} />
      </form>
    )

    expect(form().checkValidity()).toBe(true)
  })
})

describe('SeatMap hydration', () => {
  it('keeps the server markup and the seats chosen before it', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const onRecoverableError = vi.fn()
    const onValueChange = vi.fn()

    const map = (
      <StrictMode>
        <Cabin defaultValue={['1A']} max={2} name="seats" onValueChange={onValueChange} />
      </StrictMode>
    )

    host.innerHTML = renderToString(map)

    expect(host.querySelector('.ui-seat-map__input[tabindex]')).toBeNull()

    seat('1A').click()
    seat('2C').click()
    seat('3D').click()

    await hydrate(map, onRecoverableError)

    expect(checked()).toEqual(['2C', '3D'])
    expect(summary()).toBe('2 selected: 2C, 3D')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['2C', '3D'], { result: 'added' })
    expect(tabStops()).toEqual(['2C'])
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('applies the maximum to seats chosen before it', async () => {
    host.innerHTML = renderToString(<Cabin max={1} />)

    seat('1A').click()
    seat('3D').click()

    await hydrate(<Cabin max={1} />, vi.fn())

    expect(checked()).toEqual(['3D'])

    root?.unmount()

    root = undefined

    host = document.body.appendChild(document.createElement('div'))

    host.innerHTML = renderToString(<Cabin defaultValue={['1A', '1B']} max={2} />)

    seat('3D').click()

    await hydrate(<Cabin defaultValue={['1A', '1B']} max={2} />, vi.fn())

    expect(checked()).toEqual(['1A', '1B'])
    expect(summary()).toBe('You can choose up to 2')
  })
})

describe('SeatMap plan', () => {
  const measure = (viewportWidth: number): void => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(viewportWidth)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1000)

    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measureElement(this: Element) {
      if (this.matches('.ui-seat-map__viewport')) return new DOMRect(0, 0, viewportWidth, 100)

      return this.matches('.ui-seat-map__plan') ? new DOMRect(0, 0, 1000, 100) : new DOMRect(700, 0, 40, 40)
    })
  }

  it('opens a wide plan at its center once', async () => {
    measure(400)

    await render(<Cabin />)

    const viewport = element('.ui-seat-map__viewport')

    expect(viewport.scrollLeft).toBe(300)

    viewport.scrollLeft = 20

    await press('1A')
    await render(<Cabin label="Seats" />)

    expect(viewport.scrollLeft).toBe(20)
  })

  it('opens a wide plan at the first selected seat', async () => {
    measure(400)

    await render(<Cabin defaultValue={['1D']} />)

    expect(element('.ui-seat-map__viewport').scrollLeft).toBe(520)
  })

  it('waits for a plan that is hidden at first', async () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    let notify: () => void = () => undefined

    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = disconnect

        observe = observe

        constructor(callback: () => void) {
          notify = callback
        }
      }
    )

    measure(0)

    await render(<Cabin />)

    expect(element('.ui-seat-map__viewport').scrollLeft).toBe(0)
    expect(observe).toHaveBeenCalled()

    measure(400)

    notify()

    expect(element('.ui-seat-map__viewport').scrollLeft).toBe(300)
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('writes only the seats that change', async () => {
    const rows = createLumenSeatRows({ pattern: 'ABCDEFGHIJ KLMNOPQRST', rows: 20 })
    const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked')
    const writes = vi.fn()

    if (!native) throw new Error('Expected the native checked property')

    Object.defineProperty(HTMLInputElement.prototype, 'checked', {
      ...native,
      set(this: HTMLInputElement, value: boolean) {
        writes(this.value)

        native.set?.call(this, value)
      }
    })

    try {
      await render(<SeatMap label="Hall" rows={rows} />)

      expect(inputs()).toHaveLength(400)

      await focusSeat('12C')

      writes.mockClear()

      await press('12C')

      expect(checked()).toEqual(['12C'])
      expect(new Set(writes.mock.calls.flat())).toEqual(new Set(['12C']))
    } finally {
      Object.defineProperty(HTMLInputElement.prototype, 'checked', native)
    }
  })

  it('accepts new arrays on every render', async () => {
    const onRender = vi.fn()

    await render(<Booking onRender={onRender} />)
    await press('2B')

    expect(checked()).toEqual(['2B'])
    expect(onRender).toHaveBeenCalledTimes(2)
  })
})
