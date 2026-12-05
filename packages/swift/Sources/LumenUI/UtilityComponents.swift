import SwiftUI

// Utility components ported from the web: AnimatedNumber, ThemeToggle, LanguageToggle,
// ChangeSummary and Toolbar. Their pure logic lives in UtilityModels.swift.

/// A catalog icon drawn in the surrounding foreground style, for glyphs inside a button style that
/// tints its label by state.
///
/// `LumenGlyph` without a color applies `.foregroundStyle(.foreground)`, which resets the tint to the
/// default foreground instead of inheriting it. That is fixed separately in its own change; until
/// then these components use this view.
struct LumenInheritedGlyph: View {
    @ScaledMetric private var size: CGFloat
    private let name: LumenIconName

    init(_ name: LumenIconName, size: CGFloat, relativeTo style: Font.TextStyle = .body) {
        self.name = name
        _size = ScaledMetric(wrappedValue: size, relativeTo: style)
    }

    var body: some View {
        Image(lumenIcon: name)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

// MARK: - Toolbar scope

/// Set by `LumenToolbar` so the buttons, toggles, groups and dividers inside it take the compact
/// toolbar look (`.ui-toolbar` descendants on the web).
struct LumenToolbarScope: Equatable, Sendable {
    /// A vertical toolbar stacks its controls and stretches them to its width.
    let vertical: Bool
}

private struct LumenToolbarScopeKey: EnvironmentKey {
    static let defaultValue: LumenToolbarScope? = nil
}

extension EnvironmentValues {
    /// The enclosing toolbar, or `nil` outside one.
    var lumenToolbarScope: LumenToolbarScope? {
        get { self[LumenToolbarScopeKey.self] }
        set { self[LumenToolbarScopeKey.self] = newValue }
    }
}

extension View {
    /// Presented content (popovers, sheets, dialogs, menus and tooltips) inherits the environment of
    /// the control that opened it. Applied to that content, this leaves the toolbar, so its buttons
    /// and dividers keep their usual size.
    func lumenOutsideToolbar() -> some View {
        environment(\.lumenToolbarScope, nil)
    }
}

/// Web `.ui-toolbar` metrics: a 4-point inset frame whose controls are 32 points, 2 apart (4 between
/// wrapped rows), with 13-point labels, a 6-point content gap and 16-point icons. Separators are
/// 20-point hairlines with 4-point margins.
enum LumenToolbarMetrics {
    static let controlSize: CGFloat = 32
    static let inset: CGFloat = LumenSpacing.xs
    static let gap: CGFloat = 2
    static let rowGap: CGFloat = LumenSpacing.xs
    static let contentGap: CGFloat = 6
    static let fontSize: CGFloat = 13
    static let separatorLength: CGFloat = 20
    static let separatorMargin: CGFloat = LumenSpacing.xs

    /// `calc(0.5rem - var(--ui-border-width))`: the inline padding of a labelled control.
    static func horizontalPadding(borderWidth: CGFloat) -> CGFloat { Swift.max(LumenSpacing.sm - borderWidth, 0) }

    /// How far a control's touch target reaches past its 32 points, with touch density. A target
    /// stops halfway to any neighbor so it never takes the neighbor's presses: along the toolbar
    /// neighbors sit 2 points apart, and across a horizontal toolbar wrapped rows sit 4 apart. Across a
    /// vertical toolbar nothing neighbors a control, so it reaches the full 44 points. Pointer
    /// density keeps the visible control as the target.
    static func hitInsets(_ scope: LumenToolbarScope, density: LumenControlDensity) -> EdgeInsets {
        guard density == .regular else { return EdgeInsets() }
        let along = gap / 2
        if scope.vertical {
            let across = Swift.max((LumenQuietControlMetrics.hitTarget - controlSize) / 2, 0)
            return EdgeInsets(top: along, leading: across, bottom: along, trailing: across)
        }
        let across = rowGap / 2
        return EdgeInsets(top: across, leading: along, bottom: across, trailing: along)
    }
}

/// Grows a control's hit area by `insets` without changing its layout.
struct LumenHitOutset: ViewModifier {
    let insets: EdgeInsets

    func body(content: Content) -> some View {
        content
            .padding(insets)
            .contentShape(Rectangle())
            .padding(EdgeInsets(top: -insets.top, leading: -insets.leading, bottom: -insets.bottom,
                                trailing: -insets.trailing))
    }
}

/// Grows a compact toolbar control's hit area without changing its layout. Outside a toolbar
/// (`scope == nil`) it changes nothing.
struct LumenToolbarHitTarget: ViewModifier {
    @Environment(\.lumenControlDensity) private var density
    let scope: LumenToolbarScope?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let scope {
            content.modifier(LumenHitOutset(insets: LumenToolbarMetrics.hitInsets(scope, density: density)))
        } else {
            content
        }
    }
}

/// The fill and content colors of a toolbar toggle: pressed toggles take the brand-soft fill and
/// brand content; hover and touch-down use the ghost fill, so hovering never reads as pressed.
struct LumenToolbarToggleColors: Equatable {
    let fill: Color
    let foreground: Color

