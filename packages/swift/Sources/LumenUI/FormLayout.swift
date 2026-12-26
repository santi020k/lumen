import SwiftUI

// Containers that arrange form fields: joined fields, titled sections, the closing actions row and
// lists of choices.

// MARK: - Joined frame

/// Cells in one rounded frame. The space between them shows the divider color, so every row and
/// column has the same hairline whatever its content draws.
///
/// Cells and dividers name their shape. A plain color background takes the shape of a rounded
/// background around it, such as this frame's edge or a card, which would round every cell.
struct LumenJoinedFrame<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    let fill: Color
    let divider: Color
    /// Puts every child on its own row.
    let stacked: Bool
    @ViewBuilder let content: Content

    var body: some View {
        let border = theme.controlBorderWidth
        let radius = theme.surfaceRadius(.md)
        LumenFieldSetLayout(gap: border, stacked: stacked) {
            // The modifiers apply to each child, and a child's span passes through them.
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(fill, in: Rectangle())
        }
        .background(divider, in: Rectangle())
        .clipShape(RoundedRectangle(cornerRadius: max(radius - border, 0), style: .continuous))
        .padding(border)
        .background(LumenFieldLook.restingEdge(theme), in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
}

/// `.ui-field-group` geometry: six columns, so fields take a full, half or third row.
struct LumenFieldSetLayout: Layout {
    static let columns = 6
    /// Fields that would get narrower than this take a row each.
    static let minimumCellWidth: CGFloat = 96

    let gap: CGFloat
    let stacked: Bool

    /// The child indices of each row. A nil width skips the narrow fallback.
    static func rows(spans: [LumenFieldSpan], width: CGFloat?, gap: CGFloat, stacked: Bool) -> [[Int]] {
        var rows: [[Int]] = []
        var row: [Int] = []
        var units = 0
        for (index, span) in spans.enumerated() {
            if !row.isEmpty, stacked || units + span.units > columns {
                rows.append(row)
                row = []
                units = 0
            }
            row.append(index)
            units += span.units
        }
        if !row.isEmpty { rows.append(row) }
        guard let width else { return rows }
        return rows.flatMap { row -> [[Int]] in
            let narrowest = widths(spans: row.map { spans[$0] }, width: width, gap: gap).min() ?? width
            return narrowest < minimumCellWidth ? row.map { [$0] } : [row]
        }
    }

    /// The cell widths of one row. Cells share the row in proportion to their spans, so a row that
    /// isn't full still reaches the frame's edge. Dividers land on whole points.
    static func widths(spans: [LumenFieldSpan], width: CGFloat, gap: CGFloat) -> [CGFloat] {
        guard width.isFinite else { return spans.map { _ in width } }
        let available = max(width - gap * CGFloat(max(spans.count - 1, 0)), 0)
        let total = spans.reduce(0) { $0 + $1.units }
        var taken = 0
        var edge: CGFloat = 0
        return spans.map { span in
            taken += span.units
            let next = taken == total ? available : (available * CGFloat(taken) / CGFloat(total)).rounded()
            defer { edge = next }
            return next - edge
        }
    }

    private struct Row {
        let indices: [Int]
        let widths: [CGFloat]
        let height: CGFloat
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
        let spans = subviews.map { $0[LumenFieldSpanKey.self] }
        return Self.rows(spans: spans, width: width, gap: gap, stacked: stacked).map { indices in
            let widths = Self.widths(spans: indices.map { spans[$0] }, width: width, gap: gap)
            let heights = zip(indices, widths).map { index, width in
                subviews[index].sizeThatFits(ProposedViewSize(width: width, height: nil)).height
            }
            return Row(indices: indices, widths: widths, height: heights.max() ?? 0)
        }
    }

    /// The width at which no cell is narrower than its natural width.
    private func naturalWidth(subviews: Subviews) -> CGFloat {
        let spans = subviews.map { $0[LumenFieldSpanKey.self] }
        return Self.rows(spans: spans, width: nil, gap: gap, stacked: stacked).map { indices -> CGFloat in
            let total = indices.reduce(0) { $0 + spans[$1].units }
            let cells = indices.map { index -> CGFloat in
                subviews[index].sizeThatFits(.unspecified).width * CGFloat(total) / CGFloat(spans[index].units)
            }
            return (cells.max() ?? 0) + gap * CGFloat(indices.count - 1)
        }.max() ?? 0
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? naturalWidth(subviews: subviews)
        let rows = arrange(width: width, subviews: subviews)
        return CGSize(width: width, height: rows.map(\.height).reduce(0, +) + gap * CGFloat(max(rows.count - 1, 0)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX
            for (index, width) in zip(row.indices, row.widths) {
                subviews[index].place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(width: width, height: row.height))
                x += width + gap
            }
            y += row.height + gap
        }
    }
}

// MARK: - Field set

/// Joins related fields, such as the lines of an address, in one rounded frame.
///
/// Each child is one cell. Lumen fields draw no frame of their own inside it: their label becomes a
/// caption in the cell, and the cell shows focus and errors. Wrap other controls in
/// `LumenFieldGroup` to label them. Fields take a full row unless `lumenFieldSpan(_:)` makes them
/// share one; narrow containers and accessibility text sizes give every field its own row.
///
/// `LumenFieldGroup` is the label, description and error around a single field.
public struct LumenFieldSet<Content: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenFieldVariant) private var variant
    @Environment(\.lumenTheme) private var theme
    private let legend: LumenTextContent?
    private let content: Content

    /// - Parameter legend: Names the group. It is drawn above the frame.
    public init(legend: LocalizedStringKey? = nil, @ViewBuilder content: () -> Content) {
        self.legend = legend.map(LumenTextContent.localized)
        self.content = content()
    }

    /// - Parameter legend: Names the group. It is drawn above the frame.
    public init(legend: LumenTextContent, @ViewBuilder content: () -> Content) {
        self.legend = legend
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if let legend { legend.text.lumenFieldLabel() }
            LumenJoinedFrame(fill: variant == .filled ? LumenFieldLook.tint(theme) : theme.colors.surface,
                             divider: LumenFieldLook.restingEdge(theme),
                             stacked: dynamicTypeSize.isAccessibilitySize) {
                content
                    .environment(\.lumenFieldSetScope, .cell)
                    .environment(\.lumenInsideFieldLabel, nil)
            }
        }
        .modifier(LumenNamedGroup(name: legend?.text))
        .transformPreference(LumenFieldReportKey.self) { $0 = LumenFieldReport() }
    }
}

