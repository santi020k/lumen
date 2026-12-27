// cspell:words subheadline nspasteboard
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
#if os(macOS)
import AppKit
#else
import UIKit
import UniformTypeIdentifiers
#endif

/// A catalog glyph in the color its enclosing AI button style resolved. Button labels do not pick
/// up a foreground style set by the style, so the style passes the color through the environment,
/// as `LumenIconButtonStyle` does for `LumenIcon`.
private struct LumenAIControlGlyph: View {
    @Environment(\.lumenControlContentColor) private var color
    let icon: LumenIconSource
    let size: CGFloat

    var body: some View {
        LumenGlyph(icon, size: size, relativeTo: .subheadline, color: color)
    }
}

/// The stop mark: a small rounded square in the control's resolved color.
private struct LumenPromptStopMark: View {
    @Environment(\.lumenControlContentColor) private var color
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        RoundedRectangle(cornerRadius: LumenPromptComposerMetrics.stopMarkRadius, style: .continuous)
            .fill(color ?? theme.colors.ink)
            .frame(width: LumenPromptComposerMetrics.stopMark, height: LumenPromptComposerMetrics.stopMark)
            .accessibilityHidden(true)
    }
}

// MARK: - Prompt composer

/// `.ui-prompt-composer` geometry: one framed field with the action row inside its lower edge.
enum LumenPromptComposerMetrics {
    /// `7.5rem`, including the action row.
    static let minHeight: CGFloat = 120
    /// `20rem`, including the action row; longer prompts scroll inside the field.
    static let maxHeight: CGFloat = 320
    /// The action row's inset from the frame edge.
    static let inset: CGFloat = LumenSpacing.sm
    static let actionSpacing: CGFloat = LumenSpacing.xs
    /// The visible send and stop square: the `2.5rem` control height less `0.5rem`.
    static let control: CGFloat = 32
    static let glyph: CGFloat = 16
    /// The stop mark: a `0.625rem` square with a `0.125rem` radius.
    static let stopMark: CGFloat = 10
    static let stopMarkRadius: CGFloat = 2
    /// The grid gap between the label and the field.
    static let labelSpacing: CGFloat = LumenSpacing.md
    /// `.ui-textarea` padding: `0.65rem` by `0.75rem`.
    static let textVerticalPadding: CGFloat = 10
    static let textHorizontalPadding: CGFloat = 12
    static let actionRowHeight: CGFloat = control + inset * 2

    /// iOS and visionOS detect Return from the text edit, because the text view consumes the key
    /// before SwiftUI sees it; macOS reads the key press, so Shift-Return can still break a line.
    #if os(macOS)
    static let submitsOnTypedReturn = false
    #else
    static let submitsOnTypedReturn = true
    #endif

    /// The platform text view's own insets, which the hidden sizing text reproduces.
    #if os(macOS)
    static let editorInsets = EdgeInsets(top: 0, leading: 5, bottom: 0, trailing: 5)
    #else
    static let editorInsets = EdgeInsets(top: 8, leading: 5, bottom: 8, trailing: 5)
    #endif
}

/// Send and stop: icon buttons with the shared button palettes, a 32-point visible square and a
/// 44-point hit target that overlaps the row inset instead of growing the row.
private struct LumenPromptComposerActionStyle: ButtonStyle {
    let intent: LumenButtonIntent

    func makeBody(configuration: Configuration) -> some View {
        LumenPromptComposerActionBody(configuration: configuration, intent: intent)
    }
}

private struct LumenPromptComposerActionBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    let configuration: ButtonStyleConfiguration
    let intent: LumenButtonIntent

    var body: some View {
        let palette = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: nil, enabled: isEnabled)
        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        let control = LumenPromptComposerMetrics.control
        let target = LumenQuietControlMetrics.hitTarget
        configuration.label
            .environment(\.lumenControlContentColor, palette.foreground)
            .foregroundStyle(palette.foreground)
            .frame(width: control, height: control)
            .background { LumenBrandFill(shape: shape, solid: palette.background, gradient: palette.gradient) }
            .overlay { shape.strokeBorder(palette.border, lineWidth: theme.controlBorderWidth) }
            .background {
                if let shadow = LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: isEnabled) {
                    shape.fill(palette.background).lumenShadow(shadow)
                }
            }
            .opacity(isEnabled && configuration.isPressed ? 0.84 : 1)
            .frame(width: target, height: target)
            .contentShape(Rectangle())
            .padding(-(target - control) / 2)
    }
}

#if os(macOS)
/// On macOS a Return without modifiers submits and Shift-Return still inserts a line break. Key
/// presses need macOS 14; macOS 13 keeps Return as a line break.
private struct LumenPromptReturnKey: ViewModifier {
    let enabled: Bool
    let submit: () -> Void

    func body(content: Content) -> some View {
        if #available(macOS 14, *) {
            content.onKeyPress(.return, phases: .down) { press in
                guard enabled, press.modifiers.isDisjoint(with: [.shift, .option, .command, .control]) else {
                    return .ignored
                }
                // Like the web composer, Return never inserts a line break while it submits.
                submit()
                return .handled
            }
        } else {
            content
        }
    }
}
#endif

