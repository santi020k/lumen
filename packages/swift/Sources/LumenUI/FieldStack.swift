import SwiftUI

// One field's label, control and message, arranged for the surrounding label placement, and the cell
// a field draws inside a LumenFieldSet.

/// The arrangement a field's parts take.
enum LumenFieldArrangement: Equatable, Sendable {
    case top
    case inside
    case start
    /// A captioned cell of a `LumenFieldSet`, whatever the surrounding placement.
    case cell

    /// `labelOnTop` is for controls without a single frame, such as code cells and date ranges.
    static func resolve(placement: LumenLabelPlacement, scope: LumenFieldSetScope?, labelOnTop: Bool) -> Self {
        if scope == .cell { return .cell }
        guard scope == nil, !labelOnTop else { return .top }
        switch placement {
        case .top: return .top
        case .inside: return .inside
        case .start: return .start
        }
    }
}

/// Arranges a field's label, control, description and message.
///
/// `control` and `footer` can hold several views, which stack like the views around them. When the
/// control turns out to draw no shared frame, such as a checkbox, a segmented control or a native
/// macOS picker, the label returns above it.
struct LumenFieldStack<Control: View, Footer: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenLabelPlacement) private var placement
    @Environment(\.lumenTheme) private var theme
    /// Starts false, so framed fields never move after their first layout.
    @State private var unframed = false
    private let label: LumenFieldLabel
    private let description: LumenTextContent?
    private let spacing: CGFloat
    private let labelOnTop: Bool
    private let namesContent: Bool
    private let control: Control
    private let footer: Footer

    /// - Parameters:
    ///   - description: Drawn between the label and the control on top, and below the control otherwise.
    ///   - labelOnTop: Keeps the label on top for controls without a single frame.
    ///   - namesContent: Names the field's group after a label drawn inside the frame. Leave it false
    ///     when the control already carries the label as its accessible name.
    init(_ label: LumenFieldLabel, description: LumenTextContent? = nil, spacing: CGFloat = LumenSpacing.sm,
         labelOnTop: Bool = false, namesContent: Bool = false,
         @ViewBuilder control: () -> Control, @ViewBuilder footer: () -> Footer) {
        self.label = label
        self.description = description
        self.spacing = spacing
        self.labelOnTop = labelOnTop
        self.namesContent = namesContent
        self.control = control()
        self.footer = footer()
    }

    var body: some View {
        arranged
            .modifier(LumenFieldCell())
            // An enclosing label must not treat this field's frame as its own.
            .transformPreference(LumenFieldReportKey.self) { $0.framed = false }
    }

    @ViewBuilder private var arranged: some View {
        switch LumenFieldArrangement.resolve(placement: placement, scope: scope, labelOnTop: labelOnTop) {
        case .top:
            VStack(alignment: .leading, spacing: spacing) {
                topLabel
                helper
                control.environment(\.lumenInsideFieldLabel, nil)
                footer
            }
        case .inside:
            VStack(alignment: .leading, spacing: spacing) {
                if unframed { topLabel }
                control.environment(\.lumenInsideFieldLabel, label)
                helper
                footer
            }
            .modifier(LumenFieldFrameWatcher(unframed: $unframed))
            .modifier(LumenNamedGroup(name: namesContent ? groupName : nil))
        case .start:
            LumenStartLabelLayout(controlHeight: LumenFieldMetrics.minHeight(.md, density: density), spacing: spacing,
                                  stacked: unframed || dynamicTypeSize.isAccessibilitySize) {
                topLabel
                VStack(alignment: .leading, spacing: spacing) {
                    control.environment(\.lumenInsideFieldLabel, nil)
                    helper
                    footer
                }
            }
            .modifier(LumenFieldFrameWatcher(unframed: $unframed))
        case .cell:
            VStack(alignment: .leading, spacing: 0) {
                LumenFieldCaptionLabel(label: label)
                    .padding(.top, LumenFieldCellMetrics.labelTop)
                    .padding(.horizontal, LumenFieldCellMetrics.padding)
                    .padding(.bottom, LumenFieldCellMetrics.labelBottom(framed: !unframed,
                                                                        largeText: dynamicTypeSize.isAccessibilitySize))
                control
                    .environment(\.lumenInsideFieldLabel, nil)
                    .padding(.horizontal, unframed ? LumenFieldCellMetrics.padding : 0)
                    .padding(.bottom, unframed ? LumenFieldCellMetrics.bottom : 0)
                Group {
                    helper
                    footer
                }
                .modifier(LumenFieldCellInset())
            }
            .modifier(LumenFieldFrameWatcher(unframed: $unframed))
        }
    }

    /// A label back on top is read on its own, so the group goes unnamed.
    private var groupName: Text { unframed ? Text(verbatim: "") : label.accessibilityText }

    private var topLabel: some View {
        HStack(spacing: LumenSpacing.xs) {
            label.content.text
                .lumenFieldLabel()
            if label.required { LumenRequiredMark() }
        }
    }

    @ViewBuilder private var helper: some View {
        if let description {
            description.text
                .font(theme.font(.caption, weight: .regular))
                .foregroundStyle(theme.colors.inkMuted)
        }
    }
}

