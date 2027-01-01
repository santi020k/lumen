import assert from 'node:assert/strict'
import { rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { build, preview } from 'vite'

import {
  assertNoOverflow,
  checkFocusBrowser,
  engines,
  focusedControl,
  isFocused,
  lumen,
  packedOptions,
  reportImports,
  resize,
  runEngine,
  useDarkLargeText
} from './consumer-focus-browser.mjs'

const overlay = {
  close: 'Cerrar la ventana de notas de la reunión',
  field: 'Borrador de la nota para la reunión de diseño',
  title: 'Notas de la reunión de diseño con el equipo de Bogotá',
  trigger: 'Escribir una nota para la reunión de diseño'
}
const dashboardTitle = 'Übersicht der Projektportfolioverwaltung'

// Use one clean consumer installation for every page, including the CLI's generated styles.
const writeFixture = async (directory, root) => {
  for (const [template, destination] of [
    ['finance', root],
    ['desktop', join(directory, 'notebook-browser')]
  ]) {
    lumen(directory, directory, ['create', '--framework', 'react', '--template', template, '--cwd', destination])
  }
  lumen(directory, root, ['add', 'operational-records', 'workspace-panels', '--target', 'react'])
  // The layout recipes load only the stylesheets their add report lists, not the full adapter CSS.
  const layouts = lumen(directory, root, [
    'add',
    'dashboard',
    'adaptive-overlay',
    'Input',
    'Label',
    '--target',
    'react'
  ])

  const main = join(root, 'src/main.tsx')
  await rename(main, join(root, 'src/finance-entry.tsx'))
  await writeFile(
    main,
    `if (location.search === '?finance') {
  import('./finance-entry')
} else if (location.search === '?notebook') {
  import('../../notebook-browser/src/main')
} else if (location.search === '?dashboard' || location.search === '?overlay') {
  import('./layout-entry')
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

  await writeFile(
    join(root, 'src/layout-entry.tsx'),
    `${reportImports(layouts, ['DashboardShell', 'AdaptiveOverlay', 'Input', 'Label'])}
import './theme.css'
import { createRoot } from 'react-dom/client'

const container = document.getElementById('root')
if (!container) throw new Error('Missing app container')
createRoot(container).render(
  location.search === '?dashboard' ? (
    <DashboardShell title="${dashboardTitle}" description="Projekte, Berichte und Teamaktivitäten im gesamten Arbeitsbereich." />
  ) : (
    <main className="starter" lang="es">
      <AdaptiveOverlay
        id="meeting-notes"
        anchored
        title="${overlay.title}"
        triggerLabel="${overlay.trigger}"
        closeLabel="${overlay.close}"
        fallbackHref="#notes"
      >
        <Label htmlFor="meeting-draft">${overlay.field}</Label>
        <Input id="meeting-draft" />
      </AdaptiveOverlay>
    </main>
  )
)
`
  )
}

const paste = (locator, text) =>
  locator.evaluate((input, data) => {
    input.focus()
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', data)
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData })
    // Firefox creates an empty transfer for synthetic paste events.
    if (event.clipboardData !== clipboardData) Object.defineProperty(event, 'clipboardData', { value: clipboardData })
    input.dispatchEvent(event)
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
  assert.ok(await isFocused(handle), 'Resize handle lost focus')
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
  assert.ok(await isFocused(threshold))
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

// Both pages read the same initial version. The losing window must retain its draft.
const checkNotebook = async (page, url) => {
  const pages = [page, await page.context().newPage()]
  const key = 'notebook.documents.v1'
  const drafts = ['First draft', 'Second draft']
  const body = view => view.locator('#note-body')
  const save = view => view.getByRole('button', { name: 'Save all' }).click()
  const status = view =>
    view.getByRole('status').filter({ hasText: /Saved on this device|Saved notes changed|Another window is saving/u })
  // A failed write must leave the original draft available for the competing saves.
  await Promise.all(
    pages.map(async (view, index) => {
      await view.goto(`${url}?notebook`)
      await body(view).fill(drafts[index])
    })
  )
  await page.evaluate(name => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function setItem(item, value) {
      if (item === name) {
        Storage.prototype.setItem = original
        throw new DOMException('Full', 'QuotaExceededError')
      }
      original.call(this, item, value)
    }
  }, key)
  await save(page)
  await page.getByText('Storage unavailable. Your edits are still here. Try saving again.').waitFor()
  assert.equal(await body(page).inputValue(), drafts[0])
  assert.equal(await page.evaluate(name => localStorage.getItem(name), key), null)
  await Promise.all(pages.map(save))
  const messages = await Promise.all(pages.map(view => status(view).textContent()))
  assert.equal(messages.filter(value => value === 'Saved on this device.').length, 1)
  const winner = messages.indexOf('Saved on this device.')
  const loser = pages[1 - winner]
  const read = () => page.evaluate(name => localStorage.getItem(name), key)
  assert.equal(JSON.parse(await read())[0].body, drafts[winner])
  assert.equal(await body(loser).inputValue(), drafts[1 - winner])

  // Deleting the notebook elsewhere must not allow a stale save to recreate it.
  await page.evaluate(name => localStorage.removeItem(name), key)
  await body(pages[winner]).fill('Keep this draft')
  await save(pages[winner])
  await status(pages[winner]).filter({ hasText: 'Saved notes changed' }).waitFor()
  assert.equal(await read(), null)
  assert.equal(await body(pages[winner]).inputValue(), 'Keep this draft')
}

const checkFinance = async (page, url) => {
  await page.goto(`${url}?finance`)
  const description = page.getByRole('textbox', { name: 'Description' })
  await description.fill('Office supplies')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await resize(page, 390)
  assert.equal(await description.inputValue(), 'Office supplies')
  await assertNoOverflow(page, 390)
}

const spanishDraft = 'Café de Colombia para la reunión de diseño en Bogotá'

const checkNarrowDraft = async (page, field) => {
  await field.waitFor()
  await useDarkLargeText(page)
  await field.fill(spanishDraft)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))

  for (const width of [390, 1280]) {
    await resize(page, width)
    assert.equal(await field.inputValue(), spanishDraft)
    assert.ok(await isFocused(field), `Draft field lost focus at ${width} px`)
    await assertNoOverflow(page, width)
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

// One dialog moves from a panel beside its trigger to a centered modal to a bottom sheet and back.
const checkAdaptiveOverlay = async (page, url) => {
  await page.goto(`${url}?overlay`)
  const trigger = page.getByRole('button', { name: overlay.trigger })
  await trigger.waitFor()
  await useDarkLargeText(page)

  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: overlay.title })
  await dialog.waitFor()
  const field = dialog.getByLabel(overlay.field, { exact: true })
  await field.fill(spanishDraft)
  assert.ok(await isFocused(field), 'The overlay draft field lost focus while typing')

  const anchored = await page.evaluate(
    () => CSS.supports('anchor-scope: all') && CSS.supports('position-try-fallbacks: flip-block')
  )

  for (const width of [1280, 900, 390, 900, 1280]) {
    await resize(page, width)
    assert.ok(await dialog.evaluate(element => element.open), `The overlay closed at ${width} px`)
    assert.equal(await field.inputValue(), spanishDraft, `The overlay draft changed at ${width} px`)
    assert.ok(await isFocused(field), `The overlay draft lost focus at ${width} px`)
    await assertNoOverflow(page, width)

    // The responsive dialog transitions its transform between the three placements.
    // A pair of animation frames can still leave the modal at the old translation.
    await page.waitForFunction(
      element => element.getAnimations().every(animation => !animation.pending && animation.playState !== 'running'),
      await dialog.elementHandle(),
      { timeout: 5000 }
    )
    const [box, button] = await Promise.all([
      dialog.evaluate(element => element.getBoundingClientRect().toJSON()),
      trigger.evaluate(element => element.getBoundingClientRect().toJSON())
    ])
    if (width === 390) {
      assert.ok(Math.abs(box.bottom - 844) <= 2, `The phone overlay is not a bottom sheet: ${JSON.stringify(box)}`)
    } else if (width === 900 || !anchored) {
      const center = box.left + box.width / 2
      assert.ok(Math.abs(center - width / 2) <= 2, `The overlay is not centered at ${width} px: ${JSON.stringify(box)}`)
    } else {
      assert.ok(
        Math.abs(box.left - button.left) <= 2,
        `The wide overlay is not beside its trigger: ${JSON.stringify(box)}`
      )
    }
  }

  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await isFocused(trigger), 'Closing the overlay did not return focus to its trigger')
}

// The single header search keeps its query, selection and focus across the rail and sheet layouts.
const checkDashboardSearch = async (page, url) => {
  await page.goto(`${url}?dashboard`)
  const search = page.getByRole('searchbox', { name: 'Search' })
  await search.waitFor()
  await useDarkLargeText(page)
  const query = 'Projektportfolioverwaltung Bogotá'
  await search.fill(query)
  await search.evaluate(input => input.setSelectionRange(0, 7))

  for (const width of [1280, 900, 390, 900, 1280]) {
    await resize(page, width)
    assert.equal(await search.inputValue(), query, `The search query changed at ${width} px`)
    assert.ok(await isFocused(search), `The search field lost focus at ${width} px`)
    assert.deepEqual(await search.evaluate(input => [input.selectionStart, input.selectionEnd]), [0, 7])
    assert.ok(await focusedControl(page), `The focused search field is hidden at ${width} px`)
    await assertNoOverflow(page, width)
  }
}

const narrowOptions = { ...packedOptions, viewport: { width: 1280, height: 844 } }

export const checkRecordsBrowser = async directory => {
  const root = join(directory, 'records-browser')
  await writeFixture(directory, root)
  const config = { root, configFile: false, logLevel: 'error' }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  try {
    const url = server.resolvedUrls.local[0]
    const runs = [
      [{ viewport: { width: 1600, height: 1000 } }, checkRecords],
      [{ viewport: { width: 1280, height: 800 } }, checkFinance],
      [narrowOptions, checkNotebook],
      [narrowOptions, checkPackedRecords],
      [narrowOptions, checkPackedFinance],
      [narrowOptions, checkAdaptiveOverlay],
      [narrowOptions, checkDashboardSearch]
    ]
    for (const engine of engines) await runEngine(engine, url, runs)
  } finally {
    await server.close()
  }

  // The keyboard focus lane installs its own fixture from the same packed packages.
  await checkFocusBrowser(directory)
}
