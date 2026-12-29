import { expect, type Page, test } from '@playwright/test'

import type { LumenComponentName } from '../../packages/core/src/components.js'

import { verifyAstroChartActivation } from './chart-activation.js'
import { runtimeBehaviorComponentNames } from './component-coverage.js'
import { verifyFocusNavigation } from './focus-navigation.js'
import { openPreview } from './open-preview.js'

type BehaviorTestBody = (fixtures: { page: Page }) => Promise<void>

test('Popover navigates available controls and restores newly available actions', async ({ page }) => {
  await openPreview(page, 'popover')
  const preview = page.locator('.component-doc-preview')
  await preview.getByRole('button', { name: 'Invite teammates' }).click()
  await verifyFocusNavigation(preview.locator('[data-ui-popover] > div').last())
})

const registeredBehaviorComponents = new Set<LumenComponentName>()

test('AlertDialog keeps long actions reachable on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openPreview(page, 'alert-dialog')
  const preview = page.locator('.component-doc-preview')
  const trigger = preview.getByRole('button', { name: 'Delete project' })
  await trigger.click()
  const dialog = preview.getByRole('alertdialog')
  const cancel = dialog.getByRole('button', { name: 'Cancel' })
  const confirm = dialog.getByRole('button', { name: 'Delete' })
  await expect(cancel).toBeFocused()
  await confirm.evaluate(button => {
    button.textContent = 'Permanently delete this project and all deployments'
  })
  await page.keyboard.press('Tab')
  await expect(confirm).toBeFocused()
  await expect(confirm).toBeInViewport({ ratio: 1 })
  expect(await dialog.evaluate(panel => panel.scrollWidth <= panel.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('Dialog opens with native autofocus and dismisses only genuine backdrop presses', async ({ page }) => {
  await openPreview(page, 'dialog')
  const preview = page.locator('.component-doc-preview')
  const dialog = preview.locator('dialog')
  const trigger = preview.getByRole('button', { name: 'Edit profile' })
  await expect(dialog).toHaveAttribute('data-ui-bound', 'true')
  await dialog.evaluate(element => {
    const input = document.createElement('input')
    input.autofocus = true
    input.setAttribute('aria-label', 'Autofocus field')
    element.append(input)
  })
  await trigger.evaluate(element => {
    element.removeAttribute('id')
    Object.defineProperty(crypto, 'randomUUID', { configurable: true, value: undefined })
  })
  await trigger.click()
  await expect(dialog.getByRole('textbox', { name: 'Autofocus field' })).toBeFocused()
  // Backdrop coordinates must use the settled opening-transition geometry.
  await dialog.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished))
  })
  const bounds = await dialog.boundingBox()
  if (!bounds) throw new Error('Expected an open dialog')
  await page.mouse.click(bounds.x + 4, bounds.y + 4)
  await expect(dialog).toBeVisible()
  await page.mouse.move(bounds.x + 4, bounds.y + 4)
  await page.mouse.down()
  await page.mouse.move(bounds.x - 8, bounds.y - 8)
  await page.mouse.up()
  await expect(dialog).toBeVisible()
  await page.mouse.click(bounds.x - 8, bounds.y - 8)
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('Tabs switches panels while skipping disabled tabs on arrow and End keys', async ({ page }) => {
  await openPreview(page, 'tabs')
  const tabs = page.locator('.component-doc-preview [data-ui-tabs]').first()
  const triggers = tabs.getByRole('tab')
  const count = await triggers.count()
  expect(count).toBeGreaterThanOrEqual(3)
  await triggers.nth(1).evaluate(element => {
    element.setAttribute('disabled', '')
  })
  await triggers.first().focus()
  await triggers.first().press('ArrowRight')
  await expect(triggers.nth(2)).toBeFocused()
  await expect(triggers.nth(1)).toHaveAttribute('aria-selected', 'false')
  await triggers.nth(count - 1).evaluate(element => {
    element.setAttribute('disabled', '')
  })
  await triggers.first().focus()
  await triggers.first().press('End')
  await expect(triggers.nth(count > 3 ? count - 2 : 0)).toBeFocused()
})

const behaviorTest = (components: readonly LumenComponentName[], title: string, body: BehaviorTestBody) => {
  for (const component of components) {
    if (registeredBehaviorComponents.has(component)) {
      throw new Error(`${component} has more than one primary behavior scenario.`)
    }

    registeredBehaviorComponents.add(component)
  }

  test(title, body)
}

behaviorTest(['Combobox'], 'Combobox filters and commits a keyboard selection', async ({ page }) => {
  await openPreview(page, 'combobox')

  const input = page.locator('.component-doc-preview').getByRole('combobox', { name: 'Framework', exact: true })

  await input.fill('rea')
  await expect(input).toHaveAttribute('aria-expanded', 'true')
  await input.press('ArrowDown')
  await input.press('Enter')

  await expect(input).toHaveValue('react')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
})

behaviorTest(['Carousel'], 'Carousel controls move between pages of slides', async ({ page }) => {
  await openPreview(page, 'carousel')

  const preview = page.locator('.component-doc-preview')
  const viewport = preview.locator('[data-ui-carousel-viewport]')

  await expect(viewport).toHaveJSProperty('scrollLeft', 0)
  await preview.getByRole('button', { name: 'Next' }).click()

  await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeGreaterThan(0)

  await preview.getByRole('button', { name: 'Previous' }).click()

  await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBe(0)
})

behaviorTest(
  ['Cascader'],
  'Cascader keeps parent-first columns, switches branches, and reopens after selection',
  async ({ page }) => {
    await openPreview(page, 'cascader')

    const preview = page.locator('.component-doc-preview')
    const trigger = preview.locator('[data-ui-cascader] [data-ui-trigger]')
    const panel = preview.locator('[data-ui-cascader] [data-ui-panel]')
    const visibleColumns = panel.locator('.ui-cascader__column:visible')

    await expect(panel).toBeHidden()
    await trigger.click()
    await expect(panel).toBeVisible()
    await expect(visibleColumns).toHaveCount(1)
    await expect(visibleColumns.nth(0).getByRole('option')).toContainText(['Category A', 'Category B'])

    const categoryA = preview.getByRole('option', { name: 'Category A' })
    const categoryB = preview.getByRole('option', { name: 'Category B' })

    await categoryA.focus()
    await categoryA.press('ArrowDown')
    await expect(categoryB).toBeFocused()
    await categoryB.press('Home')
    await expect(categoryA).toBeFocused()
    await categoryA.press('ArrowRight')
    await expect(preview.getByRole('option', { name: 'Item A1' })).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(categoryA).toBeFocused()
    await expect(visibleColumns).toHaveCount(1)

    await categoryA.click()
    await expect(visibleColumns).toHaveCount(2)
    await expect(visibleColumns.nth(0)).toContainText('Category A')
    await expect(visibleColumns.nth(1).getByRole('option')).toHaveText(['Item A1', 'Item A2'])

    await categoryB.click()
    await expect(visibleColumns).toHaveCount(2)
    await expect(visibleColumns.nth(1).getByRole('option')).toHaveText(['Item B1'])

    await categoryA.click()
    await preview.getByRole('option', { name: 'Item A1' }).click()

    await expect(trigger).toContainText('Item A1')
    await expect(panel).toBeHidden()

    await trigger.click()
    await expect(panel).toBeVisible()
    await expect(visibleColumns).toHaveCount(2)
    await expect(visibleColumns.nth(0)).toContainText('Category A')
    await expect(visibleColumns.nth(1)).toContainText('Item A1')
  }
)

behaviorTest(['SpeedDial'], 'SpeedDial supports trigger, menu, and dismissal keyboard behavior', async ({ page }) => {
  await openPreview(page, 'speed-dial')

  const preview = page.locator('.component-doc-preview')
  const root = preview.locator('[data-ui-speed-dial]')
  const trigger = preview.getByRole('button', { name: 'Create new' })
  const firstAction = preview.getByRole('menuitem', { name: 'New document' })
  const lastAction = preview.getByRole('menuitem', { name: 'Upload media' })

  await expect(root).toHaveAttribute('data-state', 'open')
  await trigger.click()
  await expect(root).toHaveAttribute('data-state', 'closed')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  await trigger.press('ArrowDown')
  await expect(root).toHaveAttribute('data-state', 'open')
  await expect(firstAction).toBeFocused()

  await firstAction.press('End')
  await expect(lastAction).toBeFocused()
  await lastAction.press('Escape')
  await expect(root).toHaveAttribute('data-state', 'closed')
  await expect(trigger).toBeFocused()
})

behaviorTest(['ContextMenu'], 'ContextMenu opens from the keyboard and closes with Escape', async ({ page }) => {
  await openPreview(page, 'context-menu')

  const trigger = page.locator('.component-doc-preview [data-ui-context-menu-trigger]')
  const menu = page.locator('.component-doc-preview [role="menu"]')

  await trigger.focus()
  await trigger.press('Shift+F10')
  await expect(menu).toBeVisible()
  await expect(menu).toHaveAttribute('data-state', 'open')
  await menu.evaluate(element => {
    element.setAttribute('tabindex', '-1')
  })
  await menu.focus()
  await menu.press('ArrowUp')
  await expect(menu.getByRole('menuitem').last()).toBeFocused()
  await menu.focus()
  await menu.press('ArrowDown')
  await expect(menu.getByRole('menuitem').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})

behaviorTest(['DropdownMenu'], 'DropdownMenu closes from Escape and nested menu-item artwork', async ({ page }) => {
  await openPreview(page, 'dropdown-menu')

  const trigger = page.locator('.component-doc-preview [data-ui-trigger]')
  const menu = page.locator('.component-doc-preview [role="menu"]')

  await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeHidden()

  await trigger.click()

  const firstItem = menu.getByRole('menuitem').first()

  await firstItem.evaluate(item => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')

    svg.setAttribute('height', '16')
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('width', '16')
    path.setAttribute('d', 'M2 8h12')
    svg.append(path)
    item.prepend(svg)
  })
  await firstItem.locator('path').evaluate(path => {
    path.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })

  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeHidden()
})

behaviorTest(['Field'], 'Field reports invalid and valid form states', async ({ page }) => {
  await openPreview(page, 'field')

  const preview = page.locator('.component-doc-preview')
  const status = preview.locator('[data-ex-form-status]')

  await preview.getByRole('button', { name: 'Request access' }).click()
  await expect(status).toHaveText('Resolve the highlighted fields.')

  await preview.getByLabel('Email').fill('team@example.com')
  await preview.getByLabel('Workspace slug').fill('lumen-team')
  await preview.getByLabel('Invite code').fill('LUMEN-2026')
  await preview.getByRole('button', { name: 'Request access' }).click()

  await expect(status).toHaveText('Form is ready to submit.')
})

const rovingNavigationScenario =
  (slug: string, role: 'link' | 'menuitem'): BehaviorTestBody =>
  async ({ page }) => {
    await openPreview(page, slug)

    const items = page.locator(`.component-doc-preview [role="${role}"], .component-doc-preview a`)
    const first = items.nth(0)
    const second = items.nth(1)

    await first.focus()
    await first.press('ArrowRight')

    await expect(second).toBeFocused()
  }

behaviorTest(
  ['Menubar'],
  'Menubar supports horizontal keyboard navigation',
  rovingNavigationScenario('menubar', 'menuitem')
)

behaviorTest(['NavigationMenu'], 'NavigationMenu preserves ordinary link Tab order', async ({ page }) => {
  await openPreview(page, 'navigation-menu')

  const links = page.locator('.component-doc-preview a')

  await links.first().focus()
  await page.keyboard.press('Tab')
  await expect(links.nth(1)).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(links.first()).toBeFocused()
})

behaviorTest(['RadioGroup'], 'RadioGroup changes selection with arrow keys', async ({ page }) => {
  await openPreview(page, 'radio-group')

  const light = page.locator('.component-doc-preview input[value="light"]')
  const dark = page.locator('.component-doc-preview input[value="dark"]')

  await expect(dark).toBeChecked()
  await dark.focus()
  await dark.press('ArrowLeft')

  await expect(light).toBeChecked()
})

behaviorTest(['RichTextEditor'], 'RichTextEditor applies a toolbar command to selected content', async ({ page }) => {
  await openPreview(page, 'rich-text-editor')

  const preview = page.locator('.component-doc-preview')
  const editor = preview.locator('[contenteditable="true"]')
  const bold = preview.getByRole('button', { name: 'Bold' })

  const draft = editor.locator('p').first()

  // Select plain text: with Select All the selection starts in the already-bold heading, and macOS
  // editing toggles bold from the start of the selection, so the command would remove bold instead.
  await draft.selectText()
  await bold.click()

  await expect(draft.locator('b, strong')).not.toHaveCount(0)
  await expect(bold).toHaveAttribute('aria-pressed', 'true')
})

behaviorTest(['Schedule'], 'Schedule moves an event between slots', async ({ page }) => {
  await openPreview(page, 'schedule')

  const schedule = page.locator('.component-doc-preview [data-ui-schedule]')
  const planning = page.locator('#schedule-planning')
  const friday = page.locator('[data-ui-schedule-slot="friday"]')

  // The v6 week stacks its five slots in the preview column. Keep the source and the target on screen
  // together: scrolling the page between press and release cancels a native drag before it starts.
  await schedule.scrollIntoViewIfNeeded()
  await planning.dragTo(friday)

  await expect(friday.locator('#schedule-planning')).toHaveCount(1)
})

behaviorTest(
  ['Toast', 'ToastViewport'],
  'Toast creates a live notification in the toast viewport',
  async ({ page }) => {
    await openPreview(page, 'toast')

    await page.locator('.component-doc-preview [data-ex-toast="success"]').click()

    const toast = page.locator('[data-ui-toast][data-state="open"]')

    await expect(toast).toContainText('Published')
    await expect(toast).toContainText('The latest version is now live.')
  }
)

const invokeLumenInitUiPrimitives = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    const initialize = (window as Window & { LumenInitUiPrimitives?: (scope?: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives

    if (!initialize) throw new Error('Expected runtime initializer')

    await initialize()
  })

test('Toast binds static markup added after the initial runtime pass without duplicating per-toast dismissal', async ({
  page
}) => {
  await openPreview(page, 'toast')

  const preview = page.locator('.component-doc-preview')
  const existingToast = preview.locator('[data-ui-toast]').first()

  await expect(existingToast).toHaveAttribute('data-ui-bound', 'true')

  await preview.evaluate(root => {
    const toast = document.createElement('aside')

    toast.id = 'late-static-toast'
    toast.dataset.uiToast = ''
    toast.setAttribute('role', 'status')
    toast.textContent = 'Late static toast'
    root.append(toast)
  })

  const lateToast = page.locator('#late-static-toast')

  await expect(lateToast).not.toHaveAttribute('data-ui-bound', 'true')

  // The once-only document API guard must not block binding markup discovered on a later pass.
  await invokeLumenInitUiPrimitives(page)

  await expect(lateToast).toHaveAttribute('data-ui-bound', 'true')

  await lateToast.evaluate(element => {
    let removeCalls = 0

    Object.defineProperty(element, 'remove', {
      value: () => {
        removeCalls += 1
      }
    })

    Object.defineProperty(element, 'removeCalls', {
      get: () => removeCalls
    })
  })

  // Repeated initialization after client navigation must not rebind an already-bound toast.
  await invokeLumenInitUiPrimitives(page)
  await invokeLumenInitUiPrimitives(page)

  await lateToast.evaluate(element => {
    element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  })

  await expect(lateToast).toHaveAttribute('data-state', 'closed')
  await expect
    .poll(() =>
      lateToast.evaluate(element => {
        const calls: unknown = Reflect.get(element, 'removeCalls')
        if (typeof calls !== 'number') throw new Error('Expected dismissal count')
        return calls
      })
    )
    .toBe(1)
})

test('Toast ignores canceled and composing Escape keydown events', async ({ page }) => {
  await openPreview(page, 'toast')

  const toast = page.locator('.component-doc-preview [data-ui-toast]').first()

  await expect(toast).toHaveAttribute('data-ui-bound', 'true')

  await toast.evaluate(element => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        isComposing: true,
        key: 'Escape'
      })
    )
  })

  await expect(toast).not.toHaveAttribute('data-state', 'closed')

  await page.evaluate(() => {
    document.addEventListener(
      'keydown',
      event => {
        event.preventDefault()
      },
      { capture: true, once: true }
    )
  })

  await toast.evaluate(element => {
    element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  })

  await expect(toast).not.toHaveAttribute('data-state', 'closed')

  await toast.evaluate(element => {
    element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  })

  await expect(toast).toHaveAttribute('data-state', 'closed')
})

