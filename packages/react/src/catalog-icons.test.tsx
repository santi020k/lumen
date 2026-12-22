import { loadLumenIcon } from '@santi020k/lumen-core/icon-loader'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import {
  Calendar,
  CalendarHeatmap,
  Cascader,
  DatePicker,
  DumbbellChart,
  FileUpload,
  HeadingAnchor,
  Heatmap,
  PageNav,
  Rating,
  ReorderableList,
  SpeedDial,
  WorldMap
} from './index.js'

/** The opening tag of a catalog `<svg>` with the given catalog name and optional hook class. */
const catalogSvg = (name: string, hook?: string) =>
  `<svg aria-hidden="true" class="ui-icon__svg lucide-${name}${hook ? ` ${hook}` : ''}"`

/** A decorative `Icon` wrapper around catalog artwork. */
const iconSpan = (name: string, className = 'ui-icon') =>
  `<span aria-hidden="true" class="${className}">${catalogSvg(name)}`

describe('catalog icons in React components', () => {
  it('draws Calendar month navigation with chevrons sized by the nav button and keeps the button names', () => {
    const markup = renderToStaticMarkup(<Calendar defaultValue="2024-03-12" />)

    expect(markup).toContain(iconSpan('chevron-left'))
    expect(markup).toContain(iconSpan('chevron-right'))
    expect(markup).toContain('aria-label="Previous month"')
    expect(markup).toContain('aria-label="Next month"')
    expect(markup).not.toMatch(/[‹›]/u)
  })

  it('draws the DatePicker trigger icon from the catalog with its CSS hook', () => {
    const markup = renderToStaticMarkup(<DatePicker aria-label="Due date" defaultValue="2024-03-12" />)

    expect(markup).toContain(catalogSvg('calendar', 'ui-date-picker__icon'))
    expect(markup).not.toContain('M7 2v3M17 2v3')
  })

  it('draws Rating stars with the catalog star inside a decorative Icon', () => {
    const markup = renderToStaticMarkup(<Rating value={2} />)

    expect(markup.match(new RegExp(iconSpan('star'), 'gu'))).toHaveLength(5)
    expect(markup).not.toContain('<polygon')
  })

  it('draws the FileUpload icon from the catalog with its CSS hook', () => {
    const markup = renderToStaticMarkup(<FileUpload />)

    expect(markup).toContain(catalogSvg('upload', 'ui-file-upload__icon'))
    expect(markup).not.toContain('M12 16V4')
  })

  it('marks Cascader options that open a column with a small chevron', () => {
    const markup = renderToStaticMarkup(
      <Cascader
        options={[
          { children: [{ label: 'Bogotá', value: 'bog' }], label: 'Colombia', value: 'co' },
          { label: 'Other', value: 'other' }
        ]}
      />
    )

    expect(markup.match(new RegExp(iconSpan('chevron-right', 'ui-icon ui-icon--sm'), 'gu'))).toHaveLength(1)
    expect(markup).not.toContain('›')
  })

  it('draws the HeadingAnchor copy, copied, and error feedback from the catalog', () => {
    const markup = renderToStaticMarkup(<HeadingAnchor id="install">Install</HeadingAnchor>)

    expect(markup).toContain(catalogSvg('copy', 'ui-heading-anchor__icon'))
    expect(markup).toContain(catalogSvg('check', 'ui-heading-anchor__icon'))
    expect(markup).toContain(catalogSvg('x', 'ui-heading-anchor__icon'))
    expect(markup).toContain('aria-label="Copy link to section: Install"')
  })

  it('draws PageNav arrows from the catalog with their CSS hook', () => {
    const markup = renderToStaticMarkup(
      <PageNav next={{ href: '/b', title: 'B' }} previous={{ href: '/a', title: 'A' }} />
    )

    expect(markup).toContain(catalogSvg('arrow-left', 'ui-page-nav__icon'))
    expect(markup).toContain(catalogSvg('arrow-right', 'ui-page-nav__icon'))
  })

  it('draws WorldMap zoom steps as icons and keeps their accessible names', () => {
    const markup = renderToStaticMarkup(<WorldMap countries={[]} label="Offices" />)

    expect(markup).toMatch(
      /aria-label="Zoom out"[^>]*><span class="ui-button__content"><span aria-hidden="true" class="ui-icon"><svg aria-hidden="true" class="ui-icon__svg lucide-minus"/u
    )
    expect(markup).toMatch(
      /aria-label="Zoom in"[^>]*><span class="ui-button__content"><span aria-hidden="true" class="ui-icon"><svg aria-hidden="true" class="ui-icon__svg lucide-plus"/u
    )
    expect(markup).not.toMatch(/>[−+]</u)
  })

  it('draws ReorderableList grips and move buttons from the catalog', () => {
    const markup = renderToStaticMarkup(
      <ReorderableList
        defaultItems={[
          { id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' }
        ]}
        label="Order"
        moveButtons
      />
    )

    expect(markup.match(/lucide-grip-vertical/gu)).toHaveLength(2)
    expect(markup.match(/lucide-chevron-up/gu)).toHaveLength(2)
    expect(markup.match(/lucide-chevron-down/gu)).toHaveLength(2)
    expect(markup).toContain(`${catalogSvg('grip-vertical')} fill="none" focusable="false"`)
  })

  it('hides the multiplication sign in missing-data legend keys from assistive technology', () => {
    const heatmap = renderToStaticMarkup(
      <Heatmap
        data={[
          { value: 3, x: 'Mon', y: 'AM' },
          { value: null, x: 'Tue', y: 'AM' }
        ]}
      />
    )

    const calendar = renderToStaticMarkup(
      <CalendarHeatmap data={[{ date: '2024-01-02', value: 3 }]} endDate="2024-01-07" startDate="2024-01-01" />
    )

    for (const markup of [heatmap, calendar]) {
      expect(markup.replaceAll('<!-- -->', '')).toContain(
        '<span><span aria-hidden="true">×</span> Not available</span>'
      )
    }
  })

  it('hides the arrow between the reference and value labels of a paired comparison legend', () => {
    const markup = renderToStaticMarkup(
      <DumbbellChart data={[{ id: 'a', label: 'A', reference: 10, value: 20 }]} valueLabel="After" />
    )

    expect(markup.replaceAll('<!-- -->', '')).toContain(
      '<div class="ui-comparison-chart__legend"><span>Category</span><span>Before <span aria-hidden="true">→</span> After</span></div>'
    )
  })

  it('draws SpeedDial action icons through the public Icon', async () => {
    // A named icon loads on demand, so a static render draws it only once it has loaded.
    await loadLumenIcon('pencil')

    const markup = renderToStaticMarkup(<SpeedDial actions={[{ icon: 'pencil', label: 'Edit' }, { label: 'Share' }]} />)

    expect(markup).toContain(iconSpan('pencil', 'ui-icon ui-speed-dial__action-icon'))
    expect(markup.match(/ui-speed-dial__action-icon/gu)).toHaveLength(1)
  })
})
