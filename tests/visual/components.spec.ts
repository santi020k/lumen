import { expect, type Page, test } from '@playwright/test'

import { componentExampleVariants } from '../../apps/docs/src/data/component-example-variants.js'
import { themeStorageKey } from '../../apps/docs/src/data/theme-storage.js'
import { componentNameToSlug, componentPageNames } from '../a11y/component-coverage.js'

/* cspell:ignore valuenow */

type Theme = 'dark' | 'light'

interface VisualScenario {
  fullPage?: boolean
  name: string
  path: string
  prepare: (page: Page) => Promise<void>
}

/**
 * Screenshots each component docs page in light and dark themes.
 * Cascade regressions (like glass variants being overridden) show up here
 * even when unit tests pass.
 */
// Resolve both direct examples and variant examples. Unknown owners require the complete suite.
function selectedPages(examples: string | undefined): Set<string> | undefined {
  if (!examples) return undefined
  const pages = new Set<string>()
  for (const example of examples.split(',')) {
    const owners = componentPageNames.filter(
      name =>
        name === example ||
        (componentExampleVariants[name]?.some(variant => variant.example === example) ?? false) ||
        (name === 'WorldMap' && example === 'WorldMapSolid')
    )
    if (!owners.length) return undefined
    for (const owner of owners) pages.add(componentNameToSlug(owner))
  }
  return pages
}

const selected = selectedPages(process.env.LUMEN_VISUAL_EXAMPLES)
const componentSlugs = componentPageNames.map(componentNameToSlug).filter(slug => !selected || selected.has(slug))

const themes: Theme[] = ['light', 'dark']
const templateSlugs = [
  'editorial',
  'analytics-dashboard',
  'saas-admin',
  'commerce-dashboard',
  'project-workspace',
  'auth-onboarding'
] as const

const preparePage = async (page: Page, path: string, theme: Theme): Promise<void> => {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })

  // The macOS CI runner reports Reduce transparency, which drops the overlay blur and darkens the
  // scrim, so its captures differed from the Macs that record these baselines. Playwright can't
  // emulate that preference, so pin it through CDP. This call replaces the emulated media features,
  // so it repeats the two set above.
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
      { name: 'prefers-reduced-transparency', value: 'no-preference' }
    ]
  })

  await page.addInitScript(
    ({ key, preference }) => {
      localStorage.setItem(key, preference)
    },
    { key: themeStorageKey, preference: `lumen-${theme}` }
  )

  await page.goto(path)

  await page.evaluate(() => document.fonts.ready)

  await expect(page.locator('html')).toHaveAttribute('data-theme', `lumen-${theme}`)

  await expect(page.locator('main')).toBeVisible()
  await expect(page.getByText('An error occurred.', { exact: true })).toHaveCount(0)
}

