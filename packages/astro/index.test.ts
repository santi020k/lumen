import { readdir, readFile } from 'node:fs/promises'

import { lumenComponentNames } from '@santi020k/lumen-core'
import { describe, expect, test as it } from 'vitest'

import { normalizeAstroActionErrors } from './forms.js'

/* cspell:ignore datatable */

const packageRoot = new URL('.', import.meta.url)
const sharedStylesUrl = new URL('../lumen/styles.css', packageRoot)

// Existing source-contract checks follow the implementation across module boundaries.
const runtimeSource = (async (): Promise<string> => {
  const directory = new URL('./runtime/features/', packageRoot)
  const features = (await readdir(directory)).filter(name => name.endsWith('.ts')).sort()
  const files = [
    new URL('./runtime/UIPrimitives.astro', packageRoot),
    new URL('./runtime/features.ts', packageRoot),
    new URL('./runtime/loader.ts', packageRoot),
    ...features.map(name => new URL(name, directory))
  ]

  return (await Promise.all(files.map(file => readFile(file, 'utf8')))).join('\n')
})()
const readRuntimeSource = (): Promise<string> => runtimeSource
// Biome wraps and indents the stylesheet, so CSS assertions compare whitespace-collapsed text.
const collapseWhitespace = (text: string): string => text.replaceAll(/\s+/gu, ' ')

