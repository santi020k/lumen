// cspell:words subheadline
import SwiftUI

// MARK: - Attachment

private struct LumenAttachmentInListKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Set by `LumenAttachmentList`: rows draw on the list's frame instead of their own.
    var lumenAttachmentInList: Bool {
        get { self[LumenAttachmentInListKey.self] }
        set { self[LumenAttachmentInListKey.self] = newValue }
    }
}

/// `.ui-attachment` geometry and type.
enum LumenAttachmentMetrics {
    static let gap: CGFloat = LumenSpacing.md
    static let verticalPadding: CGFloat = 10
    static let horizontalPadding: CGFloat = LumenSpacing.md
    /// Rows inside an attachment list pad 0.75rem on every side.
    static let listPadding: CGFloat = LumenSpacing.md
    static let tileSize: CGFloat = 40
    static let glyphSize: CGFloat = 18
    static let nameSize: CGFloat = 14
    static let metaSize: CGFloat = 12
    static let metaSpacing: CGFloat = 2
    static let busyBarHeight: CGFloat = 2
    /// The hairline between rows in an attachment list.
    static let dividerHeight: CGFloat = 1
    /// Opacity of the brand border on a pressed or hovered attachment.
    static let highlightedBorder = 0.42
    /// Opacity of the muted fill on a pressed or hovered standalone attachment.
    static let highlightedFill = 0.5
    /// Opacity of the static brand bar under Reduce Motion.
    static let reducedMotionBar = 0.45
}

