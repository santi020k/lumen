// cspell:words Contraste
// cspell:words Ajustes vista previa Texto grande Espaciado compacto Comparar estados Siguiente estilo
// cspell:words Lista Galería Controles demostración Abrir ejemplo vivo Abre completo probar cada estado Mostrar lista completa Solo envía nada
// cspell:words Predeterminado Sólido Tintado Contorno Compacto Redondeado Tarjeta seleccionable Fila descriptiva Anillo
// cspell:words Mosaicos iconos Subrayado Píldora icono texto insignia Ancho Estándar Unidos Separados Continuo pasos límites
// cspell:words Estrellas Corazones Números Relleno Mínimo Etiqueta fija Restablecer Ampliar Listo Selección Campos Acciones
// cspell:words Revisado Revisión Diario Semanal Mensual Rango Semana actualizaciones Formato Negrita Cursiva Nombre proyecto
// cspell:words Volumen Buscar muestras Valoración Notificaciones Diseño Investigación Guardar Pulsado veces Listo Bloqueado
// cspell:words Cargando Subida Avanzar Guardado Mostrar aviso Tendencia Miembro Equipo interfaz Visitantes Cobertura Bandeja
// cspell:words entrada Archivo Correo electrónico completa Vacío Seleccionado Mixto Desactivado Escrito Cargando Guardando cambios
// cspell:words Elige estilo Muestra ampliada Comparación lado alterna Riel Frecuencia Día Descartar Borrar búsqueda
// cspell:words Escribe correo mensajes leer Marca borrador listo compartir Estilo muestra Ampliar ejemplo completo
// cspell:words Resumen semanal Etiqueta fija Comparar estilos Mes este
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

/// One look a gallery card can show. The first look in a list is what the component draws without
/// an appearance. `standard` passes no appearance; only components whose unstyled look matches
/// none of their appearances list it, so a picker never offers the same look twice.
struct PlaygroundGalleryStyle: Equatable, Identifiable {
    let id: String
    let english: String
    let spanish: String

    func title(_ locale: PlaygroundRuntimeLocale) -> String { locale.text(english, spanish) }

    static let standard = Self(id: "default", english: "Default", spanish: "Predeterminado")
}