/// A chat prompt field with a visible label, send and optional stop actions. The text is the
/// host's: the composer never clears it, so the host clears it after `onSubmit`, which receives the
/// trimmed text. Input stops at `maxLength` UTF-16 code units, as the web `maxlength` does: an edit
/// past the limit keeps only the inserted characters that fit and never drops existing text.
///
/// With `submitOnEnter`, Return sends instead of breaking the line. On iOS and visionOS any Return,
/// from a hardware or on-screen keyboard, sends; on macOS 14 a Return without modifiers sends and
/// Shift-Return breaks the line.
public struct LumenPromptComposer<Actions: View>: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool
    /// The text view edits this copy, so every edit the composer shortens or rejects writes a
    /// different value back and the text view always shows what the binding holds.
    @State private var draft: String
    /// A typed Return waits until the field shows the text without the line break, so the host's
    /// reaction to `onSubmit`, such as clearing the text, is never undone by that reset.
    @State private var submitPending = false

    private let label: String
    private let sendLabel: String
    private let stopLabel: String
    private let maxLength: Int
    private let disabled: Bool
    private let pending: Bool
    private let submitOnEnter: Bool
    private let onSubmit: (String) -> Void
    private let onStop: () -> Void
    private let actions: Actions

    public init(
        _ label: String = "Message",
        text: Binding<String>,
        sendLabel: String = "Send",
        stopLabel: String = "Stop",
        maxLength: Int = 4000,
        disabled: Bool = false,
        pending: Bool = false,
        submitOnEnter: Bool = false,
        onSubmit: @escaping (String) -> Void,
        onStop: @escaping () -> Void = {},
        @ViewBuilder actions: () -> Actions
    ) {
        self.label = label
        _text = text
        _draft = State(initialValue: text.wrappedValue)
        self.sendLabel = sendLabel
        self.stopLabel = stopLabel
        self.maxLength = normalizeLumenPromptLimit(maxLength)
        self.disabled = disabled
        self.pending = pending
        self.submitOnEnter = submitOnEnter
        self.onSubmit = onSubmit
        self.onStop = onStop
        self.actions = actions()
    }

    private var isDisabled: Bool { disabled || !isEnabled }

    private var state: LumenPromptComposerState {
        .resolve(text: text, limit: maxLength, disabled: isDisabled, pending: pending)
    }

    public var body: some View {
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: focused, invalid: false, readOnly: false,
                                              disabled: isDisabled)
        let radius = theme.surfaceRadius(.md)
        VStack(alignment: .leading, spacing: LumenPromptComposerMetrics.labelSpacing) {
            // The field carries the label as its accessible name, so the visible copy is not read twice.
            Text(verbatim: label)
                .font(theme.font(.callout, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .accessibilityHidden(true)
            VStack(spacing: 0) {
                editor(foreground: chrome.foreground)
                actionRow(state)
            }
            .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
            .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: radius))
        }
        .accessibilityElement(children: .contain)
    }

    /// The text view sits over hidden text with the same content, so the field grows with the prompt
    /// from the minimum height up to the maximum and then scrolls.
    private func editor(foreground: Color) -> some View {
        let metrics = LumenPromptComposerMetrics.self
        let outerVertical = max(metrics.textVerticalPadding - metrics.editorInsets.top, 0)
        let outerHorizontal = max(metrics.textHorizontalPadding - metrics.editorInsets.leading, 0)
        return Text(verbatim: draft.isEmpty ? " " : draft + " ")
            .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
            .padding(metrics.editorInsets)
            .padding(.vertical, outerVertical)
            .padding(.horizontal, outerHorizontal)
            .frame(maxWidth: .infinity, minHeight: metrics.minHeight - metrics.actionRowHeight,
                   maxHeight: metrics.maxHeight - metrics.actionRowHeight, alignment: .topLeading)
            .fixedSize(horizontal: false, vertical: true)
            .hidden()
            .overlay {
                TextEditor(text: $draft)
                    .scrollContentBackground(.hidden)
                    .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                    .foregroundStyle(foreground)
                    .tint(theme.colors.brand)
                    .focused($focused)
                    .disabled(isDisabled)
                    .padding(.vertical, outerVertical)
                    .padding(.horizontal, outerHorizontal)
                    .accessibilityLabel(Text(verbatim: label))
                    .lumenBusy(pending)
                    #if os(macOS)
                    .modifier(LumenPromptReturnKey(enabled: submitOnEnter, submit: submit))
                    #endif
                    .lumenOnValueChange(of: draft) { applyEdit($0) }
                    .lumenOnValueChange(of: text) { if $0 != draft { draft = $0 } }
                    .onAppear { if draft != text { draft = text } }
            }
    }

    private func actionRow(_ state: LumenPromptComposerState) -> some View {
        HStack(spacing: LumenPromptComposerMetrics.actionSpacing) {
            actions
            Spacer(minLength: 0)
            Button(action: submit) {
                LumenAIControlGlyph(icon: .arrowUp, size: LumenPromptComposerMetrics.glyph)
            }
            .buttonStyle(LumenPromptComposerActionStyle(intent: .primary))
            .disabled(!state.canSend)
            .accessibilityLabel(Text(verbatim: sendLabel))
            .lumenPointerHelp(sendLabel)
            if state.showsStop {
                Button(action: stop) {
                    LumenPromptStopMark()
                }
                .buttonStyle(LumenPromptComposerActionStyle(intent: .secondary))
                .disabled(!state.stopEnabled)
                .accessibilityLabel(Text(verbatim: stopLabel))
                .lumenPointerHelp(stopLabel)
            }
        }
        .padding(LumenPromptComposerMetrics.inset)
        .frame(maxWidth: .infinity, minHeight: LumenPromptComposerMetrics.actionRowHeight)
        .background(isDisabled ? theme.colors.surfaceMuted : theme.colors.surface)
    }

    /// Applies one edit from the text view to the binding. A typed Return submits instead of breaking
    /// the line where the platform detects it from the edit; otherwise the edit passes through the
    /// prompt limit. When the binding ends up holding anything other than the edited text, the copy
    /// is reset to it so the field never shows text the host does not have.
    private func applyEdit(_ edited: String) {
        let current = text
        guard edited != current else {
            // The field caught up with the binding; a Return held back until now sends.
            if submitPending {
                submitPending = false
                submit()
            }
            return
        }
        switch resolveLumenPromptEdit(from: current, to: edited, limit: maxLength,
                                      returnSubmits: submitOnEnter && LumenPromptComposerMetrics.submitsOnTypedReturn) {
        case .submit:
            submitPending = true
            draft = current
        case let .update(limited):
            text = limited
            let held = text
            if held != edited { draft = held }
        }
    }

    private func submit() {
        guard state.canSend else { return }
        onSubmit(lumenTrimmed(text))
    }

    private func stop() {
        guard state.stopEnabled else { return }
        onStop()
    }
}

