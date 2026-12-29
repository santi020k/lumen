import SwiftUI

// SwiftUI ports of the Astro summary charts. Plots are decorative to assistive technology; every
// plotted value also appears as visible text in a legend or value list beside the plot.

public enum LumenDataLegendOrientation: Sendable {
    case vertical
    case horizontal
}

/// A legend of color swatches, visible labels and values. Entries without a label are skipped, and
/// the legend draws nothing when no entry remains.
public struct LumenDataLegend: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    @ScaledMetric(relativeTo: .footnote) private var swatch: CGFloat = 10

    private let label: String
    private let items: [LumenDataLegendItem]
    private let orientation: LumenDataLegendOrientation
    private let suppliedLabels: LumenChartLabels

    public init(label: String, items: [LumenDataLegendItem], orientation: LumenDataLegendOrientation = .vertical, labels: LumenChartLabels = .english) {
        self.label = label
        self.items = items
        self.orientation = orientation
        self.suppliedLabels = labels
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let entries = Array(items.filter { lumenSummaryHasLabel($0.label) }.enumerated())
        if !entries.isEmpty {
            Group {
                switch orientation {
                case .vertical:
                    VStack(alignment: .leading, spacing: LumenSpacing.xs + 2) {
                        ForEach(entries, id: \.offset) { pair in entry(pair.element, index: pair.offset, labels: labels) }
                    }
                case .horizontal:
                    LumenChartLegendLayout(horizontalSpacing: LumenSpacing.lg, verticalSpacing: LumenSpacing.xs + 2) {
                        ForEach(entries, id: \.offset) { pair in entry(pair.element, index: pair.offset, labels: labels) }
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
        }
    }

    private func entry(_ item: LumenDataLegendItem, index: Int, labels: LumenChartLabels) -> some View {
        let shape = RoundedRectangle(cornerRadius: swatch / 4, style: .continuous)
        return HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
            Group {
                if item.muted {
                    shape.fill(theme.colors.surfaceMuted).overlay { shape.strokeBorder(theme.colors.line, lineWidth: 1) }
                } else {
                    shape.fill(theme.chartColor(resolvedLumenChartTone(item.tone, index: index)))
                }
            }
            .frame(width: swatch, height: swatch)
            .accessibilityHidden(true)
            Text(item.label)
                .font(theme.font(.footnote, weight: .regular))
                .foregroundStyle(theme.colors.ink)
                .fixedSize(horizontal: false, vertical: true)
            Text(lumenDataLegendText(item.value, format: labels.formatValue, notAvailable: labels.notAvailable))
                .font(theme.font(.footnote, weight: .semibold))
                .monospacedDigit()
                .foregroundStyle(theme.colors.inkSoft)
                .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }
}

/// The empty or invalid message shared by the summary charts.
struct LumenSummaryChartMessage: View {
    @Environment(\.lumenTheme) private var theme
    let text: String

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        Text(text)
            .font(theme.font(.footnote, weight: .regular))
            .foregroundStyle(theme.colors.inkMuted)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(LumenSpacing.lg)
            .overlay { shape.strokeBorder(theme.colors.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])) }
    }
}

// MARK: - Waffle