    static func resolve(_ colors: LumenColorPalette, selected: Bool, highlighted: Bool) -> Self {
        if selected {
            return Self(fill: highlighted ? lumenColorMix(colors.brand, 0.1, colors.brandSoft) : colors.brandSoft,
                        foreground: colors.brand)
        }
        return Self(fill: highlighted ? colors.surfaceMuted : .clear,
                    foreground: highlighted ? colors.ink : colors.inkSoft)
    }
}

// MARK: - Animated number

/// A formatted metric that animates the first time it appears and exposes one stable value to
/// assistive technologies.
///
/// `count` eases from `from` to `value`; `odometer` rolls each digit on a reel. Later changes to
/// `value` animate from what is on screen. The number takes the surrounding font and color, always
/// with tabular digits, never wraps and stays left to right. Reduce Motion shows the final value at
/// once.
public struct LumenAnimatedNumber: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.font) private var font
    @Environment(\.locale) private var environmentLocale
    @State private var settled: Double?
    @State private var run: LumenCountRun?
    @State private var rolled = false

    private let value: Double
    private let from: Double
    private let decimals: Int
    private let grouping: Bool
    private let locale: Locale?
    private let prefix: String
    private let suffix: String
    private let variant: LumenAnimatedNumberVariant
    private let duration: LumenMotionDuration?

    /// - Parameters:
    ///   - value: The number to show.
    ///   - from: Where a count starts on first appearance.
    ///   - decimals: Fraction digits, clamped to 0 through 20.
    ///   - grouping: Whether to group thousands.
    ///   - locale: The number locale; `nil` uses the environment locale.
    ///   - variant: A count or odometer reels.
    ///   - duration: The animation length; `nil` is slow for a count and a full scene for an odometer.
    public init(_ value: Double, from: Double = 0, decimals: Int = 0, grouping: Bool = true, locale: Locale? = nil,
                prefix: String = "", suffix: String = "", variant: LumenAnimatedNumberVariant = .count,
                duration: LumenMotionDuration? = nil) {
        self.value = value
        self.from = from
        self.decimals = decimals
        self.grouping = grouping
        self.locale = locale
        self.prefix = prefix
        self.suffix = suffix
        self.variant = variant
        self.duration = duration
    }

    public var body: some View {
        let format = LumenAnimatedNumberFormat(decimals: decimals, grouping: grouping, locale: locale ?? environmentLocale,
                                               prefix: prefix, suffix: suffix)
        let seconds = (duration ?? variant.defaultDuration).seconds
        output(format: format, seconds: seconds)
            .font((font ?? .body).monospacedDigit())
            .lineLimit(1)
            .fixedSize(horizontal: true, vertical: false)
            .environment(\.layoutDirection, .leftToRight)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: format.string(value)))
            .onAppear { appear(seconds: seconds) }
            .lumenOnValueChange(of: value) { change(to: $0, seconds: seconds) }
            .task(id: run) { await settle() }
    }

    @ViewBuilder
    private func output(format: LumenAnimatedNumberFormat, seconds: Double) -> some View {
        switch variant {
        case .count:
            TimelineView(.animation(minimumInterval: nil, paused: run == nil)) { context in
                Text(verbatim: format.string(run?.value(at: context.date) ?? settled ?? from))
            }
        case .odometer:
            LumenOdometerText(parts: LumenOdometer.split(format.string(value)), rolled: rolled || reduceMotion,
                              duration: seconds, animated: !reduceMotion)
        }
    }

    private func appear(seconds: Double) {
        guard settled == nil else { return }
        settled = value
        rolled = true
        guard variant == .count, !reduceMotion else { return }
        run = LumenCountRun.make(from: from, to: value, began: Date(), duration: seconds)
    }

    private func change(to next: Double, seconds: Double) {
        guard let current = settled else { return }
        settled = next
        run = variant == .count && !reduceMotion
            ? LumenCountRun.retarget(run, settled: current, to: next, at: Date(), duration: seconds)
            : nil
    }

    /// Ends the count after its last frame, so the timeline stops drawing.
    private func settle() async {
        guard let active = run else { return }
        let remaining = active.duration - Date().timeIntervalSince(active.began)
        if remaining > 0 {
            try? await Task.sleep(nanoseconds: LumenTaskDelay.nanoseconds(remaining))
        }
        guard !Task.isCancelled, run == active else { return }
        run = nil
    }
}

