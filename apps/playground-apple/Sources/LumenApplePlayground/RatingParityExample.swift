import SwiftUI
import LumenUI

struct RatingParityExample: View {
    @State private var value = 3
    @State private var maximum = 5
    @State private var readOnly = false
    @State private var disabled = false
    @State private var invalid = false
    @State private var spanish = false
    private var model: LumenRatingModel { .init(maximum: invalid ? 0 : maximum) }
    private var rating: Binding<Int> { Binding(get: { invalid ? -3 : value }, set: { invalid = false; value = $0 }) }
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenRating(spanish ? "Calificación del ejemplo" : "Example rating", value: rating, maximum: invalid ? 0 : maximum, readOnly: readOnly,
                formatOption: { spanish ? "Calificar \($0) de \($1)" : "Rate \($0) of \($1)" }).disabled(disabled)
            LumenText(.verbatim(spanish ? "Calificación: \(model.resolved(invalid ? -3 : value)) de \(model.maximum)" : "Rating: \(model.resolved(invalid ? -3 : value)) of \(model.maximum)"),
                      variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Español", isChecked: $spanish)
                LumenCheckbox(spanish ? "Solo lectura" : "Read only", isChecked: $readOnly)
                LumenCheckbox(spanish ? "Deshabilitado" : "Disabled", isChecked: $disabled)
                LumenCheckbox(spanish ? "Valores inválidos" : "Invalid values", isChecked: $invalid)
            }
            FlowLayout {
                LumenButton(.verbatim(spanish ? "Máximo: \(maximum)" : "Maximum: \(maximum)"), intent: .outline, size: .sm) {
                    invalid = false; maximum = maximum == 5 ? 10 : maximum == 10 ? 1 : 5
                }
                LumenButton(.verbatim(spanish ? "Sin calificar" : "Clear rating"), intent: .outline, size: .sm) { invalid = false; value = 0 }
                LumenButton(.verbatim(spanish ? "Calificación máxima" : "Set maximum rating"), intent: .outline, size: .sm) {
                    invalid = false; value = maximum
                }
            }
        }
    }
}