/// A ten by ten grid where each cell is one percent of the whole. Parts receive whole cells with the
/// largest remainder method; a `total` above the sum leaves an outlined remainder.
public struct LumenWaffleChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: String
    private let data: [LumenSummaryDatum]
    private let total: Double?
    private let description: String?
    private let remainderLabel: String
    private let showLegend: Bool
    private let suppliedLabels: LumenChartLabels

    public init(label: String, data: [LumenSummaryDatum], total: Double? = nil, description: String? = nil,
                remainderLabel: String = "Remaining", showLegend: Bool = true, labels: LumenChartLabels = .english) {
        self.label = label
        self.data = data
        self.total = total
        self.description = description
        self.remainderLabel = remainderLabel
        self.showLegend = showLegend
        self.suppliedLabels = labels
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let model = lumenWaffleModel(data, total: total)
        let legend = legendItems(model, labels: labels)
        let summary = model.status == .ready
            ? legend.map { "\($0.label): \(lumenDataLegendText($0.value, format: labels.formatValue, notAvailable: labels.notAvailable))" }.joined(separator: "; ")
            : (model.status == .empty ? labels.empty : labels.invalidData)
        LumenChartFrame(label: label, heading: label, description: description, summary: summary) {
            if model.status == .ready {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .center, spacing: LumenSpacing.lg) {
                        grid(model).frame(width: 160, height: 160)
                        if showLegend { LumenDataLegend(label: label, items: legend, labels: labels).frame(minWidth: 140) }
                    }
                    VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                        grid(model).aspectRatio(1, contentMode: .fit).frame(maxWidth: 256)
                        if showLegend { LumenDataLegend(label: label, items: legend, labels: labels) }
                    }
                }
            } else {
                LumenSummaryChartMessage(text: model.status == .empty ? labels.empty : labels.invalidData)
            }
        }
    }

    private func legendItems(_ model: LumenWaffleModel, labels: LumenChartLabels) -> [LumenDataLegendItem] {
        let describe = { (value: Double, share: Double) in "\(labels.formatValue(value)) (\(lumenSummaryPercent(share, locale: locale)))" }
        var items = model.rows.enumerated().map { index, row in
            LumenDataLegendItem(row.label, text: describe(row.value, row.share), tone: row.tone, id: "\(index)")
        }
        if model.unfilled > 0, model.remainder > 0 {
            items.append(LumenDataLegendItem(remainderLabel, text: describe(model.remainder, model.remainder / model.total), muted: true, id: "remainder"))
        }
        return items
    }

    private func grid(_ model: LumenWaffleModel) -> some View {
        let fills: [Color?] = model.rows.flatMap { row in Array(repeating: theme.chartColor(row.tone), count: row.cells) }
            + Array(repeating: nil, count: model.unfilled)
        return Canvas { context, size in
            let gap: CGFloat = 3
            let cell: CGFloat = max(0, (min(size.width, size.height) - gap * 9) / 10)
            for (index, fill) in fills.prefix(lumenWaffleCellCount).enumerated() {
                let rect = CGRect(x: CGFloat(index % 10) * (cell + gap), y: CGFloat(index / 10) * (cell + gap), width: cell, height: cell)
                let path = Path(roundedRect: rect, cornerRadius: 2, style: .continuous)
                if let fill {
                    context.fill(path, with: .color(fill))
                } else {
                    context.fill(path, with: .color(theme.colors.surfaceMuted))
                    context.stroke(Path(roundedRect: rect.insetBy(dx: 0.5, dy: 0.5), cornerRadius: 2, style: .continuous), with: .color(theme.colors.line), lineWidth: 1)
                }
            }
        }
        .accessibilityHidden(true)
    }
}

// MARK: - Slope