behaviorTest(['Tour'], 'Tour opens from its linked trigger and closes from its action', async ({ page }) => {
  await openPreview(page, 'tour')

  const preview = page.locator('.component-doc-preview')
  const tour = preview.locator('[data-ui-tour]')

  await expect(tour).toBeHidden()
  await preview.getByRole('button', { name: 'Start guided tour' }).click()
  await expect(tour).toBeVisible()
  await expect(tour.getByRole('dialog')).toContainText('Click this button to get started.')

  await tour.getByRole('button', { name: 'Done' }).click()
  await expect(tour).toBeHidden()
})

behaviorTest(['Tabs'], 'Tabs switches panels with arrow keys', async ({ page }) => {
  await page.setViewportSize({ height: 720, width: 320 })
  await openPreview(page, 'tabs')

  const preview = page.locator('.component-doc-preview')
  const astroTab = preview.getByRole('tab', { name: 'Astro' })
  const reactTab = preview.getByRole('tab', { exact: true, name: 'React' })
  const composeTab = preview.getByRole('tab', { name: 'Compose' })
  const tabList = preview.getByRole('tablist', { name: 'Package targets' })

  await astroTab.focus()
  await astroTab.press('ArrowRight')

  await expect(reactTab).toHaveAttribute('aria-selected', 'true')
  await expect(preview.getByRole('tabpanel', { exact: true, name: 'React' })).toBeVisible()

  await reactTab.press('End')

  await expect(composeTab).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => tabList.evaluate(element => element.scrollLeft)).toBeGreaterThan(0)
  await expect
    .poll(async () => {
      const listBox = await tabList.boundingBox()
      const tabBox = await composeTab.boundingBox()

      if (!listBox || !tabBox) return false

      return tabBox.x >= listBox.x && tabBox.x + tabBox.width <= listBox.x + listBox.width + 1
    })
    .toBe(true)
})

behaviorTest(['CodeTabs'], 'CodeTabs switches examples and restores the persisted selection', async ({ page }) => {
  await openPreview(page, 'code-tabs')

  const preview = page.locator('.component-doc-preview')
  const pnpmTab = preview.getByRole('tab', { name: 'pnpm', exact: true })
  const npmTab = preview.getByRole('tab', { name: 'npm', exact: true })

  await pnpmTab.focus()
  await pnpmTab.press('ArrowRight')

  await expect(npmTab).toBeFocused()
  await expect(npmTab).toHaveAttribute('aria-selected', 'true')
  await expect(preview.getByRole('tabpanel', { name: 'npm', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('preferred-package-manager'))).toBe('npm')

  await page.reload()

  await expect(page.locator('.component-doc-preview').getByRole('tab', { name: 'npm', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  )
})

behaviorTest(['TagGroup'], 'TagGroup removes a selected tag', async ({ page }) => {
  await openPreview(page, 'tag-group')

  const preview = page.locator('.component-doc-preview')

  await preview.getByRole('button', { name: 'Remove Astro' }).click()

  await expect(preview.getByText('Astro', { exact: true })).toHaveCount(0)
  await expect(preview.getByRole('listitem').filter({ hasText: 'Accessible' })).toBeVisible()
})

behaviorTest(['ToggleGroup'], 'ToggleGroup moves focus and pressed state with arrow keys', async ({ page }) => {
  await openPreview(page, 'toggle-group')

  const day = page.getByRole('button', { name: 'Day' })
  const week = page.getByRole('button', { name: 'Week' })

  await day.focus()
  await day.press('ArrowRight')

  await expect(week).toBeFocused()
  await expect(week).toHaveAttribute('aria-pressed', 'true')
})

behaviorTest(['VirtualList'], 'VirtualList updates its rendered window while scrolling', async ({ page }) => {
  await openPreview(page, 'virtual-list')

  const list = page.locator('.component-doc-preview [data-ui-virtual-list-mode="mounted"]')
  const initialStart = await list.getAttribute('data-ui-range-start')

  await list.evaluate(element => {
    element.scrollTop = element.scrollHeight
    element.dispatchEvent(new Event('scroll', { bubbles: true }))
  })

  await expect(list).not.toHaveAttribute('data-ui-range-start', initialStart ?? '0')
  await expect(list.locator(':scope > :not([data-ui-virtual-list-spacer]):not([hidden])')).not.toHaveCount(200)
  await expect(list.locator(':scope > :not([data-ui-virtual-list-spacer]):not([hidden])').last()).toHaveText(
    'Deployment #1'
  )
})

const dialogScenario =
  (slug: string, openLabel: string, closeLabel: string): BehaviorTestBody =>
  async ({ page }) => {
    await openPreview(page, slug)

    const preview = page.locator('.component-doc-preview')
    const trigger = preview.getByRole('button', { name: openLabel })
    const dialog = preview.locator('dialog')

    await expect(dialog).toBeHidden()
    await trigger.click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')

    await dialog.getByRole('button', { name: closeLabel }).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  }

behaviorTest(
  ['AlertDialog'],
  'AlertDialog opens, closes, and restores trigger focus',
  dialogScenario('alert-dialog', 'Delete project', 'Cancel')
)

behaviorTest(
  ['Dialog'],
  'Dialog opens, closes, and restores trigger focus',
  dialogScenario('dialog', 'Edit profile', 'Cancel')
)

behaviorTest(
  ['Drawer'],
  'Drawer opens, closes, and restores trigger focus',
  dialogScenario('drawer', 'Open filters', 'Close')
)

behaviorTest(
  ['Sheet'],
  'Sheet opens, closes, and restores trigger focus',
  dialogScenario('sheet', 'Open details', 'Close')
)

behaviorTest(
  ['Sidebar', 'SidebarTrigger'],
  'SidebarTrigger opens the collapsed Sidebar as a sheet until the viewport keeps it in flow',
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ height: 812, width: 375 })
    await openPreview(page, 'sidebar-trigger')

    const preview = page.locator('.component-doc-preview')
    const sidebar = preview.locator('[data-ui-sidebar]')
    const trigger = preview.getByRole('button', { name: 'Menu', exact: true })
    const close = sidebar.getByRole('button', { name: 'Close menu', exact: true })
    const isOpen = () => sidebar.evaluate(element => element.matches(':popover-open'))

    await expect(trigger).toBeVisible()
    await expect(sidebar).toBeHidden()

    await trigger.click()
    await expect.poll(isOpen).toBe(true)
    await expect(sidebar).toBeVisible()
    await expect(sidebar).toHaveAttribute('data-state', 'open')

    await close.focus()
    await page.keyboard.press('Escape')
    await expect.poll(isOpen).toBe(false)
    await expect(sidebar).toBeHidden()
    await expect(sidebar).toHaveAttribute('data-state', 'closed')
    await expect(trigger).toBeFocused()

    await trigger.press('Enter')
    await expect.poll(isOpen).toBe(true)
    await close.click()
    await expect.poll(isOpen).toBe(false)
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect.poll(isOpen).toBe(true)
    await page.setViewportSize({ height: 800, width: 1280 })
    await expect.poll(isOpen).toBe(false)
    await expect(trigger).toBeHidden()
    await expect(close).toBeHidden()
    await expect(sidebar).toBeVisible()
    await expect.poll(() => sidebar.evaluate(element => getComputedStyle(element).position)).toBe('static')
  }
)

