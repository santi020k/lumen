import SwiftUI

/// A noninteractive panel. Its heading, actions and content remain separate accessibility elements.
public struct LumenWorkspacePanel<Actions: View, Content: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @State private var wide = false
    private let title: LumenTextContent
    private let description: LumenTextContent?
    private let rail: Bool
    private let padded: Bool
    private let actions: Actions
    private let content: Content

    public init(
        _ title: LumenTextContent, description: LumenTextContent? = nil,
        rail: Bool = false, padded: Bool = true,
        @ViewBuilder actions: () -> Actions = { EmptyView() },
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.description = description
        self.rail = rail
        self.padded = padded
        self.actions = actions()
        self.content = content()
    }

    public init(
        _ title: LocalizedStringKey, description: LocalizedStringKey? = nil,
        rail: Bool = false, padded: Bool = true,
        @ViewBuilder actions: () -> Actions = { EmptyView() },
        @ViewBuilder content: () -> Content
    ) {
        self.init(.localized(title), description: description.map(LumenTextContent.localized),
                  rail: rail, padded: padded, actions: actions, content: content)
    }

    public var body: some View {
        let sideBySide = rail && wide && !dynamicTypeSize.isAccessibilitySize
        let layout = sideBySide
            ? AnyLayout(HStackLayout(alignment: .top, spacing: LumenSpacing.sm))
            : AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md))
        LumenCard(variant: .muted, padding: .sm) {
            layout {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenSectionHeader(title, subtitle: description)
                    actions
                }
                .padding(LumenSpacing.lg)
                .frame(width: sideBySide ? 248 : nil, alignment: .leading)
                .background(shape.fill(theme.colors.surface))

                VStack(alignment: .leading, spacing: LumenSpacing.lg) { content }
                    .padding(padded ? LumenSpacing.lg : 0)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(shape.fill(theme.colors.canvas))
            }
        }
        .onGeometryChange(for: Bool.self) { $0.size.width >= 896 } action: { wide = $0 }
    }
}
