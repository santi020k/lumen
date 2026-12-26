import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

import { getNativeComponentsForPlatform } from './native-components.ts'
import { swiftPackageIdentity, swiftPackageUrl, swiftPackageVersion } from './swift-package.ts'

export type DocsPlatformId = 'android' | 'apple' | 'foundations' | 'react-native' | 'web'

interface PlatformCodeExample {
  code: string
  label: string
  language: 'bash' | 'kotlin' | 'swift' | 'tsx'
  value: string
}

interface PlatformPrinciple {
  description: string
  title: string
}

interface PlatformPlaygroundLaunch {
  compatibilityNote?: string
  url: string
}

interface PlatformLink {
  href: string
  label: string
}

interface PlatformSetupStep {
  description: string
  title: string
}

export interface PlatformStoreAvailability {
  badge: string
  description: string
  href?: string
  linkLabel?: string
  status: 'available' | 'pending'
  title: string
}

interface PlatformThemeGuide {
  description: string
  examples: PlatformCodeExample[]
  note: string
  verification: string[]
}

export interface PlatformGuide {
  codeExamples: PlatformCodeExample[]
  componentNote: string
  components: string[]
  eyebrow: string
  href: string
  id: DocsPlatformId
  installNote: string
  label: string
  /** Search-result description; defaults to the visible summary. */
  metaDescription?: string
  /** Search-result title without the site suffix; defaults to the visible title. */
  metaTitle?: string
  packageName: string
  playgroundCommands?: PlatformCodeExample[]
  playgroundLaunch?: PlatformPlaygroundLaunch
  playgroundNote?: string
  playgroundSource?: string
  prerequisites?: string[]
  principles: PlatformPrinciple[]
  setupSteps?: PlatformSetupStep[]
  shippingNotes?: string[]
  relatedLinks: PlatformLink[]
  shortLabel: string
  status: string
  storeAvailability?: PlatformStoreAvailability
  summary: string
  theme?: PlatformThemeGuide
  title: string
}

const lumenComposeCoordinate = `com.santi020k:lumen-compose:${releaseManifest.release.compose.version}`
const lumenComposeWearCoordinate = `com.santi020k:lumen-compose-wear:${releaseManifest.release.compose.version}`
const wearThemeExample = `import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenWearMetric
import com.santi020k.lumen.LumenWearTheme

@Composable
fun WatchSummary() {
    LumenWearTheme(theme = LumenNamedThemes.Classic) {
        LumenWearMetric(label = "Steps", value = "3200")
    }
}`
const lumenReactNativeVersion = releaseManifest.release.npm.packages['@santi020k/lumen-react-native'].version
const nativeComponentNames = (platform: 'android' | 'apple' | 'react-native'): string[] =>
  getNativeComponentsForPlatform(platform).map(component => component.name)