/// Before and after values per category on one shared vertical domain, joined by a line.
public struct LumenSlopeChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: String
    private let data: [LumenSlopeDatum]
    private let domain: ClosedRange<Double>?
    private let description: String?
    private let beforeLabel: String
    private let afterLabel: String
    private let showLegend: Bool
    private let height: CGFloat
    private let suppliedLabels: LumenChartLabels

    /// - Parameter domain: A fixed shared domain. A domain that clips a value is invalid.
    public init(label: String, data: [LumenSlopeDatum], domain: ClosedRange<Double>? = nil, description: String? = nil,
                beforeLabel: String = "Before", afterLabel: String = "After", showLegend: Bool = true,
                height: CGFloat = 200, labels: LumenChartLabels = .english) {
        self.label = label
        self.data = data
        self.domain = domain
        self.description = description
        self.beforeLabel = beforeLabel
        self.afterLabel = afterLabel
        self.showLegend = showLegend
        self.height = height
        self.suppliedLabels = labels
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let model = lumenSlopeModel(data, domain: domain)
        let format = { (value: Double?) in value.map(labels.formatValue) ?? labels.notAvailable }
        let summary = switch model.status {
        case .ready: model.rows.map { "\($0.label): \(beforeLabel) \(format($0.before)), \(afterLabel) \(format($0.after))" }.joined(separator: "; ")
        case .empty: labels.empty
        case .invalid: labels.invalidData
        }
        LumenChartFrame(label: label, heading: label, description: description, summary: summary) {
            if model.status == .ready {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    plot(model, labels: labels)
                    if showLegend {
                        LumenDataLegend(label: label, items: model.rows.enumerated().map { index, row in
                            LumenDataLegendItem(row.label, text: "\(format(row.before)) → \(format(row.after))", tone: row.tone, id: "\(index)")
                        }, labels: labels)
                    }
                }
            } else {
                LumenSummaryChartMessage(text: model.status == .empty ? labels.empty : labels.invalidData)
            }
        }
    }

    private func plot(_ model: LumenSlopeModel, labels: LumenChartLabels) -> some View {
        let gutter: CGFloat = 48
        let inset: CGFloat = 8
        let caption = theme.font(.caption, weight: .regular)
        return VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack {
                Text(beforeLabel)
                Spacer(minLength: LumenSpacing.sm)
                Text(afterLabel)
            }
            .font(theme.font(.caption, weight: .semibold))
            .foregroundStyle(theme.colors.inkSoft)
            .padding(.leading, gutter)
            HStack(spacing: 0) {
                VStack(alignment: .trailing) {
                    Text(labels.formatValue(model.domain.upperBound))
                    Spacer(minLength: 0)
                    Text(labels.formatValue(model.domain.lowerBound))
                }
                .font(caption)
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .foregroundStyle(theme.colors.inkMuted)
                .padding(.trailing, LumenSpacing.sm)
                .frame(width: gutter, alignment: .trailing)
                Canvas { context, size in
                    let left = inset
                    let right = max(left, size.width - inset)
                    let span: CGFloat = max(0, size.height - inset * 2)
                    let y = { (position: Double) -> CGFloat in inset + CGFloat(position) * span }
                    for x in [left, right] {
                        context.stroke(Path { $0.move(to: CGPoint(x: x, y: inset)); $0.addLine(to: CGPoint(x: x, y: size.height - inset)) },
                                       with: .color(theme.colors.line), lineWidth: 1)
                    }
                    for row in model.rows {
                        let color = theme.chartColor(row.tone)
                        if let before = row.beforePosition, let after = row.afterPosition {
                            context.stroke(Path { $0.move(to: CGPoint(x: left, y: y(before))); $0.addLine(to: CGPoint(x: right, y: y(after))) },
                                           with: .color(color), style: StrokeStyle(lineWidth: 2, lineCap: .round))
                        }
                        for (x, position) in [(left, row.beforePosition), (right, row.afterPosition)] {
                            guard let position else { continue }
                            let dot = Path(ellipseIn: CGRect(x: x - 5, y: y(position) - 5, width: 10, height: 10))
                            context.fill(dot, with: .color(color))
                            context.stroke(dot, with: .color(theme.colors.surface), lineWidth: 2)
                        }
                    }
                }
            }
            .frame(height: height)
        }
        .frame(maxWidth: 360, alignment: .leading)
        .accessibilityHidden(true)
    }
}

// MARK: - Radar