/// A file row: a leading tile, the filename on one truncated line, optional metadata, trailing
/// actions and an upload bar while `busy`.
///
/// With `action`, the tile, filename and metadata form one button (open the file with the platform
/// viewer in the action); trailing actions stay separate buttons. The filename and metadata read as
/// one element, and while busy it reports `busyLabel` as its value and frequent updates. The busy
/// bar sweeps in the reading direction and stays still under Reduce Motion.
public struct LumenAttachment<Leading: View, Trailing: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenAttachmentInList) private var inList
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .subheadline) private var tileSize: CGFloat = LumenAttachmentMetrics.tileSize
    @State private var highlighted = false

    private let name: String
    private let meta: String?
    private let icon: LumenIconSource?
    private let busy: Bool
    private let busyLabel: String
    private let action: (() -> Void)?
    private let leading: Leading
    private let trailing: Trailing

    /// An attachment with a custom leading view, such as a thumbnail, an avatar or a spinner, laid
    /// out as given. Give an image a 40-point frame and the small radius to match the icon tile.
    public init(
        _ name: String,
        meta: String? = nil,
        busy: Bool = false,
        busyLabel: String = "Uploading",
        action: (() -> Void)? = nil,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(name, meta: meta, icon: nil, busy: busy, busyLabel: busyLabel, action: action,
                  leading: leading(), trailing: trailing())
    }

    package init(_ name: String, meta: String?, icon: LumenIconSource?, busy: Bool, busyLabel: String,
                 action: (() -> Void)?, leading: Leading, trailing: Trailing) {
        self.name = name
        self.meta = meta.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        self.icon = icon
        self.busy = busy
        self.busyLabel = busyLabel
        self.action = action
        self.leading = leading
        self.trailing = trailing
    }

    private var hasTrailing: Bool { Trailing.self != EmptyView.self }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: inList ? 0 : theme.surfaceRadius(.md), style: .continuous)
        let border = theme.cardBorder(increasedContrast: contrast == .increased)
        let horizontal = inList ? LumenAttachmentMetrics.listPadding : LumenAttachmentMetrics.horizontalPadding
        HStack(spacing: 0) {
            main
                .padding(.vertical, inList ? LumenAttachmentMetrics.listPadding : LumenAttachmentMetrics.verticalPadding)
                .padding(.leading, horizontal)
                .padding(.trailing, hasTrailing ? LumenAttachmentMetrics.gap : horizontal)
            if hasTrailing {
                trailing
                    .foregroundStyle(theme.colors.inkMuted)
                    .environment(\.lumenControlContentColor, theme.colors.inkMuted)
                    .padding(.trailing, horizontal)
            }
        }
        .background(fill)
        .overlay(alignment: .bottom) {
            if busy { LumenAttachmentBusyBar() }
        }
        .clipShape(shape)
        .overlay {
            if !inList {
                shape.strokeBorder(highlighted ? theme.colors.brand.opacity(LumenAttachmentMetrics.highlightedBorder) : border,
                                   lineWidth: theme.appearance.borderWidth)
                    .allowsHitTesting(false)
            }
        }
        .accessibilityElement(children: .contain)
    }

    private var fill: Color {
        guard highlighted else { return inList ? .clear : theme.colors.surface }
        return inList
            ? theme.colors.surfaceMuted
            : lumenColorMix(theme.colors.surfaceMuted, LumenAttachmentMetrics.highlightedFill, theme.colors.surface)
    }

    @ViewBuilder private var main: some View {
        if let action {
            Button(action: action) {
                summary
            }
            .buttonStyle(LumenAttachmentPressStyle(highlighted: $highlighted))
            .accessibilityValue(Text(verbatim: busy ? busyLabel : ""))
            .lumenBusy(busy)
        } else {
            summary
                .accessibilityElement(children: .combine)
                .accessibilityValue(Text(verbatim: busy ? busyLabel : ""))
                .lumenBusy(busy)
        }
    }

    private var summary: some View {
        HStack(spacing: LumenAttachmentMetrics.gap) {
            if let icon {
                LumenGlyph(icon, size: LumenAttachmentMetrics.glyphSize, relativeTo: .subheadline, color: theme.colors.inkSoft)
                    .frame(width: tileSize, height: tileSize)
                    .background {
                        RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
                            .fill(theme.colors.surfaceMuted)
                    }
            } else {
                leading
            }
            VStack(alignment: .leading, spacing: LumenAttachmentMetrics.metaSpacing) {
                Text(verbatim: name)
                    .lumenFont(size: LumenAttachmentMetrics.nameSize, weight: .medium, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                    .lineLimit(1)
                    .truncationMode(.tail)
                if let meta {
                    Text(verbatim: meta)
                        .lumenFont(size: LumenAttachmentMetrics.metaSize, relativeTo: .caption)
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .contentShape(Rectangle())
    }
}

public extension LumenAttachment where Leading == EmptyView {
    /// An attachment whose leading tile shows an SF Symbol, a document when `systemName` is nil.
    /// `LumenIcons` adds the same initializer with a catalog `icon:`.
    init(
        _ name: String,
        meta: String? = nil,
        systemName: String? = nil,
        busy: Bool = false,
        busyLabel: String = "Uploading",
        action: (() -> Void)? = nil,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(name, meta: meta, icon: systemName.map(LumenIconSource.system) ?? .file, busy: busy,
                  busyLabel: busyLabel, action: action, leading: EmptyView(), trailing: trailing())
    }
}

public extension LumenAttachment where Leading == EmptyView, Trailing == EmptyView {
    /// An attachment with an icon tile and no trailing actions.
    init(
        _ name: String,
        meta: String? = nil,
        systemName: String? = nil,
        busy: Bool = false,
        busyLabel: String = "Uploading",
        action: (() -> Void)? = nil
    ) {
        self.init(name, meta: meta, icon: systemName.map(LumenIconSource.system) ?? .file, busy: busy,
                  busyLabel: busyLabel, action: action, leading: EmptyView(), trailing: EmptyView())
    }
}

/// Reports the pressed or hovered state to the attachment, which draws the highlight on its whole
/// frame, including the trailing actions outside the button.
private struct LumenAttachmentPressStyle: ButtonStyle {
    @Binding var highlighted: Bool

    func makeBody(configuration: Configuration) -> some View {
        LumenAttachmentPressBody(configuration: configuration, highlighted: $highlighted)
    }
}

private struct LumenAttachmentPressBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    @Binding var highlighted: Bool

    var body: some View {
        configuration.label
            .lumenHover($hovering)
            .lumenOnValueChange(of: isEnabled && (configuration.isPressed || hovering)) { highlighted = $0 }
    }
}

/// The 2-point upload bar: a 40%-wide brand highlight sweeping in the reading direction every 1.6
/// seconds, or a still brand bar at 45% under Reduce Motion.
private struct LumenAttachmentBusyBar: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        let brand = theme.colors.brand
        GeometryReader { proxy in
            if reduceMotion {
                Rectangle().fill(brand.opacity(LumenAttachmentMetrics.reducedMotionBar))
            } else {
                TimelineView(.animation) { context in
                    let width = proxy.size.width
                    let segment = width * LumenAttachmentSweep.widthFraction
                    let leadingOffset = LumenAttachmentSweep.offset(elapsed: context.date.timeIntervalSinceReferenceDate,
                                                                    width: width)
                    // Drawn in left-to-right geometry, so right-to-left layouts mirror the travel here.
                    let x = layoutDirection == .rightToLeft ? width - leadingOffset - segment : leadingOffset
                    LinearGradient(colors: [brand.opacity(0), brand, brand.opacity(0)], startPoint: .leading,
                                   endPoint: .trailing)
                        .frame(width: segment, height: proxy.size.height)
                        .offset(x: x)
                        .frame(width: width, height: proxy.size.height, alignment: .leading)
                }
                .environment(\.layoutDirection, .leftToRight)
            }
        }
        .frame(height: LumenAttachmentMetrics.busyBarHeight)
        .clipped()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

// MARK: - Attachment list

/// A framed list of attachments with hairline dividers between rows. Attachments inside drop their
/// own frame and use 12-point padding; the list clips them to its corners. Rows keep their actions,
/// and the list is a named container for assistive technologies.
public struct LumenAttachmentList<Content: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let content: Content

    public init(_ label: String, @ViewBuilder content: () -> Content) {
        self.label = label
        self.content = content()
    }

    public var body: some View {
        let radius = theme.surfaceRadius(.md)
        let borderWidth = theme.appearance.borderWidth
        let line = theme.cardBorder(increasedContrast: contrast == .increased)
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        VStack(spacing: 0) {
            // Each row draws its divider in a strip above itself, as the web's top border, so a busy
            // row's upload bar stays whole above the next divider.
            Group { content }
                .padding(.top, LumenAttachmentMetrics.dividerHeight)
                .overlay(alignment: .top) {
                    LumenHairline(color: line).allowsHitTesting(false)
                }
        }
        // The first row's divider tucks under the frame's top border and is clipped away.
        .padding(.top, -LumenAttachmentMetrics.dividerHeight)
        .environment(\.lumenAttachmentInList, true)
        .clipShape(RoundedRectangle(cornerRadius: max(radius - borderWidth, 0), style: .continuous))
        .padding(borderWidth)
        .background(shape.fill(theme.colors.surface))
        .overlay(shape.strokeBorder(line, lineWidth: borderWidth).allowsHitTesting(false))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
    }
}

// MARK: - Floating badge

/// `.ui-floating-badge` geometry and type.
enum LumenFloatingBadgeMetrics {
    static let minHeight: CGFloat = 24
    static let horizontalPadding: CGFloat = 9
    static let verticalPadding: CGFloat = 3
    static let ringWidth: CGFloat = 2
    static let fontSize: CGFloat = 11
    /// The examples place the badge 0.65rem past the anchor's top-trailing corner.
    static let outset: CGFloat = 10
}

/// Overlays a danger count pill on an anchor's top-trailing corner, such as an icon button or an
/// avatar. Counts above `max` read `99+`; zero is hidden unless `showZero`. The pill is decorative
/// by default, so put the count in the anchor's accessible name; pass `label` to make the pill an
/// element of its own. It never takes touches from the anchor.
public struct LumenFloatingBadge<Anchor: View>: View {
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .caption2) private var minHeight: CGFloat = LumenFloatingBadgeMetrics.minHeight

    private let count: Int
    private let max: Int
    private let showZero: Bool
    private let label: String?
    private let anchor: Anchor

    public init(count: Int, max: Int = 99, showZero: Bool = false, label: String? = nil,
                @ViewBuilder anchor: () -> Anchor) {
        self.count = count
        self.max = max
        self.showZero = showZero
        self.label = label.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        self.anchor = anchor()
    }

    public var body: some View {
        anchor.overlay(alignment: .topTrailing) {
            if let text = LumenFloatingBadgeCount.text(count: count, max: max, showZero: showZero, locale: locale) {
                badge(text)
                    // Negative padding hangs the pill past the corner and mirrors under right-to-left.
                    .padding(.top, -LumenFloatingBadgeMetrics.outset)
                    .padding(.trailing, -LumenFloatingBadgeMetrics.outset)
            }
        }
    }

    private func badge(_ text: String) -> some View {
        let ring = LumenFloatingBadgeMetrics.ringWidth
        return Text(verbatim: text)
            .lumenFont(size: LumenFloatingBadgeMetrics.fontSize, weight: .heavy, relativeTo: .caption2,
                       monospacedDigits: true)
            .foregroundStyle(theme.colors.onDanger)
            .lineLimit(1)
            .fixedSize()
            .padding(.horizontal, LumenFloatingBadgeMetrics.horizontalPadding)
            .padding(.vertical, LumenFloatingBadgeMetrics.verticalPadding)
            .frame(minWidth: minHeight - ring * 2, minHeight: minHeight - ring * 2)
            .background(Capsule().fill(theme.colors.danger))
            .padding(ring)
            // The canvas ring cuts the pill out of the anchor behind it.
            .background(Capsule().fill(theme.colors.canvas).lumenShadow(theme.depthShadow(.sm)))
            .allowsHitTesting(false)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: label ?? ""))
            .accessibilityHidden(label == nil)
    }
}