// MARK: - Form section

/// A titled part of a form. The title and description sit beside the fields from 640 points of
/// width, and above them in narrower containers.
public struct LumenFormSection<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let title: LumenTextContent
    private let description: LumenTextContent?
    private let showsDivider: Bool
    private let content: Content

    /// - Parameter showsDivider: Draws a hairline under the section. Pass false for the last one.
    public init(_ title: LocalizedStringKey, description: LocalizedStringKey? = nil, showsDivider: Bool = true,
                @ViewBuilder content: () -> Content) {
        self.init(.localized(title), description: description.map(LumenTextContent.localized),
                  showsDivider: showsDivider, content: content)
    }

    /// - Parameter showsDivider: Draws a hairline under the section. Pass false for the last one.
    public init(_ title: LumenTextContent, description: LumenTextContent? = nil, showsDivider: Bool = true,
                @ViewBuilder content: () -> Content) {
        self.title = title
        self.description = description
        self.showsDivider = showsDivider
        self.content = content()
    }

    public var body: some View {
        LumenFormSectionLayout {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                title.text
                    .font(theme.font(.body, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)
                    .accessibilityAddTraits(.isHeader)
                if let description {
                    description.text
                        .font(theme.font(.callout, weight: .regular))
                        .foregroundStyle(theme.colors.inkSoft)
                }
            }
            VStack(alignment: .leading, spacing: LumenSpacing.lg) { content }
        }
        .padding(.vertical, LumenFormSectionMetrics.padding)
        .overlay(alignment: .bottom) {
            if showsDivider { LumenFormHairline() }
        }
        .modifier(LumenNamedGroup(name: title.text))
    }
}

/// `.ui-form-section` geometry.
enum LumenFormSectionMetrics {
    static let padding: CGFloat = 28
    static let columnGap: CGFloat = 40
    static let rowGap: CGFloat = 20
    static let minimumWidth: CGFloat = 640
    /// The share of the text column, 5 to 8 with the fields.
    static let textShare: CGFloat = 5 / 13
}

