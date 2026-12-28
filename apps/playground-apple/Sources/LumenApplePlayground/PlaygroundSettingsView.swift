// cspell:words Galería regresiones accesibilidad Previsualizar ancho estrecho texto cambios conexión pendientes sincronizar ediciones permanecen dispositivo hasta vuelva pierde cierras aplicación Reintentar sincronización Todos están sincronizados intento terminó ya guardadas dispositivos Simular Progreso revisión Pantallas revisadas lector pantalla Todavía faltan bienvenida revisar Controles cumplen área táctil mínima Traducciones hablantes nativos
import LumenIcons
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

extension PlaygroundRuntimeLocale {
    var galleryCopy: PlaygroundAccessibilityGalleryCopy {
        switch self {
        case .english:
            PlaygroundAccessibilityGalleryCopy(
                toggle: "Accessibility regression gallery",
                stressPreview: "Preview narrow width with accessibility text",
                pendingTitle: "Offline changes are waiting to sync",
                pendingDescription: "Edits stay on this device until the connection returns. "
                    + "Nothing is lost if you close the app.",
                retry: "Retry sync",
                syncedTitle: "All changes synced",
                syncedDescription: { "Sync attempt \($0) finished. Your edits are now saved on every device." },
                simulateOffline: "Simulate offline",
                statsLabel: "Accessibility review progress",
                screensLabel: "Screens reviewed with a screen reader",
                screensDetail: "Two onboarding screens still need a pass.",
                targetsLabel: "Controls meeting the minimum touch target",
                targetsValue: "96%",
                translationsLabel: "Translations awaiting review by native speakers"
            )
        case .spanish:
            PlaygroundAccessibilityGalleryCopy(
                toggle: "Galería de regresiones de accesibilidad",
                stressPreview: "Previsualizar ancho estrecho con texto de accesibilidad",
                pendingTitle: "Hay cambios sin conexión pendientes de sincronizar",
                pendingDescription: "Las ediciones permanecen en este dispositivo hasta que vuelva la conexión. "
                    + "No se pierde nada si cierras la aplicación.",
                retry: "Reintentar sincronización",
                syncedTitle: "Todos los cambios están sincronizados",
                syncedDescription: {
                    "El intento de sincronización \($0) terminó. Tus ediciones ya están guardadas en todos los dispositivos."
                },
                simulateOffline: "Simular sin conexión",
                statsLabel: "Progreso de la revisión de accesibilidad",
                screensLabel: "Pantallas revisadas con un lector de pantalla",
                screensDetail: "Todavía faltan dos pantallas de bienvenida por revisar.",
                targetsLabel: "Controles que cumplen el área táctil mínima",
                targetsValue: "96 %",
                translationsLabel: "Traducciones pendientes de revisión por hablantes nativos"
            )
        }
    }
}

struct PlaygroundAccessibilityGalleryCopy {
    let toggle: String
    let stressPreview: String
    let pendingTitle: String
    let pendingDescription: String
    let retry: String
    let syncedTitle: String
    let syncedDescription: (Int) -> String
    let simulateOffline: String
    let statsLabel: String
    let screensLabel: String
    let screensDetail: String
    let targetsLabel: String
    let targetsValue: String
    let translationsLabel: String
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
    @Environment(\.openURL) private var openURL
    @Binding var themePreference: LumenColorScheme
    @Binding var themePreset: PlaygroundThemePreset
    /// The app-wide language: the same control switches Home, the studios, and this example.
    @Binding var locale: PlaygroundRuntimeLocale
    @State private var releaseNote = ""
    @State private var releaseNoteWasValidated = false
    @FocusState private var noteFocused: Bool
    @State private var showNote = false
    @State private var note = ""
    @State private var followApp = false
    @State private var showsAccessibilityGallery = false
    @State private var galleryStressPreview = false
    @State private var gallerySyncAttempts = 0
    @State private var gallerySynced = false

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
                            options: LumenColorScheme.allCases.map { LumenSelectionOption($0.rawValue.capitalized, value: $0) },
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
        LumenSettingsSection(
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
        LumenSettingsSection(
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
            description: "Switch application-owned English and Spanish copy for Home, the studios, and this example while the controls remain mounted."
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
            LumenDivider()
            LumenToggle(isOn: $showsAccessibilityGallery) {
                Text(verbatim: locale.galleryCopy.toggle)
            }
            if showsAccessibilityGallery {
                accessibilityGallery
            }
        }
        .environment(\.locale, Locale(identifier: locale.rawValue))
    }

    /// An opt-in regression gallery: a persistent banner and long stat labels in the current
    /// language, with an optional narrow, accessibility-size text preview.
    private var accessibilityGallery: some View {
        let gallery = locale.galleryCopy
        return VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenToggle(isOn: $galleryStressPreview) {
                Text(verbatim: gallery.stressPreview)
            }
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                // Persistent: no dismiss control, only an action that changes the visible state.
                if gallerySynced {
                    LumenBanner(
                        LocalizedStringKey(gallery.syncedTitle),
                        description: LocalizedStringKey(gallery.syncedDescription(gallerySyncAttempts)),
                        variant: .success
                    ) {
                        LumenButton(intent: .secondary, action: { gallerySynced = false }) {
                            Text(verbatim: gallery.simulateOffline)
                        }
                    }
                } else {
                    LumenBanner(
                        LocalizedStringKey(gallery.pendingTitle),
                        description: LocalizedStringKey(gallery.pendingDescription),
                        variant: .warning
                    ) {
                        LumenButton(intent: .secondary, action: {
                            gallerySyncAttempts += 1
                            gallerySynced = true
                        }) {
                            Text(verbatim: gallery.retry)
                        }
                    }
                }
                LumenStatGroup(gallery.statsLabel) {
                    LumenStat(
                        LocalizedStringKey(gallery.screensLabel),
                        value: "18/20",
                        detail: LocalizedStringKey(gallery.screensDetail),
                        density: .compact
                    )
                    LumenStat(LocalizedStringKey(gallery.targetsLabel), value: gallery.targetsValue,
                              density: .compact, tone: .success)
                    LumenStat(LocalizedStringKey(gallery.translationsLabel), value: "3",
                              density: .compact, tone: .warning)
                }
            }
            .frame(maxWidth: galleryStressPreview ? 320 : .infinity, alignment: .leading)
            .dynamicTypeSize(galleryStressPreview ? .accessibility3 : dynamicTypeSize)
        }
    }

    private var resourcesSection: some View {
        LumenSettingsSection(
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

    /// Each resource is a navigation row that opens its page in the browser.
    private func resourceRow(
        _ title: String,
        detail: LocalizedStringKey,
        icon: LumenIconName,
        destination: URL
    ) -> some View {
        LumenSettingsRow(LocalizedStringKey(title), description: detail, icon: icon,
                         action: { openURL(destination) })
            .accessibilityHint("Opens in your browser")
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
    @Binding var preference: LumenColorScheme

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenBadge(scheme == .light ? "Harbor Light" : "Harbor Dark", tone: .accent)
            LumenTextField("Note", text: $note)
            LumenSegmentedControl(
                "App appearance",
                selection: $preference,
                options: LumenColorScheme.allCases.map { LumenSelectionOption($0.rawValue.capitalized, value: $0) }
            )
        }
    }
}
