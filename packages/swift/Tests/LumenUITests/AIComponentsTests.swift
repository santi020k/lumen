// cspell:words Asistente Mensaje Enviar Detener
import SwiftUI
import Testing
@testable import LumenUI

// MARK: - Message and stream message

@Test func messageBubblesFillBySender() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        #expect(LumenMessageBubbleStyle.resolve(.assistant, theme: theme)
            == LumenMessageBubbleStyle(fill: theme.colors.surfaceMuted, foreground: theme.colors.ink))
        #expect(LumenMessageBubbleStyle.resolve(.user, theme: theme)
            == LumenMessageBubbleStyle(fill: theme.colors.brandSoft, foreground: theme.colors.ink))
    }
    #expect(LumenMessageMetrics.maxWidthFraction == 0.85)
    #expect(LumenMessageMetrics.avatarSize == 32)
}

@Test func streamStatusDotsFollowTheStatus() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenStreamStatusStyle.resolve(.streaming, theme: theme)
            == LumenStreamStatusStyle(dot: colors.brand, label: colors.inkMuted, pulses: true))
        #expect(LumenStreamStatusStyle.resolve(.complete, theme: theme)
            == LumenStreamStatusStyle(dot: colors.success, label: colors.inkMuted, pulses: false))
        // An error colors the text as well as the dot.
        let danger = theme.statusText(colors.danger)
        #expect(LumenStreamStatusStyle.resolve(.error, theme: theme)
            == LumenStreamStatusStyle(dot: danger, label: danger, pulses: false))
        for quiet in [LumenStreamStatus.idle, .canceled] {
            #expect(LumenStreamStatusStyle.resolve(quiet, theme: theme)
                == LumenStreamStatusStyle(dot: colors.inkMuted, label: colors.inkMuted, pulses: false))
        }
    }
}

@Test func streamPulseEasesToTheDimmedOpacityAndBack() {
    #expect(LumenStreamPulse.opacity(at: 0) == 1)
    #expect(abs(LumenStreamPulse.opacity(at: 0.6) - 0.55) < 0.000_1)
    #expect(abs(LumenStreamPulse.opacity(at: 1.2) - 1) < 0.000_1)
    let quarter = LumenStreamPulse.opacity(at: 0.3)
    #expect(quarter > 0.55 && quarter < 1)
    // The pulse repeats and stays within range for any time, including invalid ones.
    for time in stride(from: -5.0, through: 5.0, by: 0.05) {
        let opacity = LumenStreamPulse.opacity(at: time)
        #expect(opacity >= 0.55 - 0.000_1 && opacity <= 1 + 0.000_1)
    }
    #expect(LumenStreamPulse.opacity(at: .nan) == 1)
    #expect(LumenStreamPulse.opacity(at: .infinity) == 1)
}

// MARK: - Approval card and citation

@Test func citationChipsDarkenOnlyWhileHighlighted() {
    let theme = LumenTheme.light
    #expect(LumenSourceCitationStyle.resolve(theme: theme, highlighted: false)
        == LumenSourceCitationStyle(fill: theme.colors.surfaceMuted, foreground: theme.colors.inkSoft))
    #expect(LumenSourceCitationStyle.resolve(theme: theme, highlighted: true)
        == LumenSourceCitationStyle(fill: theme.colors.surfaceStrong, foreground: theme.colors.ink))
    #expect(LumenSourceCitationMetrics.glyphSize == 13)
    #expect(LumenSourceCitationMetrics.glyphOpacity == 0.75)
}

