// cspell:words Amortiguación Ampliar Arrastra Centrar Copiado Copiar Curva Efectos Intensidad Menta Pausar Quitar
// cspell:words Repetir Reproducir Requiere Resorte Seguir Tiempo Velocidad centro curva inclinación
import SwiftUI
import LumenUI
#if os(macOS)
import AppKit
#else
import UIKit
import CoreMotion
#endif

typealias StudioEffect = PlaygroundStudioSeed.Effect

// A compact, version-tolerant recipe shared by the launch links, Home and the saved shelf.
struct StudioRecipe: Equatable {
    var effect: StudioEffect
    var amount: Double
    var tone: Int
    var speed: Double
    var curve: Int
    var tension: Double
    var damping: Double

    init(_ seed: String) {
        let parts = seed.split(separator: "|", maxSplits: 7, omittingEmptySubsequences: false)
        func field(_ i: Int, _ fallback: Int, _ maximum: Int = 100) -> Int {
            guard parts.indices.contains(i), let value = Int(parts[i]) else { return fallback }
            return min(maximum, max(0, value))
        }
        let source = PlaygroundStudioSeed(seed)
        effect = source.effect ?? .particles
        amount = Double(source.amount ?? 65)
        tone = source.tone ?? 0
        speed = Double(field(3, 50))
        curve = field(4, 0, 2)
        tension = Double(field(5, 45))
        damping = Double(field(6, 35))
    }

    var seed: String {
        [effect.rawValue, String(Int(amount)), String(tone), String(Int(speed)),
         String(curve), String(Int(tension)), String(Int(damping))].joined(separator: "|")
    }

    func progress(_ t: Double) -> Double {
        switch curve {
        case 1:
            let power = 1 + tension / 20
            return t <= 0.5 ? pow(2 * t, power) / 2 : 1 - pow(2 - 2 * t, power) / 2
        case 2:
            return 1 - (1 - t) * exp(-(2 + damping / 12) * t) * cos((6 + tension * 0.21) * t)
        default: return t
        }
    }
}

private struct EffectCanvas: View {
    let recipe: StudioRecipe
    let phase: Double
    let focus: CGPoint
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        let palettes: [[Color]] = [
            [theme.colors.brand, .cyan, .purple], [.pink, .orange, .yellow],
            [.teal, .mint, .cyan], [.indigo, .purple, .pink]
        ]
        let colors = palettes[recipe.tone]
        Canvas { context, size in
            let w = size.width, h = size.height, unit = min(w, h)
            let angle = phase * 2 * Double.pi
            let strength = recipe.amount / 100
            let origin = CGPoint(x: focus.x * w, y: focus.y * h)
            func spot(_ x: Double, _ y: Double, _ r: Double, _ color: Color) {
                let rect = CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)
                context.fill(Path(ellipseIn: rect), with: .color(color))
            }
            let frame = Path(CGRect(origin: .zero, size: size))
            context.fill(frame, with: .color(Color(red: 0.045, green: 0.04, blue: 0.105)))
            context.blendMode = .plusLighter
            func glow(_ point: CGPoint, _ color: Color, _ radius: Double) {
                context.fill(frame, with: .radialGradient(Gradient(colors: [color, color.opacity(0)]),
                                                         center: point, startRadius: 0, endRadius: radius))
            }
            glow(origin, colors[0].opacity(0.35), unit * 0.85)
            switch recipe.effect {
            case .liquid:
                for i in 0..<7 {
                    let a = angle + Double(i) * 2.4
                    let point = CGPoint(x: origin.x + cos(a) * w * 0.36,
                                        y: origin.y + sin(2 * a) * h * 0.32)
                    glow(point, colors[i % 3].opacity(0.82), unit * (0.34 + strength * 0.53))
                }
            case .ripple:
                for i in 0..<12 {
                    let t = (phase + Double(i) / 12).truncatingRemainder(dividingBy: 1)
                    let r = t * max(w, h)
                    let ring = CGRect(x: origin.x - r, y: origin.y - r, width: r * 2, height: r * 2)
                    context.stroke(Path(ellipseIn: ring), with: .color(colors[i % 3].opacity(1 - t)),
                                   lineWidth: 1 + strength * 5 * (1 - t))
                }
            case .spectrum:
                for i in 0..<45 {
                    let x = (Double(i) + 0.5) / 45
                    let wave = sin(x * 19 + angle) * cos(x * 7 - angle)
                    let length = h * (0.04 + abs(wave) * 0.43 * strength) / (1 + abs(x - focus.x) * 2)
                    let rect = CGRect(x: x * w - w / 140, y: origin.y - length, width: w / 70, height: length * 2)
                    context.fill(Path(roundedRect: rect, cornerRadius: 8), with: .color(colors[i / 15]))
                }
            case .particles, .parallax, .confetti, .morph:
                let count = 120 + Int(strength * 480)
                for i in 0..<count {
                    let f = Double(i), t = f / Double(count), a = f * 2.39996
                    let color = colors[i % 3].opacity(0.55 + 0.45 * sin(f * 37))
                    let r = unit * (0.002 + 0.005 * (1 + sin(f * 17)) / 2)
                    switch recipe.effect {
                    case .particles:
                        let turn = a + angle + sin(angle + 6 * t) * strength
                        let radius = sqrt(t) * unit * (0.38 + 0.09 * cos(5 * turn + angle))
                        let pull = (strength < 0.5 ? -1.0 : 1.0) * (0.6 + abs(strength - 0.5)) * (1 - t)
                        spot(w / 2 + radius * cos(turn) + (origin.x - w / 2) * pull,
                             h / 2 + radius * sin(turn) + (origin.y - h / 2) * pull, r, color)
                    case .morph:
                        let v = t * 2 * Double.pi, mix = (1 - cos(angle)) / 2
                        let star = 0.33 + 0.12 * cos(5 * v)
                        let x = star * sin(v) * (1 - mix) + mix * 0.42 * pow(sin(v), 3.0)
                        let heart = 13 * cos(v) - 5 * cos(2 * v) - 2 * cos(3 * v) - cos(4 * v)
                        let y = -star * cos(v) * (1 - mix) - mix * heart / 42
                        spot(origin.x + unit * x, origin.y + unit * y, r, color)
                    case .parallax:
                        let depth = Double(1 + i % 4) / 4
                        let x = (f * 0.618).truncatingRemainder(dividingBy: 1) * w
                        let y = (f * 0.453).truncatingRemainder(dividingBy: 1) * h
                        spot(x + (origin.x - w / 2 + 24 * sin(angle)) * depth,
                             y + (origin.y - h / 2 + 24 * cos(angle)) * depth, r * depth * 2, color)
                    case .confetti:
                        let time = (phase + t * 0.22).truncatingRemainder(dividingBy: 1)
                        let x = origin.x + w * time * cos(a) * 0.95
                        let y = origin.y + h * time * (1.9 * time - 1.4 + sin(a) * 0.65)
                        let rect = CGRect(x: x, y: y, width: 2 + 5 * abs(sin(angle + f)), height: 9)
                        context.fill(Path(rect), with: .color(color))
                    default: break
                    }
                }
            }
        }
    }
}

