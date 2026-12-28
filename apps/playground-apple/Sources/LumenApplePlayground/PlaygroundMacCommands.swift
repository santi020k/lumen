import SwiftUI

extension PlaygroundDestination {
    var keyboardShortcut: KeyEquivalent {
        switch self {
        case .home: "1"
        case .examples: "2"
        case .create: "3"
        case .components: "4"
        case .settings: "5"
        }
    }
}

#if os(macOS)

private struct PlaygroundDestinationKey: FocusedValueKey {
    typealias Value = Binding<PlaygroundDestination>
}

extension FocusedValues {
    var playgroundDestination: Binding<PlaygroundDestination>? {
        get { self[PlaygroundDestinationKey.self] }
        set { self[PlaygroundDestinationKey.self] = newValue }
    }
}

struct PlaygroundMacCommands: Commands {
    @FocusedValue(\.playgroundDestination) private var destination
    @Environment(\.openURL) private var openURL

    var body: some Commands {
        CommandGroup(after: .appSettings) {
            Button("Settings…") {
                destination?.wrappedValue = .settings
            }
            .keyboardShortcut(",", modifiers: .command)
            .disabled(destination == nil || PlaygroundMacPresentation.blocksNavigation)
        }

        CommandMenu("Navigate") {
            ForEach(PlaygroundDestination.allCases) { item in
                Button(item.title) {
                    destination?.wrappedValue = item
                }
                .keyboardShortcut(item.keyboardShortcut, modifiers: .command)
                .disabled(destination == nil || PlaygroundMacPresentation.blocksNavigation)
            }
        }

        CommandGroup(replacing: .help) {
            Button("Lumen Playground Guide") {
                if let url = URL(string: "https://lumen.santi020k.com/docs/apple/playground") {
                    openURL(url)
                }
            }
            Button("Lumen Component Documentation") {
                if let url = URL(string: "https://lumen.santi020k.com/docs/apple") {
                    openURL(url)
                }
            }
        }
    }
}
#endif
