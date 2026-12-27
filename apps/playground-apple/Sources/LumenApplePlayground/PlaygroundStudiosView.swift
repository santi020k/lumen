// cspell:words Partículas Líquido Transformación Espectro Paralaje Confeti Remezclar Crear experimento partir estos ajustes
// cspell:words Abre Compara accesibilidad están formas interactiva lejos tiempo válidos
// cspell:words Inicio Volver inicio Quitar favoritos Añadir Estudio estudios Puntos Movimiento Fotos Datos Apariencia densidad patrones estados forma tono campo Toca arrastra sobre puntos Densidad Baja Media Alta Marca Acento Neutro Mantener contenido Interactivo Patrones Patrón Onda Órbita Barrido Estado Pendiente Listo Sincronizando Sincronizado falló sincronización Forma Número Estrella Círculo personas visita Superficie Agregando tarjeta Tarjeta agregada pudo agregar viaje Termina tarjeta Ver Repetir Previsualizar movimiento reducido Velocidad Estándar Lenta Entrada escalonada Tarjetas llegan vez Carga Estado pasa Indicador anima valor Detalles plegables contenido sigue legible mientras cambia diseño alrededor Reducir está activado ajustes sistema efectos inmediatos siguen preferencia Comparar edición Original Editada Modo Revelar Lado lado Antes Después Escena Lago Costa Sendero Borde Ajustes precisión Exposición Contraste Saturación Calidez Restablecer Deshacer Restablecer todo Vívida Suave Modificada Sin editar Toca dos veces control para restablecer cada edición completa paso deshacer Pausar Reanudar Datos vivo Límite Tamaño Compacto Grande Segmentos Cargando Carga actual Promedio Máximo Umbral alerta gráfico hay Valor Ver datos Tema Claro Oscuro Sistema Vista previa Texto grande Ancho estrecho Ambos modos Abrir Preferencias dispositivo Activado Desactivado Diferenciar color Aumentar contraste Tamaño texto Componentes relacionados catálogo Más Listo revisión Bloqueado Nombre proyecto Notificaciones Guardar borrador Enviar Componente Historial vistas recientes
// cspell:words Repite transiciones previsualiza ajústala controles precisos Indicadores actualizan Temas anchos estrechos Componentes Comparación Presentación indicadores comparten mismo sereno Arrastra divisor etiquetas superpuestas escenario sangre Marca neutra restablecer doble toque retenes Tamaños compacto grande valores animados Campo toques desactivados Cada aplica Figura visto cruz vuelan figura siguiente Sumar sueltos asientan esperaban Lista Reproducción Respuesta asienta Guardando Guardado Borrador guardado Revisión solicitada Versión lista Pantallas revisadas traducciones verificadas notas escritas Vista Escenario borde toca punto usa flechas restablecerlo Llega lectura nueva segundo medio pausa Reanuda recibir lecturas nuevas Presentación segmentos umbral Gráfico últimas frente Cantidad Columna Fila Resumen Inicio Fin elección Pon prueba muestra cambiar Lumen lee playground
import LumenIcons
import LumenUI
import SwiftUI

// MARK: - Language

extension PlaygroundRuntimeLocale {
    /// Studio and Home copy lives beside its translation, as in the bilingual examples.
    func text(_ english: String, _ spanish: String) -> String {
        self == .spanish ? spanish : english
    }

    /// Number, date and chart formatting for application-owned copy.
    var formattingLocale: Locale {
        Locale(identifier: self == .spanish ? "es_CO" : "en_US")
    }

    /// The reader's first preferred language decides the starting copy. The app bundle has no
    /// Spanish resources, so `Locale.current` would always report English.
    static func preferred(_ languages: [String]) -> PlaygroundRuntimeLocale {
        languages.first.map { $0.lowercased().hasPrefix("es") } == true ? .spanish : .english
    }
}

private struct PlaygroundLocaleKey: EnvironmentKey {
    static let defaultValue = PlaygroundRuntimeLocale.english
}

extension EnvironmentValues {
    /// The app-wide English or Spanish choice for Home and the studios.
    var playgroundLocale: PlaygroundRuntimeLocale {
        get { self[PlaygroundLocaleKey.self] }
        set { self[PlaygroundLocaleKey.self] = newValue }
    }
}

// MARK: - Studios

/// Focused, interactive pages reached from Home. Raw values are the stable `--studio` launch ids.
enum PlaygroundStudio: String, CaseIterable, Identifiable, Hashable {
    case dots
    case motion
    case photos
    case data
    case appearance

    var id: String { rawValue }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .dots: locale.text("Dots", "Puntos")
        case .motion: locale.text("Motion", "Movimiento")
        case .photos: locale.text("Photos", "Fotos")
        case .data: locale.text("Data", "Datos")
        case .appearance: locale.text("Appearance", "Apariencia")
        }
    }

    func summary(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .dots:
            locale.text("Density, patterns, states, shapes and tone.",
                        "Densidad, patrones, estados, formas y tono.")
        case .motion:
            locale.text("Replay transitions and preview reduced motion.",
                        "Repite transiciones y previsualiza el movimiento reducido.")
        case .photos:
            locale.text("Compare an edit and tune it with precise sliders.",
                        "Compara una edición y ajústala con controles precisos.")
        case .data:
            locale.text("Live gauges and a chart that updates as you watch.",
                        "Indicadores y un gráfico que se actualizan en vivo.")
        case .appearance:
            locale.text("Themes, light and dark, large text and narrow widths.",
                        "Temas, modo claro y oscuro, texto grande y anchos estrechos.")
        }
    }

    var icon: LumenIconName {
        switch self {
        case .dots: .circleDot
        case .motion: .sparkles
        case .photos: .image
        case .data: .gauge
        case .appearance: .palette
        }
    }

    /// Catalog entries each studio links to, so a studio always leads to the full example.
    var relatedComponents: [String] {
        let names: [String] = switch self {
        case .dots: ["Dot field", "Dot shape", "Dot status", "Dot surface"]
        case .motion: ["Skeleton", "Disclosure", "Spinner", "Progress"]
        case .photos: ["Image comparison", "Slider", "Media viewport", "Range slider"]
        case .data: ["Gauge", "Line chart", "Stat", "Sparkline"]
        case .appearance: ["Theme", "Button", "Badge", "Segmented control"]
        }
        return names.filter { PlaygroundCatalog.componentNames.contains($0) }
    }
}

/// The curated release highlights on Home. Each one opens the studio that demonstrates it.
enum PlaygroundReleaseHighlight: String, CaseIterable, Identifiable {
    case dotComponents
    case interactiveComparison
    case precisionSliders
    case gaugePresentation

    var id: String { rawValue }

    var studio: PlaygroundStudio {
        switch self {
        case .dotComponents: .dots
        case .interactiveComparison, .precisionSliders: .photos
        case .gaugePresentation: .data
        }
    }

