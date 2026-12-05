import { createRequire } from 'node:module'

import { expect, test as it, type Page, test } from '@playwright/test'

const route = '/internal/react-reveal'
const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)
const ids = ['repeat-single', 'repeat-group', 'once-single', 'once-group']
const target = (page: Page, id: string) => page.locator(`[data-reveal-id="${id}"]`)

// Browser delivery timing is nondeterministic. Queue both changes explicitly to
// reproduce the stale-entry regression; separate tests below use native observers.
const installBatchedObserver = async (page: Page) => {
  await page.addInitScript(() => {
    window.IntersectionObserver = class implements IntersectionObserver {
      root = null
      rootMargin = '0px'
      scrollMargin = '0px'
      thresholds = [0.15]
      listeners = new Map<Element, { enter: () => void; exit: () => void }>()
      constructor(private callback: IntersectionObserverCallback) {}
      observe(element: Element) {
        const deliver = (states: boolean[]) => {
          const bounds = element.getBoundingClientRect()
          this.callback(
            states.map((visible, index) => ({
              target: element,
              time: performance.now() + index,
              isIntersecting: visible,
              intersectionRatio: visible ? 1 : 0,
              boundingClientRect: bounds,
              intersectionRect: bounds,
              rootBounds: null
            })),
            this
          )
        }
        const listeners = {
          enter: () => {
            deliver([false, true])
          },
          exit: () => {
            deliver([true, false])
          }
        }
        this.listeners.set(element, listeners)
        element.addEventListener('reveal-enter', listeners.enter)
        element.addEventListener('reveal-exit', listeners.exit)
      }

      unobserve(element: Element) {
        const listeners = this.listeners.get(element)
        if (!listeners) return
        element.removeEventListener('reveal-enter', listeners.enter)
        element.removeEventListener('reveal-exit', listeners.exit)
        this.listeners.delete(element)
      }

      disconnect() {
        for (const element of this.listeners.keys()) this.unobserve(element)
      }

      takeRecords(): IntersectionObserverEntry[] {
        return []
      }
    }
  })
}

const checkVisible = async (page: Page, id: string) => {
  const root = target(page, id)
  await expect(root).toHaveClass(/is-revealed/)
  const animated = id.endsWith('group') ? root.locator(':scope > *') : root
  for (const item of await animated.all()) {
    await expect(item).toHaveCSS('opacity', '1')
    await expect(item).toHaveCSS('transform', 'none')
  }
}

const openFixture = async (page: Page, width: number, scale: number, theme = 'light') => {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
  // Establish the scenario before first paint. Live root-style mutation can leave
  // WebKit's inherited colors and scrollable overflow stale during this audit.
  await page.goto(`${route}?theme=${theme}&textScale=${scale}`)
  const reduced = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  for (const id of ids) {
    if (reduced) await expect(target(page, id)).not.toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    else await expect(target(page, id)).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
  }
  // A group already on screen when enhancement binds keeps its controls in place.
  await expect(target(page, 'visible-group')).not.toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
  await checkVisible(page, 'visible-group')
  await expect(page.locator('html')).toHaveCSS('font-size', `${16 * scale}px`)
  await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
  await expect(page.locator('main')).toHaveCSS('padding-left', `${16 * scale}px`)
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            resolve()
          })
        )
      })
  )
}

