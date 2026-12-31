import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium, firefox, webkit } from '@playwright/test'
import { build, preview } from 'vite'

// Keyboard focus acceptance for Lumen 7.3 with the packaged React adapter and its per-component styles.
export const engines = [chromium, firefox, webkit]

export const packedOptions = {
  colorScheme: 'dark',
  reducedMotion: 'reduce'
}

// Runs `lumen` from the packed CLI and returns its JSON report.
export const lumen = (directory, cwd, args) => {
  const cli = join(directory, 'node_modules/@santi020k/lumen/bin/lumen.mjs')
  const stdout = execFileSync(process.execPath, [cli, ...args, '--json'], { cwd, encoding: 'utf8' })
  return JSON.parse(stdout)
}

// Writes the stylesheets and module imports an add report lists, in its order, for an entry in src/.
export const reportImports = (report, names) => {
  const lines = report.cssImports.map(sheet => `import '${sheet}'`)
  const seen = new Set()
  for (const { exports, specifier } of report.moduleImports) {
    const wanted = exports.filter(name => names.includes(name) && !seen.has(name))
    for (const name of wanted) seen.add(name)
    if (wanted.length) lines.push(`import { ${wanted.join(', ')} } from '${specifier}'`)
  }
  assert.deepEqual(
    names.filter(name => !seen.has(name)),
    [],
    `lumen add did not report a module for every component: ${JSON.stringify(report.moduleImports)}`
  )
  return lines.join('\n')
}

// The generated starter pins a light theme, so switch the document to dark with a larger root font.
export const useDarkLargeText = async page => {
  await page.evaluate(() => {
    const root = document.documentElement
    root.dataset.theme = 'lumen-dark'
    root.dataset.lumenScheme = 'dark'
    root.style.fontSize = '20px'
  })
  await page.waitForFunction(() => getComputedStyle(document.documentElement).fontSize === '20px')
  assert.deepEqual(
    await page.evaluate(() => [
      getComputedStyle(document.documentElement).colorScheme,
      matchMedia('(prefers-reduced-motion: reduce)').matches,
      getComputedStyle(document.documentElement).fontSize
    ]),
    ['dark', true, '20px']
  )
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

export const resize = async (page, width) => {
  await page.setViewportSize({ width, height: 844 })
  await page.waitForFunction(value => window.innerWidth === value, width)
  // Let resize and media query listeners run before reading focus.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

export const assertNoOverflow = async (page, width) =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `Page overflows at ${width} px`)

export const isFocused = locator => locator.evaluate(element => element === document.activeElement)

// The focused element must be a rendered control, never the body or something hidden by a breakpoint.
export const focusedControl = page =>
  page.evaluate(() => {
    const element = document.activeElement
    if (!element || element === document.body || element === document.documentElement) return null
    const rect = element.getBoundingClientRect()
    const visible =
      rect.width > 0 &&
      rect.height > 0 &&
      (typeof element.checkVisibility !== 'function' ||
        element.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }))
    return visible ? (element.getAttribute('aria-label') ?? element.textContent?.trim() ?? element.tagName) : null
  })

const dashboardTitle = 'Übersicht der Projektportfolioverwaltung'
const reportsLabel = 'Berichtsauswertungsübersichten'
const cityLabel = 'Lieferstadt für die Zustellung der Bestellung'
const cityEmpty = 'Keine passende Stadt gefunden'
const searchLabels = {
  close: 'Suchfenster schließen',
  empty: 'Keine Ergebnisse für diese Suchanfrage gefunden.',
  field: 'Suchbegriff für die gesamte Dokumentation',
  title: 'Gesamte Dokumentation durchsuchen'
}
const searchTrigger = 'Dokumentation durchsuchen'
const seatLabel = 'Sitzplätze für die Abendvorstellung auswählen'
const seatFull = 'Sie können höchstens {max} Sitzplätze auswählen'
const dotLabels = {
  error: 'Zahlungskarte konnte nicht hinzugefügt werden',
  pending: 'Zahlungskarte wird hinzugefügt',
  ready: 'Zahlungskarte hinzugefügt'
}

const components = [
  'DashboardShell',
  'Button',
  'Combobox',
  'SearchDialog',
  'SearchDialogTrigger',
  'SeatMap',
  'DotSurface'
]

