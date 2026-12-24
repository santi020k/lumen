import { readFile } from 'node:fs/promises'

import { expect, type Page, test } from '@playwright/test'

const readStyles = (path: string): Promise<string> =>
  readFile(new URL(`../../packages/${path}`, import.meta.url), 'utf8')

// The imported files hold fonts and tokens for other themes, and an about:blank page cannot resolve them.
const stylesheet = (await readStyles('lumen/styles.css')).replaceAll(/^@import .*$/gm, '')
const foundation = await readStyles('core/styles/foundation.css')
const calloutPart = await readStyles('core/styles/parts/callout.css')
const prosePart = await readStyles('core/styles/parts/prose.css')

const terminal = `
  <figure class="ui-terminal">
    <figcaption class="ui-terminal__title">Install</figcaption>
    <div class="ui-terminal__chrome">
      <span class="ui-terminal__dots"><span class="ui-terminal__dot"></span></span>
      <span class="ui-terminal__actions"></span>
    </div>
    <pre class="ui-terminal__body" tabindex="0">pnpm add @santi020k/lumen <code>--save-exact</code></pre>
  </figure>`

const callout = `
  <aside class="ui-callout">
    <p>Read this before you upgrade.</p>
    <p>The last paragraph closes the note.</p>
  </aside>`

const computedStyles = (page: Page, selector: string, properties: readonly string[]) =>
  page.locator(selector).evaluate((element, names) => {
    const styles = getComputedStyle(element)

    return Object.fromEntries(names.map(name => [name, styles.getPropertyValue(name)]))
  }, properties)

test('Prose leaves the Terminal body to Terminal and still frames a bare pre', async ({ page }) => {
  await page.setContent(`
    <div id="alone">${terminal}</div>
    <div class="ui-prose" id="prose">${terminal}<pre id="bare"><code>plain code</code></pre></div>
  `)
  await page.addStyleTag({ content: stylesheet })

  const frame = [
    'background-color',
    'border-block-end-width',
    'border-block-start-width',
    'border-inline-end-width',
    'border-inline-start-width',
    'border-start-start-radius',
    'padding-block-start',
    'padding-inline-start'
  ]
  const alone = await computedStyles(page, '#alone .ui-terminal__body', frame)

  expect(alone).toMatchObject({ 'border-block-start-width': '1px', 'border-inline-start-width': '0px' })
  expect(await computedStyles(page, '#prose .ui-terminal__body', frame)).toEqual(alone)

  const text = ['background-color', 'color', 'font-size', 'padding-inline-start']

  expect(await computedStyles(page, '#prose .ui-terminal__body code', text)).toEqual(
    await computedStyles(page, '#alone .ui-terminal__body code', text)
  )

  await expect(page.locator('#bare')).toHaveCSS('border-inline-start-width', '1px')
  await expect(page.locator('#bare')).toHaveCSS('padding-inline-start', '16px')
})

test('a Callout closes on its own padding inside Prose and Typography', async ({ page }) => {
  await page.setContent(`
    <div id="alone">${callout}</div>
    <div class="ui-prose" id="prose">${callout}<p>Text after the note.</p></div>
    <div class="ui-typography" id="typography">${callout}<p>Text after the note.</p></div>
  `)
  await page.addStyleTag({ content: stylesheet })

  for (const id of ['alone', 'prose', 'typography']) {
    const space = await page.locator(`#${id} .ui-callout`).evaluate(element => {
      const last = element.lastElementChild

      if (!last) throw new Error('Missing callout content')

      const styles = getComputedStyle(element)

      return {
        below:
          element.getBoundingClientRect().bottom -
          last.getBoundingClientRect().bottom -
          Number.parseFloat(styles.borderBottomWidth),
        padding: Number.parseFloat(styles.paddingBottom)
      }
    })

    expect(space.below, id).toBeCloseTo(space.padding, 1)
  }
})

// Selective installs decide the order in which the component parts load.
for (const [order, parts] of [
  ['Callout first', [calloutPart, prosePart]],
  ['Prose first', [prosePart, calloutPart]]
] as const) {
  test(`the last Callout paragraph has no bottom margin with ${order}`, async ({ page }) => {
    await page.setContent(`<div class="ui-prose">${callout}<p>Text after the note.</p></div>`)

    for (const content of [foundation, ...parts]) await page.addStyleTag({ content })

    await expect(page.locator('.ui-callout > p').last()).toHaveCSS('margin-block-end', '0px')
  })
}

