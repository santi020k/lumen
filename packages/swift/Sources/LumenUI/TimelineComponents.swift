#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// Timeline geometry from `.ui-timeline`: a 12-point marker track whose 2-point rail runs through
/// the marker centers, content 24 points from the leading edge and 20 points between items.
enum LumenTimelineMetrics {
    static let markerTrack: CGFloat = 12
    static let ringBorder: CGFloat = 2
    static let railWidth: CGFloat = 2
    static let markerTop: CGFloat = 5
    static let contentLeading: CGFloat = 24
    static let itemSpacing: CGFloat = 20
}

public struct LumenTimeline<Content: View>: View {
    private let label: String
    private let content: Content

    public init(_ label: String, @ViewBuilder content: () -> Content) {
        self.label = label
        self.content = content()
    }

    public var body: some View {
        // Items carry their own spacing so each rail reaches the next marker without a gap.
        VStack(alignment: .leading, spacing: 0) { content }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(label))
    }
}

public struct LumenTimelineItem<Content: View, Dot: View>: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var markerTop: CGFloat = LumenTimelineMetrics.markerTop
    private let content: Content
    private let dot: Dot
    private let isLast: Bool
    /// The default marker is a hollow brand ring; custom markers are tinted with the brand.
    private let drawsRing: Bool

    public init(isLast: Bool = false, @ViewBuilder dot: () -> Dot, @ViewBuilder content: () -> Content) {
        self.init(isLast: isLast, drawsRing: false, dot: dot(), content: content())
    }

    private init(isLast: Bool, drawsRing: Bool, dot: Dot, content: Content) {
        self.isLast = isLast
        self.drawsRing = drawsRing
        self.dot = dot
        self.content = content
    }

    public var body: some View {
        let track = LumenTimelineMetrics.markerTrack
        content
            .font(theme.font(.callout, weight: .regular))
            .foregroundStyle(theme.colors.inkSoft)
            .frame(maxWidth: .infinity, alignment: .leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.leading, LumenTimelineMetrics.contentLeading)
            .padding(.bottom, isLast ? 0 : LumenTimelineMetrics.itemSpacing)
            .overlay(alignment: .topLeading) {
                GeometryReader { geometry in
                    if !isLast {
                        // The rail runs from below this marker to the top of the next one.
                        Path { path in
                            path.move(to: CGPoint(x: track / 2, y: markerTop + track))
                            path.addLine(to: CGPoint(x: track / 2, y: geometry.size.height + markerTop))
                        }
                        .stroke(theme.colors.line, lineWidth: LumenTimelineMetrics.railWidth)
                    }
                    marker.frame(width: track).offset(y: markerTop)
                }
                .accessibilityHidden(true)
            }
    }

    @ViewBuilder private var marker: some View {
        if drawsRing {
            Circle()
                .fill(theme.colors.surface)
                .overlay { Circle().strokeBorder(theme.colors.brand, lineWidth: LumenTimelineMetrics.ringBorder) }
                .frame(width: LumenTimelineMetrics.markerTrack, height: LumenTimelineMetrics.markerTrack)
        } else {
            // A LumenIcon marker reads the control content color, so it takes the same brand tint.
            // A marker larger than the track stays centered where the ring sits and keeps the
            // surface behind its whole size, so the rail never shows through it.
            dot
                .foregroundStyle(theme.colors.brand)
                .environment(\.lumenControlContentColor, theme.colors.brand)
                .fixedSize()
                .frame(minWidth: LumenTimelineMetrics.markerTrack, minHeight: LumenTimelineMetrics.markerTrack)
                .background(theme.colors.surface)
                .frame(width: LumenTimelineMetrics.markerTrack, height: LumenTimelineMetrics.markerTrack)
        }
    }
}

public extension LumenTimelineItem where Dot == Circle {
    init(isLast: Bool = false, @ViewBuilder content: () -> Content) {
        self.init(isLast: isLast, drawsRing: true, dot: Circle(), content: content())
    }
}
#endif
