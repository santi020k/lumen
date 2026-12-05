// Usage: node verify.mjs <appDir> <outDir>
// Host-side verification of a built Fieldnote app: build, bundle size, code size, axe, overflow, keyboard behavior.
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

// 1. Build
try { execFileSync('pnpm', ['run', 'build'], { cwd: appDir, stdio: 'pipe' }); report.build = 'pass' } catch (e) { report.build = 'fail'; report.buildOutput = String(e.stdout).slice(-2000) }

// 2. Code + bundle size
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

// 3. Serve dist
const dist = path.join(appDir, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' }
const server = http.createServer((req, res) => {
  let p = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res)
})
await new Promise(r => server.listen(0, r))
const url = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({ channel: 'chrome' })
const nav = async (page, name) => {
  const target = page.getByRole('navigation').getByRole('link', { name: new RegExp(`^${name}$`, 'i') }).or(page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${name}$`, 'i') })).first()
  await target.click({ timeout: 3000 }); await page.waitForTimeout(250)
}
const axe = async (page, key) => {
  await page.addScriptTag({ path: axePath })
  const v = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.map(x => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, targets: x.nodes.slice(0, 5).map(n => `${n.target.join(' ')} | ${(n.any[0]?.message ?? '').slice(0, 140)}`) }))))
  report.axe[key] = v
}
const overflow = async (page, key) => { report.overflow[key] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) }
// Focus may not reach page content outside the open dialog. A native modal <dialog> (showModal) makes the page inert and lets
// Tab pass to browser UI after its last control; headless Chrome reports that as document.body, so body counts as contained.
const focusInside = page => page.evaluate(() => {
  const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(e => e.open || (e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'))
  const active = document.activeElement
  if (open.some(d => d.contains(active))) return true
  return Boolean(open.some(d => d.matches?.(':modal')) && (active === document.body || active === null))
})
// The page canvas: the first painted background from <main> up to <html>.
const canvasColor = page => page.evaluate(() => {
  for (let el = document.querySelector('main') ?? document.body; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg
  }
  // Nothing painted: the browser canvas follows the root color-scheme.
  return `canvas(${getComputedStyle(document.documentElement).colorScheme})`
})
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

for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }]) {
  const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => report.errors.push(`${vp.w}: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error') report.errors.push(`${vp.w}: ${m.text()}`) })
  await page.goto(url); await page.waitForTimeout(500)
  for (const view of ['Dashboard', 'Projects', 'Settings']) {
    await safe(`nav-${view}-${vp.w}`, async () => {
      if (vp.w < 768) {
        const menu = page.getByRole('button', { name: /menu|navigation/i }).first()
        await menu.click({ timeout: 3000 }); await page.waitForTimeout(300)
        await page.getByRole('dialog').getByRole('link', { name: new RegExp(`^${view}$`, 'i') }).or(page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${view}$`, 'i') })).or(page.getByRole('navigation').getByRole('link', { name: new RegExp(`^${view}$`, 'i') })).or(page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${view}$`, 'i') })).first().click({ timeout: 3000 })
        await page.waitForTimeout(300)
      } else await nav(page, view)
      check(`nav-${view}-${vp.w}`, true)
    })
    await page.screenshot({ path: path.join(outDir, `${vp.w}-${view.toLowerCase()}-light.png`), fullPage: true })
    if (vp.w === 1440) await collect(page)
    await axe(page, `${vp.w}-${view}-light`); await overflow(page, `${vp.w}-${view}`)
  }
  if (vp.w === 1440) {
    // Dark theme
    await safe('theme-toggle', async () => {
      await nav(page, 'Dashboard')
      const before = await canvasColor(page)
      await page.getByRole('button', { name: /theme|dark|light/i }).or(page.getByRole('switch', { name: /theme|dark/i })).first().click({ timeout: 3000 })
      await page.waitForTimeout(400)
      const after = await canvasColor(page)
      check('theme-toggle', before !== after, `${before} -> ${after}`)
      await page.screenshot({ path: path.join(outDir, '1440-dashboard-dark.png'), fullPage: true }); await axe(page, '1440-Dashboard-dark')
      await nav(page, 'Projects'); await axe(page, '1440-Projects-dark'); await page.screenshot({ path: path.join(outDir, '1440-projects-dark.png'), fullPage: true })
      await page.getByRole('button', { name: /theme|dark|light/i }).or(page.getByRole('switch', { name: /theme|dark/i })).first().click({ timeout: 3000 })
    })
    await nav(page, 'Projects').catch(() => {})
    const rows = () => page.locator('table tbody tr').count()
    await safe('dialog-focus-escape-restore', async () => {
      const trigger = page.getByRole('button', { name: /new project/i }).first()
      await trigger.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
      const dialog = page.getByRole('dialog').first(); await dialog.waitFor({ timeout: 3000 })
      let trapped = true
      for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); if (!(await focusInside(page))) trapped = false }
      for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); if (!(await focusInside(page))) trapped = false }
      await page.screenshot({ path: path.join(outDir, '1440-dialog.png') })
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      const closed = (await page.getByRole('dialog').count()) === 0 || !(await page.getByRole('dialog').first().isVisible())
      const restored = await trigger.evaluate(e => e === document.activeElement)
      check('dialog-focus-trap', trapped); check('dialog-escape-closes', closed); check('dialog-focus-restored', restored)
    })
    await safe('dialog-validation', async () => {
      await page.getByRole('button', { name: /new project/i }).first().click(); await page.waitForTimeout(300)
      const dialog = page.getByRole('dialog').first()
      await dialog.getByRole('button', { name: /create|save|add/i }).first().click(); await page.waitForTimeout(300)
      const stillOpen = await dialog.isVisible()
      const invalid = await dialog.locator('[aria-invalid="true"]').count()
      check('dialog-validation', stillOpen && invalid > 0, `open=${stillOpen} aria-invalid=${invalid}`)
      await page.screenshot({ path: path.join(outDir, '1440-dialog-validation.png') })
      const n0 = await rows()
      await dialog.getByRole('textbox', { name: /name/i }).first().fill('Benchmark project')
      await dialog.getByLabel(/due/i).first().fill('2027-04-01')
      const budget = dialog.getByLabel(/budget/i).first()
      if (await budget.count()) await budget.fill('1000')
      await dialog.getByRole('button', { name: /create|save|add/i }).first().click(); await page.waitForTimeout(500)
      const toast = await page.getByText(/project created/i).first().isVisible().catch(() => false)
      check('create-project', (await rows()) === n0 + 1 && toast, `rows ${n0}->${await rows()} toast=${toast}`)
      await page.screenshot({ path: path.join(outDir, '1440-toast.png') })
    })
    await safe('search-empty-clear', async () => {
      await page.keyboard.press('Escape').catch(() => {})
      const n0 = await rows()
      await page.getByRole('searchbox').or(page.getByRole('textbox', { name: /search/i })).first().fill('zzzz-no-match'); await page.waitForTimeout(300)
      const clear = page.getByRole('button', { name: /clear filters/i }).first()
      const visible = await clear.isVisible()
      await page.screenshot({ path: path.join(outDir, '1440-empty.png') })
      await clear.click(); await page.waitForTimeout(300)
      check('search-empty-clear', visible && (await rows()) === n0, `clear=${visible} rows=${await rows()}/${n0}`)
    })
    await safe('row-actions-menu', async () => {
      const btn = page.locator('table tbody tr').first().getByRole('button').last()
      await btn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300)
      const items = await page.getByRole('menuitem').count()
      await page.screenshot({ path: path.join(outDir, '1440-row-menu.png') })
      await page.keyboard.press('Escape'); await page.waitForTimeout(200)
      check('row-actions-menu', items >= 2, `menuitems=${items}`)
    })
    await safe('settings-tabs-keyboard', async () => {
      await nav(page, 'Settings')
      const tabs = page.getByRole('tab'); const n = await tabs.count()
      await tabs.first().focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200)
      const second = await tabs.nth(1).getAttribute('aria-selected')
      check('settings-tabs-keyboard', n >= 3 && second === 'true', `tabs=${n} secondSelected=${second}`)
      await tabs.nth(1).click(); await page.waitForTimeout(200)
      const switches = await page.getByRole('switch').count()
      check('notification-switches', switches >= 4, `switches=${switches}`)
      await page.screenshot({ path: path.join(outDir, '1440-settings-notifications.png'), fullPage: true })
    })
  } else {
    await safe('mobile-drawer', async () => {
      await nav(page, 'Dashboard').catch(() => {})
      const menu = page.getByRole('button', { name: /menu|navigation/i }).first()
      await menu.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
      await page.screenshot({ path: path.join(outDir, '390-drawer.png') })
      let trapped = true
      for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); if (!(await focusInside(page))) trapped = false }
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      const restored = await menu.evaluate(e => e === document.activeElement)
      check('mobile-drawer-trap', trapped); check('mobile-drawer-restore', restored)
    })
  }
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