    var icon: LumenIconName {
        switch self {
        case .dotComponents: .circleDot
        case .interactiveComparison: .images
        case .precisionSliders: .slidersHorizontal
        case .gaugePresentation: .gauge
        }
    }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .dotComponents: locale.text("Dot components", "Componentes de puntos")
        case .interactiveComparison: locale.text("Interactive comparison", "Comparación interactiva")
        case .precisionSliders: locale.text("Precision sliders", "Controles de precisión")
        case .gaugePresentation: locale.text("Gauge presentation", "Presentación de indicadores")
        }
    }

    func summary(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .dotComponents:
            locale.text("Field, shape, status and surface share one calm motion model.",
                        "Campo, forma, estado y superficie comparten un mismo movimiento sereno.")
        case .interactiveComparison:
            locale.text("Drag the divider itself, with overlay labels and full-bleed stages.",
                        "Arrastra el divisor, con etiquetas superpuestas y escenario a sangre.")
        case .precisionSliders:
            locale.text("Neutral marks, double-tap reset, detents and one undo step per edit.",
                        "Marca neutra, restablecer con doble toque, retenes y un paso de deshacer por edición.")
        case .gaugePresentation:
            locale.text("Compact to large sizes, loading labels and animated values.",
                        "Tamaños de compacto a grande, etiquetas de carga y valores animados.")
        }
    }
}

// MARK: - Favorites and recent items

/// A page Home can reopen: a studio or a catalog component.
enum PlaygroundShortcut: Hashable, Identifiable {
    case studio(PlaygroundStudio)
    case component(String)

    var id: String {
        switch self {
        case .studio(let studio): "studio:" + studio.rawValue
        case .component(let name): "component:" + name
        }
    }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .studio(let studio): studio.title(locale)
        case .component(let name): name
        }
    }

    func kind(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .studio: locale.text("Studio", "Estudio")
        case .component: locale.text("Component", "Componente")
        }
    }

    var icon: LumenIconName {
        switch self {
        case .studio(let studio): studio.icon
        case .component: .blocks
        }
    }
}

/// Session-only favorites and recent pages. Like every playground preference, nothing is persisted.
struct PlaygroundLibrary: Equatable {
    static let recentLimit = 6

    private(set) var favorites: [PlaygroundShortcut] = []
    private(set) var recentItems: [PlaygroundShortcut] = []

    func isFavorite(_ shortcut: PlaygroundShortcut) -> Bool {
        favorites.contains(shortcut)
    }

    mutating func toggleFavorite(_ shortcut: PlaygroundShortcut) {
        if let index = favorites.firstIndex(of: shortcut) {
            favorites.remove(at: index)
        } else {
            favorites.append(shortcut)
        }
    }

    /// The newest visit leads; a repeat visit moves forward instead of appearing twice.
    mutating func visit(_ shortcut: PlaygroundShortcut) {
        recentItems.removeAll { $0 == shortcut }
        recentItems.insert(shortcut, at: 0)
        if recentItems.count > Self.recentLimit {
            recentItems.removeLast(recentItems.count - Self.recentLimit)
        }
    }
}

extension PlaygroundComponentSearch {
    /// Names that start with the query come first, then other matches, both in catalog order.
    static func suggestions(for query: String, in names: [String], limit: Int = 5) -> [String] {
        let needle = normalized(query)
        guard !needle.isEmpty, limit > 0 else { return [] }
        let prefixed = names.filter { normalized($0).hasPrefix(needle) }
        let containing = names.filter { !normalized($0).hasPrefix(needle) && normalized($0).contains(needle) }
        return Array((prefixed + containing).prefix(limit))
    }
}

// MARK: - Studio page

/// A studio replaces Home's content until Back, Escape, or the Home destination returns to it.
struct PlaygroundStudioPage: View {
    @Environment(\.playgroundLocale) private var locale
    @Environment(\.lumenTheme) private var theme

    let studio: PlaygroundStudio
    @Binding var library: PlaygroundLibrary
    @Binding var themePreset: PlaygroundThemePreset
    @Binding var themePreference: LumenColorScheme
    let onBack: () -> Void
    let openStudio: (PlaygroundStudio) -> Void
    let openComponent: (String) -> Void
    let openDestination: (PlaygroundDestination) -> Void
    /// Opens Create with a `PlaygroundStudioSeed` string built from the studio's current scene.
    var openCreate: (String) -> Void = { _ in }

    var body: some View {
        PlaygroundScrollPage {
            VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    toolbar
                    heading
                }
                content
                relatedComponents
                moreStudios
            }
        }
        .environment(\.locale, locale.formattingLocale)
    }

    private var isFavorite: Bool { library.isFavorite(.studio(studio)) }

    private var toolbar: some View {
        HStack(spacing: LumenSpacing.sm) {
            LumenButton(intent: .quiet, size: .sm, action: onBack) {
                HStack(spacing: LumenSpacing.xs) {
                    LumenIcon(name: .chevronLeft, size: .sm)
                    Text(verbatim: locale.text("Home", "Inicio"))
                }
            }
            .keyboardShortcut(.cancelAction)
            .accessibilityLabel(Text(verbatim: locale.text("Back to Home", "Volver al inicio")))
            .accessibilityIdentifier("studio-back")
            Spacer(minLength: LumenSpacing.sm)
            LumenIconButton(
                name: .star,
                label: .verbatim(isFavorite
                    ? locale.text("Remove from favorites", "Quitar de favoritos")
                    : locale.text("Add to favorites", "Añadir a favoritos")),
                intent: isFavorite ? .secondary : .quiet
            ) {
                library.toggleFavorite(.studio(studio))
            }
            .accessibilityAddTraits(isFavorite ? .isSelected : [])
            .accessibilityIdentifier("studio-favorite")
        }
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack(spacing: LumenSpacing.sm) {
                LumenIcon(name: studio.icon, size: .sm, color: theme.colors.brand)
                LumenText(.verbatim(locale.text("Studio", "Estudio")), variant: .caption, tone: .soft)
            }
            .accessibilityHidden(true)
            PlaygroundDisplayTitle(verbatim: studio.title(locale))
                .accessibilityIdentifier("studio-title-" + studio.rawValue)
            LumenText(.verbatim(studio.summary(locale)), tone: .soft)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: 640, alignment: .leading)
        }
    }

    @ViewBuilder
    private var content: some View {
        switch studio {
        case .dots: PlaygroundDotsStudio(openCreate: openCreate)
        case .motion: PlaygroundMotionStudio(openCreate: openCreate)
        case .photos: PlaygroundPhotosStudio(openCreate: openCreate)
        case .data: PlaygroundDataStudio(openCreate: openCreate)
        case .appearance:
            PlaygroundAppearanceStudio(themePreset: $themePreset, themePreference: $themePreference) {
                openDestination(.settings)
            }
        }
    }

    private var relatedComponents: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Related components", "Componentes relacionados")),
                subtitle: .verbatim(locale.text("Open the full example in the catalog.",
                                                "Abre el ejemplo completo en el catálogo."))
            )
            FlowLayout {
                ForEach(studio.relatedComponents, id: \.self) { name in
                    LumenButton(.verbatim(name), intent: .outline, size: .sm) { openComponent(name) }
                        .accessibilityHint(Text(verbatim: locale.text("Opens the catalog example", "Abre el ejemplo del catálogo")))
                }
            }
        }
    }

    private var moreStudios: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(.verbatim(locale.text("More studios", "Más estudios")))
            FlowLayout {
                ForEach(PlaygroundStudio.allCases.filter { $0 != studio }) { other in
                    LumenButton(intent: .secondary, size: .sm, action: { openStudio(other) }) {
                        HStack(spacing: LumenSpacing.xs) {
                            LumenIcon(name: other.icon, size: .sm)
                            Text(verbatim: other.title(locale))
                        }
                    }
                    .accessibilityIdentifier("studio-link-" + other.rawValue)
                }
            }
        }
    }
}