// MARK: - Stat group

/// How a stat sits in a `LumenStatGroup`: standalone stats size to their content, grouped stats fill
/// their grid cell, and divided stats also draw on the group's frame instead of their own.
enum LumenStatGroupPlacement: Sendable {
    case standalone
    case card
    case divided
}

private struct LumenStatGroupPlacementKey: EnvironmentKey {
    static let defaultValue = LumenStatGroupPlacement.standalone
}

extension EnvironmentValues {
    var lumenStatGroupPlacement: LumenStatGroupPlacement {
        get { self[LumenStatGroupPlacementKey.self] }
        set { self[LumenStatGroupPlacementKey.self] = newValue }
    }
}

/// A responsive grid of stats: as many columns of at least `minimumWidth` points as fit, stretched
/// to share the row, with a 16-point gap. With `dividers`, the stats share one framed surface split
/// by interior hairlines. Stats in a row share its height. The group is a named container; each stat
/// keeps its own summary.
public struct LumenStatGroup<Content: View>: View {
    @ScaledMetric(relativeTo: .body) private var textScale: CGFloat = 1
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let dividers: Bool
    private let minimumWidth: CGFloat
    private let content: Content

    public init(_ label: String, dividers: Bool = false, minimumWidth: CGFloat = 160,
                @ViewBuilder content: () -> Content) {
        self.label = label
        self.dividers = dividers
        self.minimumWidth = minimumWidth
        self.content = content()
    }