public extension LumenPromptComposer where Actions == EmptyView {
    init(_ label: String = "Message", text: Binding<String>, sendLabel: String = "Send", stopLabel: String = "Stop",
         maxLength: Int = 4000, disabled: Bool = false, pending: Bool = false, submitOnEnter: Bool = false,
         onSubmit: @escaping (String) -> Void, onStop: @escaping () -> Void = {}) {
        self.init(label, text: text, sendLabel: sendLabel, stopLabel: stopLabel, maxLength: maxLength,
                  disabled: disabled, pending: pending, submitOnEnter: submitOnEnter, onSubmit: onSubmit,
                  onStop: onStop) { EmptyView() }
    }
}

// MARK: - Reasoning

/// `.ui-reasoning` geometry.
enum LumenReasoningMetrics {
    static let headerSpacing: CGFloat = 6
    static let sparkleSize: CGFloat = 16
    static let chevronSize: CGFloat = 12
    /// `0.5rem` between the visible 32-point header and the content.
    static let contentSpacing: CGFloat = LumenSpacing.sm
    static let visibleHeaderHeight: CGFloat = 32
    static let contentLeadingPadding: CGFloat = LumenSpacing.md
    static let ruleWidth: CGFloat = 1
    /// `line-height: 1.6` on 14-point text.
    static let lineSpacing: CGFloat = 6
}

/// The streaming label shimmer (`ui-shimmer`): a 200%-wide gradient, muted ink with an ink band
/// from 35% to 65%, slides across the label every 2.4 seconds and repeats.
enum LumenReasoningShimmer {
    static let cycle: TimeInterval = 2.4

    /// The leading edge of a repeating gradient tile, as a multiple of the label width in `-2..<0`.
    /// The web animates `background-position` from 200% to -200%, which moves the tile from -2 to 2
    /// label widths; tiles repeat every two widths.
    static func tileOffset(at time: TimeInterval) -> CGFloat {
        guard time.isFinite else { return -2 }
        let elapsed = time.truncatingRemainder(dividingBy: cycle)
        let phase = (elapsed < 0 ? elapsed + cycle : elapsed) / cycle
        let position = -2 + 4 * phase
        let wrapped = (position + 2).truncatingRemainder(dividingBy: 2)
        return CGFloat(wrapped - 2)
    }

    static func gradient(_ theme: LumenTheme) -> LinearGradient {
        LinearGradient(stops: [
            .init(color: theme.colors.inkMuted, location: 0.35),
            .init(color: theme.colors.ink, location: 0.5),
            .init(color: theme.colors.inkMuted, location: 0.65)
        ], startPoint: .leading, endPoint: .trailing)
    }
}

private struct LumenReasoningLabel: View {
    @Environment(\.lumenTheme) private var theme
    let text: String
    let shimmering: Bool