describe('@santi020k/lumen-astro package surface', () => {
  it('ships one Astro component file per shared component name', async () => {
    await expect(
      Promise.all(
        lumenComponentNames.map(componentName =>
          readFile(new URL(`./components/${componentName}.astro`, packageRoot), 'utf8')
        )
      )
    ).resolves.toHaveLength(lumenComponentNames.length)
  })

  it('renders Breadcrumb items through the shared resolver while keeping the slot API', async () => {
    const component = await readFile(new URL('./components/Breadcrumb.astro', packageRoot), 'utf8')

    expect(component).toContain('resolveLumenBreadcrumbItems(items)')
    expect(component).toContain('{item.current && <span aria-current="page">{item.label}</span>}')
    expect(component).toContain('{!item.current && item.href && <a href={item.href}>{item.label}</a>}')
    expect(component).toContain('{!resolvedItems && <slot />}')
    expect(component).toContain('{resolvedItems && resolvedItems.length > 0 && (')
    expect(component).toContain("'aria-label': ariaLabel = 'Breadcrumb'")
  })

  it('keeps segment masks off liquid progress and respects reduced motion for width changes', async () => {
    const styles = await readFile(sharedStylesUrl, 'utf8')

    expect(styles).toContain(
      '.ui-progress[data-ui-segmented="true"]:where(:not([data-ui-liquid])) > .ui-progress__track'
    )
    expect(styles).toContain('clamp(1, var(--ui-progress-segments, 8), 24)')
    expect(styles).toContain(
      '@media (prefers-reduced-motion: no-preference) {\n    .ui-progress:not([data-ui-liquid], [data-ui-motion="reduce"], [data-ui-motion="reduce"] *) .ui-progress__bar'
    )
    expect(styles).toContain('.ui-avatar[data-ui-rounded="true"]')
  })

  it('resets generic table rules inside the calendar grid before its state styles', async () => {
    const styles = await readFile(sharedStylesUrl, 'utf8')
    const reset = styles.indexOf('.ui-calendar__grid :is(thead, tbody, tr, th, td) {')

    expect(reset).toBeGreaterThan(-1)
    expect(styles.indexOf('.ui-calendar__grid tr:is(:hover, :nth-child(odd), :nth-child(even)) {')).toBeGreaterThan(
      reset
    )
    expect(styles.indexOf('.ui-calendar td[aria-selected="true"] {')).toBeGreaterThan(reset)
    expect(styles.slice(reset, styles.indexOf('}', reset))).toContain('text-align: center;')
  })

  it('colors Stat value and icon parts through AA-checked tone properties', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/Stat.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain("tone = 'default'")
    expect(component).toContain('getLumenStatToneClassName(tone)')
    expect(styles).toContain('color: var(--ui-stat-tone-color, hsl(var(--ink)));')
    expect(styles).toContain('color: var(--ui-stat-tone-color, hsl(var(--brand)));')

    for (const tone of ['success', 'warning', 'danger']) {
      expect(collapseWhitespace(styles)).toContain(
        `.ui-stat--tone-${tone} { --ui-stat-tone-color: color-mix(in srgb, hsl(var(--${tone})) 55%, hsl(var(--ink))); }`
      )
    }
  })

  it('exposes ScrollProgress tones and a public bar color property', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/ScrollProgress.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain("tone = 'brand'")
    expect(component).toContain('getLumenScrollProgressToneClassName(tone)')
    // The color hook drives the solid color and replaces the theme's gradient fill layer.
    expect(styles).toContain('background-color: var(--ui-scroll-progress-color, hsl(var(--brand-solid)));')
    expect(styles).toContain(
      'background-image: var(--ui-scroll-progress-color, var(--_ui-brand-fill-off, var(--ui-brand-fill, none)));'
    )

    for (const tone of ['accent', 'success', 'warning', 'danger', 'ink']) {
      expect(collapseWhitespace(styles)).toContain(
        `.ui-scroll-progress--${tone} { --ui-scroll-progress-color: hsl(var(--${tone})); }`
      )
    }
  })

  it('ships an accessible ErrorState recovery surface', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/ErrorState.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('data-ui-error-state')
    expect(component).toContain("announce === 'assertive'")
    expect(component).toContain('slot name="actions"')
    expect(component).toContain("referenceLabel = 'Reference'")
    expect(styles).toContain('.ui-error-state--offline')
    expect(styles).toContain('.ui-error-state--not-found')
    expect(styles).toContain('[data-slot="error-state-icon"]')
    expect(styles).toContain('.ui-error-state--page')
    expect(component).toContain('resolveLumenErrorStateCopy')
    expect(component).toContain('<ButtonLink href={copy.home.href}>{copy.home.label}</ButtonLink>')
    expect(styles).toContain('[data-slot="error-state-actions"]')
  })

  it('mirrors the select chevron from inherited direction attributes', async () => {
    const styles = await readFile(sharedStylesUrl, 'utf8')
    const readBlock = (selector: string): string => {
      // Rules inside @layer are indented, so match the selector line by its trimmed text.
      let start = -1
      let offset = 0

      for (const line of styles.split('\n')) {
        if (line.trim() === `${selector} {`) {
          start = offset
          break
        }

        offset += line.length + 1
      }

      expect(start).toBeGreaterThanOrEqual(0)

      return styles.slice(start, styles.indexOf('}', start))
    }
    const readValue = (block: string, property: string): string => {
      const declaration = block.slice(block.indexOf(`${property}:`) + property.length + 1)

      return declaration.slice(0, declaration.indexOf(';')).trim()
    }
    const readInsets = (positions: string): string[] =>
      positions
        .split(/,\s*(?![^(]*\))/u)
        .map(value => value.replace('calc(100% - ', '').replace(') 50%', '').replace(' 50%', ''))
    const selectPosition = readValue(readBlock('.ui-select'), 'background-position')
    const fallback = 'var(--_ui-select-chevron, '
    const ltrDefault = selectPosition.slice(fallback.length, -1)
    const rtlPosition = readValue(readBlock('[dir="rtl"]'), '--_ui-select-chevron')
    const ltrPosition = readValue(readBlock('[dir="ltr"]'), '--_ui-select-chevron')

    expect(styles).toContain('padding-inline-end: 2.4rem;')
    expect(selectPosition.startsWith(fallback)).toBe(true)
    expect(readInsets(ltrDefault)).toEqual(['1.1rem', '0.75rem'])
    // Nested LTR regions must restore the default after an RTL ancestor.
    expect(ltrPosition).toBe(ltrDefault)
    expect(readInsets(rtlPosition)).toEqual(['0.75rem', '1.1rem'])
    // Consumer pipelines may compile :dir() into :lang() selectors, which ignore explicit dir attributes.
    expect(styles).not.toContain('.ui-select:dir(')
  })

  it('documents every component export from the package index', async () => {
    const index = await readFile(new URL('./index.ts', packageRoot), 'utf8')

    for (const componentName of lumenComponentNames) {
      expect(index).toContain(`export { default as ${componentName} }`)
      expect(index).toContain(`./components/${componentName}.astro`)
    }
  })

  it('exports discoverable dropdown menu compound parts', async () => {
    const [content, index, item, runtime, separator, trigger, styles] = await Promise.all([
      readFile(new URL('./components/DropdownMenuContent.astro', packageRoot), 'utf8'),
      readFile(new URL('./index.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/DropdownMenuItem.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(new URL('./components/DropdownMenuSeparator.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/DropdownMenuTrigger.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    for (const name of ['DropdownMenuContent', 'DropdownMenuItem', 'DropdownMenuSeparator', 'DropdownMenuTrigger'])
      expect(index).toContain(`export { default as ${name} }`)

    expect(trigger).toContain('data-ui-trigger')
    expect(content).toContain("role = 'menu'")
    expect(item).toContain('role="menuitem"')
    expect(item).toContain('aria-disabled')
    expect(separator).toContain('role="separator"')
    expect(runtime).toContain("root.hasAttribute('data-ui-dropdown-menu')")
    expect(runtime).toContain('event.target instanceof Element')
    expect(styles).toContain('.ui-menu__item-status')
    expect(styles).toContain('.ui-menu__separator')
  })

  it('exports discoverable popover, tabs, and tooltip compound parts', async () => {
    const [index, popoverPanel, popoverTrigger, tabsList, tabsPanel, tabsTrigger, tooltipContent] = await Promise.all([
      readFile(new URL('./index.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/PopoverPanel.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/PopoverTrigger.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/TabsList.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/TabsPanel.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/TabsTrigger.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/TooltipContent.astro', packageRoot), 'utf8')
    ])

    for (const name of ['PopoverPanel', 'PopoverTrigger', 'TabsList', 'TabsPanel', 'TabsTrigger', 'TooltipContent'])
      expect(index).toContain(`export { default as ${name} }`)

    expect(index).toContain('LumenTabsChangeDetail')
    expect(index).toContain('LumenTabsChangeEvent')

    expect(popoverTrigger).toContain('data-ui-trigger')
    expect(popoverPanel).toContain("['ui-popover__panel']")
    expect(tabsList).toContain('role="tablist"')
    expect(tabsTrigger).toContain('role="tab"')
    expect(tabsTrigger).toContain('data-value={value}')
    expect(tabsPanel).toContain('role="tabpanel"')
    expect(tabsPanel).toContain('data-value={value}')
    expect(tooltipContent).toContain('role="tooltip"')
  })

  it('uses the public runtime and CSS files referenced by package exports', async () => {
    const packageJson = JSON.parse(await readFile(new URL('./package.json', packageRoot), 'utf8')) as {
      exports: Record<string, string | { import?: string }>
    }

    expect(packageJson.exports['./runtime']).toBe('./runtime/UIPrimitives.astro')
    expect(packageJson.exports['./styles.css']).toBe('./styles/lumen.css')

    await expect(readRuntimeSource()).resolves.toContain('<script>')
    await expect(readFile(new URL('./styles/lumen.css', packageRoot), 'utf8')).resolves.toContain(
      '@import "@santi020k/lumen-core/styles.css"'
    )
    await expect(readFile(sharedStylesUrl, 'utf8')).resolves.toContain('.ui-button')
  })

  it('bases scatter empty state on projected geometry', async () => {
    const scatter = await readFile(new URL('./components/ScatterChart.astro', packageRoot), 'utf8')

    expect(scatter).toContain('const hasData = geometry.points.length > 0')
    expect(scatter).toContain('formatLumenChartSummary(projectedSeries, formatY, resolvedLabels)')
    expect(scatter).toContain('data: geometry.points.filter(point => point.seriesId === item.id)')
    expect(scatter).toContain('filter(item => item.data.length > 0)')
    expect(scatter).not.toContain('hasLumenChartData')
  })

  it('bases range summaries on available chart geometry', async () => {
    const range = await readFile(new URL('./components/RangeChart.astro', packageRoot), 'utf8')

    expect(range).toContain('resolvedLabels.formatRangeSummary(geometry.points.length)')
    expect(range).not.toContain('data.filter(item => item.low !== null')
  })

  it('exposes each scaled plot viewBox width so chart labels keep a steady rendered size', async () => {
    const sources = await Promise.all(
      [
        ['components/BarChart.astro', 'geometry.width'],
        ['components/ComboChart.astro', 'width'],
        ['components/Heatmap.astro', 'geometry.width'],
        ['components/LineChart.astro', 'width'],
        ['components/RangeChart.astro', 'width'],
        ['components/ScatterChart.astro', 'geometry.width'],
        ['internal/IntervalChart.astro', 'model.width']
      ].map(async ([path, width]) => ({
        source: await readFile(new URL(`./${path}`, packageRoot), 'utf8'),
        width
      }))
    )

    for (const { source, width } of sources) {
      expect(source).toContain(`style={\`--ui-chart-viewbox-width: \${${width}}\`}`)
      expect(source).toContain(`viewBox={\`0 0 \${${width}} `)
    }
  })

  it('keeps chart disclosures within finite rendered value domains', async () => {
    const [bars, combo, line, scatter] = await Promise.all([
      readFile(new URL('./components/BarChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/ComboChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/LineChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/ScatterChart.astro', packageRoot), 'utf8')
    ])

    expect(bars).toContain('value === null || !Number.isFinite(value) ? resolvedLabels.notAvailable')

    for (const chart of [combo, line]) {
      expect(chart).toContain('datum?.y === undefined || datum.y === null || !Number.isFinite(datum.y)')
    }

    expect(scatter).toContain('point.size === undefined || point.size === null || !Number.isFinite(point.size)')
  })

  it('aligns pie summaries and phone defaults with rendered options', async () => {
    const [phoneController, phoneInput, pie, runtime] = await Promise.all([
      readFile(new URL('./runtime/controllers/phone-input.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/PhoneInput.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/PieChart.astro', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(pie).toContain('data: series.data.filter(datum => datum.y !== null')
    expect(pie).toContain('formatLumenChartSummary([renderedSeries]')
    expect(phoneInput).toMatch(/\) \?\?\s+metadataCountries\[0\] \?\?\s+getLumenPhoneCountry/u)
    expect(phoneInput).toContain('const detectedCountryIsAllowed = metadataCountries.some')
    expect(phoneInput).toContain('if (detectedCountryIsAllowed) return detectedValue')
    expect(phoneController).toContain('const detectedCountryIsAllowed = Array.from(countrySelect.options)')
    expect(phoneController).toMatch(/detectedCountryIsAllowed\s+\?/u)
    expect(phoneController).toMatch(/detectedPhoneNumber\.nationalNumber\.startsWith\('\+'\)\s+\?/u)
    expect(phoneController).toContain('detectedPhoneNumber.nationalNumber.slice(1)')
    expect(runtime).toContain("import('./controllers/phone-input.js')")
    expect(runtime).not.toContain('resolveLumenPhoneNumber')
  })

  it('loads dialog behavior only when an overlay contract is present', async () => {
    const [dialogController, runtime] = await Promise.all([
      readFile(new URL('./runtime/controllers/dialogs.ts', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(runtime).toContain("import('./controllers/dialogs.js')")
    expect(runtime).not.toContain('const initDialogs =')
    expect(dialogController).toContain('export const initDialogControllers = (scope: ParentNode): void =>')
    expect(dialogController).toContain('dialog.showModal()')
    expect(dialogController).toContain('trigger.focus({ preventScroll: true })')
    expect(dialogController).toContain("dialog.hasAttribute('data-ui-alert-dialog')")
  })

  it('loads document navigation only when its selectors are present', async () => {
    const [documentNavigationController, runtime] = await Promise.all([
      readFile(new URL('./runtime/controllers/document-navigation.ts', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(runtime).toContain("import('./controllers/document-navigation.js')")
    expect(runtime).not.toContain('const initAnchors =')
    expect(runtime).not.toContain('const initScrollProgress =')
    expect(documentNavigationController).toContain(
      'export const initDocumentNavigationControllers = (scope: ParentNode): void =>'
    )
    expect(documentNavigationController).toContain("'[data-ui-anchor]'")
    expect(documentNavigationController).toContain("'[data-ui-scroll-progress]'")
  })

  it('normalizes Astro Action field errors for fields and summaries', () => {
    expect(
      normalizeAstroActionErrors(
        {
          fields: {
            email: ['Enter a valid email address'],
            role: 'Choose a role'
          }
        },
        {
          email: 'profile-email',
          role: 'profile-role'
        }
      )
    ).toEqual({
      fields: [
        {
          controlId: 'profile-email',
          message: 'Enter a valid email address',
          name: 'email'
        },
        {
          controlId: 'profile-role',
          message: 'Choose a role',
          name: 'role'
        }
      ],
      form: []
    })
  })

  it('keeps native form-control size separate from visual size', async () => {
    const [input, nativeSelect] = await Promise.all([
      readFile(new URL('./components/Input.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/NativeSelect.astro', packageRoot), 'utf8')
    ])

    for (const component of [input, nativeSelect]) {
      expect(component).toContain('visualSize?: LumenControlVisualSize')
      expect(component).toContain("const resolvedVisualSize = visualSize ?? 'default'")
      expect(component).toContain('size={size}')
      expect(component).not.toContain('legacyVisualSize')
    }
  })

  it('keeps ButtonLink hover motion aligned with Button without client-side magnetic behavior', async () => {
    const buttonLink = await readFile(new URL('./components/ButtonLink.astro', packageRoot), 'utf8')

    expect(buttonLink).toContain("'ui-button ui-button--primary'")
    expect(buttonLink).not.toContain('data-magnetic')
    expect(buttonLink).not.toContain('mousemove')
    expect(buttonLink).not.toContain('<script>')
  })

  it('normalizes the ButtonLink variant so an unknown value keeps the default button styling', async () => {
    const buttonLink = await readFile(new URL('./components/ButtonLink.astro', packageRoot), 'utf8')

    expect(buttonLink).toContain("variant: variantProp = 'primary'")
    expect(buttonLink).toContain('const variant = normalizeLumenButtonLinkVariant(variantProp)')
  })

  it('offers the Button outline style and takes its height from the shared Button token', async () => {
    const buttonLink = await readFile(new URL('./components/ButtonLink.astro', packageRoot), 'utf8')

    expect(buttonLink).toContain("variant === 'outline' && 'ui-button ui-button--outline'")
    expect(buttonLink).not.toContain('min-h-11')
  })

  it('ships glass styles for overlay and structural surfaces', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css).toContain('.ui-dialog--glass')
    expect(css).toContain('.ui-dialog--fullscreen')
    expect(css).toMatch(/@media \(max-width: 40rem\)\s*\{\s*\.ui-dialog--responsive\s*\{[^}]*inset: auto 0 0/)
    expect(css).toMatch(/\.ui-theme-toggle[^}]*:focus-visible|:where\([^)]*\.ui-theme-toggle[^)]*\):focus-visible/)
    expect(css).toContain('.ui-alert--glass')
    expect(css).toContain('.ui-table-wrap--glass')
    expect(css).toContain('.ui-date-picker-field--glass .ui-date-picker__popover')
    expect(css).toContain('.ui-select-field--glass .ui-select__list')
    expect(css).toContain('@supports not ((backdrop-filter: blur(1px))')
  })

  it('ships the pill shell and count affix styles', async () => {
    const [component, css] = await Promise.all([
      readFile(new URL('./components/Pill.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain("variant?: 'brand' | 'neutral' | 'outline'")
    expect(component).toContain("variant = 'neutral'")
    expect(component).toContain('data-variant={variant}')
    expect(css).toMatch(/\.ui-pill\s*\{/)
    expect(css).toContain('.ui-pill--brand')
    expect(css).toContain('.ui-pill--outline')
    expect(css).toMatch(/\.ui-pill__count\s*\{/)
    expect(css).toContain('border-inline-start: var(--ui-border-width, 1px) solid hsl(var(--line))')
    expect(css).toContain('color: hsl(var(--ink-muted))')
  })

  it('ships hierarchical anchors and document scroll progress', async () => {
    const [anchor, documentNavigationController, scrollProgress, css] = await Promise.all([
      readFile(new URL('./components/Anchor.astro', packageRoot), 'utf8'),
      readFile(new URL('./runtime/controllers/document-navigation.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/ScrollProgress.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(anchor).toContain('depth?: AnchorDepth')
    expect(anchor).toContain('data-depth={item.depth}')
    expect(scrollProgress).toContain('data-ui-scroll-progress')
    expect(scrollProgress).toContain('role="progressbar"')
    expect(scrollProgress).toContain('data-ui-scroll-progress-target={targetId}')
    expect(documentNavigationController).toContain("root.setAttribute('aria-valuenow'")
    expect(css).toContain('.ui-scroll-progress')
    expect(css).toContain('.ui-scroll-progress--bottom')
    expect(css).toContain('.ui-anchor a[data-depth="3"]')
    expect(css).toContain('border-inline-start-color: hsl(var(--brand))')
  })

  it('keeps step connectors on the leading edge in both vertical layouts', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css.match(/inset-inline-start: calc\(var\(--ui-stepper-marker-size\) \/ 2 - 1px\)/gu)).toHaveLength(2)
    expect(css).toContain('.ui-stepper__title:not([data-ui-motion="reduce"], [data-ui-motion="reduce"] *)')
  })

  it.each([
    '.ui-stepper__step[data-state="complete"] .ui-stepper__marker',
    '.ui-reorderable-list__handle[aria-pressed="true"]'
  ])('pairs the on-brand foreground with a solid fill on %s', async selector => {
    const css = await readFile(sharedStylesUrl, 'utf8')
    const rule = css.split(`${selector} {`)[1]?.split('}')[0]

    expect(rule).toContain('background: hsl(var(--brand-solid))')
    expect(rule).toContain('color: hsl(var(--on-brand))')
  })

  it.each(['cascader', 'mentions', 'tree-select'])('applies density and text direction to %s options', async name => {
    const css = await readFile(sharedStylesUrl, 'utf8')
    const rule = css.split(`.ui-${name}__option {`)[1]?.split('}')[0]

    expect(rule).toContain('padding: var(--ui-density-menu-padding,')
    expect(rule).toContain('min-height: var(--ui-density-target-min,')
    expect(rule).toContain('text-align: start')
  })

  it('indents tree options from the leading edge', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')
    const rule = css.split('.ui-tree-select__option {')[1]?.split('}')[0]

    expect(rule).toContain('padding-inline-start:')
  })

  it('ships dynamic progress, semantic items, and arbitrary text copy', async () => {
    const [copyButton, item, progress, progressController, runtime] = await Promise.all([
      readFile(new URL('./components/CopyButton.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Item.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Progress.astro', packageRoot), 'utf8'),
      readFile(new URL('./runtime/controllers/progress.ts', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(copyButton).toContain('data-ui-copy-button')
    expect(copyButton).toContain('data-copy-target={target}')
    expect(copyButton).toContain("variant = 'outline'")
    expect(copyButton).toContain('data-slot="copy-idle"')
    expect(copyButton).toContain('data-slot="copy-copied"')
    expect(copyButton).toContain('data-slot="copy-error"')
    expect(item).toContain("as: Tag = 'div'")
    expect(item).toContain('data-slot="item"')
    expect(progress).toContain('data-slot="progress-indicator"')
    expect(progressController).toContain("root.addEventListener('ui:progress-change'")
    expect(runtime).toContain('initProgress(scope)')
    expect(runtime).toContain("new CustomEvent('ui:copy-success'")
    expect(runtime).toContain("new CustomEvent('ui:copy-error'")
    expect(runtime).toContain("setCopyButtonState('copied')")
  })

  it('aligns image and fallback avatars consistently in inline groups', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css).toMatch(/\.ui-avatar\s*\{[^}]*vertical-align: middle;/s)
  })

  it('gives breadcrumb links, separators, and the current page distinct states', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css).toMatch(/\.ui-breadcrumb li \+ li::before\s*\{/)
    expect(css).toMatch(/\.ui-breadcrumb a:hover\s*\{[^}]*hsl\(var\(--brand\)\)/s)
    expect(css).toMatch(/\.ui-breadcrumb a:focus-visible\s*\{[^}]*outline:/s)
    expect(css).toMatch(/\.ui-breadcrumb \[aria-current="page"\]\s*\{[^}]*hsl\(var\(--ink\)\)/s)
  })

  it('keeps icons from collapsing inside input groups', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css).toContain('.ui-input-group > :where(span, strong):not(.ui-icon, .ui-phone-input__picker)')
    expect(css).toMatch(/\.ui-input-group > \.ui-icon\s*\{[^}]*margin-inline-start: 0\.75rem;/s)
  })

  it('supports semantic roots and visual variants for Stat', async () => {
    const stat = await readFile(new URL('./components/Stat.astro', packageRoot), 'utf8')
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(stat).toContain("as?: 'article' | 'div' | 'section'")
    expect(stat).toContain("variant?: 'accent' | 'bare' | 'default' | 'glass'")
    expect(stat).toContain("as: Tag = 'div'")
    expect(stat).toContain("variant = 'default'")
    expect(stat).toContain('<Tag')
    expect(stat).toContain('data-variant={variant}')
    expect(stat).toContain('</Tag>')

    // Live dot words use transparent text fill. Check the Stat rules across all layers.
    const statStyles = css
      .split('}')
      .filter(rule => rule.includes('.ui-stat'))
      .join('}')

    expect(statStyles).toContain('.ui-stat--accent')
    expect(statStyles).toContain('.ui-stat--glass')
    expect(css).not.toContain('.ui-stat--accent::before')
    expect(css).not.toContain('.ui-stat--accent::after')
    expect(statStyles).not.toContain('-webkit-text-fill-color')
  })

  it('ships stable compound Card and Stat parts across the public surface', async () => {
    const [index, card, stat, cardTitle, statTrend, css] = await Promise.all([
      readFile(new URL('./index.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/Card.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Stat.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/CardTitle.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/StatTrend.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    for (const component of [
      'CardContent',
      'CardDescription',
      'CardFooter',
      'CardHeader',
      'CardTitle',
      'StatDescription',
      'StatIcon',
      'StatLabel',
      'StatTrend',
      'StatValue'
    ]) {
      expect(index).toContain(`export { default as ${component} }`)
    }

    expect(card).toContain('data-slot="card"')
    expect(stat).toContain('data-slot="stat"')
    expect(stat).toContain("'bare'")
    expect(cardTitle).toContain('data-slot="card-title"')
    expect(statTrend).toContain('data-slot="stat-trend"')
    expect(css).toContain('--ui-card-padding')
    expect(css).toContain('.ui-card__header')
    expect(css).toContain('.ui-stat--bare')
    expect(css).toContain('.ui-stat-trend--success')
  })

  it('styles native meter tracks and values with shared color tokens', async () => {
    const css = await readFile(sharedStylesUrl, 'utf8')

    expect(css).toMatch(/\.ui-meter\s*\{[^}]*appearance: none/s)
    expect(css).toMatch(/\.ui-meter::-webkit-meter-bar\s*\{[^}]*hsl\(var\(--surface-strong\)\)/s)
    expect(css).toMatch(/\.ui-meter::-webkit-meter-optimum-value\s*\{[^}]*hsl\(var\(--brand\)\)/s)
    expect(css).toMatch(/\.ui-meter::-moz-meter-bar\s*\{[^}]*hsl\(var\(--brand\)\)/s)
    expect(css).not.toMatch(/\.ui-meter(?:\s|::)[^{]*\{[^}]*var\(--ui-(?:brand|surface-strong)\)/s)
  })

  it('ships the code primitive markup and standalone styles', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/Code.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('code?: string')
    expect(component).toContain('renderLumenCodeHtml')
    expect(component).toContain("variant = 'inline'")
    expect(component).toContain('wrap = false')
    expect(component).toContain("wrap && 'ui-code--wrap'")
    expect(component).toContain('data-ui-code-copy')
    expect(component).toContain('Copy code to clipboard')
    expect(styles).toContain('.ui-code--inline')
    expect(styles).toContain('.ui-code--block')
    expect(styles).toContain('.ui-code--wrap')
    expect(styles).toContain('.ui-code__copy')
  })

  it('composes accessible code tabs with shared persistence and code controls', async () => {
    const [component, index, styles] = await Promise.all([
      readFile(new URL('./components/CodeTabs.astro', packageRoot), 'utf8'),
      readFile(new URL('./index.ts', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('items: readonly CodeTabItem[]')
    expect(component).toContain('role="tablist"')
    expect(component).toContain('role="tab"')
    expect(component).toContain('role="tabpanel"')
    expect(component).toContain('storageKey === undefined ? {} : { storageKey }')
    expect(component).toContain('<Code')
    expect(index).toContain("export { default as CodeTabs } from './components/CodeTabs.astro'")
    expect(styles).toContain('.ui-code-tabs')
    expect(styles).toContain('.ui-code-tabs__tab[aria-selected="true"]')
    const selectedTabRule = new RegExp(
      [
        String.raw`\.ui-code-tabs \.ui-code-tabs__tab\[aria-selected="true"\]\s*\{`,
        String.raw`[^}]*background: hsl\(var\(--brand-soft\)\);`,
        String.raw`[^}]*color: hsl\(var\(--brand\)\);`
      ].join(''),
      's'
    )

    expect(styles).toMatch(selectedTabRule)
    expect(styles).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('can render initially hidden code tabs as plain text through the highlighted slot', async () => {
    const [code, tabs] = await Promise.all([
      readFile(new URL('./components/Code.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/CodeTabs.astro', packageRoot), 'utf8')
    ])

    expect(code).toContain("variant === 'block' && !highlighted && hasCode ? renderLumenCodeHtml")
    expect(tabs).toContain('highlightInactive = true')
    expect(tabs).toContain(
      '!highlightInactive && item.value !== selectedValue ? normalizeLumenCode(item.code) : undefined'
    )
    expect(tabs).toContain('code={recoveryLabel === undefined ? plainCode : item.code}')
    expect(tabs).toContain('<code data-code-plain>{plainCode}</code>')
    expect(tabs).not.toContain('set:html')
  })

  it('styles native accordion disclosure affordances', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/Accordion.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain("type AccordionVariant = 'default' | 'flush'")
    expect(component).toContain("variant === 'flush' && 'ui-accordion--flush'")
    expect(component).toContain('data-variant={variant}')
    expect(styles).toContain('.ui-accordion summary::after')
    expect(styles).toContain('.ui-accordion details[open] > summary::after')
    expect(styles).toContain('.ui-accordion summary:focus-visible')
    expect(styles).toContain('.ui-accordion--flush details')
    expect(styles).toContain('.ui-accordion--flush details[open] > summary::before')
    expect(styles).toContain('.ui-collapsible[open]')
  })

  it('maps Accordion and Collapsible icons and the hairline variant to shared classes', async () => {
    const [accordion, collapsible, styles] = await Promise.all([
      readFile(new URL('./components/Accordion.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Collapsible.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(accordion).toContain("type AccordionVariant = 'default' | 'flush' | 'hairline'")
    expect(accordion).toContain("type AccordionIcon = 'chevron' | 'none' | 'plus'")
    expect(accordion).toContain("icon = 'chevron'")
    expect(accordion).toContain("variant === 'hairline' && 'ui-accordion--hairline'")
    expect(accordion).toContain("icon === 'plus' && 'ui-accordion--icon-plus'")
    expect(accordion).toContain("icon === 'none' && 'ui-accordion--icon-none'")
    expect(collapsible).toContain("type CollapsibleIcon = 'chevron' | 'none' | 'plus'")
    expect(collapsible).toContain(`icon !== undefined && \`ui-collapsible--icon-\${icon}\``)

    for (const selector of [
      '.ui-accordion--icon-plus,\n.ui-collapsible--icon-plus {',
      '.ui-accordion--icon-none,\n.ui-collapsible--icon-none {',
      '.ui-collapsible--icon-chevron,\n.ui-collapsible--icon-none {',
      '.ui-accordion--hairline {',
      '.ui-accordion--hairline details {',
      '.ui-accordion--hairline summary {'
    ])
      expect(collapseWhitespace(styles)).toContain(collapseWhitespace(selector))

    // The custom property names are plain [-a-z] identifiers, so they are safe inside the pattern.
    for (const property of [
      '--ui-disclosure-icon-size',
      '--ui-disclosure-icon-stroke',
      '--ui-disclosure-icon-color',
      '--ui-disclosure-icon-color-hover',
      '--ui-disclosure-icon-color-open',
      '--ui-disclosure-indicator-display',
      '--ui-disclosure-indicator-size',
      '--ui-disclosure-indicator-radius',
      '--ui-disclosure-indicator-background',
      '--ui-disclosure-indicator-background-open',
      '--ui-disclosure-indicator-border-width',
      '--ui-disclosure-indicator-border-color',
      '--ui-disclosure-indicator-border-color-open',
      '--ui-disclosure-padding-block'
    ])
      expect(styles).toMatch(new RegExp(String.raw`var\(\s*${property},`, 'u'))
  })

  it('builds Watermark labels as repeatable masked text tiles', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/Watermark.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('encodeURIComponent(watermarkSvg)')
    expect(component).toContain('font-family="Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"')
    expect(component).not.toContain('Montserrat')
    expect(component).toContain('--ui-watermark-image')
    expect(styles).toContain('mask-image: var(--ui-watermark-image)')
    expect(styles).toContain('mask-repeat: repeat')
  })

  it('wraps arbitrary inline SVG logos with shared animation styles', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/AnimatedLogo.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain("HTMLAttributes<'span'>")
    expect(component).toContain("animation?: 'reveal' | 'sequence'")
    expect(component).toContain('data-ui-animated-logo')
    expect(component).toContain('<slot />')
    expect(component).not.toContain('Santi020k')
    expect(styles).toContain('.ui-animated-logo > svg')
    expect(styles).toContain('--ui-animated-logo-duration')
    expect(styles).toContain('@keyframes ui-animated-logo-reveal')
    expect(styles).toContain('[data-ui-logo-draw]')
  })

  it('ships AnimatedPortrait structure and motion as standalone styles', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/AnimatedPortrait.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('ui-animated-portrait__orbit--outer')
    expect(component).toContain('ui-animated-portrait__badge--location')
    expect(component).toContain('ui-animated-portrait__badge--experience')
    expect(component).not.toContain('border-image:')
    expect(styles).toContain('.ui-animated-portrait__badge')
    expect(styles).toContain('backdrop-filter: blur(10px)')
    expect(styles).toContain('@keyframes ui-animated-portrait-spin')
    expect(styles).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('ships a consistent, reduced-motion-aware entrance and metric vocabulary', async () => {
    const [animatedNumber, motionController, revealGroup, runtime, scrollReveal, styles] = await Promise.all([
      readFile(new URL('./components/AnimatedNumber.astro', packageRoot), 'utf8'),
      readFile(new URL('./runtime/controllers/motion.ts', packageRoot), 'utf8'),
      readFile(new URL('./components/RevealGroup.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(new URL('./components/ScrollReveal.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(scrollReveal).toContain('duration?: LumenMotionDuration')
    expect(scrollReveal).toContain("as?: 'article' | 'div' | 'section'")
    expect(scrollReveal).toContain('<Tag')
    expect(scrollReveal).toContain('once?: boolean')
    expect(scrollReveal).toContain('threshold?: number')
    expect(revealGroup).toContain('stagger?: number')
    expect(revealGroup).toContain("as?: 'div' | 'ol' | 'section' | 'ul'")
    expect(revealGroup).toContain('<Tag')
    expect(revealGroup).toContain('data-ui-reveal-group')
    expect(animatedNumber).toContain('data-ui-animated-number-output')
    expect(animatedNumber).toContain('class="ui-sr-only"')
    expect(animatedNumber).toContain('splitLumenOdometer(formattedValue)')
    expect(animatedNumber).toContain('useGrouping: grouping')
    expect(motionController).toContain("useGrouping: root.dataset.uiAnimatedNumberGrouping !== 'false'")
    expect(animatedNumber).toContain(
      '<span class="ui-animated-number__placeholder">{part.digit}</span><span class="ui-animated-number__reel" /></span>'
    )
    expect(animatedNumber).toContain(
      "const safeDuration: LumenMotionDuration = duration ?? (safeVariant === 'odometer' ? 'scene' : 'slow')"
    )
    expect(motionController).toContain(
      'queryScope(scope, \'[data-ui-animated-number]:not([data-variant="odometer"])\')'
    )
    expect(runtime).toContain("import('./controllers/motion.js')")
    for (const selector of [
      "'[data-ui-scroll-reveal]'",
      "'[data-ui-reveal-group]'",
      '\'[data-ui-split-text][data-trigger="visible"]\'',
      '\'[data-ui-animated-number][data-variant="odometer"]\''
    ])
      expect(motionController).toContain(selector)
    expect(motionController).toContain('const initAnimatedNumbers = (scope: ParentNode): void =>')
    expect(styles).toContain('.ui-motion-duration-fast')
    expect(styles).toContain('.ui-reveal-group.is-revealed > *')
    const splitText = await readFile(new URL('./components/SplitText.astro', packageRoot), 'utf8')

    expect(splitText).toContain('<span class="ui-sr-only ui-split-text__label">{label}</span>')
    expect(splitText).toContain('<span aria-hidden="true" class="ui-split-text__visual">')
    expect(splitText).toContain('style={indexStyle(item.index)}')
    expect(splitText).toContain('splitLumenText(label, { by: safeBy, offset })')
    expect(runtime).toContain('[data-ui-split-text][data-trigger="visible"]')
    expect(runtime).toContain('[data-ui-split-text][data-by="line"]')
    expect(motionController).toContain('splitLineCleanups.set(root, bindLumenSplitTextLines(root))')
    expect(splitText).toContain('lumenSplitTextStyleProperties({ count, maxDelay, offset, stagger })')
    expect(styles).toContain('@keyframes ui-split-text-rise')
    expect(styles).toContain('var(--ui-duration-slow) var(--ui-ease-emphasized)')
    expect(styles).not.toContain('transform 220ms cubic-bezier(0.32, 0.72, 0, 1)')
  })

  it('keeps Astro image optimization and dark artwork support', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/Image.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('Image as AstroImage')
    expect(component).toContain("from 'astro:assets'")
    expect(component).toContain("loading = 'lazy'")
    expect(component).toContain('invertOnDark')
    expect(component).toContain('<AstroImage')
    expect(styles).toContain('.ui-image--invert-dark')
  })

  it('keeps audited primitive semantics, runtime behavior, and standalone styles aligned', async () => {
    const [backToTop, component, languageToggle, particles, runtime, scrollReveal, styles] = await Promise.all([
      readFile(new URL('./components/BackToTop.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/ThemeToggle.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/LanguageToggle.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Particles.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(new URL('./components/ScrollReveal.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(backToTop).toContain('<button')
    expect(backToTop).toContain('data-ui-back-to-top')
    expect(component).toContain('<button')
    expect(component).toContain('type={type}')
    expect(component).toContain('data-ui-theme-toggle')
    expect(component).toContain("storageKey = 'lumen-theme'")
    expect(component).toContain("darkTheme = 'dark'")
    expect(component).not.toContain('<lumen-theme-toggle')
    expect(languageToggle).toContain('<button')
    expect(languageToggle).not.toContain('<lumen-language-toggle')
    expect(languageToggle).toContain('data-ui-language-locales')
    expect(languageToggle).toContain('labelTemplate')
    expect(runtime).toContain("new CustomEvent('ui:language-change'")
    expect(runtime).toContain('document.documentElement.lang = next.value')
    expect(runtime).toContain('storedValue ?? control.dataset.uiLanguageInitialValue ?? documentValue')
    expect(runtime).toContain("vertical ? ['ArrowDown'] : [getLumenDirectionalKey(tab, 'ArrowRight')]")
    expect(particles).toContain('<div')
    expect(particles).not.toContain('<lumen-particles')
    expect(particles).toContain("window.matchMedia('(prefers-reduced-motion: reduce)')")
    expect(particles).toContain("particle.className = 'ui-particles__particle'")
    expect(particles).toContain("document.addEventListener('astro:after-swap'")
    expect(scrollReveal).toContain('<Tag')
    expect(scrollReveal).not.toContain('<lumen-scroll-reveal')
    const motionController = await readFile(new URL('./runtime/controllers/motion.ts', packageRoot), 'utf8')

    const backToTopController = await readFile(new URL('./runtime/controllers/back-to-top.ts', packageRoot), 'utf8')

    expect(runtime).toContain("import('./controllers/motion.js')")
    expect(runtime).toContain('const initThemeToggles = (scope: ParentNode): void =>')
    expect(runtime).toContain("overlay.dataset.uiThemeTransition = ''")
    expect(runtime).toContain("window.matchMedia('(prefers-reduced-motion: reduce)')")
    // The shared core contract owns the theme toggle's storage key and ui:theme-change event.
    expect(runtime).toContain('commitLumenTheme(root, theme, { ...options, source: control })')
    expect(runtime).toContain('restoreLumenStoredTheme(root, readOptions(control))')
    expect(runtime).toContain("import('./controllers/back-to-top.js')")
    expect(backToTopController).toContain('export const initBackToTopButtons = (scope: ParentNode): void =>')
    expect(motionController).toContain('const initScrollReveals = (scope: ParentNode): void =>')
    expect(styles).toContain('.ui-particles')
    expect(styles).toContain('.ui-particles__particle')
    expect(styles).toContain('@keyframes ui-particle-drift')
    expect(styles).toContain('.ui-dot-field__dots')
    expect(styles).toContain('@keyframes ui-dot-status-pulse')
    expect(styles).toContain('.ui-scroll-reveal.is-revealed')
    expect(styles).toContain('.ui-sr-only')
    expect(styles).toContain('[data-theme$="-dark"]')
    expect(styles).toContain('[data-theme="lumen-light"]')
    expect(styles).toContain('--brand: 250 72% 52%')
  })

  it('ships Select as a progressively enhanced listbox distinct from NativeSelect', async () => {
    const [select, nativeSelect, runtime, styles] = await Promise.all([
      readFile(new URL('./components/Select.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/NativeSelect.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(nativeSelect).toContain('<select class:list')
    expect(nativeSelect).not.toContain('data-ui-select-trigger')
    expect(select).toContain('data-ui-select-native')
    expect(select).toContain('data-ui-select-trigger')
    expect(select).toContain('role="listbox"')
    expect(select).toContain('data-ui-select-option')
    expect(runtime).toContain('const initSelects = (scope: ParentNode): void =>')
    expect(runtime).toContain("select.dispatchEvent(new Event('change', { bubbles: true }))")
    expect(styles).toContain('.ui-select__list')
  })

  it('enhances PasswordField and ListBox with reset, success, keyboard, and typeahead behavior', async () => {
    const [listBox, passwordField, runtime] = await Promise.all([
      readFile(new URL('./components/ListBox.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/PasswordField.astro', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(passwordField).toContain('data-ui-password-toggle')
    expect(runtime).toContain('const initPasswordFields = (scope: ParentNode): void =>')
    expect(runtime).toContain("form.dataset.status === 'success'")
    expect(listBox).toContain('data-ui-list-box-native')
    expect(listBox).toContain('data-ui-list-box-list')
    expect(runtime).toContain('const initListBoxes = (scope: ParentNode): void =>')
    expect(runtime).toMatch(/root\.dispatchEvent\(\s*new CustomEvent\('ui:list-box-change'/u)
    expect(runtime).toContain('typeahead += event.key.toLowerCase()')
  })

  it('keeps audited primitive semantics and examples documented', async () => {
    const [avatar, breadcrumbExample, combobox, comboboxExample, docs, dropdownMenu, nativeSelectExample, runtime] =
      await Promise.all([
        readFile(new URL('./components/Avatar.astro', packageRoot), 'utf8'),
        readFile(new URL('../../apps/docs/src/examples/Breadcrumb.astro', packageRoot), 'utf8'),
        readFile(new URL('./components/Combobox.astro', packageRoot), 'utf8'),
        readFile(new URL('../../apps/docs/src/examples/Combobox.astro', packageRoot), 'utf8'),
        readFile(new URL('../../apps/docs/src/data/docs.ts', packageRoot), 'utf8'),
        readFile(new URL('./components/DropdownMenu.astro', packageRoot), 'utf8'),
        readFile(new URL('../../apps/docs/src/examples/NativeSelect.astro', packageRoot), 'utf8'),
        readRuntimeSource()
      ])

    expect(avatar).toContain("Astro.slots.has('default')")
    expect(avatar).toContain("fallback ?? (!src && !hasDefaultSlot ? '?' : undefined)")
    expect(breadcrumbExample).toContain('<ol>')
    expect(breadcrumbExample).toContain('aria-current="page"')
    expect(combobox).toContain('type ComboboxOption = Option | string')
    expect(combobox).toContain('aria-disabled={option.disabled')
    expect(comboboxExample).toContain("value: 'web-components'")
    expect(docs).toContain('Use an ordered list inside the nav')
    expect(docs).toContain('data-ui-editor-command')
    expect(docs).toContain('Runs formatting, block, alignment, history, link, list, or custom commands')
    expect(dropdownMenu).toContain("interface Props extends HTMLAttributes<'div'>")
    expect(dropdownMenu).toContain('<div')
    expect(dropdownMenu).not.toContain('<menu')
    expect(nativeSelectExample).toContain('visualSize="lg"')
    expect(nativeSelectExample).toContain('disabled')
    expect(runtime).toContain("trigger.setAttribute('aria-describedby'")
    expect(runtime).toContain("tip.id = nextRuntimeId('ui-tooltip', tip.ownerDocument)")
    expect(runtime).toContain("item.getAttribute('aria-disabled') !== 'true'")
  })

  it('ships Resizable as an enhanced split panel with accessible handles', async () => {
    const [component, runtime, styles] = await Promise.all([
      readFile(new URL('./components/Resizable.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('data-ui-resizable')
    expect(component).toContain('data-ui-resizable-handle')
    expect(component).toContain('data-ui-resizable-default-sizes')
    expect(component).toContain('direction')
    expect(runtime).toContain('const initResizableGroups = (scope: ParentNode): void =>')
    expect(runtime).toContain("handle.setAttribute('role', 'separator')")
    expect(runtime).toContain("handle.addEventListener('pointerdown'")
    expect(runtime).toContain("event.key === 'Home'")
    expect(styles).toContain('.ui-resizable__handle')
    expect(styles).toContain('[data-ui-resizable-panel]')
  })

  it('ships controlled Kanban layout and move-request behavior', async () => {
    const [board, column, empty, runtime, styles] = await Promise.all([
      readFile(new URL('./components/KanbanBoard.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/KanbanColumn.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Empty.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(board).toContain('data-ui-kanban')
    expect(board).toContain('aria-orientation="horizontal"')
    expect(column).toContain('data-ui-kanban-column={value}')
    expect(empty).toContain("variant?: 'compact' | 'default'")
    expect(runtime).toContain('const initKanbanBoards = (scope: ParentNode): void =>')
    expect(runtime).toContain('createLumenKanbanFeedbackController')
    expect(runtime).toContain("input: 'keyboard' | 'pointer'")

    const kanbanRuntime = await readFile(new URL('./runtime/features/kanban.ts', packageRoot), 'utf8')

    expect(kanbanRuntime.indexOf('handle.draggable = true')).toBeLessThan(
      kanbanRuntime.indexOf("if (root.dataset.uiKanbanBound === 'true') return")
    )
    expect(kanbanRuntime).toContain("column?.closest<HTMLElement>('[data-ui-kanban]') === root")
    expect(styles).toContain('.ui-kanban__column[data-state="drop-target"]')
    expect(styles).toContain('.ui-empty--compact')
  })

  it('ships InputOTP as a native input enhanced into segments', async () => {
    const [component, runtime, styles] = await Promise.all([
      readFile(new URL('./components/InputOTP.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('autocomplete')
    expect(component).toContain('data-ui-input-otp-native')
    expect(component).toContain('data-ui-input-otp-segment')
    expect(runtime).toContain('const initInputOtpFields = (scope: ParentNode): void =>')
    expect(runtime).toContain('const sanitizeOtpValue = (input: HTMLInputElement')
    expect(runtime).toContain("input.addEventListener('paste'")
    expect(runtime).toContain("input.dispatchEvent(new Event('change', { bubbles: true }))")
    expect(styles).toContain('.ui-input-otp__segments')
    expect(styles).toContain('.ui-input-otp__native[data-ui-enhanced="true"]')
  })

  it('ships Calendar as a form-backed ARIA grid with runtime month navigation', async () => {
    const [component, runtime, styles] = await Promise.all([
      readFile(new URL('./components/Calendar.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('value?: string')
    expect(component).toContain('month?: string')
    expect(component).toContain('min?: string')
    expect(component).toContain('max?: string')
    expect(component).toContain('name?: string')
    expect(component).toContain('data-ui-calendar-input')
    expect(component).toContain('data-ui-calendar-prev')
    expect(component).toContain('data-ui-calendar-next')
    expect(component).toContain('role="grid"')
    expect(component).toContain('role="gridcell"')
    expect(component).toContain('aria-selected={selectedIso === dateIso')
    expect(runtime).toContain('const initCalendars = (scope: ParentNode): void =>')
    expect(runtime).toContain("input.dispatchEvent(new Event('input', { bubbles: true }))")
    expect(runtime).toContain("input.dispatchEvent(new Event('change', { bubbles: true }))")
    expect(runtime).toContain("'PageDown', 'PageUp'].includes(event.key)")
    expect(runtime).toContain('new Intl.DateTimeFormat(locale')
    expect(styles).toContain('.ui-calendar__nav')
    expect(styles).toContain('.ui-calendar td[aria-selected="true"]')
  })

  it('enhances DatePicker into a custom Calendar disclosure', async () => {
    const [component, runtime, styles] = await Promise.all([
      readFile(new URL('./components/DatePicker.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('data-ui-date-picker-native')
    expect(component).toContain('data-ui-date-picker-trigger')
    expect(component).toContain('data-ui-date-picker-popover')
    expect(component).toContain('<Calendar')
    expect(runtime).toContain('const initDatePickers = (scope: ParentNode): void =>')
    expect(runtime).toContain('initDatePickers(scope)')
    expect(runtime).toContain("native.dataset.uiEnhanced = 'true'")
    expect(runtime).toContain("native.dispatchEvent(new Event('change', { bubbles: true }))")
    expect(runtime).toContain('closeDatePicker(root, true)')
    expect(styles).toContain('.ui-date-picker__icon')
    expect(styles).toContain('.ui-date-picker__popover > .ui-calendar')
  })

  it('composes DateRangePicker from synchronized custom DatePickers', async () => {
    const [component, runtime, styles] = await Promise.all([
      readFile(new URL('./components/DateRangePicker.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('data-ui-date-range-picker')
    expect(runtime).toContain('const initDateRangePickers = (scope: ParentNode): void =>')
    expect(runtime).toContain("setAttribute('data-range-part', 'start')")
    expect(runtime).toContain("setAttribute('data-range-part', 'end')")
    expect(runtime).toContain('root.dataset.rangeState')
    expect(styles).toContain('.ui-date-range-picker::before')
    expect(styles).toContain('[data-range-part="start"]')
    expect(styles).toContain('@media (max-width: 40rem)')
  })

  it('ships DataTable as a static table enhanced with sorting and selection', async () => {
    const [component, runtime, styles, sorting] = await Promise.all([
      readFile(new URL('./components/DataTable.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8'),
      readFile(new URL('./runtime/controllers/data-table.ts', packageRoot), 'utf8')
    ])

    expect(component).toContain('columns?: DataTableColumn[]')
    expect(component).toContain('rows?: DataTableRow[]')
    expect(component).toContain('selectable?: boolean')
    expect(component).toContain('data-ui-datatable')
    expect(component).toContain('data-ui-datatable-sortable')
    expect(component).toContain('data-sort-value')
    expect(component).toContain('<slot />')
    expect(component).not.toContain('ui-data-table__sort')
    expect(runtime).toContain('const initDataTables = (scope: ParentNode): void =>')
    // Header aria-sort states come from the shared core controller; data-table.test.ts covers them.
    expect(sorting).toContain('createLumenDataTableSortingController(root, table)')
    expect(runtime).toMatch(/root\.dispatchEvent\(\s*new CustomEvent\('ui:data-table-selection-change'/u)
    expect(runtime).not.toContain('ui:datatable-selection-change')
    expect(runtime).toContain("input.type = 'hidden'")
    expect(styles).toContain('.ui-data-table__sort')
    expect(styles).toContain('.ui-data-table tbody tr[data-state="selected"]')
  })

  it('ships expandable DataTable records with a no-JavaScript fallback', async () => {
    const [component, styles] = await Promise.all([
      readFile(new URL('./components/DataTable.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(component).toContain('detailsKey?: string')
    expect(component).toContain('expandedRowIds?: readonly string[]')
    expect(component).toContain('data-ui-datatable-expand')
    expect(component).toContain('aria-controls={record.regionId}')
    expect(component).toContain('data-ui-datatable-detail')
    expect(component).toContain('colspan={columns.length}')
    expect(component).toContain("layout === 'records' && 'ui-table-wrap--records'")
    expect(styles).toContain('.ui-table-wrap--records tbody tr + tr[data-ui-datatable-detail]')
    expect(styles).toContain('.ui-data-table__expand[aria-expanded="true"]')
  })

  it('keeps accessibility and sanitization guards in component sources', async () => {
    const [aspectRatio, avatar, field, runtime] = await Promise.all([
      readFile(new URL('./components/AspectRatio.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Avatar.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Field.astro', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(aspectRatio).toContain('ratio?: number | string')
    expect(aspectRatio).toContain('Number.isFinite(ratio)')
    expect(avatar).toContain('fallbackText && <span')
    expect(field).toContain('data-ui-field-describedby={fieldDescribedBy}')
    expect(runtime).toContain("control.setAttribute('aria-describedby'")
  })

  it('enhances native form validation through Field error slots', async () => {
    const [adapter, styles, ...workflow] = await Promise.all([
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8'),
      ...['form-controller', 'form-messages', 'forms'].map(name =>
        readFile(new URL(`../core/src/${name}.ts`, packageRoot), 'utf8')
      )
    ])

    const runtime = workflow.join('\n')

    expect(adapter).toContain('form[data-ui-form]')
    expect(adapter).toContain('enhanceLumenForm(form)')
    expect(runtime).toMatch(/form\.dispatchEvent\(\s*new CustomEvent\('ui:validate'/u)
    expect(runtime).toMatch(/form\.dispatchEvent\(\s*new CustomEvent\('ui:invalid'/u)
    expect(runtime).toMatch(/form\.dispatchEvent\(\s*new CustomEvent\('ui:valid'/u)
    expect(runtime).toContain("'data-error-required'")
    expect(runtime).toContain("'data-error-pattern'")
    expect(runtime).toContain("'data-error-custom'")
    expect(runtime).toContain("control.setAttribute('aria-invalid', 'true')")
    expect(runtime).toContain('target.focus({ preventScroll: true })')
    expect(styles).toContain('.ui-field > [data-ui-field-error]')
  })

  it('ships mature toast runtime API, ARIA, and placement styles', async () => {
    const [toast, toastViewport, runtime, styles] = await Promise.all([
      readFile(new URL('./components/Toast.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/ToastViewport.astro', packageRoot), 'utf8'),
      readRuntimeSource(),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(toast).toContain('data-ui-toast')
    // Destructive toasts default to an assertive alert, others to a polite status; starter-markup.test.ts renders both.
    expect(toast).toContain("(variant === 'destructive' ? 'assertive' : 'polite')")
    expect(toast).toContain("else if (announcement === 'assertive') announcementRole = 'alert'")
    expect(toast).toContain('role={role ?? announcementRole}')
    expect(toastViewport).toContain('placement?:')
    expect(toastViewport).toContain('maxCount?: number')
    expect(toastViewport).toContain('data-ui-toast-viewport')
    expect(toastViewport).toContain("'aria-label': ariaLabel = 'Notifications'")
    expect(toastViewport).toContain("role = 'region'")
    expect(runtime).toContain("viewport.setAttribute('role', 'region')")
    expect(runtime).toContain('interface ToastApi')
    expect(runtime).toContain('create: createToast')
    expect(runtime).toContain('dismiss: dismissToastById')
    expect(runtime).toContain('update: updateToast')
    expect(runtime).toContain("document.addEventListener('ui:toast'")
    expect(runtime).toContain("document.addEventListener('ui:toast-update'")
    expect(runtime).toContain("document.addEventListener('ui:toast-dismiss'")
    expect(runtime).toContain("'ui:toast-action'")
    expect(runtime).toContain("toast.addEventListener('mouseenter', enter)")
    expect(runtime).toContain("event.key !== 'Escape'")
    expect(styles).toContain('.ui-tvp[data-placement^="top"]')
    expect(styles).toContain('.ui-tvp[data-placement$="center"]')
    expect(styles).toContain('.ui-toast__action')
  })

  it('ships accessible, tokenized chart primitives with shared data fallbacks', async () => {
    const [barChart, chart, lineChart, pieChart, sparkline, styles] = await Promise.all([
      readFile(new URL('./components/BarChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Chart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/LineChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/PieChart.astro', packageRoot), 'utf8'),
      readFile(new URL('./components/Sparkline.astro', packageRoot), 'utf8'),
      readFile(sharedStylesUrl, 'utf8')
    ])

    expect(chart).toContain('heading?: string')
    expect(chart).toContain('ui-chart__heading')
    expect(barChart).toContain('createLumenBarGeometry')
    expect(barChart).toContain('resolvedLabels.viewData')
    expect(barChart).toContain("layout = 'grouped'")
    expect(lineChart).toContain('createLumenLineChartModel')
    expect(lineChart).toContain('hasLumenChartData')
    expect(lineChart).toContain('referenceValue?: number')
    expect(lineChart).toContain('resolvedLabels.notAvailable')
    expect(pieChart).toContain('createLumenPieGeometry')
    expect(pieChart).toContain("variant = 'donut'")
    expect(pieChart).toContain('centerValue?: string')
    expect(pieChart).toContain('resolvedLabels.viewData')
    expect(sparkline).toContain('label: string')
    expect(sparkline).toContain('role="img"')
    expect(styles).toContain('--chart-series-8')
    // b9e7f9380 reordered the categorical series: gold is series 3 and orange series 7.
    expect(styles).toContain('--chart-series-3: 44 80% 38%;')
    expect(styles).toContain('--chart-series-7: 24 78% 46%;')
    expect(styles).toContain('.ui-chart__legend')
    expect(styles).toContain('.ui-chart__data')
    expect(styles).toContain('.ui-chart__data summary::-webkit-details-marker')
    expect(styles).toContain('.ui-chart__data[open] summary::after')
    expect(styles).toContain('.ui-line-chart__line')
    expect(styles).toContain('.ui-bar-chart__marks')
    expect(styles).toContain('.ui-pie-chart__slices')
    expect(styles).toContain('.ui-sparkline__line')
  })

  it('ships ThemeBuilder as a scoped token playground runtime', async () => {
    const [example, glassExample, runtime] = await Promise.all([
      readFile(new URL('../../apps/docs/src/examples/ThemeBuilder.astro', packageRoot), 'utf8'),
      readFile(new URL('../../apps/docs/src/examples/glass/ThemeBuilder.astro', packageRoot), 'utf8'),
      readRuntimeSource()
    ])

    expect(example).toContain('data-ui-theme-target')
    expect(example).toContain('data-ui-theme-brand-hue')
    expect(example).toContain('data-ui-theme-accent-hue')
    expect(glassExample).toContain('<ThemeBuilder data-ui-theme-target="#ex-glass-theme-preview" glass>')
    expect(glassExample).toContain('data-ui-theme-brand-hue')
    expect(glassExample).toContain('data-ui-theme-accent-hue')
    expect(glassExample).toContain('data-ui-theme-export')
    expect(runtime).toContain('data-ui-theme-primary-hex')
    expect(runtime).toContain('data-ui-theme-export-format')
    expect(runtime).toContain('exportThemeBuilderValue')
    expect(runtime).toContain("'ui:theme-change'")
    expect(runtime).toContain("'ui:theme-export'")
  })
})
