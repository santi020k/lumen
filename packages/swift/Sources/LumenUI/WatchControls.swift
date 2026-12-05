import SwiftUI

/// Integer arithmetic shared by the wearable value control and its behavioral tests.
struct LumenWatchValueStepperModel: Equatable, Sendable {
    let minimum: Int
    let maximum: Int
    let step: Int

    init(minimum: Int, maximum: Int, step: Int) {
        self.minimum = min(minimum, maximum)
        self.maximum = max(minimum, maximum)
        self.step = max(1, step)
    }

    func resolved(_ value: Int) -> Int {
        min(maximum, max(minimum, value))
    }

    func incremented(_ value: Int) -> Int {
        let result = resolved(value).addingReportingOverflow(step)
        return result.overflow ? maximum : min(maximum, result.partialValue)
    }

    func decremented(_ value: Int) -> Int {
        let result = resolved(value).subtractingReportingOverflow(step)
        return result.overflow ? minimum : max(minimum, result.partialValue)
    }
}

#if os(watchOS)
/// A full-width native action with an optional decorative leading view.
public struct LumenWatchActionRow<Leading: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let title: LumenTextContent
    private let detail: LumenTextContent?
    private let enabled: Bool
    private let role: ButtonRole?
    private let action: () -> Void
    private let leading: Leading

    public init(
        _ title: LocalizedStringKey,
        detail: LocalizedStringKey? = nil,
        enabled: Bool = true,
        role: ButtonRole? = nil,
        action: @escaping () -> Void,
        @ViewBuilder leading: () -> Leading
    ) {
        self.init(.localized(title), detail: detail.map(LumenTextContent.localized),
                  enabled: enabled, role: role, action: action, leading: leading)
    }

    public init(
        _ title: LumenTextContent,
        detail: LumenTextContent? = nil,
        enabled: Bool = true,
        role: ButtonRole? = nil,
        action: @escaping () -> Void,
        @ViewBuilder leading: () -> Leading
    ) {
        self.title = title
        self.detail = detail
        self.enabled = enabled
        self.role = role
        self.action = action
        self.leading = leading()
    }

    public var body: some View {
        Button(role: role, action: action) {
            LumenWatchListRow {
                leading
                    .foregroundStyle(role == .destructive ? theme.colors.danger : theme.colors.brand)
                    .environment(\.lumenControlContentColor, role == .destructive ? theme.colors.danger : theme.colors.brand)
                    .accessibilityHidden(true)
            } content: {
                LumenWatchControlLabel(title: title, detail: detail)
                    .frame(minHeight: 44, alignment: .leading)
            } trailing: {
                EmptyView()
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
        .opacity(enabled && isEnabled ? 1 : 0.48)
    }
}

public extension LumenWatchActionRow where Leading == EmptyView {
    init(
        _ title: LocalizedStringKey,
        detail: LocalizedStringKey? = nil,
        enabled: Bool = true,
        role: ButtonRole? = nil,
        action: @escaping () -> Void
    ) {
        self.init(title, detail: detail, enabled: enabled, role: role, action: action) { EmptyView() }
    }

    init(
        _ title: LumenTextContent,
        detail: LumenTextContent? = nil,
        enabled: Bool = true,
        role: ButtonRole? = nil,
        action: @escaping () -> Void
    ) {
        self.init(title, detail: detail, enabled: enabled, role: role, action: action) { EmptyView() }
    }
}

/// A controlled watch toggle that retains native activation and selected-state semantics.
public struct LumenWatchToggle: View {
    @Binding private var isOn: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let title: LumenTextContent
    private let detail: LumenTextContent?
    private let enabled: Bool

    public init(
        _ title: LocalizedStringKey,
        isOn: Binding<Bool>,
        detail: LocalizedStringKey? = nil,
        enabled: Bool = true
    ) {
        self.init(.localized(title), isOn: isOn, detail: detail.map(LumenTextContent.localized), enabled: enabled)
    }

    public init(
        _ title: LumenTextContent,
        isOn: Binding<Bool>,
        detail: LumenTextContent? = nil,
        enabled: Bool = true
    ) {
        self.title = title
        _isOn = isOn
        self.detail = detail
        self.enabled = enabled
    }

    public var body: some View {
        Toggle(isOn: $isOn) {
            // Outside a List the native watch switch responds only on its small track, so make
            // the whole label area flip the value too. VoiceOver can press the focused row's
            // center to activate it, and that point lies in the label.
            LumenWatchControlLabel(title: title, detail: detail)
                .frame(minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
                .onTapGesture {
                    guard enabled, isEnabled else { return }
                    isOn.toggle()
                }
        }
        .tint(theme.colors.brandSolid)
        .disabled(!enabled)
    }
}

/// A bounded integer adjustment, distinct from Lumen's workflow-progress stepper.
public struct LumenWatchValueStepper: View {
    @Binding private var value: Int
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let title: LumenTextContent
    private let model: LumenWatchValueStepperModel
    private let enabled: Bool
    private let decrementLabel: LumenTextContent
    private let incrementLabel: LumenTextContent
    private let formatValue: (Int) -> String

    public init(
        _ title: LocalizedStringKey,
        value: Binding<Int>,
        minimum: Int = 0,
        maximum: Int = 100,
        step: Int = 1,
        enabled: Bool = true,
        decrementLabel: LumenTextContent = .localizedKey("Decrease"),
        incrementLabel: LumenTextContent = .localizedKey("Increase"),
        formatValue: @escaping (Int) -> String = { String($0) }
    ) {
        self.init(.localized(title), value: value, minimum: minimum, maximum: maximum,
                  step: step, enabled: enabled, decrementLabel: decrementLabel,
                  incrementLabel: incrementLabel, formatValue: formatValue)
    }

    public init(
        _ title: LumenTextContent,
        value: Binding<Int>,
        minimum: Int = 0,
        maximum: Int = 100,
        step: Int = 1,
        enabled: Bool = true,
        decrementLabel: LumenTextContent = .localizedKey("Decrease"),
        incrementLabel: LumenTextContent = .localizedKey("Increase"),
        formatValue: @escaping (Int) -> String = { String($0) }
    ) {
        self.title = title
        _value = value
        model = LumenWatchValueStepperModel(minimum: minimum, maximum: maximum, step: step)
        self.enabled = enabled
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.formatValue = formatValue
    }

    public var body: some View {
        let displayedValue = model.resolved(value)

        VStack(spacing: LumenSpacing.sm) {
            VStack(spacing: LumenSpacing.xs) {
                title.text
                    .font(.caption)
                    .foregroundStyle(theme.colors.inkSoft)
                Text(verbatim: formatValue(displayedValue))
                    .font(.title3.monospacedDigit().weight(.semibold))
                    .foregroundStyle(theme.colors.ink)
            }
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(title.text)
            .accessibilityValue(Text(verbatim: formatValue(displayedValue)))
            .accessibilityAdjustableAction { direction in
                guard enabled, isEnabled else { return }
                let next: Int
                switch direction {
                case .increment:
                    guard model.resolved(value) < model.maximum else { return }
                    next = model.incremented(value)
                case .decrement:
                    guard model.resolved(value) > model.minimum else { return }
                    next = model.decremented(value)
                @unknown default: return
                }
                if next != value { value = next }
            }

            HStack(spacing: LumenSpacing.sm) {
                adjustmentButton(name: .minus, label: decrementLabel, enabled: displayedValue > model.minimum) {
                    model.decremented(value)
                }
                adjustmentButton(name: .plus, label: incrementLabel, enabled: displayedValue < model.maximum) {
                    model.incremented(value)
                }
            }
        }
        .padding(LumenSpacing.sm)
        .frame(maxWidth: .infinity)
        .background(theme.colors.surfaceMuted.opacity(0.84), in: RoundedRectangle(cornerRadius: LumenRadius.md))
        .disabled(!enabled)
    }

    private func adjustmentButton(
        name: LumenIconName,
        label: LumenTextContent,
        enabled canAdjust: Bool,
        nextValue: @escaping () -> Int
    ) -> some View {
        LumenButton(size: .sm, disabled: !canAdjust) {
            guard enabled, isEnabled, canAdjust else { return }
            let next = nextValue()
            guard next != value else { return }
            value = next
            // VoiceOver keeps focus on this button after activation but does not reread its
            // changed value, so announce it as the adjustable gestures already speak it.
            lumenAnnouncePolitely(formatValue(next))
        } label: {
            LumenIcon(name: name, size: .md)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(Rectangle())
        }
        .accessibilityLabel(Text("\(label.text) \(title.text)"))
        .accessibilityValue(Text(verbatim: formatValue(model.resolved(value))))
    }
}

private struct LumenWatchControlLabel: View {
    @Environment(\.lumenTheme) private var theme

    let title: LumenTextContent
    let detail: LumenTextContent?

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            title.text
                .font(.body.weight(.semibold))
                .foregroundStyle(theme.colors.ink)
            if let detail {
                detail.text
                    .font(.caption2)
                    .foregroundStyle(theme.colors.inkSoft)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
#endif