/// One spoke per value around a shared maximum, with a numbered list of exact values.
public struct LumenRadarChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: String
    private let data: [LumenSummaryDatum]
    private let max: Double?
    private let description: String?
    private let emptyLabel: String
    private let tone: LumenChartTone
    private let suppliedLabels: LumenChartLabels

    /// - Parameters:
    ///   - data: Three or more finite values.
    ///   - max: The value at the outer ring. Defaults to 100; values clamp to zero through `max`.
    public init(label: String, data: [LumenSummaryDatum], max: Double? = nil, description: String? = nil,
                emptyLabel: String = "Not enough data to draw this chart.", tone: LumenChartTone = .series1,
                labels: LumenChartLabels = .english) {
        self.label = label
        self.data = data
        self.max = max
        self.description = description
        self.emptyLabel = emptyLabel
        self.tone = tone
        self.suppliedLabels = labels
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let model = lumenRadarModel(data, max: max)
        let summary = model.valid
            ? model.axes.map { "\($0.label): \(labels.formatValue($0.value)) / \(labels.formatValue(model.max))" }.joined(separator: "; ")
            : emptyLabel
        LumenChartFrame(label: label, heading: label, description: description, summary: summary) {
            if model.valid {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .center, spacing: LumenSpacing.lg) {
                        plot(model).frame(width: 220, height: 220)
                        values(model, labels: labels).frame(minWidth: 160)
                    }
                    VStack(alignment: .leading, spacing: LumenSpacing.md) {
                        plot(model).aspectRatio(1, contentMode: .fit).frame(maxWidth: 320).frame(maxWidth: .infinity)
                        values(model, labels: labels)
                    }
                }
            } else {
                LumenSummaryChartMessage(text: emptyLabel)
            }
        }
    }

    private func plot(_ model: LumenRadarModel) -> some View {
        let color = theme.chartColor(tone)
        return GeometryReader { proxy in
            let side = Double(min(proxy.size.width, proxy.size.height))
            let center = CGPoint(x: proxy.size.width / 2, y: proxy.size.height / 2)
            let radius: Double = side * 0.34
            let at = { (axis: LumenRadarAxis, length: Double) -> CGPoint in
                let point = axis.point(radius: length)
                return CGPoint(x: center.x + point.x, y: center.y + point.y)
            }
            let polygon = { (lengths: [Double]) in
                Path { path in
                    path.addLines(zip(model.axes, lengths).map { at($0, $1) })
                    path.closeSubpath()
                }
            }
            ZStack {
                Canvas { context, _ in
                    for ring in lumenRadarRings {
                        context.stroke(polygon(model.axes.map { _ in ring * radius }), with: .color(theme.colors.line), lineWidth: 0.75)
                    }
                    for axis in model.axes {
                        context.stroke(Path { $0.move(to: center); $0.addLine(to: at(axis, radius)) }, with: .color(theme.colors.line), lineWidth: 0.75)
                    }
                    let area = polygon(model.axes.map { $0.ratio * radius })
                    context.fill(area, with: .color(color.opacity(0.22)))
                    context.stroke(area, with: .color(color), style: StrokeStyle(lineWidth: 1.5, lineJoin: .round))
                    for axis in model.axes {
                        let point = at(axis, axis.ratio * radius)
                        let dot = Path(ellipseIn: CGRect(x: point.x - 3, y: point.y - 3, width: 6, height: 6))
                        context.fill(dot, with: .color(color))
                        context.stroke(dot, with: .color(theme.colors.surface), lineWidth: 1)
                    }
                }
                ForEach(model.axes.indices, id: \.self) { index in
                    Text("\(index + 1)")
                        .font(theme.font(.caption2, weight: .semibold))
                        .foregroundStyle(theme.colors.inkSoft)
                        .position(at(model.axes[index], side * 0.43))
                }
            }
        }
        .accessibilityHidden(true)
    }

    private func values(_ model: LumenRadarModel, labels: LumenChartLabels) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(model.axes.indices, id: \.self) { index in
                let axis = model.axes[index]
                HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                    Text("\(index + 1). \(axis.label)")
                        .foregroundStyle(theme.colors.inkSoft)
                        .fixedSize(horizontal: false, vertical: true)
                    Spacer(minLength: LumenSpacing.sm)
                    Text(labels.formatValue(axis.value)).fontWeight(.semibold).foregroundStyle(theme.colors.ink)
                    Text("/ \(labels.formatValue(model.max))").foregroundStyle(theme.colors.inkMuted)
                }
                .font(theme.font(.footnote, weight: .regular))
                .monospacedDigit()
                .padding(.vertical, LumenSpacing.xs)
                .overlay(alignment: .bottom) { Rectangle().fill(theme.colors.line).frame(height: 1).accessibilityHidden(true) }
                .accessibilityElement(children: .combine)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}

