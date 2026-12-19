import Foundation
import LumenIcons
import LumenUI
import SwiftUI

enum PlaygroundCatalogSection: String {
    case appUI = "app-ui"
    case wearables
}

enum PlaygroundWearableComponent: String, CaseIterable, Identifiable {
    case action
    case progress
    case status
    case metric
    case listRow
    case actionRow
    case toggle
    case valueStepper

    var id: String { rawValue }

    var title: String {
        switch self {
        case .action: "Wearable action"
        case .progress: "Wearable progress"
        case .status: "Wearable status"
        case .metric: "Wearable metric"
        case .listRow: "Wearable list row"
        case .actionRow: "Wearable action row"
        case .toggle: "Wearable toggle"
        case .valueStepper: "Wearable value stepper"
        }
    }

    var summary: LocalizedStringKey {
        switch self {
        case .action: "One clear action with immediate feedback."
        case .progress: "Progress that keeps its value readable."
        case .status: "A short message with a meaningful status."
        case .metric: "A value and its unit, readable at a glance."
        case .listRow: "A compact label with supporting detail."
        case .actionRow: "Related actions that adapt to available space."
        case .toggle: "A clearly labeled, controlled preference."
        case .valueStepper: "A bounded value with accessible adjustments."
        }
    }
}

/// The catalog owns this state so switching sections and examples preserves local drafts.
struct PlaygroundWearablePreviewState {
    var search = ""
    var component: PlaygroundWearableComponent?
    var sessionStarted = false
    var progress = 40.0
    var needsAttention = false
    var focusMinutes = 25
    var sessionPaused = false
    var remindersEnabled = true
    var duration = 25
}

