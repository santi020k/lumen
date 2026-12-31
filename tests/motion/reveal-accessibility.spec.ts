import { expect, type Locator, test } from '@playwright/test'

const visibleContent = async (root: Locator): Promise<void> => {
  await expect(root).not.toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
  await expect(root).toHaveCSS('opacity', '1')
  await expect(root.locator('p')).toHaveCSS('opacity', '1')
}

for (const framework of ['astro', 'react', 'elements']) {
  test(`${framework} honors real thresholds and never strands tall or focused content`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`/internal/reveal-regressions/${framework}`)
    const tall = page.locator('[data-case="tall"]')
    const threshold = page.locator('[data-case="threshold"]')
    const resized = page.locator('[data-case="resize"]')

    await expect(threshold).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    await visibleContent(tall)
    await expect(tall).toHaveClass(/is-revealed/)
    // Use a second native observer to wait for actual geometry before checking the
    // library's threshold. No mocked intersection entries or arbitrary delays.
    await threshold.evaluate(async element => {
      window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - window.innerHeight + 100)
      await new Promise<void>(resolve => {
        const observer = new IntersectionObserver(
          entries => {
            if (!entries.some(entry => entry.intersectionRatio > 0.2 && entry.intersectionRatio < 0.5)) return
            observer.disconnect()
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                resolve()
              })
            )
          },
          { threshold: [0, 0.2, 0.5] }
        )
        observer.observe(element)
      })
    })
    await expect(threshold).not.toHaveClass(/is-revealed/)
    await threshold.evaluate(element => {
      element.scrollIntoView({ block: 'center' })
    })
    await expect(threshold).toHaveClass(/is-revealed/)
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
    await expect(threshold).not.toHaveClass(/is-revealed/)
    await threshold.getByRole('button').focus()
    await visibleContent(threshold)
    await expect(threshold.getByRole('button')).toBeFocused()
    await expect(resized).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    // Enlarged text makes the group dozens of viewports tall. It keeps its entrance instead of
    // showing at rest, and enters once its visible part fills the threshold share of the viewport.
    // At 51,200px, every hundredth of its height (512px) misses the band between 80% and 100% of
    // each tested viewport, so only an observer step at that share can reveal it.
    await resized.evaluate(async element => {
      window.scrollTo(0, 0)
      document.documentElement.style.fontSize = '200%'
      if (element instanceof HTMLElement) element.style.minHeight = '1600em'
      await new Promise<void>(resolve => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            resolve()
          })
        )
      })
    })
    await expect(resized).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    await expect(resized).not.toHaveClass(/is-revealed/)
    // Scroll in small steps, as a reader would. The observer must report a step inside the band
    // where the visible part fills the share, however tall the group has grown.
    await resized.evaluate(async element => {
      const top = element.getBoundingClientRect().top + window.scrollY
      for (let offset = top - window.innerHeight; offset <= top; offset += 16) {
        window.scrollTo(0, offset)
        await new Promise<void>(resolve => {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              resolve()
            })
          )
        })
      }
    })
    await expect(resized).toHaveClass(/is-revealed/)
    await expect(resized.locator('p')).toHaveCSS('opacity', '1')
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
    await page.screenshot({ path: testInfo.outputPath('tall-group.png') })
  })

  test(`${framework} keeps a pressed control under the pointer and settles it for the keyboard`, async ({
    browserName,
    page
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`/internal/reveal-regressions/${framework}`)
    const press = page.locator('[data-case="press"]')
    const button = press.getByRole('button')

    await expect(press).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    await expect(press).toHaveCSS('opacity', '0')
    await press.evaluate(async element => {
      if (element instanceof HTMLElement) {
        element.style.setProperty('--ui-motion-duration', '30s')
        // Hold the natural CSS transition halfway through its slide until after the press.
        element.style.transitionTimingFunction = 'steps(2, jump-start)'
      }
      // Jumping straight to the control intentionally finishes one-shot reveals.
      // Approach at reading speed so a pointer can press during the transition.
      const bottom = document.documentElement.scrollHeight - window.innerHeight
      const target = Math.min(bottom, window.scrollY + element.getBoundingClientRect().top - window.innerHeight / 2)
      while (window.scrollY < target - 1) {
        await new Promise<void>(resolve => {
          requestAnimationFrame(() => {
            window.scrollTo({ top: Math.min(target, window.scrollY + window.innerHeight / 80), behavior: 'instant' })
            resolve()
          })
        })
      }
    })
    await expect(press).toHaveClass(/is-revealed/)
    await expect(press).toHaveCSS('opacity', '0.5')
    const before = await button.boundingBox()

    if (!before) throw new Error('Expected the pressed control to render')
    await button.evaluate(element => {
      element.addEventListener('click', () => {
        element.setAttribute('data-clicked', 'true')
      })
    })
    await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
    await page.mouse.down()
    // The press can focus the control. Settling the entrance then would move it before the release.
    const pressed = await button.boundingBox()

    if (!pressed) throw new Error('Expected the control to remain visible during the press')
    // Buttons scale around their center while active.
    expect(pressed.x + pressed.width / 2).toBeCloseTo(before.x + before.width / 2, 1)
    expect(pressed.y + pressed.height / 2).toBeCloseTo(before.y + before.height / 2, 1)
    await expect(press).toHaveAttribute('data-ui-scroll-reveal-bound', 'true')
    await page.mouse.up()
    await expect(button).toHaveAttribute('data-clicked', 'true')
    // Keyboard focus still finishes the entrance at once.
    await page.locator('[data-case="resize"]').getByRole('button').focus()
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    await expect(button).toBeFocused()
    await visibleContent(press)
  })

  test(`${framework} keeps reduced-motion and no-script content visible`, async ({ page, browser }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/internal/reveal-regressions/${framework}`)
    for (const root of await page.locator('[data-case]').all()) await visibleContent(root)
    const context = await browser.newContext({ javaScriptEnabled: false })
    const noScript = await context.newPage()
    try {
      await noScript.goto(new URL(`/internal/reveal-regressions/${framework}`, page.url()).href)
      for (const root of await noScript.locator('[data-case]').all()) await visibleContent(root)
    } finally {
      await context.close()
    }
  })
}
