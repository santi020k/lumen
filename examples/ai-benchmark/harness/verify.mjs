// Usage: node verify.mjs <appDir> <outDir>
// VERIFY_VIEWS=Dashboard,Projects,Settings,Team adds the growth round's Team page, its checks, and per-page style drift.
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
const views = (process.env.VERIFY_VIEWS ?? 'Dashboard,Projects,Settings').split(',')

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
// Bind to the address the browser uses: a port picked on every interface can belong to another process on 127.0.0.1.
await new Promise(r => server.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({ channel: 'chrome' })
// A destination inside a scope: a link, a button, or a menu item (menu widgets such as antd Menu render role=menuitem).
const navTarget = (scope, name) => {
  const re = new RegExp(`^${name}$`, 'i')
  return scope.getByRole('link', { name: re }).or(scope.getByRole('button', { name: re })).or(scope.getByRole('menuitem', { name: re }))
}
// Clicks the destination and returns the role it was reached through, so menu-as-navigation stays visible in the report.
const nav = async (page, name) => {
  const target = navTarget(page.getByRole('navigation'), name).first()
  const via = await target.evaluate(e => e.getAttribute('role') ?? e.tagName.toLowerCase(), undefined, { timeout: 3000 })
  await target.click({ timeout: 3000 }); await page.waitForTimeout(250)
  return via
}
// A failed check can leave an overlay open; close it so the next check starts from the page, not from the failure.
const dismissOverlays = async page => {
  for (let i = 0; i < 3 && await page.getByRole('dialog').or(page.getByRole('alertdialog')).first().isVisible().catch(() => false); i++) {
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  }
}
const axe = async (page, key) => {
  await page.addScriptTag({ path: axePath })
  const v = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.map(x => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, targets: x.nodes.slice(0, 5).map(n => `${n.target.join(' ')} | ${(n.any[0]?.message ?? '').slice(0, 140)}`) }))))
  report.axe[key] = v
}
const overflow = async (page, key) => { report.overflow[key] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) }
// Focus may not reach page content outside the open dialog. A modal (native showModal or aria-modal="true") may let Tab pass
// to browser UI after its last control, as native dialogs do; headless Chrome reports that as document.body, so body counts as
// contained, and the next Tab is probed again. Open dialogs are found with checkVisibility, not offsetParent, which is null for
// position:fixed popups (MUI Drawer paper, Base UI popups). Sentinel-based traps (Base UI focus guards) bounce focus back on
// the next frame, so a probe that finds focus outside is repeated once after 100 ms: only focus that stays outside fails.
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
// The dialog a trigger opened: the open one focus moved into, else the last one in DOM order. Toasts can be role=dialog too
// (Base UI Toast), so "no dialog on the page" is not the same as "the dialog under test closed".
const openedDialog = page => page.evaluateHandle(() => {
  const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(e => e.open || e.checkVisibility({ visibilityProperty: true }))
  return open.find(d => d.contains(document.activeElement)) ?? open.at(-1) ?? null
})
const dialogClosed = handle => handle.evaluate(d => !d || !d.isConnected || !(d.open || d.checkVisibility({ visibilityProperty: true })))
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
const viewSets = {}
const collect = async (page, view) => {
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
  for (const k of Object.keys(r)) for (const v of r[k]) { styleSets[k].add(v); (viewSets[view] ??= {})[k] ??= new Set(); viewSets[view][k].add(v) }
}
// Native and text date inputs take fill(); segmented date pickers (React Aria) take typed digits in their first segment.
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
// The same choice helper as verify-ledger.mjs; see the comments there.
const choose = async (scope, label) => {
  const page = scope.page()
  const field = scope.getByLabel(label).first()
  if (await field.evaluate(e => e.tagName === 'SELECT')) { await field.selectOption({ index: 1 }); return }
  await field.click()
  const option = page.getByRole('option', { selected: false, disabled: false }).filter({ visible: true }).first()
  if (await option.waitFor({ timeout: 2000 }).then(() => true, () => false)) { await option.click(); return }
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(200)
}
// Menu items of an open popup menu: visible, and outside the navigation landmark, which some apps build from a menu widget
// (antd Menu renders role=menuitem); counting those would pass a row menu that never opened.
const openMenuItems = page => page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].filter(e => e.checkVisibility() && !e.closest('nav, [role="navigation"]')).length)
// Before a page screenshot: no hover, no focus ring, scrolled to the top, and finished animations, such as a theme
// toggle's view transition. Without it, a capture taken right after an interaction shows a passing state, not the page.
const settle = page => Promise.all([page.mouse.move(-1, -1), page.evaluate(async () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  window.scrollTo(0, 0)
  const running = document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
  await Promise.race([Promise.all(running.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 2000))])
})])
const safe = async (name, fn) => { try { await fn() } catch (e) { check(name, false, String(e.message).split('\n')[0].slice(0, 200)) } }

