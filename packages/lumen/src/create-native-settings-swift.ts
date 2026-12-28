import {
  lumenSettingsDigestOptions as digestOptions,
  lumenSettingsLiteral as literal,
  lumenSettingsMessages as messages,
  lumenSettingsPreferenceFixture as preferences,
  lumenSettingsProfileFixture as profile,
  lumenSettingsRules as rules
} from './create-native-settings-shared.js'
import type { LumenRegistryFile } from './registry-types.js'

const profileSource = `import Foundation

/// The profile the settings form edits. The first launch opens the local fixture.
public struct Profile: Codable, Equatable, Sendable {
    public var displayName: String
    public var email: String
    public var bio: String

    public init(displayName: String, email: String, bio: String) {
        self.displayName = displayName
        self.email = email
        self.bio = bio
    }

    public static let fixture = Profile(
        displayName: ${literal(profile.displayName)},
        email: ${literal(profile.email)},
        bio: ${literal(profile.bio)}
    )

    /// The saved form: surrounding spaces removed.
    var trimmed: Profile {
        Profile(
            displayName: displayName.trimmingCharacters(in: .whitespacesAndNewlines),
            email: email.trimmingCharacters(in: .whitespacesAndNewlines),
            bio: bio.trimmingCharacters(in: .whitespacesAndNewlines)
        )
    }
}

public enum ProfileField: String, CaseIterable, Sendable {
    case displayName
    case email
    case bio
}

public enum ProfileRules {
    public static let displayNameMin = ${rules.displayNameMin}
    public static let displayNameMax = ${rules.displayNameMax}
    public static let bioMax = ${rules.bioMax}
}

public enum Digest: String, CaseIterable, Sendable {
${digestOptions.map(option => `    case ${option.value}`).join('\n')}

    var title: String {
        switch self {
${digestOptions.map(option => `        case .${option.value}: ${literal(option.label)}`).join('\n')}
        }
    }
}

/// Preference keys and their first-launch values, stored with \`@AppStorage\`.
enum SettingsKeys {
    static let productUpdates = "lumen.settings.productUpdates"
    static let securityAlerts = "lumen.settings.securityAlerts"
    static let digest = "lumen.settings.digest"
    static let shareUsage = "lumen.settings.shareUsage"
    static let simulateOffline = "lumen.settings.simulateOffline"
}

enum SettingsDefaults {
    static let productUpdates = ${preferences.productUpdates}
    static let securityAlerts = ${preferences.securityAlerts}
    static let digest = Digest.${preferences.digest}
    static let shareUsage = ${preferences.shareUsage}
    static let simulateOffline = ${preferences.simulateOffline}
}

/// Returns one message for each invalid field.
public func validateProfile(_ profile: Profile) -> [ProfileField: String] {
    var errors: [ProfileField: String] = [:]
    let displayName = profile.displayName.trimmingCharacters(in: .whitespacesAndNewlines)
    let email = profile.email.trimmingCharacters(in: .whitespacesAndNewlines)

    if displayName.isEmpty {
        errors[.displayName] = ${literal(messages.displayNameMissing)}
    } else if displayName.count < ProfileRules.displayNameMin {
        errors[.displayName] = ${literal(messages.displayNameShort)}
    } else if displayName.count > ProfileRules.displayNameMax {
        errors[.displayName] = ${literal(messages.displayNameLong)}
    }

    if email.isEmpty {
        errors[.email] = ${literal(messages.emailMissing)}
    } else if !isEmailAddress(email) {
        errors[.email] = ${literal(messages.emailInvalid)}
    }

    if profile.bio.count > ProfileRules.bioMax {
        errors[.bio] = ${literal(messages.bioLong)}
    }

    return errors
}

/// A linear check without a regular expression: one "@", no spaces, and a dot inside the domain.
func isEmailAddress(_ value: String) -> Bool {
    guard !value.contains(" "), let at = value.firstIndex(of: "@"), at != value.startIndex,
          value.lastIndex(of: "@") == at else { return false }
    let domain = value[value.index(after: at)...]
    guard let dot = domain.lastIndex(of: "."), dot != domain.startIndex else { return false }
    return domain.index(after: dot) != domain.endIndex
}

struct ProfileSaveError: LocalizedError {
    var errorDescription: String? { ${literal(messages.offline)} }
}

/// Saves the profile to \`UserDefaults\` after a short delay, so the pending and failure states are
/// visible. Replace it with your API; the form only needs \`load()\` and \`save(_:offline:)\`.
@MainActor
final class ProfileStore {
    private let defaults: UserDefaults
    private let key = "lumen.settings.profile"

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    func load() -> Profile {
        guard let data = defaults.data(forKey: key),
              let profile = try? JSONDecoder().decode(Profile.self, from: data) else { return .fixture }
        return profile
    }

    func save(_ profile: Profile, offline: Bool) async throws -> Profile {
        try await Task.sleep(for: .milliseconds(${rules.saveDelayMs}))
        if offline { throw ProfileSaveError() }
        let next = profile.trimmed
        defaults.set(try JSONEncoder().encode(next), forKey: key)
        return next
    }
}
`

