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

    @State private var sample = Sample.standard
    @State private var spanish = false

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenQRCode(spanish ? "Código QR de ejemplo" : "Example QR code", value: sample.value,
                        errorLabel: spanish ? "No se pudo generar el código QR" : "Unable to generate QR code",
                        showValue: sample.value.count < 200)
                .frame(maxWidth: .infinity)

            // Quiet state rows. Each sample replaces the standard URL; clearing it restores that URL.
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Español", isChecked: $spanish)
                LumenCheckbox("Unicode", isChecked: binding(for: .unicode))
                LumenCheckbox(spanish ? "Vacío" : "Empty", isChecked: binding(for: .empty))
                LumenCheckbox(spanish ? "Exceso" : "Oversize", isChecked: binding(for: .oversize))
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
