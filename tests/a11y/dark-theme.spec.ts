import { expect, type Page, test } from '@playwright/test'

type DarkTheme = 'lumen-dark' | 'santi020k-dark'

const darkThemes: DarkTheme[] = ['santi020k-dark', 'lumen-dark']

const checkedPaths = [
  '/',
  '/docs',
  '/docs/components',
  '/docs/components/button',
  '/docs/components/dot-chart',
  '/docs/components/dot-field',
  '/docs/components/dot-flow',
  '/docs/components/dot-status',
  '/docs/components/choice-list',
  '/docs/components/field',
  '/docs/components/field-group',
  '/docs/components/form',
  '/docs/components/form-section',
  '/docs/components/particles',
  '/docs/components/scroll-reveal',
  '/docs/components/select',
  '/docs/components/theme-builder',
  '/docs/components/theme-toggle',
  '/docs/theme-playground',
  '/docs/web/playground'
]

const openDocsPage = async (page: Page, path: string, theme: DarkTheme) => {
  await page.addInitScript(themeName => {
    window.localStorage.setItem('lumen-theme', themeName)
  }, theme)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(path)
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  await page.keyboard.press('Tab')

  if (path === '/docs/theme-playground') {
    const playground = page.locator('.theme-playground')
    const darkScheme = playground.locator('[data-ui-theme-scheme="dark"]')

    await expect(playground).toHaveAttribute('data-ui-theme-builder-bound', 'true')
    await darkScheme.click()

    await expect(darkScheme).toHaveAttribute('aria-pressed', 'true')
    await expect(playground.locator('[data-ui-theme-output]')).toHaveValue(/color-scheme: dark/)
    await page.waitForFunction(() => {
      const label = document.querySelector('#theme-playground-preview .ui-label')

      return label && getComputedStyle(label).color !== 'rgb(26, 17, 39)'
    })
    // Descendant inherited-color transitions can finish after explicitly colored labels,
    // even with the reduced-motion duration. Audit the settled preview without changing its colors.
    await page.waitForFunction(() => {
      const preview = document.querySelector('#theme-playground-preview')

      return preview
        ?.getAnimations({ subtree: true })
        .every(
          animation =>
            animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY ||
            (!animation.pending && animation.playState !== 'running')
        )
    })
    await page.keyboard.press('Tab')
  }
}