/// Places a section's text and fields in two columns, or in one when the container is narrow.
struct LumenFormSectionLayout: Layout {
    /// The widths of the text and field columns, or nil when they stack.
    static func columns(width: CGFloat?) -> (text: CGFloat, fields: CGFloat)? {
        guard let width, width >= LumenFormSectionMetrics.minimumWidth else { return nil }
        let available = width - LumenFormSectionMetrics.columnGap
        let text = available * LumenFormSectionMetrics.textShare
        return (text, width.isFinite ? available - text : width)
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> [CGRect] {
        guard subviews.count == 2 else { return [] }
        func size(_ index: Int, _ width: CGFloat?) -> CGSize {
            subviews[index].sizeThatFits(ProposedViewSize(width: width, height: nil))
        }
        if let columns = Self.columns(width: width) {
            return [CGRect(origin: .zero, size: size(0, columns.text)),
                    CGRect(origin: CGPoint(x: columns.text + LumenFormSectionMetrics.columnGap, y: 0),
                           size: size(1, columns.fields))]
        }
        let text = size(0, width)
        return [CGRect(origin: .zero, size: text),
                CGRect(origin: CGPoint(x: 0, y: text.height + LumenFormSectionMetrics.rowGap), size: size(1, width))]
    }

    /// The section fills the width it is offered, so its divider and columns don't follow its content.
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let frames = arrange(width: proposal.width, subviews: subviews)
        return CGSize(width: proposal.width ?? frames.map(\.maxX).max() ?? 0, height: frames.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (subview, frame) in zip(subviews, arrange(width: proposal.width, subviews: subviews)) {
            subview.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                          proposal: ProposedViewSize(width: frame.width, height: frame.height))
        }
    }
}

// MARK: - Form actions

/// The buttons that end a form, with an optional status such as "Saved" at the start of the row.
/// Everything wraps when the row runs out of space.
///
/// ```swift
/// ScrollView { fields }
///     .safeAreaInset(edge: .bottom, spacing: 0) {
///         LumenFormActions(status: status, sticky: true) { saveButton }
///     }
/// ```
public struct LumenFormActions<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let status: String
    private let sticky: Bool
    private let content: Content

    /// - Parameters:
    ///   - status: Text at the start of the row. VoiceOver announces its changes politely.
    ///   - sticky: Draws the canvas and a top hairline for a bar that stays in place, such as a
    ///     bottom safe area inset. The host still places the bar.
    ///   - content: The buttons, in reading order.
    public init(status: String? = nil, sticky: Bool = false, @ViewBuilder content: () -> Content) {
        self.status = status ?? ""
        self.sticky = sticky
        self.content = content()
    }

    public var body: some View {
        LumenFormActionsLayout(spacing: LumenSpacing.sm, hasStatus: !status.isEmpty) {
            Text(verbatim: status)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(theme.colors.inkSoft)
                .accessibilityHidden(status.isEmpty)
                .lumenAnnouncesChanges(of: status)
            content
        }
        .padding(.top, sticky ? LumenSpacing.md : LumenSpacing.xs)
        .padding(.bottom, sticky ? LumenSpacing.md : 0)
        .padding(.horizontal, sticky ? LumenSpacing.lg : 0)
        .background {
            if sticky { theme.colors.canvas.ignoresSafeArea(edges: .bottom) }
        }
        .overlay(alignment: .top) {
            if sticky { LumenFormHairline() }
        }
    }
}

private struct LumenFormHairline: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        Rectangle().fill(theme.colors.line).frame(height: theme.controlBorderWidth).accessibilityHidden(true)
    }
}

/// Places the status, always the first child, at the start and the buttons at the end. When they
/// don't share a row the status takes its own, and the buttons wrap below it, still at the end.
struct LumenFormActionsLayout: Layout {
    /// Absorbs rounding, so a row measured at its natural width doesn't wrap.
    private static let tolerance: CGFloat = 0.5

    let spacing: CGFloat
    let hasStatus: Bool

    struct Arrangement: Equatable {
        /// Whether the status takes a row of its own above the buttons.
        let statusAbove: Bool
        /// The button indices of each row, counted without the status.
        let rows: [[Int]]
    }