/// Learns whether the content draws a shared field frame.
private struct LumenFieldFrameWatcher: ViewModifier {
    @Binding var unframed: Bool

    func body(content: Content) -> some View {
        content.backgroundPreferenceValue(LumenFieldReportKey.self) { report in
            Color.clear
                .onAppear { unframed = !report.framed }
                .lumenOnValueChange(of: report.framed) { unframed = !$0 }
        }
    }
}

/// Groups content for assistive technologies, under `name` when there is one.
struct LumenNamedGroup: ViewModifier {
    let name: Text?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let name {
            content.accessibilityElement(children: .contain).accessibilityLabel(name)
        } else {
            content.accessibilityElement(children: .contain)
        }
    }
}

// MARK: - Leading labels

/// `.ui-field` geometry with a leading label: a 10rem label column, a 1.25rem gap and a 25rem
/// container before the label moves above the control.
enum LumenStartLabelMetrics {
    static let labelWidth: CGFloat = 160
    static let gap: CGFloat = 20
    static let minimumWidth: CGFloat = 400
}

/// Places a label beside the rest of its field, centered on the control's first row, and above it
/// when the container is narrow or `stacked`. One layout serves both, so resizing keeps focus.
struct LumenStartLabelLayout: Layout {
    let controlHeight: CGFloat
    let spacing: CGFloat
    let stacked: Bool

    static func isBeside(width: CGFloat?, stacked: Bool) -> Bool {
        guard !stacked, let width else { return false }
        return width >= LumenStartLabelMetrics.minimumWidth
    }