    var body: some View {
        let label = Text(verbatim: text)
            .lumenFont(size: LumenAITypeMetrics.bodySize, weight: .medium, relativeTo: .subheadline)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
        if shimmering {
            label
                .hidden()
                .overlay {
                    TimelineView(.animation) { context in
                        GeometryReader { proxy in
                            let width = proxy.size.width
                            let offset = LumenReasoningShimmer.tileOffset(at: context.date.timeIntervalSinceReferenceDate)
                            HStack(spacing: 0) {
                                LumenReasoningShimmer.gradient(theme).frame(width: width * 2)
                                LumenReasoningShimmer.gradient(theme).frame(width: width * 2)
                            }
                            .offset(x: offset * width)
                        }
                    }
                    .mask { label }
                    .accessibilityHidden(true)
                }
                .accessibilityRepresentation { Text(verbatim: text) }
        } else {
            label
        }
    }
}

/// The reasoning header: a sparkle, the label and a chevron, in the soft ink that darkens to ink
/// while pressed or hovered.
private struct LumenReasoningHeader: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenAIHighlighted) private var highlighted
    @Environment(\.lumenTheme) private var theme
    let label: String
    let expanded: Bool
    let shimmering: Bool

    var body: some View {
        let color = highlighted ? theme.colors.ink : theme.colors.inkSoft
        HStack(spacing: LumenReasoningMetrics.headerSpacing) {
            LumenGlyph(.sparkle, size: LumenReasoningMetrics.sparkleSize, relativeTo: .subheadline, color: color)
            LumenReasoningLabel(text: label, shimmering: shimmering && !reduceMotion)
            LumenGlyph(.chevronDown, size: LumenReasoningMetrics.chevronSize, relativeTo: .subheadline, color: color,
                       rotation: .degrees(expanded ? 180 : 0))
                .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: expanded)
        }
        .foregroundStyle(color)
        .frame(minHeight: LumenReasoningMetrics.visibleHeaderHeight)
    }
}

/// A disclosure for a model's reasoning. It opens while `status` is streaming and closes once when
/// streaming ends (unless `collapseOnComplete` is false); once the person opens or closes it, it
/// never changes on its own again. Pass `isExpanded` to own the open state.
public struct LumenReasoning<Content: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    @State private var internalExpanded: Bool
    @State private var previousStatus: LumenStreamStatus
    @State private var userToggled = false

    private let label: String
    private let status: LumenStreamStatus
    private let collapseOnComplete: Bool
    private let externalExpanded: Binding<Bool>?
    private let content: Content

    public init(
        _ label: String,
        status: LumenStreamStatus = .complete,
        collapseOnComplete: Bool = true,
        isExpanded: Binding<Bool>? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.status = status
        self.collapseOnComplete = collapseOnComplete
        externalExpanded = isExpanded
        _internalExpanded = State(initialValue: status == .streaming)
        _previousStatus = State(initialValue: status)
        self.content = content()
    }

    public var body: some View {
        let expansion = externalExpanded ?? $internalExpanded
        let expanded = expansion.wrappedValue
        // The 44-point header row adds 6 points above the visible 32-point header; the spacing
        // keeps the web's 8-point gap below it.
        let spacing = LumenReasoningMetrics.contentSpacing
            - (LumenQuietControlMetrics.hitTarget - LumenReasoningMetrics.visibleHeaderHeight) / 2
        VStack(alignment: .leading, spacing: spacing) {
            Button {
                userToggled = true
                LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                    expansion.wrappedValue.toggle()
                }
            } label: {
                LumenReasoningHeader(label: label, expanded: expanded, shimmering: status == .streaming)
            }
            .buttonStyle(LumenAIHighlightButtonStyle(alignment: .leading))
            .accessibilityLabel(Text(verbatim: label))
            .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))

            if expanded {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) { content }
                    .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                    .lineSpacing(LumenReasoningMetrics.lineSpacing)
                    .foregroundStyle(theme.colors.inkMuted)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.leading, LumenReasoningMetrics.contentLeadingPadding)
                    .overlay(alignment: .leading) {
                        Rectangle()
                            .fill(theme.cardBorder(increasedContrast: contrast == .increased))
                            .frame(width: LumenReasoningMetrics.ruleWidth)
                            .accessibilityHidden(true)
                    }
                    .lumenBusy(status == .streaming)
                    .lumenDisclosureBody()
            }
        }
        // Streaming opens and closes, and controlled bindings, animate like a tap.
        .lumenDisclosureMotion(expanded)
        .frame(maxWidth: .infinity, alignment: .leading)
        .lumenOnValueChange(of: status) { next in
            let open = resolveLumenReasoningOpen(open: expansion.wrappedValue, previous: previousStatus,
                                                 next: next, userToggled: userToggled,
                                                 collapseOnComplete: collapseOnComplete)
            if open != expansion.wrappedValue {
                LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                    expansion.wrappedValue = open
                }
            }
            previousStatus = next
        }
    }
}

// MARK: - Message actions