/// A titled group of controls on a card, with localized application-owned copy.
struct PlaygroundStudioSection<Content: View>: View {
    private let title: String
    private let description: String
    private let content: Content

    init(_ title: String, description: String, @ViewBuilder content: () -> Content) {
        self.title = title
        self.description = description
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(.verbatim(title), subtitle: .verbatim(description))
            LumenCard(padding: .lg, radius: .lg) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    content
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }
}

/// A clipped, outlined stage for live previews that draw to their own edges.
struct PlaygroundStudioStage<Content: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    private let minHeight: CGFloat
    private let content: Content

    init(minHeight: CGFloat = 0, @ViewBuilder content: () -> Content) {
        self.minHeight = minHeight
        self.content = content()
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: LumenRadius.xl, style: .continuous)
        content
            .frame(maxWidth: .infinity, minHeight: minHeight)
            .background(theme.colors.surface)
            .clipShape(shape)
            .overlay {
                shape.strokeBorder(theme.colors.line, lineWidth: contrast == .increased ? 2 : 1)
                    .allowsHitTesting(false)
            }
    }
}

/// Proposes at least `minimum` points of height, so a fill-the-offer view such as a dot field fills
/// it inside a scroll view, and grows with taller content such as accessibility text sizes.
struct PlaygroundMinimumHeightLayout: Layout {
    let minimum: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let natural = subviews.first?.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil)) ?? .zero
        return CGSize(width: proposal.width ?? natural.width, height: max(natural.height, minimum))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(bounds.size))
    }
}

extension View {
    func playgroundMinimumHeight(_ minimum: CGFloat) -> some View {
        PlaygroundMinimumHeightLayout(minimum: minimum) { self }
    }
}

// MARK: - Dots

struct PlaygroundDotsStudio: View {
    private enum ShapeKind: Hashable { case number, star, circle }

    @Environment(\.playgroundLocale) private var locale
    @State private var density = LumenDotDensity.medium
    @State private var tone = LumenDotTone.brand
    @State private var calm = true
    @State private var interactive = true
    @State private var pattern = LumenDotStatusPattern.ripple
    @State private var status = LumenDotStatusState.pending
    @State private var shape = ShapeKind.number
    @State private var visits = 72
    @State private var surface = LumenDotSurfaceStatus.pending
    private let openCreate: (String) -> Void

    init(openCreate: @escaping (String) -> Void = { _ in }) {
        self.openCreate = openCreate
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            AdaptiveColumns {
                fieldPreview
            } secondary: {
                fieldControls
            }
            AdaptiveColumns {
                statusSection
            } secondary: {
                shapeSection
            }
            surfaceSection
        }
    }

    private var fieldPreview: some View {
        PlaygroundStudioStage {
            LumenDotField(density: density, tone: tone, calm: calm, interactive: interactive) {
                VStack(spacing: LumenSpacing.xs) {
                    LumenText(.verbatim(locale.text("Dot field", "Campo de puntos")), variant: .title)
                    LumenText(.verbatim(interactive
                        ? locale.text("Tap or drag across the dots.", "Toca o arrastra sobre los puntos.")
                        : locale.text("Presses are off.", "Los toques están desactivados.")), tone: .soft)
                }
                .multilineTextAlignment(.center)
                .padding(LumenSpacing.lg)
            }
            .playgroundMinimumHeight(280)
        }
    }

    private var fieldControls: some View {
        PlaygroundStudioSection(
            locale.text("Field", "Campo"),
            description: locale.text("Every change applies to the live field.", "Cada cambio se aplica al campo en vivo.")
        ) {
            LumenSegmentedControl(locale.text("Density", "Densidad"), selection: $density, options: [
                LumenSelectionOption(locale.text("Low", "Baja"), value: LumenDotDensity.low),
                LumenSelectionOption(locale.text("Medium", "Media"), value: .medium),
                LumenSelectionOption(locale.text("High", "Alta"), value: .high)
            ])
            toneControl
            LumenToggle(.verbatim(locale.text("Keep dots away from the content", "Mantener los puntos lejos del contenido")),
                        isOn: $calm)
            LumenToggle(.verbatim(locale.text("Interactive", "Interactivo")), isOn: $interactive)
            PlaygroundCreateLink(seed: .dots(density: density, tone: tone), identifier: "dots-open-create", action: openCreate)
        }
    }

    private var toneControl: some View {
        LumenSegmentedControl(locale.text("Tone", "Tono"), selection: $tone, options: [
            LumenSelectionOption(locale.text("Brand", "Marca"), value: LumenDotTone.brand),
            LumenSelectionOption(locale.text("Accent", "Acento"), value: .accent),
            LumenSelectionOption(locale.text("Neutral", "Neutro"), value: .neutral)
        ])
    }

    private var statusSection: some View {
        PlaygroundStudioSection(
            locale.text("Patterns and states", "Patrones y estados"),
            description: locale.text("Pending dots settle into a check or a cross.", "Los puntos pendientes forman un visto o una cruz.")
        ) {
            HStack(alignment: .center, spacing: LumenSpacing.xl) {
                LumenDotStatus(status: status, label: statusLabel, pattern: pattern, size: .lg)
                LumenDotStatus(status: status, pattern: pattern, size: .md)
                HStack(spacing: LumenSpacing.sm) {
                    LumenDotStatus(status: status, pattern: pattern, size: .sm)
                    LumenText(.verbatim(statusLabel), variant: .caption)
                }
            }
            .frame(maxWidth: .infinity)
            LumenSegmentedControl(locale.text("Pattern", "Patrón"), selection: $pattern, options: [
                LumenSelectionOption(locale.text("Ripple", "Onda"), value: LumenDotStatusPattern.ripple),
                LumenSelectionOption(locale.text("Orbit", "Órbita"), value: .orbit),
                LumenSelectionOption(locale.text("Scan", "Barrido"), value: .scan)
            ])
            LumenSegmentedControl(locale.text("State", "Estado"), selection: $status, options: [
                LumenSelectionOption(locale.text("Pending", "Pendiente"), value: LumenDotStatusState.pending),
                LumenSelectionOption(locale.text("Success", "Listo"), value: .success),
                LumenSelectionOption("Error", value: .error)
            ])
        }
    }

    private var statusLabel: String {
        switch status {
        case .pending: locale.text("Syncing", "Sincronizando")
        case .success: locale.text("Synced", "Sincronizado")
        case .error: locale.text("Sync failed", "La sincronización falló")
        }
    }

    private var shapeSection: some View {
        PlaygroundStudioSection(
            locale.text("Shape", "Forma"),
            description: locale.text("Dots fly from one value or mark to the next.", "Los puntos vuelan de un valor o figura al siguiente.")
        ) {
            Group {
                switch shape {
                case .number:
                    LumenDotShape(text: visits.formatted(.number.locale(locale.formattingLocale)), tone: tone)
                case .star:
                    LumenDotShape(shape: DotStarShape(), label: locale.text("Star", "Estrella"), tone: tone)
                        .frame(width: 140, height: 140)
                case .circle:
                    LumenDotShape(shape: Circle(), label: locale.text("240 people", "240 personas"), count: 240, tone: tone)
                        .frame(width: 140, height: 140)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 150)
            LumenSegmentedControl(locale.text("Mark", "Figura"), selection: $shape, options: [
                LumenSelectionOption(locale.text("Number", "Número"), value: ShapeKind.number),
                LumenSelectionOption(locale.text("Star", "Estrella"), value: .star),
                LumenSelectionOption(locale.text("Circle", "Círculo"), value: .circle)
            ])
            if shape == .number {
                FlowLayout {
                    LumenButton(.verbatim(locale.text("Add a visit", "Sumar una visita")), intent: .secondary) { visits += 7 }
                    LumenButton(.verbatim(locale.text("Reset", "Restablecer")), intent: .quiet, disabled: visits == 72) { visits = 72 }
                }
            }
        }
    }

    private var surfaceSection: some View {
        PlaygroundStudioSection(
            locale.text("Surface", "Superficie"),
            description: locale.text("Loose dots settle into the content they were waiting for.",
                                     "Los puntos sueltos se asientan en el contenido que esperaban.")
        ) {
            LumenDotSurface(status: surface, label: surfaceLabel, tone: tone) {
                LumenCard {
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        LumenText(.verbatim(locale.text("Travel card", "Tarjeta de viaje")), variant: .title)
                        LumenText(.verbatim(locale.text("Ends in 4242", "Termina en 4242")), tone: .soft)
                        LumenButton(.verbatim(locale.text("View card", "Ver tarjeta")), intent: .secondary, action: {})
                    }
                }
            }
            .frame(maxWidth: 360)
            .frame(maxWidth: .infinity)
            LumenText(.verbatim(surfaceLabel), tone: surface == .error ? .danger : .soft)
            LumenSegmentedControl(locale.text("State", "Estado"), selection: $surface, options: [
                LumenSelectionOption(locale.text("Pending", "Pendiente"), value: LumenDotSurfaceStatus.pending),
                LumenSelectionOption(locale.text("Ready", "Lista"), value: .ready),
                LumenSelectionOption("Error", value: .error)
            ])
        }
    }

    private var surfaceLabel: String {
        switch surface {
        case .pending: locale.text("Adding your card", "Agregando tu tarjeta")
        case .ready: locale.text("Card added", "Tarjeta agregada")
        case .error: locale.text("The card could not be added", "No se pudo agregar la tarjeta")
        }
    }
}

