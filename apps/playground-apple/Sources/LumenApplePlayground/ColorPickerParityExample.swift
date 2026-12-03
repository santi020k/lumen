import LumenUI
import SwiftUI

struct ColorPickerParityExample: View {
    @State private var value = "#3366cc80"
    @State private var spanish = false
    @State private var readOnly = false
    @State private var disabled = false
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenColorPicker(spanish ? "Color de acento" : "Accent color", value: $value, allowAlpha: true,
                             disabled: disabled, readOnly: readOnly,
                             palette: [.init(id: "blue", label: spanish ? "Azul" : "Blue", value: "#3366cc80"),
                                       .init(id: "red", label: spanish ? "Rojo" : "Red", value: "#cc3333ff")],
                             labels: spanish ? .init(field: "Color hexadecimal o RGBA", hue: "Matiz", saturation: "Saturación",
                                                     brightness: "Brillo", alpha: "Opacidad", invalid: "Introduce un color válido",
                                                     preview: "Color seleccionado") : .init())
            LumenText(.verbatim(value), variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Español", isChecked: $spanish)
                LumenCheckbox(spanish ? "Solo lectura" : "Read only", isChecked: $readOnly)
                LumenCheckbox(spanish ? "Deshabilitado" : "Disabled", isChecked: $disabled)
            }
            FlowLayout {
                LumenButton(.verbatim(spanish ? "Color inválido" : "Invalid color"), intent: .outline, size: .sm) { value = "bad" }
                LumenButton(.verbatim(spanish ? "Restaurar" : "Restore"), intent: .outline, size: .sm) { value = "#3366cc80" }
                LumenButton(.verbatim(spanish ? "Transparente" : "Transparent black"), intent: .outline, size: .sm) { value = "#00000000" }
            }
        }
    }
}