/// App components demonstrate wearable layouts without claiming to emulate watchOS controls.
struct PlaygroundWearablesView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @Binding var state: PlaygroundWearablePreviewState
    let columns: Int

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xl) {
            if let component = state.component {
                LumenButton("Back to wearables", intent: .quiet, size: .sm) {
                    state.component = nil
                }
                PlaygroundPageHeading(LocalizedStringKey(component.title), subtitle: component.summary)
                preview(component)
            } else {
                PlaygroundPageHeading(
                    "Wearables",
                    subtitle: "Explore watch-sized layouts and interactive states on this device."
                )
                LumenText(
                    "These app previews do not emulate watchOS. Crown input and watch accessibility are available in the local Apple Watch playground.",
                    variant: .caption,
                    tone: .soft
                )
                .fixedSize(horizontal: false, vertical: true)
                LumenSearchField("Search wearable previews", text: $state.search)
                directory
            }
        }
    }

    private var visibleComponents: [PlaygroundWearableComponent] {
        let query = state.search.trimmingCharacters(in: .whitespacesAndNewlines)
        return PlaygroundWearableComponent.allCases.filter {
            query.isEmpty || $0.title.localizedCaseInsensitiveContains(query)
        }
    }

    @ViewBuilder
    private var directory: some View {
        if visibleComponents.isEmpty {
            LumenEmptyState(
                "No matching wearable preview",
                icon: .searchX,
                description: "Try action, progress, toggle, or reset the search."
            ) {
                LumenButton("Reset wearable search", intent: .secondary) { state.search = "" }
            }
            .frame(maxWidth: .infinity)
        } else {
            LumenText("\(visibleComponents.count) previews", variant: .label)
            LazyVGrid(
                columns: Array(repeating: GridItem(.flexible(minimum: 0), spacing: LumenSpacing.md), count: columns),
                alignment: .leading,
                spacing: LumenSpacing.md
            ) {
                ForEach(visibleComponents) { component in
                    LumenCard(padding: .none, radius: .lg, action: { state.component = component }) {
                        LumenListRow {
                            LumenIcon(name: .watch, size: .sm, color: theme.colors.inkMuted)
                        } content: {
                            LumenText(.verbatim(component.title), variant: .label)
                                .fixedSize(horizontal: false, vertical: true)
                        } trailing: {
                            LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
                        }
                    }
                    .accessibilityLabel(Text(verbatim: component.title))
                    .accessibilityHint("Opens a watch-sized app preview")
                    .accessibilityIdentifier("wearable-entry-" + component.rawValue)
                }
            }
        }
    }

    private func preview(_ component: PlaygroundWearableComponent) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenBadge("App preview", tone: .neutral)
            LumenSurface(tone: .muted, padding: .lg, radius: .lg) {
                LumenCard(padding: .lg, radius: .lg) {
                    VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                        previewContent(component)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                // The preview grows for accessibility text instead of clipping to watch dimensions.
                .frame(maxWidth: dynamicTypeSize.isAccessibilitySize ? .infinity : 280)
                .frame(maxWidth: .infinity)
            }
            LumenText(
                "Uses the current app theme. Preview changes stay in this playground session.",
                variant: .caption,
                tone: .muted
            )
            .fixedSize(horizontal: false, vertical: true)
        }
    }

    @ViewBuilder
    private func previewContent(_ component: PlaygroundWearableComponent) -> some View {
        switch component {
        case .action:
            LumenText("Focus session", variant: .label)
            LumenButton(state.sessionStarted ? "Pause session" : "Start session") {
                state.sessionStarted.toggle()
            }
            LumenText(state.sessionStarted ? "Session running" : "Session paused", variant: .caption, tone: .soft)
        case .progress:
            LumenGauge("Session progress", value: state.progress, valueLabel: "\(Int(state.progress))%", tone: .success)
                .frame(maxWidth: .infinity)
            LumenButton("Advance progress", intent: .secondary) {
                state.progress = min(100, state.progress + 20)
            }
            .disabled(state.progress >= 100)
            LumenButton("Reset progress", intent: .quiet) { state.progress = 0 }
        case .status:
            LumenBadge(state.needsAttention ? "Needs attention" : "Ready", tone: state.needsAttention ? .warning : .success)
            LumenText(state.needsAttention ? "Review your session." : "Your next session is ready.", tone: .soft)
            LumenButton("Change status", intent: .secondary) { state.needsAttention.toggle() }
        case .metric:
            LumenStat("Focus", value: String(state.focusMinutes), detail: "minutes today", icon: .timer)
            LumenButton("Add a minute", intent: .secondary) { state.focusMinutes += 1 }
        case .listRow:
            LumenListRow {
                LumenIcon(name: .timer, size: .sm)
            } content: {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenText("Focus session", variant: .label)
                    LumenText("25 minutes", variant: .caption, tone: .soft)
                }
            } trailing: {
                LumenBadge("Ready", tone: .success)
            }
        case .actionRow:
            LumenText(state.sessionPaused ? "Session paused" : "Session running", variant: .label)
            LumenButtonGroup {
                LumenButton(state.sessionPaused ? "Resume" : "Pause") { state.sessionPaused.toggle() }
                LumenButton("Reset", intent: .secondary) { state.sessionPaused = false }
            }
        case .toggle:
            LumenToggle("Session reminders", isOn: $state.remindersEnabled)
            LumenText(state.remindersEnabled ? "Reminders enabled" : "Reminders disabled", variant: .caption, tone: .soft)
        case .valueStepper:
            LumenText("Session duration", variant: .label)
            LumenText("\(state.duration) minutes", variant: .title)
                .accessibilityIdentifier("wearable-duration")
            LumenButtonGroup {
                LumenIconButton(name: .minus, label: "Decrease duration") { state.duration = max(5, state.duration - 5) }
                    .disabled(state.duration <= 5)
                LumenIconButton(name: .plus, label: "Increase duration") { state.duration = min(60, state.duration + 5) }
                    .disabled(state.duration >= 60)
            }
            LumenText("5–60 minutes, in steps of 5", variant: .caption, tone: .muted)
        }
    }
}