/// Odometer output: each digit is a clipped window over a 20-row reel that rests on its second turn.
/// A hidden copy of the digit keeps the number's width and baseline. Reels keep their identity by
/// place value, so a reel rolls from the digit it showed, and a reel the number gains rolls in from 0.
private struct LumenOdometerText: View {
    let parts: [LumenOdometerPart]
    let rolled: Bool
    let duration: Double
    let animated: Bool

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 0) {
            ForEach(parts, id: \.key) { part in
                switch part {
                case let .digit(digit, index, _):
                    LumenOdometerReel(digit: digit, index: index, rolled: rolled, duration: duration, animated: animated)
                case let .text(text, _):
                    Text(verbatim: text)
                }
            }
        }
    }
}

private struct LumenOdometerReel: View {
    /// Set once the reel is on screen, so a new reel starts at row 0 and rolls in.
    @State private var shown = false
    let digit: Int
    let index: Int
    let rolled: Bool
    let duration: Double
    let animated: Bool

    var body: some View {
        let row = rolled && (shown || !animated) ? LumenOdometer.restingRow(digit) : 0
        Text(verbatim: String(digit))
            .hidden()
            .overlay(alignment: .top) {
                GeometryReader { proxy in
                    VStack(spacing: 0) {
                        ForEach(0..<LumenOdometer.rows, id: \.self) { row in
                            Text(verbatim: String(row % 10))
                                .frame(width: proxy.size.width, height: proxy.size.height)
                        }
                    }
                    .offset(y: -CGFloat(row) * proxy.size.height)
                    .animation(animated
                        ? LumenMotion.emphasizedEasing.animation(duration: duration)
                            .delay(Double(index) * LumenOdometer.stagger)
                        : nil,
                        value: row)
                }
            }
            .clipped()
            .onAppear { shown = true }
    }
}

// MARK: - Theme toggle

/// A round icon button bound to the host's light or dark scheme. The sun shows in light mode and the
/// moon in dark mode; pressing switches to the other scheme, which the host applies.
///
/// Dark mode reads as on, the way `LumenToggleButton` exposes its pressed state.
public struct LumenThemeToggle: View {
    @Binding private var scheme: LumenColorScheme
    private let label: String
    private let disabled: Bool

    public init(scheme: Binding<LumenColorScheme>, label: String = "Toggle color theme", disabled: Bool = false) {
        _scheme = scheme
        self.label = label
        self.disabled = disabled
    }

    public var body: some View {
        let dark = scheme == .dark
        let name = LumenThemeToggleMetrics.label(label)
        Button {
            scheme = dark ? .light : .dark
        } label: {
            LumenThemeToggleIcons(dark: dark)
        }
        .buttonStyle(LumenThemeToggleStyle())
        .disabled(disabled)
        .accessibilityLabel(Text(verbatim: name))
        .accessibilityValue(Text(dark ? "On" : "Off"))
        .accessibilityAddTraits(dark ? .isSelected : [])
        .lumenPointerHelp(name)
    }
}

enum LumenThemeToggleMetrics {
    static let defaultLabel = "Toggle color theme"
    /// `--ui-theme-toggle-size: 2.75rem`.
    static let size: CGFloat = 44
    static let iconSize: CGFloat = 20
    static let pressedScale: CGFloat = 0.93
    /// `cubic-bezier(0.34, 1.56, 0.64, 1)` over 350ms: the press overshoots slightly.
    static let pressCurve = LumenCubicBezier(x1: 0.34, y1: 1.56, x2: 0.64, y2: 1)
    static let pressDuration = 0.35
    static let iconDelay = 0.03

