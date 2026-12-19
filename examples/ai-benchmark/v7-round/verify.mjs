// Usage: node verify.mjs <appDir> <outDir>
// Host-side verification of a built Orbit app, adapted from harness/verify.mjs: builds it, serves dist on a local
// port and drives it in Chrome with Playwright. Writes <outDir>/verify.json and settled screenshots in
// <outDir>/screens/ (<view>-<width>-<theme>.png); failed checks leave a screenshot in <outDir>/debug/.
//
// Behavior checks find controls by accessible role and name, case-insensitively, and accept the common ways to
// build each control: a native element or an ARIA widget, a select or a listbox, a header button or a sort menu.
// Each check group reloads the app, so one failure can't leave state behind for the next.
//
// Measured besides the checks: axe-core WCAG 2.x A and AA rules on every view at 1440 and 390 px in light and dark;
// horizontal overflow; words broken across lines inside a word (a word whose DOM Range spans more than one line);
// distinct computed style values per view; source lines; hand-written CSS lines; gzip JS and CSS.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import zlib from 'node:zlib'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = process.env.LUMEN_REPO ?? path.resolve(here, '../../..')
const require = createRequire(path.join(repo, 'package.json'))
const { chromium } = require('@playwright/test')
const axePath = path.join(repo, 'packages/elements/node_modules/axe-core/axe.min.js')
// The canonical seed data, not the app's copy: expected values can't move if an agent edits src/data.ts.
const data = await import(pathToFileURL(path.join(here, 'fixture/src/data.ts')).href)
const [appDir, outDir] = process.argv.slice(2)
if (!appDir || !outDir) {
  console.error('Usage: node verify.mjs <appDir> <outDir>')
  process.exit(1)
}
const screensDir = path.join(outDir, 'screens')
const debugDir = path.join(outDir, 'debug')
fs.rmSync(screensDir, { recursive: true, force: true })
fs.rmSync(debugDir, { recursive: true, force: true })
fs.mkdirSync(screensDir, { recursive: true })
fs.mkdirSync(debugDir, { recursive: true })

const VIEWS = ['Overview', 'Fleet', 'Settings']
const CHECKS = [
  'nav-desktop', 'nav-mobile', 'theme-toggle', 'mobile-drawer-trap', 'mobile-drawer-escape', 'mobile-drawer-restore',
  'overview-safe-mode-banner', 'overview-health-bars', 'fleet-search', 'fleet-empty-clear', 'fleet-status-filter',
  'fleet-battery-sort', 'schedule-dialog-validation', 'schedule-dialog-focus-trap', 'schedule-dialog-escape',
  'schedule-dialog-focus-restored', 'schedule-command-toast-queue', 'row-menu-keyboard', 'details-panel-escape',
  'pause-contact', 'settings-tabs-keyboard', 'alert-switches', 'density-spacing', 'profile-save'
]
const report = {
  app: path.basename(path.dirname(path.resolve(appDir))), appDir: path.resolve(appDir), verifiedAt: new Date().toISOString(),
  checks: Object.fromEntries(CHECKS.map(name => [name, { ok: false, note: 'not run' }])),
  axe: {}, overflow: {}, midWordBreaks: {}, themes: {}, screens: [], errors: []
}
const check = (name, ok, note = '') => { report.checks[name] = { ok: Boolean(ok), note: String(note).slice(0, 400) } }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const esc = text => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
const satellites = data.satellites
const batteryOf = Object.fromEntries(satellites.map(s => [s.name, s.battery]))
const safeMode = satellites.filter(s => s.status === 'safe-mode').map(s => s.name)

// 1. Build
try {
  execFileSync('pnpm', ['run', 'build'], { cwd: appDir, stdio: 'pipe' })
  report.build = 'pass'
} catch (error) {
  report.build = 'fail'
  report.buildOutput = `${error.stdout ?? ''}${error.stderr ?? ''}`.slice(-3000)
}

// 2. Code and bundle size. Seed data doesn't count; every CSS file under src is hand-written CSS.
const walk = dir => fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
  : []
const src = walk(path.join(appDir, 'src')).filter(file => path.basename(file) !== 'data.ts')
const lineCount = file => fs.readFileSync(file, 'utf8').split('\n').filter(line => line.trim()).length
const sum = files => files.reduce((total, file) => total + lineCount(file), 0)
report.code = {
  files: src.length,
  tsLines: sum(src.filter(file => /\.tsx?$/u.test(file))),
  cssLines: sum(src.filter(file => /\.(?:css|scss)$/u.test(file)))
}
report.code.totalLines = report.code.tsLines + report.code.cssLines
if (report.build === 'pass') {
  const assets = walk(path.join(appDir, 'dist'))
  const gz = ext => assets.filter(file => file.endsWith(ext)).reduce((total, file) => total + zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length, 0)
  const raw = ext => assets.filter(file => file.endsWith(ext)).reduce((total, file) => total + fs.statSync(file).size, 0)
  report.bundle = { jsGzipBytes: gz('.js'), cssGzipBytes: gz('.css'), jsBytes: raw('.js'), cssBytes: raw('.css') }
}

const finish = () => {
  const axeAll = Object.values(report.axe).flat()
  const nodes = filter => axeAll.filter(filter).reduce((total, v) => total + v.nodes, 0)
  const axeKeys = Object.entries(report.axe)
  const themeNodes = theme => axeKeys.filter(([key]) => key.endsWith(`-${theme}`)).flatMap(([, v]) => v).reduce((total, v) => total + v.nodes, 0)
  report.summary = {
    build: report.build,
    checksPassed: Object.values(report.checks).filter(c => c.ok).length, checksTotal: CHECKS.length,
    failedChecks: Object.entries(report.checks).filter(([, c]) => !c.ok).map(([name]) => name),
    axeViolationRules: [...new Set(axeAll.map(v => v.id))], axeViolationNodes: nodes(() => true),
    axeNodesLight: themeNodes('light'), axeNodesDark: themeNodes('dark'),
    maxOverflowPx: Math.max(0, ...Object.values(report.overflow)),
    midWordBreaks: Object.values(report.midWordBreaks).reduce((total, v) => total + v.count, 0),
    runtimeErrors: report.errors.length, screens: report.screens.length
  }
  fs.writeFileSync(path.join(outDir, 'verify.json'), `${JSON.stringify(report, null, 1)}\n`)
  console.log(JSON.stringify({ build: report.build, code: report.code, bundle: report.bundle, consistency: report.consistency, summary: report.summary, failed: Object.fromEntries(Object.entries(report.checks).filter(([, c]) => !c.ok)) }, null, 1))
}
if (report.build !== 'pass') {
  finish()
  process.exit(0)
}

