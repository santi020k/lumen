import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

const templateSlugs = [
  'editorial',
  'analytics-dashboard',
  'saas-admin',
  'commerce-dashboard',
  'project-workspace',
  'auth-onboarding'
] as const

test('template gallery exposes every live preview and install command', async ({ page }) => {
  await page.goto('/templates')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Skip the blank canvas. Ship the product.'
    })
  ).toBeVisible()

  for (const slug of templateSlugs) {
    const card = page.locator('.template-gallery-card').filter({
      has: page.locator(`a[href="/templates/${slug}"]`)
    })

    await expect(card).toBeVisible()
    await expect(card.locator('code').filter({ hasText: '--target astro' })).toContainText(
      `lumen add ${slug} --target astro`
    )
  }
})

for (const slug of templateSlugs) {
  test(`${slug} has semantic landmarks and named controls`, async ({ page }) => {
    const pageErrors: string[] = []

    page.on('pageerror', error => pageErrors.push(error.message))
    await page.goto(`/templates/${slug}`)

    await expect(page.locator('main')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)

    const accessibility = await page.locator('main').evaluate(main => {
      // Hidden inputs, such as a Calendar's form value, carry data and are not exposed as controls.
      const controls = [
        ...main.querySelectorAll<HTMLElement>(
          'button, input:not([type="hidden"]), select, textarea, [role="button"], [role="radio"]'
        )
      ]
      const labelledByFor = (control: HTMLElement) =>
        control
          .getAttribute('aria-labelledby')
          ?.split(/\s+/)
          .map(id => document.getElementById(id)?.textContent.trim())
          .filter(Boolean)
          .join(' ')

      const explicitLabelFor = (control: HTMLElement) =>
        main.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(control.id)}"]`)?.textContent.trim()

      const nameFor = (control: HTMLElement) =>
        [
          control.getAttribute('aria-label')?.trim(),
          labelledByFor(control),
          control.id ? explicitLabelFor(control) : undefined,
          control.closest('label')?.textContent.trim(),
          control.textContent.trim(),
          control.getAttribute('placeholder')?.trim()
        ].find(Boolean) ?? ''
      const ids = [...main.querySelectorAll<HTMLElement>('[id]')].map(element => element.id)
      const missingHashReferences = [...main.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
        .map(anchor => anchor.hash.slice(1))
        .filter(id => id && !document.getElementById(decodeURIComponent(id)))

      return {
        duplicateIds: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))],
        missingHashReferences,
        unlabeledControls: controls
          .filter(control => {
            // The OTP cells are pointer targets for the single accessible input.
            if (control.matches('[data-ui-input-otp-segment][aria-hidden="true"][tabindex="-1"]')) {
              const input = control
                .closest('[data-ui-input-otp]')
                ?.querySelector<HTMLInputElement>('[data-ui-input-otp-native]')
              return !input || input.tabIndex < 0 || input.getAttribute('aria-hidden') === 'true' || !nameFor(input)
            }
            return !nameFor(control)
          })
          .map(control => control.outerHTML.slice(0, 120))
      }
    })

    expect(accessibility.duplicateIds).toEqual([])
    expect(accessibility.missingHashReferences).toEqual([])
    expect(accessibility.unlabeledControls).toEqual([])
    expect(pageErrors).toEqual([])
  })
}

test('template theme and onboarding choice remain keyboard operable', async ({ page }) => {
  await page.goto('/templates/analytics-dashboard')

  const themeToggle = page.locator('.docs-preview-toolbar .ui-theme-toggle')
  const initialTheme = await page.locator('html').getAttribute('data-theme')

  await themeToggle.focus()
  await themeToggle.press('Enter')
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', initialTheme ?? '')

  await page.goto('/templates/auth-onboarding')

  const personal = page.getByRole('radio', { name: /personal workspace/i })

  await personal.focus()
  await personal.press('Space')
  await expect(personal).toBeChecked()
})