// MARK: - Motion

struct PlaygroundMotionStudio: View {
    private enum Speed: Hashable {
        case standard, slow

        var factor: Double { self == .slow ? 2.5 : 1 }
    }

    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    @Environment(\.playgroundLocale) private var locale
    @State private var previewReduced = false
    @State private var speed = Speed.standard
    @State private var replay = 0
    @State private var revealed = true
    @State private var status = LumenDotStatusState.success
    @State private var level = 0.72
    @State private var expanded = false
    private let openCreate: (String) -> Void

    init(openCreate: @escaping (String) -> Void = { _ in }) {
        self.openCreate = openCreate
    }

    private var reduced: Bool { systemReduceMotion || previewReduced }

    private var curve: Animation? {
        reduced ? nil : .timingCurve(0.22, 1, 0.36, 1, duration: LumenMotion.standardDuration * speed.factor)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            controls
            AdaptiveColumns {
                entranceDemo
            } secondary: {
                feedbackDemo
            }
            disclosureDemo
        }
        .task(id: replay) { await runReplay() }
    }

    private var controls: some View {
        PlaygroundStudioSection(
            locale.text("Playback", "Reproducción"),
            description: reduced
                ? locale.text("Reduced motion: changes are immediate.", "Movimiento reducido: los cambios son inmediatos.")
                : locale.text("Motion follows the system preference.", "El movimiento sigue la preferencia del sistema.")
        ) {
            LumenButton(intent: .primary, action: { replay += 1 }) {
                HStack(spacing: LumenSpacing.xs) {
                    LumenIcon(name: .rotateCcw, size: .sm)
                    Text(verbatim: locale.text("Replay", "Repetir"))
                }
            }
            .accessibilityIdentifier("motion-replay")
            LumenToggle(.verbatim(locale.text("Preview reduced motion", "Previsualizar movimiento reducido")), isOn: $previewReduced)
                .disabled(systemReduceMotion)
            if systemReduceMotion {
                LumenBadge(.verbatim(locale.text("Reduce Motion is on in system settings", "Reducir movimiento está activado en el sistema")),
                           tone: .accent)
            }
            LumenSegmentedControl(locale.text("Speed", "Velocidad"), selection: $speed, options: [
                LumenSelectionOption(locale.text("Standard", "Estándar"), value: Speed.standard),
                LumenSelectionOption(locale.text("Slow", "Lenta"), value: .slow)
            ])
            .disabled(reduced)
            PlaygroundCreateLink(seed: .motion(slow: speed == .slow, reduced: reduced),
                                 identifier: "motion-open-create", action: openCreate)
        }
    }

    private var entranceDemo: some View {
        PlaygroundStudioSection(
            locale.text("Staggered entrance", "Entrada escalonada"),
            description: locale.text("Cards arrive one at a time.", "Las tarjetas llegan una a la vez.")
        ) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                ForEach(0..<3, id: \.self) { index in
                    LumenCard(variant: .muted, padding: .md, radius: .md) {
                        HStack(spacing: LumenSpacing.md) {
                            LumenAvatar(fallback: ["AM", "JR", "LC"][index], size: .sm)
                                .accessibilityHidden(true)
                            LumenText(.verbatim([locale.text("Draft saved", "Borrador guardado"),
                                                 locale.text("Review requested", "Revisión solicitada"),
                                                 locale.text("Release ready", "Versión lista")][index]), variant: .label)
                        }
                    }
                    .opacity(revealed ? 1 : 0)
                    .offset(y: revealed ? 0 : 14)
                    .animation(curve?.delay(Double(index) * 0.07 * speed.factor), value: revealed)
                }
            }
        }
    }

    private var feedbackDemo: some View {
        PlaygroundStudioSection(
            locale.text("Settling feedback", "Respuesta que se asienta"),
            description: locale.text("The status settles and the gauge animates to its value.",
                                     "El estado se asienta y el indicador anima su valor.")
        ) {
            HStack(alignment: .center, spacing: LumenSpacing.xl) {
                LumenDotStatus(status: status,
                               label: status == .pending ? locale.text("Saving", "Guardando") : locale.text("Saved", "Guardado"),
                               pattern: .orbit, size: .lg)
                LumenGauge(LocalizedStringKey(locale.text("Load", "Carga")), value: level * 100,
                           valueLabel: (level).formatted(.percent.precision(.fractionLength(0)).locale(locale.formattingLocale)))
                    .presentation(size: .standard, animated: !reduced)
            }
            .frame(maxWidth: .infinity)
        }
    }

    private var disclosureDemo: some View {
        PlaygroundStudioSection(
            locale.text("Expanding details", "Detalles plegables"),
            description: locale.text("Content stays readable while the layout around it changes.",
                                     "El contenido sigue legible mientras cambia el diseño alrededor.")
        ) {
            LumenDisclosure(locale.text("Release checklist", "Lista de la versión"), isExpanded: $expanded) {
                LumenText(.verbatim(locale.text("Screens reviewed, translations checked, notes written.",
                                                "Pantallas revisadas, traducciones verificadas, notas escritas.")))
            }
            .animation(curve, value: expanded)
        }
    }

    private func runReplay() async {
        guard replay > 0 else { return }
        if reduced {
            status = .success
            level = level > 0.5 ? 0.34 : 0.86
            return
        }
        var hide = Transaction()
        hide.disablesAnimations = true
        withTransaction(hide) {
            revealed = false
            status = .pending
        }
        try? await Task.sleep(nanoseconds: 120_000_000)
        guard !Task.isCancelled else { return }
        revealed = true
        withAnimation(curve) { level = level > 0.5 ? 0.34 : 0.86 }
        try? await Task.sleep(nanoseconds: UInt64(1_100_000_000 * speed.factor))
        guard !Task.isCancelled else { return }
        status = .success
    }
}