    static func label(_ label: String) -> String {
        let trimmed = label.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? defaultLabel : trimmed
    }
}

private struct LumenThemeToggleIcons: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let dark: Bool

    var body: some View {
        let fade: Animation? = reduceMotion ? nil : .easeOut(duration: LumenMotion.slowDuration)
        ZStack {
            LumenInheritedGlyph(.sun, size: LumenThemeToggleMetrics.iconSize)
                .scaleEffect(dark ? 0.01 : 1)
                .rotationEffect(.degrees(dark ? 90 : 0))
                .opacity(dark ? 0 : 1)
                .animation(fade, value: dark)
            LumenInheritedGlyph(.moon, size: LumenThemeToggleMetrics.iconSize)
                .scaleEffect(dark ? 1 : 0.01)
                .rotationEffect(.degrees(dark ? 0 : -90))
                .opacity(dark ? 1 : 0)
                .animation(fade?.delay(LumenThemeToggleMetrics.iconDelay), value: dark)
        }
    }
}

private struct LumenThemeToggleStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenThemeToggleBody(configuration: configuration)
    }
}

private struct LumenThemeToggleBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let colors = theme.colors
        let hovered = hovering && isEnabled
        let pressed = configuration.isPressed && !reduceMotion
        let border: Color = hovered ? (reduceMotion ? colors.brand.opacity(0.35) : .clear) : colors.line.opacity(0.5)
        let fill: Color = hovered && !reduceMotion ? colors.brandSoft.opacity(0.35) : colors.surface.opacity(0.68)
        configuration.label
            .foregroundStyle(hovered ? colors.brand : colors.inkSoft)
            .frame(width: LumenThemeToggleMetrics.size, height: LumenThemeToggleMetrics.size)
            .background(Circle().fill(fill))
            .overlay(Circle().strokeBorder(border, lineWidth: 1))
            .contentShape(Circle())
            .scaleEffect(pressed ? LumenThemeToggleMetrics.pressedScale : 1)
            .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
            .animation(reduceMotion ? nil : LumenThemeToggleMetrics.pressCurve.animation(
                duration: LumenThemeToggleMetrics.pressDuration), value: pressed)
            .animation(reduceMotion ? nil : LumenMotion.emphasizedEasing.animation(duration: LumenMotion.slowDuration),
                       value: hovered)
            .lumenHover($hovering)
    }
}

// MARK: - Language toggle

/// A pill that cycles to the next locale and shows that locale's label. Pressing selects the next
/// locale; the host applies it. Locales are trimmed, blank and repeated values are dropped (the
/// first wins), and an empty list falls back to English and Spanish. An unknown `value` counts as
/// the first locale.
public struct LumenLanguageToggle: View {
    @Environment(\.lumenTheme) private var theme
    @Binding private var value: String
    private let locales: [LumenLocaleOption]
    private let labelTemplate: String
    private let disabled: Bool

    /// - Parameter labelTemplate: The accessible name; `{current}` and `{next}` become the current
    ///   and next locale labels.
    public init(value: Binding<String>, locales: [LumenLocaleOption] = LumenLocaleOption.defaults,
                labelTemplate: String = "Change language from {current} to {next}", disabled: Bool = false) {
        _value = value
        self.locales = locales
        self.labelTemplate = labelTemplate
        self.disabled = disabled
    }

    public var body: some View {
        let pair = LumenLocales.pair(LumenLocales.normalized(locales), value: value)
        let name = LumenLocales.accessibleLabel(labelTemplate, current: pair.current, next: pair.next)
        Button {
            value = pair.next.value
        } label: {
            HStack(spacing: LumenLanguageToggleMetrics.gap) {
                LumenGlyph(.languages, size: LumenLanguageToggleMetrics.iconSize, relativeTo: .footnote,
                           color: theme.colors.inkSoft)
                Text(LumenLocales.tagged(pair.next))
            }
        }
        .buttonStyle(LumenLanguageToggleStyle())
        .disabled(disabled)
        .accessibilityLabel(Text(name))
        // Voice Control users say the label they see, or the whole name.
        .accessibilityInputLabels([Text(verbatim: pair.next.label), Text(verbatim: String(name.characters))])
    }
}

