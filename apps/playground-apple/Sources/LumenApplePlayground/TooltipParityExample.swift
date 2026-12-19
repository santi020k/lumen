import SwiftUI
import LumenIcons
import LumenUI

struct TooltipParityExample: View {
    @State private var presented = false
    @State private var showsRoles = false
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
            HStack(spacing: LumenSpacing.xs) {
                LumenText("Project roles", variant: .label)
                LumenTooltip("About project roles", icon: .info, topics: [
                    .init(title: "Viewers", text: "Can read notes and comments.", icon: .eye),
                    .init(title: "Editors", text: "Can also edit notes and reply to comments.", icon: .pencil)
                ], isPresented: $showsRoles, disabled: disabled, dismissLabel: "Close project roles")
            }
        }
    }
}
