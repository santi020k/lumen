import SwiftUI

/// The result a `LumenDotStatus` shows.
public enum LumenDotStatusState: Sendable {
    case error
    case pending
    case success
}

/// How the dots of a pending `LumenDotStatus` take turns.
public enum LumenDotStatusPattern: Sendable {
    /// A ring that turns clockwise.
    case orbit
    /// Rings that spread from the center.
    case ripple
    /// Columns from left to right.
    case scan
}

public enum LumenDotStatusSize: Sendable {
    /// 96 points.
    case lg
    /// 48 points.
    case md
    /// 20 points, with fewer dots so it reads next to text.
    case sm

    var dimension: CGFloat {
        switch self {
        case .lg: 96
        case .md: 48
        case .sm: 20
        }
    }
}

public enum LumenDotStatusTone: Sendable {
    /// The foreground style around the indicator, for buttons and other colored surfaces.
    case inherit
    /// The brand color while pending, then the success or danger color.
    case semantic
}

/// The loading pattern and the marks its dots settle into.
final class LumenDotStatusScene: LumenDotScene {
    struct Input: Equatable {
        let status: LumenDotStatusState
        let pattern: LumenDotStatusPattern
        let isSmall: Bool
    }

    /// One dot, with its diameter in lattice cells.
    struct Look: Equatable {
        var diameter: Double
        var opacity: Double
    }

    private(set) var looks: [Look] = []
    private var changedAt = -Double.infinity
    private var lattice = LumenDotStatusLattice(dots: [], grid: 1, steps: 1)
    private var origins: [Look] = []
    private var shown: Input?

    func draw(_ input: Input, size: CGSize, frame: LumenDotFrame, into batch: inout LumenDotBatch) -> LumenDotPace {
        if shown != input {
            if shown?.pattern != input.pattern || shown?.isSmall != input.isSmall {
                lattice = LumenDotStatusModel.lattice(input.pattern, isSmall: input.isSmall)
                looks = []
            }
            // The first result shows at once; later ones settle from wherever the dots are.
            changedAt = looks.isEmpty ? -.infinity : frame.time
            origins = looks
            shown = input
        }

        let age = frame.isStill ? .infinity : frame.time - changedAt
        let cell = min(size.width, size.height) / Double(lattice.grid)
        looks = lattice.dots.enumerated().map { index, dot in
            let target = target(of: dot, status: input.status, frame: frame)
            guard age.isFinite, origins.indices.contains(index) else { return target }
            return settle(from: origins[index], to: target, step: dot.step, age: age, status: input.status)
        }
        for (dot, look) in zip(lattice.dots, looks) {
            batch.add(.main, alpha: look.opacity, x: (Double(dot.column) + 0.5) * cell,
                      y: (Double(dot.row) + 0.5) * cell, radius: look.diameter * cell / 2)
        }

        let seconds = LumenDotStatusModel.settleSeconds + Double(lattice.steps) * LumenDotStatusModel.stepDelay
        if age <= seconds { return .move }
        return input.status == .pending ? .drift : .rest
    }

    private func target(of dot: LumenDotStatusDot, status: LumenDotStatusState, frame: LumenDotFrame) -> Look {
        let isMark = switch status {
        case .error: dot.error
        case .success: dot.success
        case .pending: false
        }
        if status == .pending {
            let diameter = frame.isStill ? LumenDotStatusModel.still(step: dot.step, steps: lattice.steps)
                : LumenDotStatusModel.pulse(step: dot.step, steps: lattice.steps, time: frame.time)
            return Look(diameter: diameter, opacity: 1)
        }
        return isMark ? Look(diameter: LumenDotStatusModel.markDiameter, opacity: 1)
            : Look(diameter: LumenDotStatusModel.restDiameter, opacity: LumenDotStatusModel.restOpacity)
    }

    private func settle(from origin: Look, to target: Look, step: Int, age: Double,
                        status: LumenDotStatusState) -> Look {
        // A result settles step by step; loading starts everywhere at once.
        let wait = status == .pending ? 0 : Double(max(0, step)) * LumenDotStatusModel.stepDelay
        let progress = (age - wait) / LumenDotStatusModel.settleSeconds
        let travel = status == .pending ? lumenClampDot(progress) : LumenDotStatusModel.settle(progress)
        let fade = LumenDotStatusModel.fade((age - wait) / LumenDotStatusModel.fadeSeconds)
        return Look(diameter: origin.diameter + (target.diameter - origin.diameter) * travel,
                    opacity: origin.opacity + (target.opacity - origin.opacity) * fade)
    }
}

/// A small loader whose dots become a check or a cross.
///
/// It is decoration beside a visible label. Pass a `label` when nothing else gives the status.
public struct LumenDotStatus: View {
    @Environment(\.lumenTheme) private var theme
    @StateObject private var driver = LumenDotDriver(LumenDotStatusScene())

    private let label: String?
    private let pattern: LumenDotStatusPattern
    private let size: LumenDotStatusSize
    private let status: LumenDotStatusState
    private let tone: LumenDotStatusTone

    /// - Parameters:
    ///   - status: Loading while pending, a check on success and a cross on error.
    ///   - label: Names the current status for assistive technology, which announces each change.
    ///     Without it, the indicator is hidden from assistive technology.
    ///   - pattern: How the dots move while pending.
    ///   - size: 20, 48 or 96 points.
    ///   - tone: Whether the status picks the color or the surrounding foreground style does.
    public init(
        status: LumenDotStatusState = .pending,
        label: String? = nil,
        pattern: LumenDotStatusPattern = .ripple,
        size: LumenDotStatusSize = .md,
        tone: LumenDotStatusTone = .semantic
    ) {
        self.status = status
        self.label = label.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        self.pattern = pattern
        self.size = size
        self.tone = tone
    }

    public var body: some View {
        LumenDotLayer(driver: driver,
                      input: LumenDotStatusScene.Input(status: status, pattern: pattern, isSmall: size == .sm),
                      palette: LumenDotPalette(main: color))
            .frame(width: size.dimension, height: size.dimension)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: label ?? ""))
            .accessibilityAddTraits(status == .pending ? [.isImage, .updatesFrequently] : .isImage)
            .accessibilityHidden(label == nil)
            .lumenAnnouncesChanges(of: label ?? "")
    }

    private var color: Color? {
        guard tone == .semantic else { return nil }
        return switch status {
        case .error: theme.colors.danger
        case .pending: theme.colors.brand
        case .success: theme.colors.success
        }
    }
}
