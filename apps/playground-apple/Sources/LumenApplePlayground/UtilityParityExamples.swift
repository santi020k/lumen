import LumenIcons
import LumenUI
import SwiftUI

struct UtilityParityExamples: View {
    let matches: (String) -> Bool
    @Environment(\.lumenTheme) private var theme
    @StateObject private var toasts = LumenToastQueue()
    @State private var updatedMetrics = false
    @State private var schemeOverride: LumenColorScheme?
    @State private var language = "en"
    @State private var italic = true
    @State private var strikethrough = false
    @State private var inlineCode = false
    @State private var lastToolbarAction = "None"
    @State private var members: Set<String> = ["amina"]
    @State private var assignee: String? = "theo"
    @State private var toastCount = 0
    @State private var hasDiagnostics = true

    var body: some View {
        dataExamples
        actionExamples
        formExamples
        feedbackExamples
        appSupportExamples
    }

    // MARK: App support

    @ViewBuilder private var appSupportExamples: some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("About header") {
            PlaygroundSection("About header", description: "The brand, a short story and the version an About screen opens with.") {
                LumenAboutHeader(
                    story: .verbatim("An offline catalog of native SwiftUI components, with no account or tracking."),
                    version: .verbatim(LumenAppVersion()?.formatted() ?? "Version \(PlaygroundCatalog.lumenVersion)")
                ) {
                    LumenText("Lumen Playground", variant: .title)
                }
            }
        }
        if matches("External link row") {
            PlaygroundSection("External link row", description: "Settings rows that open a page outside the app.") {
                LumenSettingsGroup {
                    LumenExternalLinkRow("Documentation", destination: PlaygroundLinks.documentation, icon: .bookOpen)
                    LumenExternalLinkRow("Privacy", destination: PlaygroundLinks.privacy, icon: .lock)
                    LumenExternalLinkRow("Support", destination: PlaygroundLinks.support, systemName: "lifepreserver")
                }
            }
        }
        if matches("Diagnostics controls") {
            PlaygroundSection("Diagnostics controls", description: "Share the report, or clear it after a confirmation.") {
                LumenDiagnosticsControls(
                    report: hasDiagnostics ? "Launches: 12\nLast sync: today" : "No events recorded.",
                    canClear: hasDiagnostics
                ) {
                    hasDiagnostics = false
                    return true
                }
            }
        }
        if matches("Feedback form") {
            PlaygroundSection("Feedback form", description: "A bug report or idea, checked before it can be sent.") {
                LumenFeedbackForm(send: { _ in }) {
                    LumenText("The diagnostics report is attached.", variant: .caption, tone: .muted)
                }
            }
        }
        #endif
    }

    // MARK: Data

    @ViewBuilder private var dataExamples: some View {
        if matches("Animated number") {
            PlaygroundSection("Animated number", description: "Metrics that count or roll in once, then read as one value.") {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: LumenSpacing.md)],
                          alignment: .leading, spacing: LumenSpacing.md) {
                    metric("Active workspaces") { LumenAnimatedNumber(updatedMetrics ? 1480 : 1234) }
                    metric("Deploy success") { LumenAnimatedNumber(updatedMetrics ? 99.9 : 99.8, decimals: 1, suffix: "%") }
                    metric("Median build") { LumenAnimatedNumber(updatedMetrics ? 38 : 42, suffix: "s") }
                    metric("Shipping since") { LumenAnimatedNumber(2014, grouping: false, variant: .odometer) }
                }
                LumenButton(.verbatim(updatedMetrics ? "Restore values" : "Update values"), intent: .outline,
                            size: .sm) {
                    updatedMetrics.toggle()
                }
            }
        }
        if matches("Change summary") {
            PlaygroundSection("Change summary", description: "A before and after review the host decides.") {
                LumenChangeSummary("Review changes", items: [
                    LumenChangeSummaryItem(id: "owner", label: "Owner", before: "Alice", after: "Bob", changed: true),
                    LumenChangeSummaryItem(id: "status", label: "Status", before: "Active", after: "Active",
                                           changed: false),
                    LumenChangeSummaryItem(id: "renewal", label: "Renewal", before: "Monthly", after: "Yearly",
                                           changed: true)
                ], summary: "2 changed fields")
            }
        }
    }

    private func metric<Number: View>(_ label: String, @ViewBuilder number: () -> Number) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            LumenText(.verbatim(label), variant: .caption, tone: .muted)
            number()
                .font(.title.weight(.semibold))
                .foregroundStyle(theme.colors.ink)
        }
        .padding(LumenSpacing.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.colors.surfaceMuted, in: RoundedRectangle(cornerRadius: LumenRadius.md, style: .continuous))
    }

    // MARK: Actions

    @ViewBuilder private var actionExamples: some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("Toolbar") {
            PlaygroundSection("Toolbar", description: "Compact grouped controls with hairline separators.") {
                LumenToolbar("Text formatting") {
                    LumenButtonGroup {
                        LumenToggleButton("Italic", isPressed: $italic, icon: .italic, iconOnly: true)
                        LumenToggleButton("Strikethrough", isPressed: $strikethrough, icon: .strikethrough, iconOnly: true)
                        LumenToggleButton("Inline code", isPressed: $inlineCode, icon: .code, iconOnly: true)
                    }
                    LumenDivider(orientation: .vertical)
                    LumenIconButton(name: .link, label: .verbatim("Insert link")) { lastToolbarAction = "Insert link" }
                    LumenDivider(orientation: .vertical)
                    LumenButton(intent: .quiet, action: { lastToolbarAction = "Comment" }) {
                        HStack(spacing: 6) {
                            LumenIcon(name: .messageSquarePlus, size: .sm)
                            Text(verbatim: "Comment")
                        }
                    }
                }
                LumenToolbar("History", orientation: .vertical) {
                    LumenButton(.verbatim("Undo"), intent: .quiet) { lastToolbarAction = "Undo" }
                    LumenButton(.verbatim("Redo"), intent: .quiet) { lastToolbarAction = "Redo" }
                    LumenDivider()
                    LumenButton(.verbatim("Clear formatting"), intent: .quiet) { lastToolbarAction = "Clear formatting" }
                }
                LumenText(.verbatim("Last action: \(lastToolbarAction)"), variant: .caption, tone: .muted)
            }
        }
        #endif
        if matches("Theme toggle") {
            PlaygroundSection("Theme toggle", description: "A round control bound to the host's light or dark scheme.") {
                let scheme = Binding(get: { schemeOverride ?? theme.scheme }, set: { schemeOverride = $0 })
                HStack(spacing: LumenSpacing.md) {
                    LumenThemeToggle(scheme: scheme)
                    LumenText(.verbatim("Change the site theme"), tone: .soft)
                }
                LumenText(.verbatim("Scheme: \(scheme.wrappedValue == .dark ? "Dark" : "Light")"), variant: .caption,
                          tone: .muted)
            }
        }
        if matches("Language toggle") {
            PlaygroundSection("Language toggle", description: "A pill that cycles to the next locale and names it.") {
                HStack(spacing: LumenSpacing.md) {
                    LumenLanguageToggle(value: $language)
                    LumenLanguageToggle(value: .constant("es"), locales: [
                        LumenLocaleOption("English", value: "en"),
                        LumenLocaleOption("Español", value: "es"),
                        LumenLocaleOption("Français", value: "fr")
                    ], disabled: true)
                }
                LumenText(.verbatim("Language: \(language)"), variant: .caption, tone: .muted)
            }
        }
    }

    // MARK: Forms

    @ViewBuilder private var formExamples: some View {
        if matches("Secret value") {
            PlaygroundSection("Secret value", description: "A masked value with reveal, loading and copy.") {
                LumenSecretValue("Sandbox API key", loadValue: {
                    try await Task.sleep(nanoseconds: 600_000_000)
                    return "demo_sk_0000_not_a_real_key"
                }, autoHideAfter: 30)
                LumenSecretValue("Demo door PIN", value: "0000", mask: "••••")
            }
        }
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("List box") {
            PlaygroundSection("List box", description: "An inline option list with sections and selection.") {
                LumenListBox("Team members", selection: $members, options: [
                    LumenListBoxOption("Amina", value: "amina", section: "Design"),
                    LumenListBoxOption("Luca", value: "luca", section: "Design"),
                    LumenListBoxOption("Theo", value: "theo", section: "Engineering")
                ])
                LumenListBox("Assignee", selection: $assignee, options: [
                    LumenListBoxOption("Theo", value: "theo", description: "Engineering lead"),
                    LumenListBoxOption("Priya", value: "priya", disabled: true, description: "Out until Monday")
                ])
            }
        }
        #endif
    }

    // MARK: Feedback

    @ViewBuilder private var feedbackExamples: some View {
        if matches("Toast viewport") {
            PlaygroundSection("Toast viewport", description: "Queued toasts stacked in a safe-area corner.") {
                RoundedRectangle(cornerRadius: LumenRadius.md, style: .continuous)
                    .fill(theme.colors.surfaceMuted)
                    .frame(height: 300)
                    .lumenToastViewport(toasts, placement: .topRight, maxCount: 3, label: "Example notifications")
                    .onAppear(perform: seedToasts)
                HStack(spacing: LumenSpacing.sm) {
                    LumenButton(.verbatim("Show toast"), intent: .outline, size: .sm) {
                        toastCount += 1
                        toasts.show("Export \(toastCount) finished", description: "Ready to download.",
                                    variant: .success)
                    }
                    LumenButton(.verbatim("Clear"), intent: .quiet, size: .sm) { toasts.dismissAll() }
                }
            }
        }
    }

    private func seedToasts() {
        guard toasts.toasts.isEmpty else { return }
        toasts.show("Preview ready", description: "At most three notifications show at once.", duration: 0)
        toasts.show("Changes saved", description: "The newest toast sits nearest the edge.", variant: .success,
                    duration: 0)
        toasts.show("Sync paused", variant: .warning, duration: 0,
                    action: LumenToastAction("Resume") { toasts.show("Sync resumed", variant: .success) })
    }
}
