import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

import { swiftPackageIdentity, swiftPackageUrl, swiftPackageVersion } from './swift-package'

interface WearableCodeExample {
  code: string
  label: string
  language: 'bash' | 'kotlin' | 'swift'
  value: string
}

export const wearableReleaseNote =
  'These examples use Lumen 7, including the separate icon products. Confirm the matching Swift tag and Maven Central artifacts are published before pinning them. The source playgrounds can run from this checkout without a published package.'

export const wearableComponentLinks = [
  { name: 'Action', slug: 'wearable-action', summary: 'One essential action with a concise accessible name.' },
  { name: 'Progress', slug: 'wearable-progress', summary: 'Clamped progress around readable center content.' },
  { name: 'Status', slug: 'wearable-status', summary: 'Short semantic feedback that keeps meaning in text.' },
  { name: 'Metric', slug: 'wearable-metric', summary: 'A label, formatted value, and optional supporting detail.' },
  {
    name: 'List row',
    slug: 'wearable-list-row',
    summary: 'Flexible content inside an application-owned scrolling container.'
  },
  {
    name: 'Action row',
    slug: 'wearable-action-row',
    summary: 'A compact text action with optional supporting detail.'
  },
  { name: 'Toggle', slug: 'wearable-toggle', summary: 'A controlled boolean setting with a named touch target.' },
  {
    name: 'Value stepper',
    slug: 'wearable-value-stepper',
    summary: 'A bounded integer adjustment with accessible controls.'
  }
].map(component => ({
  ...component,
  androidHref: `/docs/android/components/${component.slug}`,
  appleHref: `/docs/apple/components/${component.slug}`
}))

export const wearableSetupExamples: WearableCodeExample[] = [
  {
    code: `// Package.swift: dependency and product for your existing watch target.
.package(
    url: "${swiftPackageUrl}",
    exact: "${swiftPackageVersion}"
)

// In that target's dependencies. Add LumenIcons for the catalog icons the screen below uses.
.product(name: "LumenUI", package: "${swiftPackageIdentity}"),
.product(name: "LumenIcons", package: "${swiftPackageIdentity}")`,
    label: 'Swift Package Manager',
    language: 'swift',
    value: 'swift'
  },
  {
    code: `// wear/build.gradle.kts: inside an existing Compose-enabled Wear app.
android {
    defaultConfig {
        minSdk = 30
    }
}

dependencies {
    implementation("com.santi020k:lumen-compose-wear:${releaseManifest.release.compose.version}")
    // Catalog icons such as LumenIcons.Plus.
    implementation("com.santi020k:lumen-compose-icons:${releaseManifest.release.compose.version}")
    // Keep the application's Activity Compose dependency and Compose BOM.
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.runtime:runtime-saveable")
    implementation("androidx.compose.ui:ui")
}`,
    label: 'Wear OS module',
    language: 'kotlin',
    value: 'kotlin'
  }
]

export const wearableScreenExamples: WearableCodeExample[] = [
  {
    code: String.raw`import LumenIcons
import LumenUI
import SwiftUI

@main
struct RoundsWatchApp: App {
    var body: some Scene {
        WindowGroup {
            RoundsScreen()
                .lumenTheme(.dark)
        }
    }
}

private struct RoundsScreen: View {
    @State private var rounds = 0
    private let goal = 5

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                LumenWatchStatus(
                    rounds == goal ? "Goal reached" : "Ready",
                    tone: rounds == goal ? .success : .neutral
                )
                LumenWatchProgressRing(value: Double(rounds), maximum: Double(goal)) {
                    LumenWatchActionButton(
                        rounds == goal ? "Reset rounds" : "Complete a round",
                        dimension: 88,
                        action: { rounds = rounds == goal ? 0 : rounds + 1 }
                    ) {
                        LumenIcon(name: .plus, size: .lg)
                    }
                }
                .frame(width: 112, height: 112)
                LumenWatchMetric("Completed", value: "\(rounds) / \(goal)")
                LumenWatchListRow {
                    LumenText("Tap after each round", variant: .caption)
                }
            }
            .frame(maxWidth: .infinity)
            .padding(LumenSpacing.sm)
        }
    }
}`,
    label: 'Apple Watch',
    language: 'swift',
    value: 'swift'
  },
  {
    code: `package com.example.rounds

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenWearActionButton
import com.santi020k.lumen.LumenWearListRow
import com.santi020k.lumen.LumenWearMetric
import com.santi020k.lumen.LumenWearProgressRing
import com.santi020k.lumen.LumenWearStatus
import com.santi020k.lumen.LumenWearTheme
import com.santi020k.lumen.LumenWearTone

class RoundsActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            LumenWearTheme {
                var rounds by rememberSaveable { mutableIntStateOf(0) }
                val goal = 5
                val colors = LocalLumenTheme.current.colors

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(colors.canvas)
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp, vertical = 20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    LumenWearStatus(
                        text = if (rounds == goal) "Goal reached" else "Ready",
                        tone = if (rounds == goal) LumenWearTone.Success else LumenWearTone.Neutral
                    )
                    LumenWearProgressRing(
                        value = rounds.toFloat(),
                        maximum = goal.toFloat(),
                        modifier = Modifier.size(112.dp)
                    ) {
                        LumenWearActionButton(
                            accessibilityLabel = if (rounds == goal) "Reset rounds" else "Complete a round",
                            onClick = { rounds = if (rounds == goal) 0 else rounds + 1 },
                            dimension = 88.dp
                        ) {
                            LumenIcon(
                                LumenIcons.Plus,
                                contentDescription = null,
                                size = LumenIconSize.Lg
                            )
                        }
                    }
                    LumenWearMetric(label = "Completed", value = "$rounds / $goal")
                    LumenWearListRow {
                        LumenText("Tap after each round", variant = LumenTextVariant.Caption)
                    }
                }
            }
        }
    }
}`,
    label: 'Wear OS',
    language: 'kotlin',
    value: 'kotlin'
  }
]

