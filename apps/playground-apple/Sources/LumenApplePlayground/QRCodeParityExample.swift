import LumenUI
import SwiftUI

struct QRCodeParityExample: View {
    private enum Sample: Equatable {
        case standard
        case unicode
        case empty
        case oversize

        var value: String {
            switch self {
            case .standard: "https://lumen.santi020k.com"
            case .unicode: "https://lumen.santi020k.com/日本語?name=Molina🌞"
            case .empty: ""
            case .oversize: String(repeating: "A", count: 10000)
            }
        }
    }

    private struct Choice {
        let value: String
        let en: String
        let es: String
    }

    // Mirrors the React Native playground: "auto" lets the module shape pick the marker corners.
    private static let shapes = [
        Choice(value: "square", en: "Square", es: "Cuadrado"),
        Choice(value: "rounded", en: "Rounded", es: "Redondeado"),
        Choice(value: "dots", en: "Dots", es: "Puntos"),
        Choice(value: "fluid", en: "Fluid", es: "Fluido"),
        Choice(value: "bars", en: "Bars", es: "Barras"),
        Choice(value: "leaf", en: "Leaf", es: "Hoja")
    ]
    private static let corners = [
        Choice(value: "auto", en: "Match the shape", es: "Según la forma"),
        Choice(value: "square", en: "Square", es: "Cuadradas"),
        Choice(value: "rounded", en: "Rounded", es: "Redondeadas"),
        Choice(value: "circle", en: "Circle", es: "Círculo"),
        Choice(value: "leaf", en: "Leaf", es: "Hoja")
    ]
    private static let colors = [
        Choice(value: "default", en: "Black on white", es: "Negro sobre blanco"),
        Choice(value: "blue", en: "Blue", es: "Azul"),
        Choice(value: "linear", en: "Linear gradient", es: "Degradado lineal"),
        Choice(value: "radial", en: "Radial gradient", es: "Degradado radial"),
        Choice(value: "corners", en: "Accent corners", es: "Esquinas de acento")
    ]

    @State private var sample = Sample.standard
    @State private var spanish = false
    @State private var shape = "square"
    @State private var corner = "auto"
    @State private var color = "default"

    private var style: LumenQRCodeStyle {
        let corners = corner == "auto" ? nil : corner
        switch color {
        case "blue": return LumenQRCodeStyle(shape: shape, corners: corners, color: "#1d4ed8")
        case "corners": return LumenQRCodeStyle(shape: shape, corners: corners, color: "#1f2937", cornerColor: "#b91c1c")
        case "linear": return LumenQRCodeStyle(shape: shape, corners: corners, color: "#1d4ed8",
                                               gradientColor: "#7c3aed", gradient: "linear")
        case "radial": return LumenQRCodeStyle(shape: shape, corners: corners, color: "#7c3aed",
                                               gradientColor: "#1d4ed8", gradient: "radial")
        default: return LumenQRCodeStyle(shape: shape, corners: corners)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenQRCode(spanish ? "Código QR de ejemplo" : "Example QR code", value: sample.value, style: style,
                        errorLabel: spanish ? "No se pudo generar el código QR" : "Unable to generate QR code",
                        showValue: sample.value.count < 200)
                .frame(maxWidth: .infinity)

            PlaygroundLanguageControl(spanish: $spanish)
            // Design menus stay one row each, so narrow widths keep the code and labels readable.
            picker(spanish ? "Forma de los módulos" : "Module shape", selection: $shape, choices: Self.shapes)
            picker(spanish ? "Esquinas" : "Corners", selection: $corner, choices: Self.corners)
            picker(spanish ? "Colores" : "Colors", selection: $color, choices: Self.colors)
            // Quiet state rows. Each sample replaces the standard URL; clearing it restores that URL.
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Unicode", isChecked: binding(for: .unicode))
                LumenCheckbox(spanish ? "Vacío" : "Empty", isChecked: binding(for: .empty))
                LumenCheckbox(spanish ? "Exceso" : "Oversize", isChecked: binding(for: .oversize))
            }
        }
    }

    private func picker(_ title: String, selection: Binding<String>, choices: [Choice]) -> some View {
        let label = { (choice: Choice) in spanish ? choice.es : choice.en }
        return LumenPicker(selection: selection, style: .menu) {
            Text(verbatim: title)
        } currentValueLabel: {
            Text(verbatim: choices.first { $0.value == selection.wrappedValue }.map(label) ?? "")
        } content: {
            ForEach(choices, id: \.value) { choice in
                Text(verbatim: label(choice)).tag(choice.value)
            }
        }
    }

    private func binding(for candidate: Sample) -> Binding<Bool> {
        Binding(
            get: { sample == candidate },
            set: { sample = $0 ? candidate : .standard }
        )
    }
}
