import SwiftUI
import LumenUI

struct TooltipParityExample: View {
    @State private var presented = false
    @State private var disabled = false
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            LumenCheckbox("Disable help", isChecked: $disabled)
            LumenTooltip("Project privacy help", text: "This playground uses synthetic project information.",
                isPresented: $presented, disabled: disabled, dismissLabel: "Close explanation")
            LumenText(.verbatim("Host visibility: \(presented ? "shown" : "hidden")"))
            FlowLayout {
                LumenButton("Show help explicitly", intent: .secondary, disabled: disabled) { presented = true }
                LumenButton("Dismiss help explicitly", intent: .quiet) { presented = false }
            }
        }
    }
}