test('SectionHeader opens contextual help from the keyboard and restores focus on Escape', async ({ page }) => {
  await openPreview(page, 'section-header')
  const preview = page.locator('.component-doc-preview')
  const trigger = preview.getByRole('button', { name: 'How access works' })
  const panel = preview.locator('[data-slot="section-header-help"] [popover]')

  await expect(panel).toBeHidden()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('Guests can open shared files')
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('SectionHeader inline help stays open when focus leaves and toggles from the keyboard', async ({ page }) => {
  await openPreview(page, 'section-header')
  const disclosure = page.locator('.component-doc-variant-preview [data-slot="section-header-help"] details')
  const trigger = disclosure.locator('summary')
  const explanation = disclosure.getByText('Only project owners can change who has access.')
  await expect(trigger).toHaveText('Who can change access?')
  await expect(explanation).toBeHidden()
  await trigger.focus()
  await page.keyboard.press('Space')
  await expect(explanation).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(trigger).not.toBeFocused()
  await expect(explanation).toBeVisible()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(explanation).toBeHidden()
  await expect(trigger).toBeFocused()
})

behaviorTest(['Banner'], 'sticky navigation follows a notice as it wraps and hides', async ({ page }) => {
  await openPreview(page, 'banner')
  const scope = page.locator('.component-doc-preview [data-ui-banner-scope]')
  const banner = scope.locator('[data-ui-banner]')
  const header = scope.locator('[data-ui-site-header]')
  const top = () => header.evaluate(element => Number.parseFloat(getComputedStyle(element).insetBlockStart))
  await expect(banner).toBeVisible()
  await expect.poll(top).toBeCloseTo(await banner.evaluate(element => element.getBoundingClientRect().height), 1)
  await scope.evaluate(element => {
    element.style.width = '12rem'
  })
  await expect.poll(top).toBeCloseTo(await banner.evaluate(element => element.getBoundingClientRect().height), 1)
  await banner.evaluate(element => {
    element.hidden = true
  })
  await expect.poll(top).toBe(0)
})

behaviorTest(
  ['SiteHeader'],
  'SiteHeader collapses its navigation inline or as a sheet until the header widens',
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ height: 812, width: 375 })
    await openPreview(page, 'site-header')

    const preview = page.locator('.component-doc-preview')
    const panelHeader = preview.locator('[data-ui-site-header]:not([data-collapse])')
    const panelToggle = panelHeader.getByRole('button', { name: 'Menu', exact: true })
    const panelNav = panelHeader.getByRole('navigation')

    await expect(panelNav).toBeHidden()
    await panelToggle.click()
    await expect(panelToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(panelNav).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panelToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelNav).toBeHidden()
    await expect(panelToggle).toBeFocused()

    const sheetHeader = preview.locator('[data-ui-site-header][data-collapse="sheet"]')
    const sheet = sheetHeader.locator('[data-slot="site-header-panel"]')
    const sheetToggle = sheetHeader.getByRole('button', { name: 'Menu', exact: true })
    const close = sheet.getByRole('button', { name: 'Close menu', exact: true })
    const isOpen = () => sheet.evaluate(element => element.matches(':popover-open'))

    await expect(sheet).toBeHidden()
    await sheetToggle.click()
    await expect.poll(isOpen).toBe(true)
    await expect(sheetToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(sheetHeader).toHaveAttribute('data-state', 'open')
    await expect(close).toBeFocused()

    await page.keyboard.press('Escape')
    await expect.poll(isOpen).toBe(false)
    await expect(sheetToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(sheetToggle).toBeFocused()

    await sheetToggle.press('Enter')
    await expect.poll(isOpen).toBe(true)
    await close.click()
    await expect.poll(isOpen).toBe(false)
    await expect(sheetToggle).toBeFocused()

    // A client router can handle the link itself. Focus leaving for an ancestor
    // on mouse down must not dismiss the sheet before that click reaches it.
    await sheetToggle.click()
    await expect(close).toBeFocused()
    const pricing = sheet.getByRole('link', { name: 'Pricing', exact: true })
    await pricing.evaluate(link => {
      link.addEventListener(
        'click',
        event => {
          event.preventDefault()
          link.setAttribute('data-followed', 'true')
        },
        { once: true }
      )
    })
    await pricing.click()
    await expect.poll(isOpen).toBe(false)
    await expect(sheet.locator('[data-followed]')).toHaveText('Pricing')

    await sheetToggle.click()
    await expect.poll(isOpen).toBe(true)
    // The header collapses below 40rem of its own width. At 1280px the docs preview column still holds
    // it under 40rem, so widen until the header itself is wide enough to show its links inline.
    await page.setViewportSize({ height: 800, width: 1600 })
    await expect
      .poll(() => sheetHeader.evaluate(element => element.getBoundingClientRect().width))
      .toBeGreaterThanOrEqual(640)
    await expect.poll(isOpen).toBe(false)
    await expect(sheetToggle).toBeHidden()
    await expect(close).toBeHidden()
    await expect(sheetHeader.getByRole('link', { name: 'Pricing', exact: true })).toBeVisible()
  }
)

behaviorTest(
  ['SearchDialog', 'SearchDialogTrigger'],
  'SearchDialogTrigger opens a SearchDialog that searches, moves through results, and returns focus',
  async ({ page }) => {
    await openPreview(page, 'search-dialog')

    const preview = page.locator('.component-doc-preview')
    const trigger = preview.getByRole('button', { name: 'Search components', exact: true })
    const dialog = preview.locator('dialog[data-ui-search-dialog]')
    const field = dialog.getByRole('searchbox', { name: 'Search query', exact: true })
    const status = dialog.getByRole('status')
    const results = dialog.getByRole('link')

    await expect(trigger).toHaveAttribute('href', '/docs/components')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).not.toHaveAttribute('aria-keyshortcuts')
    await expect(dialog).toBeHidden()

    await trigger.click()
    await expect(dialog).toBeVisible()
    await expect(field).toBeFocused()

    await field.fill('dialog')
    await expect(results.nth(1)).toBeVisible()

    const resultCount = await results.count()

    expect(resultCount).toBeLessThanOrEqual(8)
    await expect(status).toHaveText(`Results found: ${resultCount}`)
    await expect(results.first()).toHaveAttribute('href', /\/docs\/components\/dialog$/)

    await field.press('ArrowDown')
    await expect(results.first()).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(results.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(results.first()).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(results.last()).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(results.first()).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.press('Space')
    await expect(dialog).toBeVisible()
    await expect(status).toHaveText(`Results found: ${resultCount}`)

    await field.fill('no-such-component-0000')
    await expect(status).toHaveText('No results found.')
    await expect(results).toHaveCount(0)

    await field.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  }
)

behaviorTest(['Popover'], 'Popover toggles and dismisses with Escape', async ({ page }) => {
  await openPreview(page, 'popover')

  const preview = page.locator('.component-doc-preview')
  const trigger = preview.getByRole('button', { name: 'Invite teammates' })
  const panel = preview.locator('[data-ui-popover] > div').last()

  await expect(panel).toBeHidden()
  await trigger.click()
  await expect(panel).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

behaviorTest(['Popconfirm'], 'Popconfirm opens its confirmation dialog and dismisses with Escape', async ({ page }) => {
  await openPreview(page, 'popconfirm')

  const preview = page.locator('.component-doc-preview')
  const trigger = preview.locator('[data-ui-popconfirm] [data-ui-trigger]')
  const panel = preview.getByRole('dialog')

  await expect(panel).toBeHidden()
  await trigger.getByRole('button', { name: 'Delete' }).click()
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Cancel' }).focus()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
})

behaviorTest(['HoverCard'], 'HoverCard opens for keyboard focus and closes on Escape', async ({ page }) => {
  await openPreview(page, 'hover-card')

  const preview = page.locator('.component-doc-preview')
  const trigger = preview.getByRole('button', { name: 'Preview maintainer' })
  const root = preview.locator('[data-ui-hover-card]')
  const panel = root.locator(':scope > div').last()

  await expect(trigger).toHaveAttribute('data-ui-bound', 'true')
  await trigger.focus()
  await expect(panel).toBeVisible()
  await root.dispatchEvent('mouseleave')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await trigger.evaluate(element => {
    element.blur()
  })
  await trigger.focus()
  await expect(panel).toBeVisible()
  await panel.evaluate(element => {
    const action = document.createElement('button')
    action.textContent = 'View maintainer'
    element.append(action)
  })
  await panel.getByRole('button', { name: 'View maintainer' }).focus()
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(panel).toBeHidden()
  await trigger.evaluate(element => {
    element.blur()
  })
  await trigger.focus()
  await expect(panel).toBeVisible()
  await trigger.evaluate(element => {
    element.blur()
  })
  await expect(panel).toBeHidden()
})

test('HoverCard retains keyboard focus when adopted into another document', async ({ page }) => {
  await openPreview(page, 'hover-card')
  const root = page.locator('.component-doc-preview [data-ui-hover-card]')

  await expect(root.getByRole('button', { name: 'Preview maintainer' })).toHaveAttribute('data-ui-bound', 'true')
  const result = await root.evaluate(element => {
    const iframe = document.createElement('iframe')
    document.body.append(iframe)
    const destination = iframe.contentDocument
    if (!destination) throw new Error('Missing destination document')
    const trigger = element.querySelector<HTMLButtonElement>('button')
    const panel = element.querySelector<HTMLElement>(':scope > div:last-child')
    if (!trigger || !panel) throw new Error('Missing HoverCard controls')
    const originalAction = document.createElement('button')
    originalAction.textContent = 'Original action'
    panel.append(originalAction)
    destination.body.append(destination.adoptNode(element))
    const action = destination.createElement('button')
    action.textContent = 'Destination action'
    panel.append(action)
    trigger.focus()
    originalAction.focus()
    action.focus()
    originalAction.focus()
    return { hidden: panel.hidden, focused: destination.activeElement === originalAction }
  })

  expect(result).toEqual({ hidden: false, focused: true })
})

behaviorTest(['Tooltip'], 'Tooltip opens for keyboard focus and closes on Escape', async ({ page }) => {
  await openPreview(page, 'tooltip')

  const preview = page.locator('.component-doc-preview')
  const trigger = preview.getByRole('button', { name: 'Save changes' })
  const tooltip = preview.getByRole('tooltip')

  await expect(tooltip).toBeHidden()
  await trigger.focus()
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()
})

behaviorTest(['Toggle'], 'Toggle updates its authoritative pressed state', async ({ page }) => {
  await openPreview(page, 'toggle')

  const toggle = page.locator('.component-doc-preview [data-ui-toggle]').filter({ hasText: 'Pin project' })

  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
})

behaviorTest(['Code'], 'Code copies its block content and announces success', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (value: string) => {
          sessionStorage.setItem('test-copied-code', value)
          return Promise.resolve()
        }
      }
    })
  })
  await openPreview(page, 'code')

  const block = page.locator('.component-doc-preview [data-ui-code]').filter({ hasText: 'theme.ts' })
  const copy = block.getByRole('button')

  await expect(copy).toHaveAccessibleName('Copy code')
  await copy.click()
  await expect(copy).toHaveAccessibleName('Copied')
  const source = ['', '  const theme = "lumen";', '  const accent = "hsl(var(--accent))";', ''].join('\n')

  expect(await page.evaluate(() => sessionStorage.getItem('test-copied-code'))).toBe(source)
  await expect(copy.getByText('Copied', { exact: true })).toBeVisible()
  const announcement = page.locator('body > [aria-live="polite"][aria-atomic="true"]').filter({ hasText: /^Copied$/ })
  await expect(announcement).toHaveText('Copied')
})

