// cspell:words Explorar Flujos reales hechos componentes puedes explorar aquí Patrón
import Foundation
import LumenIcons
import LumenUI
import SwiftUI

/// Product patterns in the shared playground order. Home links to each one directly.
enum PlaygroundExamplePattern: String, CaseIterable, Identifiable {
    case release
    case health
    case profile
    case workspace
    case motion

    var id: String { rawValue }
    var title: String { rawValue.capitalized }

    /// The pattern icon shared with the Compose and React Native playgrounds.
    var icon: LumenIconName {
        switch self {
        case .release: .badgeCheck
        case .health: .chartLine
        case .profile: .circleUser
        case .workspace: .layoutDashboard
        case .motion: .sparkles
        }
    }

    var summary: LocalizedStringKey {
        switch self {
        case .release:
            "Prepare a release, save a draft, and request a review."
        case .health:
            "Explore charts and try loading, empty, and error states."
        case .profile:
            "Edit your profile and save your preferences."
        case .workspace:
            "Find a record, make a change, and review its activity."
        case .motion:
            "Expand a card, save a change, and open a sheet."
        }
    }
}

private enum ReferenceState: String, CaseIterable, Identifiable {
    case loading
    case empty
    case error
    case success

    var id: String { rawValue }
    var title: String { rawValue.capitalized }
}

struct PlaygroundExamplesView: View {
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    #if os(macOS)
    @Environment(\.openWindow) private var openWindow
    #endif
    @Binding var pattern: PlaygroundExamplePattern
    @State private var accessibilityReviewed = true
    @State private var email = "release@lumen.dev"
    @State private var healthState: ReferenceState = .success
    @State private var notificationsEnabled = true
    @State private var profileDensity = "Comfortable"
    @State private var profileName = "Lumen Contributor"
    @State private var profileStep = 1
    @State private var releaseDate = Date().addingTimeInterval(86_400)
    @State private var releaseNotice: String?
    @State private var showResetConfirmation = false
    @State private var syncState: ReferenceState = .success

    var body: some View {
        if pattern == .workspace {
            PlaygroundWorkspaceView(onBack: { pattern = .release })
        } else {
            PlaygroundPage(
                LocalizedStringKey(locale.text("Explore", "Explorar")),
                subtitle: LocalizedStringKey(locale.text(
                    "Real flows built from the components you can explore here.",
                    "Flujos reales hechos con los componentes que puedes explorar aquí."
                ))
            ) {
                #if os(macOS)
                LumenButton("Open Desktop Recipes", intent: .secondary) {
                    openWindow(id: PlaygroundDesktopRecipe.windowID)
                }
                #endif
                patternGallery
            }
        }
    }

