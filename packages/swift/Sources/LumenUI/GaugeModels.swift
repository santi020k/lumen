import Foundation

struct LumenGaugeArc: Equatable {
    let start: Double
    let end: Double
    let filledEnd: Double
}

/// Matches web Meter's 2...24 segment range. Gaps mask a proportional fill, never round it.
func lumenGaugeArcs(fraction: Double, segments: Int?) -> [LumenGaugeArc] {
    let value = fraction.isFinite ? min(1, max(0, fraction)) : 0
    guard let count = segments, (2...24).contains(count) else { return [.init(start: 0, end: 1, filledEnd: value)] }
    return (0..<count).map { index in
        let start = Double(index) / Double(count) + 0.005
        let end = Double(index + 1) / Double(count) - 0.005
        return .init(start: start, end: end, filledEnd: max(start, min(end, value)))
    }
}

/// Ring diameter in points. The standard size retains the original gauge layout.
public enum LumenGaugeSize: Int, Sendable {
    case compact = 72
    case standard = 108
    case large = 144

    var diameter: CGFloat { CGFloat(rawValue) }
    var stroke: CGFloat { diameter * 10 / 108 }
}