enum LumenLanguageToggleMetrics {
    /// `min-height` and `min-width: 2.5rem`.
    static let minSize: CGFloat = 40
    static let gap: CGFloat = 6
    static let iconSize: CGFloat = 16
    static let fontSize: CGFloat = 13
    static let verticalPadding: CGFloat = LumenSpacing.sm
    static let horizontalPadding: CGFloat = LumenSpacing.md
}

private struct LumenLanguageToggleStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenLanguageToggleBody(configuration: configuration)
    }
}

private struct LumenLanguageToggleBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .footnote) private var fontSize = LumenLanguageToggleMetrics.fontSize
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let colors = theme.colors
        let highlighted = isEnabled && (hovering || configuration.isPressed)
        configuration.label
            .font(theme.font(size: fontSize, weight: .medium))
            .foregroundStyle(colors.ink)
            .padding(.vertical, LumenLanguageToggleMetrics.verticalPadding)
            .padding(.horizontal, LumenLanguageToggleMetrics.horizontalPadding)
            .frame(minWidth: LumenLanguageToggleMetrics.minSize, minHeight: LumenLanguageToggleMetrics.minSize)
            .background(Capsule().fill(highlighted ? colors.surfaceMuted : colors.surface))
            .overlay(Capsule().strokeBorder(colors.line, lineWidth: theme.controlBorderWidth))
            .padding(.vertical, (LumenQuietControlMetrics.hitTarget - LumenLanguageToggleMetrics.minSize) / 2)
            .contentShape(Rectangle())
            .padding(.vertical, -(LumenQuietControlMetrics.hitTarget - LumenLanguageToggleMetrics.minSize) / 2)
            .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
            .animation(reduceMotion ? nil : .easeInOut(duration: LumenMotion.standardDuration), value: highlighted)
            .lumenHover($hovering)
    }
}

// MARK: - Change summary

/// A static before and after review list. The host decides what changed and supplies any summary
/// text; rows keep their order, repeats included.
///
/// Changed rows strike the old value through and set the new one at full ink; unchanged rows
/// recede. Containers 768 points wide or more lay each row out in three columns, like the web
/// desktop layout; narrower ones put the field above its two values.
public struct LumenChangeSummary<Trailing: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let items: [LumenChangeSummaryItem]
    private let summary: String?
    private let beforeLabel: String
    private let afterLabel: String
    private let changedLabel: String
    private let unchangedLabel: String
    private let trailing: Trailing

    public init(_ label: String = "Changes", items: [LumenChangeSummaryItem], summary: String? = nil,
                beforeLabel: String = "Before", afterLabel: String = "After", changedLabel: String = "Changed",
                unchangedLabel: String = "Unchanged", @ViewBuilder trailing: () -> Trailing) {
        self.label = label
        self.items = items
        self.summary = summary
        self.beforeLabel = beforeLabel
        self.afterLabel = afterLabel
        self.changedLabel = changedLabel
        self.unchangedLabel = unchangedLabel
        self.trailing = trailing()
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        let hairline = theme.cardBorder(increasedContrast: contrast == .increased)
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: label)
                    .lumenFont(size: 15, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                    .accessibilityAddTraits(.isHeader)
                if let summary = summary?.trimmingCharacters(in: .whitespacesAndNewlines), !summary.isEmpty {
                    Text(verbatim: summary)
                        .lumenFont(size: 14, relativeTo: .subheadline)
                        .foregroundStyle(theme.colors.inkMuted)
                }
            }
            if !items.isEmpty {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(items.indices, id: \.self) { index in
                        if index > 0 { LumenHairline(color: hairline) }
                        LumenChangeSummaryRow(item: items[index], beforeLabel: beforeLabel, afterLabel: afterLabel,
                                              changedLabel: changedLabel, unchangedLabel: unchangedLabel)
                    }
                }
                .background(shape.fill(theme.colors.surface))
                .clipShape(shape)
                .overlay(shape.strokeBorder(hairline, lineWidth: theme.appearance.borderWidth))
            }
            trailing
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
    }
}

extension LumenChangeSummary where Trailing == EmptyView {
    public init(_ label: String = "Changes", items: [LumenChangeSummaryItem], summary: String? = nil,
                beforeLabel: String = "Before", afterLabel: String = "After", changedLabel: String = "Changed",
                unchangedLabel: String = "Unchanged") {
        self.init(label, items: items, summary: summary, beforeLabel: beforeLabel, afterLabel: afterLabel,
                  changedLabel: changedLabel, unchangedLabel: unchangedLabel) { EmptyView() }
    }
}