/// Gallery ordering and the components that carry a compact live sample.
enum PlaygroundGallery {
    /// Components drawn live inside their gallery card. Every name is a catalog entry.
    static let liveSamples: [String] = [
        "Button", "Chip", "Toggle", "Checkbox", "Slider", "Segmented control", "Search field", "Rating",
        "Radio group", "Tabs", "Toggle group", "Text field", "Badge", "Spinner", "Progress", "Toast", "Sparkline", "Avatar", "Stat", "Gauge"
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

    /// Every look a card offers: each cross-platform appearance, the component's default first,
    /// then the SwiftUI variants. Segmented control alone adds `standard`, because its unstyled
    /// look differs from every appearance. A component without looks returns an empty list.
    static func styles(for name: String) -> [PlaygroundGalleryStyle] {
        switch name {
        case "Checkbox": [
            .init(id: "solid", english: "Solid", spanish: "Sólido"),
            .init(id: "tinted", english: "Tinted", spanish: "Tintado"),
            .init(id: "outlined", english: "Outlined", spanish: "Contorno"),
            .init(id: "compact", english: "Compact", spanish: "Compacto"),
            .init(id: "rounded", english: "Rounded", spanish: "Redondeado"),
            .init(id: "circular", english: "Circular", spanish: "Circular"),
            .init(id: "card", english: "Selectable card", spanish: "Tarjeta seleccionable"),
            .init(id: "row", english: "Descriptive row", spanish: "Fila descriptiva")
        ]
        case "Radio group": [
            .init(id: "ring", english: "Ring", spanish: "Anillo"),
            .init(id: "solid", english: "Solid", spanish: "Sólido"),
            .init(id: "trailing", english: "Trailing", spanish: "Al final"),
            .init(id: "row", english: "Row", spanish: "Fila"),
            .init(id: "icons", english: "With icons", spanish: "Con iconos"),
            .init(id: "horizontal", english: "Horizontal", spanish: "Horizontal"),
            .init(id: "tiles", english: "Tiles", spanish: "Mosaicos")
        ]
        case "Tabs": [
            .init(id: "track", english: "Track", spanish: "Riel"),
            .init(id: "underline", english: "Underline", spanish: "Subrayado"),
            .init(id: "pill", english: "Pill", spanish: "Píldora"),
            .init(id: "icon", english: "Icon only", spanish: "Solo icono"),
            .init(id: "iconAndTitle", english: "Icon and label", spanish: "Icono y texto"),
            .init(id: "badge", english: "With badge", spanish: "Con insignia"),
            .init(id: "fullWidth", english: "Full width", spanish: "Ancho completo")
        ]
        case "Segmented control": [
            .standard,
            .init(id: "compact", english: "Compact", spanish: "Compacto"),
            .init(id: "fill", english: "Fill", spanish: "Relleno"),
            .init(id: "icons", english: "Icons", spanish: "Iconos")
        ]
        case "Toggle": [
            .init(id: "standard", english: "Standard", spanish: "Estándar"),
            .init(id: "compact", english: "Compact", spanish: "Compacto"),
            .init(id: "icon", english: "With icon", spanish: "Con icono")
        ]
        case "Toggle group": [
            .init(id: "connected", english: "Connected", spanish: "Unidos"),
            .init(id: "separated", english: "Separated", spanish: "Separados"),
            .init(id: "pill", english: "Pill", spanish: "Píldora")
        ]
        case "Slider": [
            .init(id: "continuous", english: "Continuous", spanish: "Continuo"),
            .init(id: "stepped", english: "Stepped", spanish: "Por pasos"),
            .init(id: "labeled", english: "Labeled", spanish: "Con límites")
        ]
        case "Rating": [
            .init(id: "stars", english: "Stars", spanish: "Estrellas"),
            .init(id: "hearts", english: "Hearts", spanish: "Corazones"),
            .init(id: "numbers", english: "Numbers", spanish: "Números")
        ]
        case "Text field": [
            .init(id: "outlined", english: "Outlined", spanish: "Contorno"),
            .init(id: "filled", english: "Filled", spanish: "Relleno"),
            .init(id: "minimal", english: "Minimal", spanish: "Mínimo")
        ]
        default: []
        }
    }

    /// The Day, Week and Month options Tabs and Segmented control share, in order, matching Android.
    static let rangeValues = ["day", "week", "month"]

    /// One icon per range, so Month reads as a calendar of days rather than a clock.
    static func rangeIcon(_ value: String) -> LumenIconName {
        switch value {
        case "day": .sun
        case "month": .calendarDays
        default: .calendar
        }
    }

    /// A whole percentage in the chosen language, such as "60%" or "60 %".
    static func percent(_ value: Double, locale: PlaygroundRuntimeLocale) -> String {
        (value / 100).formatted(.percent.precision(.fractionLength(0)).locale(locale.formattingLocale))
    }

    /// The look Compare styles opens beside the current one: the next look, wrapping, so the two
    /// panes start distinct, such as Solid beside Tinted. A stale index starts from the first look.
    static func comparisonStyle(for index: Int, count: Int) -> Int {
        guard count > 1 else { return 0 }
        let current = (0..<count).contains(index) ? index : 0
        return (current + 1) % count
    }

    /// "2 of 9": the chosen look's position, for the picker's spoken value and visible caption.
    static func position(_ index: Int, of count: Int, locale: PlaygroundRuntimeLocale) -> String {
        let shown = min(max(index, 0), max(count - 1, 0)) + 1
        return locale.text("\(shown) of \(count)", "\(shown) de \(count)")
    }
}

/// The state of one card's sample. The gallery keeps it per component, so it survives scrolling,
/// preview-setting changes, style changes and the expanded preview, and Reset returns to `initial`.
struct PlaygroundGallerySampleState: Equatable {
    var style = 0
    var formats: Set<String> = ["bold"]
    var count = 0
    var isOn = true
    /// The second switch in the Toggle sample, off at first, so the card shows both states.
    var secondaryOn = false
    var layoutReviewed = false
    /// Keeps the Text field title visible in every field style.
    var persistentLabel = false
    var value = 60.0
    var choice = "week"
    var text = ""
    var rating = 4

