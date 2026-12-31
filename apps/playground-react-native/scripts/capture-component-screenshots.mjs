import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

import { nativeComponentDocs } from '../../docs/src/data/native-components.ts'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(scriptDirectory, '../../..')

const outputArgument = process.argv.slice(2).find(argument => !argument.startsWith('--'))
const outputDirectory = resolve(outputArgument ?? join(repositoryRoot, 'test-results/react-native-components'))

const focusedCaptureSlugs = [
  'range-slider',
  'histogram',
  'waterfall-chart',
  'time-field',
  'autocomplete',
  'number-field',
  'password-field',
  'input-otp',
  'image-comparison',
  'media-viewport',
  'media-thumbnail',
  'media-filmstrip'
]
// Keep parity examples in a reproducible phone layout instead of mixing manual crops
// and desktop catalog captures in the documentation baseline.
const phoneExampleSlugs = [
  'settings-row',
  'timeline',
  'table',
  'stepper',
  'breadcrumb',
  'mentions',
  'rating',
  'tour',
  'data-table',
  'tree-grid',
  'command',
  'tooltip',
  'carousel',
  'tree-select',
  'transfer',
  'color-picker',
  'schedule',
  'calendar',
  'agenda',
  'kanban-board',
  'kanban-column',
  'cascader',
  'tree',
  'qr-code',
  'swipe-card',
  'dot-veil',
  'message',
  'stream-message',
  'prompt-composer',
  'reasoning',
  'message-actions',
  'prompt-suggestions',
  'tool-activity',
  'approval-card',
  'source-citation',
  'accordion',
  'popover',
  'toggle-button',
  'toggle-group',
  'checkbox-group',
  'checkbox-card',
  'radio-card',
  'field-set',
  'form-section',
  'form-actions',
  'choice-list',
  'tag-group',
  'descriptions',
  'status-dot',
  'timer',
  'input-group',
  'character-count',
  'error-summary',
  'filter-bar',
  'selection-bar',
  'attachment',
  'attachment-list',
  'floating-badge',
  'stat-group',
  'steps',
  'speed-dial',
  'animated-number',
  'change-summary',
  'toolbar',
  'theme-toggle',
  'language-toggle',
  'secret-value',
  'list-box',
  'toast-viewport'
]
const baseURL = process.env.LUMEN_REACT_NATIVE_URL ?? 'http://127.0.0.1:8081/'
const readOption = name => process.argv.find(argument => argument.startsWith(`--${name}=`))?.slice(`--${name}=`.length)
const requested = readOption('components')?.split(',')
// `--scheme=dark` captures the dark appearance; the default follows the light capture baseline.
const scheme = readOption('scheme') ?? 'light'

if (!['dark', 'light'].includes(scheme)) throw new Error('Use --scheme=light or --scheme=dark')
const available = nativeComponentDocs.filter(component => component.implementations['react-native'])

if (requested?.some(slug => !available.some(component => component.slug === slug)))
  throw new Error('Unknown component capture slug')

const components = available.filter(component => !requested || requested.includes(component.slug))

await mkdir(outputDirectory, { recursive: true })

// Set LUMEN_PLAYWRIGHT_CHANNEL=chrome to capture with an installed Chrome instead of the bundled browser.
const channel = process.env.LUMEN_PLAYWRIGHT_CHANNEL
const browser = await chromium.launch(channel ? { channel } : {})
// Every capture uses the same phone viewport at 2x, so the docs show React Native at the size people
// use it and its posters match the iOS and Android captures.
const phoneViewport = { height: 900, width: 390 }
const page = await browser.newPage({ colorScheme: scheme, deviceScaleFactor: 2, viewport: phoneViewport })