enum LumenChangeSummaryMetrics {
    /// Rows switch to three columns once the list is 768 points wide: its content width less the
    /// row padding.
    static let wideContentWidth: CGFloat = 768 - 2 * LumenSpacing.lg
    static let columnGap: CGFloat = LumenSpacing.lg
    static let rowGap: CGFloat = LumenSpacing.xs
    /// `minmax(0, 1.1fr) repeat(2, minmax(0, 1fr))`.
    static let wideWeights: [CGFloat] = [1.1, 1, 1]
}

private struct LumenChangeSummaryRow: View {
    @Environment(\.lumenTheme) private var theme
    let item: LumenChangeSummaryItem
    let beforeLabel: String
    let afterLabel: String
    let changedLabel: String
    let unchangedLabel: String

    var body: some View {
        let colors = theme.colors
        LumenChangeSummaryRowLayout {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(verbatim: item.label)
                    .lumenFont(size: 14, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(colors.ink)
                    .fixedSize(horizontal: false, vertical: true)
                Text(verbatim: item.changed ? changedLabel : unchangedLabel)
                    .lumenFont(size: 12, weight: .medium, relativeTo: .caption)
                    .foregroundStyle(item.changed ? colors.brand : colors.inkMuted)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1)
                    .background(Capsule().fill(item.changed ? colors.brandSoft : colors.surfaceMuted))
            }
            value(beforeLabel, item.before, struck: item.changed, color: colors.inkMuted, weight: .regular)
            value(afterLabel, item.after, struck: false, color: item.changed ? colors.ink : colors.inkMuted,
                  weight: item.changed ? .medium : .regular)
        }
        .padding(.vertical, LumenSpacing.md)
        .padding(.horizontal, LumenSpacing.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: item.accessibilityLabel(beforeLabel: beforeLabel, afterLabel: afterLabel,
                                                                   changedLabel: changedLabel,
                                                                   unchangedLabel: unchangedLabel)))
    }

    private func value(_ label: String, _ value: String, struck: Bool, color: Color, weight: Font.Weight) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(verbatim: label)
                .lumenFont(size: 12, relativeTo: .caption)
                .foregroundStyle(theme.colors.inkMuted)
            Text(verbatim: value)
                .strikethrough(struck, color: theme.colors.danger.opacity(0.7))
                .lumenFont(size: 14, weight: weight, relativeTo: .subheadline)
                .foregroundStyle(color)
                .lineSpacing(3)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// A change summary row: the field, then its before and after values. Wide rows use three weighted
/// columns; narrow rows span the field across two equal value columns below it.
private struct LumenChangeSummaryRowLayout: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard subviews.count == 3 else { return .zero }
        let frames = frames(width: proposal.width, subviews: subviews)
        let width = frames.map(\.maxX).max() ?? 0
        let height = frames.map(\.maxY).max() ?? 0
        return CGSize(width: proposal.width.map { $0.isFinite ? $0 : width } ?? width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard subviews.count == 3 else { return }
        for (index, frame) in frames(width: bounds.width, subviews: subviews).enumerated() {
            subviews[index].place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                                  proposal: ProposedViewSize(width: frame.width, height: frame.height))
        }
    }

    private func frames(width proposed: CGFloat?, subviews: Subviews) -> [CGRect] {
        let gap = LumenChangeSummaryMetrics.columnGap
        let width: CGFloat
        if let proposed, proposed.isFinite {
            width = Swift.max(proposed, 0)
        } else {
            let ideal = subviews.map { $0.sizeThatFits(.unspecified).width }
            width = Swift.max(ideal[0], ideal[1] + gap + ideal[2])
        }
        if width >= LumenChangeSummaryMetrics.wideContentWidth {
            let weights = LumenChangeSummaryMetrics.wideWeights
            let available = Swift.max(width - gap * 2, 0)
            let total = weights.reduce(0, +)
            var x: CGFloat = 0
            return subviews.indices.map { index in
                let columnWidth = available * weights[index] / total
                let height = subviews[index].sizeThatFits(ProposedViewSize(width: columnWidth, height: nil)).height
                defer { x += columnWidth + gap }
                return CGRect(x: x, y: 0, width: columnWidth, height: height)
            }
        }
        let fieldHeight = subviews[0].sizeThatFits(ProposedViewSize(width: width, height: nil)).height
        let columnWidth = Swift.max((width - gap) / 2, 0)
        let top = fieldHeight + LumenChangeSummaryMetrics.rowGap
        let beforeHeight = subviews[1].sizeThatFits(ProposedViewSize(width: columnWidth, height: nil)).height
        let afterHeight = subviews[2].sizeThatFits(ProposedViewSize(width: columnWidth, height: nil)).height
        return [
            CGRect(x: 0, y: 0, width: width, height: fieldHeight),
            CGRect(x: 0, y: top, width: columnWidth, height: beforeHeight),
            CGRect(x: columnWidth + gap, y: top, width: columnWidth, height: afterHeight)
        ]
    }
}