    static let initial = Self()

    var isModified: Bool { self != .initial }
}

/// The three comparison sets in the gallery's Compare panel.
enum PlaygroundGalleryComparison: String, CaseIterable, Identifiable {
    case selection
    case fields
    case actions

    var id: String { rawValue }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .selection: locale.text("Selection", "Selección")
        case .fields: locale.text("Fields", "Campos")
        case .actions: locale.text("Actions", "Acciones")
        }
    }
}

/// Presents one card's sample in a sheet at full width.
private struct PlaygroundGalleryExpansion: Identifiable {
    let name: String
    var id: String { name }
}

/// Live, interactive cards for the visible catalog. Each card opens the complete example.
struct PlaygroundComponentGallery: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.playgroundLocale) private var locale

    @State private var expanded = false
    @State private var largeText = false
    @State private var compact = false
    @State private var compare = false
    @State private var comparison = PlaygroundGalleryComparison.selection
    @Binding var cardStates: [String: PlaygroundGallerySampleState]
    @State private var expandedCard: PlaygroundGalleryExpansion?
    let names: [String]
    let open: (String) -> Void
    let showList: () -> Void

    var body: some View {
        let sections = PlaygroundGallery.sections(for: names)
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenDisclosure(locale.text("Preview settings", "Ajustes de vista previa"), isExpanded: $expanded) {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenToggle(LocalizedStringKey(locale.text("Compact spacing", "Espaciado compacto")), isOn: $compact)
                    LumenToggle(LocalizedStringKey(locale.text("Larger text", "Texto grande")), isOn: $largeText)
                    LumenToggle(LocalizedStringKey(locale.text("Compare states", "Comparar estados")), isOn: $compare)
                }
            }
            if compare {
                PlaygroundGalleryComparisonPanel(comparison: $comparison)
            }
            ForEach(sections, id: \.category) { section in
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    if sections.count > 1 {
                        LumenSectionHeader(.verbatim(section.category.localizedTitle(locale)), count: String(section.names.count))
                    }
                    LazyVGrid(columns: columns, alignment: .leading, spacing: LumenSpacing.md) {
                        ForEach(section.names, id: \.self) { name in
                            PlaygroundGalleryCard(name: name, compact: compact, state: state(for: name),
                                                  open: { open(name) },
                                                  expand: { expandedCard = PlaygroundGalleryExpansion(name: name) })
                                .dynamicTypeSize(largeText ? max(dynamicTypeSize, .xxxLarge) : dynamicTypeSize)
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
        .sheet(item: $expandedCard) { card in
            PlaygroundGalleryExpandedPreview(name: card.name, state: state(for: card.name),
                                             open: { expandedCard = nil; open(card.name) },
                                             close: { expandedCard = nil })
                .environment(\.playgroundLocale, locale)
                .dynamicTypeSize(largeText ? max(dynamicTypeSize, .xxxLarge) : dynamicTypeSize)
        }
    }

    private func state(for name: String) -> Binding<PlaygroundGallerySampleState> {
        Binding(get: { cardStates[name] ?? .initial }, set: { cardStates[name] = $0 })
    }

    private var columns: [GridItem] {
        if dynamicTypeSize.isAccessibilitySize || largeText { return [GridItem(.flexible())] }
        let minimum: CGFloat = 260
        return [GridItem(.adaptive(minimum: minimum), spacing: LumenSpacing.md, alignment: .top)]
    }
}

/// The look picker shared by cards and the expanded preview: a menu of every look plus its
/// position, both read as one control.
private struct PlaygroundGalleryStylePicker: View {
    @Environment(\.playgroundLocale) private var locale
    let name: String
    @Binding var index: Int

    var body: some View {
        let styles = PlaygroundGallery.styles(for: name)
        let position = PlaygroundGallery.position(index, of: styles.count, locale: locale)
        let current = styles.indices.contains(index) ? styles[index].title(locale) : ""
        HStack(spacing: LumenSpacing.sm) {
            LumenPicker(LocalizedStringKey(locale.text("\(name) style", "Estilo de \(name)")),
                        selection: $index, style: .menu, showsLabel: false) {
                ForEach(styles.indices, id: \.self) { item in
                    Text(verbatim: styles[item].title(locale)).tag(item)
                }
            }
            .accessibilityValue(Text(verbatim: "\(current), \(position)"))
            .accessibilityIdentifier("gallery-style-" + PlaygroundComponentSearch.normalized(name))
            LumenText(.verbatim(position), variant: .caption, tone: .muted)
                .monospacedDigit()
                .accessibilityHidden(true)
            Spacer(minLength: 0)
        }
    }
}

private struct PlaygroundGalleryCard: View {
    @Environment(\.playgroundLocale) private var locale

    let name: String
    let compact: Bool
    @Binding var state: PlaygroundGallerySampleState
    let open: () -> Void
    let expand: () -> Void

    init(name: String, compact: Bool, state: Binding<PlaygroundGallerySampleState>,
         open: @escaping () -> Void, expand: @escaping () -> Void) {
        self.name = name
        self.compact = compact
        _state = state
        self.open = open
        self.expand = expand
    }

    var body: some View {
        let styles = PlaygroundGallery.styles(for: name)
        let live = PlaygroundGallery.hasLiveSample(name)
        LumenCard(padding: compact ? .sm : .md, radius: .lg) {
            VStack(alignment: .leading, spacing: compact ? LumenSpacing.xs : LumenSpacing.sm) {
                // Every header has the same height and action order, so titles line up across a row.
                HStack(alignment: .center, spacing: LumenSpacing.xs) {
                    LumenText(.verbatim(name), variant: .label)
                        .lineLimit(2)
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityAddTraits(.isHeader)
                    Spacer(minLength: 0)
                    if live {
                        LumenIconButton(name: .rotateCcw,
                                        label: .verbatim(locale.text("Reset \(name) sample", "Restablecer muestra de \(name)")),
                                        size: .sm, disabled: !state.isModified) {
                            state = .initial
                        }
                        .accessibilityIdentifier("gallery-reset-" + PlaygroundComponentSearch.normalized(name))
                        LumenIconButton(name: .maximize2,
                                        label: .verbatim(locale.text("Expand \(name) preview", "Ampliar vista previa de \(name)")),
                                        size: .sm, action: expand)
                            .accessibilityIdentifier("gallery-expand-" + PlaygroundComponentSearch.normalized(name))
                    }
                    LumenIconButton(name: .chevronRight,
                                    label: .verbatim(locale.text("Open \(name) example", "Abrir ejemplo de \(name)")),
                                    size: .sm, action: open)
                        .accessibilityIdentifier("gallery-entry-" + PlaygroundComponentSearch.normalized(name))
                }
                .frame(minHeight: LumenControlMetrics.mdHeight)
                if !styles.isEmpty {
                    PlaygroundGalleryStylePicker(name: name, index: $state.style)
                }
                if live {
                    PlaygroundGallerySample(name: name, state: $state)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .accessibilityElement(children: .contain)
    }
}

/// One sample at full width in a sheet, sharing the card's state so changes carry back.
private struct PlaygroundGalleryExpandedPreview: View {
    @Environment(\.playgroundLocale) private var locale
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var comparing = false
    @State private var alternateStyle = 1
    let name: String
    @Binding var state: PlaygroundGallerySampleState
    let open: () -> Void
    let close: () -> Void

    init(name: String, state: Binding<PlaygroundGallerySampleState>, open: @escaping () -> Void,
         close: @escaping () -> Void) {
        self.name = name
        _state = state
        self.open = open
        self.close = close
    }

    // Both panes edit one live example. Choosing the other pane's look swaps their styles.
    private func pane(alternate: Bool) -> Binding<PlaygroundGallerySampleState> {
        Binding(get: {
            var sample = state
            if alternate { sample.style = alternateStyle }
            return sample
        }, set: { next in
            var sample = next
            if alternate {
                sample.style = next.style == state.style ? alternateStyle : state.style
                alternateStyle = next.style
            } else if comparing && next.style == alternateStyle {
                alternateStyle = state.style
            }
            state = sample
        })
    }

    private func sample(_ binding: Binding<PlaygroundGallerySampleState>) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if !PlaygroundGallery.styles(for: name).isEmpty {
                PlaygroundGalleryStylePicker(name: name, index: binding.style)
            }
            LumenCard(padding: .md, radius: .lg) {
                PlaygroundGallerySample(name: name, state: binding)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                HStack(alignment: .center, spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(name), variant: .title)
                        .accessibilityAddTraits(.isHeader)
                    Spacer(minLength: LumenSpacing.sm)
                    LumenButton(.verbatim(locale.text("Done", "Listo")), intent: .secondary, size: .sm, action: close)
                        .accessibilityIdentifier("gallery-expanded-done")
                }
                let styles = PlaygroundGallery.styles(for: name)
                if styles.count > 1 {
                    LumenToggle(LocalizedStringKey(locale.text("Compare styles", "Comparar estilos")),
                                isOn: Binding(get: { comparing }, set: { enabled in
                                    if enabled {
                                        alternateStyle = PlaygroundGallery.comparisonStyle(
                                            for: state.style, count: styles.count
                                        )
                                    }
                                    comparing = enabled
                                }))
                }
                let layout: GridItem.Size = comparing && !dynamicTypeSize.isAccessibilitySize
                    ? .adaptive(minimum: 296) : .flexible()
                LazyVGrid(columns: [GridItem(layout, spacing: LumenSpacing.md, alignment: .top)]) {
                    sample(pane(alternate: false))
                    if comparing { sample(pane(alternate: true)) }
                }
                FlowLayout {
                    LumenButton(.verbatim(locale.text("Reset", "Restablecer")), intent: .quiet, size: .sm,
                                disabled: !state.isModified && (!comparing || alternateStyle == 1)) {
                        state = .initial
                        alternateStyle = 1
                    }
                    LumenButton(.verbatim(locale.text("Open the full example", "Abrir el ejemplo completo")),
                                intent: .secondary, size: .sm, action: open)
                }
            }
            .padding(LumenSpacing.lg)
            .frame(maxWidth: 720, alignment: .leading)
            .frame(maxWidth: .infinity)
        }
        #if os(macOS)
        .frame(minWidth: 520, minHeight: 420)
        #endif
        .accessibilityIdentifier("gallery-expanded-preview")
    }
}

/// Small, local samples. State comes from the gallery and is never persisted.
private struct PlaygroundGallerySample: View {
    @Environment(\.playgroundLocale) private var locale
    let name: String
    @Binding var state: PlaygroundGallerySampleState

    init(name: String, state: Binding<PlaygroundGallerySampleState>) {
        self.name = name
        _state = state
    }

    private var style: String {
        let styles = PlaygroundGallery.styles(for: name)
        return styles.indices.contains(state.style) ? styles[state.style].id : PlaygroundGalleryStyle.standard.id
    }

    private func l(_ english: String, _ spanish: String) -> String { locale.text(english, spanish) }

    var body: some View {
        switch name {
        case "Button":
            HStack(spacing: LumenSpacing.sm) {
                LumenButton(.verbatim(l("Save", "Guardar")), size: .sm) { state.count += 1 }
                LumenText(.verbatim("\(state.count)"), variant: .caption, tone: .soft)
                    .monospacedDigit()
                    .accessibilityLabel(Text(verbatim: l("Pressed \(state.count) times", "Pulsado \(state.count) veces")))
            }
        case "Chip":
            FlowLayout {
                LumenChip(LocalizedStringKey(l("Design", "Diseño")), selected: state.isOn, onPress: { state.isOn.toggle() })
                LumenChip(LocalizedStringKey(l("Research", "Investigación")), selected: !state.isOn,
                          onPress: { state.isOn.toggle() })
            }
        case "Toggle":
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenToggle(.verbatim(l("Notifications", "Notificaciones")), isOn: $state.isOn,
                            appearance: LumenToggleAppearance(rawValue: style))
                LumenToggle(.verbatim(l("Weekly digest", "Resumen semanal")), isOn: $state.secondaryOn,
                            appearance: LumenToggleAppearance(rawValue: style))
            }
        case "Checkbox":
            VStack(alignment: .leading, spacing: style == "compact" ? 0 : LumenSpacing.sm) {
                checkbox(l("Contrast reviewed", "Contraste revisado"), checked: $state.isOn,
                         description: l("Text and controls", "Texto y controles"))
                checkbox(l("Layout reviewed", "Diseño revisado"), checked: $state.layoutReviewed,
                         description: l("Spacing at larger sizes", "Espaciado con texto grande"))
            }
        case "Radio group":
            radioGroup
        case "Tabs":
            tabs
        case "Toggle group":
            LumenToggleGroup(l("Formatting", "Formato"), selection: $state.formats, items: [
                .init(id: "bold", label: l("Bold", "Negrita")), .init(id: "italic", label: l("Italic", "Cursiva"))
            ], appearance: LumenToggleGroupAppearance(rawValue: style))
        case "Text field":
            textField
        case "Slider":
            slider
        case "Segmented control":
            LumenSegmentedControl(l("Range", "Rango"), selection: $state.choice,
                                  options: rangeOptions(icons: style == "icons"),
                                  showsLabel: false, appearance: LumenSegmentedControlAppearance(rawValue: style))
        case "Search field":
            LumenSearchField(l("Search samples", "Buscar muestras"), text: $state.text,
                             clearLabel: l("Clear search", "Borrar búsqueda"))
        case "Rating":
            LumenRating(l("Sample rating", "Valoración de muestra"), value: $state.rating,
                        appearance: LumenRatingAppearance(rawValue: style)) { option, maximum in
                l("\(option) of \(maximum)", "\(option) de \(maximum)")
            }
        case "Badge":
            FlowLayout {
                LumenBadge(.verbatim(l("Ready", "Listo")), tone: .success)
                LumenBadge(.verbatim(l("Review", "Revisión")), tone: .warning)
                LumenBadge(.verbatim(l("Blocked", "Bloqueado")), tone: .danger, variant: .outline)
            }
        case "Spinner":
            LumenSpinner(.verbatim(l("Loading sample", "Cargando muestra")))
        case "Progress":
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                LumenProgress(value: state.value, label: .verbatim(l("Upload", "Subida"))) { fraction, _ in
                    PlaygroundGallery.percent(fraction * 100, locale: locale)
                }
                LumenButton(.verbatim(l("Advance", "Avanzar")), intent: .secondary, size: .sm) {
                    state.value = state.value >= 100 ? 0 : min(state.value + 12, 100)
                }
            }
        case "Toast":
            if state.isOn {
                LumenToast(.verbatim(l("Saved", "Guardado")), description: .verbatim(l("Sample only.", "Solo de muestra.")),
                           variant: .success, onDismiss: { state.isOn = false },
                           dismissLabel: .verbatim(l("Dismiss", "Descartar")))
            } else {
                LumenButton(.verbatim(l("Show toast", "Mostrar aviso")), intent: .secondary, size: .sm) { state.isOn = true }
            }
        case "Sparkline":
            LumenSparkline(label: l("Sample trend", "Tendencia de muestra"), values: [8, 12, 9, 15, 18, 14, 21], area: true)
                .frame(height: 44)
        case "Avatar":
            HStack(spacing: LumenSpacing.sm) {
                LumenAvatar(fallback: "LM", size: .sm, label: l("Lumen member", "Miembro de Lumen"))
                LumenAvatar(fallback: "UI", size: .sm, label: l("Interface team", "Equipo de interfaz"))
            }
        case "Stat":
            LumenStat(LocalizedStringKey(l("Visitors", "Visitantes")), value: (1284).formatted(.number.locale(locale.formattingLocale)),
                      density: .compact, icon: .activity, tone: .brand)
        case "Gauge":
            LumenGauge(LocalizedStringKey(l("Coverage", "Cobertura")), value: state.value,
                       valueLabel: PlaygroundGallery.percent(state.value, locale: locale), tone: .success)
        default:
            EmptyView()
        }
    }

    // MARK: Samples with SwiftUI variants

    private func checkbox(_ label: String, checked: Binding<Bool>, description: String) -> LumenCheckbox {
        let describes = style == "card" || style == "row"
        let box = LumenCheckbox(label, isChecked: checked, description: describes ? description : nil,
                                appearance: LumenCheckboxAppearance(rawValue: style))
        return switch style {
        case "rounded": box.markShape(.rounded)
        case "circular": box.markShape(.circular)
        case "card": box.layout(.card)
        case "row": box.layout(.row)
        default: box
        }
    }

    private var frequencyOptions: [LumenSelectionOption<String>] {
        let withIcons = style == "icons" || style == "tiles"
        let options = [
            (LumenSelectionOption(l("Daily", "Diario"), value: "day"), LumenIconName.sun),
            (LumenSelectionOption(l("Weekly", "Semanal"), value: "week"), LumenIconName.calendar),
            (LumenSelectionOption(l("Monthly", "Mensual"), value: "month"), LumenIconName.calendarDays)
        ]
        return options.map { entry -> LumenSelectionOption<String> in
            guard withIcons else { return entry.0 }
            return entry.0.icon { LumenIcon(name: entry.1, size: .sm) }
        }
    }

    private var radioGroup: some View {
        let group = LumenRadioGroup(l("Frequency", "Frecuencia"), selection: $state.choice, options: frequencyOptions,
                                    appearance: LumenRadioGroupAppearance(rawValue: style))
        return switch style {
        case "horizontal": group.layout(.horizontal)
        case "tiles": group.layout(.tiles)
        default: group
        }
    }

    private func rangeOptions(icons: Bool, badges: Bool = false) -> [LumenSelectionOption<String>] {
        PlaygroundGallery.rangeValues.map { value in
            let title: String
            let count: String
            switch value {
            case "day": (title, count) = (l("Day", "Día"), "3")
            case "month": (title, count) = (l("Month", "Mes"), "41")
            default: (title, count) = (l("Week", "Semana"), "12")
            }
            var option = LumenSelectionOption(title, value: value)
            if icons { option = option.icon { LumenIcon(name: PlaygroundGallery.rangeIcon(value), size: .sm) } }
            return badges ? option.badge(count) : option
        }
    }

    private var tabs: some View {
        let options = rangeOptions(icons: style == "icon" || style == "iconAndTitle", badges: style == "badge")
        let view = LumenTabs(l("Range", "Rango"), selection: $state.choice, options: options,
                             appearance: LumenTabsAppearance(rawValue: style)) { selected in
            LumenText(.verbatim(tabSummary(selected)), tone: .soft)
        }
        return switch style {
        case "icon": view.tabLabels(.icon)
        case "iconAndTitle": view.tabLabels(.iconAndTitle)
        case "fullWidth": view.fillsWidth()
        default: view
        }
    }

    private func tabSummary(_ selected: String) -> String {
        switch selected {
        case "day": l("3 updates today", "3 actualizaciones hoy")
        case "month": l("41 updates this month", "41 actualizaciones este mes")
        default: l("12 updates this week", "12 actualizaciones esta semana")
        }
    }

    /// The persistent label is a switch beside the style, so it works with every field style.
    private var textField: some View {
        let title = l("Project name", "Nombre del proyecto")
        let field = LumenTextField(title, text: $state.text, appearance: LumenTextFieldAppearance(rawValue: style))
        return VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if state.persistentLabel {
                field.persistentLabel(placeholder: l("Atlas", "Atlas"))
            } else {
                field
            }
            LumenToggle(.verbatim(l("Persistent label", "Etiqueta fija")), isOn: $state.persistentLabel,
                        appearance: .compact)
                .accessibilityIdentifier("gallery-text-field-persistent-label")
        }
    }

    private var slider: some View {
        let step: Double = style == "continuous" ? 1 : 10
        // The label snaps with the thumb even when Progress or Gauge left the value between steps.
        let shown = LumenSlider.displayedValue(state.value, in: 0...100, step: step)
        return LumenSlider(LocalizedStringKey(l("Volume", "Volumen")), value: $state.value, in: 0...100, step: step,
                           valueLabel: PlaygroundGallery.percent(shown.rounded(), locale: locale), appearance: LumenSliderAppearance(rawValue: style))
    }
}

