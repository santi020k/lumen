import { describe, expect, test as it } from 'vitest'

import { metadataLimits, siteTitleSuffix } from '../lib/seo'

import { getNativeComponentsForPlatform, type NativePlatformId } from './native-components'
import { getDocsPlatform, getPlatformGuide, platformGuides, productPlatformGuides } from './platforms'

describe('platform documentation', () => {
  it('publishes one unique guide for every supported surface and shared foundations', () => {
    expect(platformGuides.map(guide => guide.id)).toEqual(['web', 'react-native', 'apple', 'android', 'foundations'])
    expect(new Set(platformGuides.map(guide => guide.href)).size).toBe(platformGuides.length)
    expect(productPlatformGuides).toHaveLength(4)
  })

  it('keeps each guide useful as a standalone documentation entry point', () => {
    for (const guide of platformGuides) {
      expect(guide.codeExamples.length).toBeGreaterThan(0)
      expect(guide.components.length).toBeGreaterThan(0)
      // The overview lays principles out three across, or two across when there are four.
      expect(guide.principles.length).toBeGreaterThanOrEqual(3)
      expect(guide.principles.length).toBeLessThanOrEqual(6)
      expect(guide.relatedLinks.length).toBeGreaterThan(0)
    }
  })

  it('uses the Swift package mirror in both v7 installation examples', () => {
    const examples = getPlatformGuide('apple').codeExamples
    const url = 'https://github.com/santi020k/lumen-swift'
    expect(examples.find(example => example.value === 'xcode')?.code).toBe(url)
    const products = examples.find(example => example.value === 'products')?.code

    for (const product of ['LumenIcons', 'LumenPhone', 'LumenFonts']) {
      expect(products).toContain(`.product(name: "${product}", package: "lumen-swift")`)
    }
    expect(examples.find(example => example.value === 'widget')?.code).toContain(
      '.product(name: "LumenWidgetUI", package: "lumen-swift")'
    )
    expect(
      examples.some(
        example =>
          example.code.includes(`url: "${url}"`) &&
          example.code.includes('.product(name: "LumenUI", package: "lumen-swift")')
      )
    ).toBe(true)
  })

  it('documents theme selection for every native platform guide', () => {
    for (const guide of productPlatformGuides.filter(candidate => candidate.id !== 'web')) {
      expect(guide.theme?.examples.length).toBeGreaterThan(0)
      expect(guide.theme?.verification).toHaveLength(3)
    }
  })

  it('documents required and optional React Native peers with only working playground paths', () => {
    const guide = getPlatformGuide('react-native')
    const examples = guide.codeExamples.map(example => example.code).join('\n')
    const npmInstall = guide.codeExamples.find(example => example.value === 'npm')?.code
    const pnpmInstall = guide.codeExamples.find(example => example.value === 'pnpm')?.code

    expect(npmInstall).toContain('@santi020k/lumen-react-native react-native-svg')
    expect(pnpmInstall).toContain('@santi020k/lumen-react-native react-native-svg')
    expect(npmInstall).not.toContain('@react-native-community/datetimepicker')
    expect(pnpmInstall).not.toContain('@react-native-community/datetimepicker')
    expect(examples).toContain('@react-native-community/datetimepicker@^9.1.0')
    expect(guide.playgroundLaunch).toBeUndefined()
    expect(guide.playgroundCommands?.[0]?.value).toBe('web')
    expect(guide.prerequisites).toEqual(
      expect.arrayContaining([expect.stringContaining('22.12'), expect.stringContaining('22.19')])
    )
  })

  it('keeps the Wear OS artifact separate from phone and tablet Compose', () => {
    const guide = getPlatformGuide('android')
    const examples = guide.codeExamples.map(example => example.code).join('\n')

    expect(examples).toContain('com.santi020k:lumen-compose:7.1.0')
    expect(examples).toContain('com.santi020k:lumen-compose-wear:7.1.0')
    expect(examples).not.toContain('repositories {')
    expect(guide.setupSteps?.[0]?.description).toContain('settings.gradle.kts')
    expect(guide.installNote).toContain('only to a Wear OS module')
    expect(guide.prerequisites).toContain('Android Studio with JDK 21 or newer')
    expect(guide.prerequisites?.some(item => item.includes('minSdk 30'))).toBe(true)
    expect(guide.codeExamples.find(example => example.value === 'wear-theme')?.code).toContain(
      'LumenWearTheme(theme = LumenNamedThemes.Classic)'
    )
    expect(guide.theme?.examples.find(example => example.value === 'wear')?.code).toContain(
      'LumenWearTheme(theme = LumenNamedThemes.Classic)'
    )
    expect(guide.setupSteps?.find(step => step.title === 'Add the theme provider')?.description).toContain(
      'androidx.compose.material3 colors, typography, and shapes'
    )
    expect(guide.setupSteps?.find(step => step.title === 'Add the theme provider')?.description).toContain(
      'Separate androidx.wear.compose Material providers remain application-owned'
    )
  })

  it('connects both wearable setup paths to their playgrounds and complete guide', () => {
    const apple = getPlatformGuide('apple')
    const android = getPlatformGuide('android')

    expect(apple.playgroundCommands?.find(example => example.value === 'watchos')?.code).toContain(
      'LumenWatchPlayground'
    )
    expect(android.playgroundCommands?.find(example => example.value === 'wear')?.code).toContain(
      'wear/build/outputs/apk/debug/wear-debug.apk'
    )
    expect(apple.relatedLinks.some(link => link.href === '/docs/wearables#apple-watch')).toBe(true)
    expect(android.relatedLinks.some(link => link.href === '/docs/wearables#wear-os')).toBe(true)
  })

  it('publishes the verified Apple and Android store listings', () => {
    expect(getPlatformGuide('apple').storeAvailability).toEqual(
      expect.objectContaining({
        href: 'https://apps.apple.com/app/id6805250815',
        status: 'available'
      })
    )
    expect(getPlatformGuide('android').storeAvailability).toEqual(
      expect.objectContaining({
        href: 'https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose',
        status: 'available'
      })
    )
  })

  it('links every native guide to both searchable icon-name catalogs', () => {
    for (const guide of productPlatformGuides.filter(candidate => candidate.id !== 'web')) {
      expect(guide.relatedLinks).toEqual(
        expect.arrayContaining([
          { href: '/docs/icons#icon-catalog', label: 'Interface icon names' },
          { href: '/docs/brand-icons#brand-icon-catalog', label: 'Brand icon names' }
        ])
      )
    }
  })

  it('documents shared icon names and native escape hatches per platform', () => {
    const expectedExamples: Record<NativePlatformId, string[]> = {
      android: ['LumenIcons.Search', 'LumenIcons.BrandGithub'],
      apple: ['name: .search', 'name: .brandGithub'],
      'react-native': ['icon={LumenSearchIconGraphic}', 'icon={LumenBrandGithubIconGraphic}']
    }

    for (const platform of Object.keys(expectedExamples) as NativePlatformId[]) {
      const icon = getNativeComponentsForPlatform(platform).find(component => component.slug === 'icon')

      expect(icon).toBeDefined()
      expect(icon?.guidance).toContain('platform')
      expect(icon?.implementations[platform]?.api[0]?.name).toMatch(
        /^(name or (imageVector|systemName)|icon or name)$/u
      )

      for (const example of expectedExamples[platform]) {
        expect(icon?.implementations[platform]?.example).toContain(example)
      }
    }
  })

  it('lists every documented component available to each native platform', () => {
    for (const platform of ['react-native', 'apple', 'android'] satisfies NativePlatformId[]) {
      expect(getPlatformGuide(platform).components).toEqual(
        getNativeComponentsForPlatform(platform).map(component => component.name)
      )
    }

    const reactNative = getPlatformGuide('react-native').components
    expect(reactNative).toHaveLength(156)
    expect(reactNative).toEqual(expect.arrayContaining(['Dot veil', 'Swipe card']))
    expect(getPlatformGuide('android').components).toHaveLength(163)
    expect(getPlatformGuide('apple').components).toHaveLength(169)
  })

  it('gives everyday native controls usable examples rather than empty declarations', () => {
    const slugs = [
      'accordion',
      'popover',
      'toggle-button',
      'toggle-group',
      'checkbox-group',
      'checkbox-card',
      'radio-card',
      'tag-group',
      'descriptions',
      'status-dot',
      'timer'
    ]
    for (const platform of ['react-native', 'apple', 'android'] satisfies NativePlatformId[]) {
      const components = getNativeComponentsForPlatform(platform)
      for (const slug of slugs) {
        const implementation = components.find(component => component.slug === slug)?.implementations[platform]
        expect(implementation?.example).toBeDefined()
        expect(implementation?.example).not.toContain('(...)')
        expect(implementation?.example).not.toBe(`<${implementation?.exportName} />`)
      }
    }
    const appleComponents = getNativeComponentsForPlatform('apple')
    for (const slug of slugs.filter(candidate => candidate !== 'timer')) {
      const implementation = appleComponents.find(component => component.slug === slug)?.implementations.apple
      expect(implementation?.appleAvailability?.map(target => target.id)).toEqual(['ios', 'ipad', 'macos', 'visionos'])
    }
  })

  it('documents accurate Apple ecosystem availability and Swift products', () => {
    const appleComponents = getNativeComponentsForPlatform('apple')
    const phone = appleComponents.find(component => component.slug === 'phone-input')?.implementations.apple

    expect(phone?.packageName).toBe('LumenPhone')
    expect(phone?.example).toContain('import LumenPhone')
    for (const component of appleComponents.filter(item => item.slug !== 'phone-input')) {
      expect(component.implementations.apple?.packageName).toMatch(/^Lumen(?:Widget)?UI$/)
    }

    for (const component of appleComponents) {
      const implementation = component.implementations.apple
      const targetIds = implementation?.appleAvailability?.map(target => target.id) ?? []

      expect(implementation?.maturity).toBe('Supported')
      expect(targetIds.length).toBeGreaterThan(0)
      expect(new Set(targetIds).size).toBe(targetIds.length)
    }

    const availabilityFor = (slug: string) =>
      appleComponents
        .find(component => component.slug === slug)
        ?.implementations.apple?.appleAvailability?.map(target => `${target.label} · ${target.minimumVersion}`)

    expect(availabilityFor('button')).toEqual([
      'iPhone · iOS 16+',
      'iPad · iPadOS 16+',
      'Mac · macOS 13+',
      'Apple TV · tvOS 16+',
      'Apple Vision · visionOS 1+',
      'Apple Watch · watchOS 9+'
    ])
    expect(availabilityFor('phone-input')).toEqual([
      'iPhone · iOS 16+',
      'iPad · iPadOS 16+',
      'Mac · macOS 13+',
      'Apple Vision · visionOS 1+'
    ])
    expect(availabilityFor('tab-accessory')).toEqual(['iPhone · iOS 16+', 'iPad · iPadOS 16+'])
    expect(availabilityFor('shortcut-recorder')).toEqual(['Mac · macOS 13+'])
    expect(availabilityFor('wearable-action')).toEqual(['Apple Watch · watchOS 9+'])
    expect(availabilityFor('menu')).toContain('Apple TV · tvOS 17+')

    const widgetText = appleComponents.find(component => component.slug === 'widget-text')
    expect(widgetText?.implementations.apple?.packageName).toBe('LumenWidgetUI')
    expect(availabilityFor('widget-text')).toEqual([
      'iPhone · iOS 16+',
      'iPad · iPadOS 16+',
      'Mac · macOS 13+',
      'Apple Watch · watchOS 9+'
    ])
  })

  it('maps new and legacy web routes to the correct contextual navigation', () => {
    expect(getDocsPlatform('/docs/web')).toBe('web')
    expect(getDocsPlatform('/docs/visual-playground')).toBe('web')
    expect(getDocsPlatform('/docs/theme-packs')).toBe('web')
    expect(getDocsPlatform('/docs/components/button')).toBe('web')
    expect(getDocsPlatform('/docs/frameworks/react')).toBe('web')
    expect(getDocsPlatform('/docs/react-native')).toBe('react-native')
    expect(getDocsPlatform('/docs/apple')).toBe('apple')
    expect(getDocsPlatform('/docs/android')).toBe('android')
    expect(getDocsPlatform('/docs/foundations')).toBe('foundations')
    expect(getDocsPlatform('/docs')).toBeUndefined()
    expect(getDocsPlatform('/docs/appleton')).toBeUndefined()
    expect(getDocsPlatform('/docs/components-library')).toBeUndefined()
  })

  it('resolves every published guide by id', () => {
    for (const guide of platformGuides) {
      expect(getPlatformGuide(guide.id)).toBe(guide)
    }
  })

  it('keeps every overview title and description within search display limits', () => {
    for (const guide of platformGuides) {
      expect(`${guide.metaTitle ?? guide.title}${siteTitleSuffix}`.length).toBeLessThanOrEqual(metadataLimits.title)
      expect((guide.metaDescription ?? guide.summary).length).toBeLessThanOrEqual(metadataLimits.description)
    }
  })

  it('gives the foundations overview search metadata separate from its visible hero copy', () => {
    const guide = getPlatformGuide('foundations')

    expect(guide.metaTitle).toEqual(expect.any(String))
    expect(guide.metaTitle).not.toBe(guide.title)
    expect(guide.metaDescription).toEqual(expect.any(String))
    expect(guide.metaDescription).not.toBe(guide.summary)
  })
})