export const wearableSettingsExamples: WearableCodeExample[] = [
  {
    code: String.raw`import LumenUI
import SwiftUI

@main
struct WatchSettingsApp: App {
    var body: some Scene {
        WindowGroup {
            WatchSettingsScreen()
                .lumenTheme(.dark)
        }
    }
}

private struct WatchSettingsScreen: View {
    @State private var reminders = true
    @State private var goal = 5

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                LumenWatchToggle(
                    "Reminders",
                    isOn: $reminders,
                    detail: "Before each session"
                )
                LumenWatchValueStepper(
                    "Round goal",
                    value: $goal,
                    minimum: 1,
                    maximum: 20,
                    step: 1,
                    formatValue: { $0 == 1 ? "1 round" : "\($0) rounds" }
                )
                LumenWatchActionRow(
                    "Reset settings",
                    detail: "Restore demo defaults",
                    enabled: !reminders || goal != 5,
                    action: {
                        reminders = true
                        goal = 5
                    }
                )
            }
            .padding(LumenSpacing.sm)
        }
    }
}`,
    label: 'Apple Watch',
    language: 'swift',
    value: 'swift'
  },
  {
    code: `package com.example.rounds

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenWearActionRow
import com.santi020k.lumen.LumenWearTheme
import com.santi020k.lumen.LumenWearToggle
import com.santi020k.lumen.LumenWearValueStepper

class WatchSettingsActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            LumenWearTheme {
                var reminders by rememberSaveable { mutableStateOf(true) }
                var goal by rememberSaveable { mutableIntStateOf(5) }
                val colors = LocalLumenTheme.current.colors

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(colors.canvas)
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp, vertical = 20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    LumenWearToggle(
                        label = "Reminders",
                        checked = reminders,
                        onCheckedChange = { reminders = it },
                        detail = "Before each session"
                    )
                    LumenWearValueStepper(
                        label = "Round goal",
                        value = goal,
                        onValueChange = { goal = it },
                        valueRange = 1..20,
                        step = 1,
                        formatValue = { if (it == 1) "1 round" else "$it rounds" }
                    )
                    LumenWearActionRow(
                        label = "Reset settings",
                        onClick = {
                            reminders = true
                            goal = 5
                        },
                        detail = "Restore demo defaults",
                        enabled = !reminders || goal != 5
                    )
                }
            }
        }
    }
}`,
    label: 'Wear OS',
    language: 'kotlin',
    value: 'kotlin'
  }
]

export const wearablePlaygroundExamples: WearableCodeExample[] = [
  {
    code: `# From the repository root, open the existing Xcode project.
open apps/playground-apple/LumenApplePlayground.xcodeproj

# Or capture all eight examples in an available watch simulator.
apps/playground-apple/scripts/capture-watch-component-screenshots.sh`,
    label: 'watchOS source gallery',
    language: 'bash',
    value: 'watchos'
  },
  {
    code: `# From the repository root, with a Wear emulator or device connected.
./packages/compose/gradlew -p apps/playground-android :wear:installDebug
adb shell am start \\
  -n com.santi020k.lumen.playground.wear/.WearMainActivity \\
  --es component "Action button"`,
    label: 'Wear OS source gallery',
    language: 'bash',
    value: 'wear'
  }
]
