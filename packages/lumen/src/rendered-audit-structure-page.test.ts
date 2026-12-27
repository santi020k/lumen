// @vitest-environment jsdom
import { runInThisContext } from 'node:vm'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import {
  normalizeStructureMeasurement,
  type StructureChecks,
  type StructureMeasurement,
  structureLimits,
  structureScript
} from './rendered-audit-structure.js'

// jsdom has no layout. Boxes come from `data-box="left,top,width,height"`, or 100x20 at the origin.
const restorers: (() => void)[] = []

const stub = (target: object, key: string, value: unknown): void => {
  const previous = Object.getOwnPropertyDescriptor(target, key)

  Object.defineProperty(target, key, { configurable: true, writable: true, value })

  restorers.push(() => {
    if (previous) Object.defineProperty(target, key, previous)
    else Reflect.deleteProperty(target, key)
  })
}

const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top
})

beforeEach(() => {
  stub(Element.prototype, 'checkVisibility', function (this: Element) {
    return !this.closest('[hidden]')
  })

  stub(Element.prototype, 'getBoundingClientRect', function (this: Element) {
    const [left = 0, top = 0, width = 100, height = 20] = (this.getAttribute('data-box') ?? '0,0,100,20')
      .split(',')
      .map(Number)

    return rect(left, top, width, height)
  })
})

afterEach(() => {
  for (const restore of restorers.splice(0).reverse()) restore()

  document.body.replaceChildren()
})

const measure = (checks: StructureChecks): StructureMeasurement =>
  normalizeStructureMeasurement(runInThisContext(structureScript({ checks, limits: structureLimits })))

const controlsOnly = { controls: true, spacing: false }
const spacingOnly = { controls: false, spacing: true }

describe('serialized control checks', () => {
  it('reports unnamed and keyboard-inaccessible controls by path, never by text or value', () => {
    document.body.innerHTML = [
      '<main id="app">',
      '<button class="icon"><svg aria-hidden="true"><path d="M0 0"></path></svg></button>',
      '<button aria-label="Close dialog"><svg aria-hidden="true"></svg></button>',
      '<button>Save draft</button>',
      '<a href="/home"><img src="logo.png" alt=""></a>',
      '<a href="/docs"><img src="docs.png" alt="Documentation"></a>',
      '<label>Email <input type="email" name="email" value="person@example.com"></label>',
      '<select class="plan"><option>Pro plan</option></select>',
      '<input type="search" placeholder="Search">',
      '<input type="submit">',
      '<input type="hidden" name="token" value="secret-token">',
      '<div class="card" role="button">Open card</div>',
      '<div role="tablist"><div role="tab">Overview</div></div>',
      '<span role="checkbox" tabindex="0" aria-checked="false"></span>',
      '<a href="/skip" tabindex="3">Skip</a>',
      '<div class="backdrop" aria-hidden="true"><button>Hidden action</button><div data-focus-guard tabindex="0"></div></div>',
      '<div class="tile" onclick="void 0">Tile</div>',
      '<div class="row" onclick="void 0"><button>Row action</button></div>',
      '<button hidden></button>',
      '<div inert><button></button></div>',
      '<button role="none">Plain</button>',
      '</main>'
    ].join('')

    const result = measure(controlsOnly)

    expect(result.spacing).toBeNull()

    expect(result.controls).toMatchObject({ total: 8, scanLimitReached: false })

    expect(result.controls?.findings).toEqual([
      { kind: 'unnamed', path: 'main#app > button.icon', control: 'button', count: 1 },
      { kind: 'unnamed', path: 'main#app > a', control: 'a', count: 1 },
      { kind: 'unnamed', path: 'main#app > select.plan', control: 'select', count: 1 },
      { kind: 'unnamed', path: 'main#app > span', control: 'span role=checkbox', count: 1 },
      { kind: 'not-focusable', path: 'main#app > div.card', control: 'div role=button', count: 1 },
      { kind: 'hidden-focusable', path: 'main#app > div.backdrop > button', control: 'button', count: 1 },
      { kind: 'positive-tabindex', path: 'main#app > a', control: 'a', count: 1 },
      { kind: 'click-without-role', path: 'main#app > div.tile', control: 'div', count: 1 }
    ])

    const serialized = JSON.stringify(result)

    for (const text of ['person@example.com', 'secret-token', 'Save draft', 'Pro plan', 'Open card', 'Close dialog']) {
      expect(serialized).not.toContain(text)
    }
  })

  it('accepts names from labelledby, title, wrapped labels and image buttons with alt text', () => {
    document.body.innerHTML = [
      '<main>',
      '<span id="caption">Volume</span><div role="slider" tabindex="0" aria-labelledby="caption"></div>',
      '<button title="Settings"></button>',
      '<label for="plan">Plan</label><select id="plan"><option>Pro</option></select>',
      '<input type="image" src="go.png" alt="Go">',
      '<a href="/x"><svg><title>Home</title></svg></a>',
      '<input type="checkbox" aria-label="Accept">',
      '</main>'
    ].join('')

    expect(measure(controlsOnly).controls).toMatchObject({ total: 0, findings: [] })
  })

  it('merges repeated findings into a count', () => {
    document.body.innerHTML = '<main><button class="icon"></button><button class="icon"></button></main>'

    expect(measure(controlsOnly).controls?.findings).toEqual([
      { kind: 'unnamed', path: 'main > button.icon', control: 'button', count: 2 }
    ])
  })

  it('stops at the element limit and reports it', () => {
    document.body.innerHTML = `<main>${'<button></button>'.repeat(30)}</main>`

    const result = normalizeStructureMeasurement(
      runInThisContext(structureScript({ checks: controlsOnly, limits: { ...structureLimits, elements: 10 } }))
    )

    expect(result.controls).toMatchObject({ examined: 11, scanLimitReached: true })
  })
})

