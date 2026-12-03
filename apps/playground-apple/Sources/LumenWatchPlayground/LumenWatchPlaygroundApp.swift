import LumenUI
import SwiftUI

@main
struct LumenWatchPlaygroundApp: App {
    private let component: String?

    init() {
        let arguments = ProcessInfo.processInfo.arguments
        if let index = arguments.firstIndex(of: "--component"),
           arguments.indices.contains(index + 1) {
            component = arguments[index + 1]
        } else {
            component = nil
        }
    }

    var body: some Scene {
        WindowGroup { WatchPlaygroundRoot(component: component) }
    }
}

private enum WatchAppearance: String, CaseIterable, Identifiable {
    case lumen = "Lumen"
    case classic = "Classic"
    case paper = "Paper"
    case glass = "Glass"
    case santi020k = "santi020k"

    var id: String { rawValue }

    func theme(dark: Bool) -> LumenTheme {
        let scheme: LumenColorScheme = dark ? .dark : .light
        switch self {
        case .lumen: return LumenTheme(preset: .default, scheme: scheme)
        case .classic: return LumenTheme(.classic, scheme: scheme)
        case .paper: return LumenTheme(.paper, scheme: scheme)
        case .glass: return LumenTheme(preset: .glass, scheme: scheme)
        case .santi020k: return LumenTheme(.santi020k, scheme: scheme)
        }
    }
}

private enum WatchComponent: String, CaseIterable, Identifiable {
    case action = "Wearable action"
    case progress = "Wearable progress"
    case status = "Wearable status"
    case metric = "Wearable metric"
    case row = "Wearable list row"

    var id: String { rawValue }
    var title: String {
        switch self {
        case .action: "Action"
        case .progress: "Progress"
        case .status: "Status"
        case .metric: "Metric"
        case .row: "List row"
        }
    }
    var icon: LumenIconName {
        switch self {
        case .action: .play
        case .progress: .timer
        case .status: .circleCheck
        case .metric: .chartNoAxesColumn
        case .row: .list
        }
    }
}

private struct WatchPlaygroundRoot: View {
    let component: String?
    @State private var appearance = WatchAppearance.lumen
    @State private var dark = true

    var body: some View {
        let theme = appearance.theme(dark: dark)
        Group {
            if let component {
                WatchComponentView(component: component, capture: true)
            } else {
                NavigationStack {
                    ScrollView {
                        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                            NavigationLink {
                                WatchSessionView()
                            } label: {
                                WatchCatalogRow(title: "Focus session", icon: .timer)
                            }
                            .buttonStyle(.plain)
                            LumenText("Components", variant: .label)
                                .padding(.top, LumenSpacing.sm)
                            ForEach(WatchComponent.allCases) { component in
                                NavigationLink {
                                    WatchComponentView(component: component.rawValue)
                                } label: {
                                    WatchCatalogRow(title: component.title, icon: component.icon)
                                }
                                .buttonStyle(.plain)
                            }
                            NavigationLink {
                                WatchAppearanceView(appearance: $appearance, dark: $dark)
                            } label: {
                                WatchCatalogRow(title: "Appearance", subtitle: appearance.rawValue, icon: .palette)
                            }
                            .buttonStyle(.plain)
                            LumenText("Lumen 6 · Local examples", variant: .caption, tone: .muted)
                                .padding(.top, LumenSpacing.sm)
                        }
                        .padding(.horizontal, LumenSpacing.sm)
                        .padding(.bottom, LumenSpacing.lg)
                    }
                    .background(theme.colors.canvas)
                    .navigationTitle("Lumen")
                }
            }
        }
        .lumenTheme(theme)
    }
}

private struct WatchCatalogRow: View {
    let title: String
    var subtitle: String? = nil
    let icon: LumenIconName

    var body: some View {
        LumenWatchListRow {
            LumenIcon(name: icon, size: .sm)
        } content: {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenText(.verbatim(title), variant: .label)
                if let subtitle { LumenText(.verbatim(subtitle), variant: .caption, tone: .soft) }
            }
        } trailing: {
            LumenIcon(name: .chevronRight, size: .sm)
        }
        .contentShape(Rectangle())
    }
}

private struct WatchAppearanceView: View {
    @Environment(\.lumenTheme) private var theme
    @Binding var appearance: WatchAppearance
    @Binding var dark: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                // watchOS owns its compact picker and toggle navigation; Lumen has no watch equivalents.
                Picker("Theme", selection: $appearance) {
                    ForEach(WatchAppearance.allCases) { theme in
                        Text(theme.rawValue).tag(theme)
                    }
                }
                Toggle("Dark appearance", isOn: $dark)
                LumenWatchStatus("Ready to explore", systemName: "checkmark", tone: .success)
                LumenWatchMetric("Preview", value: "42", detail: "Every screen uses this theme", tone: .brand)
                LumenText("Your selection stays while you explore this app.", variant: .caption, tone: .soft)
            }
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.bottom, LumenSpacing.lg)
        }
        .background(theme.colors.canvas)
        .navigationTitle("Appearance")
    }
}