    /// Wide layouts keep the tab strip. Compact widths show every pattern as a wrapping chip with
    /// its position, so no tab hides past the screen edge.
    @ViewBuilder
    private var patternGallery: some View {
        if horizontalSizeClass == .compact {
            VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(locale.text(
                        "Pattern \(patternIndex) of \(PlaygroundExamplePattern.allCases.count)",
                        "Patrón \(patternIndex) de \(PlaygroundExamplePattern.allCases.count)"
                    )), variant: .caption, tone: .soft)
                    FlowLayout {
                        ForEach(PlaygroundExamplePattern.allCases) { item in
                            LumenChip(
                                LocalizedStringKey(item.title),
                                selected: pattern == item,
                                onPress: { pattern = item }
                            )
                        }
                    }
                }
                .accessibilityElement(children: .contain)
                .accessibilityLabel("Pattern gallery")
                patternSummary(pattern)
                patternContent(pattern)
            }
        } else {
            LumenTabs(
                "Pattern gallery",
                selection: $pattern,
                options: PlaygroundExamplePattern.allCases.map { item in
                    LumenSelectionOption(item.title, value: item)
                }
            ) { selection in
                VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                    patternSummary(selection)
                    patternContent(selection)
                }
                .padding(.top, LumenSpacing.lg)
            }
        }
    }

    private var patternIndex: Int {
        (PlaygroundExamplePattern.allCases.firstIndex(of: pattern) ?? 0) + 1
    }

    /// One open line introduces the selected pattern; the sections below carry the containers.
    private func patternSummary(_ selection: PlaygroundExamplePattern) -> some View {
        LumenText(selection.summary, tone: .soft)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: 640, alignment: .leading)
    }

    @ViewBuilder
    private func patternContent(_ selection: PlaygroundExamplePattern) -> some View {
        switch selection {
        case .release:
            releasePattern
        case .health:
            healthPattern
        case .profile:
            profilePattern
        case .workspace:
            EmptyView()
        case .motion:
            PlaygroundMotionExample()
        }
    }

    private var releasePattern: some View {
        AdaptiveColumns {
            PlaygroundSection(
                "Prepare a release",
                description: "Check the details before requesting review."
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenTextField(
                        "Release contact",
                        text: $email,
                        error: email.isEmpty,
                        errorMessage: email.isEmpty ? "Enter a release contact before requesting review." : nil
                    )
                    LumenDateField(
                        "Target date",
                        selection: $releaseDate,
                        description: "Choose when the reviewed package should become available."
                    )
                    LumenCheckbox(
                        "Accessibility review complete",
                        isChecked: $accessibilityReviewed,
                        description: "VoiceOver, Dynamic Type, contrast, and keyboard evidence are attached."
                    )
                    LumenProgress(value: releaseProgress, label: "Release readiness")
                    LumenAlert(variant: releaseReady ? .success : .warning) {
                        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                            LumenText(
                                releaseReady ? "Ready for final review" : "Release needs attention",
                                variant: .label,
                                tone: releaseReady ? .success : .warning
                            )
                            LumenText(
                                releaseReady
                                    ? "Required contact and accessibility evidence are present."
                                    : "Resolve the validation message and complete accessibility review.",
                                tone: .soft
                            )
                        }
                    }
                    FlowLayout {
                        LumenButton("Request review", disabled: !releaseReady) {
                            releaseNotice = "Review requested successfully"
                        }
                        LumenButton("Save draft", intent: .secondary) {
                            releaseNotice = "Draft saved locally"
                        }
                    }
                    if let releaseNotice {
                        LumenToast(
                            LocalizedStringKey(releaseNotice),
                            description: "The example state changed without contacting an external service.",
                            variant: .success,
                            onDismiss: { self.releaseNotice = nil }
                        )
                    }
                }
            }
        } secondary: {
            stateLab(
                title: "Component sync",
                description: "Inspect explicit loading, empty, error, and success outcomes.",
                state: $syncState
            )
        }
    }

    /// Catalog health first, then the refresh states it can fall into. Every number comes from the
    /// live catalog, so new categories and components appear without editing this screen.
    private var healthPattern: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
            PlaygroundHealthDashboard()
            stateLab(
                title: "Health refresh",
                description: "Recovery controls visibly update the current dashboard state.",
                state: $healthState
            )
        }
    }

    private var profilePattern: some View {
        AdaptiveColumns {
            PlaygroundSection(
                "Contributor onboarding",
                description: "Profile details, validation, preferences, and progress form one recoverable flow."
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    HStack {
                        LumenBadge("Step \(profileStep) of 2", tone: .accent)
                        Spacer()
                        LumenText(profileStep == 1 ? "Profile" : "Preferences", variant: .caption, tone: .muted)
                    }
                    LumenProgress(value: Double(profileStep * 50), label: "Onboarding progress", segments: 2)
                    if profileStep == 1 {
                        LumenTextField(
                            "Display name",
                            text: $profileName,
                            error: profileName.isEmpty,
                            errorMessage: profileName.isEmpty ? "Enter a display name to continue." : nil
                        )
                        LumenTextField("Contact email", text: $email)
                        LumenButton("Continue", disabled: profileName.isEmpty) { profileStep = 2 }
                    } else {
                        LumenSettingsRow(
                            "Review notifications",
                            description: "Example preference stored only for this session.",
                            icon: .bell
                        ) {
                            LumenToggle(isOn: $notificationsEnabled) { Text("Review notifications") }
                                .labelsHidden()
                        }
                        LumenSegmentedControl("Control density", selection: $profileDensity, options: [
                            LumenSelectionOption("Compact", value: "Compact"),
                            LumenSelectionOption("Comfortable", value: "Comfortable")
                        ])
                        FlowLayout {
                            LumenButton("Save profile") {
                                releaseNotice = "Contributor profile saved"
                            }
                            LumenButton("Back", intent: .secondary) { profileStep = 1 }
                        }
                    }
                    if let releaseNotice, pattern == .profile {
                        LumenToast(
                            LocalizedStringKey(releaseNotice),
                            description: "Profile and preference state is now represented in the example.",
                            variant: .success,
                            onDismiss: { self.releaseNotice = nil }
                        )
                    }
                }
            }
        } secondary: {
            PlaygroundSection(
                "Profile summary",
                description: "Identity and preference state remains understandable at a glance."
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenCard(variant: .muted) {
                        LumenListRow {
                            LumenAvatar(fallback: profileInitials, size: .lg, label: "Contributor profile")
                        } content: {
                            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                                LumenText(
                                    LocalizedStringKey(profileName.isEmpty ? "Name required" : profileName),
                                    variant: .label,
                                    tone: profileName.isEmpty ? .danger : .default
                                )
                                LumenText("\(profileDensity) density", variant: .caption, tone: .muted)
                            }
                        } trailing: {
                            LumenBadge(notificationsEnabled ? "Notified" : "Quiet", tone: notificationsEnabled ? .accent : .neutral)
                        }
                    }
                    LumenButton("Reset profile example", intent: .danger) {
                        showResetConfirmation = true
                    }
                    .lumenAlertDialog(
                        isPresented: $showResetConfirmation,
                        title: "Reset profile example?",
                        description: "This clears only the temporary profile choices in the playground.",
                        confirmLabel: "Reset",
                        confirmRole: .destructive,
                        onConfirm: {
                            profileName = ""
                            notificationsEnabled = false
                            profileStep = 1
                            releaseNotice = nil
                        }
                    )
                }
            }
        }
    }

    private func stateLab(
        title: LocalizedStringKey,
        description: LocalizedStringKey,
        state: Binding<ReferenceState>
    ) -> some View {
        PlaygroundSection(title, description: description) {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                stateContent(state)
                PlaygroundDemoControls(initiallyExpanded: true) {
                    LumenSegmentedControl(
                        "Reference state",
                        selection: state,
                        options: ReferenceState.allCases.map { item in
                            LumenSelectionOption(item.title, value: item)
                        }
                    )
                }
            }
        }
    }

    @ViewBuilder
    private func stateContent(_ state: Binding<ReferenceState>) -> some View {
        switch state.wrappedValue {
        case .loading:
            LumenCard(variant: .muted) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    HStack {
                        LumenSpinner("Refreshing reference data")
                        Spacer()
                        LumenBadge("Loading", tone: .accent)
                    }
                    LumenSkeleton(height: 18, label: "Loading reference details")
                    LumenSkeleton(width: 180, height: 14)
                    LumenButton("Refresh already running", disabled: true) {}
                    LumenButton("Finish refresh", intent: .secondary) { state.wrappedValue = .success }
                }
            }
        case .empty:
            LumenEmptyState(
                "Nothing needs attention",
                icon: .inbox,
                description: "The current reference queue has no pending items."
            ) {
                LumenButton("Create sample item", intent: .secondary) { state.wrappedValue = .success }
            }
            .frame(minHeight: 220)
        case .error:
            LumenBanner(
                "Refresh could not finish",
                description: "Existing local data remains safe. Retry to restore the successful state.",
                icon: .triangleExclamationPoint,
                variant: .destructive
            ) {
                LumenButton("Retry", intent: .secondary) { state.wrappedValue = .loading }
            }
        case .success:
            LumenCard(variant: .success) {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenListRow {
                        // Decorative: the title and the Success badge already state the outcome.
                        LumenIcon(name: .circleCheck, color: theme.colors.success)
                    } content: {
                        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                            LumenText("Reference is current", variant: .label, tone: .success)
                            LumenText("All local example data is ready to inspect.", variant: .caption, tone: .muted)
                        }
                    } trailing: {
                        LumenBadge("Success", tone: .success)
                    }
                    LumenButton("Simulate failure", intent: .secondary) { state.wrappedValue = .error }
                }
            }
        }
    }

    private var releaseReady: Bool {
        !email.isEmpty && accessibilityReviewed
    }

    private var releaseProgress: Double {
        (email.isEmpty ? 25 : 50) + (accessibilityReviewed ? 50 : 0)
    }

    private var profileInitials: String {
        let words = profileName.split(separator: " ").prefix(2)
        let initials = words.compactMap(\.first).map(String.init).joined()
        return initials.isEmpty ? "?" : initials.uppercased()
    }
}