// MARK: - Photos

/// Application-owned edit values for the Photos studio.
struct PlaygroundPhotoEdit: Equatable {
    var exposure = 0.0
    var contrast = 0.0
    var saturation = 0.0
    var warmth = 0.0

    static let original = PlaygroundPhotoEdit()
    static let vivid = PlaygroundPhotoEdit(exposure: 0.4, contrast: 0.3, saturation: 0.5, warmth: 0.2)
    static let soft = PlaygroundPhotoEdit(exposure: 0.2, contrast: -0.3, saturation: -0.3, warmth: -0.1)

    var isOriginal: Bool { self == .original }
}

struct PlaygroundPhotosStudio: View {
    @Environment(\.playgroundLocale) private var locale
    @State private var edit = PlaygroundPhotoEdit.vivid
    @State private var history: [PlaygroundPhotoEdit] = []
    @State private var reveal = 0.5
    @State private var mode = LumenImageComparisonMode.reveal
    @State private var scene = PlaygroundLandscapeArt.Kind.dusk
    @State private var fullBleed = false
    private let openCreate: (String) -> Void

    init(openCreate: @escaping (String) -> Void = { _ in }) {
        self.openCreate = openCreate
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            AdaptiveColumns {
                comparison
            } secondary: {
                adjustments
            }
        }
    }

    private var comparison: some View {
        PlaygroundStudioSection(
            locale.text("Compare", "Comparar"),
            description: locale.text("Drag the divider, tap a point, or use the arrow keys.",
                                     "Arrastra el divisor, toca un punto o usa las flechas.")
        ) {
            LumenImageComparison(
                locale.text("Compare the edit", "Comparar la edición"),
                value: $reveal,
                beforeLabel: locale.text("Original", "Original"),
                afterLabel: locale.text("Edited", "Editada"),
                aspectRatio: 3 / 2,
                mode: mode
            ) {
                PlaygroundLandscapeArt(scene: scene, muted: true)
            } after: {
                editedArt
            }
            .stage(fullBleed ? .fullBleed : .framed)
            .labelPlacement(.overlay)
            .revealHandle(.interactive)
            .accessibilityIdentifier("photos-comparison")
            LumenSegmentedControl(locale.text("View", "Vista"), selection: $mode, options: [
                LumenSelectionOption(locale.text("Reveal", "Revelar"), value: LumenImageComparisonMode.reveal),
                LumenSelectionOption(locale.text("Side by side", "Lado a lado"), value: .sideBySide),
                LumenSelectionOption(locale.text("Before", "Antes"), value: .before),
                LumenSelectionOption(locale.text("After", "Después"), value: .after)
            ])
            LumenSegmentedControl(locale.text("Scene", "Escena"), selection: $scene, options: [
                LumenSelectionOption(locale.text("Lake", "Lago"), value: PlaygroundLandscapeArt.Kind.dusk),
                LumenSelectionOption(locale.text("Coast", "Costa"), value: .sunrise),
                LumenSelectionOption(locale.text("Highland", "Sendero"), value: .highland)
            ])
            LumenToggle(.verbatim(locale.text("Edge-to-edge stage", "Escenario de borde a borde")), isOn: $fullBleed)
            PlaygroundCreateLink(seed: .photos(scene: scene, edit: edit), identifier: "photos-open-create", action: openCreate)
        }
    }

    private var editedArt: some View {
        PlaygroundLandscapeArt(scene: scene)
            .brightness(edit.exposure * 0.12)
            .contrast(1 + edit.contrast * 0.5)
            .saturation(1 + edit.saturation)
            .hueRotation(.degrees(edit.warmth * -14))
    }

    private var adjustments: some View {
        PlaygroundStudioSection(
            locale.text("Precision adjustments", "Ajustes de precisión"),
            description: locale.text("Double-tap a track to reset it. Each completed edit is one undo step.",
                                     "Toca dos veces un control para restablecerlo. Cada edición completa es un paso de deshacer.")
        ) {
            HStack(spacing: LumenSpacing.sm) {
                LumenBadge(.verbatim(edit.isOriginal ? locale.text("Unedited", "Sin editar") : locale.text("Modified", "Modificada")),
                           tone: edit.isOriginal ? .neutral : .accent)
                Spacer(minLength: 0)
            }
            slider(locale.text("Exposure", "Exposición"), \.exposure, range: -2...2, step: 0.1) { value in
                value.formatted(.number.precision(.fractionLength(1)).sign(strategy: .always(includingZero: false))
                    .locale(locale.formattingLocale)) + " EV"
            }
            slider(locale.text("Contrast", "Contraste"), \.contrast, range: -1...1, step: 0.05, format: percent)
            slider(locale.text("Saturation", "Saturación"), \.saturation, range: -1...1, step: 0.05, format: percent)
            slider(locale.text("Warmth", "Calidez"), \.warmth, range: -1...1, step: 0.05, format: percent)
            FlowLayout {
                LumenButton(.verbatim(locale.text("Vivid", "Vívida")), intent: .outline, size: .sm) { apply(.vivid) }
                LumenButton(.verbatim(locale.text("Soft", "Suave")), intent: .outline, size: .sm) { apply(.soft) }
            }
            FlowLayout {
                LumenButton(intent: .secondary, disabled: history.isEmpty, action: undo) {
                    Text(verbatim: locale.text("Undo", "Deshacer"))
                }
                .accessibilityIdentifier("photos-undo")
                LumenButton(.verbatim(locale.text("Reset all", "Restablecer todo")), intent: .quiet,
                            disabled: edit.isOriginal) { apply(.original) }
            }
        }
    }

    private func percent(_ value: Double) -> String {
        value.formatted(.percent.precision(.fractionLength(0)).sign(strategy: .always(includingZero: false))
            .locale(locale.formattingLocale))
    }

    private func slider(
        _ title: String,
        _ keyPath: WritableKeyPath<PlaygroundPhotoEdit, Double>,
        range: ClosedRange<Double>,
        step: Double,
        format: @escaping (Double) -> String
    ) -> some View {
        let value = Binding(get: { edit[keyPath: keyPath] }, set: { edit[keyPath: keyPath] = $0 })
        return LumenSlider(LocalizedStringKey(title), value: value, in: range, step: step,
                           valueLabel: format(edit[keyPath: keyPath]))
            .neutralValue(0)
            .resettable(label: LocalizedStringKey(locale.text("Reset \(title.lowercased())", "Restablecer \(title.lowercased())")))
            .hapticDetents()
            .onEditingCompleted { initial, _ in
                var previous = edit
                previous[keyPath: keyPath] = initial
                history.append(previous)
            }
    }

    private func apply(_ next: PlaygroundPhotoEdit) {
        guard next != edit else { return }
        history.append(edit)
        edit = next
    }

    private func undo() {
        guard let previous = history.popLast() else { return }
        edit = previous
    }
}

