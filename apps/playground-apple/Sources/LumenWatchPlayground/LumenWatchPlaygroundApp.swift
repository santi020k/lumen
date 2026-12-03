import LumenUI
import SwiftUI

@main
struct LumenWatchPlaygroundApp: App {
    private let component: String

    init() {
        let arguments = ProcessInfo.processInfo.arguments
        if let index = arguments.firstIndex(of: "--component"),
           arguments.indices.contains(index + 1) {
            component = arguments[index + 1]
        } else {
            component = "Wearable action"
        }
    }

    var body: some Scene {
        WindowGroup {
            WatchComponentView(component: component)
        }
    }
}

private struct WatchComponentView: View {
    let component: String
    private let showsGalleryHeading = !ProcessInfo.processInfo.arguments.contains("--controls-only")

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                if showsGalleryHeading {
                    Text("Lumen")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Text(component)
                        .font(.headline)
                        .multilineTextAlignment(.center)
                }

                componentPreview
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, LumenSpacing.sm)
        }
        .lumenTheme(.dark)
    }

    @ViewBuilder
    private var componentPreview: some View {
        switch component {
        case "Wearable action":
            LumenWatchActionButton("Start timer", tone: .brand, dimension: 92, action: {}) {
                LumenIcon(name: .play, size: .lg)
            }
        case "Wearable progress":
            LumenWatchProgressRing(value: 42, maximum: 60, tone: .accent) {
                VStack(spacing: 0) {
                    Text("42")
                        .font(.title2.bold())
                    Text("minutes")
                        .font(.caption2)
                }
            }
            .frame(width: 112, height: 112)
        case "Wearable status":
            LumenWatchStatus("Phone unavailable", systemName: "iphone.slash", tone: .warning)
        case "Wearable metric":
            LumenWatchMetric("Duration", value: "42:08", detail: "Personal best", tone: .brand)
        case "Wearable list row":
            LumenWatchListRow {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Morning run")
                        .font(.caption.weight(.semibold))
                    Text("42 minutes")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        case "Wearable action row", "Wearable toggle", "Wearable value stepper":
            WatchControlsPreview(component: component)
        default:
            Text("Choose a wearable component")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }
}

struct WatchControlsPreview: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    let component: String
    private let enabled: Bool
    private let longLabels: Bool
    private let largeText: Bool
    @State private var started = false
    @State private var reminders = true
    @State private var minutes: Int

    init(component: String) {
        self.component = component
        let arguments = ProcessInfo.processInfo.arguments
        enabled = !arguments.contains("--disabled")
        longLabels = arguments.contains("--long-labels")
        largeText = arguments.contains("--large-text")
        let initialMinutes = arguments.contains("--at-minimum") ? 1 : arguments.contains("--at-maximum") ? 60 : 15
        _minutes = State(initialValue: initialMinutes)
    }

    var body: some View {
        content.dynamicTypeSize(largeText ? .xxxLarge : dynamicTypeSize)
    }

    @ViewBuilder
    private var content: some View {
        switch component {
        case "Wearable action row":
            LumenWatchActionRow(
                longLabels ? "Start a guided breathing session" : "Start session",
                detail: "Five quiet minutes",
                enabled: enabled,
                action: { started.toggle() }
            ) {
                LumenIcon(name: .play, size: .md)
            }
            .accessibilityIdentifier("wearable-action-row")
            LumenWatchStatus(started ? "Session started" : "Ready to start", tone: started ? .success : .neutral)
                .accessibilityIdentifier("wearable-action-result")
        case "Wearable toggle":
            LumenWatchToggle(
                longLabels ? "Daily breathing reminders" : "Reminders",
                isOn: $reminders,
                detail: "A moment to pause",
                enabled: enabled
            )
            .accessibilityIdentifier("wearable-toggle")
            LumenWatchStatus(reminders ? "Reminders on" : "Reminders off", tone: reminders ? .success : .neutral)
                .accessibilityIdentifier("wearable-toggle-result")
        case "Wearable value stepper":
            LumenWatchValueStepper(
                longLabels ? "Breathing session duration" : "Duration",
                value: $minutes,
                minimum: 1,
                maximum: 60,
                step: 5,
                enabled: enabled,
                formatValue: { "\($0) min" }
            )
            .accessibilityIdentifier("wearable-value-stepper")
        default:
            EmptyView()
        }
    }
}
