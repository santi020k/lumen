import { describe, expect, test as it } from 'vitest'

import releaseManifest from '../../../../registry/release-manifest.json'

import { getNativeComponentsForPlatform } from './native-components'
import {
  wearableComponentLinks,
  wearablePlaygroundExamples,
  wearableReleaseNote,
  wearableScreenExamples,
  wearableSettingsExamples,
  wearableSetupExamples
} from './wearables-guide'

describe('watch and wearables guide', () => {
  it('links every wearable component to its available platform reference', () => {
    expect(wearableComponentLinks).toHaveLength(8)
    for (const platform of ['apple', 'android'] as const) {
      const catalog = getNativeComponentsForPlatform(platform).filter(component =>
        component.slug.startsWith('wearable-')
      )

      expect(wearableComponentLinks.map(component => component.slug).sort()).toEqual(
        catalog.map(component => component.slug).sort()
      )
      for (const component of wearableComponentLinks) {
        const href = platform === 'apple' ? component.appleHref : component.androidHref

        expect(href).toBe(`/docs/${platform}/components/${component.slug}`)
      }
    }
  })

  it('keeps the controlled settings examples separate from the primary action screen', () => {
    const swift = wearableSettingsExamples.find(example => example.value === 'swift')?.code
    const wear = wearableSettingsExamples.find(example => example.value === 'kotlin')?.code

    expect(swift).toContain('struct WatchSettingsApp: App')
    expect(swift).toContain('isOn: $reminders')
    expect(swift).toContain('value: $goal')
    expect(swift).toContain('minimum: 1')
    expect(swift).toContain('maximum: 20')
    expect(swift).toContain('formatValue: { $0 == 1 ? "1 round" : "\\($0) rounds" }')
    expect(swift).toContain('LumenWatchActionRow(')
    expect(swift).toContain('enabled: !reminders || goal != 5')
    expect(wear).toContain('class WatchSettingsActivity : ComponentActivity()')
    expect(wear).toContain('onCheckedChange = { reminders = it }')
    expect(wear).toContain('onValueChange = { goal = it }')
    expect(wear).toContain('valueRange = 1..20')
    expect(wear).toContain('formatValue = { if (it == 1) "1 round" else "$it rounds" }')
    expect(wear).toContain('LumenWearActionRow(')
    expect(wear).toContain('enabled = !reminders || goal != 5')
    for (const example of wearableSettingsExamples) {
      expect(example.code).toContain('reminders = true')
      expect(example.code).toContain('goal = 5')
      expect(example.code).not.toContain('ProgressRing(')
    }
    for (const example of wearableScreenExamples) {
      expect(example.code).not.toContain('ValueStepper(')
    }
  })

  it('uses the selected release while distinguishing publication from the plan', () => {
    const swift = wearableSetupExamples.find(example => example.value === 'swift')?.code
    const wear = wearableSetupExamples.find(example => example.value === 'kotlin')?.code

    expect(swift).toContain('url: "https://github.com/santi020k/lumen-swift"')
    expect(swift).toContain('.product(name: "LumenUI", package: "lumen-swift")')
    expect(swift).toContain('.product(name: "LumenIcons", package: "lumen-swift")')
    expect(swift).toContain(`exact: "${releaseManifest.release.swift.tag.slice(1)}"`)
    expect(wear).toContain(`com.santi020k:lumen-compose-wear:${releaseManifest.release.compose.version}`)
    expect(wear).not.toContain('implementation("com.santi020k:lumen-compose:')
    expect(wear).toContain('minSdk = 30')
    expect(wearableReleaseNote).toContain('Confirm the matching Swift tag and Maven Central artifacts are published')
  })

  it('provides complete stateful examples rather than undefined timer placeholders', () => {
    const swift = wearableScreenExamples.find(example => example.value === 'swift')?.code
    const wear = wearableScreenExamples.find(example => example.value === 'kotlin')?.code

    expect(swift).toContain('import LumenUI')
    expect(swift).toContain('@State private var rounds = 0')
    expect(swift).toContain('.lumenTheme(.dark)')
    expect(swift).toContain('value: "\\(rounds) / \\(goal)"')
    expect(swift).toContain('.frame(width: 112, height: 112)')
    expect(wear).toContain('import com.santi020k.lumen.LumenWearTheme')
    expect(wear).not.toContain('import com.santi020k.lumen.wear.')
    expect(wear).toContain('rememberSaveable { mutableIntStateOf(0) }')
    expect(wear).toContain('modifier = Modifier.size(112.dp)')
    expect(wear).toContain('LumenText("Tap after each round", variant = LumenTextVariant.Caption)')
    expect(wear).not.toContain('tint = colors.onBrand')
    for (const example of wearableScreenExamples) {
      expect(example.code).not.toContain('TimerLabel()')
      expect(example.code).not.toContain('startContraction')
    }
  })

  it('launches the actual source watch targets and an explicit Wear example', () => {
    const apple = wearablePlaygroundExamples.find(example => example.value === 'watchos')?.code
    const android = wearablePlaygroundExamples.find(example => example.value === 'wear')?.code

    expect(apple).toContain('apps/playground-apple/LumenApplePlayground.xcodeproj')
    expect(apple).toContain('apps/playground-apple/scripts/capture-watch-component-screenshots.sh')
    expect(android).toContain('./packages/compose/gradlew -p apps/playground-android :wear:installDebug')
    expect(android).toContain('com.santi020k.lumen.playground.wear/.WearMainActivity')
    expect(android).toContain('--es component "Action button"')
  })
})