// MARK: - Data

/// A deterministic stand-in for a live feed, so captures and tests see the same values.
enum PlaygroundLiveData {
    static let capacity = 24

    static func next(after value: Double, tick: Int) -> Double {
        let step = sin(Double(tick) * 0.9) * 9 + cos(Double(tick) * 1.7) * 5
        return min(98, max(8, value + step))
    }

    static func append(_ value: Double, to samples: [Double]) -> [Double] {
        Array((samples + [value]).suffix(capacity))
    }

    static let seed: [Double] = (1..<capacity).reduce(into: [52.0]) { samples, tick in
        samples.append(next(after: samples[samples.count - 1], tick: tick))
    }

    /// Under the threshold by a margin is healthy, near it is a warning, at or over it is danger.
    static func tone(for value: Double, threshold: Double) -> LumenMetricTone {
        if value >= threshold { return .danger }
        if value >= threshold - 15 { return .warning }
        return .success
    }
}

struct PlaygroundDataStudio: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.playgroundLocale) private var locale
    @State private var samples = PlaygroundLiveData.seed
    @State private var tick = PlaygroundLiveData.capacity
    @State private var running = true
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @State private var chosenSize: LumenGaugeSize?
    private var size: LumenGaugeSize {
        chosenSize ?? (horizontalSizeClass == .compact ? .compact : .standard)
    }
    @State private var segmented = false
    @State private var loading = false
    @State private var threshold = 85.0
    private let openCreate: (String) -> Void

    init(openCreate: @escaping (String) -> Void = { _ in }) {
        self.openCreate = openCreate
    }

    private var current: Double { samples.last ?? 0 }
    private var average: Double { samples.isEmpty ? 0 : samples.reduce(0, +) / Double(samples.count) }
    private var peak: Double { samples.max() ?? 0 }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            AdaptiveColumns {
                gauges
            } secondary: {
                gaugeControls
            }
            chart
        }
        .onAppear { if reduceMotion { running = false } }
        .task(id: running) { await stream() }
    }

    private var gauges: some View {
        PlaygroundStudioSection(
            locale.text("Live gauges", "Indicadores en vivo"),
            description: running
                ? locale.text("A new reading arrives every second and a half.", "Llega una lectura nueva cada segundo y medio.")
                : locale.text("Paused. Resume to stream new readings.", "En pausa. Reanuda para recibir lecturas nuevas.")
        ) {
            FlowLayout(spacing: LumenSpacing.lg) {
                gauge(locale.text("Current load", "Carga actual"), value: current)
                gauge(locale.text("Average", "Promedio"), value: average)
                gauge(locale.text("Peak", "Máximo"), value: peak)
            }
            .frame(maxWidth: .infinity)
            LumenButton(intent: .secondary, action: { running.toggle() }) {
                HStack(spacing: LumenSpacing.xs) {
                    LumenIcon(name: running ? .pause : .play, size: .sm)
                    Text(verbatim: running ? locale.text("Pause", "Pausar") : locale.text("Resume", "Reanudar"))
                }
            }
            .accessibilityIdentifier("data-stream-toggle")
        }
    }

    private func gauge(_ label: String, value: Double) -> some View {
        LumenGauge(LocalizedStringKey(label), value: value,
                   valueLabel: (value / 100).formatted(.percent.precision(.fractionLength(0)).locale(locale.formattingLocale)),
                   tone: PlaygroundLiveData.tone(for: value, threshold: threshold),
                   segments: segmented ? 12 : nil)
            .presentation(size: size, loadingLabel: loading ? locale.text("Loading", "Cargando") : nil, animated: true)
    }

    private var gaugeControls: some View {
        PlaygroundStudioSection(
            locale.text("Presentation", "Presentación"),
            description: locale.text("Size, segments, loading and the alert threshold.",
                                     "Tamaño, segmentos, carga y el umbral de alerta.")
        ) {
            LumenSegmentedControl(locale.text("Size", "Tamaño"),
                                  selection: Binding(get: { size }, set: { chosenSize = $0 }), options: [
                LumenSelectionOption(locale.text("Compact", "Compacto"), value: LumenGaugeSize.compact),
                LumenSelectionOption(locale.text("Standard", "Estándar"), value: .standard),
                LumenSelectionOption(locale.text("Large", "Grande"), value: .large)
            ])
            LumenToggle(.verbatim(locale.text("Segments", "Segmentos")), isOn: $segmented)
            LumenToggle(.verbatim(locale.text("Loading", "Cargando")), isOn: $loading)
            LumenSlider(LocalizedStringKey(locale.text("Alert threshold", "Umbral de alerta")), value: $threshold,
                        in: 50...95, step: 1,
                        valueLabel: (threshold / 100).formatted(.percent.precision(.fractionLength(0)).locale(locale.formattingLocale)))
                .resettable(to: 85, label: LocalizedStringKey(locale.text("Reset threshold", "Restablecer umbral")))
                .hapticDetents([70, 85])
            PlaygroundCreateLink(seed: .data(value: current, threshold: threshold),
                                 identifier: "data-open-create", action: openCreate)
        }
    }

    private var chart: some View {
        PlaygroundStudioSection(
            locale.text("Live chart", "Gráfico en vivo"),
            description: locale.text("The last 24 readings against the alert threshold.",
                                     "Las últimas 24 lecturas frente al umbral de alerta.")
        ) {
            LumenLineChart(
                label: locale.text("Load over time", "Carga en el tiempo"),
                series: [LumenChartSeries(
                    id: "load",
                    label: locale.text("Load", "Carga"),
                    data: samples.enumerated().map { index, value in
                        LumenChartDatum(id: "\(index)", x: .number(Double(index + 1)), y: value.rounded())
                    },
                    tone: .brand
                )],
                labels: chartLabels,
                area: true,
                reference: LumenChartReference(label: locale.text("Threshold", "Umbral"), value: threshold, tone: .danger),
                height: 220,
                yRange: 0...100
            )
            LumenStatGroup(locale.text("Summary", "Resumen")) {
                LumenStat(LocalizedStringKey(locale.text("Current load", "Carga actual")), value: percentText(current),
                          density: .compact, tone: PlaygroundLiveData.tone(for: current, threshold: threshold))
                LumenStat(LocalizedStringKey(locale.text("Average", "Promedio")), value: percentText(average), density: .compact)
                LumenStat(LocalizedStringKey(locale.text("Peak", "Máximo")), value: percentText(peak), density: .compact)
            }
        }
    }

    private var chartLabels: LumenChartLabels {
        guard locale == .spanish else { return .english }
        return LumenChartLabels(empty: "No hay datos del gráfico.", notAvailable: "No disponible", size: "Tamaño",
                                viewData: "Ver datos del gráfico", invalidData: "Los datos del gráfico no son válidos.",
                                start: "Inicio", end: "Fin", value: "Valor", count: "Cantidad", density: "Densidad",
                                column: "Columna", row: "Fila")
    }

    private func percentText(_ value: Double) -> String {
        (value / 100).formatted(.percent.precision(.fractionLength(0)).locale(locale.formattingLocale))
    }

    private func stream() async {
        guard running else { return }
        while !Task.isCancelled {
            try? await Task.sleep(nanoseconds: 1_500_000_000)
            guard !Task.isCancelled else { return }
            tick += 1
            samples = PlaygroundLiveData.append(PlaygroundLiveData.next(after: current, tick: tick), to: samples)
        }
    }
}