    public var body: some View {
        grid
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: label))
    }

    @ViewBuilder private var grid: some View {
        let cellMinimum = LumenStatGroupColumns.scaledMinimum(minimumWidth, scale: textScale)
        if dividers {
            let radius = theme.surfaceRadius(.lg)
            let borderWidth = theme.appearance.borderWidth
            let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
            LumenStatGroupLayout(minimumWidth: cellMinimum, spacing: 0) {
                Group { content }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    // Each stat draws hairlines just outside its top and leading edges, as the web
                    // box shadows do; those of the first row and column fall outside the clip.
                    .overlay(alignment: .top) {
                        LumenHairline(color: theme.colors.line)
                            .alignmentGuide(.top) { $0[.bottom] }
                            .allowsHitTesting(false)
                    }
                    .overlay(alignment: .leading) {
                        Rectangle().fill(theme.colors.line).frame(width: 1)
                            .alignmentGuide(.leading) { $0[.trailing] }
                            .allowsHitTesting(false)
                            .accessibilityHidden(true)
                    }
            }
            .environment(\.lumenStatGroupPlacement, .divided)
            .clipShape(RoundedRectangle(cornerRadius: max(radius - borderWidth, 0), style: .continuous))
            .padding(borderWidth)
            .background(shape.fill(theme.colors.surface))
            .overlay(shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                                        lineWidth: borderWidth).allowsHitTesting(false))
        } else {
            LumenStatGroupLayout(minimumWidth: cellMinimum, spacing: LumenStatGroupColumns.gap) {
                content
            }
            .environment(\.lumenStatGroupPlacement, .card)
        }
    }
}

