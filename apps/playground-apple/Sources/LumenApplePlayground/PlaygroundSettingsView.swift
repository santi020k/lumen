import LumenUI
import SwiftUI

enum PlaygroundRuntimeLocale: String, CaseIterable, Identifiable {
    case english = "en"
    case spanish = "es"

    var id: String { rawValue }

    /// Examples keep a Spanish flag; this maps it onto the shared language control.
    init(spanish: Bool) {
        self = spanish ? .spanish : .english
    }

    var title: String {
        switch self {
        case .english: "English"
        case .spanish: "Español"
        }
    }

    var copy: PlaygroundLocalizedCopy {
        switch self {
        case .english:
            PlaygroundLocalizedCopy(
                title: "Live localization",
                description: "Application-owned locale state updates this view without recreating it.",
                fieldLabel: "Release note",
                fieldDescription: "Describe what changed for your users.",
                validation: "A release note is required.",
                action: "Validate note",
                success: "The release note is ready."
            )
        case .spanish:
            PlaygroundLocalizedCopy(
                title: "Localización en vivo",
                description: "El estado de idioma de la aplicación actualiza esta vista sin recrearla.",
                fieldLabel: "Nota de la versión",
                fieldDescription: "Describe qué cambió para tus usuarios.",
                validation: "La nota de la versión es obligatoria.",
                action: "Validar nota",
                success: "La nota de la versión está lista."
            )
        }
    }
}

struct PlaygroundLocalizedCopy: Equatable {
    let title: String
    let description: String
    let fieldLabel: String
    let fieldDescription: String
    let validation: String
    let action: String
    let success: String
}

/// The one English and Spanish switch shared by Settings and every bilingual example.
struct PlaygroundLanguageControl: View {
    @Binding private var locale: PlaygroundRuntimeLocale

    init(selection: Binding<PlaygroundRuntimeLocale>) {
        _locale = selection
    }

    init(spanish: Binding<Bool>) {
        _locale = Binding(
            get: { PlaygroundRuntimeLocale(spanish: spanish.wrappedValue) },
            set: { spanish.wrappedValue = $0 == .spanish }
        )
    }

    var body: some View {
        LumenSegmentedControl(
            "Language",
            selection: $locale,
            options: PlaygroundRuntimeLocale.allCases.map { LumenSelectionOption($0.title, value: $0) }
        )
    }
}

struct PlaygroundSettingsView: View {
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @Binding var themePreference: PlaygroundThemePreference
    @Binding var themePreset: PlaygroundThemePreset
    @State private var locale = PlaygroundRuntimeLocale.english
    @State private var releaseNote = ""
    @State private var releaseNoteWasValidated = false
    @FocusState private var noteFocused: Bool
    @State private var showNote = false
    @State private var note = ""
    @State private var followApp = false

    var body: some View {
        PlaygroundPage(
            "Settings",
            subtitle: "Make the playground feel at home."
        ) {
            appearanceSection
            AdaptiveColumns {
                accessibilitySection
            } secondary: {
                localizationSection
            }
            AdaptiveColumns {
                appSection
            } secondary: {
                resourcesSection
            }
        }
    }