const interactiveScenarios: VisualScenario[] = [
  {
    name: 'select-closed',
    path: '/docs/components/select',
    prepare: async page => {
      const select = page.locator('[data-ui-select]').first()
      const trigger = select.locator('[data-ui-select-trigger]')
      const listbox = select.locator('[data-ui-select-list]')

      await expect(trigger).toBeVisible()

      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(listbox).toHaveAttribute('data-state', 'open')

      await page.keyboard.press('Escape')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(listbox).toHaveAttribute('data-state', 'closed')
    }
  },
  {
    name: 'select-open',
    path: '/docs/components/select',
    prepare: async page => {
      const select = page.locator('[data-ui-select]').first()
      const trigger = select.locator('[data-ui-select-trigger]')
      const listbox = select.locator('[data-ui-select-list]')

      await expect(trigger).toBeVisible()

      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(listbox).toHaveAttribute('data-state', 'open')
      await expect(listbox).toBeVisible()
    }
  },
  {
    name: 'resizable-resized',
    path: '/docs/components/resizable',
    prepare: async page => {
      const resizable = page.locator('[data-ui-resizable]').first()
      const handle = resizable.locator('[data-ui-resizable-handle]').first()

      await expect(resizable).toHaveAttribute('data-ui-resizable-enhanced', 'true')
      await expect(handle).toHaveAttribute('aria-valuenow', '28')

      await handle.focus()
      await page.keyboard.press('ArrowRight')

      await expect(handle).toHaveAttribute('aria-valuenow', '30')
    }
  },
  {
    name: 'input-otp-empty',
    path: '/docs/components/input-otp',
    prepare: async page => {
      const otp = page.locator('[data-ui-input-otp]').first()
      const input = otp.locator('[data-ui-input-otp-native]')
      const segments = otp.locator('[data-ui-input-otp-segments]')

      await expect(input).toHaveAttribute('data-ui-enhanced', 'true')

      await input.fill('')
      await expect(input).toHaveValue('')
      await expect(segments).toBeVisible()

      await input.focus()
      await expect(otp.locator('[data-ui-input-otp-segment]').first()).toHaveAttribute('data-active', 'true')
    }
  },
  {
    name: 'input-otp-filled',
    path: '/docs/components/input-otp',
    prepare: async page => {
      const otp = page.locator('[data-ui-input-otp]').first()
      const input = otp.locator('[data-ui-input-otp-native]')

      await expect(input).toHaveAttribute('data-ui-enhanced', 'true')

      await input.fill('')
      await input.focus()
      await page.keyboard.type('12345678')

      await expect(input).toHaveValue('12345678')
      await expect(otp.locator('[data-ui-input-otp-char]').last()).toHaveText('8')
    }
  },
  {
    name: 'calendar-default',
    path: '/docs/components/calendar',
    prepare: async page => {
      const calendar = page.locator('[data-ui-calendar]').first()

      await expect(calendar).toHaveAttribute('data-ui-calendar-month', '2026-07')
      await expect(calendar.locator('[data-ui-calendar-label]')).toHaveText('July 2026')
      await expect(calendar.locator('[data-ui-calendar-grid]')).toBeVisible()
    }
  },
  {
    name: 'calendar-next-month',
    path: '/docs/components/calendar',
    prepare: async page => {
      const calendar = page.locator('[data-ui-calendar]').first()

      await expect(calendar).toHaveAttribute('data-ui-calendar-month', '2026-07')

      await calendar.locator('[data-ui-calendar-next]').click()

      await expect(calendar).toHaveAttribute('data-ui-calendar-month', '2026-08')
      await expect(calendar.locator('[data-ui-calendar-label]')).toHaveText('August 2026')
    }
  },
  {
    name: 'data-table-default',
    path: '/docs/components/data-table',
    prepare: async page => {
      const dataTable = page.locator('[data-ui-datatable]').first()

      await expect(dataTable).toHaveAttribute('data-ui-bound', 'true')
      await expect(dataTable.locator('tbody tr').first()).toContainText('@santi020k/lumen-astro')
      await expect(dataTable.locator('[data-ui-datatable-row-select]').first()).not.toBeChecked()
    }
  },
  {
    name: 'data-table-sorted',
    path: '/docs/components/data-table',
    prepare: async page => {
      const dataTable = page.locator('[data-ui-datatable]').first()
      const downloadsHeader = dataTable.locator('thead th').filter({ hasText: 'Downloads' })

      await expect(dataTable).toHaveAttribute('data-ui-bound', 'true')

      await downloadsHeader.locator('[data-ui-datatable-sort]').click()

      await expect(downloadsHeader).toHaveAttribute('aria-sort', 'ascending')
      await expect(dataTable.locator('tbody tr').first()).toContainText('@santi020k/lumen-elements')
    }
  },
  {
    name: 'data-table-row-selected',
    path: '/docs/components/data-table',
    prepare: async page => {
      const dataTable = page.locator('[data-ui-datatable]').first()
      const firstRow = dataTable.locator('tbody tr').first()

      await expect(dataTable).toHaveAttribute('data-ui-bound', 'true')

      await firstRow.locator('[data-ui-datatable-row-select]').check()

      // Table rows mark selection with data-state; aria-selected isn't valid on a plain table row.
      await expect(firstRow).toHaveAttribute('data-state', 'selected')
      await expect(page.locator('[data-selected-count]')).toHaveText('1')
    }
  },
  ...(
    [
      ['dialog', 'ex-dialog'],
      ['alert-dialog', 'ex-alert-dialog'],
      ['sheet', 'ex-sheet'],
      ['drawer', 'ex-drawer']
    ] as const
  ).map(
    ([component, id]): VisualScenario => ({
      name: `${component}-open`,
      path: `/docs/components/${component}`,
      fullPage: false,
      prepare: async page => {
        await page.locator(`[data-ui-${component}-trigger="${id}"]`).first().click()
        await expect(page.locator(`#${id}`)).toBeVisible()
      }
    })
  ),
  {
    name: 'toast-visible',
    path: '/docs/components/toast',
    prepare: async page => {
      await page.locator('[data-ex-toast="default"]').click()

      const toast = page.locator('[data-ui-toast][data-state="open"]').filter({ hasText: 'Draft saved' })

      await expect(toast).toBeVisible()
    }
  },
  {
    name: 'theme-playground-configured',
    path: '/docs/theme-playground',
    prepare: async page => {
      const playground = page.locator('.theme-playground')
      const darkScheme = playground.locator('[data-ui-theme-scheme="dark"]')
      const brandHue = playground.locator('[data-ui-theme-brand-hue-number]')
      const output = playground.locator('[data-ui-theme-output]')

      await expect(playground).toHaveAttribute('data-ui-theme-builder-bound', 'true')

      await darkScheme.click()
      await expect(darkScheme).toHaveAttribute('aria-pressed', 'true')

      await brandHue.fill('212')

      await expect(output).toHaveValue(/color-scheme: dark/)
      await expect(output).toHaveValue(/--brand: 212/)

      // Keep the sticky docs chrome at the top of the full-page capture after editing.
      await brandHue.blur()
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
    }
  },
  {
    name: 'docs-search-open',
    path: '/docs',
    fullPage: false,
    prepare: async page => {
      await page.getByRole('button', { name: 'Search Lumen' }).click()

      const dialog = page.getByRole('dialog', { name: 'Search Lumen', exact: true })
      const input = dialog.getByRole('combobox')

      await input.click()
      await page.keyboard.type('select')

      await expect(input).toHaveAttribute('aria-expanded', 'true')
      const results = dialog.getByRole('listbox')
      await expect(results.locator('[role="option"]').first()).toBeVisible()
    }
  }
]

