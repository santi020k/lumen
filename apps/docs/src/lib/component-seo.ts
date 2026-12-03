import { getChartGuide } from '../data/chart-guides'
import type { ComponentDoc } from '../data/docs'
import type { NativeComponentDoc, NativePlatformId } from '../data/native-components'

import { composeDescription, composeTitle, nativePlatformSearchLabels } from './seo'

export interface PageMetadata {
  description: string
  title: string
}

/** Splits a PascalCase component identifier into words, such as `AlertDialog` into `Alert Dialog`. */
export const getReadableComponentName = (name: string): string => name.split(/(?<=[a-z])(?=[A-Z])/).join(' ')

const webTitleQualifiers = ['for Astro, React & Web Components', 'for Astro & React'] as const

/**
 * Uses the first base that leaves room for one of the additions, so a long summary drops its name
 * prefix (the title already carries it) rather than the framework sentence.
 */
const describeWithAddition = (bases: readonly string[], additions: readonly string[]): string => {
  for (const base of bases) {
    const description = composeDescription(base, additions)

    if (description !== composeDescription(base, [])) return description
  }

  return composeDescription(bases.at(-1) ?? '', [])
}

export const getWebComponentMetadata = (component: ComponentDoc): PageMetadata => {
  const name = getReadableComponentName(component.name)
  const title = composeTitle(`${name} Component`, webTitleQualifiers)
  const chartGuide = getChartGuide(component.name)

  if (chartGuide) {
    return {
      description: composeDescription(chartGuide.description, [
        'Live examples, data shapes, and code for Astro, React, and Web Components.',
        'Live examples and code for Astro, React, and Web Components.',
        'Examples for Astro, React, and Web Components.',
        'Astro, React, and Web Components examples.'
      ]),
      title
    }
  }

  const support = component.keyboardInteractions ? 'keyboard support' : 'accessibility notes'

  return {
    description: describeWithAddition(
      [`${name}: ${component.summary}`, component.summary],
      [
        `Accessible examples for Astro, React, and Web Components, with API reference, ${support}, and theming.`,
        `Accessible Astro, React, and Web Components examples with API reference and ${support}.`,
        'Examples for Astro, React, and Web Components.',
        'Astro, React, and Web Components examples.'
      ]
    ),
    title
  }
}

const nativeTitleQualifiers: Record<NativePlatformId, readonly string[]> = {
  android: ['for Android Jetpack Compose', 'for Jetpack Compose'],
  apple: ['for SwiftUI'],
  'react-native': ['for React Native']
}

export const getNativeComponentMetadata = (
  component: NativeComponentDoc,
  platform: NativePlatformId
): PageMetadata => ({
  description: composeDescription(
    `${component.name} for ${nativePlatformSearchLabels[platform]}: ${component.summary}`,
    [
      'Native examples, API reference, and accessibility guidance.',
      'Examples, API reference, and accessibility notes.',
      'Examples and API reference.'
    ]
  ),
  title: composeTitle(component.name, nativeTitleQualifiers[platform])
})