    private var appearanceSection: some View {
        PlaygroundSection(
            "Appearance",
            description: "Choose a theme for the whole playground."
        ) {
            AdaptiveColumns {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    PlaygroundThemeSwatchGrid(selection: $themePreset, scheme: theme.scheme)
                    VStack(alignment: .leading, spacing: 2) {
                        LumenText(.verbatim(themePreset.title), variant: .label)
                        LumenText(.verbatim(themePreset.summary), variant: .caption, tone: .muted)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .accessibilityElement(children: .combine)
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        LumenSegmentedControl(
                            "Appearance",
                            selection: $themePreference,
                            options: PlaygroundThemePreference.allCases.map { LumenSelectionOption($0.title, value: $0) },
                            showsLabel: false
                        )
                        LumenText(
                            "System follows your device’s appearance. Light and Dark keep a fixed appearance in this playground.",
                            variant: .caption,
                            tone: .muted
                        )
                        .fixedSize(horizontal: false, vertical: true)
                    }
                }
            } secondary: {
                themePreview
            }
        }
    }

    private var themePreview: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            VStack(alignment: .leading, spacing: 2) {
                LumenText("Theme preview", variant: .label)
                LumenText(
                    "Try your theme on everyday controls.",
                    variant: .caption,
                    tone: .muted
                )
                .fixedSize(horizontal: false, vertical: true)
            }
            LumenSurface(tone: .strong, padding: .sm) {
                HStack(spacing: LumenSpacing.sm) {
                    previewSurface("Canvas", tone: .canvas)
                    previewSurface("Surface", tone: .surface)
                    previewSurface("Muted", tone: .muted)
                }
            }
            FlowLayout {
                LumenBadge("Ready", tone: .success)
                LumenBadge("Review", tone: .warning)
                LumenBadge("Blocked", tone: .danger)
            }
            LumenTextField("Note draft", text: $note)
                .focused($noteFocused)
            LumenToggle("Match note to app appearance", isOn: $followApp)
            LumenButton(intent: .secondary, action: { showNote = true }) { Text("Open Harbor note") }
                .lumenSheet(isPresented: $showNote, title: "Harbor note",
                            onDismiss: { noteFocused = true }, actions: {
                    LumenButton(action: { showNote = false }) { Text("Done") }
                }) {
                    PlaygroundNoteEditor(note: $note, preference: $themePreference)
                }
                .lumenThemeScope(Self.harbor, scheme: followApp ? nil : .light)
        }
    }

    // An application can own a theme without adding it to Lumen's built-in catalog.
    private static let harbor = LumenNamedTheme.paper.overridingColors { palette, scheme in
        palette.overriding(accent: scheme == .dark ? LumenColors.dark.brand : LumenColors.light.brand)
    }

    private func previewSurface(_ label: LocalizedStringKey, tone: LumenSurfaceTone) -> some View {
        LumenSurface(tone: tone, padding: .md, radius: .sm, material: themePreset == .glass && tone == .surface ? .glass : .solid) {
            LumenText(label, variant: .caption)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .frame(maxWidth: .infinity)
        }
        .frame(maxWidth: .infinity)
    }

    private var accessibilitySection: some View {
        PlaygroundSettingsSection(
            "Accessibility",
            description: "Your current device preferences.",
            footer: "VoiceOver, focus, Dynamic Type, contrast, and reduced motion remain platform-owned."
        ) {
            preferenceRow(
                "Reduce motion",
                detail: reduceMotion ? "On" : "Off",
                icon: .zapOff
            )
            preferenceRow(
                "Differentiate without color",
                detail: differentiateWithoutColor ? "On" : "Off",
                icon: .contrast
            )
            preferenceRow(
                "Dynamic Type",
                detail: dynamicTypeDescription,
                icon: .aLargeSmall
            )
        }
    }

    private var appSection: some View {
        PlaygroundSettingsSection(
            "App and platform",
            description: "Version, platform, and privacy details.",
            footer: "A local reference app. It works offline and needs no account."
        ) {
            detailRow("Version", value: appVersion, icon: .hash)
            detailRow("Platform", value: platformName, icon: platformIcon)
            detailRow(
                "Catalog",
                value: "\(PlaygroundCatalog.componentNames.count) entries",
                icon: .blocks
            )
            detailRow("Data collection", value: "None", icon: .shieldCheck)
        }
    }

    private var localizationSection: some View {
        let copy = locale.copy
        let validation = releaseNoteWasValidated && releaseNote.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? LumenTextContent.verbatim(copy.validation)
            : nil

        return PlaygroundSection(
            "Runtime localization",
            description: "Switch application-owned English and Spanish copy while the controls remain mounted."
        ) {
            PlaygroundLanguageControl(selection: $locale)
            VStack(alignment: .leading, spacing: 2) {
                LumenText(.verbatim(copy.title), variant: .label)
                LumenText(.verbatim(copy.description), variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            LumenTextarea(
                .verbatim(copy.fieldLabel),
                text: $releaseNote,
                description: .verbatim(copy.fieldDescription),
                errorMessage: validation
            )
            LumenButton(.verbatim(copy.action)) {
                releaseNoteWasValidated = true
            }
            if releaseNoteWasValidated && validation == nil {
                LumenAlert(variant: .success) {
                    LumenText(.verbatim(copy.success), variant: .label, tone: .success)
                }
            }
        }
        .environment(\.locale, Locale(identifier: locale.rawValue))
    }

    private var resourcesSection: some View {
        PlaygroundSettingsSection(
            "Privacy and resources",
            description: "The playground requires no account and links directly to canonical project information."
        ) {
            LumenSettingsRow(
                "Private by default",
                description: "Example preferences stay in memory and no profile, notification, or release data leaves the device.",
                icon: .lockKeyhole
            ) {
                LumenBadge("No analytics", tone: .success)
            }
            resourceRow(
                "Apple documentation",
                detail: "Components, installation, and platform guidance",
                icon: .bookOpen,
                destination: PlaygroundLinks.documentation
            )
            resourceRow(
                "Privacy",
                detail: "Data handling and playground expectations",
                icon: .shieldCheck,
                destination: PlaygroundLinks.privacy
            )
            resourceRow(
                "Feedback & support",
                detail: "Ideas, questions, bug reports, and the public roadmap",
                icon: .lifeBuoy,
                destination: PlaygroundLinks.support
            )
            resourceRow(
                "Santiago Molina",
                detail: "Author and maintainer",
                icon: .globe,
                destination: PlaygroundLinks.author
            )
        }
    }

    private func preferenceRow(
        _ title: LocalizedStringKey,
        detail: String,
        icon: LumenIconName
    ) -> some View {
        LumenSettingsRow(title, description: "System preference", icon: icon) {
            LumenBadge(LocalizedStringKey(detail), tone: detail == "On" ? .accent : .neutral)
        }
    }

    private func detailRow(_ title: LocalizedStringKey, value: String, icon: LumenIconName) -> some View {
        LumenSettingsRow(title, icon: icon) {
            LumenText(.verbatim(value), variant: .caption, tone: .soft)
        }
    }

    /// Settings rows take a control rather than a destination, so each resource keeps a trailing
    /// external link whose accessible name repeats the row title.
    private func resourceRow(
        _ title: String,
        detail: LocalizedStringKey,
        icon: LumenIconName,
        destination: URL
    ) -> some View {
        LumenSettingsRow(LocalizedStringKey(title), description: detail, icon: icon) {
            LumenLink("Open", destination: destination, showsExternalIndicator: true)
                .font(theme.textStyles.label)
                .accessibilityLabel(Text(verbatim: "Open \(title)"))
        }
    }

    private var appVersion: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
            ?? "Development"
    }

    private var dynamicTypeDescription: String {
        String(describing: dynamicTypeSize).replacingOccurrences(of: "_", with: " ").capitalized
    }

    private var platformName: String {
        #if os(macOS)
        "macOS"
        #else
        UIDevice.current.userInterfaceIdiom == .pad ? "iPadOS" : "iOS"
        #endif
    }

    /// The running device class, so the platform row never pairs a phone with macOS.
    private var platformIcon: LumenIconName {
        #if os(macOS)
        .laptop
        #else
        UIDevice.current.userInterfaceIdiom == .pad ? .tablet : .smartphone
        #endif
    }
}

/// An open section header above one Lumen settings group, with an optional muted note below.
struct PlaygroundSettingsSection<Rows: View>: View {
    private let description: LocalizedStringKey
    private let footer: LocalizedStringKey?
    private let rows: Rows
    private let title: LocalizedStringKey

    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey,
        footer: LocalizedStringKey? = nil,
        @ViewBuilder rows: () -> Rows
    ) {
        self.title = title
        self.description = description
        self.footer = footer
        self.rows = rows()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundSectionHeader(title, description: description)
            LumenSettingsGroup { rows }
            if let footer {
                LumenText(footer, variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }
}

private struct PlaygroundNoteEditor: View {
    @Environment(\.colorScheme) private var scheme
    @Binding var note: String
    @Binding var preference: PlaygroundThemePreference

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenBadge(scheme == .light ? "Harbor Light" : "Harbor Dark", tone: .accent)
            LumenTextField("Note", text: $note)
            LumenSegmentedControl(
                "App appearance",
                selection: $preference,
                options: PlaygroundThemePreference.allCases.map { LumenSelectionOption($0.title, value: $0) }
            )
        }
    }
}