#if os(macOS)
struct PlaygroundDesktopRecipe: View {
    static let windowID = "desktop-recipes"

    @Binding var showsMenuBarExtra: Bool
    @State private var query = ""
    @State private var selection = Destination.overview
    @State private var activityLimit: String? = "3"
    // "View all activity" shows the full history once without changing the saved limit.
    @State private var showsAllActivity = false

    private enum Destination: CaseIterable, Hashable {
        case overview, activity, templates, preferences

        var title: String {
            switch self {
            case .overview: "Overview"
            case .activity: "Activity"
            case .templates: "Templates"
            case .preferences: "Preferences"
            }
        }

        var icon: LumenIconName {
            switch self {
            case .overview: .layoutDashboard
            case .activity: .list
            case .templates: .layoutTemplate
            case .preferences: .settings
            }
        }
    }

    var body: some View {
        NavigationSplitView {
            sidebar.navigationSplitViewColumnWidth(min: 220, ideal: 245, max: 295)
        } detail: {
            PlaygroundScrollPage {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    PlaygroundDisplayTitle(verbatim: selection.title)
                    switch selection {
                    case .overview:
                        overview
                    case .activity:
                        let events = PlaygroundRecipeActivity.sampleEvents
                        let limit = showsAllActivity ? nil : Int(activityLimit ?? "")
                        PlaygroundRecipeActivity(events: Array(events.prefix(limit ?? events.count)))
                    case .templates:
                        PlaygroundTemplateGridRecipe()
                    case .preferences:
                        LumenSettingsGroup {
                            PlaygroundActivityChoiceRecipe(selection: $activityLimit)
                            LumenSettingsRow("Menu-bar demo", description: "Show recent activity in the macOS menu bar.") {
                                LumenToggle("Show in menu bar", isOn: $showsMenuBarExtra)
                            }
                        }
                    }
                }
            }
        }
        .navigationSplitViewStyle(.balanced)
        .frame(minWidth: 470, minHeight: 360)
        .onChange(of: selection) { destination in
            if destination != .activity { showsAllActivity = false }
        }
    }

    private var overview: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenStat("Recent events", value: String(PlaygroundRecipeActivity.sampleEvents.count), icon: .activity)
            LumenCard {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenSectionHeader("Latest activity") {
                        LumenButton("View all activity", intent: .quiet, size: .sm) {
                            showsAllActivity = true
                            selection = .activity
                        }
                    }
                    PlaygroundRecipeActivity(events: Array(PlaygroundRecipeActivity.sampleEvents.prefix(3)))
                }
            }
        }
    }

    private var sidebar: some View {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        let matches = Destination.allCases.filter { term.isEmpty || $0.title.localizedStandardContains(term) }
        let workspace = matches.filter { $0 != .preferences }

        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: LumenSpacing.sm) {
                PlaygroundAppMark(size: 28)
                LumenText("Lumen Studio", variant: .title)
            }
            .padding(LumenSpacing.md)

            LumenSearchField("Filter destinations", text: $query)
                .padding(.horizontal, LumenSpacing.md)

            ScrollView {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    if matches.isEmpty {
                        LumenText("No matching destinations", variant: .caption, tone: .muted)
                            .padding(LumenSpacing.sm)
                    }
                    if !workspace.isEmpty {
                        LumenSectionHeader("Workspace") { EmptyView() }
                        ForEach(workspace, id: \.self) { destination in
                            navigationRow(destination)
                        }
                    }
                    if matches.contains(.preferences) {
                        LumenSectionHeader("Settings") { EmptyView() }
                        navigationRow(.preferences)
                    }
                }
                .padding(LumenSpacing.md)
            }

            LumenDivider()
            LumenStatusBar("Workspace ready", tone: .success) { EmptyView() }
                .padding(LumenSpacing.md)
        }
    }

    private func navigationRow(_ destination: Destination) -> some View {
        LumenListRow(isSelected: selection == destination, action: { selection = destination }) {
            LumenIcon(name: destination.icon, size: .sm)
        } content: {
            LumenText(.verbatim(destination.title), variant: .label)
        } trailing: {
            EmptyView()
        }
    }
}

