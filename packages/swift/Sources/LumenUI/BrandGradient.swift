import Foundation
import SwiftUI

/// A brand gradient for large filled brand surfaces: primary actions, the default solid badge, a
/// checked switch, the progress bar and a selected calendar day.
///
/// Each scheme takes two or three stops at a CSS-style angle. `brandSolid` stays the solid fallback,
/// so it should match the middle stop, and `onBrand` must stay readable along the whole gradient.
/// Increased contrast always draws the solid color.
public struct LumenBrandGradient: Hashable, Sendable {
    /// Degrees, as in CSS `linear-gradient`: 0 runs to the top, 90 to the right, and 135 from the
    /// top-left corner to the bottom-right corner.
    public let angle: Double
    public let light: [Color]
    public let dark: [Color]

    public init(angle: Double, light: [Color], dark: [Color]) {
        precondition(angle.isFinite && (0...360).contains(angle), "Brand gradient angles are 0 to 360 degrees")
        precondition([light, dark].allSatisfy { (2...3).contains($0.count) },
                     "Brand gradients take two or three stops per scheme")
        self.angle = angle
        self.light = light
        self.dark = dark
    }

    /// The stops for a scheme. Pass the installed theme's scheme for the current appearance.
    /// An unresolved .system uses the light stops.
    public func stops(for scheme: LumenColorScheme) -> [Color] {
        scheme == .dark ? dark : light
    }

    /// A linear gradient for a scheme. Pass the filled view's size to match the web, where the first
    /// and last stops reach opposite corners at any aspect ratio; the default assumes a square.
    public func linearGradient(for scheme: LumenColorScheme,
                               size: CGSize = CGSize(width: 1, height: 1)) -> LinearGradient {
        resolved(for: scheme).linearGradient(in: size)
    }

    func resolved(for scheme: LumenColorScheme) -> LumenResolvedBrandGradient {
        LumenResolvedBrandGradient(angle: angle, stops: stops(for: scheme))
    }
}

/// A brand gradient resolved for one scheme: its angle and evenly spaced stops.
struct LumenResolvedBrandGradient: Hashable, Sendable {
    let angle: Double
    let stops: [Color]

    func linearGradient(in size: CGSize) -> LinearGradient {
        let points = Self.endpoints(angle: angle, size: size)
        let last = Double(max(stops.count - 1, 1))
        return LinearGradient(stops: stops.enumerated().map { index, color in
            Gradient.Stop(color: color, location: Double(index) / last)
        }, startPoint: points.start, endPoint: points.end)
    }

    /// Where a CSS `linear-gradient(<angle>deg, …)` starts and ends in a box of `size`, in unit points.
    /// The gradient line crosses the center at the angle and is just long enough for the first and
    /// last stops to touch opposite corners. Empty or invalid sizes use a square.
    static func endpoints(angle: Double, size: CGSize) -> (start: UnitPoint, end: UnitPoint) {
        let valid = size.width.isFinite && size.height.isFinite && size.width > 0 && size.height > 0
        let width = valid ? Double(size.width) : 1
        let height = valid ? Double(size.height) : 1
        let radians = angle * .pi / 180
        // CSS angles turn clockwise from the top, and unit points grow toward the bottom right.
        let directionX = sin(radians)
        let directionY = -cos(radians)
        let halfLength = (abs(width * directionX) + abs(height * directionY)) / 2
        let x = directionX * halfLength / width
        let y = directionY * halfLength / height
        return (UnitPoint(x: 0.5 - x, y: 0.5 - y), UnitPoint(x: 0.5 + x, y: 0.5 + y))
    }
}

extension LumenTheme {
    /// The named theme's brand gradient in this scheme, which large filled brand surfaces paint over
    /// `brandSolid`. Nil when the theme has none and under increased contrast, which keeps the solid
    /// fill as the web does for `prefers-contrast: more`.
    var brandGradient: LumenResolvedBrandGradient? {
        guard !increasedContrast, let gradient = named?.brandGradient else { return nil }
        return gradient.resolved(for: scheme)
    }
}

/// Fills a shape with a brand gradient across the shape's own bounds, or with `solid` when there is
/// no gradient or the system asks for increased contrast.
struct LumenBrandFill<S: Shape>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    let shape: S
    let solid: Color
    let gradient: LumenResolvedBrandGradient?

    var body: some View {
        if let gradient, contrast != .increased {
            GeometryReader { proxy in
                shape.fill(gradient.linearGradient(in: proxy.size))
            }
        } else {
            shape.fill(solid)
        }
    }
}
