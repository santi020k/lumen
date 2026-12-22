// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { DataTable, DataTableView, type DataTableViewState, Table } from './index.js'

class ResizeObserverStub {
  static instances: ResizeObserverStub[] = []
  readonly notify: () => void
  readonly observed: Element[] = []
  readonly unobserved: Element[] = []
  disconnected = false

  constructor(notify: () => void) {
    this.notify = notify
    ResizeObserverStub.instances.push(this)
  }

  observe(target: Element) {
    this.observed.push(target)
  }

  unobserve(target: Element) {
    this.unobserved.push(target)
  }

  disconnect() {
    this.disconnected = true
  }
}

let container: HTMLDivElement
let root: Root
let frames: FrameRequestCallback[]

const run = async (action: () => void) =>
  act(async () => {
    await Promise.resolve()
    action()
  })
const flushFrames = () =>
  run(() => {
    for (const frame of frames.splice(0)) frame(0)
  })
const element = (selector: string): HTMLElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return value
}
const setWidths = (target: HTMLElement, widths: { client: number; scroll: number }) => {
  Object.defineProperty(target, 'clientWidth', { configurable: true, get: () => widths.client })
  Object.defineProperty(target, 'scrollWidth', { configurable: true, get: () => widths.scroll })
}
const sample = (
  <table>
    <tbody>
      <tr>
        <td>Invoice</td>
      </tr>
    </tbody>
  </table>
)

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  ResizeObserverStub.instances = []
  frames = []
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frames.push(callback)

    return frames.length
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Table wrapper props', () => {
  it('maps the condensed layout and sticky header onto the wrapper', () => {
    expect(renderToStaticMarkup(<Table layout="condensed" stickyHeader />)).toBe(
      '<div class="ui-table-wrap ui-table-wrap--condensed ui-table-wrap--sticky-header" data-slot="table" aria-label="Table" role="region" tabindex="0"></div>'
    )
    expect(renderToStaticMarkup(<Table />)).toBe('<div class="ui-table-wrap" data-slot="table"></div>')
  })

  it('makes a sticky-header scroll box a focusable, named region whose authored attributes win', () => {
    const host = document.createElement('div')

    host.innerHTML = renderToStaticMarkup(
      <>
        <Table stickyHeader aria-labelledby="invoices-heading" />
        <Table stickyHeader aria-label="Invoices" role="group" tabIndex={-1} />
        <DataTable stickyHeader columns={[{ key: 'name', header: 'Name' }]} rows={[]} />
        <DataTable stickyHeader aria-label="Clients" columns={[{ key: 'name', header: 'Name' }]} rows={[]} />
        <DataTable columns={[{ key: 'name', header: 'Name' }]} rows={[]} />
      </>
    )

    const [labelled, named, data, namedData, plain] = [...host.children]

    expect(labelled?.getAttribute('aria-labelledby')).toBe('invoices-heading')
    expect(labelled?.hasAttribute('aria-label')).toBe(false)
    expect(labelled?.getAttribute('role')).toBe('region')
    expect(labelled?.getAttribute('tabindex')).toBe('0')
    expect(named?.getAttribute('aria-label')).toBe('Invoices')
    expect(named?.getAttribute('role')).toBe('group')
    expect(named?.getAttribute('tabindex')).toBe('-1')
    expect(data?.getAttribute('aria-label')).toBe('Table')
    expect(data?.getAttribute('role')).toBe('region')
    expect(data?.getAttribute('tabindex')).toBe('0')
    expect(namedData?.getAttribute('aria-label')).toBe('Clients')
    expect(plain?.hasAttribute('role')).toBe(false)
    expect(plain?.hasAttribute('tabindex')).toBe(false)
    expect(plain?.hasAttribute('aria-label')).toBe(false)
  })

  it('keeps the sticky region defaults when a wrapper passes undefined props', () => {
    const host = document.createElement('div')
    const unset: { label?: string; tab?: number } = {}

    host.innerHTML = renderToStaticMarkup(
      <>
        <Table stickyHeader aria-label={unset.label} tabIndex={unset.tab} />
        <DataTable
          stickyHeader
          aria-label={unset.label}
          tabIndex={unset.tab}
          columns={[{ key: 'name', header: 'Name' }]}
          rows={[]}
        />
      </>
    )

    for (const frame of host.children) {
      expect(frame.getAttribute('aria-label')).toBe('Table')
      expect(frame.getAttribute('role')).toBe('region')
      expect(frame.getAttribute('tabindex')).toBe('0')
    }
  })

  it('renders the Astro scroll-cue markup, hidden until measured', () => {
    const markup = renderToStaticMarkup(<Table scrollCue>{sample}</Table>)
    const host = document.createElement('div')

    host.innerHTML = markup

    const frame = host.firstElementChild
    const cue = frame?.firstElementChild
    const viewport = frame?.lastElementChild

    expect(frame?.className).toBe('ui-table-scroll')
    expect(frame?.getAttribute('data-ui-scroll-cue')).toBe('')
    expect(frame?.getAttribute('data-ui-owner')).toBe('react')
    expect(cue?.className).toBe('ui-scroll-cue')
    expect(cue?.hasAttribute('hidden')).toBe(true)
    expect(cue?.getAttribute('data-scroll-cue-message')).toBe('')
    expect(cue?.getAttribute('data-slot')).toBe('scroll-cue')
    expect(cue?.id).not.toBe('')
    expect(cue?.querySelector('svg')?.getAttribute('class')).toBe('ui-icon__svg lucide-move-horizontal')
    expect(cue?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(cue?.querySelector('span')?.textContent).toBe('Scroll horizontally to compare')
    expect(viewport?.className).toBe('ui-table-wrap')
    expect(viewport?.getAttribute('data-scroll-cue-viewport')).toBe('')
    expect(viewport?.getAttribute('data-slot')).toBe('table')
    expect(viewport?.getAttribute('role')).toBe('region')
    expect(viewport?.getAttribute('tabindex')).toBe('0')
    expect(viewport?.getAttribute('aria-label')).toBe('Table')
    expect(viewport?.hasAttribute('aria-describedby')).toBe(false)
    expect(viewport?.innerHTML).toBe('<table><tbody><tr><td>Invoice</td></tr></tbody></table>')
  })

  it('keeps authored naming, role and focus, and accepts a custom label', () => {
    const labelled = renderToStaticMarkup(<Table scrollCue="Swipe to compare" aria-labelledby="heading" />)
    const named = renderToStaticMarkup(<Table scrollCue aria-label="Invoices" role="group" tabIndex={-1} />)

    expect(labelled).toContain('<span>Swipe to compare</span>')
    expect(labelled).toContain('aria-labelledby="heading"')
    expect(labelled).not.toContain('aria-label=')
    expect(named).toContain('aria-label="Invoices"')
    expect(named).toContain('role="group"')
    expect(named).toContain('tabindex="-1"')
  })

  it('offers the cue with the scroll and condensed layouts only', () => {
    const condensed = renderToStaticMarkup(<Table layout="condensed" scrollCue />)

    expect(condensed).toContain('data-ui-scroll-cue=""')
    expect(condensed).toContain('data-scroll-cue-viewport=""')
    expect(condensed).toContain('class="ui-table-wrap ui-table-wrap--condensed" data-slot="table"')
    expect(renderToStaticMarkup(<Table layout="records" scrollCue />)).toBe(
      '<div class="ui-table-wrap ui-table-wrap--records" data-slot="table"></div>'
    )
    expect(renderToStaticMarkup(<Table scrollCue="" />)).toBe('<div class="ui-table-wrap" data-slot="table"></div>')
  })
})

