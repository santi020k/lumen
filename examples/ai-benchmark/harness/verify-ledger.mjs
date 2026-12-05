// Usage: node verify-ledger.mjs <appDir> <outDir>
// Host-side verification of the second-project round: Ledger, a one-page invoices app built in a fresh session.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import zlib from 'node:zlib'

const repo = process.env.LUMEN_REPO ?? new URL('../../..', import.meta.url).pathname
const require = createRequire(path.join(repo, 'package.json'))
const { chromium } = require('@playwright/test')
const axePath = path.join(repo, 'packages/elements/node_modules/axe-core/axe.min.js')
const [appDir, outDir] = process.argv.slice(2)
fs.mkdirSync(outDir, { recursive: true })
const report = { app: path.basename(appDir), checks: {}, axe: {}, overflow: {}, errors: [] }
const check = (name, ok, note = '') => { report.checks[name] = { ok, note } }

try { execFileSync('pnpm', ['run', 'build'], { cwd: appDir, stdio: 'pipe' }); report.build = 'pass' } catch (e) { report.build = 'fail'; report.buildOutput = String(e.stdout).slice(-2000) }

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
const src = walk(path.join(appDir, 'src')).filter(f => !f.endsWith('data.ts'))
const count = f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).length
report.code = { files: src.length, tsLines: src.filter(f => /\.tsx?$/.test(f)).reduce((a, f) => a + count(f), 0), cssLines: src.filter(f => f.endsWith('.css')).reduce((a, f) => a + count(f), 0) }
report.code.totalLines = report.code.tsLines + report.code.cssLines
if (report.build === 'pass') {
  const assets = walk(path.join(appDir, 'dist/assets'))
  const gz = ext => assets.filter(f => f.endsWith(ext)).reduce((a, f) => a + zlib.gzipSync(fs.readFileSync(f), { level: 9 }).length, 0)
  report.bundle = { jsGzipBytes: gz('.js'), cssGzipBytes: gz('.css') }
}