describe('serialized spacing checks', () => {
  it('reports a gap that breaks a flex stack and summarizes sibling gaps', () => {
    document.body.innerHTML = [
      '<ul class="stack" style="display:flex">',
      '<li data-box="0,0,100,20"></li>',
      '<li data-box="0,36,100,20"></li>',
      '<li data-box="0,72,100,20"></li>',
      '<li data-box="0,96,100,20"></li>',
      '</ul>'
    ].join('')

    const result = measure(spacingOnly)

    expect(result.controls).toBeNull()

    expect(result.spacing).toEqual({
      containers: 1,
      total: 1,
      findings: [
        { path: 'ul.stack', axis: 'column', expected: '16px', outliers: ['4px'], gaps: 3, uneven: 1, count: 1 }
      ],
      gaps: {
        distinct: 2,
        values: [
          { value: '4px', count: 1 },
          { value: '16px', count: 2 }
        ]
      },
      scanLimitReached: false
    })
  })

  it('orders items by position so reversed and right-to-left rows read correctly', () => {
    document.body.innerHTML = [
      '<div class="row" style="display:flex">',
      '<span data-box="120,0,40,20"></span>',
      '<span data-box="64,0,40,20"></span>',
      '<span data-box="0,0,40,20"></span>',
      '<span data-box="176,0,40,20"></span>',
      '</div>'
    ].join('')

    expect(measure(spacingOnly).spacing?.findings).toEqual([
      { path: 'div.row', axis: 'row', expected: '16px', outliers: ['24px'], gaps: 3, uneven: 1, count: 1 }
    ])
  })

  it('skips spacers, wrapped grids, overlaps, loose text and positioned or transformed items', () => {
    document.body.innerHTML = [
      // A spacer pushes the last item away.
      '<nav style="display:flex"><a href="/a" data-box="0,0,40,20">A</a><a href="/b" data-box="48,0,40,20">B</a>',
      '<a href="/c" data-box="96,0,40,20">C</a><button data-box="600,0,60,20">Go</button></nav>',
      // A two-dimensional grid has no single axis.
      '<div style="display:grid"><i data-box="0,0,40,40"></i><i data-box="56,0,40,40"></i>',
      '<i data-box="0,56,40,40"></i><i data-box="56,56,40,40"></i></div>',
      // Overlapping items.
      '<div style="display:flex"><i data-box="0,0,40,20"></i><i data-box="30,0,40,20"></i>',
      '<i data-box="86,0,40,20"></i><i data-box="142,0,40,20"></i></div>',
      // Loose text becomes an anonymous item the scan can't measure.
      '<p style="display:flex">Label<i data-box="0,0,40,20"></i><i data-box="56,0,40,20"></i>',
      '<i data-box="112,0,40,20"></i><i data-box="130,0,40,20"></i></p>',
      // A transformed item is mid-animation or deliberately offset.
      '<div style="display:flex"><i data-box="0,0,40,20"></i><i data-box="56,0,40,20"></i>',
      '<i data-box="112,0,40,20"></i><i style="transform:translateX(4px)" data-box="156,0,40,20"></i></div>',
      // An absolutely positioned badge is out of flow, leaving three consistent gaps.
      '<div style="display:flex"><i data-box="0,0,40,20"></i><i data-box="56,0,40,20"></i>',
      '<i data-box="112,0,40,20"></i><i data-box="168,0,40,20"></i><b style="position:absolute" data-box="150,0,8,8"></b></div>'
    ].join('')

    expect(measure(spacingOnly).spacing).toMatchObject({ total: 0, findings: [] })
  })
})