// MARK: - Toolbar

#if os(iOS) || os(macOS) || os(visionOS)
/// A framed row, or with `orientation: .vertical` a column, of compact controls named `label`.
///
/// A horizontal toolbar fills its width and wraps its controls 2 points apart; a vertical one hugs
/// its widest control and stretches the rest to match. Inside the toolbar `LumenButton`,
/// `LumenIconButton` and `LumenToggleButton` take the compact 32-point toolbar size whatever size
/// they are given; their touch target reaches halfway to each neighbor and, across a vertical
/// toolbar, 44 points. `LumenButtonGroup` and `LumenToggleGroup` drop
/// their own frame; and a `LumenDivider` draws a 20-point hairline across the toolbar's direction,
/// whatever its own orientation, to separate groups.
public struct LumenToolbar<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let orientation: Axis
    private let content: Content

    public init(_ label: String = "Toolbar", orientation: Axis = .horizontal, @ViewBuilder content: () -> Content) {
        self.label = label
        self.orientation = orientation
        self.content = content()
    }

    public var body: some View {
        let vertical = orientation == .vertical
        let borderWidth = theme.controlBorderWidth
        // Concentric with its controls in every theme: control radius + inset + hairline.
        let shape = RoundedRectangle(cornerRadius: theme.controlRadius + LumenToolbarMetrics.inset + borderWidth,
                                     style: .continuous)
        let trimmed = label.trimmingCharacters(in: .whitespacesAndNewlines)
        Group {
            if vertical {
                VStack(alignment: .leading, spacing: LumenToolbarMetrics.gap) { content }
                    .fixedSize(horizontal: true, vertical: false)
            } else {
                LumenFlowLayout(spacing: LumenToolbarMetrics.gap, lineSpacing: LumenToolbarMetrics.rowGap) { content }
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .padding(LumenToolbarMetrics.inset + borderWidth)
        .background(shape.fill(theme.colors.surface))
        .overlay(shape.strokeBorder(theme.colors.line, lineWidth: borderWidth))
        .foregroundStyle(theme.colors.inkSoft)
        .environment(\.lumenToolbarScope, LumenToolbarScope(vertical: vertical))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: trimmed.isEmpty ? "Toolbar" : trimmed))
    }
}

/// A `LumenToggleButton` inside a toolbar: a 32-point ghost control in ink soft that fills surface
/// muted on hover and takes the brand-soft fill and brand content while pressed.
struct LumenToolbarToggleBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .footnote) private var fontSize = LumenToolbarMetrics.fontSize
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let selected: Bool
    let scope: LumenToolbarScope

    var body: some View {
        let colors = LumenToolbarToggleColors.resolve(theme.colors, selected: selected,
                                                      highlighted: isEnabled && (hovering || configuration.isPressed))
        let shape = RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
        configuration.label
            .font(theme.font(size: fontSize, weight: .medium))
            .foregroundStyle(colors.foreground)
            .environment(\.lumenControlContentColor, colors.foreground)
            .padding(.horizontal, LumenToolbarMetrics.horizontalPadding(borderWidth: theme.controlBorderWidth))
            .frame(minWidth: LumenToolbarMetrics.controlSize, maxWidth: scope.vertical ? .infinity : nil,
                   minHeight: LumenToolbarMetrics.controlSize)
            .background(shape.fill(colors.fill))
            .modifier(LumenToolbarHitTarget(scope: scope))
            .opacity(isEnabled ? 1 : 0.6)
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: colors)
            .lumenHover($hovering)
    }
}
#endif
