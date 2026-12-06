import SwiftUI
import LumenUI

struct StepperParityExample: View {
    @State private var current = 1
    @State private var horizontal = false
    @State private var invalid = false
    @State private var spanish = false
    private var steps: [LumenStepItem] {
        let titles = spanish ? ["Elegir una experiencia accesible con un título largo", "Revisar los detalles", "Confirmar"] : ["Choose an accessible experience with a longer title", "Review the details", "Confirm"]
        return titles.enumerated().map { index, title in .init(id: invalid ? "duplicate" : "step-\(index)", title: title, description: spanish ? "La aplicación controla el progreso." : "The host owns navigation and saves progress.") }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            PlaygroundLanguageControl(spanish: $spanish)
            LumenCheckbox(spanish ? "Vista horizontal" : "Horizontal layout", isChecked: $horizontal)
            LumenCheckbox(spanish ? "IDs duplicados" : "Duplicate IDs", isChecked: $invalid)
            LumenStepper(spanish ? "Progreso del ejemplo" : "Example progress", steps: steps, currentStep: current, horizontal: horizontal, invalidText: spanish ? "Pasos no disponibles" : "Steps unavailable", formatState: { state in
                switch state {
                case .complete: spanish ? "Completado" : "Complete"
                case .current: spanish ? "Actual" : "Current"
                case .upcoming: spanish ? "Pendiente" : "Upcoming"
                }
            })
            LumenText(.verbatim(spanish ? "Índice del host: \(current)" : "Host index: \(current)"))
            // Host navigation, then one-shot states that probe the stepper's index clamping.
            FlowLayout {
                LumenButton(.verbatim(spanish ? "Atrás" : "Back"), intent: .secondary) { current = max(0, min(3, current - 1)) }
                LumenButton(.verbatim(spanish ? "Siguiente" : "Next")) { current = max(0, min(3, current + 1)) }
            }
            FlowLayout {
                LumenButton(.verbatim(spanish ? "Reiniciar" : "Reset progress"), intent: .quiet, size: .sm) { current = 0 }
                LumenButton(.verbatim(spanish ? "Después del final" : "Past the end"), intent: .quiet, size: .sm) { current = 99 }
                LumenButton(.verbatim(spanish ? "Índice negativo" : "Negative index"), intent: .quiet, size: .sm) { current = -3 }
            }
        }
    }
}
