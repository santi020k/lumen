import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium, webkit } from '@playwright/test'
import { build, preview } from 'vite'

// Use one clean consumer installation for both pages, including the CLI's generated styles.
const writeFixture = async (directory, root) => {
  const cli = join(directory, 'node_modules/@santi020k/lumen/bin/lumen.mjs')
  execFileSync(
    process.execPath,
    [cli, 'create', '--framework', 'react', '--template', 'finance', '--cwd', root, '--json'],
    { cwd: directory }
  )
  execFileSync(
    process.execPath,
    [cli, 'add', 'operational-records', 'workspace-panels', '--target', 'react', '--json'],
    { cwd: root }
  )

  const main = join(root, 'src/main.tsx')
  await rename(main, join(root, 'src/finance-entry.tsx'))
  await writeFile(
    main,
    `if (location.search === '?finance') {
  import('./finance-entry')
} else {
  import('./records-entry')
}
`
  )

  await writeFile(
    join(root, 'src/records-entry.tsx'),
    `import '@santi020k/lumen-react/styles.css'
import './theme.css'
import { createRoot } from 'react-dom/client'
import { RecordsWorkspace } from './lumen/records-workspace'
import { WorkspacePanels } from './lumen/workspace-panels'

const container = document.getElementById('root')
if (!container) throw new Error('Missing app container')
createRoot(container).render(
  <WorkspacePanels
    storageKey="records-browser-layout"
    primaryTitle="Records"
    primary={<RecordsWorkspace />}
    secondaryTitle="Notes"
    secondary={<p>Account notes</p>}
    labels={{ hide: 'Hide notes', show: 'Show notes', resize: 'Resize records', reset: 'Reset layout' }}
  />
)
`
  )
}

const paste = (locator, text) =>
  locator.evaluate((input, data) => {
    input.focus()
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', data)
    input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }))
  }, text)

const digits = async locator => (await locator.inputValue()).replace(/[^\d.]/gu, '')

// Stacked records cards turn the table element into a block; a wide table keeps table layout.
const tableDisplay = page =>
  page.locator('.ui-table-wrap--records table').evaluate(table => getComputedStyle(table).display)