export const platformGuides: PlatformGuide[] = [
  {
    codeExamples: [
      {
        code: 'pnpm add @santi020k/lumen-astro',
        label: 'Astro',
        language: 'bash',
        value: 'astro'
      },
      {
        code: 'pnpm add @santi020k/lumen-react',
        label: 'React',
        language: 'bash',
        value: 'react'
      },
      {
        code: 'pnpm add @santi020k/lumen-elements',
        label: 'Elements',
        language: 'bash',
        value: 'elements'
      }
    ],
    componentNote:
      'Astro, React, Web Components, and Dioxus cover the web registry. Dioxus shares React markup and Lumen CSS while implementing interactions in Rust.',
    components: ['Astro', 'React', 'Web Components', 'Dioxus', 'Standalone CSS', 'Progressive enhancement'],
    eyebrow: 'Web platform',
    href: '/docs/web',
    id: 'web',
    installNote:
      'Choose the package that matches your application. Every web target uses the same semantic tokens and visual contract.',
    label: 'Web',
    packageName: '@santi020k/lumen-{astro,react,elements}',
    principles: [
      {
        description: 'Astro is the reference implementation for the complete catalog and behavior contract.',
        title: 'Reference surface'
      },
      {
        description: 'React primitives and hooks follow React state and composition conventions.',
        title: 'Framework-native behavior'
      },
      {
        description: 'Custom elements bring the same design language anywhere standards-based HTML runs.',
        title: 'Portable elements'
      }
    ],
    relatedLinks: [
      { href: '/docs/frameworks/astro', label: 'Astro guide' },
      { href: '/docs/frameworks/react', label: 'React guide' },
      { href: '/docs/frameworks/elements', label: 'Elements guide' },
      { href: '/docs/frameworks/dioxus', label: 'Dioxus guide' },
      { href: '/docs/whats-new/v7', label: 'Lumen 7 highlights' },
      { href: '/docs/components', label: 'Web components' }
    ],
    shortLabel: 'Web',
    status: 'Full catalog',
    summary:
      'Build accessible interfaces with Astro, React, Web Components, or Dioxus using shared styles, semantic tokens, and component contracts.',
    title: 'Lumen for the web'
  },
  {
    codeExamples: [
      {
        code: 'pnpm add @santi020k/lumen-react-native react-native-svg',
        label: 'pnpm',
        language: 'bash',
        value: 'pnpm'
      },
      {
        code: 'npm install @santi020k/lumen-react-native react-native-svg',
        label: 'npm',
        language: 'bash',
        value: 'npm'
      },
      {
        code: `# Only when importing @santi020k/lumen-react-native/datetime
pnpm add @react-native-community/datetimepicker@^9.1.0`,
        label: 'Date & time',
        language: 'bash',
        value: 'datetime'
      },
      {
        code: `import {
  LumenButton,
  LumenProvider,
  LumenSurface,
  LumenText
} from '@santi020k/lumen-react-native'

export function App() {
  return (
    <LumenProvider scheme="system">
      <LumenSurface>
        <LumenText variant="title">Welcome</LumenText>
        <LumenButton onPress={() => {}}>Continue</LumenButton>
      </LumenSurface>
    </LumenProvider>
  )
}`,
        label: 'App.tsx',
        language: 'tsx',
        value: 'app'
      },
      {
        code: `# Expo
npx expo start

# React Native Community CLI
npx react-native start`,
        label: 'Run',
        language: 'bash',
        value: 'run'
      }
    ],
    componentNote:
      'These primitives share semantic intent with Web, SwiftUI, and Compose while retaining React Native props, refs, and accessibility behavior.',
    components: nativeComponentNames('react-native'),
    eyebrow: 'React Native',
    href: '/docs/react-native',
    id: 'react-native',
    installNote: `The release manifest lists React Native adapter ${lumenReactNativeVersion}. Check npm availability before upgrading. Install its required react-native-svg peer, mount one LumenProvider near the root, and add the optional date picker only when using /datetime.`,
    label: 'React Native',
    metaDescription:
      "Build React Native apps with Lumen's native components, shared tokens, and accessible behavior, without depending on CSS, the DOM, or the web runtime.",
    metaTitle: 'React Native UI Component Library',
    packageName: '@santi020k/lumen-react-native',
    playgroundCommands: [
      {
        code: 'pnpm playground:react-native:web',
        label: 'Web',
        language: 'bash',
        value: 'web'
      },
      {
        code: `git clone https://github.com/santi020k/lumen.git
cd lumen
pnpm install
pnpm playground:react-native`,
        label: 'Local Expo',
        language: 'bash',
        value: 'expo'
      },
      {
        code: 'pnpm --filter @santi020k/lumen-playground-react-native run build:android:apk',
        label: 'APK',
        language: 'bash',
        value: 'apk'
      }
    ],
    playgroundNote:
      'Use the browser preview for the quickest public tour. Clone the repository for Expo, simulators, emulators, or physical-device validation; the local path avoids advertising an Expo Go QR code that the current public client cannot open.',
    playgroundSource: 'https://github.com/santi020k/lumen/tree/main/apps/playground-react-native',
    prerequisites: [
      'Node.js 22.12 or newer for consumer applications',
      'Node.js 22.19 or newer and pnpm for the Lumen repository playground',
      'React 19.2 and React Native 0.86.2 or newer',
      'Expo Go, Xcode, or Android Studio for a native runtime'
    ],
    principles: [
      {
        description:
          'Numeric dimensions and hexadecimal colors are generated directly from the canonical token source.',
        title: 'Native foundations'
      },
      {
        description:
          'Components use native accessibility roles, states, touch targets, and refs without a DOM runtime.',
        title: 'Native semantics'
      },
      {
        description: 'The provider follows the system color scheme or an explicit light or dark selection.',
        title: 'Theme context'
      },
      {
        description:
          'The shared foundation aligns surfaces, status colors, field focus, navigation rows, and tables with the web design while keeping native touch targets and screen-reader behavior.',
        title: 'Lumen visual language'
      }
    ],
    relatedLinks: [
      { href: '/docs/react-native/hooks', label: 'React Native hooks' },
      { href: '/docs/foundations', label: 'Shared foundations' },
      { href: '/docs/migrations/v6-to-v7', label: 'Lumen 7 migration' },
      { href: '/docs/parity', label: 'Platform coverage and limits' },
      { href: '/docs/icons#icon-catalog', label: 'Interface icon names' },
      { href: '/docs/brand-icons#brand-icon-catalog', label: 'Brand icon names' },
      { href: '#playground', label: 'Run the playground' },
      {
        href: 'https://github.com/santi020k/lumen/tree/main/packages/react-native',
        label: 'Package source'
      }
    ],
    setupSteps: [
      {
        description:
          'Run the install command from an existing Expo or React Native application. React and React Native remain peer dependencies supplied by your app; react-native-svg is installed alongside Lumen.',
        title: 'Install the native package'
      },
      {
        description:
          'Mount one LumenProvider near the application root. Use scheme="system" to follow the device appearance automatically.',
        title: 'Add the theme provider'
      },
      {
        description:
          'Start Expo or your native bundler, then open the app on web, an emulator, a simulator, or a physical device.',
        title: 'Run a native target'
      }
    ],
    shippingNotes: [
      'Run the pinned EAS CLI login and init commands once before the first remote Expo build.',
      'The preview EAS profile produces an installable Android APK.',
      'Production Android and iOS builds require store credentials and signing configured in EAS.'
    ],
    shortLabel: 'React Native',
    status: 'Native primitives',
    summary:
      'Use Lumen foundations and native primitives in React Native without depending on CSS, DOM behavior, or the web runtime.',
    theme: {
      description:
        'Choose a theme and an appearance separately. LumenProvider follows the device by default. A LumenThemeScope can inherit that scheme or pin a single screen to light or dark.',
      examples: [
        {
          code: `import { LumenProvider, LumenThemeScope } from '@santi020k/lumen-react-native'
import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'
import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'

<LumenProvider definition={santi020kTheme} scheme="system">
  <Navigation />
  <LumenThemeScope definition={paperTheme} scheme="light">
    <Article />
  </LumenThemeScope>
</LumenProvider>`,
          label: 'Named themes',
          language: 'tsx',
          value: 'named'
        },
        {
          code: `<LumenProvider scheme="system">
  <AppNavigation />
</LumenProvider>`,
          label: 'Follow system',
          language: 'tsx',
          value: 'system'
        },
        {
          code: `type Appearance = 'light' | 'dark'

const [appearance, setAppearance] = useState<Appearance>('light')

return (
  <LumenProvider scheme={appearance}>
    <AppNavigation />
  </LumenProvider>
)`,
          label: 'App preference',
          language: 'tsx',
          value: 'preference'
        }
      ],
      note: 'The default theme uses cool neutrals, graphite actions, violet emphasis and Inter. Register the bundled font through the /fonts entry before rendering on iOS; Android keeps its system fallback unless you register static weights. For the earlier palette and typography, import classicTheme from /themes/classic and pass it as definition. Components continue to consume semantic roles such as canvas, surface, ink, brand, success, warning, and danger.',
      verification: [
        'Switch the device between light and dark while the app is open.',
        'Check text and icon contrast in default, disabled, error, and loading states.',
        'Test the largest supported font scale and screen-reader labels in both schemes.'
      ]
    },
    title: 'Lumen for React Native'
  },
  {
    codeExamples: [
      {
        code: swiftPackageUrl,
        label: 'Xcode',
        language: 'bash',
        value: 'xcode'
      },
      {
        code: `// Package.swift
dependencies: [
    .package(
        url: "${swiftPackageUrl}",
        exact: "${swiftPackageVersion}"
    )
],
targets: [
    .target(
        name: "YourApp",
        dependencies: [
            .product(name: "LumenUI", package: "${swiftPackageIdentity}")
        ]
    )
]`,
        label: 'Package.swift',
        language: 'swift',
        value: 'manifest'
      },
      {
        code: `// Add only the products your app uses to the target’s dependencies.
.product(name: "LumenIcons", package: "${swiftPackageIdentity}"),
.product(name: "LumenPhone", package: "${swiftPackageIdentity}"),
.product(name: "LumenFonts", package: "${swiftPackageIdentity}"),`,
        label: 'Optional products',
        language: 'swift',
        value: 'products'
      },
      {
        code: `// Add to the widget extension target’s dependencies.
.product(name: "LumenWidgetUI", package: "${swiftPackageIdentity}")`,
        label: 'WidgetKit',
        language: 'swift',
        value: 'widget'
      },
      {
        code: `import LumenUI
import SwiftUI

@main
struct ExampleApp: App {
    var body: some Scene {
        WindowGroup {
            LumenSurface {
                VStack {
                    LumenText("Welcome", variant: .title)
                    LumenButton("Continue") { print("Continue") }
                }
            }
            .lumenTheme(.light)
        }
    }
}`,
        label: 'SwiftUI',
        language: 'swift',
        value: 'swift'
      }
    ],
    componentNote:
      'The shared native tier is complemented by SwiftUI and macOS-specific controls that preserve native navigation, focus, and window behavior.',
    components: nativeComponentNames('apple'),
    eyebrow: 'Apple platforms',
    href: '/docs/apple',
    id: 'apple',
    installNote: `LumenUI installs through Swift Package Manager. Lumen 7 uses the lumen-swift repository. Keep the original lumen repository for v6. Confirm the ${swiftPackageVersion} tag is published before pinning it. Add the repository URL, choose an exact version for reproducible builds, and attach the LumenUI product to your application target.`,
    label: 'Apple / SwiftUI',
    metaDescription:
      "Lumen's SwiftUI components share one design language across iPhone, iPad, Mac, Apple TV, and Apple Watch while keeping behavior and accessibility native.",
    metaTitle: 'SwiftUI Component Library for iOS and macOS',
    packageName: 'LumenUI',
    playgroundCommands: [
      {
        code: `git clone https://github.com/santi020k/lumen.git
cd lumen
open apps/playground-apple/LumenApplePlayground.xcodeproj`,
        label: 'iOS',
        language: 'bash',
        value: 'ios'
      },
      {
        code: `pnpm playground:apple:build
swift run --package-path apps/playground-apple LumenApplePlayground`,
        label: 'macOS',
        language: 'bash',
        value: 'macos'
      },
      {
        code: `open apps/playground-apple/LumenApplePlayground.xcodeproj
# Select LumenWatchPlayground and an Apple Watch simulator, then Run.`,
        label: 'Apple Watch',
        language: 'bash',
        value: 'watchos'
      }
    ],
    playgroundNote:
      'Open the Xcode project and choose LumenApplePlayground with an iPhone simulator or LumenWatchPlayground with an Apple Watch simulator. The Mac gallery also runs as a Swift Package executable. Simulator runs do not require signing.',
    playgroundSource: 'https://github.com/santi020k/lumen/tree/main/apps/playground-apple',
    prerequisites: [
      'macOS with Xcode 16 or newer and the SDK for the Apple platform you target',
      'An existing SwiftUI application targeting a supported Apple platform',
      'An Apple Developer account only for physical-device or TestFlight distribution'
    ],
    principles: [
      {
        description: 'The package supports iOS 16, macOS 13, tvOS 16, visionOS 1, and watchOS 9 or newer.',
        title: 'Apple platform coverage'
      },
      {
        description:
          'Controls automatically use touch-friendly mobile density and compact pointer-friendly Mac density.',
        title: 'Adaptive density'
      },
      {
        description: 'Dynamic Type, SF Symbols, environment values, VoiceOver, and native controls remain first-class.',
        title: 'SwiftUI conventions'
      },
      {
        description:
          'The shared foundation aligns cards, alerts, fields, tabs, tables, and selection rows with the web design. Cascader opens from a select-style trigger instead of showing its full panel inline.',
        title: 'Surfaces and navigation'
      }
    ],
    relatedLinks: [
      { href: '/docs/foundations', label: 'Shared foundations' },
      { href: '/docs/migrations/v6-to-v7', label: 'Lumen 7 migration' },
      { href: '/docs/parity', label: 'Platform coverage and limits' },
      { href: '/docs/wearables#apple-watch', label: 'Apple Watch setup and complete example' },
      { href: '/docs/icons#icon-catalog', label: 'Interface icon names' },
      { href: '/docs/brand-icons#brand-icon-catalog', label: 'Brand icon names' },
      { href: '#playground', label: 'Run the playground' },
      {
        href: 'https://github.com/santi020k/lumen/tree/main/packages/swift',
        label: 'Package source'
      }
    ],
    setupSteps: [
      {
        description: `In Xcode, choose File → Add Package Dependencies and paste the URL for your release. Select Exact Version and enter the version next to the URL. The examples below target Lumen ${swiftPackageVersion}.`,
        title: 'Add the Swift package'
      },
      {
        description:
          'Select the LumenUI library product and attach it to the application target that renders your SwiftUI views. Add LumenIcons for the shared icon catalog, LumenPhone for phone fields and LumenFonts for theme fonts only when the app uses them.',
        title: 'Link LumenUI to the target'
      },
      {
        description: 'Import LumenUI, wrap the root surface in lumenTheme, select a simulator, and press Run.',
        title: 'Import, theme, and run'
      }
    ],
    shippingNotes: [
      'Simulator builds do not require an Apple Developer account or signing.',
      'For a physical device or TestFlight, select your team under Signing & Capabilities.',
      'Archive the playground in Xcode only after choosing the final bundle identifier and signing team.'
    ],
    shortLabel: 'Apple',
    status: 'SwiftUI package',
    storeAvailability: {
      badge: 'Available on the App Store',
      description:
        'Download Lumen Playground for iPhone, iPad, and Mac. Explore the native SwiftUI component gallery offline, with no account required.',
      href: 'https://apps.apple.com/app/id6805250815',
      linkLabel: 'View on the App Store',
      status: 'available',
      title: 'Take the Lumen Playground with you'
    },
    summary:
      'Share a Lumen design language across iPhone, iPad, Mac, Apple TV, and Apple Watch while keeping SwiftUI behavior native.',
    theme: {
      description:
        'Apply a named theme at the root to follow the system. A nested scope can pin one reading view to light or dark. Use the root modifier when the app owns the window appearance.',
      examples: [
        {
          code: `import LumenUI

VStack {
    AppNavigation()
    ArticleView().lumenThemeScope(.paper, scheme: .light)
}
.lumenThemeScope(.santi020k)`,
          label: 'Named themes',
          language: 'swift',
          value: 'named'
        },
        {
          code: `WindowGroup {
    AppRoot()
        .lumenTheme(.light)
}`,
          label: 'Light',
          language: 'swift',
          value: 'light'
        },
        {
          code: `@AppStorage("useDarkAppearance") private var useDarkAppearance = false

var body: some Scene {
    WindowGroup {
        AppRoot()
            .lumenTheme(useDarkAppearance ? .dark : .light)
    }
}`,
          label: 'Saved preference',
          language: 'swift',
          value: 'preference'
        }
      ],
      note: 'The default theme uses cool neutrals, graphite actions and violet emphasis, in Inter once the app calls LumenFonts.register() at launch and in the system font before. Apply .lumenThemeScope(.classic) to keep the earlier warm palette and Montserrat. Use public components and semantic roles so SF Symbols, native controls, and presented views follow the same appearance.',
      verification: [
        'Preview every supported device family in light and dark appearances.',
        'Check sheets, menus, focus rings, and system controls as well as the main view.',
        'Test Dynamic Type, Increase Contrast, and VoiceOver in both themes.'
      ]
    },
    title: 'Lumen for Apple platforms'
  },
  {
    codeExamples: [
      {
        code: `// app/build.gradle.kts
dependencies {
    implementation("${lumenComposeCoordinate}")
}`,
        label: 'Install',
        language: 'kotlin',
        value: 'install'
      },
      {
        code: `// wear/build.gradle.kts
dependencies {
    implementation("${lumenComposeWearCoordinate}")
}`,
        label: 'Wear OS',
        language: 'kotlin',
        value: 'wear'
      },
      {
        code: wearThemeExample,
        label: 'Wear theme',
        language: 'kotlin',
        value: 'wear-theme'
      },
      {
        code: `import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenTheme

@Composable
fun WelcomeScreen(onContinue: () -> Unit) {
    LumenTheme {
        LumenSurface {
            Column {
                LumenText("Welcome", variant = LumenTextVariant.Title)
                LumenButton(onClick = onContinue) { LumenText("Continue") }
            }
        }
    }
}`,
        label: 'Compose',
        language: 'kotlin',
        value: 'compose'
      }
    ],
    componentNote:
      'Compose implements the shared native tier using Kotlin and Material 3 conventions. Watch-only primitives ship separately so phone and tablet applications do not acquire Wear dependencies.',
    components: nativeComponentNames('android'),
    eyebrow: 'Android platform',
    href: '/docs/android',
    id: 'android',
    installNote: `The release manifest lists ${lumenComposeCoordinate}. Confirm Maven Central availability before upgrading. Add ${lumenComposeWearCoordinate} only to a Wear OS module, then wrap content in the appropriate Lumen theme.`,
    label: 'Android / Compose',
    metaDescription:
      "Build Android apps with Lumen's Jetpack Compose components on Material 3, sharing Lumen foundations while keeping Android interaction and accessibility.",
    metaTitle: 'Jetpack Compose Component Library for Android',
    packageName: 'com.santi020k:lumen-compose',
    playgroundCommands: [
      {
        code: `git clone https://github.com/santi020k/lumen.git
cd lumen
pnpm playground:android:build`,
        label: 'Build APK',
        language: 'bash',
        value: 'apk'
      },
      {
        code: 'open apps/playground-android',
        label: 'Android Studio',
        language: 'bash',
        value: 'studio'
      },
      {
        code: `pnpm playground:android:build
adb devices
# Replace WEAR_DEVICE_ID with the Wear emulator serial from adb devices.
adb -s WEAR_DEVICE_ID install -r apps/playground-android/wear/build/outputs/apk/debug/wear-debug.apk`,
        label: 'Wear OS',
        language: 'bash',
        value: 'wear'
      }
    ],
    playgroundNote:
      'Open the Android playground directory in Android Studio, let Gradle sync, select an emulator or connected device, and press Run. The command-line build writes a directly installable debug APK under the app build directory.',
    playgroundSource: 'https://github.com/santi020k/lumen/tree/main/apps/playground-android',
    prerequisites: [
      'Android Studio with JDK 21 or newer',
      'Android SDK 37.1 and an emulator or USB-debuggable device',
      'For Wear OS, use a separate watch application module with minSdk 30 and a Wear emulator or watch',
      'Maven Central enabled in the application repositories'
    ],
    principles: [
      {
        description: 'Generated colors, dimensions, typography, motion, and elevation map into Compose-native values.',
        title: 'Generated foundations'
      },
      {
        description:
          'LumenTheme maps the shared semantic palette into Material 3 while exposing the full token object.',
        title: 'Material 3 integration'
      },
      {
        description: 'Components preserve native focus, state, input, and TalkBack semantics.',
        title: 'Android accessibility'
      },
      {
        description:
          'The shared foundation aligns surfaces, status fills, tabs, tables, and selection rows with the web design. Fields show their label above the field like the web, and Cascader opens from a select-style trigger.',
        title: 'Surfaces and navigation'
      }
    ],
    relatedLinks: [
      { href: '/docs/foundations', label: 'Shared foundations' },
      { href: '/docs/migrations/v6-to-v7', label: 'Lumen 7 migration' },
      { href: '/docs/parity', label: 'Platform coverage and limits' },
      { href: '/docs/wearables#wear-os', label: 'Wear OS setup and complete example' },
      { href: '/docs/icons#icon-catalog', label: 'Interface icon names' },
      { href: '/docs/brand-icons#brand-icon-catalog', label: 'Brand icon names' },
      { href: '#playground', label: 'Run the playground' },
      {
        href: 'https://github.com/santi020k/lumen/tree/main/packages/compose',
        label: 'Module source'
      }
    ],
    setupSteps: [
      {
        description: `Enable mavenCentral() in dependencyResolutionManagement.repositories in settings.gradle.kts. For v7, add implementation("${lumenComposeCoordinate}") to the application module’s dependencies after publication.`,
        title: 'Install from Maven Central'
      },
      {
        description: `For a watch target, add implementation("${lumenComposeWearCoordinate}") to the Wear module. Keep it out of phone and tablet modules that do not render Wear UI.`,
        title: 'Add the Wear artifact when needed'
      },
      {
        description:
          'Use LumenTheme for phone/tablet content. LumenWearTheme defaults to dark and applies the shared LumenThemeScope, including androidx.compose.material3 colors, typography, and shapes. Pass theme for a named appearance or darkTheme for a light/dark choice. Separate androidx.wear.compose Material providers remain application-owned.',
        title: 'Add the theme provider'
      },
      {
        description: 'Sync Gradle, then run an emulator, a connected Android device, or build a debug APK.',
        title: 'Sync and run'
      }
    ],
    shippingNotes: [
      'Debug APKs can be installed directly and do not require Play Console credentials.',
      'Google Play distribution requires a signed Android App Bundle and a Play Console application.',
      'Configure the release keystore outside source control before creating the production bundle.'
    ],
    shortLabel: 'Android',
    status: 'Compose module',
    storeAvailability: {
      badge: 'Available on Google Play',
      description:
        'Download Lumen Playground for Android phones and tablets. Explore the native Jetpack Compose component gallery offline, with no account required.',
      href: 'https://play.google.com/store/apps/details?id=com.santi020k.lumen.playground.compose',
      linkLabel: 'View on Google Play',
      status: 'available',
      title: 'Take the Lumen Playground with you'
    },
    summary:
      'Use the shared Lumen foundations through Jetpack Compose and Material 3 while preserving Android interaction and accessibility conventions.',
    theme: {
      description:
        'For phone and tablet apps, a named theme at the root follows the device and a nested scope inherits or pins its scheme. LumenWearTheme defaults to dark, accepts a named theme, and applies the same Lumen and Compose Material 3 foundation. Your app owns separate Wear Material providers.',
      examples: [
        {
          code: wearThemeExample,
          label: 'Wear OS',
          language: 'kotlin',
          value: 'wear'
        },
        {
          code: `import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemeScope

LumenThemeScope(theme = LumenNamedThemes.Santi020k) {
    AppNavigation()
    LumenThemeScope(theme = LumenNamedThemes.Paper, darkTheme = false) {
        Article()
    }
}`,
          label: 'Named themes',
          language: 'kotlin',
          value: 'named'
        },
        {
          code: `LumenTheme {
    AppNavigation()
}`,
          label: 'Follow system',
          language: 'kotlin',
          value: 'system'
        },
        {
          code: `var useDarkTheme by rememberSaveable { mutableStateOf(false) }

LumenTheme(darkTheme = useDarkTheme) {
    AppNavigation()
}`,
          label: 'App preference',
          language: 'kotlin',
          value: 'preference'
        }
      ],
      note: 'The default theme uses cool neutrals, graphite actions and violet emphasis. Since Lumen 7, themes draw the system font; add lumen-compose-fonts and call withBundledFont() to draw Inter or the family a named theme sets, on Android 8.0 or later. Explicit typography keeps its font families. Use LumenNamedThemes.Classic for the earlier palette and Montserrat. LumenTheme and LumenWearTheme apply LocalLumenTheme and androidx.compose.material3.MaterialTheme through the shared scope. Wear defaults to dark; explicit values take precedence over its named palette.',
      verification: [
        'Change the emulator or device appearance while the app is running.',
        'Check system bars, dialogs, fields, and disabled or error states in both schemes.',
        'Test large font sizes, high-contrast settings, and TalkBack descriptions.'
      ]
    },
    title: 'Lumen for Android'
  },
  {
    codeExamples: [
      {
        code: 'pnpm add @santi020k/lumen-tokens',
        label: 'Install tokens',
        language: 'bash',
        value: 'tokens'
      }
    ],
    componentNote:
      'Foundations define shared roles and expectations. Each adapter remains responsible for native rendering, interaction, focus, and navigation.',
    components: [
      'Color',
      'Spacing',
      'Radius',
      'Typography',
      'Motion',
      'Elevation',
      'Control metrics',
      'Color mixing',
      'Light theme',
      'Dark theme'
    ],
    eyebrow: 'Shared design language',
    href: '/docs/foundations',
    id: 'foundations',
    installNote:
      'Most applications should consume tokens through their platform package. Use the platform-neutral token package for tooling and custom adapters.',
    label: 'Foundations',
    metaDescription:
      'Learn the semantic design tokens for color, spacing, type, and motion, and the shared contracts behind Lumen on web, React Native, SwiftUI, and Compose.',
    metaTitle: 'Design Tokens & Cross-Platform UI Foundations',
    packageName: '@santi020k/lumen-tokens',
    principles: [
      {
        description: 'tokens/lumen.tokens.json is the canonical platform-neutral source for every generated adapter.',
        title: 'One token source'
      },
      {
        description:
          'Semantic purpose, variants, states, content rules, and accessibility expectations form the shared contract.',
        title: 'Shared intent'
      },
      {
        description:
          'Rendering, gestures, navigation, focus systems, and platform conventions stay inside each adapter.',
        title: 'Native implementation'
      },
      {
        description:
          'The default theme combines cool neutrals, graphite primary actions, violet emphasis, Inter and 6/10/12px corners. Classic keeps the previous warm palette and Montserrat as an explicit named theme.',
        title: 'A new default, with Classic available'
      },
      {
        description:
          'The token entry @santi020k/lumen-core/tokens exports lumenShadows, lumenControlHeights, lumenControlMetrics and lumenColorMix for shared native depth, sizing, focus, disabled states and color mixing.',
        title: 'Surface and control foundations'
      }
    ],
    relatedLinks: [
      { href: '/docs/web', label: 'Web documentation' },
      { href: '/docs/react-native', label: 'React Native documentation' },
      { href: '/docs/apple', label: 'Apple documentation' },
      { href: '/docs/android', label: 'Android documentation' },
      { href: '/docs/web/themes', label: 'Default and Classic themes' },
      { href: '/docs/migrations/v6-to-v7', label: 'Lumen 7 migration' },
      { href: '/docs/parity', label: 'Platform coverage and limits' }
    ],
    shortLabel: 'Foundations',
    status: 'Canonical tokens',
    summary:
      'Understand the semantic tokens and cross-platform contracts that keep every Lumen implementation recognizably part of one system.',
    title: 'Shared foundations'
  }
]