behaviorTest(['Command'], 'Command filters actions from its search input', async ({ page }) => {
  await openPreview(page, 'command')

  const preview = page.locator('.component-doc-preview')
  const input = preview.getByRole('searchbox', { name: 'Command search' })
  const items = preview.locator('[data-ui-command-item]')

  await expect(items).toHaveCount(3)
  await input.fill('theme')
  // Each v6 item pairs its label with an icon and a shortcut hint, so match the label inside the item.
  await expect(items.filter({ hasText: 'Toggle theme' })).toBeVisible()
  await expect(items.filter({ hasText: 'Open documentation' })).toBeHidden()
  await expect(items.filter({ hasText: 'Create component' })).toBeHidden()
})

test('Command styles the input inside an Elements host like a direct header input', async ({ page }) => {
  await openPreview(page, 'command')

  const input = page.locator('.component-doc-preview').getByRole('searchbox', { name: 'Command search' })

  const readHeader = () =>
    input.evaluate(element => {
      const style = getComputedStyle(element)

      return {
        background: style.backgroundColor,
        borderBottom: style.borderBottomWidth,
        borderTop: style.borderTopWidth,
        minHeight: style.minHeight,
        paddingInline: style.paddingInlineStart
      }
    })

  const direct = await readHeader()

  expect(await input.evaluate(element => element.parentElement?.firstElementChild === element)).toBe(true)
  expect(direct.borderTop).toBe('0px')
  // lumen-input renders its native control inside a display: contents host with the same classes.
  await input.evaluate(element => {
    const host = document.createElement('lumen-input')

    host.setAttribute('class', element.getAttribute('class') ?? '')
    host.style.display = 'contents'
    element.replaceWith(host)
    host.append(element)
  })
  await expect.poll(readHeader).toEqual(direct)
})