/// States compared together. Wide layouts put them side by side; compact widths and accessibility
/// text sizes stack them as a checklist with each state named above its control.
private struct PlaygroundGalleryComparisonPanel: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.playgroundLocale) private var locale
    @Binding var comparison: PlaygroundGalleryComparison

    private struct Entry: Identifiable {
        let id: String
        let title: String
        let view: AnyView
    }

    var body: some View {
        LumenSurface(tone: .muted, padding: .md, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenText(.verbatim(locale.text("Compare states", "Comparar estados")), variant: .label)
                    .accessibilityAddTraits(.isHeader)
                LumenSegmentedControl(locale.text("Comparison", "Comparación"), selection: $comparison,
                                      options: PlaygroundGalleryComparison.allCases.map {
                                          LumenSelectionOption($0.title(locale), value: $0)
                                      }, showsLabel: false, appearance: .fill)
                    .accessibilityIdentifier("gallery-compare-set")
                if dynamicTypeSize.isAccessibilitySize {
                    checklist
                } else {
                    ViewThatFits(in: .horizontal) {
                        sideBySide
                        checklist
                    }
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("gallery-compare")
    }

    private var sideBySide: some View {
        HStack(alignment: .top, spacing: LumenSpacing.md) {
            ForEach(entries) { entry in
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(entry.title), variant: .caption, tone: .soft)
                        .accessibilityAddTraits(.isHeader)
                    entry.view
                }
                .frame(width: 168, alignment: .topLeading)
            }
        }
    }

    private var checklist: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            ForEach(entries) { entry in
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    HStack(spacing: LumenSpacing.xs) {
                        LumenIcon(name: .check, size: .sm, tone: .brand)
                            .accessibilityHidden(true)
                        LumenText(.verbatim(entry.title), variant: .caption, tone: .soft)
                            .accessibilityAddTraits(.isHeader)
                    }
                    entry.view
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    private var entries: [Entry] {
        let l = locale.text
        switch comparison {
        case .selection:
            let label = l("Reviewed", "Revisado")
            return [
                Entry(id: "default", title: l("Default", "Predeterminado"),
                      view: AnyView(LumenCheckbox(label, isChecked: .constant(false)))),
                Entry(id: "selected", title: l("Selected", "Seleccionado"),
                      view: AnyView(LumenCheckbox(label, isChecked: .constant(true)))),
                Entry(id: "mixed", title: l("Mixed", "Mixto"),
                      view: AnyView(LumenCheckbox(label, isChecked: .constant(false), isIndeterminate: true))),
                Entry(id: "disabled", title: l("Disabled", "Desactivado"),
                      view: AnyView(LumenCheckbox(label, isChecked: .constant(false)).disabled(true)))
            ]
        case .fields:
            let title = l("Email", "Correo electrónico")
            return [
                Entry(id: "empty", title: l("Empty", "Vacío"),
                      view: AnyView(LumenTextField(title, text: .constant("")))),
                Entry(id: "filled", title: l("Filled", "Escrito"),
                      view: AnyView(LumenTextField(title, text: .constant("ada@example.com")).persistentLabel())),
                Entry(id: "error", title: l("Error", "Error"),
                      view: AnyView(LumenTextField(title, text: .constant("ada@"),
                                                   errorMessage: l("Enter a complete email address.",
                                                                   "Escribe un correo electrónico completo.")))),
                Entry(id: "disabled", title: l("Disabled", "Desactivado"),
                      view: AnyView(LumenTextField(title, text: .constant("")).disabled(true)))
            ]
        case .actions:
            return [
                Entry(id: "default", title: l("Default", "Predeterminado"),
                      view: AnyView(LumenButton(.verbatim(l("Save", "Guardar")), size: .sm) {})),
                Entry(id: "loading", title: l("Loading", "Cargando"),
                      view: AnyView(LumenButton(.verbatim(l("Saving changes", "Guardando cambios")), size: .sm,
                                                loading: true) {})),
                Entry(id: "disabled", title: l("Disabled", "Desactivado"),
                      view: AnyView(LumenButton(.verbatim(l("Save", "Guardar")), size: .sm, disabled: true) {}))
            ]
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
