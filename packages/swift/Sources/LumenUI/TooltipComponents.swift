#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

func lumenTooltipCanShow(label: String, text: String, enabled: Bool, disabled: Bool) -> Bool {
    enabled && !disabled && !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
}

/// A labeled help anchor with controlled native popover presentation.
public struct LumenTooltip: View {
    @Binding private var isPresented: Bool
    @Environment(\.isEnabled) private var enabled
    @FocusState private var triggerFocused: Bool
    @AccessibilityFocusState private var triggerAccessibilityFocused: Bool
    private let label: String
    private let text: String
    private let disabled: Bool
    private let dismissLabel: String
    private let icon: LumenIconName?

    public init(_ label: String, text: String, isPresented: Binding<Bool>, disabled: Bool = false,
                dismissLabel: String = "Dismiss help") {
        self.init(label, icon: nil, text: text, isPresented: isPresented, disabled: disabled,
                  dismissLabel: dismissLabel)
    }

    /// An icon-only help button. The label is its accessible name. Activating the button opens the help.
    public init(_ label: String, icon: LumenIconName, text: String, isPresented: Binding<Bool>,
                disabled: Bool = false, dismissLabel: String = "Dismiss help") {
        self.init(label, icon: .some(icon), text: text, isPresented: isPresented, disabled: disabled,
                  dismissLabel: dismissLabel)
    }

    private init(_ label: String, icon: LumenIconName?, text: String, isPresented: Binding<Bool>,
                 disabled: Bool, dismissLabel: String) {
        self.label = label
        self.icon = icon
        self.text = text
        _isPresented = isPresented
        self.disabled = disabled
        self.dismissLabel = dismissLabel
    }

    private var canShow: Bool { lumenTooltipCanShow(label: label, text: text, enabled: enabled, disabled: disabled) }
    private var presentation: Binding<Bool> {
        Binding(get: { isPresented && canShow }, set: { next in
            if !next || canShow { isPresented = next }
        })
    }

    public var body: some View {
        if !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            trigger
                .popover(isPresented: presentation, arrowEdge: .bottom) {
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        LumenText(.verbatim(text))
                        LumenButton(action: { isPresented = false }) { Text(dismissLabel) }
                    }.padding(LumenSpacing.md).frame(maxWidth: 320)
                        .accessibilityElement(children: .contain)
                        .lumenOutsideToolbar()
            }
        }
    }

    @ViewBuilder
    private var trigger: some View {
        if let icon {
            LumenIconButton(name: icon, label: .verbatim(label), size: .sm, disabled: !canShow, action: toggle)
                .focused($triggerFocused)
                .accessibilityFocused($triggerAccessibilityFocused)
                .lumenOnValueChange(of: presentation.wrappedValue) { open in
                    if !open && canShow {
                        triggerFocused = true
                        triggerAccessibilityFocused = true
                    }
                }
        } else {
            LumenButton(disabled: !canShow, action: toggle) { Text(label) }
                .accessibilityLabel(Text(label)).accessibilityHint(Text(text))
                .onLongPressGesture { if canShow { isPresented = true } }
                .onHover { hovering in if canShow && hovering { isPresented = true } }
        }
    }

    private func toggle() {
        if canShow { isPresented.toggle() }
    }
}
#endif