behaviorTest(['Select'], 'Select commits a keyboard option to its native form control', async ({ page }) => {
  await openPreview(page, 'select')

  const select = page.locator('.component-doc-preview [data-ui-select]').first()
  const trigger = select.locator('[data-ui-select-trigger]')
  const native = select.locator('[data-ui-select-native]')

  await trigger.focus()
  await trigger.press('Enter')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  await expect(native).toHaveValue('react')
  await expect(trigger).toContainText('React')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

behaviorTest(['Resizable'], 'Resizable changes pane sizes from the keyboard', async ({ page }) => {
  await openPreview(page, 'resizable')

  const root = page.locator('.component-doc-preview [data-ui-resizable]')
  const handle = root.locator('[data-ui-resizable-handle]').first()

  await expect(root).toHaveAttribute('data-ui-resizable-enhanced', 'true')
  await expect(handle).toHaveAttribute('aria-valuenow', '28')
  await handle.focus()
  await handle.press('ArrowRight')
  await expect(handle).toHaveAttribute('aria-valuenow', '30')
})

behaviorTest(['InputOTP'], 'InputOTP synchronizes typed digits with its visual segments', async ({ page }) => {
  await openPreview(page, 'input-otp')

  const root = page.locator('.component-doc-preview [data-ui-input-otp]')
  const input = root.locator('[data-ui-input-otp-native]')

  await expect(root.getByRole('textbox', { name: 'Verification code' })).toHaveCount(1)
  await expect(root.getByRole('button')).toHaveCount(0)
  await input.fill('')
  await input.focus()
  await page.keyboard.type('654321')

  await expect(input).toHaveValue('654321')
  await expect(root.locator('[data-ui-input-otp-char]')).toHaveText(['6', '5', '4', '3', '2', '1', '\u00a0', '\u00a0'])
  await root.locator('[data-ui-input-otp-segment]').nth(2).click()
  await expect(input).toBeFocused()
  await expect(input).toHaveJSProperty('selectionStart', 2)
})

behaviorTest(['SeatMap'], 'SeatMap moves by the drawn plan and refuses seats past the maximum', async ({ page }) => {
  await openPreview(page, 'seat-map')

  // The variants on this page show more maps.
  const root = page.locator('.component-doc-preview [data-ui-seat-map]').first()
  const seat = (id: string) => root.locator(`input[value="${id}"]`)
  const summary = root.locator('[data-slot="seat-map-summary"]')

  await expect(root.getByRole('checkbox', { name: 'Seat 1', exact: true }).first()).toHaveValue('A1')
  await expect(root.locator('input[tabindex="0"]')).toHaveCount(1)
  await expect(summary).toHaveText('No seats selected')

  await seat('A1').focus()
  await seat('A1').press('ArrowUp')
  await expect(seat('A1')).toBeFocused()
  await seat('A1').press('ArrowRight')
  await expect(seat('A2')).toBeFocused()
  await seat('A2').press('ArrowDown')
  await expect(seat('B2')).toBeFocused()
  // B3 is taken, so it is skipped.
  await expect(seat('B3')).toBeDisabled()
  await seat('B2').press('ArrowRight')
  await expect(seat('B4')).toBeFocused()
  await seat('B4').press('End')
  await expect(seat('B12')).toBeFocused()
  await seat('B12').press('Home')
  await expect(seat('B1')).toBeFocused()

  for (const id of ['B1', 'B2', 'B4', 'B5']) {
    await expect(seat(id)).toBeFocused()
    await seat(id).press('Space')
    await expect(seat(id)).toBeChecked()
    await seat(id).press('ArrowRight')
  }

  await expect(summary).toHaveText('4 selected: B1, B2, B4, B5')
  await seat('B6').press('Space')
  await expect(seat('B6')).not.toBeChecked()
  await expect(seat('B6')).toBeFocused()
  await expect(summary).toHaveText('You can choose up to 4')
  await expect(root.locator('input:checked')).toHaveCount(4)

  await seat('B5').press('Space')
  await expect(summary).toHaveText('3 selected: B1, B2, B4')
  await expect(root.locator('input[tabindex="0"]')).toHaveCount(1)
})

behaviorTest(['DataTable'], 'DataTable sorts records and reports row selection', async ({ page }) => {
  await openPreview(page, 'data-table')

  const preview = page.locator('.component-doc-preview')
  const table = preview.locator('[data-ui-datatable]')
  const downloads = table.locator('thead th').filter({ hasText: 'Downloads' })
  const firstRow = table.locator('tbody tr').first()

  await downloads.locator('[data-ui-datatable-sort]').click()
  await expect(downloads).toHaveAttribute('aria-sort', 'ascending')
  await expect(firstRow).toContainText('@santi020k/lumen-elements')

  await firstRow.locator('[data-ui-datatable-row-select]').check()
  // aria-selected is only valid on grid rows; a static table row carries selection in data-state.
  await expect(firstRow).toHaveAttribute('data-state', 'selected')
  await expect(firstRow).not.toHaveAttribute('aria-selected')
  await expect(preview.locator('[data-selected-count]')).toHaveText('1')
})

test('DataTable requests server sorting from the displayed header state', async ({ page }) => {
  await openPreview(page, 'data-table')
  const header = page.locator('.component-doc-preview thead th').filter({ hasText: 'Downloads' })
  const result = await header.evaluate(element => {
    const root = element.closest('[data-ui-datatable]')
    const button = element.querySelector('[data-ui-datatable-sort]')

    if (!(root instanceof HTMLElement) || !(button instanceof HTMLButtonElement)) {
      throw new Error('Missing data table controls')
    }
    root.dataset.uiDatatableSortMode = 'manual'
    element.setAttribute('aria-sort', 'ascending')
    const rows = () => [...root.querySelectorAll('tbody tr')].map(row => row.textContent)
    const before = rows()
    const events: unknown[] = []

    root.addEventListener('ui:data-table-sort-change', event => {
      if (event instanceof CustomEvent) {
        const detail: unknown = event.detail

        events.push(detail)
      }
    })
    button.click()

    return { before, after: rows(), events, direction: element.getAttribute('aria-sort') }
  })

  expect(result.after).toEqual(result.before)
  expect(result.direction).toBe('descending')
  expect(result.events).toEqual([expect.objectContaining({ direction: 'descending' })])
})

behaviorTest(['Calendar'], 'Calendar navigates months and commits a selected day', async ({ page }) => {
  await openPreview(page, 'calendar')

  const calendar = page.locator('.component-doc-preview [data-ui-calendar]').first()
  const input = calendar.locator('[data-ui-calendar-input]')

  await expect(calendar).toHaveAttribute('data-ui-calendar-month', '2026-07')
  await calendar.locator('[data-ui-calendar-next]').click()
  await expect(calendar).toHaveAttribute('data-ui-calendar-month', '2026-08')

  const day = calendar.locator('[data-ui-calendar-day]:not([aria-disabled="true"])').filter({ hasText: /^15$/ })

  await day.click()
  await expect(input).toHaveValue('2026-08-15')
})

behaviorTest(['DatePicker'], 'DatePicker opens its calendar and commits a date', async ({ page }) => {
  await openPreview(page, 'date-picker')

  const picker = page.locator('.component-doc-preview [data-ui-date-picker]').first()
  const trigger = picker.locator('[data-ui-date-picker-trigger]')
  const native = picker.locator('[data-ui-date-picker-native]')
  const popover = picker.locator('[data-ui-date-picker-popover]')

  await trigger.click()
  await expect(popover).toBeVisible()

  const day = popover.locator('[data-ui-calendar-day]:not([aria-disabled="true"])').filter({ hasText: /^15$/ }).first()

  await day.click()
  await expect(native).not.toHaveValue('')
  await expect(popover).toBeHidden()
  await expect(trigger).toBeFocused()
})

behaviorTest(['DateRangePicker'], 'DateRangePicker keeps start and end constraints synchronized', async ({ page }) => {
  await openPreview(page, 'date-range-picker')

  const root = page.locator('.component-doc-preview [data-ui-date-range-picker]')
  const inputs = root.locator('[data-ui-date-picker-native]')
  const start = inputs.nth(0)
  const end = inputs.nth(1)

  await expect(root).toHaveAttribute('data-range-state', 'complete')
  await expect(end).toHaveAttribute('min', '2026-07-06')
  await expect(start).toHaveAttribute('max', '2026-07-10')

  await start.evaluate((element: HTMLInputElement) => {
    element.value = '2026-07-12'
    element.dispatchEvent(new Event('change', { bubbles: true }))
  })

  await expect(end).toHaveValue('2026-07-12')
  await expect(end).toHaveAttribute('min', '2026-07-12')
})

const treeKeyboardScenario =
  (slug: 'tree' | 'tree-grid', itemRole: 'row' | 'treeitem'): BehaviorTestBody =>
  async ({ page }) => {
    await openPreview(page, slug)

    const collection = page.locator(`.component-doc-preview [role="${slug === 'tree' ? 'tree' : 'treegrid'}"]`)
    const items = collection.getByRole(itemRole)
    const first = items.nth(slug === 'tree-grid' ? 1 : 0)
    const second = items.nth(slug === 'tree-grid' ? 2 : 1)

    await expect(collection).toHaveAttribute('data-ui-bound', 'true')
    await first.focus()
    await first.press('ArrowDown')
    await expect(second).toBeFocused()
    await first.focus()
    await first.press('ArrowLeft')
    await expect(first).toHaveAttribute('aria-expanded', 'false')
  }

behaviorTest(['Tree'], 'Tree supports roving focus and branch collapse', treeKeyboardScenario('tree', 'treeitem'))

behaviorTest(
  ['TreeGrid'],
  'TreeGrid supports roving focus and branch collapse',
  treeKeyboardScenario('tree-grid', 'row')
)

behaviorTest(['ThemeBuilder'], 'ThemeBuilder updates its exported CSS when token controls change', async ({ page }) => {
  await openPreview(page, 'theme-builder')

  const builder = page.locator('.component-doc-preview [data-ui-theme-builder]')
  const hue = builder.locator('[data-ui-theme-brand-hue]')
  const output = builder.locator('[data-ui-theme-output]')

  await expect(builder).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  await hue.fill('212')
  await expect(output).toHaveValue(/^:root \{\n {2}color-scheme: (light|dark);/)
  await expect(output).toHaveValue(/--brand: 212/)
})

behaviorTest(['ThemeToggle'], 'ThemeToggle changes and persists the site-wide theme', async ({ page }) => {
  await page.addInitScript(() => {
    if (window.localStorage.getItem('lumen-theme') === null) {
      window.localStorage.setItem('lumen-theme', 'santi020k-dark')
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'theme-toggle')

  const toggle = page.locator('.component-doc-preview [data-ui-theme-toggle]')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-dark')
  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark mode')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'santi020k-light')
})

behaviorTest(['FileUpload'], 'FileUpload reports selected files and updates its state', async ({ page }) => {
  await openPreview(page, 'file-upload')

  const root = page.locator('.component-doc-preview [data-ui-file-upload]')
  const input = root.locator('[data-ui-file-upload-input]')

  await input.setInputFiles({
    buffer: Buffer.from('image'),
    mimeType: 'image/png',
    name: 'avatar.png'
  })

  await expect(root).toHaveAttribute('data-state', 'selected')
  await expect(root.locator('[data-ui-file-upload-files]')).toHaveText('avatar.png')
  await root.evaluate(element => {
    const form = document.createElement('form')
    const reset = document.createElement('button')

    element.before(form)
    form.append(element)
    reset.type = 'reset'
    reset.textContent = 'Reset upload'
    form.append(reset)
    form.addEventListener(
      'reset',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
  })
  const reset = page.getByRole('button', { name: 'Reset upload' })

  await reset.click()
  await expect(root.locator('[data-ui-file-upload-files]')).toHaveText('avatar.png')
  await reset.click()
  await expect(root).toHaveAttribute('data-state', 'idle')
  await expect(root.locator('[data-ui-file-upload-files]')).toBeEmpty()
  expect(await input.evaluate(element => element instanceof HTMLInputElement && element.files?.length)).toBe(0)
})

behaviorTest(['Anchor'], 'Anchor initializes section tracking for in-page links', async ({ page }) => {
  await openPreview(page, 'anchor')

  const anchor = page.locator('.component-doc-preview [data-ui-anchor]')

  await expect(anchor).toHaveAttribute('data-ui-bound', 'true')
  await expect(anchor.getByRole('link', { name: 'Introduction' })).toHaveAttribute('href', '#section-1')
  await expect(anchor.getByRole('link', { name: 'Introduction' })).toHaveAttribute('data-active', 'true')
})

behaviorTest(['Transfer'], 'Transfer moves checked items between collections', async ({ page }) => {
  await openPreview(page, 'transfer')

  const root = page.locator('.component-doc-preview [data-ui-transfer]')
  const source = root.locator('[data-ui-transfer-list][data-side="source"]')
  const target = root.locator('[data-ui-transfer-list][data-side="target"]')

  await source.getByRole('checkbox', { name: 'Item 1' }).check()
  await root.getByRole('button', { name: 'Move to Target' }).click()

  await expect(source.getByText('Item 1', { exact: true })).toHaveCount(0)
  await expect(target.getByText('Item 1', { exact: true })).toBeVisible()
})

behaviorTest(['Mentions'], 'Mentions filters suggestions and inserts the selected value', async ({ page }) => {
  await openPreview(page, 'mentions')

  const root = page.locator('.component-doc-preview [data-ui-mentions]')
  const input = root.locator('[data-ui-mentions-input]')
  const list = root.locator('[data-ui-mentions-list]')

  await input.fill('Hello @al')
  await expect(list).toBeVisible()
  await expect(input).toHaveAttribute('aria-expanded', 'true')
  await expect(root.getByRole('option', { name: 'alice' })).toBeVisible()
  await expect(root.getByRole('option', { name: 'bob' })).toBeHidden()
  await input.press('Enter')
  await expect(input).toHaveValue('Hello @alice ')
  await expect(list).toBeHidden()
  await expect(input).toHaveAttribute('aria-expanded', 'false')
})

test('Mentions keeps option buttons out of the tab sequence while keyboard and pointer selection still work', async ({
  page
}) => {
  await openPreview(page, 'mentions')
  await page.clock.install()

  const root = page.locator('.component-doc-preview [data-ui-mentions]')
  const input = root.locator('[data-ui-mentions-input]')
  const list = root.locator('[data-ui-mentions-list]')
  const aliceOption = root.getByRole('option', { name: 'alice' })

  await root.evaluate(element => {
    const nextField = document.createElement('input')

    nextField.type = 'text'
    nextField.setAttribute('aria-label', 'Next field')
    element.insertAdjacentElement('afterend', nextField)
  })

  const nextField = page.getByRole('textbox', { name: 'Next field' })

  await input.fill('Hello @al')
  await expect(list).toBeVisible()
  await expect(aliceOption).toHaveAttribute('tabindex', '-1')

  await input.focus()
  await page.keyboard.press('Tab')
  await expect(nextField).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await expect(input).toBeFocused()

  await input.fill('Hello @al')
  await page.clock.runFor(150)
  await expect(list).toBeVisible()
  await input.press('Enter')
  await expect(input).toHaveValue('Hello @alice ')
  await expect(list).toBeHidden()

  await input.fill('Hello @al')
  await expect(list).toBeVisible()
  await aliceOption.click()
  await expect(input).toHaveValue('Hello @alice ')
  await expect(list).toBeHidden()
  await input.fill('Hello @al')
  await expect(list).toBeVisible()
  await nextField.focus()
  await page.clock.runFor(150)
  await expect(list).toBeHidden()
})

behaviorTest(['TreeSelect'], 'TreeSelect commits a node and closes its disclosure', async ({ page }) => {
  await openPreview(page, 'tree-select')

  const root = page.locator('.component-doc-preview [data-ui-tree-select]')
  const trigger = root.locator('[data-ui-trigger]')
  const panel = root.locator('[data-ui-panel]')

  await trigger.click()
  await expect(panel).toBeVisible()
  await root.getByRole('treeitem', { name: 'Child' }).click()
  await expect(trigger).toContainText('Child')
  await expect(panel).toBeHidden()
})

behaviorTest(['BackToTop'], 'BackToTop scrolls the document to the beginning', async ({ page }) => {
  await openPreview(page, 'back-to-top')

  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight)
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Back to top' }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

behaviorTest(
  ['ShareLinks'],
  'ShareLinks reveals native sharing only when supported and reports the result',
  async ({ page }) => {
    await page.addInitScript(() => {
      const shared: ShareData[] = []

      Object.defineProperty(window, '__lumenShared', { value: shared })
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: (data: ShareData) => {
          shared.push(data)

          return Promise.resolve()
        }
      })
    })

    await openPreview(page, 'share-links')

    const shareLinks = page.locator('.component-doc-preview .ui-share-links').first()
    const native = shareLinks.locator('[data-ui-share-native]')

    await expect(native).toBeVisible()

    const result = page.evaluate(
      () =>
        new Promise<string>(resolve => {
          document.querySelector('.component-doc-preview .ui-share-links')?.addEventListener(
            'ui:share-result',
            event => {
              const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

              resolve(typeof detail === 'object' && detail !== null && 'result' in detail ? String(detail.result) : '')
            },
            { once: true }
          )
        })
    )

    await native.click()

    expect(await result).toBe('shared')
    await expect
      .poll(() =>
        page.evaluate(() => {
          const shared: unknown = Reflect.get(window, '__lumenShared')

          return Array.isArray(shared) ? shared.length : 0
        })
      )
      .toBe(1)
    await expect(native).not.toHaveAttribute('aria-busy', 'true')
  }
)

behaviorTest(['ScrollReveal'], 'ScrollReveal becomes visible when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'scroll-reveal')

  const reveals = page.locator('.component-doc-preview [data-ui-scroll-reveal]')

  // The v6 preview shows the slide-up, rule and curtain variants; every one must reveal at once.
  await expect(reveals).not.toHaveCount(0)

  for (const reveal of await reveals.all()) {
    await expect(reveal).not.toHaveAttribute('data-ui-scroll-reveal-bound')
    await expect(reveal).toHaveClass(/is-revealed/)
    await expect(reveal).toBeVisible()
    await expect(reveal).toHaveCSS('opacity', '1')
  }
})

behaviorTest(['Toolbar'], 'Toolbar provides roving keyboard focus to its controls', async ({ page }) => {
  await openPreview(page, 'toolbar')

  const toolbar = page.locator('.component-doc-preview [data-ui-toolbar]')
  const buttons = toolbar.getByRole('button')

  await buttons.first().focus()
  await buttons.first().press('ArrowRight')
  await expect(buttons.nth(1)).toBeFocused()
})

behaviorTest(
  ['AnimatedNumber'],
  'AnimatedNumber settles on its accessible value with reduced motion',
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPreview(page, 'animated-number')

    const number = page.locator('.component-doc-preview [data-ui-animated-number]').first()
    const output = number.locator('[data-ui-animated-number-output]')
    const accessibleValue = number.locator('.ui-sr-only')

    await expect(number).toHaveAttribute('data-ui-bound', 'true')
    await expect(output).toHaveText((await accessibleValue.textContent()) ?? '')
  }
)

behaviorTest(['CopyButton'], 'CopyButton copies its target and exposes completion state', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await openPreview(page, 'copy-button')

  const button = page.locator('.component-doc-preview [data-ui-copy-button]').first()

  const successEvent = page.evaluate(
    () =>
      new Promise<string>(resolve => {
        document.querySelector('[data-ui-copy-button]')?.addEventListener(
          'ui:copy-success',
          event => {
            resolve((event as CustomEvent<{ value: string }>).detail.value)
          },
          { once: true }
        )
      })
  )

  await button.click()

  expect(await successEvent).toContain('Join the Lumen workspace')
  await expect(button).toHaveAttribute('data-state', 'copied')
  await expect(button).toHaveAttribute('aria-label', 'Message copied')
  await expect(button.locator('[data-slot="copy-idle"]')).toBeHidden()
  await expect(button.locator('[data-slot="copy-copied"]')).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Join the Lumen workspace')
})

behaviorTest(
  ['SecretValue'],
  'SecretValue loads on reveal, offers copy, and removes the value when hidden',
  async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await openPreview(page, 'secret-value')

    const preview = page.locator('.component-doc-preview')
    const root = preview.locator('[data-ui-secret-value]').first()
    const toggle = root.getByRole('button', { name: 'Show Sandbox API key' })

    await expect(root).toHaveAttribute('data-state', 'hidden')
    await expect(root).not.toContainText('demo_sk_0000_not_a_real_key')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await toggle.click()
    await expect(root).toHaveAttribute('data-state', 'revealed')
    await expect(root.locator('[data-slot="secret-value-text"]')).toHaveText('demo_sk_0000_not_a_real_key')

    const hide = root.getByRole('button', { name: 'Hide Sandbox API key' })

    await expect(hide).toHaveAttribute('aria-expanded', 'true')
    await root.getByRole('button', { name: 'Copy Sandbox API key' }).click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('demo_sk_0000_not_a_real_key')

    await hide.click()
    await expect(root).toHaveAttribute('data-state', 'hidden')
    await expect(root).not.toContainText('demo_sk_0000_not_a_real_key')
    await expect(root.getByRole('button', { name: /^Copy/u })).toHaveCount(0)
  }
)

test('DotSurface only exposes controls when the content is ready', async ({ page }) => {
  await openPreview(page, 'dot-surface')
  const root = page.locator('.component-doc-preview [data-slot="dot-surface"]').first()
  const content = root.locator('[data-slot="dot-surface-content"]')
  await content.evaluate(element => {
    const button = document.createElement('button')
    button.style.visibility = 'visible'
    button.textContent = 'Edit card'
    element.append(button)
  })
  const action = content.locator('button').last()
  await expect(content).toHaveAttribute('inert', '')
  await action.focus()
  await expect(action).not.toBeFocused()
  await page.locator('[data-dot-surface-status="ready"]').first().click()
  await expect(content).not.toHaveAttribute('inert', '')
  await action.focus()
  await expect(action).toBeFocused()
  await page.locator('[data-dot-surface-status="error"]').first().click()
  await expect(content).toHaveAttribute('inert', '')
  await action.focus()
  await expect(action).not.toBeFocused()
  await expect(root.getByRole('status')).toHaveCount(1)
})

behaviorTest(
  ['DotVeil'],
  'DotVeil keeps its content out of reach until someone opens it, and covers it again',
  async ({ page }) => {
    await openPreview(page, 'dot-veil')

    const root = page.locator('.component-doc-preview [data-ui-dot-veil]')
    const content = root.locator('[data-slot="dot-veil-content"]')
    const show = root.getByRole('button', { name: 'Show the ending', exact: true })
    const hide = root.getByRole('button', { name: 'Hide the ending', exact: true })

    await root.evaluate(element => {
      element.addEventListener('ui:dot-veil-change', event => {
        if (event instanceof CustomEvent) element.setAttribute('data-last-change', JSON.stringify(event.detail))
      })
    })
    await expect(root).toHaveAttribute('data-state', 'closed')
    await expect(content).toBeHidden()
    await expect(show).toHaveAttribute('aria-expanded', 'false')

    // The button opens it from the keyboard, keeps focus and changes its name.
    await show.focus()
    await page.keyboard.press('Enter')
    await expect(content).toBeVisible()
    await expect(hide).toBeFocused()
    await expect(hide).toHaveAttribute('aria-expanded', 'true')
    await expect(root).toHaveAttribute('data-last-change', '{"open":true}')

    await page.keyboard.press('Space')
    await expect(content).toBeHidden()
    await expect(show).toBeFocused()
    await expect(root).toHaveAttribute('data-last-change', '{"open":false}')
  }
)

behaviorTest(
  ['InlineEdit'],
  'InlineEdit edits in place, cancels with Escape, keeps an invalid value open, and announces a save',
  async ({ page }) => {
    await openPreview(page, 'inline-edit')

    const preview = page.locator('.component-doc-preview')
    const root = preview.locator('[data-ui-inline-edit]').first()
    const edit = root.getByRole('button', { name: 'Edit Project name', exact: true })
    const field = root.getByRole('textbox', { name: 'Project name', exact: true })
    const error = root.locator('[data-slot="inline-edit-error"]')
    const status = root.getByRole('status')

    await expect(root).toHaveAttribute('data-state', 'reading')
    await expect(root.getByRole('heading', { level: 3, name: 'Atlas', exact: true })).toBeVisible()
    await expect(field).toBeHidden()

    // Edit opens the field with the saved value and moves focus into it.
    await edit.click()
    await expect(root).toHaveAttribute('data-state', 'editing')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('Atlas')

    // Escape drops the draft and returns focus to Edit.
    await field.fill('Draft name')
    await page.keyboard.press('Escape')
    await expect(root).toHaveAttribute('data-state', 'reading')
    await expect(root.getByRole('heading', { level: 3, name: 'Atlas', exact: true })).toBeVisible()
    await expect(edit).toBeFocused()

    // Enter on Edit opens the editor again with the saved value.
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('Atlas')

    // Spaces are trimmed, so the required field is empty and the editor stays open with the error.
    await field.fill('   ')
    await page.keyboard.press('Enter')
    await expect(root).toHaveAttribute('data-state', 'editing')
    await expect(field).toHaveValue('')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toBeFocused()
    await expect(error).toBeVisible()
    await expect(error).toHaveText(/\S/u)

    // Typing clears the error; Enter saves, shows the new value, and returns focus to Edit.
    await field.fill('Atlas redesign')
    await expect(field).not.toHaveAttribute('aria-invalid')
    await expect(error).toBeHidden()
    await page.keyboard.press('Enter')
    await expect(root).toHaveAttribute('data-state', 'reading')
    await expect(root.getByRole('heading', { level: 3, name: 'Atlas redesign', exact: true })).toBeVisible()
    await expect(edit).toBeFocused()
    await expect(status).toHaveText('Project name saved.')

    // A multiline field keeps Enter for new lines and saves with Control or Command and Enter.
    const description = preview.locator('[data-ui-inline-edit]').nth(1)
    const descriptionField = description.getByRole('textbox', { name: 'Description', exact: true })

    await expect(description.locator('[data-slot="inline-edit-value"]')).toHaveAttribute('data-empty', '')
    await description.getByRole('button', { name: 'Edit Description', exact: true }).click()
    await expect(descriptionField).toBeFocused()
    await page.keyboard.type('Shared design files')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Weekly review')
    await expect(description).toHaveAttribute('data-state', 'editing')
    await expect(descriptionField).toHaveValue('Shared design files\nWeekly review')
    await page.keyboard.press('ControlOrMeta+Enter')
    await expect(description).toHaveAttribute('data-state', 'reading')
    await expect(description.locator('[data-slot="inline-edit-value"]')).not.toHaveAttribute('data-empty')
    await expect(description.locator('[data-slot="inline-edit-value"]')).toContainText('Weekly review')
    await expect(description.getByRole('status')).toHaveText('Description saved.')
  }
)

behaviorTest(
  ['Reasoning'],
  'Reasoning opens while streaming, closes once, and keeps a choice the reader made',
  async ({ page }) => {
    await openPreview(page, 'reasoning')

    const preview = page.locator('.component-doc-preview')
    const streaming = preview.locator('[data-ui-reasoning]').first()
    const finished = preview.locator('[data-ui-reasoning]').nth(1)
    const finishedContent = finished.locator('[data-ui-reasoning-content]')

    await expect(streaming).toHaveJSProperty('open', true)
    await expect(streaming.locator('[data-ui-reasoning-content]')).toHaveAttribute('aria-busy', 'true')
    await expect(streaming.locator('[data-ui-reasoning-content]')).toHaveAttribute('aria-live', 'off')
    await expect(finished).toHaveJSProperty('open', false)

    await streaming.evaluate(element => {
      element.setAttribute('data-status', 'complete')
    })
    await expect(streaming).toHaveJSProperty('open', false)
    await expect(streaming.locator('[data-ui-reasoning-content]')).toHaveAttribute('aria-busy', 'false')

    // Opening it by keyboard is the reader's choice, so a later status change leaves it open.
    await finished.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(finished).toHaveJSProperty('open', true)

    await finished.evaluate(element => {
      element.setAttribute('data-status', 'streaming')
    })
    await expect(finishedContent).toHaveAttribute('aria-busy', 'true')
    await finished.evaluate(element => {
      element.setAttribute('data-status', 'complete')
    })
    await expect(finishedContent).toHaveAttribute('aria-busy', 'false')
    await expect(finished).toHaveJSProperty('open', true)
  }
)

behaviorTest(
  ['MessageActions'],
  'MessageActions toggles one rating, requests a retry, and stays inert while streaming',
  async ({ page }) => {
    await openPreview(page, 'message-actions')

    const preview = page.locator('.component-doc-preview')
    const actions = preview.locator('[data-ui-message-actions]').first()
    const good = actions.getByRole('button', { name: 'Good response', exact: true })
    const bad = actions.getByRole('button', { name: 'Bad response', exact: true })

    await expect(actions).toHaveAttribute('role', 'group')
    await expect(actions).toHaveAttribute('data-feedback', 'positive')
    await expect(good).toHaveAttribute('aria-pressed', 'true')
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    // Record each event on the root so the assertions can wait for it.
    await actions.evaluate(element => {
      const record = (event: Event): void => {
        if (event instanceof CustomEvent) element.dataset.lastEvent = `${event.type} ${JSON.stringify(event.detail)}`
      }

      element.addEventListener('ui:message-feedback', record)
      element.addEventListener('ui:message-retry', record)
    })

    await bad.click()
    await expect(actions).toHaveAttribute(
      'data-last-event',
      'ui:message-feedback {"messageId":"release-preview","value":"negative"}'
    )
    await expect(actions).toHaveAttribute('data-feedback', 'negative')
    await expect(bad).toHaveAttribute('aria-pressed', 'true')
    await expect(good).toHaveAttribute('aria-pressed', 'false')

    // Pressing the selected rating again clears it.
    await bad.press('Enter')
    await expect(actions).toHaveAttribute(
      'data-last-event',
      'ui:message-feedback {"messageId":"release-preview","value":null}'
    )
    await expect(actions).toHaveAttribute('data-feedback', '')
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    await actions.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(actions).toHaveAttribute('data-last-event', 'ui:message-retry {"messageId":"release-preview"}')

    const streaming = preview.locator('[data-ui-message-actions]').nth(1)

    await expect(streaming.getByRole('button', { name: 'Retry', exact: true })).toBeDisabled()
    await expect(streaming.getByRole('button', { name: 'Good response', exact: true })).toBeDisabled()
    await expect(streaming.getByRole('button', { name: 'Bad response', exact: true })).toBeDisabled()
    await expect(streaming.getByRole('button', { name: 'Copy', exact: true })).toBeEnabled()
  }
)

behaviorTest(
  ['PromptSuggestions'],
  'PromptSuggestions fills the target composer and leaves a canceled choice to the application',
  async ({ page }) => {
    await openPreview(page, 'prompt-suggestions')

    const preview = page.locator('.component-doc-preview')
    const suggestions = preview.getByRole('group', { name: 'Suggested prompts', exact: true })
    const prompt = preview.getByRole('textbox', { name: 'Ask about your project', exact: true })
    const send = preview.getByRole('button', { name: 'Send', exact: true })

    await expect(prompt).toHaveValue('')
    await expect(send).toBeDisabled()

    await suggestions.getByRole('button', { name: 'Find breaking changes', exact: true }).click()
    await expect(prompt).toHaveValue('List the breaking changes and how to migrate each one.')
    await expect(prompt).toBeFocused()
    await expect(send).toBeEnabled()

    await suggestions.evaluate(element => {
      element.addEventListener(
        'ui:prompt-suggestion',
        event => {
          event.preventDefault()
        },
        { once: true }
      )
    })

    const summarize = suggestions.getByRole('button', { name: 'Summarize the release', exact: true })

    await summarize.focus()
    await page.keyboard.press('Enter')
    await expect(prompt).toHaveValue('List the breaking changes and how to migrate each one.')
    await expect(summarize).toBeFocused()

    await page.keyboard.press('Space')
    await expect(prompt).toHaveValue('Summarize the changes in this release.')
    await expect(prompt).toBeFocused()
  }
)

behaviorTest(['Form'], 'Form focuses the error summary and links to the invalid control', async ({ page }) => {
  await openPreview(page, 'form')

  const preview = page.locator('.component-doc-preview')
  const form = preview.locator('[data-ui-form]')
  const name = preview.getByLabel('Workspace name')

  await preview.getByRole('button', { name: 'Save workspace' }).click()

  await expect(form).toHaveAttribute('data-ui-form-bound', 'true')
  await expect(form).toHaveAttribute('data-status', 'error')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  const summary = form.locator('[data-ui-error-summary]')
  await expect(summary).toBeFocused()
  await summary.getByRole('link', { name: /Enter a workspace name/ }).click()
  await expect(name).toBeFocused()
})

behaviorTest(['KanbanBoard'], 'KanbanBoard requests keyboard movement between columns', async ({ page }) => {
  await openPreview(page, 'kanban-board')

  const preview = page.locator('.component-doc-preview')
  const board = preview.locator('[data-ui-kanban]')
  const handle = preview.getByRole('button', { name: 'Move Release notes' })

  await expect(board).toHaveAttribute('data-ui-kanban-bound', 'true')
  await handle.focus()
  await handle.press('ArrowRight')

  await expect(board.locator('[data-ui-kanban-live]')).toHaveText('Move requested to In progress.')
})

behaviorTest(['LanguageToggle'], 'LanguageToggle changes and persists the active locale', async ({ page }) => {
  await openPreview(page, 'language-toggle')

  const toggle = page.locator('.component-doc-preview [data-ui-language-toggle]')

  await expect(toggle).toHaveAttribute('data-ui-bound', 'true')
  await expect(toggle).toHaveAttribute('data-ui-language-value', 'en')
  await toggle.click()

  await expect(toggle).toHaveAttribute('data-ui-language-value', 'es')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('site-language'))).toBe('es')
})