/// `.ui-message-actions` geometry: ghost icon buttons with a 32-point visible square.
enum LumenMessageActionMetrics {
    static let control: CGFloat = 32
    static let glyph: CGFloat = 16
    /// Ghost buttons rest at the muted ink, so disabled actions fade further to stay distinguishable.
    static let disabledOpacity = 0.45
    /// How long a copy result shows before the button returns to Copy.
    static let feedbackDuration: UInt64 = 2_000_000_000
}

/// Message action colors: muted ink at rest, ink with the muted fill while pressed or hovered, and
/// the brand on brand soft for a selected rating. A copy result tints the glyph instead.
struct LumenMessageActionStyle: Equatable {
    let fill: Color
    let foreground: Color

    static func resolve(theme: LumenTheme, selected: Bool, highlighted: Bool, tint: Color? = nil) -> Self {
        if selected { return Self(fill: theme.colors.brandSoft, foreground: theme.colors.brand) }
        let foreground = tint ?? (highlighted ? theme.colors.ink : theme.colors.inkMuted)
        return Self(fill: highlighted ? theme.colors.surfaceMuted : .clear, foreground: foreground)
    }
}

private struct LumenMessageActionButtonStyle: ButtonStyle {
    var selected = false
    var tint: Color?

    func makeBody(configuration: Configuration) -> some View {
        LumenMessageActionButtonBody(configuration: configuration, selected: selected, tint: tint)
    }
}

private struct LumenMessageActionButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let selected: Bool
    let tint: Color?

    var body: some View {
        let style = LumenMessageActionStyle.resolve(theme: theme, selected: selected,
                                                    highlighted: isEnabled && (configuration.isPressed || hovering),
                                                    tint: tint)
        configuration.label
            .environment(\.lumenControlContentColor, style.foreground)
            .foregroundStyle(style.foreground)
            .frame(width: LumenMessageActionMetrics.control, height: LumenMessageActionMetrics.control)
            .background {
                RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous).fill(style.fill)
            }
            .frame(width: LumenQuietControlMetrics.hitTarget, height: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .opacity(isEnabled ? 1 : LumenMessageActionMetrics.disabledOpacity)
            .lumenHover($hovering)
    }
}

/// Writes plain text to the system pasteboard. UIKit gives no failure signal, so a write there
/// always reports success; AppKit reports whether the pasteboard accepted the string.
///
/// `concealed` marks a sensitive value: UIKit keeps it on this device (no Universal Clipboard) and
/// AppKit adds the `org.nspasteboard.ConcealedType` marker that clipboard managers skip.
@MainActor
enum LumenPasteboard {
    #if os(macOS)
    /// The marker clipboard managers read as "don't record this item".
    static let concealedType = NSPasteboard.PasteboardType("org.nspasteboard.ConcealedType")
    #endif

    static func write(_ value: String, concealed: Bool = false) -> Bool {
        #if os(macOS)
        write(value, concealed: concealed, to: .general)
        #else
        if concealed {
            UIPasteboard.general.setItems([[UTType.utf8PlainText.identifier: value]], options: [.localOnly: true])
        } else {
            UIPasteboard.general.string = value
        }
        return true
        #endif
    }

    #if os(macOS)
    /// Writes to `pasteboard`, which tests replace with a private named pasteboard.
    static func write(_ value: String, concealed: Bool, to pasteboard: NSPasteboard) -> Bool {
        pasteboard.clearContents()
        guard concealed else { return pasteboard.setString(value, forType: .string) }
        let item = NSPasteboardItem()
        item.setString(value, forType: .string)
        item.setString("", forType: concealedType)
        return pasteboard.writeObjects([item])
    }
    #endif
}