@Test @MainActor func allPlatformAIComponentsAcceptTheirContracts() {
    _ = LumenMessage("Hello", from: .user)
    _ = LumenMessage(.verbatim("**Literal**"))
    _ = LumenMessage(from: .assistant) { Text(verbatim: "Hi") } avatar: { LumenAvatar(fallback: "AI", size: .sm) }
    _ = LumenStreamMessage(status: .streaming, statusLabel: "Writing…") { Text(verbatim: "Partial") }
    _ = LumenStreamMessage("Asistente", status: .complete, statusLabel: "Listo") {
        Text(verbatim: "Done")
    } actions: {
        EmptyView()
    } sources: {
        LumenSourceCitation("Docs", href: "https://example.com")
    }
    _ = LumenStreamMessage(status: .error, statusLabel: "Failed") { Text(verbatim: "") } sources: { EmptyView() }
    _ = LumenApprovalCard("Deploy", requestId: "deploy-1", statusLabel: "Waiting", onResponse: { _, _ in })
    _ = LumenApprovalCard("Deploy", requestId: "", status: .approved, statusLabel: "Approved", disabled: true,
                          onResponse: { _, _ in }) { Text(verbatim: "Ship 6.0.0") }
    _ = LumenSourceCitation("Unsafe", href: "javascript:alert(1)")
    _ = LumenSourceCitation("Docs", url: URL(string: "https://example.com"))
    _ = LumenSourceCitation("Missing", url: nil)
}

#if os(iOS) || os(macOS) || os(visionOS)

// MARK: - Interactive AI components

@Test func reasoningShimmerTilesSlideAcrossTheLabel() {
    #expect(LumenReasoningShimmer.tileOffset(at: 0) == -2)
    #expect(abs(LumenReasoningShimmer.tileOffset(at: 0.6) - -1) < 0.000_1)
    // The tile repeats every two label widths, so it wraps back halfway through the cycle.
    #expect(abs(LumenReasoningShimmer.tileOffset(at: 1.2) - -2) < 0.000_1)
    #expect(abs(LumenReasoningShimmer.tileOffset(at: 1.8) - -1) < 0.000_1)
    for time in stride(from: -10.0, through: 10.0, by: 0.07) {
        let offset = LumenReasoningShimmer.tileOffset(at: time)
        #expect(offset >= -2 && offset < 0)
    }
    #expect(LumenReasoningShimmer.tileOffset(at: .nan) == -2)
}

@Test func messageActionsResolveRestHighlightSelectionAndTint() {
    let theme = LumenTheme.light
    let colors = theme.colors
    #expect(LumenMessageActionStyle.resolve(theme: theme, selected: false, highlighted: false)
        == LumenMessageActionStyle(fill: .clear, foreground: colors.inkMuted))
    #expect(LumenMessageActionStyle.resolve(theme: theme, selected: false, highlighted: true)
        == LumenMessageActionStyle(fill: colors.surfaceMuted, foreground: colors.ink))
    #expect(LumenMessageActionStyle.resolve(theme: theme, selected: true, highlighted: false)
        == LumenMessageActionStyle(fill: colors.brandSoft, foreground: colors.brand))
    #expect(LumenMessageActionStyle.resolve(theme: theme, selected: true, highlighted: true)
        == LumenMessageActionStyle(fill: colors.brandSoft, foreground: colors.brand))
    #expect(LumenMessageActionStyle.resolve(theme: theme, selected: false, highlighted: false, tint: colors.success)
        == LumenMessageActionStyle(fill: .clear, foreground: colors.success))
    #expect(LumenMessageActionMetrics.disabledOpacity == 0.45)
    #expect(LumenMessageActionMetrics.control == 32)
}

@Test func copyFeedbackRestartsOnEveryCopy() {
    var feedback = LumenCopyFeedback.idle
    feedback = LumenCopyFeedback(state: .copied, serial: feedback.serial + 1)
    let first = feedback
    feedback = LumenCopyFeedback(state: .copied, serial: feedback.serial + 1)
    #expect(first != feedback)
    feedback.state = .idle
    #expect(feedback.serial == 2)
}