describe('Table scroll cue visibility', () => {
  it('shows the cue and describes the region only while the table overflows', async () => {
    await run(() => {
      root.render(
        <Table scrollCue aria-describedby="note">
          {sample}
        </Table>
      )
    })

    const cue = element('[data-scroll-cue-message]')
    const viewport = element('[data-scroll-cue-viewport]')
    const widths = { client: 320, scroll: 640 }
    const observer = ResizeObserverStub.instances[0]

    expect(cue.hidden).toBe(true)
    expect(viewport.getAttribute('aria-describedby')).toBe('note')
    expect(observer?.observed[0]).toBe(viewport)
    expect(observer?.observed[1]).toBe(element('table'))

    setWidths(viewport, widths)
    await flushFrames()
    expect(cue.hidden).toBe(false)
    expect(viewport.getAttribute('aria-describedby')).toBe(`note ${cue.id}`)

    widths.scroll = 321
    await run(() => {
      observer?.notify()
    })
    await flushFrames()
    expect(cue.hidden).toBe(true)
    expect(viewport.getAttribute('aria-describedby')).toBe('note')

    widths.client = 0
    widths.scroll = 200
    await run(() => {
      observer?.notify()
    })
    await flushFrames()
    expect(cue.hidden).toBe(true)

    await run(() => {
      root.render(<Table />)
    })
    expect(observer?.disconnected).toBe(true)
  })

  it('follows a replaced table and remeasures without a viewport resize', async () => {
    await run(() => {
      root.render(<Table scrollCue>{sample}</Table>)
    })

    const cue = element('[data-scroll-cue-message]')
    const viewport = element('[data-scroll-cue-viewport]')
    const observer = ResizeObserverStub.instances[0]
    const first = element('table')
    const widths = { client: 320, scroll: 320 }

    setWidths(viewport, widths)
    await flushFrames()
    expect(cue.hidden).toBe(true)

    // New data arrives as a wider table; the viewport itself keeps its size.
    widths.scroll = 960
    await run(() => {
      root.render(
        <Table scrollCue>
          <table key="wide">
            <tbody>
              <tr>
                <td>Invoice</td>
                <td>Due date</td>
              </tr>
            </tbody>
          </table>
        </Table>
      )
    })
    await flushFrames()

    const second = element('table')

    expect(second).not.toBe(first)
    expect(observer?.unobserved).toEqual([first])
    expect(observer?.observed).toEqual([viewport, first, second])
    expect(cue.hidden).toBe(false)
  })

  it('batches repeated resize notifications into one measurement per frame', async () => {
    await run(() => {
      root.render(<Table scrollCue>{sample}</Table>)
    })
    await flushFrames()

    const observer = ResizeObserverStub.instances[0]

    await run(() => {
      observer?.notify()
      observer?.notify()
    })
    expect(frames).toHaveLength(1)
  })
})