const getDarkThemeAccessibilityReport = async (page: Page, sectionIndex: number | null = null) =>
  page.evaluate(index => {
    type Rgb = [number, number, number, number]

    interface ContrastFailure {
      background: string
      contrast: number
      foreground: string
      selector: string
      text: string
      threshold: number
    }

    interface FocusFailure {
      selector: string
      tag: string
    }

    const ignoredSelectors = [
      '[aria-hidden="true"]',
      '[hidden]',
      'script',
      'style',
      'svg',
      '.sr-only',
      '[data-ui-code-line-numbers]',
      '[data-ui-swatch]'
    ]

    const parseRgb = (value: string): Rgb | null => {
      const match = /rgba?\(([^)]+)\)/.exec(value)

      if (!match?.[1]) return null

      const parts = match[1].split(/,\s*|\s+/).filter(part => part !== '/')
      const [red, green, blue] = parts.slice(0, 3).map(Number)
      const alpha = parts[3] === undefined ? 1 : Number(parts[3])

      if ([red, green, blue, alpha].some(part => Number.isNaN(part))) return null

      return [red ?? 0, green ?? 0, blue ?? 0, alpha]
    }

    const blend = (top: Rgb, bottom: Rgb): Rgb => {
      const alpha = top[3] + bottom[3] * (1 - top[3])

      if (alpha === 0) return [0, 0, 0, 0]

      return [
        (top[0] * top[3] + bottom[0] * bottom[3] * (1 - top[3])) / alpha,
        (top[1] * top[3] + bottom[1] * bottom[3] * (1 - top[3])) / alpha,
        (top[2] * top[3] + bottom[2] * bottom[3] * (1 - top[3])) / alpha,
        alpha
      ]
    }

    const channelLuminance = (channel: number) => {
      const value = channel / 255

      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }

    const luminance = ([red, green, blue]: Rgb) =>
      0.2126 * channelLuminance(red) + 0.7152 * channelLuminance(green) + 0.0722 * channelLuminance(blue)

    const contrastRatio = (foreground: Rgb, background: Rgb) => {
      const lighter = Math.max(luminance(foreground), luminance(background))
      const darker = Math.min(luminance(foreground), luminance(background))

      return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
    }

    const colorToString = (color: Rgb) =>
      `rgb(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])})`

    const isElementVisible = (element: Element) => {
      const closedDisclosure = element.closest('details:not([open])')

      // Closed native disclosures can retain layout boxes for their hidden contents.
      if (closedDisclosure && !closedDisclosure.querySelector(':scope > summary')?.contains(element)) return false

      const style = window.getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      if (rect.width <= 1 && rect.height <= 1 && style.clipPath === 'inset(50%)') return false

      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0.2
      )
    }

    const getSelector = (element: Element) => {
      if (element.id) return `#${element.id}`

      const testId = element.getAttribute('data-ui-component') ?? element.getAttribute('data-ui-docs-section')

      if (testId) return `[data-ui-component="${testId}"]`

      const className = [...element.classList].slice(0, 2).join('.')
      const label = element.textContent.trim().replaceAll(/\s+/g, ' ').slice(0, 32)

      return `${element.tagName.toLowerCase()}${className ? `.${className}` : ''}${label ? ` "${label}"` : ''}`
    }

    const shouldSkipElement = (element: Element) =>
      (index === null && Boolean(element.closest('.home-section'))) ||
      ignoredSelectors.some(selector => element.closest(selector)) ||
      Boolean(element.closest(':disabled, [aria-disabled="true"]')) ||
      !isElementVisible(element)

    const getBackground = (element: Element): Rgb => {
      const ancestors: Element[] = []
      let current: Element | null = element

      while (current) {
        ancestors.unshift(current)
        current = current.parentElement
      }

      return ancestors.reduce<Rgb>(
        (background, ancestor) => {
          const color = parseRgb(window.getComputedStyle(ancestor).backgroundColor)

          return color && color[3] > 0 ? blend(color, background) : background
        },
        [255, 255, 255, 1]
      )
    }

    const getTextThreshold = (element: Element) => {
      const style = window.getComputedStyle(element)
      const fontSize = Number.parseFloat(style.fontSize)
      const fontWeight = Number.parseInt(style.fontWeight, 10)

      return fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700) ? 3 : 4.5
    }

    const toneProbe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })

    // Live dot text hides its glyphs and redraws them on a canvas in the dot tone, using the
    // same `hsl(var(--ui-dot-tone))` resolution as the dot engine. Measure that drawn color.
    const getDotTone = (element: Element): Rgb | null => {
      const host = element.closest('[data-dots="live"]')
      const canvas = host?.querySelector(':scope > canvas')

      if (!host || !canvas || !element.closest('[data-dot-word]') || !isElementVisible(canvas) || !toneProbe) {
        return null
      }

      const channels = window.getComputedStyle(host).getPropertyValue('--ui-dot-tone').trim()

      if (!channels || !CSS.supports('color', `hsl(${channels})`)) return null

      toneProbe.clearRect(0, 0, 1, 1)
      toneProbe.fillStyle = `hsl(${channels})`
      toneProbe.fillRect(0, 0, 1, 1)

      const [red = 0, green = 0, blue = 0, alpha = 0] = toneProbe.getImageData(0, 0, 1, 1).data

      return alpha > 0 ? [red, green, blue, alpha / 255] : null
    }

    const getTextColor = (element: Element): Rgb | null => {
      const style = window.getComputedStyle(element)
      const color = parseRgb(style.getPropertyValue('-webkit-text-fill-color')) ?? parseRgb(style.color)

      return color && color[3] === 0 ? (getDotTone(element) ?? color) : color
    }

    const contrastFailures: ContrastFailure[] = []
    const root = index === null ? document.body : [...document.querySelectorAll('.home-section')][index]

    if (!root) throw new Error('The requested accessibility audit section is missing')

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)

    while (walker.nextNode()) {
      const node = walker.currentNode
      const element = node.parentElement
      const text = node.textContent?.replaceAll(/\s+/g, ' ').trim()

      if (!element || !text || shouldSkipElement(element)) continue

      const range = document.createRange()
      range.selectNodeContents(node)
      const rect = range.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) continue

      const foreground = getTextColor(element)
      const background = getBackground(element)

      if (!foreground) continue

      const blendedForeground = foreground[3] < 1 ? blend(foreground, background) : foreground
      let contrast = contrastRatio(blendedForeground, background)
      const button = element.closest('button')
      const image = button && window.getComputedStyle(button).backgroundImage
      if (image?.startsWith('linear-gradient(')) {
        const stops = Array.from(image.matchAll(/rgba?\([^)]+\)/gu), match => parseRgb(match[0]))
        const [start, end] = stops
        if (stops.length === 2 && start && end) {
          // Sample the rendered fill, including both ends, instead of the page behind it.
          contrast = Math.min(
            ...Array.from({ length: 21 }, (_, i) => {
              const t = i / 20
              const fill: Rgb = [
                start[0] * (1 - t) + end[0] * t,
                start[1] * (1 - t) + end[1] * t,
                start[2] * (1 - t) + end[2] * t,
                start[3] * (1 - t) + end[3] * t
              ]
              const surface = blend(fill, background)
              return contrastRatio(blend(foreground, surface), surface)
            })
          )
        }
      }
      const threshold = getTextThreshold(element)

      if (contrast < threshold) {
        contrastFailures.push({
          background: colorToString(background),
          contrast,
          foreground: colorToString(blendedForeground),
          selector: getSelector(element),
          text: text.slice(0, 80),
          threshold
        })
      }
    }

    for (const element of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input[placeholder], textarea[placeholder]'
    )) {
      if (shouldSkipElement(element)) continue

      const foreground = parseRgb(window.getComputedStyle(element, '::placeholder').color)
      const background = getBackground(element)

      if (!foreground) continue

      const contrast = contrastRatio(foreground[3] < 1 ? blend(foreground, background) : foreground, background)

      if (contrast < 4.5) {
        contrastFailures.push({
          background: colorToString(background),
          contrast,
          foreground: colorToString(foreground),
          selector: getSelector(element),
          text: element.placeholder,
          threshold: 4.5
        })
      }
    }

    const focusableSelectors = [
      'header a[href]',
      'header button',
      'header select',
      'main a[href]',
      'main button:not([disabled])',
      'main input:not([disabled])',
      'main select:not([disabled])',
      'main textarea:not([disabled])',
      'main [tabindex]:not([tabindex="-1"])'
    ]

    const focusFailures: FocusFailure[] = []
    const focusable = [...root.querySelectorAll<HTMLElement>(focusableSelectors.join(','))]
      .filter(element => !element.closest('[inert]') && !shouldSkipElement(element))
      .slice(0, 36)

    const focusableSelector = focusableSelectors.map(selector => selector.replace(/^(header|main) /, '')).join(',')

    const getRing = (target: Element, pseudo?: string) => {
      const style = window.getComputedStyle(target, pseudo)
      const outline =
        style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2
          ? `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`
          : 'none'

      return { outline, shadow: style.boxShadow }
    }

    // Composite controls such as selection-card rows may draw the ring on the wrapper that
    // holds only that control. Count a wrapper only when focusing the control changes its ring.
    const getOwnWrappers = (element: HTMLElement) => {
      const wrappers: Element[] = []
      let current = element.parentElement

      while (current && current !== root && current.tagName !== 'MAIN' && current.tagName !== 'HEADER') {
        const controls = [...current.querySelectorAll(focusableSelector)].filter(control => control !== element)

        if (controls.length > 0) break

        wrappers.push(current)
        current = current.parentElement
      }

      return wrappers
    }

    for (const element of focusable) {
      const wrappers = getOwnWrappers(element)
      // Wrappers hold no other listed control, so the previously focused one can't style them.
      const restingRings = wrappers.map(wrapper => getRing(wrapper))
      const restingOverlay = getRing(element, '::after').outline

      element.focus()

      const ring = getRing(element)
      const hasWrapperRing = wrappers.some((wrapper, wrapperIndex) => {
        const resting = restingRings[wrapperIndex]
        const focused = getRing(wrapper)

        return (
          (focused.outline !== 'none' && focused.outline !== resting?.outline) ||
          (focused.shadow !== 'none' && focused.shadow !== resting?.shadow)
        )
      })

      const after = window.getComputedStyle(element, '::after')
      const overlay = getRing(element, '::after').outline
      const hasOverlayRing =
        after.content !== 'none' &&
        after.position === 'absolute' &&
        after.display !== 'none' &&
        after.visibility === 'visible' &&
        Number(after.opacity) > 0 &&
        overlay !== 'none' &&
        overlay !== restingOverlay
      if (ring.outline === 'none' && ring.shadow === 'none' && !hasWrapperRing && !hasOverlayRing) {
        focusFailures.push({
          selector: getSelector(element),
          tag: element.tagName.toLowerCase()
        })
      }
    }

    return {
      contrastFailures: contrastFailures.slice(0, 20),
      focusFailures
    }
  }, sectionIndex)