// MARK: - Appearance

struct PlaygroundAppearanceStudio: View {
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @Binding var themePreset: PlaygroundThemePreset
    @Binding var themePreference: LumenColorScheme
    let openSettings: () -> Void
    @State private var largeText = false
    @State private var narrow = false
    @State private var bothSchemes = true

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            AdaptiveColumns {
                themeSection
            } secondary: {
                previewOptions
            }
            previews
            systemSection
        }
    }

    private var themeSection: some View {
        PlaygroundStudioSection(
            locale.text("Theme", "Tema"),
            description: locale.text("The whole playground follows your choice.", "Todo el playground sigue tu elección.")
        ) {
            PlaygroundThemeSwatchGrid(selection: $themePreset, scheme: theme.scheme)
            LumenSegmentedControl(locale.text("Appearance", "Apariencia"), selection: $themePreference,
                                  options: LumenColorScheme.allCases.map { LumenSelectionOption(schemeTitle($0), value: $0) })
        }
    }

    private func schemeTitle(_ scheme: LumenColorScheme) -> String {
        switch scheme.rawValue {
        case "light": locale.text("Light", "Claro")
        case "dark": locale.text("Dark", "Oscuro")
        default: locale.text("System", "Sistema")
        }
    }

    private var previewOptions: some View {
        PlaygroundStudioSection(
            locale.text("Accessibility preview", "Vista previa de accesibilidad"),
            description: locale.text("Stress the sample without changing your device.",
                                     "Pon a prueba la muestra sin cambiar tu dispositivo.")
        ) {
            LumenToggle(.verbatim(locale.text("Large text", "Texto grande")), isOn: $largeText)
            LumenToggle(.verbatim(locale.text("Narrow width", "Ancho estrecho")), isOn: $narrow)
            LumenToggle(.verbatim(locale.text("Light and dark side by side", "Claro y oscuro lado a lado")), isOn: $bothSchemes)
        }
    }

    @ViewBuilder
    private var previews: some View {
        if bothSchemes {
            AdaptiveColumns {
                sample(scheme: .light)
            } secondary: {
                sample(scheme: .dark)
            }
        } else {
            sample(scheme: theme.scheme)
        }
    }

    private func sample(scheme: LumenColorScheme) -> some View {
        let sampleTheme = themePreset.theme(for: scheme)
        return LumenSurface(tone: .canvas, padding: .md, radius: .lg) {
            PlaygroundAppearanceSample(
                title: scheme == .dark ? locale.text("Dark", "Oscuro") : locale.text("Light", "Claro")
            )
            .frame(maxWidth: narrow ? 300 : .infinity, alignment: .leading)
            .dynamicTypeSize(largeText ? .accessibility2 : dynamicTypeSize)
        }
        .lumenTheme(sampleTheme, enforceColorScheme: false, applyTint: false)
        .environment(\.colorScheme, scheme == .dark ? .dark : .light)
    }

    private var systemSection: some View {
        PlaygroundStudioSection(
            locale.text("Device preferences", "Preferencias del dispositivo"),
            description: locale.text("Lumen reads these from the system.", "Lumen las lee del sistema.")
        ) {
            FlowLayout {
                preference(locale.text("Reduce motion", "Reducir movimiento"), on: reduceMotion)
                preference(locale.text("Differentiate without color", "Diferenciar sin color"), on: differentiateWithoutColor)
                preference(locale.text("Increase contrast", "Aumentar contraste"), on: contrast == .increased)
                preference(locale.text("Accessibility text size", "Tamaño de texto de accesibilidad"),
                           on: dynamicTypeSize.isAccessibilitySize)
            }
            LumenButton(.verbatim(locale.text("Open Settings", "Abrir Ajustes")), intent: .secondary, action: openSettings)
        }
    }

    private func preference(_ title: String, on: Bool) -> some View {
        LumenBadge(.verbatim(title + ": " + (on ? locale.text("On", "Activado") : locale.text("Off", "Desactivado"))),
                   tone: on ? .accent : .neutral)
    }
}

/// Everyday controls under the previewed theme. State is local to each sample.
private struct PlaygroundAppearanceSample: View {
    @Environment(\.playgroundLocale) private var locale
    let title: String
    @State private var name = ""
    @State private var notifications = true

    var body: some View {
        LumenCard(padding: .lg, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                HStack(spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(title), variant: .title)
                    Spacer(minLength: LumenSpacing.sm)
                    LumenBadge(.verbatim(locale.text("Preview", "Vista previa")), tone: .neutral)
                }
                FlowLayout {
                    LumenBadge(.verbatim(locale.text("Ready", "Listo")), tone: .success)
                    LumenBadge(.verbatim(locale.text("Review", "Revisión")), tone: .warning)
                    LumenBadge(.verbatim(locale.text("Blocked", "Bloqueado")), tone: .danger)
                }
                LumenTextField(.verbatim(locale.text("Project name", "Nombre del proyecto")), text: $name)
                LumenToggle(.verbatim(locale.text("Notifications", "Notificaciones")), isOn: $notifications)
                FlowLayout {
                    LumenButton(.verbatim(locale.text("Save draft", "Guardar borrador")), action: {})
                    LumenButton(.verbatim(locale.text("Send", "Enviar")), intent: .secondary, action: {})
                }
            }
        }
    }
}

// MARK: - Create seeds

/// The value `StudioCreator(seed:)` and `StudioPreview(seed:)` read: `effect|amount|tone`.
/// `amount` is an integer from 0 through 100 and `tone` an integer from 0 through 3. Every field
/// is optional; trailing empty fields are dropped, so `"morph|70"` and `"particles"` are valid.
struct PlaygroundStudioSeed: Equatable {
    enum Effect: String, CaseIterable {
        case particles
        case liquid
        case morph
        case ripple
        case spectrum
        case parallax
        case confetti