const profileFormSource = `import SwiftUI
import LumenUI

@MainActor
final class ProfileFormModel: ObservableObject {
    enum SaveState: Equatable {
        case idle
        case saving
        case saved
        case failed(String)
    }

    @Published private(set) var draft: Profile
    @Published private(set) var saved: Profile
    @Published private(set) var errors: [ProfileField: String] = [:]
    @Published private(set) var state: SaveState = .idle
    private var submitted = false
    private let store: ProfileStore

    init(store: ProfileStore) {
        let profile = store.load()
        self.store = store
        draft = profile
        saved = profile
    }

    var isDirty: Bool { draft != saved }
    var isSaving: Bool { state == .saving }
    var hasFailed: Bool {
        if case .failed = state { return true }
        return false
    }

    var status: String {
        switch state {
        case .saving: ${literal(messages.saving)}
        case .saved: ${literal(messages.saved)}
        default: isDirty ? ${literal(messages.unsaved)} : ""
        }
    }

    var summary: LumenFormErrors {
        LumenFormErrors(fields: ProfileField.allCases.compactMap { field in
            errors[field].map { LumenFieldError(name: field.rawValue, message: $0) }
        })
    }

    func binding(_ field: WritableKeyPath<Profile, String>) -> Binding<String> {
        Binding(
            get: { self.draft[keyPath: field] },
            set: { value in
                self.draft[keyPath: field] = value
                // After the first submit, errors follow each edit so a fixed field clears at once.
                if self.submitted { self.errors = validateProfile(self.draft) }
                if self.state == .saved { self.state = .idle }
            }
        )
    }

    func submit(offline: Bool) async {
        guard !isSaving else { return }
        submitted = true
        errors = validateProfile(draft)
        guard errors.isEmpty else { return }
        // Set before the first suspension, so a second press finds the save already running.
        state = .saving
        let pending = draft
        do {
            let next = try await store.save(pending, offline: offline)
            saved = next
            if draft == pending {
                draft = next
                state = .saved
            } else {
                // An edit arrived during the save: it stays as the dirty draft for the next save.
                state = .idle
            }
        } catch {
            // The draft stays as typed, so trying again sends the same edits.
            state = .failed(error.localizedDescription)
        }
    }

    func discard() {
        draft = saved
        errors = [:]
        submitted = false
        state = .idle
    }

    struct DraftRestoration: Codable, Equatable {
        var saved: Profile
        var draft: Profile
        var submitted: Bool
    }

    /// Only unsaved edits, and the profile they started from, go into scene storage.
    var restoration: DraftRestoration? {
        guard isDirty else { return nil }
        let fields = [saved.displayName, saved.email, saved.bio, draft.displayName, draft.email, draft.bio]
        guard fields.reduce(0, { $0 + $1.utf16.count }) <= 4_000 else { return nil }
        return DraftRestoration(saved: saved, draft: draft, submitted: submitted)
    }

    /// Restores edits after the system ends the scene. A profile saved since then wins over the older
    /// draft, and the form stays idle, so an interrupted save waits for an explicit retry.
    func restore(from data: Data?) {
        guard let data, !isDirty, !isSaving,
              let value = try? JSONDecoder().decode(DraftRestoration.self, from: data),
              value.saved == saved else { return }
        submitted = value.submitted
        draft = value.draft
        if submitted { errors = validateProfile(draft) }
    }
}

struct ProfileFormView: View {
    @ObservedObject var model: ProfileFormModel
    @AppStorage(SettingsKeys.simulateOffline) private var simulateOffline = SettingsDefaults.simulateOffline
    @FocusState private var focus: ProfileField?

    var body: some View {
        LumenScreen {
            LumenErrorSummary(errors: model.summary) { error in
                focus = ProfileField(rawValue: error.name)
            }

            if case let .failed(message) = model.state {
                LumenAlert(variant: .destructive) {
                    VStack(alignment: .leading, spacing: 4) {
                        LumenText(${literal(messages.saveFailedTitle)}, variant: .label)
                        LumenText(.verbatim(message), tone: .soft)
                    }
                }
            }

            VStack(alignment: .leading, spacing: 0) {
                LumenFormSection("Public profile", description: "People you work with see these details.") {
                    field(.displayName, title: "Display name", text: model.binding(\\.displayName), next: .email)
                        #if os(iOS)
                        .textContentType(.name)
                        #endif
                    field(.email, title: "Email", text: model.binding(\\.email), next: .bio)
                        #if os(iOS)
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        #endif
                        .autocorrectionDisabled()
                }

                LumenFormSection("About you", showsDivider: false) {
                    LumenFieldGroup(
                        .localizedKey("Bio"),
                        description: .verbatim("\\(model.draft.bio.count) of \\(ProfileRules.bioMax) characters"),
                        errorMessage: model.errors[.bio].map { .verbatim($0) }
                    ) {
                        LumenTextField(.localizedKey("Bio"), text: model.binding(\\.bio), error: model.errors[.bio] != nil)
                            .focused($focus, equals: .bio)
                    }
                }
            }
            .disabled(model.isSaving)

            LumenFormActions(status: model.status) {
                LumenButton("Discard", intent: .secondary, disabled: !model.isDirty || model.isSaving) {
                    model.discard()
                }
                if model.hasFailed {
                    LumenButton("Try again", loading: model.isSaving) { save() }
                } else {
                    LumenButton("Save profile", loading: model.isSaving, disabled: !model.isDirty) { save() }
                }
            }
        }
    }

    private func field(
        _ field: ProfileField,
        title: LocalizedStringKey,
        text: Binding<String>,
        next: ProfileField
    ) -> some View {
        LumenFieldGroup(
            .localized(title),
            errorMessage: model.errors[field].map { .verbatim($0) },
            required: true
        ) {
            LumenTextField(.localized(title), text: text, error: model.errors[field] != nil)
                .focused($focus, equals: field)
                .submitLabel(.next)
                .onSubmit { focus = next }
        }
    }

    private func save() {
        // An unstructured task: leaving the section does not cancel the save, and the model receives it.
        Task { await model.submit(offline: simulateOffline) }
    }
}
`