for (const slug of ['analytics-dashboard', 'saas-admin', 'commerce-dashboard']) {
  for (const width of [375, 1280, 1600]) {
    test(`${slug} preserves readable metric values at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto(`/templates/${slug}`)
      const metrics = page.locator('.template-metric')
      expect(await metrics.count()).toBeGreaterThan(0)
      for (const metric of await metrics.all()) {
        const valueLines = await metric.locator('[data-slot="stat-value"]').evaluate(value => {
          const range = document.createRange()
          range.selectNodeContents(value)
          return range.getClientRects().length
        })
        expect(valueLines).toBe(1)
        const bounds = await metric.boundingBox()
        const badgeBounds = await metric.locator('[data-slot="stat-trend"]').boundingBox()
        if (!bounds || !badgeBounds) throw new Error('Expected visible metric and change trend')
        expect(badgeBounds.x).toBeGreaterThanOrEqual(bounds.x)
        expect(badgeBounds.x + badgeBounds.width).toBeLessThanOrEqual(bounds.x + bounds.width)
      }
    })
  }
}

for (const [slug, headers] of [
  ['analytics-dashboard', ['Account', 'Owner', 'Health', 'Annual value']],
  ['saas-admin', ['Member', 'Manager', 'Status', 'Role']],
  ['commerce-dashboard', ['Customer', 'Assignee', 'Status', 'Order total']],
  ['project-workspace', ['Project', 'Lead', 'Status', 'Progress']]
] as const) {
  test(`${slug} labels its table columns for the domain`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`/templates/${slug}`)
    await expect(page.locator('.template-table thead th')).toHaveText([...headers, 'Actions'])
  })
}

test('analytics filters form one toolbar row on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/templates/analytics-dashboard')
  const controls = page.getByRole('region', { name: 'Report filters' }).locator('.ui-filter-bar__controls > *')
  await expect(controls).toHaveCount(3)
  // The enhanced date range control replaces a shorter native fallback.
  await expect
    .poll(async () => {
      const tops = await controls.evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().top)))
      return new Set(tops).size
    })
    .toBe(1)
})

for (const width of [390, 1440]) {
  for (const theme of ['light', 'dark']) {
    test(`login examples are clearly visual and fit ${width}px in ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/templates/auth-onboarding')
      await page.locator('html').evaluate((html, value) => {
        html.dataset.theme = value
      }, theme)
      const examples = page.getByRole('region', { name: 'A familiar way back in.' })
      await expect(examples).toBeVisible()
      await expect(examples).toContainText('These visual examples do not send codes or sign you in.')
      for (const name of ['Welcome back', 'Check your inbox', 'Try another way']) {
        await expect(examples.getByRole('heading', { name, exact: true })).toBeVisible()
      }
      for (const button of await examples.locator('.lumen-login-examples__card button').all()) {
        await expect(button).toBeDisabled()
      }
      await expect(examples.getByLabel('Email address')).toHaveAttribute('readonly', '')
      await expect(examples.getByRole('textbox', { name: 'Email code', exact: true })).toHaveAttribute(
        'autocomplete',
        'one-time-code'
      )
      const overflows = await examples.evaluate(element => {
        const viewport = document.documentElement.clientWidth
        return [...element.querySelectorAll<HTMLElement>('.lumen-login-examples__card')].filter(
          card => card.getBoundingClientRect().right > viewport || card.scrollWidth > card.clientWidth
        ).length
      })
      expect(overflows).toBe(0)
      await examples.getByRole('tab', { name: 'Email code', exact: true }).click()
      await expect(examples.getByRole('tabpanel')).toContainText('requestEmailOtp')
      await expect(examples.getByRole('tabpanel')).toContainText('signInWithEmailOtp')
      await examples.getByRole('tab', { name: 'Passkey', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(examples.getByRole('tabpanel')).toContainText('signInWithPasskey')
      await examples.getByRole('tab', { name: 'Set up', exact: true }).click()
      await page.locator('body').click({ position: { x: 1, y: 1 } })
      await examples.screenshot({
        style: '.docs-site-header, .docs-skip-link { visibility: hidden; }',
        path: testInfo.outputPath(`lumen-login-${width}-${theme}.png`)
      })
    })
  }
}

test('editorial keeps its supported target when another family remembers React', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-template-platform', 'react')
  })
  await page.goto('/templates')
  const card = page.locator('.template-gallery-card').filter({ has: page.locator('a[href="/templates/editorial"]') })
  await expect(card.getByRole('tab', { name: 'Astro', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(card.getByRole('tab')).toHaveCount(1)
  await expect(card.getByRole('tabpanel')).toContainText('lumen add editorial --target astro')
})

for (const [width, fontSize] of [
  [320, '200%'],
  [390, '100%'],
  [1440, '100%']
] as const) {
  test(`editorial heading hierarchy at ${width}px with ${fontSize} text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/templates/editorial')
    await page.locator('html').evaluate((html, size) => {
      html.style.fontSize = size
    }, fontSize)

    const cover = await page
      .locator('h1#editorial-title')
      .evaluate(title => Number.parseFloat(getComputedStyle(title).fontSize))
    const sections = page.locator('h2#editorial-collection, h2#editorial-methods, h2#editorial-contact-heading')
    const articles = page.getByRole('article').getByRole('heading', { level: 3 })
    await expect(sections).toHaveCount(3)
    await expect(articles).toHaveCount(3)
    const sizes = (titles: Element[]) => titles.map(title => Number.parseFloat(getComputedStyle(title).fontSize))
    const sectionSizes = await sections.evaluateAll(sizes)
    const articleSizes = await articles.evaluateAll(sizes)
    expect(Math.max(...sectionSizes)).toBeLessThan(cover)
    expect(Math.max(...articleSizes)).toBeLessThan(Math.min(...sectionSizes))
  })
}

test('editorial articles stack when the preview narrows inside a desktop window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/templates/editorial')
  const articles = page.getByRole('article')
  await expect(articles).toHaveCount(3)
  const rowCount = () =>
    articles.evaluateAll(items => new Set(items.map(item => Math.round(item.getBoundingClientRect().top))).size)
  expect(await rowCount()).toBe(1)
  await page.getByRole('main').evaluate(main => {
    main.style.width = '24rem'
  })
  expect(await rowCount()).toBe(3)
  const link = page.getByRole('link', { name: 'Read the commerce notes' })
  await link.focus()
  await link.press('Enter')
  await expect(page).toHaveURL(/#editorial-methods$/u)
  await expect(page.locator('h2#editorial-methods')).toBeInViewport()
})

test('six gallery families form complete desktop rows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/templates')
  const cards = page.locator('.template-gallery-card')
  await expect(cards).toHaveCount(6)
  const previous = await cards.nth(4).boundingBox()
  const last = await cards.nth(5).boundingBox()
  if (!previous || !last) throw new Error('Expected both final-row cards to be visible')
  expect(last.y).toBeCloseTo(previous.y, 0)
  expect(last.width).toBeCloseTo(previous.width, 0)
  expect(last.x).toBeGreaterThan(previous.x)
})

for (const width of [320, 942, 1440]) {
  test(`onboarding shows each complete step inside its allotted space at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/templates/auth-onboarding')
    await page.evaluate(() => document.fonts.ready)

    const steps = page.getByRole('list', { name: 'Account setup progress' })
    await expect(steps.locator('.ui-stepper__title')).toHaveText(['Account', 'Workspace', 'Preferences', 'Invite'])
    const clipped = await steps.getByRole('listitem').evaluateAll(items =>
      items.flatMap(item => {
        const title = item.querySelector('.ui-stepper__title')
        if (!title) throw new Error('Each step must display its title.')
        const range = document.createRange()
        range.selectNodeContents(title)
        const bounds = item.getBoundingClientRect()
        const rect = range.getBoundingClientRect()
        const fits =
          range.getClientRects().length === 1 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
        return fits ? [] : [title.textContent]
      })
    )
    expect(clipped).toEqual([])
  })
}