        func title(_ locale: PlaygroundRuntimeLocale) -> String {
            switch self {
            case .particles: locale.text("Particles", "Partículas")
            case .liquid: locale.text("Liquid", "Líquido")
            case .morph: locale.text("Morph", "Transformación")
            case .ripple: locale.text("Ripple", "Onda")
            case .spectrum: locale.text("Spectrum", "Espectro")
            case .parallax: locale.text("Parallax", "Paralaje")
            case .confetti: locale.text("Confetti", "Confeti")
            }
        }
    }

    /// The `@AppStorage` key holding the latest experiment, and its first-launch value.
    static let storageKey = "studio.last"
    static let fallback = "particles"

    static let amountRange = 0...100
    static let toneRange = 0...3

    let effect: Effect?
    let amount: Int?
    let tone: Int?

    init(effect: Effect? = nil, amount: Int? = nil, tone: Int? = nil) {
        self.effect = effect
        self.amount = amount.map { min(Self.amountRange.upperBound, max(Self.amountRange.lowerBound, $0)) }
        self.tone = tone.map { min(Self.toneRange.upperBound, max(Self.toneRange.lowerBound, $0)) }
    }

    /// Reads a stored or handed-over value leniently: unknown effects and non-numeric fields
    /// become empty, out-of-range numbers clamp, and anything after the third field is ignored.
    init(_ value: String) {
        // One linear pass that stops after the three known fields, whatever the input length.
        var fields: [Substring] = []
        var start = value.startIndex
        var index = value.startIndex
        while index < value.endIndex, fields.count < 2 {
            if value[index] == "|" {
                fields.append(value[start..<index])
                start = value.index(after: index)
            }
            index = value.index(after: index)
        }
        let rest = value[start...]
        fields.append(rest.firstIndex(of: "|").map { rest[..<$0] } ?? rest)

        func field(_ position: Int) -> String? {
            guard fields.indices.contains(position) else { return nil }
            let text = fields[position].trimmingCharacters(in: .whitespaces)
            // No valid field is longer than "particles"; longer text is never parsed.
            return text.isEmpty || text.count > 16 ? nil : text
        }
        self.init(
            effect: field(0).flatMap { Effect(rawValue: $0.lowercased()) },
            amount: field(1).flatMap { Int($0) },
            tone: field(2).flatMap { Int($0) }
        )
    }

    var value: String {
        var fields = [effect?.rawValue ?? "", amount.map(String.init) ?? "", tone.map(String.init) ?? ""]
        while fields.last?.isEmpty == true { fields.removeLast() }
        return fields.joined(separator: "|")
    }

    /// The effect name shown on Home and in hints; a seed without an effect reads as particles.
    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        (effect ?? .particles).title(locale)
    }
}

/// Each studio hands Create the scene it is showing. The mappings are documented in the
/// Lumen Studio handoff and covered by `PlaygroundStudioSeedTests`.
extension PlaygroundStudioSeed {
    /// Dots: the field's density sets how many particles there are, its tone picks the palette.
    static func dots(density: LumenDotDensity, tone: LumenDotTone) -> Self {
        let amount = switch density {
        case .low: 25
        case .medium: 55
        case .high: 85
        }
        let toneIndex = switch tone {
        case .brand: 0
        case .accent: 1
        case .neutral: 2
        }
        return Self(effect: .particles, amount: amount, tone: toneIndex)
    }

    /// Motion: playback speed becomes morph energy. Reduced motion asks for the calmest version.
    static func motion(slow: Bool, reduced: Bool) -> Self {
        Self(effect: .morph, amount: reduced ? 10 : (slow ? 35 : 70))
    }

    /// Photos: the landscape scene becomes layered parallax; saturation sets the depth and the
    /// scene (lake, coast, highland) picks the tone.
    static func photos(scene: PlaygroundLandscapeArt.Kind, edit: PlaygroundPhotoEdit) -> Self {
        let toneIndex = switch scene {
        case .dusk: 0
        case .sunrise: 1
        case .highland: 2
        }
        return Self(effect: .parallax, amount: Int(((edit.saturation + 1) * 50).rounded()), tone: toneIndex)
    }

    /// Data: the current reading drives the spectrum level; healthy, near and over the alert
    /// threshold map to tones 0, 1 and 3.
    static func data(value: Double, threshold: Double) -> Self {
        let toneIndex = value >= threshold ? 3 : (value >= threshold - 15 ? 1 : 0)
        return Self(effect: .spectrum, amount: Int(value.rounded()), tone: toneIndex)
    }
}

/// The studio action that hands the current scene to Create.
struct PlaygroundCreateLink: View {
    @Environment(\.playgroundLocale) private var locale
    let seed: PlaygroundStudioSeed
    let identifier: String
    let action: (String) -> Void

    var body: some View {
        LumenButton(intent: .outline, size: .sm, action: { action(seed.value) }) {
            HStack(spacing: LumenSpacing.xs) {
                LumenIcon(name: .wandSparkles, size: .sm)
                Text(verbatim: locale.text("Remix in Create", "Remezclar en Crear"))
            }
        }
        .accessibilityHint(Text(verbatim: locale.text(
            "Opens Create with a \(seed.title(locale).lowercased()) experiment from these settings",
            "Abre Crear con un experimento de \(seed.title(locale).lowercased()) a partir de estos ajustes"
        )))
        .accessibilityIdentifier(identifier)
    }
}

// MARK: - Home previews

/// The small live preview at the top of each studio card on Home. Decorative: the card names it.
struct PlaygroundStudioPreview: View {
    @Environment(\.lumenTheme) private var theme
    let studio: PlaygroundStudio
    let themePreset: PlaygroundThemePreset

    var body: some View {
        Group {
            switch studio {
            case .dots:
                LumenDotShape(shape: DotStarShape(), tone: .accent, interactive: false)
                    .frame(width: 72, height: 72)
            case .motion:
                LumenDotStatus(status: .pending, pattern: .orbit, size: .md)
            case .photos:
                HStack(spacing: 0) {
                    PlaygroundLandscapeArt(scene: .dusk, muted: true)
                    PlaygroundLandscapeArt(scene: .dusk)
                }
                .frame(width: 112, height: 72)
                .overlay { Rectangle().fill(theme.colors.surface).frame(width: 2) }
                .clipShape(RoundedRectangle(cornerRadius: LumenRadius.md, style: .continuous))
            case .data:
                LumenGauge("", value: 72, valueLabel: "72%", tone: .brand, segments: 12)
                    .presentation(size: .compact)
            case .appearance:
                HStack(spacing: -10) {
                    ForEach([themePreset, .paper, .aura].withoutDuplicates(), id: \.self) { preset in
                        let colors = preset.theme(for: theme.scheme).colors
                        Circle().fill(colors.brandSolid)
                            .overlay { Circle().strokeBorder(theme.colors.surface, lineWidth: 3) }
                            .frame(width: 44, height: 44)
                    }
                }
            }
        }
        .frame(height: 108, alignment: .center)
        .accessibilityHidden(true)
    }
}

private extension Array where Element: Hashable {
    func withoutDuplicates() -> [Element] {
        var seen = Set<Element>()
        return filter { seen.insert($0).inserted }
    }
}
