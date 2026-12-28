// cspell:words Lista Galería Controles demostración Abrir ejemplo vivo Abre completo probar cada estado Mostrar lista completa Solo envía nada
import LumenIcons
import LumenUI
import SwiftUI

/// How the Library presents the catalog. The list stays the default so existing routes,
/// launch arguments, and automation keep opening the directory.
enum PlaygroundCatalogBrowseMode: String, CaseIterable, Identifiable {
    case list
    case gallery

    var id: String { rawValue }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .list: locale.text("List", "Lista")
        case .gallery: locale.text("Gallery", "Galería")
        }
    }

    var icon: LumenIconName {
        switch self {
        case .list: .layoutList
        case .gallery: .layoutGrid
        }
    }

    var toggled: PlaygroundCatalogBrowseMode { self == .list ? .gallery : .list }
}

/// Gallery ordering and the components that carry a compact live sample.
enum PlaygroundGallery {
    /// Components drawn live inside their gallery card. Every name is a catalog entry.
    static let liveSamples: [String] = [
        "Button", "Chip", "Toggle", "Checkbox", "Slider", "Segmented control", "Search field", "Rating",
        "Badge", "Spinner", "Progress", "Toast", "Sparkline", "Avatar", "Stat", "Gauge"
    ]

    static func hasLiveSample(_ name: String) -> Bool {
        liveSamples.contains(name)
    }

    /// Visible names grouped by live category, live samples first, catalog order otherwise.
    static func sections(
        for names: [String],
        categories: [PlaygroundComponentCategory] = PlaygroundCatalog.liveCategories
    ) -> [(category: PlaygroundComponentCategory, names: [String])] {
        categories.compactMap { category in
            let members = names.filter { PlaygroundCatalog.category(for: $0) == category }
            guard !members.isEmpty else { return nil }
            let live = members.filter(hasLiveSample)
            return (category, live + members.filter { !hasLiveSample($0) })
        }
    }
}

/// Live, interactive cards for the visible catalog. Each card opens the complete example.
struct PlaygroundComponentGallery: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.playgroundLocale) private var locale

    let names: [String]
    let open: (String) -> Void
    let showList: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            ForEach(PlaygroundGallery.sections(for: names), id: \.category) { section in
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenSectionHeader(
                        .verbatim(section.category.localizedTitle(locale)),
                        count: String(section.names.count)
                    )
                    LazyVGrid(columns: columns, alignment: .leading, spacing: LumenSpacing.md) {
                        ForEach(section.names, id: \.self) { name in
                            PlaygroundGalleryCard(name: name, open: { open(name) })
                        }
                    }
                }
            }
            if !names.isEmpty {
                LumenButton(.verbatim(locale.text("Show the full list", "Mostrar la lista completa")),
                            intent: .secondary, action: showList)
                    .accessibilityIdentifier("gallery-show-list")
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("component-gallery")
    }

    private var columns: [GridItem] {
        let minimum: CGFloat = dynamicTypeSize.isAccessibilitySize ? 320 : 240
        return [GridItem(.adaptive(minimum: minimum), spacing: LumenSpacing.md, alignment: .top)]
    }
}

private struct PlaygroundGalleryCard: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale

    let name: String
    let open: () -> Void

    var body: some View {
        let live = PlaygroundGallery.hasLiveSample(name)
        LumenCard(padding: .md, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(name), variant: .label)
                        .accessibilityAddTraits(.isHeader)
                    Spacer(minLength: LumenSpacing.xs)
                    if live {
                        LumenBadge(.verbatim(locale.text("Live", "En vivo")), tone: .accent)
                    }
                }
                LumenSurface(tone: .muted, padding: .md, radius: .md) {
                    Group {
                        if live {
                            PlaygroundGallerySample(name: name)
                        } else {
                            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                                LumenIcon(name: PlaygroundCatalog.category(for: name).showcaseIcon, size: .md,
                                          color: theme.colors.brand)
                                LumenText(.verbatim(locale.text("Open the full example to try every state.",
                                                                "Abre el ejemplo completo para probar cada estado.")),
                                          variant: .caption, tone: .soft)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, minHeight: 72, alignment: .leading)
                }
                LumenButton(.verbatim(locale.text("Open example", "Abrir ejemplo")), intent: .quiet, size: .sm,
                            action: open)
                    .accessibilityLabel(Text(verbatim: locale.text("Open \(name) example", "Abrir ejemplo de \(name)")))
                    .accessibilityIdentifier("gallery-entry-" + PlaygroundComponentSearch.normalized(name))
            }
        }
        .accessibilityElement(children: .contain)
    }
}

/// Small, local samples. State lives in each card and is never persisted.
private struct PlaygroundGallerySample: View {
    let name: String
    @State private var count = 0
    @State private var isOn = true
    @State private var value = 64.0
    @State private var choice = "week"
    @State private var text = ""
    @State private var rating = 4