const checkRecords = async (page, url) => {
  const status = page.locator('.lumen-records-workspace__status')
  const count = page.locator('.lumen-records-workspace__bar .ui-badge')

  // An unreadable filter link falls back to the default view and rewrites the address.
  await page.goto(`${url}?filters=broken&keep=yes#records`)
  await page.getByText('The filter link could not be read.').waitFor()
  await count.filter({ hasText: '4 of 6' }).waitFor()

  await page.waitForURL(value => value.searchParams.get('filters') !== 'broken')
  assert.equal(new URL(page.url()).searchParams.get('keep'), 'yes')
  assert.equal(new URL(page.url()).hash, '#records')
  const recovered = new URL(page.url()).searchParams.get('filters')

  assert.ok(recovered && recovered !== 'broken', 'Invalid filter URL was not replaced with a working filter')

  await page.reload()
  await page.getByRole('heading', { name: 'Customer records' }).waitFor()
  assert.equal(await page.getByText('The filter link could not be read.').count(), 0)
  assert.equal(new URL(page.url()).searchParams.get('filters'), recovered)
  await count.filter({ hasText: '4 of 6' }).waitFor()

  // A block with one negative revenue value is rejected whole; nothing changes.
  const northwind = page.getByLabel('Monthly revenue, Northwind Clinics', { exact: true })
  const harbor = page.getByLabel('Monthly revenue, Harbor Freight Co-op', { exact: true })
  const before = [await digits(northwind), await digits(harbor)]

  await paste(northwind, '1500.25\n-5.00')
  await status.filter({ hasText: 'Paste rejected. 1 cell needs fixing. Nothing changed.' }).waitFor()
  await page.getByText('Fix these pasted values and paste again.').waitFor()
  assert.deepEqual([await digits(northwind), await digits(harbor)], before)

  await paste(northwind, '1500.25\n2600.75')
  await status.filter({ hasText: 'Pasted 2 cells.' }).waitFor()
  assert.deepEqual([await digits(northwind), await digits(harbor)], ['1500.25', '2600.75'])
  assert.equal(await page.getByText('Fix these pasted values and paste again.').count(), 0)

  // Keyboard undo and redo from a cell without a draft walk the grid history.
  await northwind.focus()
  await page.keyboard.press('Control+z')
  await status.filter({ hasText: 'Undid Paste.' }).waitFor()
  assert.deepEqual([await digits(northwind), await digits(harbor)], before)

  await page.keyboard.press('Control+y')
  await status.filter({ hasText: 'Redid Paste.' }).waitFor()
  assert.deepEqual([await digits(northwind), await digits(harbor)], ['1500.25', '2600.75'])

  // An invalid cell keeps its draft with an error; Escape restores it and a valid edit commits.
  const email = page.getByLabel('Billing email, Harbor Freight Co-op', { exact: true })

  await email.fill('billing harbor')
  await email.press('Enter')
  await page.getByText('Enter an email address such as name@company.com.').waitFor()
  assert.equal(await email.getAttribute('aria-invalid'), 'true')

  await email.press('Escape')
  assert.equal(await email.inputValue(), 'billing@harbor.example')
  assert.equal(await page.getByText('Enter an email address such as name@company.com.').count(), 0)

  await email.fill('ap@harbor.example')
  await email.press('Enter')
  await email.blur()
  assert.equal(await email.inputValue(), 'ap@harbor.example')
  assert.equal(await email.getAttribute('aria-invalid'), null)

  // Keyboard resizing stacks the records into cards and back without losing edits or handle focus.
  const handle = page.getByRole('separator', { name: 'Resize records' })

  await handle.focus()
  assert.equal(await handle.getAttribute('aria-valuenow'), '60')

  await page.keyboard.press('End')
  assert.equal(await handle.getAttribute('aria-valuenow'), '75')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.ui-table-wrap--records table')).display === 'table'
  )

  await page.keyboard.press('Home')
  assert.equal(await handle.getAttribute('aria-valuenow'), '25')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.ui-table-wrap--records table')).display === 'block'
  )

  await page.keyboard.press('Shift+ArrowRight')
  assert.equal(await handle.getAttribute('aria-valuenow'), '35')
  assert.equal(await tableDisplay(page), 'block')
  assert.ok(await handle.evaluate(element => element === document.activeElement), 'Resize handle lost focus')
  assert.equal(await email.inputValue(), 'ap@harbor.example')
  assert.deepEqual([await digits(northwind), await digits(harbor)], ['1500.25', '2600.75'])

  await page.waitForFunction(() => JSON.parse(localStorage.getItem('records-browser-layout') ?? 'null')?.width === 35)

  // The stored layout and the URL filter both come back after a reload.
  await page.reload()
  await page.getByRole('heading', { name: 'Customer records' }).waitFor()
  assert.equal(await page.getByRole('separator', { name: 'Resize records' }).getAttribute('aria-valuenow'), '35')
  assert.equal(await tableDisplay(page), 'block')
  assert.equal(new URL(page.url()).searchParams.get('filters'), recovered)

  // Reapplying a view must reset edited text even when the filter node and operator are unchanged.
  await page.getByText('Filter customers', { exact: true }).click()
  await page.getByLabel('Save this filter as').fill('Revenue baseline')
  await page.getByRole('button', { name: 'Save filter', exact: true }).click()
  const threshold = page.getByRole('textbox', { name: 'Value', exact: true }).nth(1)
  assert.equal(await threshold.inputValue(), '1000')
  await threshold.fill('5000')
  assert.ok(await threshold.evaluate(input => input === document.activeElement))
  await page.getByRole('button', { name: 'Revenue baseline', exact: true }).press('Enter')
  assert.equal(await threshold.inputValue(), '1000')

  // A filter beyond the URL reader's limits stays editable without leaving a stale link.
  const warning = page.getByText('This filter cannot be shared by link.')
  await threshold.fill('1'.repeat(9000))
  await warning.waitFor()
  assert.equal(new URL(page.url()).searchParams.has('filters'), false)
  await threshold.fill('1000')
  await warning.waitFor({ state: 'hidden' })
  assert.equal(new URL(page.url()).searchParams.get('filters'), recovered)

  // A deliberately cleared filter keeps an explicit marker, so a reload does not bring the default back.
  await page.getByRole('button', { name: 'Remove group', exact: true }).click()
  await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await count.filter({ hasText: '6 of 6' }).waitFor()
  await page.waitForURL(value => value.searchParams.get('filters') === 'none')
  assert.equal(await warning.count(), 0)

  await page.reload()
  await page.getByRole('heading', { name: 'Customer records' }).waitFor()
  await count.filter({ hasText: '6 of 6' }).waitFor()
  const cleared = new URL(page.url())
  assert.equal(cleared.searchParams.get('filters'), 'none')
  assert.equal(cleared.searchParams.get('keep'), 'yes')
  assert.equal(cleared.hash, '#records')
  assert.equal(await page.getByText('The filter link could not be read.').count(), 0)
}