@Test func suggestionPillsUseTheOutlineButtonStates() {
    let theme = LumenTheme.light
    let colors = theme.colors
    #expect(LumenPromptSuggestionStyle.resolve(theme: theme, highlighted: false, enabled: true)
        == LumenPromptSuggestionStyle(fill: colors.surface, border: colors.line, foreground: colors.ink))
    #expect(LumenPromptSuggestionStyle.resolve(theme: theme, highlighted: true, enabled: true)
        == LumenPromptSuggestionStyle(fill: colors.surface, border: colors.brand.opacity(0.48), foreground: colors.brand))
    #expect(LumenPromptSuggestionStyle.resolve(theme: theme, highlighted: true, enabled: false)
        == LumenPromptSuggestionStyle(fill: colors.surfaceMuted, border: colors.line, foreground: colors.inkMuted))
    // Half the gap on each side grows a 36-point pill to a 44-point target.
    #expect(LumenPromptSuggestionMetrics.minHeight + LumenPromptSuggestionMetrics.hitInset * 2
        == LumenQuietControlMetrics.hitTarget)
}

@Test func toolActivityIndicatorStrengthensWhenOpen() {
    let theme = LumenTheme.dark
    let colors = theme.colors
    #expect(LumenToolActivityIndicatorStyle.resolve(theme: theme, expanded: false)
        == LumenToolActivityIndicatorStyle(fill: colors.surfaceMuted, icon: colors.inkMuted, rotation: 0))
    #expect(LumenToolActivityIndicatorStyle.resolve(theme: theme, expanded: false, highlighted: true)
        == LumenToolActivityIndicatorStyle(fill: colors.surfaceMuted, icon: colors.ink, rotation: 0))
    #expect(LumenToolActivityIndicatorStyle.resolve(theme: theme, expanded: true)
        == LumenToolActivityIndicatorStyle(fill: colors.surfaceStrong, icon: colors.ink, rotation: 180))
    #expect(LumenToolActivityMetrics.summaryMinHeight == 56)
}

@Test func composerFrameKeepsTheWebHeights() {
    #expect(LumenPromptComposerMetrics.minHeight == 120)
    #expect(LumenPromptComposerMetrics.maxHeight == 320)
    #expect(LumenPromptComposerMetrics.actionRowHeight == 48)
    #expect(LumenPromptComposerMetrics.control < LumenQuietControlMetrics.hitTarget)
}

@Test @MainActor func interactiveAIComponentsAcceptTheirContracts() {
    _ = LumenPromptComposer(text: .constant(""), onSubmit: { _ in })
    _ = LumenPromptComposer("Mensaje", text: .constant("Hola"), sendLabel: "Enviar", stopLabel: "Detener",
                            maxLength: 0, disabled: true, pending: true, submitOnEnter: true,
                            onSubmit: { _ in }, onStop: {}) {
        LumenIconButton(systemName: "paperclip", label: "Attach") {}
    }
    _ = LumenReasoning("Thinking…", status: .streaming) { Text(verbatim: "Step one") }
    _ = LumenReasoning("Thought for 12 seconds", collapseOnComplete: false, isExpanded: .constant(true)) {
        Text(verbatim: "Step one")
    }
    _ = LumenMessageActions(messageId: "m1")
    _ = LumenMessageActions(messageId: "", copyValue: "Answer", onCopy: { _, _ in }, retry: true, onRetry: { _ in },
                            feedback: .constant(.positive), onFeedback: { _, _ in }, disabled: true) {
        LumenIconButton(systemName: "square.and.arrow.up", label: "Share") {}
    }
    _ = LumenPromptSuggestions([LumenPromptSuggestion("Summarize")], onSelect: { _ in })
    _ = LumenPromptSuggestions([], label: "Ideas", disabled: true, onSelect: { _ in }) { Text(verbatim: "More") }
    _ = LumenToolActivity("Search docs", status: .running, statusLabel: "Searching")
    _ = LumenToolActivity("Search docs", status: .success, statusLabel: "Done", isExpanded: .constant(true)) {
        Text(verbatim: "3 results")
    }
}
#endif
