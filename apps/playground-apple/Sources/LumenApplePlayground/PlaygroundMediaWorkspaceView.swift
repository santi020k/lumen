// cspell:words Inspeccionar fotografía Acercar Alejar Ajustar izquierda derecha arriba Fotografías Compensación exposición ilustrativa paisaje ilustrativo seleccionada Lago atardecer Costa amanecer Sendero montaña disponible Mover antes después seleccionadas Vista previa
import LumenIcons
import LumenUI
import SwiftUI

/// Illustrative consumer composition; image services and export remain application-owned.
struct PlaygroundMediaWorkspaceView: View {
    let matches: (String) -> Bool
    @State private var viewport = LumenMediaViewportValue()
    @State private var order = ["lake", "coast", "highland"]
    @State private var selected: Set<String> = ["lake"]
    @State private var exposure = 0.0
    @State private var spanish = false
    private func copy(_ english: String, _ translated: String) -> String { spanish ? translated : english }
    var body: some View {
        if ["Media viewport", "Media thumbnail", "Media filmstrip"].contains(where: matches) {
            PlaygroundSection("Studio media", description: "Illustrative media with host-controlled values.") {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    PlaygroundLanguageControl(spanish: $spanish)
                    if matches("Media viewport") {
                        LumenMediaViewport(copy("Inspect the highland landscape", "Inspeccionar los detalles de la fotografía"), value: $viewport,
                            aspectRatio: 1.5, labels: .init(
                                zoomIn: copy("Zoom in", "Acercar"), zoomOut: copy("Zoom out", "Alejar"),
                                fit: copy("Fit to view", "Ajustar a la vista"), left: copy("Pan left", "Mover a la izquierda"),
                                right: copy("Pan right", "Mover a la derecha"), up: copy("Pan up", "Mover hacia arriba"),
                                down: copy("Pan down", "Mover hacia abajo"))) { PlaygroundLandscapeArt(scene: .highland) }
                    }
                    if matches("Media thumbnail") {
                        FlowLayout {
                            thumbnail("lake", order: 1)
                            thumbnail("coast", order: nil)
                            LumenMediaThumbnail(copy("Unavailable image", "Imagen no disponible"), selected: false, state: .error,
                                                stateLabel: copy("Preview unavailable", "Vista previa no disponible"),
                                                onSelectionChange: { _ in }) { PlaygroundLandscapeArt(scene: .highland) }
                        }
                    }
                    if matches("Media filmstrip") { filmstrip }
                    LumenSlider(LocalizedStringKey(copy("Exposure", "Compensación de la exposición de la fotografía")), value: $exposure, in: -1...1)
                    LumenText(.verbatim(exposure.formatted(.number.precision(.fractionLength(1))) + " EV"))
                    if exposure != 0 { LumenBadge("Modified") }
                    LumenButton(intent: .outline, disabled: exposure == 0, action: { exposure = 0 }) { Text("Reset exposure") }
                }
                .environment(\.locale, Locale(identifier: spanish ? "es_CO" : "en_US"))
            }
        }
    }

    private var filmstrip: some View {
        let count = selected.count
        return LumenMediaFilmstrip(copy("Sample image collection", "Fotografías"),
                                   selectionLabel: spanish ? "\(count) seleccionadas" : (count == 1 ? "1 image selected" : "\(count) images selected")) {
            ForEach(Array(order.enumerated()), id: \.element) { index, id in
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    thumbnail(id, order: index + 1)
                    Spacer(minLength: 0)
                    HStack(spacing: 0) {
                        LumenIconButton(name: .arrowLeft, label: LocalizedStringKey(copy("Move \(title(id)) earlier", "Mover \(title(id)) antes")),
                                        disabled: index == 0) { move(id, by: -1) }
                        LumenIconButton(name: .arrowRight, label: LocalizedStringKey(copy("Move \(title(id)) later", "Mover \(title(id)) después")),
                                        disabled: index == order.count - 1) { move(id, by: 1) }
                    }
                }
            }
        }
    }

    private func move(_ id: String, by offset: Int) {
        guard let index = order.firstIndex(of: id), order.indices.contains(index + offset) else { return }
        order.swapAt(index, index + offset)
    }

    private func title(_ id: String) -> String {
        switch id {
        case "lake": copy("Lake at dusk", "Lago al atardecer")
        case "coast": copy("Coast at sunrise", "Costa al amanecer")
        default: copy("Highland path", "Sendero de montaña")
        }
    }

    private func scene(_ id: String) -> PlaygroundLandscapeArt.Kind {
        switch id {
        case "lake": .dusk
        case "coast": .sunrise
        default: .highland
        }
    }

    private func thumbnail(_ id: String, order: Int?) -> some View {
        LumenMediaThumbnail(title(id), selected: selected.contains(id), order: order,
                            onSelectionChange: { isSelected in
                                if isSelected { selected.insert(id) } else { selected.remove(id) }
                            }) { PlaygroundLandscapeArt(scene: scene(id)) }
    }
}