struct StudioPreview: View {
    let seed: String
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.isEnabled) private var visible
    @Environment(\.scenePhase) private var scene

    var body: some View {
        let recipe = StudioRecipe(seed)
        TimelineView(.animation(minimumInterval: 1 / 24, paused: reduced || !visible || scene != .active)) { time in
            let t = reduced ? 0.35 : time.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 6) / 6
            EffectCanvas(recipe: recipe, phase: recipe.progress(t), focus: CGPoint(x: 0.5, y: 0.5))
        }
        .clipped()
        .accessibilityHidden(true)
    }
}

struct StudioCreator: View {
    @Environment(\.playgroundLocale) private var locale
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.isEnabled) private var visible
    @Environment(\.scenePhase) private var scene
    @Environment(\.lumenTheme) private var theme
    @AppStorage("studio.last") private var latest = "particles"
    @AppStorage("studio.saved") private var saved = ""
    @State private var recipe: StudioRecipe
    @State private var focus = CGPoint(x: 0.5, y: 0.5)
    #if os(iOS)
    @State private var motion = CMMotionManager()
    #endif
    @State private var tilt = false
    @State private var playing = true
    @State private var loop = true
    @State private var compare = false
    @State private var expanded = false
    @State private var position = 25.0
    @State private var copied = false
    @State private var inspect = false

    init(seed: String) {
        _recipe = State(initialValue: StudioRecipe(seed))
    }

    private var shelf: [String] { saved.split(separator: ";").map(String.init) }
    private var running: Bool { playing && !reduced && visible && scene == .active }
    private var code: String { "StudioCreator(seed: \"\(recipe.seed)\")" }

    var body: some View {
        GeometryReader { proxy in
            let wide = proxy.size.width >= 800
            ScrollView {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if wide {
                        HStack(alignment: .top, spacing: LumenSpacing.lg) {
                            stage(height: max(360, proxy.size.height * 0.55))
                            inspector.frame(width: 320)
                        }
                    } else {
                        stage(height: min(380, max(240, proxy.size.height * 0.37)))
                        inspector
                    }
                }
                .padding(LumenSpacing.lg)
                .padding(.bottom, playgroundBottomScrollClearance)
            }
        }
        .task(id: running) {
            guard running else { return }
            var last = Date()
            while !Task.isCancelled {
                do { try await Task.sleep(for: .milliseconds(33)) } catch { return }
                let now = Date()
                position += min(0.1, now.timeIntervalSince(last)) * (5 + recipe.speed * 0.45)
                last = now
                if position >= 100 {
                    position = loop ? 0 : 100
                    if !loop { playing = false; return }
                }
            }
        }
        .onChange(of: recipe) { value in
            latest = value.seed
            copied = false
        }
        .onAppear { latest = recipe.seed }
        #if os(iOS)
        .task(id: tilt && recipe.effect == .parallax && !reduced && visible && scene == .active) {
            guard tilt, recipe.effect == .parallax, !reduced, visible, scene == .active else { return }
            guard motion.isAccelerometerAvailable else { tilt = false; return }
            motion.accelerometerUpdateInterval = 1.0 / 30
            motion.startAccelerometerUpdates()
            defer { motion.stopAccelerometerUpdates() }
            var baseline: CMAcceleration?
            while !Task.isCancelled {
                if let value = motion.accelerometerData?.acceleration {
                    if let baseline {
                        focus = CGPoint(x: min(1, max(0, 0.5 + value.x - baseline.x)),
                                        y: min(1, max(0, 0.5 - value.y + baseline.y)))
                    } else { baseline = value }
                }
                do { try await Task.sleep(for: .milliseconds(33)) } catch { return }
            }
        }
        .fullScreenCover(isPresented: $expanded) { immersive }
        #else
        .sheet(isPresented: $expanded) { immersive.frame(minWidth: 640, minHeight: 450) }
        #endif
    }

    private var immersive: some View {
        ZStack(alignment: .topTrailing) {
            canvas.ignoresSafeArea()
            action(locale.text("Close", "Cerrar")) { expanded = false }.padding()
        }
    }

    private func stage(height: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenText(.verbatim(recipe.effect.title(locale)), variant: .title)
            canvas.frame(height: height).clipShape(RoundedRectangle(cornerRadius: 20))
            LumenText(.verbatim(compare ? locale.text("Linear · Your curve", "Lineal · Tu curva")
                                : locale.text("Drag to move the center.", "Arrastra para mover el centro.")), variant: .caption, tone: .soft)
            FlowLayout {
                if !reduced {
                    action(playing ? locale.text("Pause", "Pausar") : locale.text("Play", "Reproducir"), active: true) {
                        if position >= 100 { position = 0 }
                        playing.toggle()
                    }
                }
                action(locale.text("Expand", "Ampliar")) { expanded = true }
                action(locale.text("Center", "Centrar")) { focus = CGPoint(x: 0.5, y: 0.5) }
                action(locale.text("Compare", "Comparar"), active: compare) {
                    if !compare && recipe.curve == 0 { recipe.curve = 1 }
                    compare.toggle()
                }
            }
            slider(locale.text("Timeline", "Tiempo"), Binding(get: { position }, set: { playing = false; position = $0 }))
            LumenText(.verbatim(locale.text("Effects", "Efectos")), variant: .title)
            effectGallery
            #if os(iOS)
            if recipe.effect == .parallax && !reduced && motion.isAccelerometerAvailable {
                LumenToggle(LocalizedStringKey(locale.text("Follow device tilt", "Seguir inclinación")), isOn: $tilt)
            }
            #endif
        }
    }

    private var effectGallery: some View {
        let effects = StudioEffect.allCases
        let today = Int(Date().timeIntervalSince1970 / 86400) % effects.count
        return ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: LumenSpacing.sm) {
                ForEach(0..<effects.count, id: \.self) { index in
                    let effect = effects[(today + index) % effects.count]
                    let selected = effect == recipe.effect
                    LumenCard(padding: .none, radius: .md, action: { choose(effect) }) {
                        VStack(spacing: LumenSpacing.xs) {
                            EffectCanvas(recipe: StudioRecipe(effect.rawValue), phase: 0.36, focus: CGPoint(x: 0.5, y: 0.5))
                                .frame(height: 64)
                                .clipped()
                            LumenText(.verbatim(effect.title(locale)), variant: .caption)
                                .padding(.bottom, LumenSpacing.sm)
                        }
                    }
                    .frame(width: 104)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(theme.colors.brand, lineWidth: selected ? 2 : 0))
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
            .padding(2)
        }
    }

    private func choose(_ effect: StudioEffect) {
        recipe.effect = effect
        position = reduced ? 35 : 0
        playing = true
        tilt = false
        #if os(iOS)
        UISelectionFeedbackGenerator().selectionChanged()
        #endif
    }

    private var canvas: some View {
        GeometryReader { proxy in
            HStack(spacing: 2) {
                if compare { EffectCanvas(recipe: recipe, phase: position / 100, focus: focus) }
                EffectCanvas(recipe: recipe, phase: recipe.progress(position / 100), focus: focus)
            }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onChanged { event in
                move(event.location, in: proxy.size)
            })
            #if os(macOS)
            .onContinuousHover { phase in
                if case .active(let point) = phase, !reduced { move(point, in: proxy.size) }
            }
            #endif
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: recipe.effect.title(locale)))
        }
    }

    private func move(_ point: CGPoint, in size: CGSize) {
        guard size.width > 0, size.height > 0 else { return }
        var x = min(1, max(0, point.x / size.width))
        if compare { x = x < 0.5 ? x * 2 : (x - 0.5) * 2 }
        focus = CGPoint(x: x, y: min(1, max(0, point.y / size.height)))
    }

    private var inspector: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenCard(padding: .lg, radius: .lg) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenText(.verbatim(locale.text("Inspector", "Inspector")), variant: .title)
                    FlowLayout {
                        ForEach(0..<4, id: \.self) { index in
                            let names = ["Lumen", locale.text("Solar", "Solar"), locale.text("Mint", "Menta"), "Iris"]
                            action(names[index], active: recipe.tone == index) { recipe.tone = index }
                        }
                    }
                    slider(locale.text("Intensity", "Intensidad"), $recipe.amount)
                    slider(locale.text("Speed", "Velocidad"), $recipe.speed)
                    LumenToggle(LocalizedStringKey(locale.text("Loop", "Repetir")), isOn: $loop)
                    LumenSegmentedControl(locale.text("Curve", "Curva"), selection: $recipe.curve, options: [
                        LumenSelectionOption(locale.text("Linear", "Lineal"), value: 0),
                        LumenSelectionOption(locale.text("Ease", "Suave"), value: 1),
                        LumenSelectionOption(locale.text("Spring", "Resorte"), value: 2)
                    ])
                    Canvas { context, size in
                        var path = Path()
                        for i in 0...100 {
                            let t = Double(i) / 100
                            let point = CGPoint(x: t * size.width, y: size.height * (0.95 - recipe.progress(t) * 0.65))
                            if i == 0 { path.move(to: point) } else { path.addLine(to: point) }
                        }
                        context.stroke(path, with: .color(theme.colors.brand), lineWidth: 2)
                    }.frame(height: 72).accessibilityHidden(true)
                    if recipe.curve > 0 { slider(locale.text("Tension", "Tensión"), $recipe.tension) }
                    if recipe.curve == 2 { slider(locale.text("Damping", "Amortiguación"), $recipe.damping) }
                }
            }
            FlowLayout {
                let exists = shelf.contains(recipe.seed)
                action(exists ? locale.text("Remove saved", "Quitar de guardados") : locale.text("Save", "Guardar"), active: !exists) {
                    var entries = shelf.filter { $0 != recipe.seed }
                    if !exists { entries.insert(recipe.seed, at: 0) }
                    saved = entries.joined(separator: ";")
                }
                action(locale.text("SwiftUI code", "Código SwiftUI"), active: inspect) { inspect.toggle() }
            }
            if inspect {
                LumenText(.verbatim(locale.text("Requires StudioCreator from the playground.", "Requiere StudioCreator del playground.")), variant: .caption)
                Text(verbatim: code).font(.system(.caption, design: .monospaced)).textSelection(.enabled)
                action(copied ? locale.text("Copied", "Copiado") : locale.text("Copy", "Copiar")) {
                    #if os(macOS)
                    NSPasteboard.general.clearContents()
                    NSPasteboard.general.setString(code, forType: .string)
                    #else
                    UIPasteboard.general.string = code
                    #endif
                    copied = true
                }
            }
            if !shelf.isEmpty {
                LumenText(.verbatim(locale.text("Saved", "Guardados")), variant: .title)
                FlowLayout {
                    ForEach(shelf, id: \.self) { seed in
                        let item = StudioRecipe(seed)
                        action("\(item.effect.title(locale)) · \(Int(item.amount))", active: seed == recipe.seed) {
                            recipe = item
                        }
                    }
                }
            }
        }
    }

    private func slider(_ title: String, _ value: Binding<Double>) -> some View {
        LumenSlider(LocalizedStringKey(title), value: value, in: 0...100, step: 1,
                    valueLabel: "\(Int(value.wrappedValue))%")
    }

    private func action(_ title: String, active: Bool = false, _ perform: @escaping () -> Void) -> some View {
        LumenButton(intent: active ? .primary : .secondary, size: .sm, action: perform) { Text(verbatim: title) }
    }
}
