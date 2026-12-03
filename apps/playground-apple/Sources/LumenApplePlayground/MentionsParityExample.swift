#if os(iOS) || os(visionOS)
import LumenUI
import SwiftUI

struct MentionsParityExample: View {
    @State private var value = LumenMentionsValue(text: "Hello 😀 @al!", selection: .init(start: 12, end: 12))
    @State private var spanish = false
    @State private var disabled = false
    @State private var readOnly = false
    @State private var status: LumenMentionsStatus = .ready
    private let options = [LumenMentionOption(id: "alice", label: "Alice — Design", value: "alice"),
                           .init(id: "alex", label: "Alex — Engineering", value: "alex"),
                           .init(id: "archived", label: "Albert — Archived", value: "albert", disabled: true)]
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenMentions(spanish ? "Menciones de ejemplo" : "Example mentions", value: $value, options: options,
                          disabled: disabled, readOnly: readOnly, status: status,
                          labels: spanish ? .init(suggestions: "Sugerencias", empty: "Sin coincidencias", loading: "Cargando sugerencias",
                                                  error: "No se pudieron cargar las sugerencias", invalid: "Selección inválida", readOnly: "Solo lectura") : .init())
            LumenText(.verbatim(value.text), variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Español", isChecked: $spanish)
                LumenCheckbox(spanish ? "Deshabilitado" : "Disabled", isChecked: $disabled)
                LumenCheckbox(spanish ? "Solo lectura" : "Read-only", isChecked: $readOnly)
                LumenCheckbox(spanish ? "Cargando" : "Loading", isChecked: statusToggle(.loading))
                LumenCheckbox("Error", isChecked: statusToggle(.error))
            }
            FlowLayout {
                LumenButton(.verbatim(spanish ? "Selección inválida" : "Invalid selection"), intent: .outline, size: .sm) {
                    value.selection = .init(start: -1, end: -1)
                }
                LumenButton(.verbatim(spanish ? "Restaurar" : "Restore"), intent: .outline, size: .sm) {
                    value = .init(text: "Hello 😀 @al!", selection: .init(start: 12, end: 12))
                    disabled = false; readOnly = false; status = .ready
                }
            }
        }
    }

    /// One status at a time: checking loading or error replaces the other, and clearing returns to ready.
    private func statusToggle(_ target: LumenMentionsStatus) -> Binding<Bool> {
        Binding(get: { status == target }, set: { status = $0 ? target : .ready })
    }
}

#endif