const writeFixture = async (directory, root) => {
  lumen(directory, directory, ['create', '--framework', 'react', '--template', 'blank', '--cwd', root])
  const report = lumen(directory, root, [
    'add',
    'dashboard',
    'Button',
    'Combobox',
    'SearchDialog',
    'SearchDialogTrigger',
    'SeatMap',
    'DotSurface',
    '--target',
    'react'
  ])

  // Consumers edit the navigation array; a long German label checks the tablet rail wraps it.
  const shell = join(root, 'src/lumen/dashboard-shell.tsx')
  const source = await readFile(shell, 'utf8')
  assert.equal(source.split("label: 'Reports'").length, 2, 'The dashboard navigation needs one Reports item')
  await writeFile(shell, source.replaceAll("label: 'Reports'", `label: '${reportsLabel}'`))

  await writeFile(
    join(root, 'src/main.tsx'),
    `${reportImports(report, components)}
import './theme.css'
import { type FormEvent, useState } from 'react'
import { createRoot } from 'react-dom/client'

const fold = (text: string) => text.normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase()
const cities = [
  { value: 'bog', label: 'Bogotá' },
  { value: 'mde', label: 'Medellín' },
  { value: 'clo', label: 'Cali' }
]
const pages = [
  { href: '#button', title: 'Button' },
  { href: '#dialog', title: 'Dialog' },
  { href: '#combobox', title: 'Combobox' }
]
const search = (query: string) => pages.filter(page => fold(page.title).includes(fold(query)))
const row = (label: string, taken: string[] = []) => ({
  label,
  seats: [1, 2, 3, 4, 5, 6].map(number => {
    const id = label + number
    return { id, label: String(number), status: taken.includes(id) ? ('taken' as const) : ('available' as const) }
  })
})
const rows = [row('B', ['B3']), row('C')]
const dotLabels = ${JSON.stringify(dotLabels)}
const stop = (event: FormEvent) => event.preventDefault()

const FocusPage = () => {
  const [status, setStatus] = useState<'error' | 'pending' | 'ready'>('pending')
  return (
    <main className="starter" lang="de">
      <form id="delivery" onSubmit={stop}>
        <Combobox
          label="${cityLabel}"
          list="delivery-cities"
          mode="select"
          name="city"
          options={cities}
          emptyMessage="${cityEmpty}"
          filterOption={(option, query) => fold(option.label).includes(fold(query))}
        />
      </form>
      <SearchDialogTrigger target="site-search" fallbackHref="#search" label="${searchTrigger}" />
      <SearchDialog id="site-search" labels={${JSON.stringify(searchLabels)}} search={search} />
      <form id="booking" onSubmit={stop}>
        <SeatMap label="${seatLabel}" name="seats" max={4} rows={rows} labels={{ full: '${seatFull}' }} />
      </form>
      <Button id="dot-before" variant="outline">Vor der Zahlungskarte</Button>
      <DotSurface label={dotLabels[status]} status={status}>
        <p>Visa endet auf 4242</p>
        <Button id="dot-inside" style={{ visibility: 'visible' }}>Zahlungskarte verwalten</Button>
      </DotSurface>
      <Button id="dot-after" variant="outline">Nach der Zahlungskarte</Button>
      <Button id="dot-fail" variant="ghost" onClick={() => setStatus('error')}>Fehlschlag simulieren</Button>
      <Button id="dot-ready" variant="ghost" onClick={() => setStatus('ready')}>Karte bereitstellen</Button>
    </main>
  )
}

const container = document.getElementById('root')
if (!container) throw new Error('Missing app container')
createRoot(container).render(
  location.search === '?dashboard' ? (
    <DashboardShell title="${dashboardTitle}" description="Projekte, Berichte und Teamaktivitäten im gesamten Arbeitsbereich." />
  ) : (
    <FocusPage />
  )
)
`
  )
}

// Opens the phone sheet from the menu button with Enter; Tab reaches Close.
const openSheet = async (page, url) => {
  await page.goto(`${url}?dashboard`)
  await useDarkLargeText(page)
  await resize(page, 390)
  await assertNoOverflow(page, 390)
  const menu = page.getByRole('button', { name: 'Open navigation' })
  const close = page.getByRole('button', { name: 'Close navigation' })
  await menu.focus()
  await page.keyboard.press('Enter')
  await close.waitFor({ state: 'visible' })
  assert.ok(await isFocused(menu), 'Enter on the menu button moved focus')
  return { close, menu }
}

const widenKeepsVisibleFocus = async (page, path) => {
  for (const width of [900, 1280]) {
    await resize(page, width)
    const control = await focusedControl(page)
    assert.ok(control, `Focus left a visible control at ${width} px after widening from ${path}`)
    await assertNoOverflow(page, width)
  }
}