const settingsScreensSource = `import SwiftUI
import LumenUI

struct NotificationSettingsView: View {
    @AppStorage(SettingsKeys.productUpdates) private var productUpdates = SettingsDefaults.productUpdates
    @AppStorage(SettingsKeys.securityAlerts) private var securityAlerts = SettingsDefaults.securityAlerts
    @AppStorage(SettingsKeys.digest) private var digest = SettingsDefaults.digest

    var body: some View {
        LumenScreen {
            LumenSettingsSection("Email", description: "Choose what reaches your inbox.") {
                LumenSettingsRow("Product updates", description: "New features and improvements.") {
                    LumenToggle("Product updates", isOn: $productUpdates)
                }
                LumenSettingsRow("Security alerts", description: "Sign-ins from new devices.") {
                    LumenToggle("Security alerts", isOn: $securityAlerts)
                }
            }
            LumenSegmentedControl(
                "Activity digest",
                selection: $digest,
                options: Digest.allCases.map { LumenSelectionOption($0.title, value: $0) }
            )
        }
    }
}

struct PrivacySettingsView: View {
    @AppStorage(SettingsKeys.shareUsage) private var shareUsage = SettingsDefaults.shareUsage
    @AppStorage(SettingsKeys.simulateOffline) private var simulateOffline = SettingsDefaults.simulateOffline

    var body: some View {
        LumenScreen {
            LumenSettingsSection("Data") {
                LumenSettingsRow("Share usage data", description: "Anonymous usage helps prioritize fixes.") {
                    LumenToggle("Share usage data", isOn: $shareUsage)
                }
            }
            LumenSettingsSection("Testing", description: "Try the error and recovery path locally.") {
                LumenSettingsRow("Simulate offline saves", description: "Profile saves fail until you turn this off.") {
                    LumenToggle("Simulate offline saves", isOn: $simulateOffline)
                }
            }
        }
    }
}
`