    /// Without a status, `statusWidth` is nil.
    static func arrange(statusWidth: CGFloat?, buttonWidths: [CGFloat], width: CGFloat, spacing: CGFloat) -> Arrangement {
        let buttons = buttonWidths.reduce(0, +) + spacing * CGFloat(max(buttonWidths.count - 1, 0))
        let status = statusWidth.map { $0 + (buttonWidths.isEmpty ? 0 : spacing) } ?? 0
        if status + buttons <= width + tolerance {
            return Arrangement(statusAbove: false, rows: [Array(buttonWidths.indices)])
        }
        var rows: [[Int]] = []
        var row: [Int] = []
        var used: CGFloat = 0
        for (index, buttonWidth) in buttonWidths.enumerated() {
            if !row.isEmpty, used + spacing + buttonWidth > width + tolerance {
                rows.append(row)
                row = []
                used = 0
            }
            used += (row.isEmpty ? 0 : spacing) + buttonWidth
            row.append(index)
        }
        if !row.isEmpty { rows.append(row) }
        return Arrangement(statusAbove: statusWidth != nil, rows: rows)
    }

    /// Frames for the status and then each button, for a row that ends at `width`.
    private func frames(width: CGFloat, subviews: Subviews) -> (frames: [CGRect], height: CGFloat) {
        guard let status = subviews.first else { return ([], 0) }
        let buttons = subviews.dropFirst().map { $0.sizeThatFits(ProposedViewSize(width: width, height: nil)) }
        let natural = hasStatus ? status.sizeThatFits(.unspecified) : .zero
        let arrangement = Self.arrange(statusWidth: hasStatus ? natural.width : nil, buttonWidths: buttons.map(\.width),
                                       width: width, spacing: spacing)
        let statusSize = arrangement.statusAbove
            ? status.sizeThatFits(ProposedViewSize(width: width, height: nil)) : natural
        var frames = [CGRect(origin: .zero, size: statusSize)] + buttons.map { CGRect(origin: .zero, size: $0) }
        var y = arrangement.statusAbove ? statusSize.height + spacing : 0
        for (position, row) in arrangement.rows.enumerated() {
            if position > 0 { y += spacing }
            let sharesRow = !arrangement.statusAbove && position == 0
            let height = max(row.map { buttons[$0].height }.max() ?? 0, sharesRow ? statusSize.height : 0)
            if sharesRow { frames[0].origin.y = y + (height - statusSize.height) / 2 }
            var x = width - row.reduce(0) { $0 + buttons[$1].width } - spacing * CGFloat(max(row.count - 1, 0))
            for index in row {
                frames[index + 1].origin = CGPoint(x: x, y: y + (height - buttons[index].height) / 2)
                x += buttons[index].width + spacing
            }
            y += height
        }
        return (frames, y)
    }

    private func naturalWidth(subviews: Subviews) -> CGFloat {
        let widths = subviews.dropFirst(hasStatus ? 0 : 1).map { $0.sizeThatFits(.unspecified).width }
        return widths.reduce(0, +) + spacing * CGFloat(max(widths.count - 1, 0))
    }

    /// The row fills the width it is offered, so the buttons reach its end.
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let natural = naturalWidth(subviews: subviews)
        let width = proposal.width ?? natural
        // An unbounded row measures its height at its natural width.
        return CGSize(width: width, height: frames(width: width.isFinite ? width : natural, subviews: subviews).height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (subview, frame) in zip(subviews, frames(width: bounds.width, subviews: subviews).frames) {
            subview.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                          proposal: ProposedViewSize(width: frame.width, height: frame.height))
        }
    }
}

// MARK: - Choice list

#if os(iOS) || os(macOS) || os(visionOS)
/// Selection cards as rows in one frame, with the check or radio mark at the end of each row.
///
/// Put `LumenCheckboxCard` views or one `LumenRadioCardGroup` in it. With a `legend`, the radio group
/// keeps its label for assistive technologies and doesn't draw it again.
public struct LumenChoiceList<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let legend: LumenTextContent?
    private let content: Content

    /// - Parameter legend: Names the group. It is drawn above the frame.
    public init(legend: LocalizedStringKey? = nil, @ViewBuilder content: () -> Content) {
        self.legend = legend.map(LumenTextContent.localized)
        self.content = content()
    }

    /// - Parameter legend: Names the group. It is drawn above the frame.
    public init(legend: LumenTextContent, @ViewBuilder content: () -> Content) {
        self.legend = legend
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if let legend { legend.text.lumenFieldLabel() }
            LumenJoinedFrame(fill: theme.colors.surface, divider: theme.colors.line, stacked: true) {
                content.environment(\.lumenChoiceListScope, LumenChoiceListScope(hasLegend: legend != nil))
            }
        }
        .modifier(LumenNamedGroup(name: legend?.text))
    }
}
#endif