try {
  for (const component of components) {
    const phoneExample = phoneExampleSlugs.includes(component.slug)

    await page.setViewportSize(phoneViewport)

    const url = new URL(baseURL)

    url.searchParams.set('component', component.name)

    url.searchParams.set('embed', 'true')

    url.searchParams.set('scheme', scheme)
    if (process.env.LUMEN_CAPTURE_THEME) url.searchParams.set('theme', process.env.LUMEN_CAPTURE_THEME)

    // A busy attachment's progress sweep is mid-flight at an arbitrary point when captured; reduced motion holds
    // it as a static bar so the capture is reproducible.
    await page.emulateMedia({
      reducedMotion: ['attachment', 'attachment-list', 'dot-veil'].includes(component.slug) ? 'reduce' : 'no-preference'
    })

    await page.goto(url.href, { waitUntil: 'load' })

    await page.getByTestId('component-preview').waitFor()

    await page.evaluate(async () => {
      await document.fonts.ready
    })

    // A web-only text stress preview. Measure before writing to avoid compounding inherited sizes.
    if (process.env.LUMEN_CAPTURE_TEXT === 'large') {
      await page.getByTestId('component-preview').evaluate(root => {
        const sizes = [...root.querySelectorAll('*')]
          .filter(
            element =>
              element instanceof HTMLElement &&
              (element.matches('input,textarea') ||
                [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE))
          )
          .map(element => {
            const style = getComputedStyle(element)
            return { element, font: Number.parseFloat(style.fontSize), line: Number.parseFloat(style.lineHeight) }
          })
        for (const { element, font, line } of sizes) {
          if (!(element instanceof HTMLElement)) continue
          element.style.fontSize = `${font * 1.6}px`
          if (Number.isFinite(line)) element.style.lineHeight = `${line * 1.6}px`
        }
      })
    }

    if (component.slug === 'popover') {
      await page.getByRole('button', { name: 'Notification preferences', exact: true }).click()
      await page.getByRole('dialog', { name: 'Notification preferences', exact: true }).waitFor()
      // The panel fades in over 120 ms; let it settle so a busy machine cannot capture it mid-fade.
      await page.waitForTimeout(500)
      await page.screenshot({ path: join(outputDirectory, `${component.slug}.png`) })
      continue
    }

    if (component.slug === 'menu') {
      await page.getByLabel('Component actions').click()
    }

    const focusedExample = page.getByTestId(`component-${component.slug}`)

    if (
      phoneExample ||
      ['bullet-chart', 'dumbbell-chart', 'lollipop-chart', ...focusedCaptureSlugs].includes(component.slug)
    ) {
      await focusedExample.waitFor({ state: 'visible' })
    }

    if (phoneExample && component.slug !== 'tour') {
      const bounds = await focusedExample.boundingBox()

      if (!bounds) throw new Error(`Missing visible phone example: ${component.slug}`)

      // React Native's scroll container clips content outside the viewport. Give
      // the complete example room so its screenshot cannot contain blank rows
      // or the fixed bottom navigation over its final controls.
      await page.setViewportSize({ height: Math.max(900, Math.ceil(bounds.height) + 200), width: 390 })
    }

    if ((await focusedExample.count()) === 1) {
      await focusedExample.scrollIntoViewIfNeeded()

      if (component.slug === 'tooltip') {
        await page.getByRole('button', { name: 'Show help explicitly', exact: true }).click()

        await page.getByText('Host visibility: shown', { exact: true }).waitFor()
      }

      if (component.slug === 'speed-dial') {
        await page.getByRole('button', { name: 'Create', exact: true }).click()
        await page.getByRole('menu', { name: 'Create', exact: true }).waitFor()
        // The actions stagger in over about 400 ms; let them settle before the capture.
        await page.waitForTimeout(700)
      }

      if (component.slug === 'secret-value') {
        await page.getByRole('button', { name: 'Show Demo door PIN', exact: true }).click()
        await page.getByText('0000', { exact: true }).waitFor()
        // Move the pointer away so the Hide action is captured at rest, not hovered.
        await page.mouse.move(0, 0)
      }

      // Counting, odometer reels and toast entrances run for up to about a second; capture their settled frame.
      if (['animated-number', 'toast-viewport'].includes(component.slug)) await page.waitForTimeout(1500)

      if (component.slug === 'tour') {
        await page.getByRole('button', { name: 'Start tour', exact: true }).click()

        await page.getByRole('dialog').waitFor()

        await page.screenshot({ path: join(outputDirectory, `${component.slug}.png`) })

        continue
      }

      if (phoneExample || focusedCaptureSlugs.includes(component.slug)) {
        await focusedExample.screenshot({ path: join(outputDirectory, `${component.slug}.png`) })

        continue
      }
    }

    await page.waitForTimeout(500)

    // The preview scrolls inside a fixed-height root, so a full-page capture would clip a tall
    // example. Grow the phone viewport to the preview's content height first.
    const contentHeight = await page
      .getByTestId('component-preview')
      .evaluate(element => Math.max(element.scrollHeight, element.firstElementChild?.scrollHeight ?? 0))

    if (contentHeight > phoneViewport.height) {
      await page.setViewportSize({ height: Math.ceil(contentHeight), width: phoneViewport.width })

      await page.waitForTimeout(300)
    }

    await page.screenshot({
      fullPage: true,
      path: join(outputDirectory, `${component.slug}.png`)
    })
  }
} finally {
  await browser.close()
}

process.stdout.write(`Captured ${components.length} React Native component screenshots in ${outputDirectory}\n`)