// WebKit includes buttons and links in sequential navigation with Option+Tab.
const tabForward = page => page.keyboard.press(page.context().browser().browserType() === webkit ? 'Alt+Tab' : 'Tab')

const checkDashboardFocus = async (page, url) => {
  // Menu button: it hides from 48rem, so focus must move to a visible control.
  let sheet = await openSheet(page, url)
  await widenKeepsVisibleFocus(page, 'the menu button')

  // Close button: also hidden from 48rem.
  sheet = await openSheet(page, url)
  await tabForward(page)
  assert.ok(await isFocused(sheet.close), 'Tab from the menu button did not reach Close')
  await widenKeepsVisibleFocus(page, 'the Close button')

  // A link inside the sheet stays the same element at every width.
  sheet = await openSheet(page, url)
  await tabForward(page)
  await tabForward(page)
  assert.ok(await isFocused(page.getByRole('link', { name: 'Overview' })), 'Tab from Close did not reach Overview')
  await tabForward(page)
  const projects = page.getByRole('link', { name: /^Projects/u })
  assert.ok(await isFocused(projects), 'Tab from Overview did not reach Projects')
  await widenKeepsVisibleFocus(page, 'a link')
  assert.ok(await isFocused(projects), 'Projects lost focus after widening')

  // Escape from Close dismisses the sheet; focus stays on a visible control before and after widening.
  sheet = await openSheet(page, url)
  await tabForward(page)
  await page.keyboard.press('Escape')
  await sheet.close.waitFor({ state: 'hidden' })
  assert.ok(await focusedControl(page), 'Escape from the sheet left focus on a hidden control')
  await widenKeepsVisibleFocus(page, 'the dismissed sheet')

  // The long navigation label wraps inside the rail instead of widening it.
  await resize(page, 900)
  const label = page.getByRole('link', { name: reportsLabel })
  const [linkRight, sidebarRight] = await Promise.all([
    label.evaluate(element => element.getBoundingClientRect().right),
    page.locator('.lumen-dashboard-shell__sidebar').evaluate(element => element.getBoundingClientRect().right)
  ])
  assert.ok(linkRight <= sidebarRight + 0.5, 'The long navigation label overflows the rail')
}

const checkCombobox = async page => {
  const city = page.getByRole('combobox', { name: cityLabel })
  await city.fill('medellin')
  await city.press('ArrowDown')
  await city.press('Enter')
  assert.equal(await city.inputValue(), 'Medellín')

  await city.fill('atlantis')
  await page.getByText(cityEmpty).first().waitFor()
  await city.press('Escape')
  assert.equal(await city.inputValue(), 'Medellín')
  assert.ok(await isFocused(city), 'Escape moved focus out of the Combobox')
  assert.equal(await page.locator('#delivery').evaluate(form => new FormData(form).get('city')), 'mde')
}

const checkSearchDialog = async page => {
  const trigger = page.getByRole('button', { name: searchTrigger })
  const dialog = page.getByRole('dialog', { name: searchLabels.title })
  const field = dialog.getByRole('searchbox', { name: searchLabels.field })
  const results = dialog.locator('[data-slot="search-dialog-results"] a')

  await trigger.focus()
  await page.keyboard.press('Enter')
  await dialog.waitFor()
  await page.waitForFunction(() => document.activeElement?.matches('[data-slot="search-dialog-field"]'))

  await field.fill('unbekannt')
  await dialog.getByText(searchLabels.empty).first().waitFor()
  assert.equal(await results.count(), 0)

  await field.fill('dialog')
  const match = dialog.getByRole('link', { name: 'Dialog' })
  await match.waitFor()
  await field.press('ArrowDown')
  assert.ok(await isFocused(match), 'Arrow Down did not focus the Dialog result')

  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await isFocused(trigger), 'Closing SearchDialog did not return focus to its trigger')
}