for (const width of [320, 375, 1440]) {
  test(`heading anchor actions stay beside the title at ${width}px`, async ({ page }) => {
    const titles = [
      'Install',
      'Install the command line tools on your machine',
      'Verify the installation and update it'
    ]

    await page.setViewportSize({ height: 800, width })
    await page.setContent(
      titles
        .map(
          (title, index) => `
            <div class="ui-heading-anchor">
              <h2 class="ui-heading-anchor__heading" id="section-${index}">${title}</h2>
              <span class="ui-heading-anchor__actions">
                <a aria-label="Link to ${title}" class="ui-heading-anchor__link" href="#section-${index}">#</a>
                <button aria-label="Copy link to ${title}" class="ui-button ui-heading-anchor__copy" type="button">C</button>
              </span>
            </div>`
        )
        .join('')
    )
    await page.addStyleTag({ content: stylesheet })
    // Phones report a coarse pointer, which grows both targets to 44px.
    await page.addStyleTag({
      content:
        '.ui-heading-anchor__link, .ui-heading-anchor__actions .ui-heading-anchor__copy { min-width: 2.75rem; min-height: 2.75rem; }'
    })

    for (const anchor of await page.locator('.ui-heading-anchor').all()) {
      const heading = await anchor.locator('.ui-heading-anchor__heading').boundingBox()
      const actions = await anchor.locator('.ui-heading-anchor__actions').boundingBox()

      if (!heading || !actions) throw new Error('Missing heading anchor geometry')

      expect(actions.y).toBeLessThan(heading.y + heading.height)
      expect(actions.x).toBeGreaterThanOrEqual(heading.x + heading.width)
      expect(actions.x + actions.width).toBeLessThanOrEqual(width)
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test.describe('BackToTop position', () => {
  const renderPage = async (page: Page, button: string, styles = ''): Promise<void> => {
    await page.setViewportSize({ height: 600, width: 375 })
    await page.setContent(`<main style="block-size: 1500px">Long page</main><footer>Footer</footer>${button}`)
    await page.addStyleTag({ content: stylesheet })
    await page.addStyleTag({ content: `body { margin: 0; } ${styles}` })
  }

  const spaceBelowFooter = (page: Page): Promise<number> =>
    page.evaluate(() => {
      const footer = document.querySelector('footer')

      if (!footer) throw new Error('Missing footer')

      return document.documentElement.scrollHeight - (footer.getBoundingClientRect().bottom + window.scrollY)
    })

  for (const state of ['hidden', 'visible']) {
    test(`a revealed button floats in the corner while ${state}`, async ({ page }) => {
      await renderPage(
        page,
        `<button class="ui-back-to-top" data-state="${state}" data-ui-back-to-top-reveal="400">Back to top</button>`
      )

      const button = page.locator('.ui-back-to-top')

      await expect(button).toHaveCSS('position', 'fixed')
      await expect(button).toHaveCSS('inset-block-end', '20px')
      await expect(button).toHaveCSS('inset-inline-end', '20px')
      expect(await spaceBelowFooter(page)).toBe(0)
    })
  }

  test('a button without a reveal distance stays where the page puts it', async ({ page }) => {
    await renderPage(page, '<button class="ui-back-to-top">Back to top</button>')
    await expect(page.locator('.ui-back-to-top')).toHaveCSS('position', 'static')
  })

  test('the page can override the default from any side', async ({ page }) => {
    await renderPage(
      page,
      '<lumen-back-to-top class="ui-back-to-top page-top" data-state="visible" data-ui-back-to-top-reveal>Top</lumen-back-to-top>',
      '.page-top { inset-inline-start: 1rem; inset-block-end: 3rem; z-index: 5; }'
    )

    const button = page.locator('.page-top')
    const bounds = await button.boundingBox()

    if (!bounds) throw new Error('Missing button geometry')

    await expect(button).toHaveCSS('z-index', '5')
    expect(bounds.x).toBe(16)
    expect(bounds.y + bounds.height).toBe(552)
    // Both inline sides are set now, and the host still keeps the width of its label.
    expect(bounds.width).toBeLessThan(120)

    await page.addStyleTag({ content: '.page-top { position: static; }' })
    await expect(button).toHaveCSS('position', 'static')
  })

  test('print leaves the floating button out', async ({ page }) => {
    await renderPage(
      page,
      '<button class="ui-back-to-top" data-state="visible" data-ui-back-to-top-reveal="400">Back to top</button>'
    )
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.ui-back-to-top')).toBeHidden()
  })
})
