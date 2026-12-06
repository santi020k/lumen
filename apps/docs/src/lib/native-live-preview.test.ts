// @vitest-environment jsdom

import { afterEach, describe, expect, test as it } from 'vitest'

import { getNativeComponentCapture } from '../data/native-component-captures'
import { getNativeComponentsForPlatform } from '../data/native-components'

import {
  enhanceNativeLivePreviews,
  getNativeLivePreviewCapturePoster,
  getNativeLivePreviewFallbackHref,
  getNativeLivePreviewLabels,
  getNativeLivePreviewSource,
  loadNativeLivePreview
} from './native-live-preview'

const sandbox = 'allow-forms allow-modals allow-popups allow-same-origin allow-scripts'

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected the preview markup to contain the element')

  return element
}

// Mirrors the poster markup NativeLivePreview.astro renders.
const renderPreview = (componentName: string, slug: string): HTMLElement => {
  const host = document.createElement('section')
  const { frameTitle, loadLabel, openLabel } = getNativeLivePreviewLabels({
    componentName,
    platformLabel: 'React Native'
  })

  host.innerHTML = `
    <div data-native-live-preview="poster">
      <div data-native-live-preview-poster>
        <a aria-label="${openLabel}" data-native-live-preview-link href="${getNativeLivePreviewFallbackHref(slug)}">
          Open interactive preview
        </a>
        <button aria-label="${loadLabel}" data-native-live-preview-load hidden type="button">
          Load interactive preview
        </button>
      </div>
      <template data-native-live-preview-frame>
        <iframe
          allow="clipboard-read; clipboard-write"
          sandbox="${sandbox}"
          src="${getNativeLivePreviewSource({ componentName, embedded: true })}"
          title="${frameTitle}"
        ></iframe>
      </template>
    </div>
  `

  document.body.append(host)

  return required(host.querySelector<HTMLElement>('[data-native-live-preview]'))
}

const loadButton = (preview: HTMLElement): HTMLButtonElement =>
  required(preview.querySelector<HTMLButtonElement>('[data-native-live-preview-load]'))

afterEach(() => {
  document.body.replaceChildren()
})

describe('native live preview helpers', () => {
  it('builds the Expo web source for a component and for the gallery', () => {
    expect(getNativeLivePreviewSource({ componentName: 'Icon Button', embedded: true })).toBe(
      '/native-previews/react-native-live/index.html?embed=true&scheme=light&theme=lumen&component=Icon+Button'
    )
    expect(getNativeLivePreviewSource({ embedded: false })).toBe(
      '/native-previews/react-native-live/index.html?embed=false&scheme=light&theme=lumen'
    )
  })

  it('falls back to the standalone demo page, or the playground for the gallery', () => {
    expect(getNativeLivePreviewFallbackHref('icon-button')).toBe('/docs/react-native/demos/icon-button')
    expect(getNativeLivePreviewFallbackHref()).toBe('/docs/react-native/playground')
  })

  it('names the load controls after the visible label and the previewed subject', () => {
    expect(getNativeLivePreviewLabels({ componentName: 'Button', platformLabel: 'React Native' })).toEqual({
      frameTitle: 'Button interactive preview',
      loadLabel: 'Load interactive preview of Button',
      openLabel: 'Open interactive preview of Button'
    })
    expect(getNativeLivePreviewLabels({ platformLabel: 'React Native' })).toEqual({
      frameTitle: 'React Native interactive component gallery',
      loadLabel: 'Load interactive preview of the React Native component gallery',
      openLabel: 'Open interactive preview of the React Native component gallery'
    })
  })

  it('uses each React Native component capture as its poster', () => {
    for (const component of getNativeComponentsForPlatform('react-native')) {
      const capture = getNativeComponentCapture('react-native', component.slug)

      expect(getNativeLivePreviewCapturePoster(capture)).toEqual({
        alt: capture.alt,
        badge: 'Captured example',
        caption: capture.device,
        height: capture.height,
        src: capture.src,
        width: capture.width
      })
    }
  })
})

describe('native live preview loading', () => {
  it('keeps the fallback link until the script swaps it for the load button', () => {
    const preview = renderPreview('Button', 'button')
    const link = required(preview.querySelector<HTMLAnchorElement>('[data-native-live-preview-link]'))

    expect(link.hidden).toBe(false)
    expect(link.getAttribute('href')).toBe('/docs/react-native/demos/button')
    expect(loadButton(preview).hidden).toBe(true)

    enhanceNativeLivePreviews(document)

    expect(link.hidden).toBe(true)
    expect(loadButton(preview).hidden).toBe(false)
  })

  it('swaps the poster for the iframe on demand and moves focus to it', () => {
    const preview = renderPreview('Button', 'button')

    enhanceNativeLivePreviews(document)

    expect(preview.querySelector('iframe')).toBeNull()

    loadButton(preview).click()

    const frame = required(preview.querySelector('iframe'))

    expect(preview.querySelector('[data-native-live-preview-poster]')).toBeNull()
    expect(preview.querySelector('template')).toBeNull()
    expect(frame.getAttribute('src')).toBe(getNativeLivePreviewSource({ componentName: 'Button', embedded: true }))
    expect(frame.getAttribute('title')).toBe('Button interactive preview')
    expect(frame.getAttribute('sandbox')).toBe(sandbox)
    expect(frame.getAttribute('allow')).toBe('clipboard-read; clipboard-write')
    expect(document.activeElement).toBe(frame)
    expect(preview.dataset.nativeLivePreview).toBe('loading')

    frame.dispatchEvent(new Event('load'))

    expect(preview.dataset.nativeLivePreview).toBe('ready')
    expect(loadNativeLivePreview(preview)).toBeUndefined()
    expect(preview.querySelectorAll('iframe')).toHaveLength(1)
  })

  it('loads each preview on a page independently, even when enhanced again', () => {
    const first = renderPreview('Button', 'button')
    const second = renderPreview('Switch', 'switch')

    enhanceNativeLivePreviews(document)
    enhanceNativeLivePreviews(document)

    loadButton(second).click()

    expect(first.querySelector('iframe')).toBeNull()
    expect(first.dataset.nativeLivePreview).toBe('poster')
    expect(second.querySelectorAll('iframe')).toHaveLength(1)
    expect(required(second.querySelector('iframe')).title).toBe('Switch interactive preview')
  })

  it('leaves incomplete markup untouched', () => {
    const preview = renderPreview('Button', 'button')

    required(preview.querySelector('template')).remove()

    expect(loadNativeLivePreview(preview)).toBeUndefined()
    expect(preview.dataset.nativeLivePreview).toBe('poster')
    expect(preview.querySelector('[data-native-live-preview-poster]')).not.toBeNull()
  })
})