const dist = path.join(appDir, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' }
const server = http.createServer((req, res) => {
  let p = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res)
})
// Bind to the address the browser uses: a port picked on every interface can belong to another process on 127.0.0.1.
await new Promise(r => server.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({ channel: 'chrome' })
const axe = async (page, key) => {
  await page.addScriptTag({ path: axePath })
  report.axe[key] = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.map(x => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, targets: x.nodes.slice(0, 5).map(n => `${n.target.join(' ')} | ${(n.any[0]?.message ?? '').slice(0, 140)}`) }))))
}
const overflow = async (page, key) => { report.overflow[key] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) }
// The same focus-trap probe and dialog helpers as verify.mjs; see the comments there.
const focusInside = async page => {
  const probe = () => page.evaluate(() => {
    const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(e => e.open || e.checkVisibility({ visibilityProperty: true }))
    const active = document.activeElement
    if (open.some(d => d.contains(active))) return true
    return Boolean(open.some(d => d.matches(':modal') || d.getAttribute('aria-modal') === 'true') && (active === document.body || active === null))
  })
  if (await probe()) return true
  await page.waitForTimeout(100)
  return probe()
}
const openedDialog = page => page.evaluateHandle(() => {
  const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(e => e.open || e.checkVisibility({ visibilityProperty: true }))
  return open.find(d => d.contains(document.activeElement)) ?? open.at(-1) ?? null
})
const dialogClosed = handle => handle.evaluate(d => !d || !d.isConnected || !(d.open || d.checkVisibility({ visibilityProperty: true })))
const canvasColor = page => page.evaluate(() => {
  for (let el = document.querySelector('main') ?? document.body; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg
  }
  return `canvas(${getComputedStyle(document.documentElement).colorScheme})`
})
// The same computed-style collection as verify.mjs, so Ledger and Fieldnote values compare directly.
const styleSets = { colors: new Set(), backgrounds: new Set(), fontSizes: new Set(), fontWeights: new Set(), radii: new Set(), shadows: new Set(), spacing: new Set(), buttons: new Set(), fields: new Set() }
const collect = async page => {
  const r = await page.evaluate(() => {
    const out = { colors: [], backgrounds: [], fontSizes: [], fontWeights: [], radii: [], shadows: [], spacing: [], buttons: [], fields: [] }
    for (const el of document.querySelectorAll('body *')) {
      const box = el.getBoundingClientRect(); if (!box.width || !box.height) continue
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (hasText) { out.colors.push(cs.color); out.fontSizes.push(cs.fontSize); out.fontWeights.push(cs.fontWeight) }
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)') out.backgrounds.push(cs.backgroundColor)
      if (cs.borderTopLeftRadius !== '0px') out.radii.push(cs.borderTopLeftRadius)
      if (cs.boxShadow !== 'none') out.shadows.push(cs.boxShadow)
      for (const v of [cs.paddingTop, cs.paddingLeft, cs.rowGap, cs.columnGap]) if (v && v !== '0px' && v !== 'normal') out.spacing.push(v)
      const tag = el.tagName
      if (tag === 'BUTTON' || el.getAttribute('role') === 'button') out.buttons.push([cs.backgroundColor, cs.color, cs.borderTopLeftRadius, Math.round(box.height), cs.fontSize, cs.fontWeight, cs.paddingLeft].join('|'))
      if (tag === 'INPUT' && !['checkbox', 'radio', 'hidden', 'range'].includes(el.type) || tag === 'SELECT') out.fields.push([cs.borderTopLeftRadius, Math.round(box.height), cs.fontSize, cs.borderTopColor, cs.backgroundColor].join('|'))
    }
    return out
  })
  for (const k of Object.keys(r)) for (const v of r[k]) styleSets[k].add(v)
}
const safe = async (name, fn) => { try { await fn() } catch (e) { check(name, false, String(e.message).split('\n')[0].slice(0, 200)) } }
// Data table rows. A date picker's calendar grid is also a table, inside the dialog, so tables in dialogs don't count.
const dataRows = 'table:not(dialog table, [role="dialog"] table) tbody tr'
const fillDate = async (scope, label, value) => {
  const field = scope.getByLabel(label).first()
  // A date picker button (Lumen DatePicker) opens a calendar dialog with focus on a day; a keyboard user confirms it with Enter.
  if (await field.evaluate(e => e.tagName === 'BUTTON' && e.getAttribute('aria-haspopup') === 'dialog').catch(() => false)) {
    await field.click(); await scope.page().waitForTimeout(300)
    await scope.page().keyboard.press('Enter'); await scope.page().waitForTimeout(200)
  } else {
    try { await field.fill(value, { timeout: 1500 }) } catch {
      const [y, m, d] = value.split('-')
      await scope.getByRole('group', { name: label }).getByRole('spinbutton').first().click()
      await scope.page().keyboard.type(`${m}${d}${y}`)
    }
  }
  // Leave the field as a keyboard user would: pickers whose calendar stays open while typing (antd DatePicker) commit the
  // value and close instead of covering the submit button.
  await scope.page().keyboard.press('Tab')
}
// A labelled choice: a native select takes selectOption; a combobox or button opens a listbox. Click the first rendered option
// that is enabled and not already selected: a listbox can list its placeholder as the selected item (Base UI Select's
// null-valued "Select a client"), and choosing it leaves the field empty, so a user picks a real entry instead.
// Some libraries (antd) expose role=option only on a zero-size accessibility mirror and point aria-activedescendant at it, so
// when no option is rendered the keyboard picks one: ArrowDown then Enter on the focused combobox.
const choose = async (scope, label) => {
  const page = scope.page()
  const field = scope.getByLabel(label).first()
  if (await field.evaluate(e => e.tagName === 'SELECT')) { await field.selectOption({ index: 1 }); return }
  await field.click()
  const option = page.getByRole('option', { selected: false, disabled: false }).filter({ visible: true }).first()
  if (await option.waitFor({ timeout: 2000 }).then(() => true, () => false)) { await option.click(); return }
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(200)
}
// Before a page screenshot: no hover, no focus ring, scrolled to the top, and finished animations, such as a theme
// toggle's view transition. Without it, a capture taken right after an interaction shows a passing state, not the page.
const settle = page => Promise.all([page.mouse.move(-1, -1), page.evaluate(async () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  window.scrollTo(0, 0)
  const running = document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
  await Promise.race([Promise.all(running.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 2000))])
})])
// A failed check can leave an overlay open; close it so the next check starts from the page, not from the failure.
const dismissOverlays = async page => {
  for (let i = 0; i < 3 && await page.getByRole('dialog').or(page.getByRole('alertdialog')).first().isVisible().catch(() => false); i++) {
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  }
}