    /// The label and field frames for a width, given how tall each is at the width it gets.
    /// A nil width asks for the natural size.
    static func frames(width: CGFloat?, stacked: Bool, controlHeight: CGFloat, spacing: CGFloat,
                       labelSize: (CGFloat?) -> CGSize, fieldSize: (CGFloat?) -> CGSize) -> [CGRect] {
        guard let width, isBeside(width: width, stacked: stacked) else {
            let label = labelSize(width)
            return [CGRect(origin: .zero, size: label),
                    CGRect(origin: CGPoint(x: 0, y: label.height + spacing), size: fieldSize(width))]
        }
        let label = labelSize(LumenStartLabelMetrics.labelWidth)
        let x = LumenStartLabelMetrics.labelWidth + LumenStartLabelMetrics.gap
        return [CGRect(origin: CGPoint(x: 0, y: max((controlHeight - label.height) / 2, 0)), size: label),
                CGRect(origin: CGPoint(x: x, y: 0), size: fieldSize(width - x))]
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> [CGRect] {
        guard subviews.count == 2 else { return [] }
        return Self.frames(width: width, stacked: stacked, controlHeight: controlHeight, spacing: spacing,
                           labelSize: { subviews[0].sizeThatFits(ProposedViewSize(width: $0, height: nil)) },
                           fieldSize: { subviews[1].sizeThatFits(ProposedViewSize(width: $0, height: nil)) })
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let frames = arrange(width: proposal.width, subviews: subviews)
        return CGSize(width: frames.map(\.maxX).max() ?? 0, height: frames.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        // The proposal that sized the field, so both passes agree on the arrangement.
        let frames = arrange(width: proposal.width, subviews: subviews)
        for (subview, frame) in zip(subviews, frames) {
            subview.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                          proposal: ProposedViewSize(width: frame.width, height: frame.height))
        }
    }
}

// MARK: - Field set cells

enum LumenFieldCellMetrics {
    static let padding: CGFloat = LumenSpacing.md
    static let labelTop: CGFloat = LumenSpacing.sm
    static let bottom: CGFloat = LumenSpacing.sm
    static let focusWidth: CGFloat = 2
    static let invalidWidth: CGFloat = 1.5

    /// The control keeps its full hit target and centers a shorter line in it, so its transparent
    /// top edge overlaps the caption. Accessibility text sizes fill the target and don't overlap.
    static func labelBottom(framed: Bool, largeText: Bool) -> CGFloat {
        if framed { return largeText ? 0 : -LumenSpacing.sm }
        return LumenSpacing.xs
    }
}

/// The inset ring of a cell: brand for focus, danger for an error, and a wider danger for both.
struct LumenFieldCellRing: Equatable {
    let color: Color
    let width: CGFloat

    static func resolve(theme: LumenTheme, report: LumenFieldReport) -> Self? {
        if report.focused {
            return Self(color: report.invalid ? theme.colors.danger : theme.colors.brand,
                        width: LumenFieldCellMetrics.focusWidth)
        }
        return report.invalid ? Self(color: theme.colors.danger, width: LumenFieldCellMetrics.invalidWidth) : nil
    }
}

/// Draws a field's cell when it is a direct child of a `LumenFieldSet`: the cell fills its place in
/// the row and shows the state of the fields inside it. Elsewhere it changes nothing.
struct LumenFieldCell: ViewModifier {
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenTheme) private var theme

    @ViewBuilder
    func body(content: Content) -> some View {
        if scope == .cell {
            content
                .environment(\.lumenFieldSetScope, .content)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .backgroundPreferenceValue(LumenFieldReportKey.self) { report in
                    report.muted ? theme.colors.surfaceMuted : Color.clear
                }
                .overlayPreferenceValue(LumenFieldReportKey.self) { report in
                    if let ring = LumenFieldCellRing.resolve(theme: theme, report: report) {
                        Rectangle().strokeBorder(ring.color, lineWidth: ring.width)
                            .allowsHitTesting(false)
                            .accessibilityHidden(true)
                    }
                }
        } else {
            content
        }
    }
}

/// Insets messages, results and unframed controls from the edges of a field set cell. Elsewhere it
/// changes nothing.
struct LumenFieldCellInset: ViewModifier {
    @Environment(\.lumenFieldSetScope) private var scope

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, scope == nil ? 0 : LumenFieldCellMetrics.padding)
            .padding(.bottom, scope == nil ? 0 : LumenFieldCellMetrics.bottom)
    }
}

/// Gives an unframed row the padding and height of a field set cell. Elsewhere it changes nothing.
struct LumenFieldCellRow: ViewModifier {
    @Environment(\.lumenFieldSetScope) private var scope

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, scope == nil ? 0 : LumenFieldCellMetrics.padding)
            .frame(minHeight: scope == nil ? nil : LumenQuietControlMetrics.hitTarget)
    }
}
