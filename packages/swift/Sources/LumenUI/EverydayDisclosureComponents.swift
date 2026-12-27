#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenAccordionMode: Sendable { case single, multiple }
public enum LumenAccordionVariant: Sendable { case `default`, flush, hairline }
public enum LumenAccordionIcon: Sendable { case chevron, plus, none }

public struct LumenAccordionItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let title: String
    public let description: String?
    public let isDisabled: Bool

    public init(id: String, title: String, description: String? = nil, isDisabled: Bool = false) {
        self.id = id; self.title = title; self.description = description; self.isDisabled = isDisabled
    }
}

func lumenAccordionSelection(_ expanded: Set<String>, id: String, mode: LumenAccordionMode, enabled: Bool) -> Set<String> {
    guard enabled else { return expanded }
    if expanded.contains(id) { return expanded.subtracting([id]) }
    return mode == .single ? [id] : expanded.union([id])
}

func lumenAccordionEffectiveSelection(_ expanded: Set<String>, items: [LumenAccordionItem], mode: LumenAccordionMode) -> Set<String> {
    guard mode == .single else { return expanded }
    guard let first = items.first(where: { expanded.contains($0.id) }) else { return [] }
    return [first.id]
}

/// The flush variant's open-section bar. Like the web bar (`inset-inline-start: -0.875rem`), it hangs
/// in the leading gutter outside the header, so the title keeps its position. Hosts need this much
/// leading space, as a padded card or list row provides.
enum LumenAccordionFlushMarker {
    static let width: CGFloat = 3
    static let height: CGFloat = 20
    static let gutter: CGFloat = 14

    static func isVisible(variant: LumenAccordionVariant, open: Bool) -> Bool { variant == .flush && open }
}

public struct LumenAccordion<Content: View>: View {
    @State private var internalExpanded: Set<String>
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.colorSchemeContrast) private var contrast
    private let externalExpanded: Binding<Set<String>>?
    private let items: [LumenAccordionItem]
    private let mode: LumenAccordionMode
    private let variant: LumenAccordionVariant
    private let icon: LumenAccordionIcon
    private let content: (LumenAccordionItem) -> Content

    public init(items: [LumenAccordionItem], expanded: Binding<Set<String>>, mode: LumenAccordionMode = .multiple,
                variant: LumenAccordionVariant = .default, icon: LumenAccordionIcon = .chevron,
                @ViewBuilder content: @escaping (LumenAccordionItem) -> Content) {
        self.items = items; externalExpanded = expanded; _internalExpanded = State(initialValue: [])
        self.mode = mode; self.variant = variant; self.icon = icon; self.content = content
    }

    public init(items: [LumenAccordionItem], defaultExpanded: Set<String> = [], mode: LumenAccordionMode = .multiple,
                variant: LumenAccordionVariant = .default, icon: LumenAccordionIcon = .chevron,
                @ViewBuilder content: @escaping (LumenAccordionItem) -> Content) {
        self.items = items; externalExpanded = nil; _internalExpanded = State(initialValue: defaultExpanded)
        self.mode = mode; self.variant = variant; self.icon = icon; self.content = content
    }

    private var expanded: Binding<Set<String>> { externalExpanded ?? $internalExpanded }

    public var body: some View {
        VStack(spacing: variant == .default ? LumenSpacing.md : 0) {
            if variant != .default { LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased)) }
            ForEach(lumenEverydayValidIDs(items.map(\.id)) ? items : []) { item in section(item) }
        }
        // Sections below an opening or closing panel move with it, from a tap or a binding.
        .lumenDisclosureMotion(lumenAccordionEffectiveSelection(expanded.wrappedValue, items: items, mode: mode))
    }

    private func section(_ item: LumenAccordionItem) -> some View {
        let effective = lumenAccordionEffectiveSelection(expanded.wrappedValue, items: items, mode: mode)
        let open = effective.contains(item.id)
        let shape = RoundedRectangle(cornerRadius: variant == .default ? theme.surfaceRadius(.lg) : 0)
        return VStack(alignment: .leading, spacing: 0) {
            Button {
                guard isEnabled && !item.isDisabled else { return }
                LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                    expanded.wrappedValue = lumenAccordionSelection(effective, id: item.id,
                        mode: mode, enabled: isEnabled && !item.isDisabled)
                }
            } label: {
                HStack(spacing: LumenSpacing.md) {
                    Text(verbatim: item.title).font(theme.font(.callout, weight: .semibold))
                        .frame(maxWidth: .infinity, alignment: .leading)
                    if icon != .none {
                        LumenGlyph(icon == .plus ? (open ? .minus : .plus) : .chevronDown, size: 16,
                                   relativeTo: .callout, color: open ? theme.colors.ink : theme.colors.inkMuted)
                            .rotationEffect(.degrees(icon == .chevron && open ? 180 : 0))
                            .frame(width: 32, height: 32)
                            .background(Circle().fill(variant == .default ? (open ? theme.colors.surfaceStrong : theme.colors.surfaceMuted) : .clear))
                            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: open)
                    }
                }
                .padding(.horizontal, variant == .default ? LumenSpacing.lg : LumenSpacing.xs)
                .padding(.vertical, variant == .default ? LumenSpacing.md : LumenSpacing.lg)
                .frame(minHeight: variant == .default ? 56 : 64)
                .contentShape(Rectangle())
                .overlay(alignment: .leading) {
                    if LumenAccordionFlushMarker.isVisible(variant: variant, open: open) {
                        // Negative leading padding moves the bar into the gutter and mirrors under RTL.
                        Capsule().fill(theme.colors.brand)
                            .frame(width: LumenAccordionFlushMarker.width, height: LumenAccordionFlushMarker.height)
                            .padding(.leading, -LumenAccordionFlushMarker.gutter)
                            .allowsHitTesting(false).accessibilityHidden(true)
                    }
                }
            }
            .buttonStyle(LumenAccordionHeaderStyle(hairline: variant == .hairline)).disabled(item.isDisabled)
            .opacity(item.isDisabled || !isEnabled ? 0.6 : 1)
            .accessibilityLabel(Text(verbatim: item.title))
            .accessibilityHint(Text(verbatim: item.description ?? ""))
            .accessibilityValue(open ? Text("Expanded") : Text("Collapsed"))
            // Clip only the moving body. The flush header's marker hangs outside the leading edge.
            VStack(alignment: .leading, spacing: 0) {
                if open {
                    // Default-tone LumenText reads the content color, so both match the web panel's ink-soft.
                    content(item).font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.inkSoft)
                        .environment(\.lumenControlContentColor, theme.colors.inkSoft)
                        .padding(.horizontal, variant == .default ? LumenSpacing.lg : LumenSpacing.xs)
                        .padding(.bottom, LumenSpacing.lg)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .lumenDisclosureBody()
                }
            }
            .clipped()
            if variant != .default { LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased)) }
        }
        .background(shape.fill(variant == .default ? theme.colors.surface : .clear))
        .overlay(shape.strokeBorder(variant == .default ? theme.cardBorder(increasedContrast: contrast == .increased) : .clear, lineWidth: 1))
    }
}