/// A compact row of actions under an assistant answer: Copy, Retry, then a good and bad rating,
/// followed by any extra content. Retry and the ratings turn off while `disabled` or without a
/// `messageId`; Copy stays available. Pressing the current rating clears it. `onCopy` receives the
/// message id and the copied value after the pasteboard accepts the write.
public struct LumenMessageActions<Extra: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var internalFeedback: LumenMessageFeedback?
    @State private var copyFeedback = LumenCopyFeedback.idle

    private let messageId: String
    private let label: String
    private let copyValue: String?
    private let copyLabel: String
    private let copiedLabel: String
    private let copyErrorLabel: String
    private let onCopy: ((String, String) -> Void)?
    private let retry: Bool
    private let retryLabel: String
    private let onRetry: (String) -> Void
    private let showFeedback: Bool
    private let positiveLabel: String
    private let negativeLabel: String
    private let externalFeedback: Binding<LumenMessageFeedback?>?
    private let onFeedback: (String, LumenMessageFeedback?) -> Void
    private let disabled: Bool
    private let extra: Extra

    public init(
        messageId: String,
        label: String = "Message actions",
        copyValue: String? = nil,
        copyLabel: String = "Copy",
        copiedLabel: String = "Copied",
        copyErrorLabel: String = "Could not copy",
        onCopy: ((_ messageId: String, _ value: String) -> Void)? = nil,
        retry: Bool = false,
        retryLabel: String = "Retry",
        onRetry: @escaping (String) -> Void = { _ in },
        showFeedback: Bool = true,
        positiveLabel: String = "Good response",
        negativeLabel: String = "Bad response",
        feedback: Binding<LumenMessageFeedback?>? = nil,
        onFeedback: @escaping (String, LumenMessageFeedback?) -> Void = { _, _ in },
        disabled: Bool = false,
        @ViewBuilder content: () -> Extra
    ) {
        self.messageId = messageId
        self.label = label
        self.copyValue = copyValue
        self.copyLabel = copyLabel
        self.copiedLabel = copiedLabel
        self.copyErrorLabel = copyErrorLabel
        self.onCopy = onCopy
        self.retry = retry
        self.retryLabel = retryLabel
        self.onRetry = onRetry
        self.showFeedback = showFeedback
        self.positiveLabel = positiveLabel
        self.negativeLabel = negativeLabel
        externalFeedback = feedback
        self.onFeedback = onFeedback
        self.disabled = disabled
        extra = content()
    }

    private var inactive: Bool { isLumenMessageActionDisabled(messageId: messageId, disabled: disabled || !isEnabled) }

    private var feedback: Binding<LumenMessageFeedback?> {
        externalFeedback ?? $internalFeedback
    }

    public var body: some View {
        let rating = feedback.wrappedValue
        LumenFlowLayout(spacing: 0) {
            if let copyValue { copyButton(copyValue) }
            if retry {
                actionButton(.rotateCcw, label: retryLabel) { if !inactive { onRetry(messageId) } }
                    .disabled(inactive)
            }
            if showFeedback {
                actionButton(.thumbsUp, label: positiveLabel, selected: rating == .positive) { rate(.positive) }
                    .disabled(inactive)
                actionButton(.thumbsDown, label: negativeLabel, selected: rating == .negative) { rate(.negative) }
                    .disabled(inactive)
            }
            extra
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        // A toolbar can stay in place while its message changes; both states belong to one message.
        .lumenOnValueChange(of: messageId) { _ in
            copyFeedback.state = .idle
            internalFeedback = nil
        }
        .task(id: copyFeedback) {
            guard copyFeedback.state != .idle else { return }
            try? await Task.sleep(nanoseconds: LumenMessageActionMetrics.feedbackDuration)
            guard !Task.isCancelled else { return }
            copyFeedback.state = .idle
        }
    }

    private func copyButton(_ value: String) -> some View {
        let state = copyFeedback.state
        let name = switch state {
        case .idle: copyLabel
        case .copied: copiedLabel
        case .failed: copyErrorLabel
        }
        let tint: Color? = switch state {
        case .idle: nil
        case .copied: theme.statusText(theme.colors.success)
        case .failed: theme.statusText(theme.colors.danger)
        }
        return Button {
            copy(value)
        } label: {
            LumenAIControlGlyph(icon: state == .copied ? .check : .copy, size: LumenMessageActionMetrics.glyph)
        }
        .buttonStyle(LumenMessageActionButtonStyle(tint: tint))
        .accessibilityLabel(Text(verbatim: name))
        .lumenPointerHelp(name)
    }

    private func actionButton(_ icon: LumenIconSource, label: String, selected: Bool = false,
                              action: @escaping () -> Void) -> some View {
        Button(action: action) {
            LumenAIControlGlyph(icon: icon, size: LumenMessageActionMetrics.glyph)
        }
        .buttonStyle(LumenMessageActionButtonStyle(selected: selected))
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityAddTraits(selected ? .isSelected : [])
        .lumenPointerHelp(label)
    }

    private func copy(_ value: String) {
        let copied = LumenPasteboard.write(value)
        copyFeedback = LumenCopyFeedback(state: copied ? .copied : .failed, serial: copyFeedback.serial + 1)
        lumenAnnouncePolitely(copied ? copiedLabel : copyErrorLabel)
        if copied { onCopy?(messageId, value) }
    }

    private func rate(_ pressed: LumenMessageFeedback) {
        guard !inactive else { return }
        let next = nextLumenMessageFeedback(feedback.wrappedValue, pressed: pressed)
        feedback.wrappedValue = next
        onFeedback(messageId, next)
    }
}

public extension LumenMessageActions where Extra == EmptyView {
    init(messageId: String, label: String = "Message actions", copyValue: String? = nil, copyLabel: String = "Copy",
         copiedLabel: String = "Copied", copyErrorLabel: String = "Could not copy",
         onCopy: ((_ messageId: String, _ value: String) -> Void)? = nil, retry: Bool = false,
         retryLabel: String = "Retry", onRetry: @escaping (String) -> Void = { _ in },
         showFeedback: Bool = true, positiveLabel: String = "Good response", negativeLabel: String = "Bad response",
         feedback: Binding<LumenMessageFeedback?>? = nil,
         onFeedback: @escaping (String, LumenMessageFeedback?) -> Void = { _, _ in }, disabled: Bool = false) {
        self.init(messageId: messageId, label: label, copyValue: copyValue, copyLabel: copyLabel,
                  copiedLabel: copiedLabel, copyErrorLabel: copyErrorLabel, onCopy: onCopy, retry: retry,
                  retryLabel: retryLabel, onRetry: onRetry, showFeedback: showFeedback, positiveLabel: positiveLabel,
                  negativeLabel: negativeLabel, feedback: feedback, onFeedback: onFeedback, disabled: disabled) {
            EmptyView()
        }
    }
}