const checkSeatMap = async page => {
  const seat = id => page.locator(`.ui-seat-map__input[value="${id}"]`)
  const summary = page.locator('.ui-seat-map__summary')
  const checked = () =>
    page.locator('.ui-seat-map__input').evaluateAll(inputs => inputs.filter(input => input.checked).map(i => i.value))

  await seat('B2').focus()
  await page.keyboard.press('ArrowRight')
  assert.ok(await isFocused(seat('B4')), 'Arrow Right did not skip the taken B3')

  await seat('B1').focus()
  for (const [index, id] of ['B1', 'B2', 'B4', 'B5'].entries()) {
    if (index) await page.keyboard.press('ArrowRight')
    assert.ok(await isFocused(seat(id)), `Arrow keys did not reach ${id}`)
    await page.keyboard.press('Space')
  }
  assert.deepEqual(await checked(), ['B1', 'B2', 'B4', 'B5'])

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  assert.ok(await isFocused(seat('B6')), 'A refused seat lost focus')
  assert.deepEqual(await checked(), ['B1', 'B2', 'B4', 'B5'])
  await summary.filter({ hasText: seatFull.replaceAll('{max}', '4') }).waitFor()

  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  assert.deepEqual(await checked(), ['B1', 'B2', 'B4'])

  await page.locator('#booking').evaluate(form => form.reset())
  await page.waitForFunction(() => document.querySelectorAll('.ui-seat-map__input:checked').length === 0)
  assert.ok(await isFocused(seat('B5')), 'A form reset moved focus off B5')
  const stops = await page
    .locator('.ui-seat-map__input')
    .evaluateAll(inputs => inputs.filter(input => input.tabIndex >= 0).length)
  assert.equal(stops, 1, 'The seat map should keep exactly one seat in the tab order')
}

const checkDotSurface = async page => {
  const content = page.locator('.ui-dot-surface__content')
  const status = page.locator('[data-slot="dot-surface-status"]')
  const tabFromBefore = async () => {
    await page.locator('#dot-before').focus()
    await tabForward(page)
    return page.evaluate(() => document.activeElement?.id)
  }

  // Pending: the button that overrides inherited visibility still can't take focus.
  await page.waitForFunction(() => document.querySelector('.ui-dot-surface__content')?.hasAttribute('inert'))
  assert.equal(await tabFromBefore(), 'dot-after', 'Focus reached pending DotSurface content')
  assert.equal(await status.textContent(), dotLabels.pending)

  await page.locator('#dot-fail').click()
  await status.filter({ hasText: dotLabels.error }).waitFor()
  assert.equal(await status.count(), 1)
  assert.ok(await content.evaluate(element => element.hasAttribute('inert')), 'Failed content became interactive')
  assert.equal(await tabFromBefore(), 'dot-after', 'Focus reached failed DotSurface content')

  await page.locator('#dot-ready').click()
  await status.filter({ hasText: dotLabels.ready }).waitFor()
  await page.waitForFunction(() => !document.querySelector('.ui-dot-surface__content')?.hasAttribute('inert'))
  assert.equal(await tabFromBefore(), 'dot-inside', 'Ready DotSurface content did not receive focus')
  assert.ok(await focusedControl(page), 'The ready DotSurface button is focused but not visible')
}

const checkFocusPage = width => {
  const check = (page, url) => checkFocusControls(page, url, width)
  Object.defineProperty(check, 'name', { value: `checkFocusPage at ${width} px` })
  return check
}

const checkFocusControls = async (page, url, width) => {
  await page.goto(url)
  await page.getByRole('combobox', { name: cityLabel }).waitFor()
  await useDarkLargeText(page)
  await resize(page, width)
  await assertNoOverflow(page, width)
  await checkCombobox(page)
  await checkSearchDialog(page)
  await checkSeatMap(page)
  await checkDotSurface(page)
  await assertNoOverflow(page, width)
}

// One launch per engine; each check gets a fresh context so storage and emulation never leak.
export const runEngine = async (engine, url, runs) => {
  const browser = await engine.launch()
  try {
    for (const [options, check] of runs) {
      const context = await browser.newContext(options)
      try {
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        try {
          await check(page, url)
        } catch (error) {
          throw new Error(`${engine.name()} ${check.name || 'check'} failed`, { cause: error })
        }
        assert.deepEqual(errors, [], `${engine.name()} reported page errors`)
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
}

export const checkFocusBrowser = async directory => {
  const root = join(directory, 'focus-browser')
  await writeFixture(directory, root)
  const config = { root, configFile: false, logLevel: 'error' }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  try {
    const url = server.resolvedUrls.local[0]
    const runs = [
      [{ ...packedOptions, viewport: { width: 390, height: 844 } }, checkDashboardFocus],
      [{ ...packedOptions, viewport: { width: 1280, height: 844 } }, checkFocusPage(1280)],
      [{ ...packedOptions, viewport: { width: 390, height: 844 } }, checkFocusPage(390)]
    ]
    for (const engine of engines) await runEngine(engine, url, runs)
  } finally {
    await server.close()
  }
}