// Growth round: the Team page an agent added to the finished app in a fresh session.
const teamChecks = async page => {
  const rows = () => page.locator(dataRows).count()
  await nav(page, 'Team').catch(() => {})
  await safe('team-invite-dialog', async () => {
    const trigger = page.getByRole('button', { name: /invite/i }).first()
    await trigger.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
    await page.getByRole('dialog').first().waitFor({ timeout: 3000 })
    const opened = await openedDialog(page)
    let trapped = true
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); if (!(await focusInside(page))) trapped = false }
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    const closed = await dialogClosed(opened)
    const restored = await trigger.evaluate(e => e === document.activeElement)
    check('team-invite-dialog', trapped && closed && restored, `trapped=${trapped} closed=${closed} restored=${restored}`)
  })
  await safe('team-invite-create', async () => {
    await page.getByRole('button', { name: /invite/i }).first().click(); await page.waitForTimeout(300)
    const dialog = page.getByRole('dialog').first()
    await dialog.getByRole('button', { name: /send|invite|save|add/i }).last().click(); await page.waitForTimeout(300)
    const invalid = await dialog.locator('[aria-invalid="true"]').count()
    const n0 = await rows()
    await dialog.getByRole('textbox', { name: /email/i }).first().fill('new.member@example.com')
    await dialog.getByRole('button', { name: /send|invite|save|add/i }).last().click(); await page.waitForTimeout(500)
    const toast = await page.getByText(/invitation sent/i).first().isVisible().catch(() => false)
    check('team-invite-create', invalid > 0 && (await rows()) === n0 + 1 && toast, `aria-invalid=${invalid} rows ${n0}->${await rows()} toast=${toast}`)
    await page.screenshot({ path: path.join(outDir, '1440-team-toast.png') })
  })
  await safe('team-remove', async () => {
    await page.keyboard.press('Escape').catch(() => {})
    const n0 = await rows()
    // The first row can be the signed-in user, whose Remove item an app may show disabled ("you can't remove yourself").
    // Skip a row only for that: its menu must still list Remove. A row without Remove, or with no enabled Remove on any
    // of the first rows, still fails at the click below.
    let items = 0
    for (let i = 0; i < Math.min(n0, 3); i++) {
      const btn = page.locator('table tbody tr').nth(i).getByRole('button').last()
      await btn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300)
      items = await openMenuItems(page)
      const remove = page.getByRole('menuitem', { name: /remove/i }).first()
      if (i === Math.min(n0, 3) - 1 || !(await remove.isDisabled({ timeout: 1000 }).catch(() => false))) break
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    }
    await page.getByRole('menuitem', { name: /remove/i }).first().click(); await page.waitForTimeout(300)
    const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog')).first()
    await confirm.getByRole('button', { name: /remove|confirm|delete/i }).last().click(); await page.waitForTimeout(500)
    const toast = await page.getByText(/member removed/i).first().isVisible().catch(() => false)
    check('team-remove', items >= 2 && (await rows()) === n0 - 1 && toast, `menuitems=${items} rows ${n0}->${await rows()} toast=${toast}`)
  })
}

