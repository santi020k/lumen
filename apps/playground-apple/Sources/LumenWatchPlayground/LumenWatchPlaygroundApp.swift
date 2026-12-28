import LumenFonts
import LumenIcons
import LumenUI
import SwiftUI

@main
struct LumenWatchPlaygroundApp: App {
    private let component: String?
    private let launchAppearance: WatchAppearance?

    init() {
        LumenFonts.register()
        let arguments = ProcessInfo.processInfo.arguments
        component = Self.value(after: "--component", in: arguments)
        launchAppearance = Self.value(after: "--theme", in: arguments).flatMap(WatchAppearance.init(id:))
    }

    var body: some Scene {
        WindowGroup { WatchPlaygroundRoot(component: component, launchAppearance: launchAppearance) }
    }

    private static func value(after flag: String, in arguments: [String]) -> String? {
        guard let index = arguments.firstIndex(of: flag), arguments.indices.contains(index + 1) else { return nil }
        return arguments[index + 1]
    }
}

private enum WatchAppearance: String, CaseIterable, Identifiable {
    case lumen = "Lumen"
    case classic = "Classic"
    case paper = "Paper"
    case glass = "Glass"
    case santi020k = "santi020k"

    var id: String { rawValue }

    /// The phone playground's `--theme` ids, such as `paper`, select the same named theme here.
    init?(id: String) {
        guard let match = Self.allCases.first(where: { $0.rawValue.lowercased() == id.lowercased() }) else { return nil }
        self = match
    }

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
    case actionRow = "Wearable action row"
    case toggle = "Wearable toggle"
    case valueStepper = "Wearable value stepper"

    var id: String { rawValue }
    var title: String {
        switch self {
        case .action: "Action"
        case .progress: "Progress"
        case .status: "Status"
        case .metric: "Metric"
        case .row: "List row"
        case .actionRow: "Action row"
        case .toggle: "Toggle"
        case .valueStepper: "Value stepper"
        }
    }
    var icon: LumenIconName {
        switch self {
        case .action: .play
        case .progress: .timer
        case .status: .circleCheck
        case .metric: .chartNoAxesColumn
        case .row: .list
        case .actionRow: .list
        case .toggle: .check
        case .valueStepper: .plus
        }
    }
}

private struct WatchPlaygroundRoot: View {
    private static let appearanceKey = "lumen.watch.appearance"
    private static let darkKey = "lumen.watch.dark"

    let component: String?
    @State private var appearance: WatchAppearance
    @State private var dark: Bool

    private var localExamplesLabel: String {
        guard let version = LumenAppVersion()?.version.split(separator: ".").first else { return "Local examples" }
        return "Lumen \(version) · Local examples"
    }

    /// A `--theme` argument wins for this launch. Otherwise the gallery restores the saved choice;
    /// component captures ignore it so every fixture renders the same way on every watch.
    init(component: String?, launchAppearance: WatchAppearance?) {
        self.component = component
        let defaults = UserDefaults.standard
        let restores = component == nil
        let savedAppearance = restores ? defaults.string(forKey: Self.appearanceKey).flatMap(WatchAppearance.init(rawValue:)) : nil
        let savedDark = restores ? defaults.object(forKey: Self.darkKey) as? Bool : nil
        _appearance = State(initialValue: launchAppearance ?? savedAppearance ?? .lumen)
        _dark = State(initialValue: savedDark ?? true)
    }

    var body: some View {
        let theme = appearance.theme(dark: dark)
        Group {
            if let component {
                WatchComponentView(component: component, capture: true)
            } else {
                NavigationStack {
                    ScrollView {
                        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                            WatchGlance()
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
                            LumenText(.verbatim(localExamplesLabel), variant: .caption, tone: .muted)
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
        .onChange(of: appearance) { UserDefaults.standard.set($0.rawValue, forKey: Self.appearanceKey) }
        .onChange(of: dark) { UserDefaults.standard.set($0, forKey: Self.darkKey) }
    }
}

/// Sample figures readable in one look: a progress ring beside two short metrics. The whole glance
/// reads as one VoiceOver element and takes no input, so the catalog below stays the first action.
struct WatchGlanceSample: Equatable {
    var focusMinutes = 35
    var focusGoal = 60
    var streakDays = 4

    var percent: Int {
        guard focusGoal > 0 else { return 0 }
        return Int((Double(min(focusMinutes, focusGoal)) / Double(focusGoal) * 100).rounded())
    }

    var accessibilityLabel: String {
        "Today, sample data. Focus \(focusMinutes) of \(focusGoal) minutes, \(percent) percent. Streak \(streakDays) days."
    }
}

private struct WatchGlance: View {
    let sample = WatchGlanceSample()

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            LumenText("Today", variant: .caption, tone: .soft)
            HStack(alignment: .center, spacing: LumenSpacing.sm) {
                LumenWatchProgressRing(value: Double(sample.focusMinutes), maximum: Double(sample.focusGoal), tone: .brand) {
                    LumenText(.verbatim("\(sample.percent)%"), variant: .caption)
                        .monospacedDigit()
                        .minimumScaleFactor(0.7)
                        .lineLimit(1)
                        .padding(LumenSpacing.xs)
                }
                .frame(width: 56, height: 56)
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenWatchMetric("Focus", value: "\(sample.focusMinutes) min", tone: .brand)
                    LumenWatchMetric("Streak", value: "\(sample.streakDays) days", tone: .success)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .padding(.bottom, LumenSpacing.xs)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: sample.accessibilityLabel))
        .accessibilityIdentifier("watch-glance")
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
                // watchOS owns the compact theme picker navigation.
                Picker("Theme", selection: $appearance) {
                    ForEach(WatchAppearance.allCases) { theme in
                        Text(theme.rawValue).tag(theme)
                    }
                }
                LumenWatchToggle("Dark appearance", isOn: $dark)
                LumenWatchStatus("Ready to explore", icon: .check, tone: .success)
                LumenWatchMetric("Preview", value: "42", detail: "Every screen uses this theme", tone: .brand)
                LumenText("Your choice is saved on this watch.", variant: .caption, tone: .soft)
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
                LumenWatchStatus(status, icon: complete ? .check : .timer, tone: complete ? .success : .brand)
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
                if capture && !ProcessInfo.processInfo.arguments.contains("--controls-only") {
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
                             icon: ready ? .check : .unplug, tone: ready ? .success : .warning)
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
        case .actionRow?, .toggle?, .valueStepper?:
            WatchControlsPreview(component: component)
        case nil:
            LumenText("Choose a wearable component", variant: .caption, tone: .soft)
        }
    }

    @ViewBuilder
    private var controls: some View {
        switch WatchComponent(rawValue: component) {
        case .action?:
            LumenText("Activated \(taps) times", variant: .caption, tone: .soft)
            LumenWatchToggle("Loading", isOn: $loading)
            LumenWatchToggle("Disabled", isOn: $disabled)
        case .progress?, .metric?:
            LumenButton("Advance 6 minutes", intent: .secondary, disabled: minutes >= 60) {
                minutes = min(minutes + 6, 60)
            }
            LumenButton("Reset value", intent: .quiet) { minutes = 0 }
        case .status?:
            LumenWatchToggle("Phone connected", isOn: $ready)
        case .row?:
            LumenWatchToggle("Long label", isOn: $longText)
        case .actionRow?, .toggle?, .valueStepper?, nil:
            EmptyView()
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
