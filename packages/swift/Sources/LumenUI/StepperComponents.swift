#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenStepState: String, Sendable {
    case complete, current, upcoming

    public static func resolve(index: Int, currentStep: Int, count: Int) -> Self {
        let current = min(max(0, count), max(0, currentStep))
        if index < current { return .complete }
        return index == current ? .current : .upcoming
    }
}

public struct LumenStepItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let title: String
    public let description: String?

    public init(id: String, title: String, description: String? = nil) {
        self.id = id
        self.title = title
        self.description = description
    }
}

func isLumenStepItemsValid(_ steps: [LumenStepItem]) -> Bool {
    var ids = Set<String>()
    for step in steps {
        if step.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !ids.insert(step.id).inserted { return false }
    }
    return true
}

/// Marker, title and connector colors for one step state, from `.ui-stepper`.
struct LumenStepperStyle: Equatable {
    let markerFill: Color
    let markerBorder: Color
    let markerForeground: Color
    /// The base color of the current step's outer halo, drawn at `LumenStepperMetrics.ringOpacity`.
    let ring: Color?
    /// Complete steps show a check instead of their number.
    let showsCheck: Bool
    let title: Color
    /// The connector that leaves this step toward the next one.
    let connector: Color

    static func resolve(_ state: LumenStepState, theme: LumenTheme) -> Self {
        let colors = theme.colors
        switch state {
        case .upcoming:
            return Self(markerFill: colors.surface, markerBorder: colors.line, markerForeground: colors.inkMuted,
                        ring: nil, showsCheck: false, title: colors.inkMuted, connector: colors.line)
        case .current:
            return Self(markerFill: colors.brandSoft, markerBorder: colors.brand, markerForeground: colors.brand,
                        ring: colors.brand, showsCheck: false, title: colors.ink, connector: colors.line)
        case .complete:
            return Self(markerFill: colors.brandSolid, markerBorder: colors.brandSolid, markerForeground: colors.onBrand,
                        ring: nil, showsCheck: true, title: colors.inkSoft, connector: colors.brand)
        }
    }
}

/// Stepper geometry from `.ui-stepper`, in points.
enum LumenStepperMetrics {
    static let markerSize: CGFloat = 28
    static let markerBorder: CGFloat = 2
    static let ringWidth: CGFloat = 3
    static let ringOpacity = 0.1
    static let checkSize: CGFloat = 14
    static let connectorThickness: CGFloat = 2
    static let connectorMargin: CGFloat = 10
    static let connectorMinLength: CGFloat = 16
    static let contentLeading: CGFloat = 8
    static let contentTop: CGFloat = 3
    static let contentSpacing: CGFloat = 3
    static let verticalStepMinHeight: CGFloat = 56
    static let verticalStepSpacing: CGFloat = 16
    static let verticalConnectorGap: CGFloat = 6
    static let horizontalStepWidth: CGFloat = 220
}

/// How a step's marker, title and connector follow a controlled `currentStep` change: colors ease
/// over the standard duration scaled by the motion intensity, and the check scales in. Only the
/// drawing moves; layout and the announced state change at once. Reduce Motion snaps every change,
/// and nothing plays when the stepper first appears.
struct LumenStepperMotion: Equatable {
    /// Seconds a state change takes, or nil when it snaps.
    let duration: Double?

    static func resolve(reduceMotion: Bool, intensity: LumenMotionIntensity) -> Self {
        Self(duration: reduceMotion ? nil : intensity.seconds(.standard))
    }

    var animation: Animation? {
        duration.map { LumenMotion.standardEasing.animation(duration: $0) }
    }

    /// The check grows in as a step completes and the number fades, or both swap under Reduce Motion.
    var checkTransition: AnyTransition { duration == nil ? .identity : .scale(scale: 0.5).combined(with: .opacity) }
    var numberTransition: AnyTransition { duration == nil ? .identity : .opacity }
}