export const productPlatformGuides = platformGuides.filter(guide => guide.id !== 'foundations')

export const getPlatformGuide = (id: DocsPlatformId): PlatformGuide => {
  const guide = platformGuides.find(candidate => candidate.id === id)

  if (!guide) throw new Error(`Unknown documentation platform: ${id}`)

  return guide
}

const docsPlatformPrefixes: readonly (readonly [string, DocsPlatformId])[] = [
  ['/docs/react-native', 'react-native'],
  ['/docs/apple', 'apple'],
  ['/docs/android', 'android'],
  ['/docs/foundations', 'foundations'],
  ['/docs/fonts', 'foundations'],
  ['/docs/web', 'web'],
  ['/docs/components', 'web'],
  ['/docs/frameworks', 'web'],
  ['/docs/forms', 'web'],
  ['/docs/icons', 'web'],
  ['/docs/brand-icons', 'web'],
  ['/docs/theme-playground', 'web'],
  ['/docs/dots', 'web'],
  ['/docs/palettes', 'web'],
  ['/docs/theme-packs', 'web'],
  ['/docs/studio-media-workspaces', 'web'],
  ['/docs/motion-playground', 'web'],
  ['/docs/visual-playground', 'web']
]

export const getDocsPlatform = (pathname: string): DocsPlatformId | undefined =>
  docsPlatformPrefixes.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1]