behaviorTest(['ListBox'], 'ListBox exposes and commits its enhanced multiple selection', async ({ page }) => {
  await openPreview(page, 'list-box')

  const preview = page.locator('.component-doc-preview')
  const root = preview.locator('[data-ui-list-box]')
  const native = root.locator('[data-ui-list-box-native]')
  const luca = root.locator('[data-ui-list-box-option][data-value="luca"]')

  await expect(root).toHaveAttribute('data-ui-list-box-bound', 'true')
  await expect(native).toHaveAttribute('data-ui-list-box-enhanced', 'true')
  await luca.click()

  await expect(luca).toHaveAttribute('aria-selected', 'true')
  await expect(native.locator('option[value="luca"]')).toHaveJSProperty('selected', true)
})

behaviorTest(['PasswordField'], 'PasswordField toggles visibility and restores input focus', async ({ page }) => {
  await openPreview(page, 'password-field')

  const preview = page.locator('.component-doc-preview')
  const input = preview.getByRole('textbox', { name: 'Password' })
  const toggle = preview.locator('[data-ui-password-toggle]')
  const showIcon = toggle.locator('[data-ui-password-icon="show"]')
  const hideIcon = toggle.locator('[data-ui-password-icon="hide"]')

  await expect(input).toHaveAttribute('type', 'password')
  await expect(toggle).toHaveAttribute('aria-label', 'Show password')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(showIcon).toBeVisible()
  await expect(hideIcon).toBeHidden()
  await toggle.click()

  await expect(input).toHaveAttribute('type', 'text')
  await expect(input).toBeFocused()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(toggle).toHaveAttribute('aria-label', 'Hide password')
  await expect(showIcon).toBeHidden()
  await expect(hideIcon).toBeVisible()
})

