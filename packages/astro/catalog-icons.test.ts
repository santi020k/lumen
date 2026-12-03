import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

/** Hand-drawn artwork and text glyphs that the icon catalog replaced. */
const handDrawn = /<(?:path|polygon|rect)\b|&(?:lsaquo|rsaquo);|[‹›−]/u

describe('catalog icons in Astro components', () => {
  it.each([
    ['Calendar', ['<Icon name="chevron-left" />', '<Icon name="chevron-right" />']],
    ['DatePicker', ["renderLumenIconSvg('calendar', { className: 'ui-date-picker__icon' })"]],
    ['Rating', ['<Icon name="star" />']],
    ['FileUpload', ["renderLumenIconSvg('upload', { className: 'ui-file-upload__icon' })"]],
    ['Cascader', ['{option.nextId && <Icon name="chevron-right" size="sm" />}']],
    [
      'HeadingAnchor',
      [
        "renderLumenIconSvg('copy', { className: 'ui-heading-anchor__icon' })",
        `<Fragment slot="copied" set:html={renderLumenIconSvg('check', { className: 'ui-heading-anchor__icon' })} />`,
        `<Fragment slot="error" set:html={renderLumenIconSvg('x', { className: 'ui-heading-anchor__icon' })} />`
      ]
    ],
    ['PageNav', ["side.direction === 'previous' ? 'arrow-left' : 'arrow-right'"]],
    ['WorldMap', ['<Icon name="minus" /></Button>', '<Icon name="plus" /></Button>']],
    [
      'ReorderableList',
      ["renderLumenIconSvg('grip-vertical')", "renderLumenIconSvg('chevron-up')", "renderLumenIconSvg('chevron-down')"]
    ],
    ['SpeedDial', ['<Icon class="ui-speed-dial__action-icon" name={action.icon} />']]
  ])('%s draws its icons from the catalog', async (component, expected) => {
    const source = await read(`./components/${component}.astro`)

    for (const snippet of expected) expect(source).toContain(snippet)

    // WorldMap draws its country geometry as paths, so only its zoom controls are checked here.
    const checked =
      component === 'WorldMap'
        ? source.slice(source.indexOf('world-map-zoom-controls'), source.indexOf('world-map-frame'))
        : source

    expect(checked).not.toMatch(handDrawn)
  })

  it('keeps the WorldMap zoom steps named while they show icons', async () => {
    const source = await read('./components/WorldMap.astro')

    expect(source).toContain('aria-label={zoomText.zoomOut}')
    expect(source).toContain('aria-label={zoomText.zoomIn}')
  })

  it('hides decorative legend glyphs from assistive technology', async () => {
    const [heatmap, calendarHeatmap, comparison] = await Promise.all([
      read('./components/Heatmap.astro'),
      read('./components/CalendarHeatmap.astro'),
      read('./internal/ComparisonChart.astro')
    ])

    expect(heatmap).toContain('<span><span aria-hidden="true">×</span> {resolvedLabels.notAvailable}</span>')
    expect(calendarHeatmap).toContain('<span><span aria-hidden="true">×</span> {text.notAvailable}</span>')
    expect(comparison).toContain(
      '<span>{paired && <>{referenceLabel} <span aria-hidden="true">→</span> </>}{title}</span>'
    )
  })

  it('mirrors directional chevrons in right-to-left layouts', async () => {
    // Rules that style a nested Icon belong to the shared icon part.
    const icon = await read('../core/styles/parts/icon.css')

    expect(icon).toMatch(/\.ui-calendar__nav \.ui-icon:dir\(rtl\) \{\s*transform: scaleX\(-1\);/u)
    expect(icon).toMatch(/\.ui-cascader__option > \.ui-icon:dir\(rtl\) \{\s*transform: scaleX\(-1\);/u)
  })
})