const renderSection = async (page: Page, index: number) => {
  const section = page.locator('.home-section').nth(index)

  await section.scrollIntoViewIfNeeded()
  await expect(section.getByRole('heading').first()).toBeVisible()
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      })
  )
}

for (const theme of darkThemes) {
  for (const path of checkedPaths) {
    test(`${path} keeps dark theme text and focus accessible (${theme})`, async ({ page }) => {
      await openDocsPage(page, path, theme)

      const report = await getDarkThemeAccessibilityReport(page)

      expect(report.contrastFailures).toEqual([])
      expect(report.focusFailures).toEqual([])

      // Deferred sections must be audited while the browser renders their styles.
      for (let index = 0; index < (await page.locator('.home-section').count()); index += 1) {
        await renderSection(page, index)

        const sectionReport = await getDarkThemeAccessibilityReport(page, index)

        expect(sectionReport.contrastFailures, `Section ${index} contrast`).toEqual([])
        expect(sectionReport.focusFailures, `Section ${index} focus`).toEqual([])
      }
    })
  }

  test(`the rendered section audit detects low contrast below the fold (${theme})`, async ({ page }) => {
    await openDocsPage(page, '/', theme)
    // The home page order changes over time, so audit whichever deferred section holds the AI heading.
    const sectionIndex = await page
      .locator('.home-section')
      .evaluateAll(sections => sections.findIndex(section => section.querySelector('#ai-title') !== null))

    expect(sectionIndex).toBeGreaterThanOrEqual(0)
    await renderSection(page, sectionIndex)
    await page.locator('#ai-title').evaluate(element => {
      element.style.color = 'rgb(0, 0, 0)'
    })
    await expect(page.locator('#ai-title')).toHaveCSS('color', 'rgb(0, 0, 0)')

    const report = await getDarkThemeAccessibilityReport(page, sectionIndex)

    expect(report.contrastFailures).toContainEqual(expect.objectContaining({ selector: '#ai-title' }))
  })
}
