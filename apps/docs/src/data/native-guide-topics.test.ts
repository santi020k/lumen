import { describe, expect, test as it } from 'vitest'

import {
  getNativeGuideLegacyDestination,
  getNativeGuideTopic,
  getNativeGuideTopics,
  nativeAiPrompts,
  nativeGuidePlatforms,
  nativeGuideTopics
} from './native-guide-topics'
import { getPlatformGuide } from './platforms'

describe('native guide routes', () => {
  it('publish one focused installation, theming, and AI route for each native platform', () => {
    expect(nativeGuideTopics).toHaveLength(9)
    expect(new Set(nativeGuideTopics.map(topic => topic.href)).size).toBe(9)
    expect(new Set(nativeGuideTopics.map(topic => topic.title)).size).toBe(9)
    expect(new Set(nativeGuideTopics.map(topic => topic.metaTitle)).size).toBe(9)
    expect(new Set(nativeGuideTopics.map(topic => topic.description)).size).toBe(9)
    expect(new Set(nativeGuideTopics.map(topic => topic.metaDescription)).size).toBe(9)

    for (const platform of nativeGuidePlatforms) {
      const guide = getPlatformGuide(platform)
      const topics = getNativeGuideTopics(platform)

      expect(topics.map(topic => topic.id)).toEqual(['installation', 'theming', 'ai'])
      expect(guide.codeExamples.length).toBeGreaterThan(0)
      expect(guide.theme?.examples.length).toBeGreaterThan(0)
      expect(nativeAiPrompts[platform]).toContain('$lumen-ui')

      for (const topic of topics) {
        expect(topic.href).toBe(`${guide.href}/${topic.id}`)
        expect(getNativeGuideTopic(platform, topic.id)).toBe(topic)
        expect(topic.title).toContain(guide.shortLabel)
        expect(topic.description).toContain(guide.label)
        expect(topic.summary).not.toContain(guide.label)
        expect(topic.description.startsWith(topic.summary)).toBe(true)
        expect(`${topic.metaTitle} - Lumen UI`.length).toBeLessThanOrEqual(60)
        expect(topic.metaDescription.length).toBeGreaterThanOrEqual(120)
        expect(topic.metaDescription.length).toBeLessThanOrEqual(160)
      }
    }

    expect(getNativeGuideTopic('apple', 'theming').metaTitle).toBe('SwiftUI Theming and Dark Mode')
    expect(getNativeGuideTopic('android', 'theming').metaTitle).toBe('Jetpack Compose Theming and Dark Mode')
    expect(getNativeGuideTopic('react-native', 'installation').metaTitle).toBe(
      'React Native Components: Installation & Setup'
    )
    expect(getNativeGuideTopic('apple', 'ai').metaDescription).toContain('SwiftUI')
  })

  it('map moved native section links without redirecting sections that still live on the overview', () => {
    for (const platform of nativeGuidePlatforms) {
      expect(getNativeGuideLegacyDestination(platform, '#installation')).toBe(`/docs/${platform}/installation`)
      expect(getNativeGuideLegacyDestination(platform, '#theme')).toBe(`/docs/${platform}/theming`)
      expect(getNativeGuideLegacyDestination(platform, '#ai-usage')).toBe(`/docs/${platform}/ai`)
      expect(getNativeGuideLegacyDestination(platform, '#components')).toBe(`/docs/${platform}/components`)
      expect(getNativeGuideLegacyDestination(platform, '#playground')).toBe(`/docs/${platform}/playground`)
      expect(getNativeGuideLegacyDestination(platform, '#principles')).toBeUndefined()
      expect(getNativeGuideLegacyDestination(platform, '#native-preview-title')).toBeUndefined()
      expect(getNativeGuideLegacyDestination(platform, '')).toBeUndefined()
    }
  })
})