// MARK: - Treemap

/// Rectangles whose areas match each positive value's share, numbered by rank, with a matching list.
public struct LumenTreemap: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: String
    private let data: [LumenSummaryDatum]
    private let description: String?
    private let emptyLabel: String
    private let height: CGFloat
    private let suppliedLabels: LumenChartLabels

    /// - Parameter data: Non-negative values. Zero values get no tile.
    public init(label: String, data: [LumenSummaryDatum], description: String? = nil, emptyLabel: String = "No data to show.",
                height: CGFloat = 220, labels: LumenChartLabels = .english) {
        self.label = label
        self.data = data
        self.description = description
        self.emptyLabel = emptyLabel
        self.height = height
        self.suppliedLabels = labels
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let layout = lumenTreemapLayout(data)
        let summary = switch layout.status {
        case .ready: layout.tiles.map { "\($0.label): \(labels.formatValue($0.value)) (\(lumenSummaryPercent($0.share, locale: locale)))" }.joined(separator: "; ")
        case .empty: emptyLabel
        case .invalid: labels.invalidData
        }
        LumenChartFrame(label: label, heading: label, description: description, summary: summary) {
            if layout.status == .ready {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    plot(labels: labels)
                    list(layout, labels: labels)
                }
            } else {
                LumenSummaryChartMessage(text: layout.status == .empty ? emptyLabel : labels.invalidData)
            }
        }
    }

    private func tileFill(_ tone: LumenChartTone) -> Color { lumenColorMix(theme.chartColor(tone), 0.24, theme.colors.surface) }

    private func plot(labels: LumenChartLabels) -> some View {
        GeometryReader { proxy in
            let size = proxy.size
            let layout = lumenTreemapLayout(data, aspect: size.width / Swift.max(1, size.height))
            ZStack(alignment: .topLeading) {
                ForEach(layout.tiles, id: \.key) { tile in
                    let frame = CGRect(x: tile.rect.minX * size.width, y: tile.rect.minY * size.height,
                                       width: tile.rect.width * size.width, height: tile.rect.height * size.height)
                    let width = Swift.max(0, frame.width - 2)
                    let height = Swift.max(0, frame.height - 2)
                    let shape = RoundedRectangle(cornerRadius: Swift.min(4, width / 2, height / 2), style: .continuous)
                    shape.fill(tileFill(tile.tone))
                        .overlay { shape.strokeBorder(theme.chartColor(tile.tone), lineWidth: 1.5) }
                        .overlay(alignment: .topLeading) { tileText(tile, width: width, height: height, labels: labels) }
                        .frame(width: width, height: height)
                        .offset(x: frame.minX + 1, y: frame.minY + 1)
                }
            }
        }
        .frame(height: height)
        .accessibilityHidden(true)
    }

    @ViewBuilder
    private func tileText(_ tile: LumenTreemapTile, width: CGFloat, height: CGFloat, labels: LumenChartLabels) -> some View {
        if width >= 96, height >= 52 {
            VStack(alignment: .leading, spacing: 2) {
                Text("\(tile.key)").font(theme.font(.caption2, weight: .bold))
                Text(tile.label).font(theme.font(.caption, weight: .regular)).lineLimit(1)
                Text(labels.formatValue(tile.value)).font(theme.font(.caption, weight: .semibold)).monospacedDigit().lineLimit(1)
            }
            .foregroundStyle(theme.colors.ink)
            .padding(LumenSpacing.sm)
        } else if width >= 24, height >= 20 {
            Text("\(tile.key)")
                .font(theme.font(.caption2, weight: .bold))
                .foregroundStyle(theme.colors.ink)
                .padding(LumenSpacing.xs)
        }
    }

    private func list(_ layout: LumenTreemapLayout, labels: LumenChartLabels) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs + 2) {
            ForEach(layout.tiles, id: \.key) { tile in
                HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                    Text("\(tile.key)")
                        .font(theme.font(.caption2, weight: .bold))
                        .monospacedDigit()
                        .foregroundStyle(theme.colors.ink)
                        .frame(minWidth: 20)
                        .padding(.vertical, 1)
                        .background(tileFill(tile.tone), in: RoundedRectangle(cornerRadius: 4, style: .continuous))
                        .overlay { RoundedRectangle(cornerRadius: 4, style: .continuous).strokeBorder(theme.chartColor(tile.tone), lineWidth: 1) }
                        .accessibilityHidden(true)
                    Text(tile.label).foregroundStyle(theme.colors.ink).fixedSize(horizontal: false, vertical: true)
                    Spacer(minLength: LumenSpacing.sm)
                    Text(labels.formatValue(tile.value)).fontWeight(.semibold).foregroundStyle(theme.colors.ink)
                    Text("(\(lumenSummaryPercent(tile.share, locale: locale)))").foregroundStyle(theme.colors.inkMuted)
                }
                .font(theme.font(.footnote, weight: .regular))
                .monospacedDigit()
                .accessibilityElement(children: .combine)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}