private struct PlaygroundActivityChoiceRecipe: View {
    @Binding var selection: String?
    @State private var showsChoices = false
    @State private var showsHelp = false
    @FocusState private var choiceTriggerFocused: Bool

    private let options = [
        LumenListBoxOption("Latest 3", value: "3", description: "Scan the newest updates."),
        LumenListBoxOption("Latest 5", value: "5", description: "Include the two preceding updates."),
        LumenListBoxOption("All events", value: "all", description: "See the complete sample history.")
    ]

    var body: some View {
        let current = options.first { $0.value == selection }?.label ?? "All events"
        LumenSettingsRow("Activity history", description: "Choose how much history appears in the Activity view.") {
            HStack(spacing: LumenSpacing.xs) {
                LumenTooltip("About activity history", icon: .info,
                             text: "This preference changes how many events appear in the desktop Activity view.",
                             isPresented: $showsHelp)
                LumenButton(intent: .secondary, size: .sm, action: { showsChoices = true }) {
                    HStack(spacing: LumenSpacing.xs) {
                        LumenText(.verbatim(current))
                        LumenIcon(name: .chevronsUpDown, size: .sm)
                    }
                }
                .accessibilityLabel("Activity history, \(current)")
                .focused($choiceTriggerFocused)
                .lumenPopover(isPresented: $showsChoices) {
                    LumenSectionHeader("Activity history") { EmptyView() }
                    LumenListBox("Activity history", selection: $selection, options: options, showsLabel: false,
                                 autoFocus: true)
                    LumenButton("Done", intent: .secondary) { showsChoices = false }
                }
                .onChange(of: showsChoices) { open in
                    if !open { choiceTriggerFocused = true }
                }
            }
        }
    }
}