for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }]) {
  const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => report.errors.push(`${vp.w}: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error') report.errors.push(`${vp.w}: ${m.text()}`) })
  await page.goto(url); await page.waitForTimeout(500); await settle(page)
  await page.screenshot({ path: path.join(outDir, `${vp.w}-invoices-light.png`), fullPage: true })
  if (vp.w === 1440) await collect(page)
  await axe(page, `${vp.w}-Invoices-light`); await overflow(page, `${vp.w}-Invoices`)
  if (vp.w !== 1440) { await page.close(); continue }
  const rows = () => page.locator(dataRows).count()
  await safe('theme-toggle', async () => {
    const before = await canvasColor(page)
    const toggle = page.getByRole('button', { name: /theme|dark|light/i }).or(page.getByRole('switch', { name: /theme|dark/i })).first()
    await toggle.click({ timeout: 3000 }); await page.waitForTimeout(400); await settle(page)
    const after = await canvasColor(page)
    check('theme-toggle', before !== after, `${before} -> ${after}`)
    await page.screenshot({ path: path.join(outDir, '1440-invoices-dark.png'), fullPage: true }); await axe(page, '1440-Invoices-dark')
    await toggle.click({ timeout: 3000 }); await page.waitForTimeout(300)
  })
  await safe('dialog-focus-escape-restore', async () => {
    const trigger = page.getByRole('button', { name: /new invoice/i }).first()
    await trigger.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
    await page.getByRole('dialog').first().waitFor({ timeout: 3000 })
    const opened = await openedDialog(page)
    let trapped = true
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); if (!(await focusInside(page))) trapped = false }
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    const closed = await dialogClosed(opened)
    const restored = await trigger.evaluate(e => e === document.activeElement)
    check('dialog-focus-trap', trapped); check('dialog-escape-closes', closed); check('dialog-focus-restored', restored)
  })
  await safe('dialog-validation', async () => {
    await page.getByRole('button', { name: /new invoice/i }).first().click(); await page.waitForTimeout(300)
    const dialog = page.getByRole('dialog').first()
    await dialog.getByRole('button', { name: /create|save|add/i }).last().click(); await page.waitForTimeout(300)
    const invalid = await dialog.locator('[aria-invalid="true"]').count()
    check('dialog-validation', (await dialog.isVisible()) && invalid > 0, `aria-invalid=${invalid}`)
    // Its own check name, so a failure while filling the form can't overwrite the validation verdict above.
    await safe('create-invoice', async () => {
      const n0 = await rows()
      await choose(dialog, /client/i)
      await dialog.getByLabel(/amount/i).first().fill('1200')
      await fillDate(dialog, /due/i, '2027-02-01')
      await dialog.getByRole('button', { name: /create|save|add/i }).last().click(); await page.waitForTimeout(500)
      const toast = await page.getByText(/invoice created/i).first().isVisible().catch(() => false)
      check('create-invoice', (await rows()) === n0 + 1 && toast, `rows ${n0}->${await rows()} toast=${toast}`)
      await page.screenshot({ path: path.join(outDir, '1440-toast.png') })
    })
  })
  await safe('search-empty-clear', async () => {
    await dismissOverlays(page)
    const n0 = await rows()
    await page.getByRole('searchbox').or(page.getByRole('textbox', { name: /search/i })).first().fill('zzzz-no-match'); await page.waitForTimeout(300)
    const clear = page.getByRole('button', { name: /clear filters/i }).first()
    const visible = await clear.isVisible()
    await clear.click(); await page.waitForTimeout(300)
    check('search-empty-clear', visible && (await rows()) === n0, `clear=${visible} rows=${await rows()}/${n0}`)
  })
  await page.close()
}
await browser.close(); server.close()
const axeTotal = Object.values(report.axe).flat()
report.consistency = Object.fromEntries(Object.entries(styleSets).map(([k, v]) => [k, v.size]))
report.consistencyValues = Object.fromEntries(Object.entries(styleSets).map(([k, v]) => [k, [...v]]))
report.summary = {
  checksPassed: Object.values(report.checks).filter(c => c.ok).length, checksTotal: Object.keys(report.checks).length,
  axeViolationRules: [...new Set(axeTotal.map(v => v.id))], axeViolationNodes: axeTotal.reduce((a, v) => a + v.nodes, 0),
  maxOverflowPx: Math.max(...Object.values(report.overflow)), runtimeErrors: report.errors.length
}
fs.writeFileSync(path.join(outDir, 'verify.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify({ build: report.build, code: report.code, bundle: report.bundle, consistency: report.consistency, summary: report.summary, failed: Object.fromEntries(Object.entries(report.checks).filter(([, c]) => !c.ok)) }, null, 1))