behaviorTest(['Progress'], 'Progress synchronizes its visual and ARIA values from runtime events', async ({ page }) => {
  await openPreview(page, 'progress')

  const progress = page.locator('.component-doc-preview [data-ui-progress]').first()

  await expect(progress).toHaveAttribute('data-ui-progress-bound', 'true')
  await progress.evaluate(element => {
    element.dispatchEvent(
      new CustomEvent('ui:progress-change', {
        detail: { max: 80, value: 40 }
      })
    )
  })

  await expect(progress).toHaveAttribute('aria-valuemax', '80')
  await expect(progress).toHaveAttribute('aria-valuenow', '40')
  await expect(progress.locator('[data-slot="progress-indicator"]')).toHaveAttribute('style', 'width: 50%;')
})

behaviorTest(['RevealGroup'], 'RevealGroup reveals all children immediately with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'reveal-group')

  const group = page.locator('.component-doc-preview [data-ui-reveal-group]')

  await expect(group).toHaveJSProperty('tagName', 'UL')
  await expect(group).not.toHaveAttribute('data-ui-scroll-reveal-bound')
  await expect(group).toBeVisible()
  await expect(group.locator(':scope > *').nth(2)).toBeVisible()
  await expect(group.locator(':scope > *').nth(2)).toHaveCSS('opacity', '1')
  await expect(group).toHaveClass(/is-revealed/)
  await expect(group.locator(':scope > *').nth(2)).toHaveCSS('--ui-reveal-index', '2')
})

behaviorTest(['ScrollProgress'], 'ScrollProgress tracks document reading position', async ({ page }) => {
  await openPreview(page, 'scroll-progress')

  const progress = page.locator('.component-doc-preview [data-ui-scroll-progress]')

  await expect(progress).toHaveAttribute('aria-valuenow', '0')
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })

  await expect(progress).toHaveAttribute('aria-valuenow', '100')
})

test('runtime behavior registry is completely represented', () => {
  expect([...registeredBehaviorComponents].sort()).toEqual([...runtimeBehaviorComponentNames].sort())
})

