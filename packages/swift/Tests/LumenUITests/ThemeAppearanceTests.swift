#if os(macOS)
// cspell:words borderless
import AppKit
import SwiftUI
import Testing
@testable import LumenUI

@MainActor private final class AppearanceObservation {
    var colorScheme: ColorScheme?
    var themeScheme: LumenColorScheme?
    var canvas: Color?
    var draft: String?
    var editDraft: ((String) -> Void)?
    var enforced: Bool?
}

@MainActor private final class AppearanceControl: ObservableObject {
    @Published var enforce = false
    @Published var hostScheme: ColorScheme = .light
}

private struct StatefulAppearanceProbe: View {
    @Environment(\.colorScheme) private var colorScheme
    @State private var draft = "Initial draft"
    let observation: AppearanceObservation

    var body: some View {
        Text(draft)
            .frame(width: 160, height: 100)
            .onAppear {
                observation.draft = draft
                observation.colorScheme = colorScheme
                observation.editDraft = { draft = $0 }
            }
            .task(id: draft) { observation.draft = draft }
            .task(id: colorScheme) { observation.colorScheme = colorScheme }
    }
}

private struct StatefulAppearanceFixture: View {
    @ObservedObject var control: AppearanceControl
    let observation: AppearanceObservation
    let applyTint: Bool

    var body: some View {
        StatefulAppearanceProbe(observation: observation)
            .lumenTheme(.dark, enforceColorScheme: control.enforce, applyTint: applyTint)
            .task(id: control.enforce) { observation.enforced = control.enforce }
    }
}

private struct AppearanceProbe: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.lumenTheme) private var theme
    let observation: AppearanceObservation

    var body: some View {
        Rectangle()
            .fill(colorScheme == .dark ? Color.black : Color.white)
            .frame(width: 160, height: 100)
            .onAppear { record(colorScheme) }
            .task(id: colorScheme) { record(colorScheme) }
    }

    private func record(_ scheme: ColorScheme) {
        observation.colorScheme = scheme
        observation.themeScheme = theme.scheme
        observation.canvas = theme.colors.canvas
    }
}

private struct SystemAppearanceFixture: View {
    @ObservedObject var control: AppearanceControl
    let observation: AppearanceObservation

    var body: some View {
        AppearanceProbe(observation: observation)
            .lumenTheme(LumenTheme(.studio, scheme: .system), enforceColorScheme: true)
            .environment(\.colorScheme, control.hostScheme)
    }
}

@MainActor
private func observeAppearance<Content: View>(
    _ content: Content,
    observation: AppearanceObservation,
    expected: ColorScheme,
    hostScheme: ColorScheme = .light,
    fixture: String,
    exercise: (@MainActor () async throws -> Void)? = nil
) async throws {
    _ = NSApplication.shared
    let window = NSWindow(
        contentRect: NSRect(x: 0, y: 0, width: 160, height: 100),
        styleMask: [.borderless], backing: .buffered, defer: false
    )
    window.isReleasedWhenClosed = false
    window.appearance = NSAppearance(named: hostScheme == .dark ? .darkAqua : .aqua)
    let host = NSHostingView(rootView: content)
    window.contentView = host
    window.orderBack(nil)
    defer { window.close() }

    for _ in 0..<25 {
        try await Task.sleep(for: .milliseconds(20))
        host.layoutSubtreeIfNeeded()
        if observation.colorScheme == expected { break }
    }

    if let directory = ProcessInfo.processInfo.environment["LUMEN_THEME_RENDER_DIR"],
       let bitmap = host.bitmapImageRepForCachingDisplay(in: host.bounds) {
        host.cacheDisplay(in: host.bounds, to: bitmap)
        if let png = bitmap.representation(using: .png, properties: [:]) {
            try png.write(to: URL(fileURLWithPath: directory).appendingPathComponent("\(fixture).png"))
        }
    }
    #expect(observation.colorScheme == expected)
    if let exercise { try await exercise() }
}

@Suite(.serialized)
struct ThemeAppearanceTests {
    @MainActor @Test
    func installedSystemThemeTracksChangesInTheHost() async throws {
        let observation = AppearanceObservation()
        let control = AppearanceControl()
        try await observeAppearance(SystemAppearanceFixture(control: control, observation: observation),
                                    observation: observation, expected: .light, fixture: "system-preference") {
            #expect(observation.themeScheme == .light)
            #expect(observation.canvas == LumenNamedTheme.studio.light.canvas)
            for host in [ColorScheme.dark, .light] {
                control.hostScheme = host
                for _ in 0..<25 {
                    try await Task.sleep(for: .milliseconds(20))
                    if observation.colorScheme == host { break }
                }
                #expect(observation.colorScheme == host)
                #expect(observation.themeScheme == (host == .dark ? .dark : .light))
                let palette = host == .dark ? LumenNamedTheme.studio.dark : LumenNamedTheme.studio.light
                #expect(observation.canvas == palette.canvas)
            }
        }
    }

    @MainActor @Test
    func scopesFollowTheSystemOrNearestThemeAndMayPinOnlyTheirSubtree() async throws {
        let custom = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark)
        let system = AppearanceObservation()
        try await observeAppearance(AppearanceProbe(observation: system).lumenThemeScope(custom),
                                    observation: system, expected: .dark, hostScheme: .dark,
                                    fixture: "named-root-system")
        #expect(system.themeScheme == .dark)