private struct WatchSessionView: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var minutes = 0
    @State private var running = false
    @State private var started = false
    private let goal = 20

    private var complete: Bool { minutes >= goal }
    private var status: LocalizedStringKey {
        complete ? "Complete" : running ? "In progress" : started ? "Paused" : "Ready"
    }
    private var actionTitle: String { running ? "Pause session" : started ? "Resume session" : "Start session" }

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                LumenWatchStatus(status, systemName: complete ? "checkmark" : "timer", tone: complete ? .success : .brand)
                LumenWatchProgressRing(value: Double(minutes), maximum: Double(goal), tone: complete ? .success : .brand) {
                    LumenWatchActionButton(
                        .verbatim(complete ? "Session complete" : actionTitle),
                        tone: complete ? .success : .brand,
                        dimension: dynamicTypeSize.isAccessibilitySize ? 100 : 92,
                        enabled: !complete,
                        action: {
                            started = true
                            running.toggle()
                        }
                    ) {
                        LumenIcon(name: complete ? .check : running ? .pause : .play, size: .lg)
                    }
                    .padding(LumenSpacing.sm)
                }
                .frame(width: 128, height: 128)
                .accessibilityIdentifier("watch-session-progress")
                LumenWatchMetric("Focus time", value: "\(minutes) / \(goal) min", tone: complete ? .success : .brand)
                LumenButton("Advance 5 minutes", intent: .secondary, disabled: !running || complete) {
                    minutes = min(minutes + 5, goal)
                    if complete { running = false }
                }
                .accessibilityIdentifier("watch-session-advance")
                LumenButton("Reset session", intent: .quiet, disabled: !started) {
                    minutes = 0
                    running = false
                    started = false
                }
                .accessibilityIdentifier("watch-session-reset")
                LumenText("Practice with sample time. Advance manually; no timer runs in the background.",
                          variant: .caption, tone: .soft)
            }
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.vertical, LumenSpacing.sm)
        }
        .background(theme.colors.canvas)
        .navigationTitle("Focus session")
    }
}

private struct WatchComponentView: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .body) private var progressDimension: CGFloat = 112
    let component: String
    var capture = false
    @State private var taps = 0
    @State private var loading = false
    @State private var disabled = false
    @State private var minutes = 42
    @State private var ready = false
    @State private var longText = false

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                if capture {
                    VStack(spacing: LumenSpacing.xs) {
                        LumenText("Lumen", variant: .caption, tone: .soft)
                        LumenText(.verbatim(WatchComponent(rawValue: component)?.title ?? "Component"), variant: .label)
                            .multilineTextAlignment(.center)
                            .accessibilityAddTraits(.isHeader)
                    }
                }
                componentPreview
                if !capture { controls }
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.vertical, LumenSpacing.sm)
        }
        .background(theme.colors.canvas)
        .navigationTitle(WatchComponent(rawValue: component)?.title ?? "Component")
    }

    @ViewBuilder
    private var componentPreview: some View {
        switch WatchComponent(rawValue: component) {
        case .action?:
            LumenWatchActionButton("Start timer", tone: .brand, dimension: 92,
                                   enabled: !disabled, loading: loading, action: { taps += 1 }) {
                LumenIcon(name: .play, size: .lg)
            }
            .accessibilityIdentifier("watch-action-example")
        case .progress?:
            LumenWatchProgressRing(value: Double(minutes), maximum: 60, tone: .accent) {
                VStack(spacing: LumenSpacing.xs) {
                    LumenText(.verbatim("\(minutes)"), variant: .label)
                        .monospacedDigit()
                    LumenText("minutes", variant: .caption)
                }
                .padding(LumenSpacing.md)
            }
            .frame(width: min(progressDimension, 144), height: min(progressDimension, 144))
        case .status?:
            LumenWatchStatus(ready ? "Phone connected" : "Phone unavailable",
                             systemName: ready ? "checkmark" : "iphone.slash", tone: ready ? .success : .warning)
        case .metric?:
            LumenWatchMetric("Duration", value: "\(minutes):08", detail: "Personal best", tone: .brand)
        case .row?:
            LumenWatchListRow {
                LumenIcon(name: .footprints, size: .sm)
            } content: {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenText(longText ? "Morning walk through the neighborhood" : "Morning run", variant: .label)
                    LumenText("42 minutes", variant: .caption, tone: .soft)
                }
            } trailing: {
                LumenIcon(name: .check, size: .sm)
            }
        case nil:
            LumenText("Choose a wearable component", variant: .caption, tone: .soft)
        }
    }

    @ViewBuilder
    private var controls: some View {
        switch WatchComponent(rawValue: component) {
        case .action?:
            LumenText("Activated \(taps) times", variant: .caption, tone: .soft)
            Toggle("Loading", isOn: $loading)
            Toggle("Disabled", isOn: $disabled)
        case .progress?, .metric?:
            LumenButton("Advance 6 minutes", intent: .secondary, disabled: minutes >= 60) {
                minutes = min(minutes + 6, 60)
            }
            LumenButton("Reset value", intent: .quiet) { minutes = 0 }
        case .status?:
            Toggle("Phone connected", isOn: $ready)
        case .row?:
            Toggle("Long label", isOn: $longText)
        case nil:
            EmptyView()
        }
    }
}