/// `repeat(auto-fit, minmax(min(100%, minimumWidth), 1fr))`: equal columns, rows as tall as their
/// tallest item, and every item proposed its cell so it can fill it.
struct LumenStatGroupLayout: Layout {
    var minimumWidth: CGFloat
    var spacing: CGFloat

    private struct Grid {
        let columns: Int
        let columnWidth: CGFloat
        let rowHeights: [CGFloat]
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let grid = arrange(width: proposal.width, subviews: subviews)
        guard grid.columns > 0 else { return .zero }
        let width = CGFloat(grid.columns) * grid.columnWidth + CGFloat(grid.columns - 1) * spacing
        let height = grid.rowHeights.reduce(0, +) + CGFloat(max(grid.rowHeights.count - 1, 0)) * spacing
        return CGSize(width: proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let grid = arrange(width: bounds.width, subviews: subviews)
        guard grid.columns > 0 else { return }
        var y = bounds.minY
        for (row, height) in grid.rowHeights.enumerated() {
            for column in 0..<grid.columns {
                let index = row * grid.columns + column
                guard index < subviews.count else { break }
                let x = bounds.minX + CGFloat(column) * (grid.columnWidth + spacing)
                subviews[index].place(at: CGPoint(x: x, y: y),
                                      proposal: ProposedViewSize(width: grid.columnWidth, height: height))
            }
            y += height + spacing
        }
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> Grid {
        guard !subviews.isEmpty else { return Grid(columns: 0, columnWidth: 0, rowHeights: []) }
        let available = width.flatMap { $0.isFinite ? Swift.max($0, 0) : nil }
        let columns: Int
        let columnWidth: CGFloat
        if let available {
            columns = LumenStatGroupColumns.count(width: available, minimumWidth: minimumWidth, spacing: spacing,
                                                  itemCount: subviews.count)
            columnWidth = Swift.max((available - CGFloat(columns - 1) * spacing) / CGFloat(columns), 0)
        } else {
            // An unconstrained group lays every stat out in one row at its ideal width.
            columns = subviews.count
            let minimum = minimumWidth.isFinite && minimumWidth > 0 ? minimumWidth : LumenStatGroupColumns.defaultMinimumWidth
            columnWidth = subviews.map { $0.sizeThatFits(.unspecified).width }.reduce(minimum, Swift.max)
        }
        let rowHeights = stride(from: 0, to: subviews.count, by: columns).map { start in
            subviews[start..<Swift.min(start + columns, subviews.count)]
                .map { $0.sizeThatFits(ProposedViewSize(width: columnWidth, height: nil)).height }
                .max() ?? 0
        }
        return Grid(columns: columns, columnWidth: columnWidth, rowHeights: rowHeights)
    }
}

// MARK: - Steps

/// `.ui-steps` geometry and type.
enum LumenStepsMetrics {
    static let itemGap: CGFloat = 28
    static let columnGap: CGFloat = LumenSpacing.lg
    static let markerSize: CGFloat = 32
    static let markerPadding: CGFloat = 6
    static let markerFontSize: CGFloat = 14
    /// `(marker - 1.5rem) / 2` above the title, so the first title line centers on the marker.
    static let contentTopPadding: CGFloat = LumenSpacing.xs
    static let contentGap: CGFloat = LumenSpacing.sm
    static let titleSize: CGFloat = 16
    /// The leading SwiftUI adds to a 16-point line to reach the web's 1.5rem line height.
    static let titleLineSpacing: CGFloat = 5
    static let bodySize: CGFloat = 15
    /// The leading SwiftUI adds to a 15-point line to reach the web's 1.6 line height.
    static let bodyLineSpacing: CGFloat = 6
    static let railWidth: CGFloat = 2
    /// The rail starts and ends 0.375rem from the markers.
    static let railInset: CGFloat = 6
}

/// Numbered steps for documentation and quick starts; use `LumenStepper` for task progress.
///
/// Numbers start at `start` (values beyond one million either way fall back to 1). The `rail`
/// layout joins the markers with a vertical line. Titles are headings that assistive technologies
/// read with their displayed number, such as "3. Invite your team"; the visible markers are hidden
/// from them, as they would read the number twice. Every step is shown, even when ids repeat.
/// `content` adds views under each step's body text, such as a code block.
public struct LumenSteps<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .body) private var markerSize: CGFloat = LumenStepsMetrics.markerSize
    @ScaledMetric(relativeTo: .body) private var titleLineSpacing: CGFloat = LumenStepsMetrics.titleLineSpacing
    @ScaledMetric(relativeTo: .subheadline) private var bodyLineSpacing: CGFloat = LumenStepsMetrics.bodyLineSpacing