public struct LumenStepper: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var intensity
    @ScaledMetric(relativeTo: .footnote) private var markerSize: CGFloat = LumenStepperMetrics.markerSize
    private let label: String
    private let steps: [LumenStepItem]
    private let currentStep: Int
    private let invalidText: String
    private let horizontal: Bool
    private let formatState: (LumenStepState) -> String

    public init(_ label: String, steps: [LumenStepItem], currentStep: Int,
                horizontal: Bool = false, invalidText: String = "Steps unavailable",
                formatState: @escaping (LumenStepState) -> String = {
                    switch $0 {
                    case .complete: "Complete"
                    case .current: "Current"
                    case .upcoming: "Upcoming"
                    }
                }) {
        self.label = label
        self.steps = steps
        self.currentStep = currentStep
        self.invalidText = invalidText
        self.horizontal = horizontal
        self.formatState = formatState
    }

    public var body: some View {
        Group {
            if !isLumenStepItemsValid(steps) {
                Text(invalidText).foregroundStyle(theme.colors.ink)
            } else if horizontal {
                ScrollView(.horizontal) {
                    HStack(alignment: .top, spacing: 0) { content }
                }
            } else {
                VStack(alignment: .leading, spacing: 0) { content }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }

    private var motion: LumenStepperMotion {
        LumenStepperMotion.resolve(reduceMotion: reduceMotion, intensity: intensity)
    }

    private var content: some View {
        let stepMotion = motion
        return ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
            let state = LumenStepState.resolve(index: index, currentStep: currentStep, count: steps.count)
            stepView(index: index, step: step, style: LumenStepperStyle.resolve(state, theme: theme),
                     isLast: index == steps.count - 1, motion: stepMotion)
                // Keyed to this step's own state, so only steps that change animate, and never on appear.
                .animation(stepMotion.animation, value: state)
                // The state is announced, not printed: the marker already shows it.
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text("\(index + 1) / \(steps.count), \(step.title)" +
                                        (step.description.map { ", " + $0 } ?? "")))
                .accessibilityValue(Text(formatState(state)))
                .accessibilityAddTraits(state == .current ? .isSelected : [])
        }
    }

    @ViewBuilder
    private func stepView(index: Int, step: LumenStepItem, style: LumenStepperStyle, isLast: Bool,
                          motion: LumenStepperMotion) -> some View {
        if horizontal {
            HStack(alignment: .top, spacing: 0) {
                marker(index: index, style: style, motion: motion)
                stepText(step, style: style).layoutPriority(1)
                if !isLast {
                    Capsule()
                        .fill(style.connector)
                        .frame(height: LumenStepperMetrics.connectorThickness)
                        .frame(minWidth: LumenStepperMetrics.connectorMinLength, maxWidth: .infinity)
                        .padding(.horizontal, LumenStepperMetrics.connectorMargin)
                        .padding(.top, markerSize / 2 - LumenStepperMetrics.connectorThickness / 2)
                        .accessibilityHidden(true)
                }
            }
            .frame(width: LumenStepperMetrics.horizontalStepWidth, alignment: .leading)
        } else {
            HStack(alignment: .top, spacing: 0) {
                marker(index: index, style: style, motion: motion)
                stepText(step, style: style)
                    .padding(.bottom, isLast ? 0 : LumenStepperMetrics.verticalStepSpacing)
            }
            .frame(maxWidth: .infinity, minHeight: isLast ? nil : LumenStepperMetrics.verticalStepMinHeight,
                   alignment: .topLeading)
            .overlay(alignment: .topLeading) {
                // The vertical connector runs under the marker's center to just above the next marker.
                if !isLast {
                    Capsule()
                        .fill(style.connector)
                        .frame(width: LumenStepperMetrics.connectorThickness)
                        .padding(.top, markerSize + LumenStepperMetrics.verticalConnectorGap)
                        .padding(.bottom, LumenStepperMetrics.verticalConnectorGap)
                        .padding(.leading, markerSize / 2 - LumenStepperMetrics.connectorThickness / 2)
                        .accessibilityHidden(true)
                }
            }
        }
    }

    private func marker(index: Int, style: LumenStepperStyle, motion: LumenStepperMotion) -> some View {
        ZStack {
            Circle().fill(style.markerFill)
            Circle().strokeBorder(style.markerBorder, lineWidth: LumenStepperMetrics.markerBorder)
            if style.showsCheck {
                LumenGlyph(.check, size: LumenStepperMetrics.checkSize, relativeTo: .footnote,
                           color: style.markerForeground)
                    .transition(motion.checkTransition)
            } else {
                Text("\(index + 1)")
                    .font(theme.font(.footnote, weight: .bold))
                    .monospacedDigit()
                    .foregroundStyle(style.markerForeground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                    .transition(motion.numberTransition)
            }
        }
        .frame(width: markerSize, height: markerSize)
        .background {
            // Always present, so the current step's halo fades and grows instead of popping in.
            // It sits behind the fixed marker frame and never affects layout.
            Circle()
                .fill((style.ring ?? theme.colors.brand).opacity(LumenStepperMetrics.ringOpacity))
                .padding(-LumenStepperMetrics.ringWidth)
                .scaleEffect(style.ring == nil ? 0.85 : 1)
                .opacity(style.ring == nil ? 0 : 1)
        }
        .accessibilityHidden(true)
    }

    private func stepText(_ step: LumenStepItem, style: LumenStepperStyle) -> some View {
        VStack(alignment: .leading, spacing: LumenStepperMetrics.contentSpacing) {
            Text(step.title)
                .font(theme.font(.callout, weight: .semibold))
                .foregroundStyle(style.title)
            if let description = step.description {
                Text(description)
                    .font(theme.font(.footnote, weight: .regular))
                    .foregroundStyle(theme.colors.inkMuted)
            }
        }
        .padding(.leading, LumenStepperMetrics.contentLeading)
        .padding(.top, LumenStepperMetrics.contentTop)
        .fixedSize(horizontal: false, vertical: true)
    }
}
#endif