const checkFinance = async (page, url) => {
  await page.goto(`${url}?finance`)
  const description = page.getByRole('textbox', { name: 'Description' })
  await description.fill('Office supplies')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => window.innerWidth === 390)
  assert.equal(await description.inputValue(), 'Office supplies')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
}

const spanishDraft = 'Café de Colombia para la reunión de diseño en Bogotá'

// The generated starter pins a light theme independently of the browser preference.
const checkNarrowDraft = async (page, field) => {
  await field.waitFor()
  await page.evaluate(() => {
    const root = document.documentElement
    root.dataset.theme = 'lumen-dark'
    root.dataset.lumenScheme = 'dark'
    root.style.fontSize = '20px'
  })
  assert.deepEqual(
    await page.evaluate(() => [
      getComputedStyle(document.documentElement).colorScheme,
      matchMedia('(prefers-reduced-motion: reduce)').matches,
      getComputedStyle(document.documentElement).fontSize
    ]),
    ['dark', true, '20px']
  )
  await field.fill(spanishDraft)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    await page.waitForFunction(value => window.innerWidth === value, width)
    assert.equal(await field.inputValue(), spanishDraft)
    assert.ok(await field.evaluate(input => input === document.activeElement), `Draft field lost focus at ${width} px`)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
}

const checkPackedRecords = async (page, url) => {
  await page.goto(url)
  await page.getByRole('heading', { name: 'Customer records' }).waitFor()
  await checkNarrowDraft(page, page.getByLabel('Customer, Northwind Clinics', { exact: true }))
}

const checkPackedFinance = async (page, url) => {
  await page.goto(`${url}?finance`)
  await checkNarrowDraft(page, page.getByRole('textbox', { name: 'Description' }))
}

const narrowOptions = {
  viewport: { width: 1280, height: 844 },
  colorScheme: 'dark',
  reducedMotion: 'reduce'
}

// One launch per engine; each check gets a fresh context so storage and emulation never leak.
const runEngine = async (engine, url, runs) => {
  const browser = await engine.launch()
  try {
    for (const [options, check] of runs) {
      const context = await browser.newContext(options)
      try {
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        await check(page, url)
        assert.deepEqual(errors, [])
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
}

export const checkRecordsBrowser = async directory => {
  const root = join(directory, 'records-browser')
  await writeFixture(directory, root)
  const config = { root, configFile: false, logLevel: 'error' }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  try {
    const url = server.resolvedUrls.local[0]
    const narrow = [
      [narrowOptions, checkPackedRecords],
      [narrowOptions, checkPackedFinance]
    ]
    await runEngine(chromium, url, [[{ viewport: { width: 1600, height: 1000 } }, checkRecords], ...narrow])
    await runEngine(webkit, url, [[{ viewport: { width: 1280, height: 800 } }, checkFinance], ...narrow])
  } finally {
    await server.close()
  }
}