const settingsRootSource = `import SwiftUI
import LumenUI

enum SettingsSection: String, CaseIterable, Hashable, Identifiable {
    case profile
    case notifications
    case privacy

    var id: Self { self }

    var title: LocalizedStringKey {
        switch self {
        case .profile: "Profile"
        case .notifications: "Notifications"
        case .privacy: "Privacy"
        }
    }

    var systemImage: String {
        switch self {
        case .profile: "person.crop.circle"
        case .notifications: "bell"
        case .privacy: "hand.raised"
        }
    }
}

/// A sidebar beside the selected section on wide windows; on iPhone the split view collapses into a
/// stack that pushes each section.
struct SettingsRootView: View {
    @State private var selection: SettingsSection? = .profile
    // The root owns the profile form, so unsaved edits and a pending save survive section changes.
    @StateObject private var profile = ProfileFormModel(store: ProfileStore())
    // The system can restore a small draft with this scene.
    @SceneStorage("lumen.settings.profileDraft") private var profileDraft: Data?

    var body: some View {
        NavigationSplitView {
            List(SettingsSection.allCases, selection: $selection) { section in
                NavigationLink(value: section) {
                    Label(section.title, systemImage: section.systemImage)
                }
            }
            .navigationTitle("Settings")
        } detail: {
            if let selection {
                detail(selection).navigationTitle(selection.title)
            } else {
                LumenText("Choose a section.", tone: .muted)
            }
        }
        .onAppear {
            profile.restore(from: profileDraft)
            if profile.restoration == nil { profileDraft = nil }
        }
        .onChange(of: profile.restoration) { snapshot in
            profileDraft = snapshot.flatMap { try? JSONEncoder().encode($0) }
        }
    }

    @ViewBuilder
    private func detail(_ section: SettingsSection) -> some View {
        switch section {
        case .profile: ProfileFormView(model: profile)
        case .notifications: NotificationSettingsView()
        case .privacy: PrivacySettingsView()
        }
    }
}
`

const starterViewSource = (modifier: string): string => `import SwiftUI
import LumenUI

/// The settings app entry. Show it from your app's \`WindowGroup\`.
public struct StarterView: View {
    public init() {}

    public var body: some View {
        SettingsRootView()
            ${modifier}
    }
}
`

/** The SwiftUI settings app sources. \`Package.swift\` comes from the blank starter. */
export const createSettingsSwiftSources = (modifier: string): LumenRegistryFile[] => [
  { path: 'Sources/LumenStarter/StarterView.swift', source: starterViewSource(modifier) },
  { path: 'Sources/LumenStarter/SettingsRootView.swift', source: settingsRootSource },
  { path: 'Sources/LumenStarter/ProfileFormView.swift', source: profileFormSource },
  { path: 'Sources/LumenStarter/SettingsScreens.swift', source: settingsScreensSource },
  { path: 'Sources/LumenStarter/Profile.swift', source: profileSource }
]