// MARK: - Color scale

public struct LumenColorScaleStop {
    let label: String
    let color: Color?
    let tone: LumenChartTone?

    public init(_ label: String, color: Color) {
        self.label = label
        self.color = color
        self.tone = nil
    }

    /// A stop in a theme chart or status color, such as `.success` or `.danger`.
    public init(_ label: String, tone: LumenChartTone) {
        self.label = label
        self.color = nil
        self.tone = tone
    }
}

/// Positions of evenly spaced stops from 0 to 1, or nil when fewer than two stops are given.
func lumenColorScalePositions(count: Int) -> [Double]? {
    guard count >= 2 else { return nil }
    return (0..<count).map { Double($0) / Double(count - 1) }
}

/// A labeled left-to-right gradient for reading a color-coded value.
public struct LumenColorScale: View {
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let stops: [LumenColorScaleStop]
    private let emptyLabel: String

    /// - Parameter stops: Two or more stops, spread evenly from left to right.
    public init(label: String, stops: [LumenColorScaleStop], emptyLabel: String = "This scale needs two or more valid colors.") {
        self.label = label
        self.stops = stops
        self.emptyLabel = emptyLabel
    }

    private func color(_ stop: LumenColorScaleStop) -> Color {
        stop.color ?? theme.chartColor(stop.tone ?? .neutral)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(label)
                .font(theme.font(.subheadline, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .accessibilityAddTraits(.isHeader)
            if let positions = lumenColorScalePositions(count: stops.count) {
                let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
                shape
                    .fill(LinearGradient(stops: zip(stops, positions).map { Gradient.Stop(color: color($0), location: $1) },
                                         startPoint: .leading, endPoint: .trailing))
                    .overlay { shape.strokeBorder(theme.colors.line, lineWidth: 1) }
                    .frame(height: 12)
                    .accessibilityHidden(true)
                HStack(alignment: .top, spacing: LumenSpacing.sm) {
                    ForEach(stops.indices, id: \.self) { index in
                        let alignment: Alignment = index == 0 ? .leading : (index == stops.count - 1 ? .trailing : .center)
                        HStack(spacing: LumenSpacing.xs) {
                            RoundedRectangle(cornerRadius: 2, style: .continuous)
                                .fill(color(stops[index]))
                                .overlay { RoundedRectangle(cornerRadius: 2, style: .continuous).strokeBorder(theme.colors.line, lineWidth: 1) }
                                .frame(width: 10, height: 10)
                                .accessibilityHidden(true)
                            Text(stops[index].label)
                                .font(theme.font(.caption, weight: .regular))
                                .foregroundStyle(theme.colors.inkSoft)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .frame(maxWidth: .infinity, alignment: alignment)
                    }
                }
            } else {
                LumenSummaryChartMessage(text: emptyLabel)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}