private struct PlaygroundTemplateGridRecipe: View {
    private struct Template: Identifiable {
        let name: String
        let category: String
        let icon: LumenIconName
        var id: String { name }
    }

    @State private var query = ""
    @State private var selectedTemplate: String?
    private let templates = [
        Template(name: "Release checklist", category: "Planning", icon: .clipboardList),
        Template(name: "Project board", category: "Planning", icon: .kanban),
        Template(name: "Status dashboard", category: "Reports", icon: .layoutDashboard),
        Template(name: "Weekly review", category: "Reports", icon: .chartNoAxesCombined),
        Template(name: "Meeting notes", category: "Writing", icon: .notebookText),
        Template(name: "Team update", category: "Writing", icon: .newspaper)
    ]

    var body: some View {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        let matches = templates.filter {
            term.isEmpty || $0.name.localizedStandardContains(term) || $0.category.localizedStandardContains(term)
        }

        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenSearchField("Search templates", text: $query)
            if matches.isEmpty {
                LumenEmptyState("No matching templates", icon: .search, description: "Try a name or category.") {
                    LumenButton("Clear search", intent: .secondary) { query = "" }
                }
            } else {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 144), spacing: LumenSpacing.md)],
                          alignment: .leading, spacing: LumenSpacing.md) {
                    ForEach(matches) { template in
                        tile(template)
                    }
                }
            }
            if let selectedTemplate {
                LumenStatusBar("Selected template: \(selectedTemplate)", tone: .neutral) { EmptyView() }
            }
        }
    }

    private func tile(_ template: Template) -> some View {
        let selected = template.id == selectedTemplate
        return LumenCard(variant: selected ? .accent : .default, padding: .md,
                         action: { selectedTemplate = template.id }) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                HStack {
                    LumenSurface(tone: .muted, padding: .sm, radius: .md) {
                        LumenIcon(name: template.icon, size: .lg)
                    }
                    Spacer(minLength: 0)
                    if selected {
                        LumenIcon(name: .circleCheck, size: .sm)
                    }
                }
                LumenText(.verbatim(template.name), variant: .label)
                LumenText(.verbatim(template.category), variant: .caption, tone: .muted)
            }
        }
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

