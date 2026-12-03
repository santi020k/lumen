import LumenUI
import SwiftUI

enum PlaygroundRuntimeLocale: String, CaseIterable, Identifiable {
    case english = "en"
    case spanish = "es"

    var id: String { rawValue }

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

    private let rowIconWidth: CGFloat = 20
    /// Rows inset their divider to the text's leading edge, past the icon, as grouped platform lists do:
    /// the row's horizontal padding, the icon slot, and the row's icon-to-content spacing.
    private var rowDividerInset: CGFloat { LumenSpacing.lg + rowIconWidth + LumenSpacing.md }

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
                        LumenPicker("Appearance", selection: $themePreference, style: .segmented) {
                            ForEach(PlaygroundThemePreference.allCases) { preference in
                                Text(preference.title).tag(preference)
                            }
                        }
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
        PlaygroundSection(
            "Accessibility",
            description: "Your current device preferences.",
            padding: .none,
            footer: "VoiceOver, focus, Dynamic Type, contrast, and reduced motion remain platform-owned."
        ) {
            preferenceRow(
                "Reduce motion",
                detail: reduceMotion ? "On" : "Off",
                icon: .zapOff
            )
            rowDivider
            preferenceRow(
                "Differentiate without color",
                detail: differentiateWithoutColor ? "On" : "Off",
                icon: .contrast
            )
            rowDivider
            preferenceRow(
                "Dynamic Type",
                detail: dynamicTypeDescription,
                icon: .aLargeSmall
            )
        }
    }

    private var appSection: some View {
        PlaygroundSection(
            "App and platform",
            description: "Version, platform, and privacy details.",
            padding: .none,
            footer: "A local reference app. It works offline and needs no account."
        ) {
            detailRow("Version", value: appVersion, icon: .hash)
            rowDivider
            detailRow("Platform", value: platformName, icon: platformIcon)
            rowDivider
            detailRow(
                "Catalog",
                value: "\(PlaygroundCatalog.componentNames.count) entries",
                icon: .blocks
            )
            rowDivider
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
            LumenPicker("Language", selection: $locale, style: .segmented) {
                ForEach(PlaygroundRuntimeLocale.allCases) { option in
                    Text(verbatim: option.title).tag(option)
                }
            }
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
        PlaygroundSection(
            "Privacy and resources",
            description: "The playground requires no account and links directly to canonical project information.",
            padding: .none
        ) {
            LumenListRow {
                rowIcon(.lockKeyhole)
            } content: {
                VStack(alignment: .leading, spacing: 2) {
                    LumenText("Private by default", variant: .label)
                    LumenText(
                        "Example preferences stay in memory and no profile, notification, or release data leaves the device.",
                        variant: .caption,
                        tone: .muted
                    )
                    .fixedSize(horizontal: false, vertical: true)
                }
            } trailing: {
                LumenBadge("No analytics", tone: .success)
            }
            rowDivider
            resourceRow(
                "Apple documentation",
                detail: "Components, installation, and platform guidance",
                icon: .bookOpen,
                destination: PlaygroundLinks.documentation
            )
            rowDivider
            resourceRow(
                "Privacy",
                detail: "Data handling and playground expectations",
                icon: .shieldCheck,
                destination: PlaygroundLinks.privacy
            )
            rowDivider
            resourceRow(
                "Feedback & support",
                detail: "Ideas, questions, bug reports, and the public roadmap",
                icon: .lifeBuoy,
                destination: PlaygroundLinks.support
            )
            rowDivider
            resourceRow(
                "Santiago Molina",
                detail: "Author and maintainer",
                icon: .globe,
                destination: PlaygroundLinks.author
            )
        }
    }

    private var rowDivider: some View {
        LumenDivider()
            .padding(.leading, rowDividerInset)
    }

    private func rowIcon(_ icon: LumenIconName) -> some View {
        LumenIcon(name: icon, size: .sm, color: theme.colors.inkSoft)
            .frame(width: rowIconWidth)
    }

    private func preferenceRow(
        _ title: LocalizedStringKey,
        detail: String,
        icon: LumenIconName
    ) -> some View {
        LumenListRow {
            rowIcon(icon)
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenText(title, variant: .label)
                LumenText("System preference", variant: .caption, tone: .muted)
            }
        } trailing: {
            LumenBadge(LocalizedStringKey(detail), tone: detail == "On" ? .accent : .neutral)
        }
    }

    private func detailRow(_ title: LocalizedStringKey, value: String, icon: LumenIconName) -> some View {
        LumenListRow {
            rowIcon(icon)
        } content: {
            LumenText(title, variant: .label)
        } trailing: {
            LumenText(.verbatim(value), variant: .caption, tone: .soft)
        }
    }

    private func resourceRow(
        _ title: LocalizedStringKey,
        detail: LocalizedStringKey,
        icon: LumenIconName,
        destination: URL
    ) -> some View {
        LumenListRow {
            rowIcon(icon)
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenLink(title, destination: destination, showsExternalIndicator: true)
                    .font(theme.textStyles.label)
                LumenText(detail, variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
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


private struct PlaygroundNoteEditor: View {
    @Environment(\.colorScheme) private var scheme
    @Binding var note: String
    @Binding var preference: PlaygroundThemePreference

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenBadge(scheme == .light ? "Harbor Light" : "Harbor Dark", tone: .accent)
            LumenTextField("Note", text: $note)
            LumenPicker("App appearance", selection: $preference, style: .segmented) {
                ForEach(PlaygroundThemePreference.allCases) { Text($0.title).tag($0) }
            }
        }
    }
}