for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }]) {
  const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => report.errors.push(`${vp.w}: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error') report.errors.push(`${vp.w}: ${m.text()}`) })
  await page.goto(url); await page.waitForTimeout(500)
  for (const view of views) {
    await safe(`nav-${view}-${vp.w}`, async () => {
      let via
      if (vp.w < 768) {
        const menu = page.getByRole('button', { name: /menu|navigation/i }).first()
        await menu.click({ timeout: 3000 }); await page.waitForTimeout(300)
        const target = navTarget(page.getByRole('dialog'), view).or(navTarget(page.getByRole('navigation'), view)).first()
        via = await target.evaluate(e => e.getAttribute('role') ?? e.tagName.toLowerCase(), undefined, { timeout: 3000 })
        await target.click({ timeout: 3000 })
        await page.waitForTimeout(300)
      } else via = await nav(page, view)
      check(`nav-${view}-${vp.w}`, true, `via=${via}`)
    })
    await settle(page); await page.screenshot({ path: path.join(outDir, `${vp.w}-${view.toLowerCase()}-light.png`), fullPage: true })
    if (vp.w === 1440) await collect(page, view)
    await axe(page, `${vp.w}-${view}-light`); await overflow(page, `${vp.w}-${view}`)
  }
  if (vp.w === 1440) {
    // Dark theme
    await safe('theme-toggle', async () => {
      await nav(page, 'Dashboard')
      const before = await canvasColor(page)
      await page.getByRole('button', { name: /theme|dark|light/i }).or(page.getByRole('switch', { name: /theme|dark/i })).first().click({ timeout: 3000 })
      await page.waitForTimeout(400); await settle(page)
      const after = await canvasColor(page)
      check('theme-toggle', before !== after, `${before} -> ${after}`)
      await page.screenshot({ path: path.join(outDir, '1440-dashboard-dark.png'), fullPage: true }); await axe(page, '1440-Dashboard-dark')
      await nav(page, 'Projects'); await settle(page); await axe(page, '1440-Projects-dark'); await page.screenshot({ path: path.join(outDir, '1440-projects-dark.png'), fullPage: true })
      await page.getByRole('button', { name: /theme|dark|light/i }).or(page.getByRole('switch', { name: /theme|dark/i })).first().click({ timeout: 3000 })
    })
    await nav(page, 'Projects').catch(() => {})
    const rows = () => page.locator(dataRows).count()
    await safe('dialog-focus-escape-restore', async () => {
      const trigger = page.getByRole('button', { name: /new project/i }).first()
      await trigger.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
      const dialog = page.getByRole('dialog').first(); await dialog.waitFor({ timeout: 3000 })
      const opened = await openedDialog(page)
      let trapped = true
      for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); if (!(await focusInside(page))) trapped = false }
      for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); if (!(await focusInside(page))) trapped = false }
      await page.screenshot({ path: path.join(outDir, '1440-dialog.png') })
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      const closed = await dialogClosed(opened)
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
      // Its own check name, so a failure while filling the form can't overwrite the validation verdict above.
      await safe('create-project', async () => {
        const n0 = await rows()
        await dialog.getByRole('textbox', { name: /name/i }).first().fill('Benchmark project')
        // Owner is a choice of member; an app may require it (its validation message says so), and a user picks one.
        if (await dialog.getByLabel(/owner/i).count()) await choose(dialog, /owner/i)
        await fillDate(dialog, /due/i, '2027-04-01')
        const budget = dialog.getByLabel(/budget/i).first()
        if (await budget.count()) await budget.fill('1000')
        await dialog.getByRole('button', { name: /create|save|add/i }).first().click(); await page.waitForTimeout(500)
        const toast = await page.getByText(/project created/i).first().isVisible().catch(() => false)
        check('create-project', (await rows()) === n0 + 1 && toast, `rows ${n0}->${await rows()} toast=${toast}`)
        await page.screenshot({ path: path.join(outDir, '1440-toast.png') })
      })
    })
    await safe('search-empty-clear', async () => {
      await dismissOverlays(page)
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
      const items = await openMenuItems(page)
      await page.screenshot({ path: path.join(outDir, '1440-row-menu.png') })
      await page.keyboard.press('Escape'); await page.waitForTimeout(200)
      check('row-actions-menu', items >= 2, `menuitems=${items}`)
    })
    await safe('settings-tabs-keyboard', async () => {
      await nav(page, 'Settings')
      const tabs = page.getByRole('tab'); const n = await tabs.count()
      await tabs.first().focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200)
      let second = await tabs.nth(1).getAttribute('aria-selected')
      // WAI-ARIA allows manual activation: the arrow moves focus to the next tab and Enter or Space selects it.
      let activation = second === 'true' ? 'automatic' : 'arrow did not reach tab 2'
      for (const key of ['Enter', 'Space']) {
        if (second === 'true' || !(await tabs.nth(1).evaluate(e => e === document.activeElement))) break
        await page.keyboard.press(key); await page.waitForTimeout(200)
        second = await tabs.nth(1).getAttribute('aria-selected')
        activation = second === 'true' ? `manual (${key})` : 'focus moved, Enter and Space did not select'
      }
      check('settings-tabs-keyboard', n >= 3 && second === 'true', `tabs=${n} secondSelected=${second} activation=${activation}`)
      await tabs.nth(1).click(); await page.waitForTimeout(200)
      const switches = await page.getByRole('switch').count()
      check('notification-switches', switches >= 4, `switches=${switches}`)
      await page.screenshot({ path: path.join(outDir, '1440-settings-notifications.png'), fullPage: true })
    })
    if (views.includes('Team')) await teamChecks(page)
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
report.viewValues = Object.fromEntries(Object.entries(viewSets).map(([view, sets]) => [view, Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, [...v]]))]))
// Drift: for each page, the values no other page uses. The growth round reads the Team row; the others are the baseline.
report.drift = Object.fromEntries(Object.keys(viewSets).map(view => [view, Object.fromEntries(Object.keys(styleSets).map(k => {
  const others = new Set(Object.entries(viewSets).filter(([v]) => v !== view).flatMap(([, sets]) => [...(sets[k] ?? [])]))
  return [k, [...(viewSets[view][k] ?? [])].filter(v => !others.has(v)).length]
}))]))
report.summary = {
  checksPassed: Object.values(report.checks).filter(c => c.ok).length, checksTotal: Object.keys(report.checks).length,
  axeViolationRules: [...new Set(axeTotal.map(v => v.id))], axeViolationNodes: axeTotal.reduce((a, v) => a + v.nodes, 0),
  maxOverflowPx: Math.max(...Object.values(report.overflow)), runtimeErrors: report.errors.length
}
fs.writeFileSync(path.join(outDir, 'verify.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify({ build: report.build, code: report.code, bundle: report.bundle, consistency: report.consistency, summary: report.summary, failed: Object.fromEntries(Object.entries(report.checks).filter(([, c]) => !c.ok)) }, null, 1))