// MARK: - Prompt suggestions

/// `.ui-prompt-suggestions` geometry: outline pills that wrap.
enum LumenPromptSuggestionMetrics {
    /// `.ui-button--sm`: `2.25rem` tall with `0.4rem` by `0.75rem` padding.
    static let minHeight: CGFloat = 36
    static let verticalPadding: CGFloat = 6
    static let horizontalPadding: CGFloat = 12
    /// Half the gap between pills. Each pill's hit area reaches into the gap, which grows a 36-point
    /// pill to a 44-point target while neighbors stay `0.5rem` apart.
    static let hitInset: CGFloat = LumenSpacing.sm / 2
    /// `hsl(var(--brand) / 0.48)`.
    static let highlightedBorderOpacity = 0.48
}

/// Suggestion pill colors: the outline button at rest, a brand border and text while pressed or
/// hovered, and the flat neutral disabled button.
struct LumenPromptSuggestionStyle: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color

    static func resolve(theme: LumenTheme, highlighted: Bool, enabled: Bool) -> Self {
        guard enabled else {
            return Self(fill: theme.colors.surfaceMuted, border: theme.colors.line, foreground: theme.colors.inkMuted)
        }
        return highlighted
            ? Self(fill: theme.colors.surface,
                   border: theme.colors.brand.opacity(LumenPromptSuggestionMetrics.highlightedBorderOpacity),
                   foreground: theme.colors.brand)
            : Self(fill: theme.colors.surface, border: theme.colors.line, foreground: theme.colors.ink)
    }
}

private struct LumenPromptSuggestionButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenPromptSuggestionButtonBody(configuration: configuration)
    }
}

private struct LumenPromptSuggestionButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .footnote) private var minHeight: CGFloat = LumenPromptSuggestionMetrics.minHeight
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let style = LumenPromptSuggestionStyle.resolve(theme: theme,
                                                       highlighted: configuration.isPressed || hovering,
                                                       enabled: isEnabled)
        configuration.label
            .lumenFont(size: LumenAITypeMetrics.footnoteSize, weight: .medium, relativeTo: .footnote)
            .foregroundStyle(style.foreground)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.vertical, LumenPromptSuggestionMetrics.verticalPadding)
            .padding(.horizontal, LumenPromptSuggestionMetrics.horizontalPadding)
            .frame(minHeight: minHeight)
            .background(style.fill, in: Capsule())
            .overlay { Capsule().strokeBorder(style.border, lineWidth: theme.controlBorderWidth) }
            .padding(LumenPromptSuggestionMetrics.hitInset)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

/// Starter prompts as pill buttons that wrap. Choosing one calls `onSelect` with its value; the
/// host fills or sends its composer. The group renders nothing without suggestions or extra content.
public struct LumenPromptSuggestions<Extra: View>: View {
    @Environment(\.isEnabled) private var isEnabled

    private let suggestions: [LumenResolvedPromptSuggestion]
    private let label: String
    private let disabled: Bool
    private let onSelect: (String) -> Void
    private let extra: Extra
    private let hasExtra: Bool

    public init(
        _ suggestions: [LumenPromptSuggestion],
        label: String = "Suggested prompts",
        disabled: Bool = false,
        onSelect: @escaping (String) -> Void,
        @ViewBuilder content: () -> Extra
    ) {
        self.suggestions = normalizeLumenPromptSuggestions(suggestions)
        self.label = label
        self.disabled = disabled
        self.onSelect = onSelect
        extra = content()
        hasExtra = true
    }

    public init(
        _ suggestions: [LumenPromptSuggestion],
        label: String = "Suggested prompts",
        disabled: Bool = false,
        onSelect: @escaping (String) -> Void
    ) where Extra == EmptyView {
        self.suggestions = normalizeLumenPromptSuggestions(suggestions)
        self.label = label
        self.disabled = disabled
        self.onSelect = onSelect
        extra = EmptyView()
        hasExtra = false
    }

    public var body: some View {
        if !suggestions.isEmpty || hasExtra {
            LumenFlowLayout(spacing: 0) {
                ForEach(suggestions) { suggestion in
                    Button {
                        select(suggestion.value)
                    } label: {
                        Text(verbatim: suggestion.label)
                    }
                    .buttonStyle(LumenPromptSuggestionButtonStyle())
                    .disabled(disabled)
                }
                extra.padding(LumenPromptSuggestionMetrics.hitInset)
            }
            // The pills' hit areas reach past the group edge so the visible pills align with it.
            .padding(-LumenPromptSuggestionMetrics.hitInset)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: label))
        }
    }

    private func select(_ value: String) {
        guard !disabled, isEnabled else { return }
        onSelect(value)
    }
}