struct PlaygroundMenuBarRecipe: View {
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        VStack(spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenSectionHeader("Recent activity") { EmptyView() }
                    PlaygroundRecipeActivity()
                }
                .padding(LumenSpacing.md)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            LumenDivider()
            LumenButton("Open Desktop Recipes", intent: .secondary) {
                openWindow(id: PlaygroundDesktopRecipe.windowID)
            }
            .padding(LumenSpacing.md)
            .fixedSize(horizontal: false, vertical: true)
        }
        .frame(width: 340, height: 320)
    }
}

private struct PlaygroundRecipeActivity: View {
    static let sampleEvents = [
        "Workspace synced", "Review completed", "New draft saved",
        "Preferences updated", "Report exported", "Archive updated"
    ]
    var events = PlaygroundRecipeActivity.sampleEvents

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            ForEach(events, id: \.self) { event in
                LumenListRow {
                    LumenIcon(name: .check, size: .sm)
                } content: {
                    LumenText(.verbatim(event))
                } trailing: {
                    EmptyView()
                }
            }
        }
    }
}
#endif

private struct PlaygroundMotionExample: View {
    @Environment(\.accessibilityReduceMotion) private var systemReducedMotion
    @State private var reduceDemo = false
    @State private var expanded = false
    @State private var saving = false
    @State private var saved = false
    @State private var sheet = false

    private var reduced: Bool { systemReducedMotion || reduceDemo }
    private var animation: Animation? {
        reduced ? nil : .timingCurve(0.22, 1, 0.36, 1, duration: LumenMotion.standardDuration)
    }

    var body: some View {
        PlaygroundSection(
            "Motion playground",
            description: "Brief, optional transitions. This save is simulated; no data is sent."
        ) {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenToggle("Reduce demo effects", isOn: $reduceDemo)
                LumenText(reduced ? "Demo effects are immediate." : "Demo effects follow the system preference.")
                LumenDisclosure("Expandable details", isExpanded: $expanded) {
                    LumenText("Content stays readable while its surrounding layout changes.")
                }
                .animation(animation, value: expanded)
                if saving { LumenSpinner("Saving demonstration") }
                if !saved { LumenText(saving ? "Saving demonstration…" : "Ready to preview.") }
                if saved {
                    LumenStatusBar("Demonstration saved.", tone: .success) { EmptyView() }
                        .transition(.opacity)
                }
                FlowLayout {
                    LumenButton("Simulate save", disabled: saving) { saved = false; saving = true }
                    LumenButton("Open sheet", intent: .secondary) { sheet = true }
                }
                LumenText("Native sheet motion follows the operating system.", tone: .muted)
            }
            .animation(animation, value: saved)
            .transaction { transaction in
                if reduced { transaction.animation = nil; transaction.disablesAnimations = true }
            }
        }
        .task(id: saving) {
            guard saving else { return }
            do { try await Task.sleep(nanoseconds: 700_000_000) }
            catch { return }
            guard !Task.isCancelled else { return }
            saving = false
            saved = true
        }
        .lumenSheet(isPresented: $sheet, title: "Native sheet motion", actions: {
            LumenButton("Close sheet") { sheet = false }
        }) {
            LumenText("Open, close, and reopen. The application owns state; the platform owns presentation.")
        }
    }
}
