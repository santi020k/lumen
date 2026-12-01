import type { LumenCreateConfig } from './create.js'
import type { LumenRegistryFile } from './registry-types.js'

export interface LumenStarterRelease {
  npm: Readonly<Record<string, string>>
  swiftVersion: string
  composeVersion: string
}

// The supported Expo tuple follows pnpm-workspace.yaml's Expo catalog.
export const lumenStarterToolchains = {
  expo: '58.1.0',
  react: '19.3.0',
  reactNative: '0.88.1',
  svg: '15.16.0',
  safeArea: '~5.11.1',
  typescript: '~6.0.3',
  reactTypes: '19.3.3',
  reactDomTypes: '19.3.0',
  astro: '^7.4.13',
  vite: '^8.4.0'
} as const

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`

const nativeTheme = (config: LumenCreateConfig): { imports: string; props: string } => {
  const { theme, scheme } = config

  if (theme === 'paper' || theme === 'field' || theme === 'santi020k') {
    return {
      imports: `import { ${theme}Theme } from '@santi020k/lumen-react-native/themes/${theme}'\n`,
      props: `scheme="${scheme}" definition={${theme}Theme}`
    }
  }

  const preset = theme === 'studio' || theme === 'glass' ? ` preset="${theme}"` : ''

  return { imports: '', props: `scheme="${scheme}"${preset}` }
}

const expoFiles = (config: LumenCreateConfig, release: LumenStarterRelease): LumenRegistryFile[] => {
  const theme = nativeTheme(config)

  return [
    {
      path: 'package.json',
      source: json({
        name: 'my-lumen-app',
        version: '0.0.0',
        private: true,
        main: 'index.ts',
        scripts: { dev: 'expo start', ios: 'expo run:ios', android: 'expo run:android', typecheck: 'tsc --noEmit' },
        dependencies: {
          '@santi020k/lumen-react-native': release.npm['@santi020k/lumen-react-native'],
          expo: lumenStarterToolchains.expo,
          react: lumenStarterToolchains.react,
          'react-native': lumenStarterToolchains.reactNative,
          'react-native-svg': lumenStarterToolchains.svg,
          'react-native-safe-area-context': lumenStarterToolchains.safeArea
        },
        devDependencies: {
          '@types/react': lumenStarterToolchains.reactTypes,
          typescript: lumenStarterToolchains.typescript
        }
      })
    },
    {
      path: 'app.json',
      source: json({
        expo: { name: 'My Lumen App', slug: 'my-lumen-app', version: '1.0.0', userInterfaceStyle: 'automatic' }
      })
    },
    {
      path: 'tsconfig.json',
      source: json({ extends: 'expo/tsconfig.base', compilerOptions: { strict: true, noEmit: true } })
    },
    {
      path: 'index.ts',
      source: "import { registerRootComponent } from 'expo'\nimport App from './App'\n\nregisterRootComponent(App)\n"
    },
    {
      path: 'App.tsx',
      source: `import { useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { LumenButton, LumenProvider, LumenSurface, LumenText } from '@santi020k/lumen-react-native'
${theme.imports}
export default function App() {
  const [count, setCount] = useState(0)

  return (
    <SafeAreaProvider>
      <LumenProvider ${theme.props}>
        <LumenSurface style={{ flex: 1 }}>
          <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
            <LumenText variant="title">Your next idea starts here.</LumenText>
            <LumenText accessibilityLiveRegion="polite">{count} steps taken</LumenText>
            <LumenButton onPress={() => setCount(value => value + 1)}>Take a step</LumenButton>
          </SafeAreaView>
        </LumenSurface>
      </LumenProvider>
    </SafeAreaProvider>
  )
}
`
    }
  ]
}

const swiftFiles = (config: LumenCreateConfig, release: LumenStarterRelease): LumenRegistryFile[] => {
  const { theme, scheme } = config
  const preset = theme === 'studio' || theme === 'glass' ? theme : 'default'

  const modifier =
    theme === 'paper' || theme === 'field' || theme === 'santi020k'
      ? `.lumenThemeScope(.${theme}, scheme: .${scheme})`
      : `.lumenTheme(LumenTheme(preset: .${preset}, scheme: .${scheme}))`

  return [
    {
      path: 'Package.swift',
      source: `// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "LumenStarter",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "LumenStarter", targets: ["LumenStarter"])],
    dependencies: [.package(url: "https://github.com/santi020k/lumen", exact: "${release.swiftVersion}")],
    targets: [.target(name: "LumenStarter", dependencies: [.product(name: "LumenUI", package: "lumen")])]
)
`
    },
    {
      path: 'Sources/LumenStarter/StarterView.swift',
      source: `import SwiftUI
import LumenUI

public struct StarterView: View {
    @State private var count = 0

    public init() {}

    public var body: some View {
        LumenSurface {
            VStack(alignment: .leading, spacing: 16) {
                LumenText("Your next idea starts here.", variant: .title)
                LumenText("\\(count) steps taken")
                LumenButton("Take a step", action: { count += 1 })
            }
            .padding()
        }
        ${modifier}
    }
}
`
    }
  ]
}

const composeFiles = (config: LumenCreateConfig, release: LumenStarterRelease): LumenRegistryFile[] => {
  const { theme, scheme } = config
  const named = new Map([
    ['paper', 'Paper'],
    ['field', 'Field'],
    ['santi020k', 'Santi020k']
  ]).get(theme)
  const preset =
    new Map([
      ['studio', 'Studio'],
      ['glass', 'Glass']
    ]).get(theme) ?? 'Default'

  const wrapper = named
    ? `LumenThemeScope(LumenNamedThemes.${named}, darkTheme = ${scheme === 'dark'})`
    : `LumenTheme(darkTheme = ${scheme === 'dark'}, preset = LumenThemePreset.${preset})`

  return [
    {
      path: 'LumenStarter.kt',
      source: `package com.example.lumen.starter

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
${named ? 'import com.santi020k.lumen.LumenNamedThemes\nimport com.santi020k.lumen.LumenThemeScope' : 'import com.santi020k.lumen.LumenTheme\nimport com.santi020k.lumen.LumenThemePreset'}

@Composable
fun LumenStarter() {
    var count by remember { mutableIntStateOf(0) }
    ${wrapper} {
        LumenSurface {
            Column(modifier = Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                LumenText("Your next idea starts here.", variant = LumenTextVariant.Title)
                LumenText("$count steps taken")
                LumenButton(onClick = { count += 1 }) { LumenText("Take a step") }
            }
        }
    }
}
`
    },
    {
      path: 'lumen-dependency.gradle.kts',
      source: `// Add this dependency to the existing Compose application's dependencies block.
dependencies {
    implementation("com.santi020k:lumen-compose:${release.composeVersion}")
}
// Keep mavenCentral() in the application's dependencyResolutionManagement repositories.
`
    }
  ]
}

export const createNativeStarterFiles = (
  config: LumenCreateConfig,
  release: LumenStarterRelease
): LumenRegistryFile[] => {
  if (config.framework === 'react-native') return expoFiles(config, release)

  if (config.framework === 'swiftui') return swiftFiles(config, release)

  if (config.framework === 'compose') return composeFiles(config, release)

  throw new Error('A native starter requires React Native, SwiftUI, or Compose.')
}