for (const scheme of ['light', 'dark']) {
  test(`onboarding validation copy passes contrast checks in ${scheme} mode`, async ({ page }) => {
    await page.goto('/templates/auth-onboarding')
    await page.evaluate(theme => {
      document.documentElement.dataset.theme = theme
    }, scheme)
    // The work-email field error and the canceled-passkey alert are the two validation messages.
    await expect(page.locator('.ui-field-error:visible')).toHaveCount(1)
    await expect(page.locator('.ui-alert--destructive')).toHaveCount(1)
    await page.addScriptTag({ path: axePath })
    const failures: unknown = await page.evaluate(
      'axe.run({ include: [[".ui-field-error"], [".ui-alert--destructive"]] }, { runOnly: ["color-contrast"] }).then(report => ({ violations: report.violations, incomplete: report.incomplete }))'
    )
    expect(failures).toEqual({ violations: [], incomplete: [] })
  })
}

for (const [slug, action, target] of [
  ['project-workspace', 'Review priorities', 'projects'],
  ['commerce-dashboard', 'Review orders', 'orders'],
  ['editorial', 'Explore selected work', 'editorial-collection']
] as const) {
  test(`${slug} v6 focal action reaches its content on a narrow screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/templates/${slug}`)
    const link = page.getByRole('link', { name: action, exact: true })

    await link.focus()
    await link.press('Enter')
    await expect(page).toHaveURL(new RegExp(`#${target}$`, 'u'))
    await expect(page.locator(`#${target}`)).toBeInViewport()
    expect(
      await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth)
    ).toBe(true)
  })
}

test('preview toolbar preserves navigation, theme controls, and anchor clearance on phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/templates/commerce-dashboard')
  const toolbar = page.getByRole('banner', { name: 'Template preview controls' })
  await expect(toolbar.getByRole('link', { name: 'Back to all templates' })).toHaveAttribute('href', '/templates')
  await expect(toolbar.getByRole('link', { name: 'Lumen documentation' })).toHaveAttribute('href', '/docs')
  await expect(page.locator('.docs-site-header')).toHaveCount(0)
  await expect(toolbar).toBeVisible()
  const initialTheme = await page.locator('html').getAttribute('data-theme')
  await toolbar.getByRole('button', { name: /Switch to .* mode/ }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', initialTheme ?? '')
  const orders = page.locator('.template-shell__mobile-navigation').getByRole('link', { name: 'Orders', exact: true })
  await orders.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#orders')).toBeInViewport()
  const anchor = await page.locator('#orders').boundingBox()
  const header = await page.locator('.template-shell__topbar').boundingBox()
  expect(anchor?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0))
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  expect(overflow).toBe(false)
})

test('preview controls reflow with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/templates/editorial')
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  const toolbar = page.locator('.docs-preview-toolbar')
  await expect
    .poll(async () => {
      const controls = await toolbar.locator('.docs-preview-toolbar__controls').boundingBox()
      return controls ? controls.x >= 0 && controls.x + controls.width <= 320 : false
    })
    .toBe(true)
  const picker = await toolbar.locator('.docs-preview-toolbar__theme').boundingBox()
  expect(picker?.width).toBeGreaterThanOrEqual(100)
  await expect
    .poll(() =>
      page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth)
    )
    .toBe(true)
})