for (const theme of themes) {
  if (selected) continue
  test(`template gallery renders consistently (${theme})`, async ({ page }) => {
    await preparePage(page, '/templates', theme)

    for (const card of await page.locator('.template-gallery-card').all()) {
      await card.scrollIntoViewIfNeeded()
      for (const image of await card.locator('img:visible').all()) {
        await image.evaluate(async element => {
          if (element instanceof HTMLImageElement) await element.decode()
        })
      }
    }
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })

    await expect(page).toHaveScreenshot(`template-gallery-${theme}.png`, {
      fullPage: true
    })
  })

  for (const slug of templateSlugs) {
    test(`${slug} template renders consistently (${theme})`, async ({ page }) => {
      await preparePage(page, `/templates/${slug}`, theme)

      if (slug === 'auth-onboarding') {
        // The email code segments load after the native input and change the page height.
        await expect(page.locator('#login-code')).toHaveAttribute('data-ui-enhanced', 'true')
        await expect(page.locator('[data-ui-input-otp-segments]')).toBeVisible()
      }

      await expect(page).toHaveScreenshot(`template-${slug}-${theme}.png`, {
        fullPage: true
      })
    })
  }
}

for (const theme of themes) {
  for (const slug of componentSlugs) {
    test(`${slug} page renders consistently (${theme})`, async ({ page }) => {
      await preparePage(page, `/docs/components/${slug}`, theme)

      if (slug === 'button') {
        // A full-page capture never scrolls the lazy mixer into the viewport.
        const mixer = page.locator('#button-mixer')
        await mixer.scrollIntoViewIfNeeded()
        await expect(mixer).toHaveAttribute('data-ready', '')
        await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' })
        })
      }

      await expect(page).toHaveScreenshot(`${slug}-${theme}.png`, {
        fullPage: true
      })
    })
  }
}

for (const theme of themes) {
  for (const scenario of interactiveScenarios) {
    if (selected && ![...selected].some(slug => scenario.path === `/docs/components/${slug}`)) continue
    test(`${scenario.name} state renders consistently (${theme})`, async ({ page }) => {
      await preparePage(page, scenario.path, theme)

      await scenario.prepare(page)

      await expect(page).toHaveScreenshot(`${scenario.name}-${theme}.png`, {
        fullPage: scenario.fullPage ?? true
      })
    })
  }
}
