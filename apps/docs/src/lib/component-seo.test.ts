import { describe, expect, test as it } from 'vitest'

import { componentDocs } from '../data/docs'
import { getNativeComponentsForPlatform, type NativePlatformId } from '../data/native-components'

import { getNativeComponentMetadata, getReadableComponentName, getWebComponentMetadata } from './component-seo'
import { metadataLimits, siteTitleSuffix } from './seo'

describe('component metadata', () => {
  const nativePlatforms: readonly NativePlatformId[] = ['android', 'apple', 'react-native']

  const nativeMetadata = nativePlatforms.flatMap(platform =>
    getNativeComponentsForPlatform(platform).map(component => getNativeComponentMetadata(component, platform))
  )

  const webMetadata = componentDocs.map(component => getWebComponentMetadata(component))

  it('keeps every web and native component title within the search result limit', () => {
    for (const { title } of [...webMetadata, ...nativeMetadata]) {
      expect(title.length).toBeLessThanOrEqual(metadataLimits.title)
      expect(title.endsWith(siteTitleSuffix)).toBe(true)
    }
  })

  it('keeps every component description within the search result limit', () => {
    for (const { description } of [...webMetadata, ...nativeMetadata]) {
      expect(description.length).toBeLessThanOrEqual(metadataLimits.description)
    }
  })

  it('gives every component page a unique title and description', () => {
    const all = [...webMetadata, ...nativeMetadata]

    expect(new Set(all.map(item => item.title)).size).toBe(all.length)
    expect(new Set(all.map(item => item.description)).size).toBe(all.length)
  })

  it('names the framework searchers use for each native platform', () => {
    const [android] = getNativeComponentsForPlatform('android')
    const [apple] = getNativeComponentsForPlatform('apple')

    if (!android || !apple) throw new Error('Expected native components for Android and Apple')

    expect(getNativeComponentMetadata(android, 'android').title).toContain('Jetpack Compose')
    expect(getNativeComponentMetadata(apple, 'apple').title).toContain('SwiftUI')
  })

  it('names the supported web frameworks whenever the summary leaves room', () => {
    const shortestAddition = ' Astro, React, and Web Components examples.'

    const roomyComponents = componentDocs.filter(
      component => component.summary.length + shortestAddition.length <= metadataLimits.description
    )

    expect(roomyComponents.length).toBeGreaterThan(0)

    for (const component of roomyComponents) {
      expect(getWebComponentMetadata(component).description).toContain('Astro, React, and Web Components')
    }

    for (const component of componentDocs) {
      expect(getWebComponentMetadata(component).title).toMatch(/for Astro/)
    }
  })

  it('splits PascalCase identifiers into words', () => {
    expect(getReadableComponentName('AlertDialog')).toBe('Alert Dialog')
    expect(getReadableComponentName('Tabs')).toBe('Tabs')
  })

  it('uses readable component names instead of PascalCase identifiers', () => {
    const alertDialog = componentDocs.find(component => component.name === 'AlertDialog')

    if (!alertDialog) throw new Error('Expected the AlertDialog documentation entry')

    const { description, title } = getWebComponentMetadata(alertDialog)

    expect(title.startsWith('Alert Dialog Component')).toBe(true)
    expect(description.startsWith('Alert Dialog:')).toBe(true)
  })
})