// MARK: - Tool activity

/// Tool activity uses the collapsible geometry: a 56-point summary row with 16-point insets and a
/// 32-point indicator circle.
enum LumenToolActivityMetrics {
    static let summaryMinHeight: CGFloat = 56
    static let inset: CGFloat = LumenSpacing.lg
    static let indicatorSize: CGFloat = 32
    static let glyphSize: CGFloat = 16
    /// The indicator rises 4 points so it centers on the first line of the label.
    static let indicatorRise: CGFloat = LumenSpacing.xs
}

/// The disclosure indicator: muted at rest, stronger fill and ink once open or while highlighted.
struct LumenToolActivityIndicatorStyle: Equatable {
    let fill: Color
    let icon: Color
    let rotation: Double

    static func resolve(theme: LumenTheme, expanded: Bool, highlighted: Bool = false) -> Self {
        Self(fill: expanded ? theme.colors.surfaceStrong : theme.colors.surfaceMuted,
             icon: expanded || highlighted ? theme.colors.ink : theme.colors.inkMuted,
             rotation: expanded ? 180 : 0)
    }
}

private struct LumenToolActivitySummaryStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenToolActivitySummaryBody(configuration: configuration)
    }
}

private struct LumenToolActivitySummaryBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let highlighted = isEnabled && (configuration.isPressed || hovering)
        configuration.label
            .environment(\.lumenAIHighlighted, highlighted)
            .background(highlighted ? theme.colors.surfaceMuted : .clear)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

private struct LumenToolActivitySummary: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenAIHighlighted) private var highlighted
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var indicatorSize: CGFloat = LumenToolActivityMetrics.indicatorSize
    let label: String
    let expanded: Bool

    var body: some View {
        let indicator = LumenToolActivityIndicatorStyle.resolve(theme: theme, expanded: expanded, highlighted: highlighted)
        HStack(alignment: .top, spacing: LumenSpacing.md) {
            Text(verbatim: label)
                .font(theme.font(.callout, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
            LumenGlyph(.chevronDown, size: LumenToolActivityMetrics.glyphSize, relativeTo: .callout,
                       color: indicator.icon, rotation: .degrees(indicator.rotation))
                .frame(width: indicatorSize, height: indicatorSize)
                .background(indicator.fill, in: Circle())
                .padding(.vertical, -LumenToolActivityMetrics.indicatorRise)
                .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: expanded)
        }
        .padding(LumenToolActivityMetrics.inset)
        .frame(maxWidth: .infinity, minHeight: LumenToolActivityMetrics.summaryMinHeight, alignment: .leading)
    }
}

/// A collapsible record of one tool call: the summary names the tool, and the body shows the
/// status text then the details. The status text is announced politely when it changes. Pass
/// `isExpanded` to own the open state; it starts collapsed otherwise.
public struct LumenToolActivity<Content: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    @State private var internalExpanded = false

    private let label: String
    private let status: LumenToolStatus
    private let statusLabel: String
    private let externalExpanded: Binding<Bool>?
    private let content: Content

    public init(
        _ label: String,
        status: LumenToolStatus = .queued,
        statusLabel: String,
        isExpanded: Binding<Bool>? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.status = status
        self.statusLabel = statusLabel
        externalExpanded = isExpanded
        self.content = content()
    }

    public var body: some View {
        let expansion = externalExpanded ?? $internalExpanded
        let expanded = expansion.wrappedValue
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            Button {
                LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                    expansion.wrappedValue.toggle()
                }
            } label: {
                LumenToolActivitySummary(label: label, expanded: expanded)
            }
            .buttonStyle(LumenToolActivitySummaryStyle())
            .accessibilityLabel(Text(verbatim: label))
            .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))

            if expanded {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    Text(verbatim: statusLabel)
                        .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                        .foregroundStyle(theme.colors.inkSoft)
                        .fixedSize(horizontal: false, vertical: true)
                    content
                        .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                        .foregroundStyle(theme.colors.inkSoft)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                // An open summary keeps a `1rem` gap below it, and the panel pads its last line.
                .padding(.horizontal, LumenToolActivityMetrics.inset)
                .padding(.vertical, LumenToolActivityMetrics.inset)
                .lumenBusy(status == .running)
                .lumenDisclosureBody()
            }
        }
        .lumenDisclosureMotion(expanded)
        .background(theme.colors.surface)
        .clipShape(shape)
        .overlay {
            shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                               lineWidth: theme.appearance.borderWidth)
                .allowsHitTesting(false)
        }
        .lumenAnnouncesChanges(of: statusLabel)
    }
}

public extension LumenToolActivity where Content == EmptyView {
    init(_ label: String, status: LumenToolStatus = .queued, statusLabel: String, isExpanded: Binding<Bool>? = nil) {
        self.init(label, status: status, statusLabel: statusLabel, isExpanded: isExpanded) { EmptyView() }
    }
}
#endif