    var body: some View {
        switch name {
        case "Button":
            HStack(spacing: LumenSpacing.sm) {
                LumenButton("Save", size: .sm) { count += 1 }
                LumenText(.verbatim("\(count)"), variant: .caption, tone: .soft)
                    .monospacedDigit()
                    .accessibilityLabel(Text(verbatim: "Pressed \(count) times"))
            }
        case "Chip":
            FlowLayout {
                LumenChip("Design", selected: isOn, onPress: { isOn.toggle() })
                LumenChip("Research", selected: !isOn, onPress: { isOn.toggle() })
            }
        case "Toggle":
            LumenToggle("Notifications", isOn: $isOn)
        case "Checkbox":
            LumenCheckbox("Reviewed", isChecked: $isOn)
        case "Slider":
            LumenSlider("Volume", value: $value, in: 0...100, step: 1, valueLabel: "\(Int(value))%")
        case "Segmented control":
            LumenSegmentedControl("Range", selection: $choice, options: [
                LumenSelectionOption("Day", value: "day"),
                LumenSelectionOption("Week", value: "week"),
                LumenSelectionOption("Month", value: "month")
            ])
        case "Search field":
            LumenSearchField("Search samples", text: $text)
        case "Rating":
            LumenRating("Sample rating", value: $rating)
        case "Badge":
            FlowLayout {
                LumenBadge("Ready", tone: .success)
                LumenBadge("Review", tone: .warning)
                LumenBadge("Blocked", tone: .danger, variant: .outline)
            }
        case "Spinner":
            LumenSpinner("Loading sample")
        case "Progress":
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                LumenProgress(value: value, label: "Upload")
                LumenButton("Advance", intent: .secondary, size: .sm) { value = value >= 100 ? 0 : min(value + 12, 100) }
            }
        case "Toast":
            if isOn {
                LumenToast("Saved", description: "Sample only.", variant: .success, onDismiss: { isOn = false })
            } else {
                LumenButton("Show toast", intent: .secondary, size: .sm) { isOn = true }
            }
        case "Sparkline":
            LumenSparkline(label: "Sample trend", values: [8, 12, 9, 15, 18, 14, 21], area: true)
                .frame(height: 44)
        case "Avatar":
            HStack(spacing: LumenSpacing.sm) {
                LumenAvatar(fallback: "LM", size: .sm, label: "Lumen member")
                LumenAvatar(fallback: "UI", size: .sm, label: "Interface team")
            }
        case "Stat":
            LumenStat("Visitors", value: "1,284", density: .compact, icon: .activity, tone: .brand)
        case "Gauge":
            LumenGauge("Coverage", value: value, valueLabel: "\(Int(value))%", tone: .success)
        default:
            EmptyView()
        }
    }
}

/// One consistent, collapsible container for example-only state controls, such as forcing a
/// loading or error state. The product content around it stays free of demo chrome.
struct PlaygroundDemoControls<Content: View>: View {
    @Environment(\.playgroundLocale) private var locale
    @State private var internalExpanded: Bool
    private let externalExpanded: Binding<Bool>?
    private let content: Content

    init(initiallyExpanded: Bool = false, @ViewBuilder content: () -> Content) {
        _internalExpanded = State(initialValue: initiallyExpanded)
        externalExpanded = nil
        self.content = content()
    }

    init(isExpanded: Binding<Bool>, @ViewBuilder content: () -> Content) {
        _internalExpanded = State(initialValue: isExpanded.wrappedValue)
        externalExpanded = isExpanded
        self.content = content()
    }

    var body: some View {
        LumenSurface(tone: .muted, padding: .md, radius: .md) {
            LumenDisclosure(
                locale.text("Demo controls", "Controles de demostración"),
                isExpanded: externalExpanded ?? $internalExpanded,
                description: locale.text("Example state only. Nothing is sent.",
                                         "Solo estado de ejemplo. No se envía nada.")
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    content
                }
                .padding(.top, LumenSpacing.sm)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("demo-controls")
    }
}

/// Separates the groups of a long example card, such as Forms or Feedback. It draws only when
/// several groups share the card, so a focused example starts directly with its control, and
/// the first visible group has no rule above it.
struct PlaygroundDemoGroupHeading: View {
    private let title: String
    private let isVisible: Bool
    private let isFirst: Bool

    /// `group` names the catalog entry the heading introduces; `groups` lists the card's entries.
    init(_ group: String, title: String? = nil, groups: [String], isShown: (String) -> Bool) {
        let shown = groups.filter(isShown)
        self.title = title ?? group
        isVisible = shown.count > 1 && shown.contains(group)
        isFirst = shown.first == group
    }

    var body: some View {
        if isVisible {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                if !isFirst {
                    LumenDivider()
                        .padding(.top, LumenSpacing.sm)
                }
                LumenText(.verbatim(title), variant: .caption, tone: .soft)
                    .accessibilityAddTraits(.isHeader)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