private struct LumenAccordionHeaderStyle: ButtonStyle {
    @Environment(\.lumenTheme) private var theme
    let hairline: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(hairline && configuration.isPressed ? theme.colors.brand : theme.colors.ink)
            .background(configuration.isPressed ? theme.colors.surfaceMuted : .clear)
    }
}

public enum LumenPopoverPlacement: Sendable { case bottomStart, bottomEnd, topStart, topEnd }

public extension View {
    /// Anchored native presentation. iOS 16.0–16.3 uses the system's adaptive sheet on narrow screens.
    func lumenPopover<Content: View>(isPresented: Binding<Bool>, placement: LumenPopoverPlacement = .bottomStart,
                                    @ViewBuilder content: @escaping () -> Content) -> some View {
        modifier(LumenPopoverModifier(isPresented: isPresented, placement: placement, panel: content))
    }
}

private struct LumenPopoverModifier<Panel: View>: ViewModifier {
    @Binding var isPresented: Bool
    @Environment(\.layoutDirection) private var direction
    @AccessibilityFocusState private var anchorFocused: Bool
    let placement: LumenPopoverPlacement
    @ViewBuilder let panel: () -> Panel

    private var top: Bool { placement == .topStart || placement == .topEnd }
    private var start: Bool { placement == .topStart || placement == .bottomStart }
    private var point: UnitPoint {
        UnitPoint(x: start == (direction == .leftToRight) ? 0 : 1, y: top ? 0 : 1)
    }

    func body(content: Content) -> some View {
        content
            .accessibilityValue(isPresented ? Text("Expanded") : Text("Collapsed"))
            .accessibilityFocused($anchorFocused)
            .popover(isPresented: $isPresented, attachmentAnchor: .point(point), arrowEdge: top ? .bottom : .top) {
                LumenPopoverPanel(content: panel)
            }
            .lumenOnValueChange(of: isPresented) { open in
                if !open { anchorFocused = true }
            }
    }
}

private struct LumenPopoverPanel<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.colorSchemeContrast) private var contrast
    @ViewBuilder let content: () -> Content

    var body: some View {
        LumenPopoverViewport {
            // Default-tone LumenText reads the content color, so both match the web panel's ink-soft.
            VStack(alignment: .leading, spacing: LumenSpacing.md, content: content)
                .font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.inkSoft)
                .environment(\.lumenControlContentColor, theme.colors.inkSoft)
        }
        .background(theme.colors.surface)
        .clipShape(RoundedRectangle(cornerRadius: theme.surfaceRadius(.md)))
        .overlay(RoundedRectangle(cornerRadius: theme.surfaceRadius(.md)).strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased), lineWidth: 1))
        .lumenShadow(theme.depthShadow(.sm))
    }
}

/// Shared sizing and focus for anchored panels. Tooltips leave the surface and arrow to the system.
struct LumenPopoverViewport<Content: View>: View {
    @State private var contentHeight: CGFloat = 1
    @AccessibilityFocusState private var panelFocused: Bool
    @ViewBuilder let content: () -> Content

    var body: some View {
        ScrollView {
            content()
                .frame(maxWidth: .infinity, alignment: .leading).padding(LumenSpacing.lg)
                .fixedSize(horizontal: false, vertical: true)
                .background(GeometryReader { proxy in
                    Color.clear.preference(key: LumenPopoverHeightKey.self, value: proxy.size.height)
                })
        }
        .frame(idealWidth: 288, maxWidth: 288)
        .frame(idealHeight: min(contentHeight, 480), maxHeight: min(contentHeight, 480))
        .onPreferenceChange(LumenPopoverHeightKey.self) { contentHeight = max(1, $0) }
        .accessibilityElement(children: .contain)
        .accessibilityFocused($panelFocused)
        .onAppear { panelFocused = true }
        .modifier(LumenEverydayPopoverAdaptation())
        .lumenOutsideToolbar()
    }
}

private struct LumenPopoverHeightKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

private struct LumenEverydayPopoverAdaptation: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 16.4, macOS 13.3, *) {
            content.presentationCompactAdaptation(.popover)
        } else {
            content
        }
    }
}
#endif