/// Token-based stand-in photography: a sky wash, a sun and two ridges drawn from the active theme's
/// brand, accent, success and warning colors, so demo media follow every theme and both schemes.
struct PlaygroundLandscapeArt: View {
    enum Kind { case dusk, sunrise, highland }

    @Environment(\.lumenTheme) private var theme
    var scene: Kind = .dusk
    /// A desaturated, lower-contrast take of the same scene, for before-and-after comparisons.
    var muted = false

    var body: some View {
        let palette = self.palette
        GeometryReader { proxy in
            let size = proxy.size
            let sun = min(size.width, size.height) * 0.2
            ZStack {
                theme.colors.surfaceMuted
                LinearGradient(colors: [palette.skyTop, palette.skyBottom], startPoint: .top, endPoint: .bottom)
                Circle().fill(palette.sun)
                    .frame(width: sun, height: sun)
                    .position(x: size.width * 0.7, y: size.height * 0.32)
                PlaygroundRidge(points: [(0, 0.62), (0.16, 0.46), (0.32, 0.58), (0.52, 0.34), (0.7, 0.54), (0.86, 0.44), (1, 0.52)])
                    .fill(palette.far)
                PlaygroundRidge(points: [(0, 0.8), (0.22, 0.64), (0.44, 0.76), (0.66, 0.6), (0.84, 0.72), (1, 0.66)])
                    .fill(palette.near)
            }
            .saturation(muted ? 0.2 : 1)
            .opacity(muted ? 0.85 : 1)
        }
        .accessibilityHidden(true)
    }

    private var palette: (skyTop: Color, skyBottom: Color, sun: Color, far: Color, near: Color) {
        let colors = theme.colors
        switch scene {
        case .dusk:
            return (colors.brand.opacity(0.42), colors.accent.opacity(0.14), colors.warning.opacity(0.5),
                    colors.brand.opacity(0.5), colors.brand.opacity(0.88))
        case .sunrise:
            return (colors.warning.opacity(0.32), colors.brandSoft, colors.warning.opacity(0.6),
                    colors.accent.opacity(0.45), colors.accent.opacity(0.85))
        case .highland:
            return (colors.brand.opacity(0.18), colors.surface.opacity(0.4), colors.warning.opacity(0.45),
                    colors.success.opacity(0.45), colors.success.opacity(0.85))
        }
    }
}

/// A ridge line through normalized points, closed along the bottom edge.
private struct PlaygroundRidge: Shape {
    let points: [(CGFloat, CGFloat)]

    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.minX, y: rect.maxY))
        for (x, y) in points {
            path.addLine(to: CGPoint(x: rect.minX + rect.width * x, y: rect.minY + rect.height * y))
        }
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}

/// A catalog glyph sized like large-title artwork, standing in for host-supplied photography.
struct PlaygroundSampleArtwork: View {
    let icon: LumenIconName

    var body: some View {
        Image(lumenIcon: icon)
            .resizable()
            .scaledToFit()
            .frame(width: 36, height: 36)
            .accessibilityHidden(true)
    }
}

/// Copyable layout recipe. The host supplies controlled media, editing and task presentation.
struct StudioMediaWorkspaceRecipe<Preview: View, Inspector: View, Tools: View, Media: View, Bottom: View>: View {
    let preview: Preview
    let inspector: Inspector
    let tools: Tools
    let media: Media
    let bottom: Bottom

    init(@ViewBuilder preview: () -> Preview, @ViewBuilder inspector: () -> Inspector,
         @ViewBuilder tools: () -> Tools, @ViewBuilder media: () -> Media,
         @ViewBuilder bottom: () -> Bottom) {
        self.preview = preview()
        self.inspector = inspector()
        self.tools = tools()
        self.media = media()
        self.bottom = bottom()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: LumenSpacing.lg) {
                    preview.frame(minWidth: 320).layoutPriority(1)
                    inspector.frame(width: 240)
                }
                VStack(alignment: .leading, spacing: LumenSpacing.lg) { preview; inspector }
            }
            tools
            media
            bottom
        }
    }
}
