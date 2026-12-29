import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import playgroundCatalog from '../../../../registry/native-playground-catalog.json'
import { getNativeComponentCapture, nativeComponentCaptures } from './native-component-captures'
import { getNativeComponentsForPlatform } from './native-components'

const platforms = ['react-native', 'apple', 'android'] as const

// The Apple gallery also captures playground-only previews, which have no documentation page.
const applePreviewSlugs = playgroundCatalog.categories
  .flatMap(category => category.previewIds ?? [])
  .filter(slug => !getNativeComponentsForPlatform('apple').some(component => component.slug === slug))

describe('native component captures', () => {
  it('covers every documented platform component and Apple playground preview exactly once', () => {
    const expected = [
      ...platforms.flatMap(platform =>
        getNativeComponentsForPlatform(platform).map(component => `${platform}:${component.slug}`)
      ),
      ...applePreviewSlugs.map(slug => `apple:${slug}`)
    ]
    const actual = nativeComponentCaptures.map(capture => `${capture.platform}:${capture.slug}`)

    expect(new Set(actual).size).toBe(actual.length)
    expect([...actual].sort()).toEqual([...expected].sort())
  })

  it('resolves each documented capture through the public lookup', () => {
    for (const platform of platforms) {
      for (const component of getNativeComponentsForPlatform(platform)) {
        const capture = getNativeComponentCapture(platform, component.slug)

        expect(capture.alt).toContain(component.name)
        expect(capture.device.length).toBeGreaterThan(0)
        expect(capture.height).toBeGreaterThan(0)
        expect(capture.width).toBeGreaterThan(0)
      }
    }

    for (const slug of applePreviewSlugs) {
      expect(getNativeComponentCapture('apple', slug)).toMatchObject({
        device: 'iPhone simulator',
        src: `/native-components/apple/${slug}.webp`,
        dark: { src: `/native-components/apple/${slug}-dark.webp` }
      })
    }
  })

  it('keeps every published image aligned with its manifest digest', () => {
    const publicRoot = new URL('../../public/', import.meta.url)
    // Avoid a round trip through the worker pool for each small local file.
    for (const capture of nativeComponentCaptures) {
      for (const image of capture.dark ? [capture, capture.dark] : [capture]) {
        const contents = readFileSync(new URL(image.src.slice(1), publicRoot))
        expect(createHash('sha256').update(contents).digest('hex')).toBe(image.sha256)
        expect(image.width).toBeGreaterThan(0)
        expect(image.height).toBeGreaterThan(0)
      }
    }
  })
})