    let steps: [LumenStep]
    private let start: Int
    private let layout: LumenStepsLayout
    private let content: (LumenStep) -> Content

    public init(
        _ steps: [LumenStep],
        start: Int = 1,
        layout: LumenStepsLayout = .list,
        @ViewBuilder content: @escaping (LumenStep) -> Content
    ) {
        self.steps = steps
        self.start = LumenStepsNumbering.start(start)
        self.layout = layout
        self.content = content
    }

    /// The steps as drawn, each with its own number and identity.
    var rows: [LumenStepsRow] { LumenStepsNumbering.rows(steps, start: start) }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenStepsMetrics.itemGap) {
            ForEach(rows) { row in item(row) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
    }

    private func item(_ row: LumenStepsRow) -> some View {
        let step = row.step
        return HStack(alignment: .top, spacing: LumenStepsMetrics.columnGap) {
            marker(row.number)
            VStack(alignment: .leading, spacing: LumenStepsMetrics.contentGap) {
                Text(verbatim: step.title)
                    .lumenFont(size: LumenStepsMetrics.titleSize, weight: .semibold, relativeTo: .body)
                    .lineSpacing(titleLineSpacing)
                    .padding(.vertical, titleLineSpacing / 2)
                    .foregroundStyle(theme.colors.ink)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityLabel(Text(verbatim: row.accessibilityTitle))
                    .accessibilityAddTraits(.isHeader)
                Group {
                    if let body = step.body, !body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        Text(verbatim: body)
                            .lineSpacing(bodyLineSpacing)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    content(step)
                }
                .lumenFont(size: LumenStepsMetrics.bodySize, relativeTo: .subheadline)
                .foregroundStyle(theme.colors.inkSoft)
                // Default-tone LumenText reads the content color, so both match the web body's ink-soft.
                .environment(\.lumenControlContentColor, theme.colors.inkSoft)
            }
            .padding(.top, LumenStepsMetrics.contentTopPadding)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(alignment: .topLeading) {
            if layout == .rail && row.index < steps.count - 1 {
                rail
            }
        }
        .accessibilityElement(children: .contain)
    }

    private func marker(_ number: Int) -> some View {
        Text(verbatim: String(number))
            .lumenFont(size: LumenStepsMetrics.markerFontSize, weight: .bold, relativeTo: .subheadline,
                       monospacedDigits: true)
            .foregroundStyle(theme.colors.brand)
            .lineLimit(1)
            .fixedSize()
            .padding(.horizontal, LumenStepsMetrics.markerPadding)
            .frame(minWidth: markerSize, minHeight: markerSize)
            .background(Capsule().fill(theme.colors.surface))
            .overlay(Capsule().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
            .accessibilityHidden(true)
    }

    /// A rounded connector under the marker, from 6 points below it to 6 points above the next one.
    private var rail: some View {
        Capsule()
            .fill(theme.colors.line)
            .frame(width: LumenStepsMetrics.railWidth)
            .padding(.top, markerSize + LumenStepsMetrics.railInset)
            .padding(.bottom, LumenStepsMetrics.railInset - LumenStepsMetrics.itemGap)
            .frame(width: markerSize)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

public extension LumenSteps where Content == EmptyView {
    init(_ steps: [LumenStep], start: Int = 1, layout: LumenStepsLayout = .list) {
        self.init(steps, start: start, layout: layout) { _ in EmptyView() }
    }
}