        let inherited = AppearanceObservation()
        let locked = AppearanceObservation()
        let followsHost = AppearanceObservation()
        let sibling = AppearanceObservation()
        let views = VStack {
            AppearanceProbe(observation: inherited).lumenThemeScope(custom)
            AppearanceProbe(observation: locked).lumenThemeScope(custom, scheme: .light)
            AppearanceProbe(observation: followsHost).lumenThemeScope(custom, scheme: .system)
            AppearanceProbe(observation: sibling)
        }.lumenTheme(.dark, enforceColorScheme: false)
        try await observeAppearance(views, observation: inherited, expected: .dark,
                                    hostScheme: .light, fixture: "named-nested-scopes")
        #expect(inherited.themeScheme == .dark)
        #expect(locked.colorScheme == .light)
        #expect(locked.themeScheme == .light)
        #expect(followsHost.themeScheme == .light)
        #expect(followsHost.colorScheme == .light)
        #expect(sibling.colorScheme == .light)
        #expect(sibling.themeScheme == .dark)
    }

    @MainActor @Test
    func enforcingThemeRetainsOutermostPreferencePrecedence() async throws {
        for applyTint in [true, false] {
            for callerFirst in [true, false] {
                let observation = AppearanceObservation()
                let probe = AppearanceProbe(observation: observation)
                if callerFirst {
                    try await observeAppearance(
                        probe.preferredColorScheme(.light)
                            .lumenTheme(.dark, enforceColorScheme: true, applyTint: applyTint),
                        observation: observation, expected: .dark,
                        fixture: "enforcing-outer-tint-\(applyTint)"
                    )
                } else {
                    try await observeAppearance(
                        probe.lumenTheme(.dark, enforceColorScheme: true, applyTint: applyTint)
                            .preferredColorScheme(.light),
                        observation: observation, expected: .light,
                        fixture: "caller-outer-tint-\(applyTint)"
                    )
                }
            }
        }
    }

    @MainActor @Test
    func changingEnforcementPreservesAnEditedChildDraft() async throws {
        for applyTint in [true, false] {
            let observation = AppearanceObservation()
            let control = AppearanceControl()
            try await observeAppearance(
                StatefulAppearanceFixture(control: control, observation: observation, applyTint: applyTint),
                observation: observation, expected: .light,
                fixture: "state-retention-tint-\(applyTint)"
            ) {
                let edit = try #require(observation.editDraft)
                edit("Unsaved application draft")
                for _ in 0..<25 {
                    try await Task.sleep(for: .milliseconds(20))
                    if observation.draft == "Unsaved application draft" { break }
                }
                #expect(observation.draft == "Unsaved application draft")
                for enforced in [true, false, true, false] {
                    control.enforce = enforced
                    for _ in 0..<25 {
                        try await Task.sleep(for: .milliseconds(20))
                        if observation.enforced == enforced { break }
                    }
                    #expect(observation.enforced == enforced)
                    #expect(observation.draft == "Unsaved application draft")
                }
            }
        }
    }

    @MainActor @Test
    func nonEnforcingThemePreservesCallerAppearanceInBothModifierOrders() async throws {
        for expected in [ColorScheme.light, .dark] {
            for applyTint in [true, false] {
                for callerFirst in [true, false] {
                    let observation = AppearanceObservation()
                    let theme: LumenTheme = expected == .dark ? .light : .dark
                    let probe = AppearanceProbe(observation: observation)
                    let fixture = "caller-\(expected)-first-\(callerFirst)-tint-\(applyTint)"
                    if callerFirst {
                        try await observeAppearance(
                            probe.preferredColorScheme(expected)
                                .lumenTheme(theme, enforceColorScheme: false, applyTint: applyTint),
                            observation: observation, expected: expected, fixture: fixture
                        )
                    } else {
                        try await observeAppearance(
                            probe.lumenTheme(theme, enforceColorScheme: false, applyTint: applyTint)
                                .preferredColorScheme(expected),
                            observation: observation, expected: expected, fixture: fixture
                        )
                    }
                    #expect(observation.themeScheme == theme.scheme)
                }
            }
        }
    }

    @MainActor @Test
    func nonEnforcingThemeInheritsHostAndEnforcingThemeStillSetsAppearance() async throws {
        for hostScheme in [ColorScheme.light, .dark] {
            for applyTint in [true, false] {
                for enforced in [false, true] {
                    let observation = AppearanceObservation()
                    let probe = AppearanceProbe(observation: observation)
                    let theme: LumenTheme = hostScheme == .light ? .dark : .light
                    let expected: ColorScheme = enforced
                        ? (theme.scheme == .dark ? .dark : .light) : hostScheme
                    try await observeAppearance(
                        probe.lumenTheme(theme, enforceColorScheme: enforced, applyTint: applyTint),
                        observation: observation, expected: expected, hostScheme: hostScheme,
                        fixture: "host-\(hostScheme)-enforced-\(enforced)-tint-\(applyTint)"
                    )
                    #expect(observation.themeScheme == theme.scheme)
                }
            }
        }
    }

    @MainActor @Test
    func themesFollowTheHostAppearanceByDefault() async throws {
        for hostScheme in [ColorScheme.light, .dark] {
            let observation = AppearanceObservation()
            let theme: LumenTheme = hostScheme == .light ? .dark : .light
            try await observeAppearance(
                AppearanceProbe(observation: observation).lumenTheme(theme),
                observation: observation, expected: hostScheme, hostScheme: hostScheme,
                fixture: "host-\(hostScheme)-default"
            )
            #expect(observation.themeScheme == theme.scheme)
        }
    }
}
#endif