describe('Tables inside a DataTableView', () => {
  const rows = [{ id: '1', name: 'Ada' }]
  const render = (density: DataTableViewState['density']) =>
    run(() => {
      root.render(
        <DataTableView
          rows={rows}
          columns={[{ key: 'name', label: 'Name', value: row => row.name }]}
          getRowId={row => row.id}
          label="Clients"
          defaultState={{ density }}
        >
          {view => (
            <>
              <Table data-testid="table">{sample}</Table>
              <Table data-testid="static" stickyHeader={false} />
              <DataTable data-testid="data" columns={[{ key: 'name', header: 'Name' }]} rows={[...view.rows]} />
            </>
          )}
        </DataTableView>
      )
    })

  it('keep their headers in view unless the table opts out', async () => {
    await render('comfortable')

    expect(element('[data-testid="table"]').classList.contains('ui-table-wrap--sticky-header')).toBe(true)
    expect(element('[data-testid="table"]').getAttribute('role')).toBe('region')
    expect(element('[data-testid="data"]').classList.contains('ui-table-wrap--sticky-header')).toBe(true)
    expect(element('[data-testid="data"]').getAttribute('tabindex')).toBe('0')
    expect(element('[data-testid="static"]').classList.contains('ui-table-wrap--sticky-header')).toBe(false)
    expect(element('[data-testid="static"]').hasAttribute('role')).toBe(false)
    expect(renderToStaticMarkup(<Table />)).not.toContain('sticky-header')
  })

  it('leave tables nested in cells and details rows without the view defaults', async () => {
    const nested = () => (
      <>
        <Table data-testid="nested-table">{sample}</Table>
        <DataTable data-testid="nested-data" columns={[{ key: 'note', header: 'Note' }]} rows={[]} />
      </>
    )

    await run(() => {
      root.render(
        <DataTableView
          rows={rows}
          columns={[{ key: 'name', label: 'Name', value: row => row.name }]}
          getRowId={row => row.id}
          label="Clients"
        >
          {view => (
            <>
              <DataTable
                data-testid="data"
                columns={[{ key: 'name', header: 'Name', render: () => <Table data-testid="cell-table" /> }]}
                defaultExpandedRowIds={['1']}
                renderDetails={nested}
                rows={[...view.rows]}
              />
              <Table data-testid="table">
                <table>
                  <tbody>
                    <tr>
                      <td>
                        <Table data-testid="table-cell-table" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </Table>
            </>
          )}
        </DataTableView>
      )
    })

    expect(element('[data-testid="data"]').classList.contains('ui-table-wrap--sticky-header')).toBe(true)
    expect(element('[data-testid="table"]').classList.contains('ui-table-wrap--sticky-header')).toBe(true)

    for (const id of ['nested-table', 'nested-data', 'cell-table', 'table-cell-table']) {
      expect(element(`[data-testid="${id}"]`).classList.contains('ui-table-wrap--sticky-header')).toBe(false)
      expect(element(`[data-testid="${id}"]`).hasAttribute('role')).toBe(false)
    }

    // Outside a view, a DataTable renders its own empty row.
    expect(element('[data-testid="nested-data"] .ui-table__empty').textContent).toBe('No records')
  })

  it('inherit compact density from the view root', async () => {
    await render('comfortable')
    expect(element('section').hasAttribute('data-ui-density')).toBe(false)

    await run(() => {
      root.unmount()
      root = createRoot(container)
    })
    await render('compact')
    expect(element('section').dataset.uiDensity).toBe('compact')
    expect(element('section').dataset.density).toBe('compact')
  })
})