for (const width of [390, 1440]) {
  for (const scale of [1, 2]) {
    test.describe(`${width}px with ${scale * 100}% text`, () => {
      it('latest observer entry controls both React reveal components', async ({ page }, testInfo) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await installBatchedObserver(page)
        await openFixture(page, width, scale)
        for (const id of ids) {
          await target(page, id).evaluate(element => element.dispatchEvent(new Event('reveal-enter')))
        }
        // Matching before/after captures use the same injected visibility batch.
        await page.locator('section[aria-labelledby="repeat-heading"]').screenshot({
          path: testInfo.outputPath('reveal-batch.png'),
          animations: 'disabled',
          style: 'astro-dev-toolbar { display: none; }'
        })
        for (const id of ids) {
          await checkVisible(page, id)
          await target(page, id).evaluate(element => element.dispatchEvent(new Event('reveal-exit')))
          if (id.startsWith('repeat')) {
            await expect(target(page, id)).not.toHaveClass(/is-revealed/)
            await target(page, id).evaluate(element => element.dispatchEvent(new Event('reveal-enter')))
          }
          await checkVisible(page, id)
        }
      })

      it('native scrolling preserves reflow and keyboard access', async ({ page, browserName }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await openFixture(page, width, scale)
        for (const id of ids) {
          await target(page, id).evaluate(element => {
            element.scrollIntoView({ block: 'start' })
          })
          await checkVisible(page, id)
          const buttons = target(page, id).getByRole('button')
          await buttons.first().focus()
          await expect(buttons.first()).toBeFocused()
          await expect(buttons.first()).toHaveCSS('outline-style', 'solid')
          if (id.endsWith('group')) {
            await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
            await expect(buttons.nth(1)).toBeFocused()
          }
          expect(
            await target(page, id).evaluate(element => {
              const bounds = element.getBoundingClientRect()
              return (
                bounds.left >= 0 &&
                bounds.right <= document.documentElement.clientWidth &&
                element.scrollWidth <= element.clientWidth
              )
            })
          ).toBe(true)
          await page.locator('#end').scrollIntoViewIfNeeded()
          // Keyboard access disables decorative hiding, including repeatable reveals.
          await expect(target(page, id)).toHaveClass(/is-revealed/)
          await expect(target(page, id)).not.toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
          await target(page, id).evaluate(element => {
            element.scrollIntoView({ block: 'start' })
          })
          await checkVisible(page, id)
        }
        const layout = await page.evaluate(() => {
          const width = document.documentElement.clientWidth

          return {
            width,
            scrollX: window.scrollX,
            scrollWidth: document.documentElement.scrollWidth,
            overflowingElements: [...document.querySelectorAll('*')]
              .filter(
                element =>
                  element.getBoundingClientRect().right + window.scrollX > width ||
                  element.scrollWidth > element.clientWidth
              )
              .map(element => ({
                tag: element.tagName,
                id: element.id,
                className: element.getAttribute('class'),
                right: element.getBoundingClientRect().right + window.scrollX,
                scrollWidth: element.scrollWidth,
                clientWidth: element.clientWidth
              })),
            overflowingText: [...document.querySelectorAll('main h1, main h2, main h3, main p, main button')].flatMap(
              element => {
                const range = document.createRange()
                range.selectNodeContents(element)
                const right = range.getBoundingClientRect().right + window.scrollX
                return right > width ? [{ text: element.textContent, right }] : []
              }
            )
          }
        })
        expect(layout.scrollWidth, JSON.stringify(layout)).toBeLessThanOrEqual(layout.width)
      })

      for (const theme of ['light', 'dark'])
        it(`reduced motion keeps all content visible and accessible in ${theme}`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await openFixture(page, width, scale, theme)

          const ink = await page.evaluate(() => {
            const probe = document.createElement('span')
            probe.style.color = `hsl(${getComputedStyle(document.documentElement).getPropertyValue('--ink')})`
            document.body.append(probe)
            const color = getComputedStyle(probe).color
            probe.remove()
            return color
          })
          await expect(page.locator('body')).toHaveCSS('color', ink)
          for (const text of await page.locator('body > main').locator('h1, h2, h3, p').all()) {
            await expect(text).toHaveCSS('color', ink)
          }
          for (const id of ids) {
            await checkVisible(page, id)
            const root = target(page, id)
            const animated = id.endsWith('group') ? root.locator(':scope > *') : root
            for (const item of await animated.all()) {
              await expect(item).toHaveCSS('transition-property', 'none')
              await expect(item).toHaveCSS('transform', 'none')
            }
          }
          await page.addScriptTag({ path: axePath })
          const violations: unknown = await page.evaluate(
            'axe.run("main", { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } }).then(result => result.violations)'
          )
          expect(violations).toEqual([])
        })
    })
  }
}