test('Tabs switches regression fixture preserves localized and accessible SSR contracts', async ({ page }) => {
  await page.goto('/internal/interaction-regressions')
  await expect(page.getByRole('heading', { name: 'Interaction regression fixture' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Alex Smith' })).toBeVisible()
  const toggle = page.getByRole('button', { name: 'Mostrar' })
  // The localized labels are the accessible name; the toggle itself shows only an eye icon.
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(toggle).toHaveText('')
  await toggle.click()
  await expect(page.getByRole('button', { name: 'Ocultar' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[role="treeitem"]').nth(1)).toHaveAttribute('aria-level', '2')
  expect(
    await page
      .locator('[role="listbox"] > li')
      .evaluateAll(items => items.every(item => item.getAttribute('role') === 'presentation'))
  ).toBe(true)
  const form = page.locator('#external-form')
  await expect(form).toHaveAttribute('data-ui-form-bound', 'true')
  await page.getByRole('button', { name: 'Submit external field' }).click()
  await expect(form).toHaveAttribute('data-status', 'error')
  await expect(page.getByLabel('External field')).toHaveAttribute('aria-invalid', 'true')
  const summaryLink = form.locator('[data-ui-error-summary] a[href="#external-field"]')
  await summaryLink.evaluate(link => {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    icon.setAttribute('width', '20')
    icon.setAttribute('height', '20')
    icon.setAttribute('aria-hidden', 'true')
    link.append(icon)
  })
  await summaryLink.locator('svg').click()
  await expect(page.getByLabel('External field')).toBeFocused()
  await page.evaluate(() => {
    document.querySelector('#external-form')?.addEventListener(
      'ui:valid',
      () => {
        document.querySelector('#external-form')?.setAttribute('data-regression-valid', 'true')
      },
      { once: true }
    )
  })
  await page.getByLabel('External field').fill('Corrected value')
  await page.getByLabel('External field').press('Tab')
  await expect(page.getByLabel('Next control')).toBeFocused()
  await expect(page.getByLabel('External field')).not.toHaveAttribute('aria-invalid')
  await expect(page.locator('#external-error')).toBeHidden()
  await expect(form).toHaveAttribute('data-regression-valid', 'true')
})

test('Tooltip opens when randomUUID is unavailable and generates distinct IDs', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(crypto, 'randomUUID', { configurable: true, value: undefined })
  })
  await page.goto('/internal/interaction-regressions')
  const first = page.getByRole('button', { name: 'First tooltip' })
  const second = page.getByRole('button', { name: 'Second tooltip' })
  await expect(first).toHaveAttribute('aria-describedby', /ui-tooltip-/)
  const firstId = await first.getAttribute('aria-describedby')
  const secondId = await second.getAttribute('aria-describedby')
  expect(firstId).not.toBe(secondId)
  await first.focus()
  await expect(page.getByRole('tooltip', { name: 'First help' })).toBeVisible()
  await expect(page.locator('#external-form')).toHaveAttribute('data-ui-form-bound', 'true')
})

behaviorTest(
  ['BarChart', 'LineChart', 'PieChart', 'ScatterChart', 'ComboChart', 'Heatmap', 'RangeChart'],
  'Chart datum actions preserve identity across pointer and keyboard activation',
  async ({ page }) => {
    await verifyAstroChartActivation(page)
  }
)

behaviorTest(
  ['DialogClose'],
  'Dialog opens a long compound task with reachable actions and restored focus',
  async ({ page }) => {
    await page.goto('/internal/dashboard-dialog')
    const opener = page.getByRole('button', { name: 'Edit record', exact: true })
    await opener.click()
    const dialog = page.getByRole('dialog', { name: 'Edit a long record' })
    await expect(dialog).toBeVisible()
    const body = dialog.locator('[data-slot="dialog-body"]')
    const dimensions = await body.evaluate(element => ({
      visible: element.clientHeight,
      content: element.scrollHeight
    }))
    expect(dimensions.content).toBeGreaterThan(dimensions.visible)
    // Let the open transition settle first. On a slow CI runner WebKit could focus the last field while
    // the dialog was still moving into place and leave it scrolled out of view.
    await dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
    await page.getByLabel('Record field 20', { exact: true }).focus()
    await expect(page.getByLabel('Record field 20', { exact: true })).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Save changes' })).toBeInViewport()
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
    await cancel.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).not.toBeVisible()
    await expect(opener).toBeFocused()
    await opener.click()
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(opener).toBeFocused()
  }
)

behaviorTest(
  ['DialogForm'],
  'DialogForm validates, keeps the dialog open while pending, shows returned errors, and closes on success',
  async ({ page }) => {
    await openPreview(page, 'dialog-form')
    const preview = page.locator('.component-doc-preview')
    const opener = preview.getByRole('button', { name: 'Rename project' })
    const dialog = preview.locator('dialog')
    const name = dialog.getByRole('textbox', { name: 'Project name', exact: true })
    const summary = dialog.locator('[data-ui-error-summary]')
    const submit = dialog.getByRole('button', { name: 'Rename', exact: true })

    await opener.click()
    await expect(dialog).toBeVisible()
    await submit.click()
    await expect(name).toBeFocused()
    await expect(summary.locator('a[href="#ex-dialog-form-name"]')).toBeVisible()

    await name.fill('taken')
    await submit.click()
    // Read every pending signal in one page task while the example's 800 ms request runs.
    await page.waitForFunction(() => {
      const surface = document.querySelector('.component-doc-preview dialog')
      const form = surface?.querySelector('[data-ui-dialog-form]')
      const cancel = surface?.querySelector<HTMLButtonElement>('[data-slot="dialog-close"]')

      return (
        surface?.hasAttribute('data-dismiss-locked') === true &&
        form?.getAttribute('data-status') === 'submitting' &&
        form.getAttribute('aria-busy') === 'true' &&
        cancel?.disabled === true
      )
    })
    await page.keyboard.press('Escape')
    await expect(summary.getByRole('link', { name: 'That name is taken.' })).toBeVisible()
    await expect(dialog).toBeVisible()
    await expect(dialog).not.toHaveAttribute('data-dismiss-locked')
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('taken')

    await name.fill('Lumen docs')
    await submit.click()
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()

    await opener.click()
    await expect(dialog).toBeVisible()
    await expect(summary).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  }
)

behaviorTest(
  ['AttachmentPreview'],
  'Attachment previews retain actions through image failure and replacement',
  async ({ page }) => {
    await openPreview(page, 'attachment-preview')
    const preview = page.locator('.component-doc-preview [data-ui-attachment-preview]').first()
    const image = preview.locator('img')
    await expect(preview).toHaveAttribute('data-state', 'ready')
    await image.evaluate(element => {
      element.setAttribute('src', '/missing-synthetic-attachment.png')
    })
    await expect(preview).toHaveAttribute('data-state', 'error')
    await expect(preview.getByRole('status')).toHaveText('Could not load the preview.')
    await expect(preview.getByRole('button', { name: 'Replace' })).toBeEnabled()
    await preview.getByRole('button', { name: 'Replace' }).focus()
    await expect(preview.getByRole('button', { name: 'Replace' })).toBeFocused()
    await image.evaluate(element => {
      element.setAttribute('src', '/logo.svg')
    })
    await expect(preview).toHaveAttribute('data-state', 'ready')
    await expect(preview.getByRole('status')).toBeHidden()
  }
)

test('PhoneInput keeps external editable and readonly form submission and reset complete', async ({ page }) => {
  await page.goto('/internal/interaction-regressions')
  // Binding formats the number in place; typing before that lands after the bound value.
  await expect(page.locator('#external-phone').locator('..')).toHaveAttribute('data-ui-phone-bound', 'true')
  await expect(page.locator('#readonly-external-phone').locator('..')).toHaveAttribute('data-ui-phone-bound', 'true')
  const country = page.locator('#external-phone').locator('..').locator('select')
  const readonlyCountry = page.locator('#readonly-external-phone').locator('..').locator('select')
  await expect(country).toHaveAttribute('form', 'phone-owner')
  await expect(readonlyCountry).toHaveAttribute('form', 'readonly-phone-owner')
  await expect(country.locator('option')).toHaveText([/^United States \(\+1\)$/, /^Colombia \(\+57\)$/])
  await expect(country).toHaveValue('US')
  const initialPhone = await page.locator('#external-phone').inputValue()
  const readonlyPhone = await page.locator('#readonly-external-phone').inputValue()
  await country.selectOption('CO')
  await page.locator('#external-phone').fill('999')
  const editedPhone = await page.locator('#external-phone').inputValue()
  const submitted = await page.evaluate(() => {
    const owner = document.getElementById('phone-owner')
    const readonlyOwner = document.getElementById('readonly-phone-owner')
    if (!(owner instanceof HTMLFormElement) || !(readonlyOwner instanceof HTMLFormElement))
      throw new Error('Expected external phone forms')
    return {
      editable: Object.fromEntries(new FormData(owner)),
      readonly: Object.fromEntries(new FormData(readonlyOwner))
    }
  })
  expect(editedPhone.replaceAll(/\D/gu, '')).toBe('999')
  expect(readonlyPhone.replaceAll(/\D/gu, '')).toBe('5550123')
  expect(submitted).toEqual({
    editable: { 'phone-country': 'CO', 'external-phone': editedPhone },
    readonly: { 'readonly-country': 'US', 'readonly-phone': readonlyPhone }
  })
  await page.getByRole('button', { name: 'Reset external phone' }).click()
  await expect(country).toHaveValue('US')
  await expect(page.locator('#external-phone')).toHaveValue(initialPhone)
})

test('PhoneInput synchronizes enhanced metadata after a real reset-button click', async ({ page }) => {
  await openPreview(page, 'phone-input')
  const root = page.locator('#ex-phone').locator('..')
  const input = root.locator('.ui-phone-input__number')
  const country = root.locator('select')
  const code = root.locator('[data-ui-phone-code]')

  await expect(code).toHaveText('+57')
  await root.evaluate(element => {
    const form = document.createElement('form')
    const reset = document.createElement('button')

    element.before(form)
    form.append(element)
    reset.type = 'reset'
    reset.textContent = 'Reset enhanced phone'
    form.append(reset)
    form.addEventListener(
      'reset',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
  })
  await input.fill('+1 212 555 0123')
  await expect(country).toHaveValue('US')
  await expect(code).toHaveText('+1')
  const reset = page.getByRole('button', { name: 'Reset enhanced phone' })

  await reset.click()
  await expect(code).toHaveText('+1')
  await reset.click()
  await expect(country).toHaveValue('CO')
  await expect(code).toHaveText('+57')
  await expect(input).toHaveValue('')
  await expect(root).toHaveAttribute('data-e164', '')
})

test('enhanced forms retain validation when adopted and reinitialized in another document', async ({ page }) => {
  await page.goto('/internal/interaction-regressions')
  await expect(page.locator('#external-form')).toHaveAttribute('data-ui-form-bound', 'true')
  await page.getByRole('button', { name: 'Submit external field' }).click()
  const result = await page.evaluate(async () => {
    const init = (window as Window & { LumenInitUiPrimitives?: (scope?: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives
    const form = document.querySelector<HTMLFormElement>('#external-form')
    const control = document.querySelector<HTMLInputElement>('#external-field')
    const field = control?.closest<HTMLElement>('[data-ui-field], .ui-field')
    const error = document.querySelector<HTMLElement>('#external-error')
    if (!init || !form || !control || !field || !error) throw new Error('Missing form adoption fixture')
    let valid = 0
    let invalid = 0
    form.addEventListener('ui:valid', () => {
      valid += 1
    })
    form.addEventListener('ui:invalid', () => {
      invalid += 1
    })
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const destination = frame.contentDocument
    if (!destination) throw new Error('Missing adoption document')
    destination.body.append(destination.adoptNode(form), destination.adoptNode(field))
    await init(destination)
    await init(destination)
    control.value = 'Corrected'
    control.focus()
    control.blur()
    const corrected = control.getAttribute('aria-invalid') === null && error.hidden
    control.value = ''
    control.focus()
    control.blur()
    const rejected = control.getAttribute('aria-invalid') === 'true' && !error.hidden
    document.body.append(document.adoptNode(form), document.adoptNode(field))
    await init(document)
    control.value = 'Returned'
    control.focus()
    control.blur()
    return { corrected, rejected, valid, invalid, returned: control.getAttribute('aria-invalid') === null }
  })
  expect(result).toEqual({ corrected: true, rejected: true, valid: 2, invalid: 1, returned: true })
})

test('iframe-origin enhanced forms validate after adoption into the host document', async ({ page }) => {
  await page.goto('/internal/interaction-regressions')
  await expect(page.locator('#external-form')).toHaveAttribute('data-ui-form-bound', 'true')
  const result = await page.evaluate(async () => {
    const init = (window as Window & { LumenInitUiPrimitives?: (scope?: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives
    const createFixture = () => {
      const sourceForm = document.querySelector<HTMLFormElement>('#external-form')
      const sourceField = document
        .querySelector<HTMLInputElement>('#external-field')
        ?.closest<HTMLElement>('[data-ui-field], .ui-field')
      if (!sourceForm || !sourceField) throw new Error('Missing reverse-adoption fixture')
      const frame = document.createElement('iframe')
      document.body.append(frame)
      const source = frame.contentDocument
      if (!source) throw new Error('Missing source document')
      source.body.innerHTML = sourceForm.outerHTML + sourceField.outerHTML
      sourceForm.remove()
      sourceField.remove()
      const form = source.querySelector<HTMLFormElement>('#external-form')
      const control = source.querySelector<HTMLInputElement>('#external-field')
      const field = control?.closest<HTMLElement>('[data-ui-field], .ui-field')
      const error = source.querySelector<HTMLElement>('#external-error')
      if (!form || !control || !field || !error) throw new Error('Missing source form controls')
      return { source, form, control, field, error }
    }
    const { source, form, control, field, error } = createFixture()
    if (!init) throw new Error('Missing form initializer')
    delete form.dataset.uiFormBound
    await init(source)
    document.body.append(document.adoptNode(form), document.adoptNode(field))
    await init(document)
    await init(document)
    let invalid = 0
    let valid = 0
    form.addEventListener('ui:invalid', () => {
      invalid += 1
    })
    form.addEventListener('ui:valid', () => {
      valid += 1
    })
    form.requestSubmit()
    const rejected = control.getAttribute('aria-invalid') === 'true' && !error.hidden
    control.value = 'Corrected'
    control.focus()
    control.blur()
    return {
      foreignPrototype: !(control instanceof HTMLInputElement),
      rejected,
      corrected: control.getAttribute('aria-invalid') === null && error.hidden,
      invalid,
      valid
    }
  })
  expect(result).toEqual({ foreignPrototype: true, rejected: true, corrected: true, invalid: 1, valid: 1 })
})