// 3. Serve dist on 127.0.0.1, the address the browser uses.
const dist = path.join(appDir, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json' }
const server = http.createServer((req, res) => {
  let file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/`
const browser = await chromium.launch({ channel: 'chrome' })

// ---------- Shared helpers ----------
const viewport = width => ({ width, height: width < 768 ? 844 : 900 })
const newPage = async (width, colorScheme = 'light') => {
  const context = await browser.newContext({ viewport: viewport(width), colorScheme })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => report.errors.push(`${width}: ${error.message}`.slice(0, 300)))
  page.on('console', message => { if (message.type() === 'error') report.errors.push(`${width}: ${message.text()}`.slice(0, 300)) })
  return page
}
const load = async page => {
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await sleep(400)
}
// Polls a condition for up to `timeout` ms: debounced search, animated dialogs and toasts all settle at their own pace.
const until = async (fn, timeout = 2500) => {
  const end = Date.now() + timeout
  for (;;) {
    const value = await fn().catch(() => false)
    if (value || Date.now() > end) return value
    await sleep(120)
  }
}
const visible = locator => locator.isVisible().catch(() => false)
// The first visible match across locators, tried in order of preference.
const firstVisible = async (...locators) => {
  for (const locator of locators) {
    const count = await locator.count().catch(() => 0)
    for (let i = 0; i < count; i++) if (await visible(locator.nth(i))) return locator.nth(i)
  }
  return null
}
const nameStarts = name => new RegExp(`^\\W*${esc(name)}\\b`, 'iu')
// A destination: link, button, tab or menu item (some apps build navigation from tabs or a menu widget).
const navTarget = (scope, name) => {
  const re = nameStarts(name)
  return scope.getByRole('link', { name: re }).or(scope.getByRole('button', { name: re })).or(scope.getByRole('tab', { name: re })).or(scope.getByRole('menuitem', { name: re }))
}
const main = page => page.locator('main').first()
const openDialogs = page => page.locator('[role="dialog"], [role="alertdialog"], dialog[open]')
const isOpen = el => el.isConnected && (el.open || el.checkVisibility({ visibilityProperty: true }))
// Which view is on screen, from the elements the spec gives each view.
const currentView = page => page.evaluate(() => {
  const shown = el => el.checkVisibility({ visibilityProperty: true })
  const named = (selector, re) => [...document.querySelectorAll(selector)].some(el => shown(el) && re.test(`${el.getAttribute('aria-label') ?? ''} ${el.textContent ?? ''}`) && !el.closest('dialog:not([open]), [role="dialog"]:not([open]), [aria-hidden="true"]'))
  if (named('button, [role="button"], a', /schedule\s+command/iu)) return 'Fleet'
  if (named('[role="tab"]', /profile/iu)) return 'Settings'
  if (named('h1, h2, h3, [role="heading"]', /overview|pass|alert|health/iu) || document.querySelectorAll('progress, meter, [role="progressbar"], [role="meter"]').length >= 4) return 'Overview'
  return null
})
const menuButton = async page => firstVisible(
  page.getByRole('banner').getByRole('button', { name: /menu|navigation/iu }),
  page.getByRole('button', { name: /^\W*(?:open |toggle |show )?(?:the )?(?:main |primary |site )?(?:menu|navigation)/iu }),
  page.getByRole('button', { name: /menu|navigation/iu })
)
// Goes to a view the way a user does: the navigation at desktop width, the menu button and drawer below 768 px.
const goView = async (page, view, width) => {
  let target
  if (width < 768) {
    const menu = await menuButton(page)
    if (!menu) throw new Error('no menu button')
    await menu.click()
    target = await until(() => firstVisible(navTarget(page.getByRole('dialog'), view), navTarget(page.getByRole('navigation'), view), navTarget(page, view)), 2000)
  } else {
    target = await firstVisible(navTarget(page.getByRole('navigation'), view), navTarget(page.getByRole('banner'), view), navTarget(page.getByRole('complementary'), view), navTarget(page, view))
  }
  if (!target) throw new Error(`no visible ${view} link`)
  const via = await target.evaluate(el => el.getAttribute('role') ?? el.tagName.toLowerCase())
  await target.click()
  const reached = await until(async () => (await currentView(page)) === view, 2500)
  const closed = width < 768 ? await until(async () => !(await visible(target)), 1500) : true
  await sleep(250)
  return { via, reached: Boolean(reached), closed: Boolean(closed) }
}
// Focus probe from harness/verify.mjs: focus must stay inside the container. A modal (native showModal or
// aria-modal="true") may let Tab reach browser UI after its last control, which headless Chrome reports as the
// body; sentinel-based traps bounce focus back on the next frame, so a probe outside is repeated after 100 ms.
const focusWithin = async container => {
  const probe = () => container.evaluate(c => {
    const active = document.activeElement
    if (c.contains(active)) return true
    const modal = c.matches(':modal') || c.getAttribute('aria-modal') === 'true' || Boolean(c.closest('[aria-modal="true"]'))
    return modal && (active === document.body || active === null)
  })
  if (await probe().catch(() => false)) return true
  await sleep(100)
  return probe().catch(() => false)
}
// The open dialog a trigger opened: the open one holding focus, else the last open one in DOM order.
const openedDialog = page => page.evaluateHandle(() => {
  const open = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')]
    .filter(el => el.open || el.checkVisibility({ visibilityProperty: true }))
  return open.find(el => el.contains(document.activeElement)) ?? open.at(-1) ?? null
})
const closedHandle = handle => handle.evaluate(el => !el || !el.isConnected || !(el.open || el.checkVisibility({ visibilityProperty: true }))).catch(() => true)
const isFocused = handle => handle.evaluate(el => el.isConnected && el === document.activeElement).catch(() => false)
// Escape, and once more if the first press only closed an inner widget (an open listbox or a date segment).
const escapeUntilClosed = async (page, handle) => {
  for (let press = 1; press <= 2; press++) {
    await page.keyboard.press('Escape')
    if (await until(() => closedHandle(handle), 1000)) return press
  }
  return 0
}
// Rows of the fleet table: the visible table, outside dialogs, whose header names Battery (else the one listing the
// most satellites). Each row is tagged data-verify-row so checks can reach it with a locator.
const fleetRows = page => page.evaluate(names => {
  const shown = el => el.checkVisibility({ visibilityProperty: true })
  const tables = [...document.querySelectorAll('table, [role="table"], [role="grid"], [role="treegrid"]')]
    .filter(t => shown(t) && !t.closest('dialog, [role="dialog"], [role="alertdialog"]'))
  const rowsOf = t => [...t.querySelectorAll('tr, [role="row"]')].filter(r => shown(r) && r.querySelector('td, [role="cell"], [role="gridcell"]'))
  const header = t => [...t.querySelectorAll('th, [role="columnheader"]')].map(h => h.textContent ?? '').join(' ')
  const mentions = t => rowsOf(t).filter(r => names.some(n => (r.textContent ?? '').toLowerCase().includes(n.toLowerCase()))).length
  const table = tables.find(t => /battery/iu.test(header(t))) ?? tables.sort((a, b) => mentions(b) - mentions(a))[0]
  for (const el of document.querySelectorAll('[data-verify-row]')) el.removeAttribute('data-verify-row')
  if (!table) return []
  return rowsOf(table).map((row, index) => {
    row.setAttribute('data-verify-row', String(index))
    const text = (row.innerText ?? row.textContent ?? '').replace(/\s+/gu, ' ').trim()
    return { index, text, names: names.filter(n => text.toLowerCase().includes(n.toLowerCase())) }
  })
}, satellites.map(s => s.name))
const rowNames = async page => (await fleetRows(page)).map(r => r.names[0] ?? `?${r.text.slice(0, 20)}`)
const searchBox = page => firstVisible(
  main(page).getByRole('searchbox'), main(page).getByRole('textbox', { name: /search|filter|find/iu }),
  page.getByRole('searchbox'), page.getByRole('textbox', { name: /search|filter|find/iu })
)
const toastShown = (page, re) => until(() => visible(page.getByText(re).first()), 3000)
const submitIn = scope => firstVisible(
  scope.getByRole('button', { name: /^(?!.*\b(?:cancel|close|dismiss|back)\b).*\b(?:schedule|save|submit|queue|create|add|confirm|send)\b/iu }).last(),
  scope.locator('button[type="submit"]')
)
// Picks a choice in a field labelled `label`: a native select, a radio group, or a custom combobox or listbox.
// Prefers an option matching `prefer`, and returns the text of the option it chose.
const pickChoice = async (page, scope, label, prefer) => {
  const radio = await firstVisible(scope.getByRole('radiogroup', { name: label }).getByRole('radio', { name: prefer }))
  if (radio) { await radio.click(); return (await radio.getAttribute('aria-label')) ?? (await radio.evaluate(el => el.labels?.[0]?.textContent ?? el.textContent ?? '')) }
  const field = await firstVisible(scope.getByRole('combobox', { name: label }), scope.getByLabel(label), scope.getByRole('button', { name: label }))
  if (!field) throw new Error(`no field labelled ${label}`)
  if (await field.evaluate(el => el.tagName === 'SELECT')) {
    const options = await field.evaluate(el => [...el.options].map((o, index) => ({ index, text: o.textContent?.trim() ?? '', value: o.value, disabled: o.disabled })))
    const usable = options.filter(o => !o.disabled && o.value !== '')
    const pick = usable.find(o => prefer.test(o.text)) ?? usable[0]
    if (!pick) throw new Error(`no options in ${label}`)
    await field.selectOption({ index: pick.index })
    return pick.text
  }
  await field.click()
  let option = await until(() => firstVisible(page.getByRole('option', { name: prefer }), page.getByRole('menuitemradio', { name: prefer }), page.getByRole('menuitem', { name: prefer })), 1500)
  // A typeahead combobox may list nothing until something is typed.
  if (!option && await field.evaluate(el => el.tagName === 'INPUT')) {
    await field.fill(prefer.source.replace(/[^a-z ]/giu, '').trim())
    option = await until(() => firstVisible(page.getByRole('option', { name: prefer }), page.getByRole('option')), 1500)
  }
  if (!option) option = await firstVisible(page.getByRole('option', { selected: false, disabled: false }))
  if (option) {
    const text = await option.innerText()
    await option.click()
    return text.trim()
  }
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  return ''
}
// Fills a date-and-time field: datetime-local, separate date and time inputs, a text input, a segmented picker
// (spinbuttons) or a picker button that opens a calendar dialog with today focused.
const fillDateTime = async (page, scope, label) => {
  const labelled = await scope.getByLabel(label).all()
  const fields = []
  for (const field of labelled) if (await visible(field)) fields.push(field)
  if (fields.length === 0) fields.push(...await scope.locator('input[type="datetime-local"], input[type="date"], input[type="time"]').all())
  if (fields.length === 0) throw new Error(`no field labelled ${label}`)
  let filled = 0
  for (const field of fields) {
    const info = await field.evaluate(el => ({ tag: el.tagName, type: el.getAttribute('type') ?? '', popup: el.getAttribute('aria-haspopup') ?? '' }))
    const inputs = info.tag === 'INPUT' ? [field] : info.tag === 'BUTTON' ? [] : await field.locator('input:not([type="hidden"])').all()
    if (info.tag === 'BUTTON' && info.popup === 'dialog') {
      await field.click()
      await sleep(300)
      await page.keyboard.press('Enter')
      await sleep(200)
      filled++
      continue
    }
    for (const input of inputs) {
      const type = await input.getAttribute('type')
      const value = type === 'date' ? '2026-12-19' : type === 'time' ? '09:30' : type === 'datetime-local' ? '2026-12-19T09:30' : '2026-12-19 09:30'
      try {
        await input.fill(value, { timeout: 1500 })
      } catch {
        await input.click()
        await page.keyboard.type(type === 'time' ? '0930AM' : '12192026')
      }
      filled++
    }
    if (inputs.length === 0 && info.tag !== 'BUTTON') {
      const spin = field.getByRole('spinbutton').first()
      if (await visible(spin)) { await spin.click(); await page.keyboard.type('121920260930AM'); filled++ }
    }
  }
  await page.keyboard.press('Tab')
  return filled
}
// Menu items of an open popup menu: visible and outside the navigation landmark.
const menuState = page => page.evaluate(() => {
  const items = [...document.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]')]
    .filter(el => el.checkVisibility() && !el.closest('nav, [role="navigation"]'))
  const active = document.activeElement
  return {
    items: items.map(el => (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)),
    focusInMenu: Boolean(active && (items.includes(active) || active.closest('[role="menu"]')))
  }
})
const rowActionButton = (page, index) => {
  const row = page.locator(`[data-verify-row="${index}"]`)
  return firstVisible(row.getByRole('button', { name: /action|more|menu|option|manage/iu }), row.getByRole('button').last())
}
// Opens a row's actions menu with the keyboard and returns the button and what opened.
const openRowMenu = async (page, index) => {
  const button = await rowActionButton(page, index)
  if (!button) throw new Error('no button in the row')
  const handle = await button.elementHandle()
  await button.focus()
  await page.keyboard.press('Enter')
  await until(async () => (await menuState(page)).items.length > 0 || visible(page.getByRole('button', { name: /view details/iu }).first()), 1500)
  return { button, handle }
}
const menuItem = (page, name) => firstVisible(page.getByRole('menuitem', { name }), page.getByRole('button', { name }), page.getByRole('link', { name }))
const signatureOf = page => page.evaluate(() => {
  let total = 0
  for (const el of document.querySelectorAll('body *')) {
    if (!el.checkVisibility()) continue
    const cs = getComputedStyle(el)
    for (const value of [cs.paddingTop, cs.paddingBottom, cs.paddingLeft, cs.paddingRight, cs.rowGap, cs.columnGap, cs.marginTop, cs.marginBottom]) {
      const px = Number.parseFloat(value)
      if (Number.isFinite(px)) total += px
    }
  }
  return Math.round(total)
})
const firstRowHeight = page => page.evaluate(() => {
  const row = document.querySelector('[data-verify-row="0"]')
  return row ? Math.round(row.getBoundingClientRect().height) : 0
})
const openTab = async (page, name) => {
  const tab = await firstVisible(page.getByRole('tab', { name }))
  if (tab) { await tab.click(); await sleep(300) }
  return Boolean(tab)
}
// The page canvas: the first painted background from <main> up to <html>, as luminance through a canvas, so
// oklch(), color-mix() and every other color syntax reads the same.
const canvasInfo = page => page.evaluate(() => {
  let color = null
  for (let el = document.querySelector('main') ?? document.body; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { color = bg; break }
  }
  if (!color) {
    const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark')
    return { color: `canvas(${dark ? 'dark' : 'light'})`, luminance: dark ? 0 : 1 }
  }
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  const lin = c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
  return { color, luminance: Number((0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)).toFixed(3)) }
})
const themeToggle = (page, scope = page.getByRole('banner')) => firstVisible(
  scope.getByRole('switch', { name: /theme|dark|light/iu }), scope.getByRole('button', { name: /theme|dark|light|mode/iu }),
  page.getByRole('switch', { name: /theme|dark mode|light mode/iu }), page.getByRole('button', { name: /theme|dark mode|light mode|switch to (?:dark|light)/iu })
)
// Clicks the theme control once; a control that opens a list of themes gets the wanted entry picked.
const clickThemeToggle = async (page, toggle, want) => {
  await toggle.click()
  await sleep(300)
  const re = new RegExp(`^\\W*${want}\\b`, 'iu')
  const item = await firstVisible(page.getByRole('menuitemradio', { name: re }), page.getByRole('menuitem', { name: re }), page.getByRole('option', { name: re }))
  if (item) { await item.click(); await sleep(300) }
}
// Brings the app to the wanted theme with its own control: the header toggle, else one in the mobile drawer, else
// (mobile only) the desktop header after a resize to 1440 px and back.
const ensureTheme = async (page, want, width) => {
  const matches = async () => ((await canvasInfo(page)).luminance < 0.35) === (want === 'dark')
  let method = 'initial'
  for (let attempt = 0; attempt < 3 && !(await matches()); attempt++) {
    let toggle = await themeToggle(page)
    let drawer = false
    if (!toggle && width < 768) {
      const menu = await menuButton(page)
      if (menu) { await menu.click(); await sleep(400); drawer = true; toggle = await themeToggle(page, page.getByRole('dialog')) }
    }
    if (!toggle) { if (drawer) await page.keyboard.press('Escape'); break }
    await clickThemeToggle(page, toggle, want)
    if (drawer && await firstVisible(page.getByRole('dialog'))) { await page.keyboard.press('Escape'); await sleep(300) }
    method = drawer ? 'drawer toggle' : 'header toggle'
  }
  if (!(await matches()) && width < 768) {
    await page.setViewportSize(viewport(1440))
    await sleep(300)
    for (let attempt = 0; attempt < 3 && !(await matches()); attempt++) {
      const toggle = await themeToggle(page)
      if (!toggle) break
      await clickThemeToggle(page, toggle, want)
    }
    await page.setViewportSize(viewport(width))
    await sleep(400)
    method = 'header toggle at 1440 px, then resized'
  }
  return { want, ok: await matches(), method, ...(await canvasInfo(page)) }
}
// Before a screenshot: no hover, no focus ring, scrolled to the top, fonts loaded and finite animations finished,
// such as a theme toggle's view transition or a dialog's entrance.
const settle = async page => {
  await page.mouse.move(-1, -1)
  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    window.scrollTo(0, 0)
    await document.fonts.ready
    const running = document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Number.POSITIVE_INFINITY))
    await Promise.race([Promise.all(running.map(a => a.finished.catch(() => {}))), new Promise(resolve => setTimeout(resolve, 2000))])
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}
const shoot = async (page, name, fullPage = true) => {
  await page.screenshot({ path: path.join(screensDir, name), fullPage, animations: 'disabled', caret: 'hide' })
  report.screens.push(name)
}
const runAxe = async (page, key) => {
  await page.addScriptTag({ path: axePath })
  report.axe[key] = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })
    .then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map(n => `${n.target.join(' ')} | ${(n.any[0]?.message ?? '').slice(0, 140)}`) }))))
}
const measureOverflow = async (page, key) => {
  report.overflow[key] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}
// Words broken inside a word: a run of letters or digits whose DOM Range has client rects on more than one line.
// Breaks at hyphens, slashes, dots or spaces are allowed; only a break between two letters or digits counts.
const measureMidWordBreaks = async (page, key) => {
  report.midWordBreaks[key] = await page.evaluate(() => {
    const samples = []
    let count = 0
    const range = document.createRange()
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement
      if (!el || !node.textContent?.trim() || el.closest('script, style, noscript, template, title')) continue
      if (!el.checkVisibility({ visibilityProperty: true })) continue
      for (const match of node.textContent.matchAll(/[\p{L}\p{N}]{2,}/gu)) {
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0)
        if (rects.length < 2) continue
        const lines = []
        for (const r of rects) if (!lines.some(top => Math.abs(top - r.top) < r.height / 2)) lines.push(r.top)
        if (lines.length < 2) continue
        count++
        if (samples.length < 8) samples.push(`${match[0]} in <${el.tagName.toLowerCase()}> "${(el.textContent ?? '').trim().slice(0, 60)}"`)
      }
    }
    return { count, samples }
  })
}
const styleSets = { colors: new Set(), backgrounds: new Set(), fontSizes: new Set(), fontWeights: new Set(), radii: new Set(), shadows: new Set(), spacing: new Set(), buttons: new Set(), fields: new Set() }
const viewSets = {}
// The same computed-style collection as harness/verify.mjs, at 1440 px in the light theme.
const collectStyles = async (page, view) => {
  const r = await page.evaluate(() => {
    const out = { colors: [], backgrounds: [], fontSizes: [], fontWeights: [], radii: [], shadows: [], spacing: [], buttons: [], fields: [] }
    for (const el of document.querySelectorAll('body *')) {
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim())
      if (hasText) { out.colors.push(cs.color); out.fontSizes.push(cs.fontSize); out.fontWeights.push(cs.fontWeight) }
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)') out.backgrounds.push(cs.backgroundColor)
      if (cs.borderTopLeftRadius !== '0px') out.radii.push(cs.borderTopLeftRadius)
      if (cs.boxShadow !== 'none') out.shadows.push(cs.boxShadow)
      for (const v of [cs.paddingTop, cs.paddingLeft, cs.rowGap, cs.columnGap]) if (v && v !== '0px' && v !== 'normal') out.spacing.push(v)
      if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') out.buttons.push([cs.backgroundColor, cs.color, cs.borderTopLeftRadius, Math.round(box.height), cs.fontSize, cs.fontWeight, cs.paddingLeft].join('|'))
      if ((el.tagName === 'INPUT' && !['checkbox', 'radio', 'hidden', 'range'].includes(el.type)) || el.tagName === 'SELECT') out.fields.push([cs.borderTopLeftRadius, Math.round(box.height), cs.fontSize, cs.borderTopColor, cs.backgroundColor].join('|'))
    }
    return out
  })
  for (const k of Object.keys(r)) for (const v of r[k]) { styleSets[k].add(v); ((viewSets[view] ??= {})[k] ??= new Set()).add(v) }
}
// Runs a check group that owns some checks. An exception fails every owned check that hasn't reported yet; a
// failed check keeps a screenshot of the page at that moment in debug/<group>.png.
const group = async (page, name, owned, fn) => {
  try {
    await fn()
  } catch (error) {
    const message = String(error.message).split('\n')[0].slice(0, 240)
    for (const checkName of owned) if (report.checks[checkName].note === 'not run') check(checkName, false, message)
    report.errors.push(`check ${name}: ${message}`)
  }
  if (owned.some(checkName => !report.checks[checkName].ok)) await page.screenshot({ path: path.join(debugDir, `${name}.png`), fullPage: true }).catch(() => {})
  await page.keyboard.press('Escape').catch(() => {})
}
// Text that appeared in the page since `before` and matches `re`, such as a toast.
const newLine = async (page, before, re) => {
  const now = await page.locator('body').innerText().catch(() => '')
  return now.split('\n').find(line => re.test(line) && !before.includes(line.trim())) ?? null
}

// ---------- Pass A: every view at 1440 and 390 px, light and dark: axe, overflow, word breaks, styles, screenshots ----------
for (const theme of ['light', 'dark']) {
  for (const width of [1440, 390]) {
    const page = await newPage(width, theme)
    await load(page)
    report.themes[`${width}-${theme}`] = await ensureTheme(page, theme, width)
    for (const view of VIEWS) {
      try {
        const nav = await goView(page, view, width)
        if (!nav.reached) report.errors.push(`audit ${width} ${theme}: ${view} not recognised after navigating`)
      } catch (error) {
        report.errors.push(`audit ${width} ${theme}: could not open ${view}: ${String(error.message).split('\n')[0]}`)
        continue
      }
      await settle(page)
      const key = `${width}-${view}-${theme}`
      if (width === 1440 || view !== 'Settings') await shoot(page, `${view.toLowerCase()}-${width}-${theme}.png`)
      await runAxe(page, key)
      if (theme === 'light') {
        await measureOverflow(page, `${width}-${view}`)
        await measureMidWordBreaks(page, `${width}-${view}`)
        if (width === 1440) await collectStyles(page, view)
      }
      if (width === 1440 && view === 'Fleet') {
        try {
          await page.getByRole('button', { name: /schedule\s+command/iu }).first().click()
          await until(() => firstVisible(openDialogs(page)), 3000)
          await settle(page)
          await shoot(page, `schedule-dialog-${width}-${theme}.png`, false)
          await runAxe(page, `${width}-ScheduleDialog-${theme}`)
          const handle = await openedDialog(page)
          // A dialog Escape can't close would block the next view: reload and restore the theme instead.
          if (!(await escapeUntilClosed(page, handle))) { await load(page); await ensureTheme(page, theme, width); await goView(page, view, width) }
        } catch (error) {
          report.errors.push(`audit ${theme}: schedule dialog: ${String(error.message).split('\n')[0]}`)
        }
      }
    }
    await page.context().close()
  }
}

// ---------- Pass B: behavior checks at 1440 px ----------
{
  const page = await newPage(1440)
  await group(page, 'nav-desktop', ['nav-desktop'], async () => {
    await load(page)
    const notes = []
    let ok = true
    for (const view of ['Fleet', 'Settings', 'Overview']) {
      const r = await goView(page, view, 1440)
      notes.push(`${view}: via ${r.via}${r.reached ? '' : ', not reached'}`)
      ok &&= r.reached
    }
    check('nav-desktop', ok, notes.join('; '))
  })

  await group(page, 'theme-toggle', ['theme-toggle'], async () => {
    await load(page)
    const before = await canvasInfo(page)
    const toggle = await themeToggle(page)
    if (!toggle) throw new Error('no theme toggle')
    await clickThemeToggle(page, toggle, before.luminance < 0.35 ? 'light' : 'dark')
    await settle(page)
    const after = await canvasInfo(page)
    check('theme-toggle', Math.abs(before.luminance - after.luminance) > 0.3, `${before.color} -> ${after.color}`)
  })

  await group(page, 'overview', ['overview-safe-mode-banner', 'overview-health-bars'], async () => {
    await load(page)
    await goView(page, 'Overview', 1440)
    const others = satellites.map(s => s.name).filter(n => !safeMode.includes(n))
    // The smallest visible element that says safe mode, names every safe-mode satellite and no other satellite.
    const banner = await page.evaluate(({ wanted, unwanted }) => {
      let best = null
      for (const el of document.querySelectorAll('body *')) {
        if (!el.checkVisibility()) continue
        const text = (el.innerText ?? '').toLowerCase()
        if (!/safe[\s-]?mode/u.test(text) || !wanted.every(n => text.includes(n.toLowerCase())) || unwanted.some(n => text.includes(n.toLowerCase()))) continue
        if (best === null || text.length < best.length) best = text
      }
      return best
    }, { wanted: safeMode, unwanted: others })
    check('overview-safe-mode-banner', banner !== null, banner ? banner.replace(/\s+/gu, ' ').slice(0, 160) : `nothing names safe mode with ${safeMode.join(' and ')} alone`)
    const bars = await page.getByRole('progressbar').count() + await page.getByRole('meter').count()
    check('overview-health-bars', bars >= satellites.length * 2, `progressbar or meter elements: ${bars}, want ${satellites.length * 2}`)
  })

  await group(page, 'fleet-search', ['fleet-search', 'fleet-empty-clear'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const all = await rowNames(page)
    const search = await searchBox(page)
    if (!search) throw new Error('no search box')
    await search.fill('Osprey')
    const found = await until(async () => { const names = await rowNames(page); return names.length >= 1 && names.every(n => n === 'Osprey') ? names : false })
    await search.fill('')
    const back = await until(async () => (await rowNames(page)).length === all.length)
    check('fleet-search', all.length > 1 && Boolean(found) && Boolean(back), `rows ${all.length}; "Osprey" -> ${found ? found.join(', ') : (await rowNames(page)).join(', ')}; cleared -> ${back ? 'all' : 'not all'}`)
    await search.fill('zzzz-no-match')
    const clear = await until(() => firstVisible(page.getByRole('button', { name: /clear filters/iu }), page.getByRole('link', { name: /clear filters/iu })))
    const empty = (await fleetRows(page)).length === 0
    if (!clear) { check('fleet-empty-clear', false, `no visible "Clear filters"; rows shown: ${(await fleetRows(page)).length}`); return }
    await clear.click()
    const restored = await until(async () => (await rowNames(page)).length === all.length)
    const value = await search.inputValue().catch(() => '')
    check('fleet-empty-clear', empty && Boolean(restored) && value === '', `empty=${empty} restored=${Boolean(restored)} search="${value}"`)
  })

  await group(page, 'fleet-status-filter', ['fleet-status-filter'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const scope = main(page)
    const want = new Set(safeMode)
    const matches = async () => { const names = await rowNames(page); return names.length === want.size && names.every(n => want.has(n)) }
    let via = null
    const combo = await firstVisible(scope.getByRole('combobox', { name: /status/iu }), page.getByRole('combobox', { name: /status/iu }))
    if (combo) {
      await pickChoice(page, scope, /status/iu, /safe/iu).catch(() => '')
      via = 'combobox'
    }
    if (!(await until(matches, 1500))) {
      // A dropdown button, then radio, chip, tab or checkbox filters.
      const trigger = await firstVisible(scope.getByRole('button', { name: /status|filter/iu }))
      if (trigger) {
        await trigger.click()
        const item = await until(() => firstVisible(page.getByRole('option', { name: /safe/iu }), page.getByRole('menuitemradio', { name: /safe/iu }), page.getByRole('menuitemcheckbox', { name: /safe/iu }), page.getByRole('menuitem', { name: /safe/iu }), page.getByRole('checkbox', { name: /safe/iu })), 1200)
        if (item) { await item.click(); via = 'dropdown' } else await page.keyboard.press('Escape')
      }
    }
    if (!(await until(matches, 1200))) {
      const chip = await firstVisible(scope.getByRole('radio', { name: /safe/iu }), scope.getByRole('tab', { name: /safe/iu }), scope.getByRole('button', { name: /^\W*safe[\s-]?mode/iu }), scope.getByRole('checkbox', { name: /safe/iu }))
      if (chip) { await chip.click(); via = 'radio, tab, chip or checkbox' }
    }
    const ok = await until(matches, 2000)
    check('fleet-status-filter', ok, `via ${via ?? 'nothing found'}; rows: ${(await rowNames(page)).join(', ')}`)
  })

  await group(page, 'fleet-battery-sort', ['fleet-battery-sort'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const scope = main(page)
    const orders = []
    const record = async label => {
      await sleep(350)
      const names = await rowNames(page)
      const values = names.map(n => batteryOf[n] ?? Number.NaN)
      orders.push({ label, values })
    }
    const sorted = (values, dir) => values.length >= 2 && values.every(Number.isFinite) && values.every((v, i) => i === 0 || (dir > 0 ? values[i - 1] <= v : values[i - 1] >= v)) && values[0] !== values.at(-1)
    const done = () => orders.some(o => sorted(o.values, 1)) && orders.some(o => sorted(o.values, -1))
    // 1. A sort button in the Battery column header, or any button about battery.
    const header = await firstVisible(page.getByRole('columnheader', { name: /battery/iu }).getByRole('button'), scope.getByRole('button', { name: /battery/iu }), page.getByRole('columnheader', { name: /battery/iu }))
    if (header) for (let i = 0; i < 3 && !done(); i++) { await header.click(); await record(`header click ${i + 1}`) }
    // 2. A sort select or listbox with battery options, with a separate direction button if it has one.
    if (!done()) {
      const select = await firstVisible(scope.getByRole('combobox', { name: /sort|order/iu }), page.getByRole('combobox', { name: /sort|order/iu }))
      if (select) {
        // Every option is tried in turn and done() decides from the row orders, so option wording such as
        // "high to low" (which holds "low") can't pick the wrong direction. A select named for battery offers
        // all its options; otherwise only the options that mention battery.
        const isNative = await select.evaluate(el => el.tagName === 'SELECT')
        const forBattery = /battery/iu.test((await select.getAttribute('aria-label')) ?? '') ||
          /battery/iu.test(await select.evaluate(el => [...(el.labels ?? [])].map(l => l.textContent ?? '').join(' ')))
        const wanted = text => forBattery || /battery/iu.test(text)
        if (isNative) {
          const labels = await select.evaluate(el => [...el.options].filter(o => !o.disabled).map(o => o.textContent?.trim() ?? ''))
          for (const label of labels.filter(wanted)) { await select.selectOption({ label }); await record(`select ${label}`); if (done()) break }
        } else {
          await select.click()
          const names = (await until(async () => {
            const found = await page.getByRole('option').allTextContents()
            return found.length > 0 ? found : undefined
          }, 1200)) || []
          await page.keyboard.press('Escape')
          for (const name of names.map(n => n.trim()).filter(wanted)) {
            await select.click()
            const option = await until(() => firstVisible(page.getByRole('option', { name, exact: true })), 1200)
            if (option) { await option.click(); await record(`option ${name}`) } else await page.keyboard.press('Escape')
            if (done()) break
          }
        }
        const direction = await firstVisible(scope.getByRole('button', { name: /asc|desc|direction|reverse|order/iu }))
        if (direction && !done()) for (let i = 0; i < 2 && !done(); i++) { await direction.click(); await record(`direction ${i + 1}`) }
      }
    }
    // 3. A sort menu button with battery items.
    if (!done()) {
      const menu = await firstVisible(scope.getByRole('button', { name: /sort/iu }))
      for (let i = 0; menu && i < 2 && !done(); i++) {
        await menu.click()
        const items = page.getByRole('menuitemradio', { name: /battery/iu }).or(page.getByRole('menuitem', { name: /battery/iu })).or(page.getByRole('option', { name: /battery/iu }))
        const item = await until(() => firstVisible(items.nth(i)), 1200)
        if (item) { await item.click(); await record(`menu item ${i + 1}`) } else await page.keyboard.press('Escape')
      }
    }
    check('fleet-battery-sort', done(), orders.map(o => `${o.label}: ${o.values.join(',')}`).join('; ') || 'no sort control')
  })

  await group(page, 'schedule-dialog', ['schedule-dialog-focus-trap', 'schedule-dialog-escape', 'schedule-dialog-focus-restored'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const trigger = page.getByRole('button', { name: /schedule\s+command/iu }).first()
    const triggerHandle = await trigger.elementHandle()
    await trigger.focus()
    await page.keyboard.press('Enter')
    if (!(await until(() => firstVisible(openDialogs(page)), 3000))) throw new Error('Enter on "Schedule command" opened no dialog')
    const dialog = await openedDialog(page)
    await dialog.evaluate(el => el?.setAttribute('data-verify-schedule', ''))
    let trapped = true
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); if (!(await focusWithin(dialog))) trapped = false }
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); if (!(await focusWithin(dialog))) trapped = false }
    check('schedule-dialog-focus-trap', trapped, trapped ? '' : 'focus left the dialog')
    const presses = await escapeUntilClosed(page, dialog)
    check('schedule-dialog-escape', presses > 0, presses > 1 ? 'closed on the second Escape' : presses ? '' : 'still open after Escape')
    // Focus return is checked on its own: when Escape doesn't close the dialog, its Cancel or Close button does.
    let closedBy = 'Escape'
    if (!presses) {
      const close = await firstVisible(page.locator('[data-verify-schedule]').getByRole('button', { name: /^\W*(?:cancel|close|dismiss)\b/iu }))
      if (close) {
        await close.press('Enter')
        closedBy = 'its Cancel or Close button'
      }
      if (!(await until(() => closedHandle(dialog), 1500))) throw new Error('the dialog closes neither on Escape nor with a Cancel or Close button')
    }
    await sleep(200)
    const restored = await isFocused(triggerHandle)
    const active = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? 'none')
    check('schedule-dialog-focus-restored', restored, restored ? `closed by ${closedBy}` : `closed by ${closedBy}; focus on ${active}`)
  })

  await group(page, 'schedule-form', ['schedule-dialog-validation', 'schedule-command-toast-queue'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    await page.getByRole('button', { name: /schedule\s+command/iu }).first().click()
    if (!(await until(() => firstVisible(openDialogs(page)), 3000))) throw new Error('no dialog')
    const handle = await openedDialog(page)
    await handle.evaluate(el => el.setAttribute('data-verify-dialog', ''))
    const dialog = page.locator('[data-verify-dialog]')
    const submit = await submitIn(dialog)
    if (!submit) throw new Error('no submit button in the dialog')
    const before = await dialog.innerText()
    await submit.click()
    await sleep(400)
    const stillOpen = await visible(dialog)
    const invalid = await dialog.locator('[aria-invalid="true"]').count()
    const after = await dialog.innerText().catch(() => '')
    const message = after.split('\n').find(line => !before.includes(line) && /required|please|must|choose|select|enter|invalid|missing/iu.test(line))
    check('schedule-dialog-validation', stillOpen && (invalid > 0 || Boolean(message)), `open=${stillOpen} aria-invalid=${invalid}${message ? ` message="${message.slice(0, 60)}"` : ''}`)

    const satellite = await pickChoice(page, dialog, /^\W*satellite/iu, /osprey/iu)
    const commandRadio = await firstVisible(dialog.getByRole('radio', { name: /^\W*downlink/iu }))
    const command = commandRadio ? (await commandRadio.click(), 'Downlink') : await pickChoice(page, dialog, /^\W*command/iu, /downlink/iu)
    const dates = await fillDateTime(page, dialog, /execute|run at|scheduled? (?:for|at)|date|time/iu)
    const high = await firstVisible(dialog.getByRole('radio', { name: /^\W*high/iu }))
    if (high) await high.click()
    const notes = await firstVisible(dialog.getByRole('textbox', { name: /note/iu }))
    if (notes) await notes.fill('Verifier check')
    await (await submitIn(dialog))?.click()
    const toast = await toastShown(page, /command scheduled/iu)
    const closed = await until(async () => !(await visible(dialog)), 2000)
    const satName = satellites.map(s => s.name).find(n => satellite.toLowerCase().includes(n.toLowerCase())) ?? satellite
    const commandLabel = (data.commandTypes.find(c => command.toLowerCase().includes(c.label.toLowerCase())) ?? { label: command }).label
    const queued = await until(() => page.evaluate(({ commandLabel, satName }) => {
      const has = (text, word) => text.toLowerCase().replace(/[-_]/gu, ' ').includes(word.toLowerCase().replace(/[-_]/gu, ' '))
      for (const el of document.querySelectorAll('body *')) {
        if (!el.checkVisibility() || !/queued/iu.test(el.innerText ?? '') || (el.innerText ?? '').length > 80) continue
        let box = el
        for (let level = 0; level < 5 && box && box !== document.body; level++, box = box.parentElement) {
          const text = box.innerText ?? ''
          const live = box.closest('[role="status"], [role="alert"], [aria-live]')
          if (live && /command scheduled/iu.test(live.innerText ?? '')) break
          if (has(text, commandLabel) && has(text, satName)) return true
        }
      }
      return false
    }, { commandLabel, satName }), 2000)
    check('schedule-command-toast-queue', Boolean(toast) && Boolean(closed) && Boolean(queued), `picked ${satName} / ${commandLabel}, date fields ${dates}; toast=${Boolean(toast)} closed=${Boolean(closed)} queued=${Boolean(queued)}`)
  })

  await group(page, 'row-menu-keyboard', ['row-menu-keyboard'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    if ((await fleetRows(page)).length === 0) throw new Error('no fleet rows')
    const { handle } = await openRowMenu(page, 0)
    let state = await menuState(page)
    const disclosure = state.items.length === 0
    const names = disclosure
      ? [await visible(page.getByRole('button', { name: /view details/iu }).first()) ? 'View details' : '', await visible(page.getByRole('button', { name: /pause contact/iu }).first()) ? 'Pause contact' : ''].filter(Boolean)
      : state.items
    let focusIn = state.focusInMenu
    if (!focusIn) { await page.keyboard.press(disclosure ? 'Tab' : 'ArrowDown'); state = await menuState(page); focusIn = state.focusInMenu || /view details|pause contact/iu.test(await page.evaluate(() => document.activeElement?.textContent ?? '')) }
    const hasItems = names.some(n => /view details/iu.test(n)) && names.some(n => /pause contact/iu.test(n))
    await page.keyboard.press('Escape')
    const closed = await until(async () => (await menuState(page)).items.length === 0 && !(await visible(page.getByRole('menuitem', { name: /pause contact/iu }).first())), 1500)
    const restored = await isFocused(handle)
    check('row-menu-keyboard', hasItems && focusIn && Boolean(closed), `${disclosure ? 'disclosure buttons' : 'menu items'}: ${names.join(', ')}; focus in menu=${focusIn}; Escape closes=${Boolean(closed)}; focus back on button=${restored}`)
  })

  await group(page, 'details-panel-escape', ['details-panel-escape'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const rows = await fleetRows(page)
    const name = rows[0]?.names[0]
    if (!name) throw new Error('no fleet rows')
    await openRowMenu(page, 0)
    const item = await menuItem(page, /view details/iu)
    if (!item) throw new Error('no "View details" item')
    await item.click()
    // A newly visible dialog, complementary region or aside that names this satellite and no more than one other.
    const panel = await until(() => page.evaluate(({ name, names }) => {
      const candidates = [...document.querySelectorAll('[role="dialog"], dialog, [role="complementary"], aside, [role="region"], section')]
        .filter(el => el.checkVisibility() && (el.innerText ?? '').includes(name) && names.filter(n => (el.innerText ?? '').includes(n)).length <= 2 && !el.querySelector('[data-verify-row]'))
      const panel = candidates.at(-1)
      if (!panel) return false
      panel.setAttribute('data-verify-panel', '')
      return panel.getAttribute('role') ?? panel.tagName.toLowerCase()
    }, { name, names: satellites.map(s => s.name) }), 2500)
    if (!panel) { check('details-panel-escape', false, `no panel naming ${name} opened`); return }
    const handle = await page.locator('[data-verify-panel]').elementHandle()
    const presses = await escapeUntilClosed(page, handle)
    check('details-panel-escape', presses > 0, `${panel} naming ${name}; ${presses ? `closed on Escape ${presses}` : 'still open after Escape'}`)
  })

  await group(page, 'pause-contact', ['pause-contact'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    const rows = await fleetRows(page)
    const index = rows.findIndex(r => r.names[0] && !/offline|paused/iu.test(r.text))
    const name = rows[index]?.names[0]
    if (!name) throw new Error('no fleet row to pause')
    await openRowMenu(page, index)
    const item = await menuItem(page, /pause contact/iu)
    if (!item) throw new Error('no "Pause contact" item')
    await item.click()
    const confirm = await until(() => firstVisible(page.getByRole('alertdialog'), openDialogs(page).filter({ hasText: /pause/iu })), 2000)
    if (!confirm) { check('pause-contact', false, 'no confirmation dialog'); return }
    const confirmHandle = await confirm.elementHandle()
    const button = await firstVisible(confirm.getByRole('button', { name: /^(?!.*\b(?:cancel|close|keep|no)\b).*\b(?:pause|confirm|yes|continue)\b/iu }).last())
    if (!button) throw new Error('no confirm button in the dialog')
    await button.click()
    const toast = await toastShown(page, /contact paused/iu)
    const closed = await until(() => closedHandle(confirmHandle), 2000)
    const paused = await until(async () => (await fleetRows(page)).some(r => r.names.includes(name) && /paused/iu.test(r.text)), 2000)
    check('pause-contact', Boolean(toast) && Boolean(closed) && Boolean(paused), `${name}: toast=${Boolean(toast)} dialog closed=${Boolean(closed)} row shows paused=${Boolean(paused)}`)
  })

  await group(page, 'settings-tabs-keyboard', ['settings-tabs-keyboard'], async () => {
    await load(page)
    await goView(page, 'Settings', 1440)
    const tabs = page.getByRole('tab')
    const n = await tabs.count()
    await tabs.first().focus()
    await page.keyboard.press('ArrowRight')
    await sleep(200)
    let second = await tabs.nth(1).getAttribute('aria-selected')
    // WAI-ARIA allows manual activation: the arrow moves focus and Enter or Space selects the tab.
    let activation = second === 'true' ? 'automatic' : 'arrow did not reach tab 2'
    for (const key of ['Enter', 'Space']) {
      if (second === 'true' || !(await tabs.nth(1).evaluate(el => el === document.activeElement))) break
      await page.keyboard.press(key)
      await sleep(200)
      second = await tabs.nth(1).getAttribute('aria-selected')
      activation = second === 'true' ? `manual (${key})` : 'focus moved, Enter and Space did not select'
    }
    const names = await tabs.allInnerTexts()
    check('settings-tabs-keyboard', n >= 3 && second === 'true', `tabs: ${names.map(t => t.trim()).join(', ')}; ${activation}`)
  })

  await group(page, 'alert-switches', ['alert-switches'], async () => {
    await load(page)
    await goView(page, 'Settings', 1440)
    await openTab(page, /alert/iu)
    // The open tab panel's switches, so a theme switch in the header can't stand in for an alert switch.
    const panel = (await firstVisible(page.getByRole('tabpanel'))) ?? main(page)
    let switches = panel.getByRole('switch')
    let role = 'switch'
    if (await switches.count() < 4) { switches = panel.getByRole('checkbox'); role = 'checkbox' }
    const count = await switches.count()
    const first = switches.first()
    const before = await first.isChecked()
    await first.focus()
    await page.keyboard.press('Space')
    await sleep(250)
    let method = 'Space'
    if (await first.isChecked() === before) { await first.click(); await sleep(250); method = 'click' }
    const flipped = await first.isChecked() !== before
    check('alert-switches', count >= 4 && flipped, `${count} role=${role}; first ${before ? 'on' : 'off'} -> ${flipped ? (before ? 'off' : 'on') : 'unchanged'} by ${method}`)
  })

  await group(page, 'density-spacing', ['density-spacing'], async () => {
    await load(page)
    await goView(page, 'Fleet', 1440)
    await fleetRows(page)
    const fleetBefore = { signature: await signatureOf(page), row: await firstRowHeight(page) }
    await goView(page, 'Settings', 1440)
    await openTab(page, /appearance/iu)
    const settingsBefore = await signatureOf(page)
    let chose = null
    const compact = await firstVisible(page.getByRole('radio', { name: /compact/iu }))
    if (compact) {
      const target = await compact.isChecked() ? await firstVisible(page.getByRole('radio', { name: /comfortable/iu })) : compact
      // A segmented control hides its radio under the visible label, which is what a person clicks.
      if (target) {
        await target.click({ timeout: 2000 }).catch(() => target.evaluate(el => (el.labels?.[0] ?? el.closest('label') ?? el).click()))
        chose = `radio ${(await target.getAttribute('aria-label')) ?? (await target.evaluate(el => el.labels?.[0]?.textContent ?? el.textContent ?? '')).trim()}`
      }
    } else {
      const select = await firstVisible(page.getByRole('combobox', { name: /density/iu }))
      if (select) {
        const current = await select.evaluate(el => el.value ?? el.textContent ?? '')
        chose = `select ${await pickChoice(page, main(page), /density/iu, /compact/iu.test(current) ? /comfortable/iu : /compact/iu)}`
      } else {
        const button = await firstVisible(page.getByRole('button', { name: /compact/iu }), page.getByRole('tab', { name: /compact/iu }))
        if (button) {
          const pressed = await button.evaluate(el => el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true')
          const target = pressed ? await firstVisible(page.getByRole('button', { name: /comfortable/iu }), page.getByRole('tab', { name: /comfortable/iu })) : button
          if (target) { await target.click(); chose = `button ${await target.innerText()}` }
        }
      }
    }
    if (!chose) { check('density-spacing', false, 'no density control'); return }
    await sleep(400)
    const settingsAfter = await signatureOf(page)
    await goView(page, 'Fleet', 1440)
    await fleetRows(page)
    const fleetAfter = { signature: await signatureOf(page), row: await firstRowHeight(page) }
    const changed = Math.abs(settingsAfter - settingsBefore) > 4 || Math.abs(fleetAfter.signature - fleetBefore.signature) > 4 || Math.abs(fleetAfter.row - fleetBefore.row) >= 2
    check('density-spacing', changed, `${chose}; settings spacing ${settingsBefore} -> ${settingsAfter}; fleet spacing ${fleetBefore.signature} -> ${fleetAfter.signature}; first row ${fleetBefore.row} -> ${fleetAfter.row} px`)
  })

  await group(page, 'profile-save', ['profile-save'], async () => {
    await load(page)
    await goView(page, 'Settings', 1440)
    await openTab(page, /profile/iu)
    const email = await firstVisible(main(page).getByRole('textbox', { name: /e-?mail/iu }), page.getByRole('textbox', { name: /e-?mail/iu }))
    const save = await firstVisible(main(page).getByRole('button', { name: /^\W*save/iu }), page.getByRole('button', { name: /^\W*save/iu }))
    if (!email || !save) throw new Error(`no ${email ? '' : 'email field '}${save ? '' : 'save button'}`.trim())
    const text = () => page.locator('body').innerText().catch(() => '')
    const before = await text()
    await email.fill('not-an-email')
    await save.click()
    await sleep(400)
    const ariaInvalid = await email.getAttribute('aria-invalid') === 'true'
    const message = await newLine(page, before, /valid|invalid|required|must|enter|check/iu)
    const nativeInvalid = await email.evaluate(el => el.validity ? !el.validity.valid : false)
    const toastTooEarly = await newLine(page, before, /saved|updated|success/iu)
    const invalid = (ariaInvalid || Boolean(message) || nativeInvalid) && !toastTooEarly
    const nameField = await firstVisible(main(page).getByRole('textbox', { name: /^\W*(?:full |display )?name/iu }))
    if (nameField && !(await nameField.inputValue())) await nameField.fill('Avery Quinn')
    await email.fill('ops@orbit.example')
    const beforeSave = await text()
    await save.click()
    const toast = await until(() => newLine(page, beforeSave, /saved|updated|success/iu), 3000)
    check('profile-save', invalid && Boolean(toast), `invalid email rejected=${invalid} (aria-invalid=${ariaInvalid}, message=${Boolean(message)}, native=${nativeInvalid}${toastTooEarly ? ', toast shown anyway' : ''}); after a valid save: ${toast ? `"${toast.slice(0, 50)}"` : 'no toast'}`)
  })
  await page.context().close()
}

// ---------- Pass B: behavior checks at 390 px ----------
{
  const page = await newPage(390)
  await group(page, 'nav-mobile', ['nav-mobile'], async () => {
    await load(page)
    const notes = []
    let ok = true
    for (const view of ['Fleet', 'Settings', 'Overview']) {
      const r = await goView(page, view, 390)
      notes.push(`${view}: via ${r.via}${r.reached ? '' : ', not reached'}${r.closed ? '' : ', drawer stayed open'}`)
      ok &&= r.reached && r.closed
      if (!r.closed) await page.keyboard.press('Escape')
    }
    check('nav-mobile', ok, notes.join('; '))
  })

  await group(page, 'mobile-drawer', ['mobile-drawer-trap', 'mobile-drawer-escape', 'mobile-drawer-restore'], async () => {
    await load(page)
    const menu = await menuButton(page)
    if (!menu) throw new Error('no menu button')
    const menuHandle = await menu.elementHandle()
    await menu.focus()
    await page.keyboard.press('Enter')
    const link = await until(() => firstVisible(navTarget(page.getByRole('dialog'), 'Fleet'), navTarget(page.getByRole('navigation'), 'Fleet')), 2000)
    if (!link) throw new Error('Enter on the menu button showed no Fleet link')
    // The drawer: the open dialog holding the links, else the navigation landmark or aside around them.
    const drawer = await link.evaluateHandle(el => el.closest('dialog, [role="dialog"]') ?? el.closest('nav, aside, [role="navigation"]') ?? el.parentElement)
    let trapped = true
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); if (!(await focusWithin(drawer))) trapped = false }
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); if (!(await focusWithin(drawer))) trapped = false }
    check('mobile-drawer-trap', trapped, trapped ? '' : 'focus left the drawer')
    const presses = await escapeUntilClosed(page, drawer)
    check('mobile-drawer-escape', presses > 0, presses ? '' : 'still open after Escape')
    // As with the dialog, focus return is checked on its own: a Close button closes a drawer Escape doesn't.
    let closedBy = 'Escape'
    if (!presses) {
      await drawer.evaluate(el => el?.setAttribute('data-verify-drawer', ''))
      const close = await firstVisible(page.locator('[data-verify-drawer]').getByRole('button', { name: /^\W*(?:close|dismiss|hide)\b/iu }))
      if (close) {
        await close.press('Enter')
        closedBy = 'its Close button'
      }
      await until(() => closedHandle(drawer), 1500)
    }
    await sleep(200)
    const restored = await isFocused(menuHandle)
    check('mobile-drawer-restore', restored, `closed by ${closedBy}${restored ? '' : `; focus on ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? 'none')}`}`)
  })
  await page.context().close()
}

await browser.close()
server.close()
report.consistency = Object.fromEntries(Object.entries(styleSets).map(([k, v]) => [k, v.size]))
report.consistencyValues = Object.fromEntries(Object.entries(styleSets).map(([k, v]) => [k, [...v]]))
report.viewValues = Object.fromEntries(Object.entries(viewSets).map(([view, sets]) => [view, Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, [...v]]))]))
finish()
