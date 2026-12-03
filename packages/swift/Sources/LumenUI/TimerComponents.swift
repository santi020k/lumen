import SwiftUI

/// A live countdown or elapsed timer without animation. Scene inactivity pauses ticks, not elapsed time.
public struct LumenTimer: View {
    @Environment(\.locale) private var locale
    @Environment(\.scenePhase) private var scenePhase
    @State private var now = Date()
    @State private var session = LumenTimerSession()
    private let label: LocalizedStringKey
    private let configuration: LumenTimerConfiguration
    private let onComplete: (() -> Void)?

    public init(_ label: LocalizedStringKey, mode: LumenTimerMode = .countdown,
                to: Date? = nil, from: Date? = nil, format: LumenTimerFormat = .clock,
                units: [LumenTimerUnit] = [], announce: LumenTimerAnnounce = .off,
                completeLabel: String = "Timer complete", onComplete: (() -> Void)? = nil) {
        self.label = label
        configuration = .init(mode: mode, to: to, from: from, format: format, units: units,
                              announce: announce, completeLabel: completeLabel)
        self.onComplete = onComplete
    }

    private struct TaskKey: Equatable {
        let configuration: LumenTimerConfiguration
        let locale: String
        let active: Bool
    }

    public var body: some View {
        let snapshot = configuration.snapshot(at: now, locale: locale)
        LumenText(.verbatim(snapshot.text), tone: snapshot.state == .running ? .default : .muted)
            .monospacedDigit()
            .lineLimit(1)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(label))
            .accessibilityValue(Text(snapshot.text))
            .accessibilityAddTraits(snapshot.state == .running ? .updatesFrequently : [])
            .transaction { $0.animation = nil }
            .task(id: TaskKey(configuration: configuration, locale: locale.identifier, active: scenePhase == .active)) {
                // Retargets use a fresh clock; the first mount keeps its rendered expiry boundary.
                if let baseline = session.seed(configuration, displayedAt: now, now: Date(), locale: locale) {
                    now = baseline
                }
                guard scenePhase == .active else { return }
                while !Task.isCancelled {
                    let current = Date()
                    let (next, announcement, completed) = session.update(configuration, at: current, locale: locale)
                    now = current
                    if let announcement { lumenAnnouncePolitely(announcement) }
                    if completed { onComplete?() }
                    guard next.state == .running else { return }
                    do { try await Task.sleep(for: .seconds(configuration.tickDelay(at: Date()))) }
                    catch { return }
                }
            }
    }
}
