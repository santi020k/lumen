import LumenUI
import SwiftUI

/// A live introduction to Lumen, followed by theme choices and component discovery.
/// The same editable preview stacks on phones and sits beside the hero in wide windows.
struct PlaygroundHomeView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    @Binding var themePreset: PlaygroundThemePreset
    @State private var notifications = true
    @State private var projectName = "My next great idea"
    @State private var savedProject: String?

    let openDestination: (PlaygroundDestination) -> Void
    let openCategory: (PlaygroundComponentCategory) -> Void
    let openExample: (PlaygroundExamplePattern) -> Void

    var body: some View {
        GeometryReader { proxy in
            let contentWidth = playgroundContentWidth(
                availableWidth: proxy.size.width,
                sizeClass: horizontalSizeClass
            )
            PlaygroundScrollPage {
                VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                    VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                        header
                        hero(wide: contentWidth >= 720 && !dynamicTypeSize.isAccessibilitySize)
                    }
                    themeShowcase
                    AdaptiveColumns {
                        categorySection
                    } secondary: {
                        examplesSection
                    }
                    VStack(alignment: .leading, spacing: LumenSpacing.md) {
                        LumenDivider()
                        PlaygroundFooter()
                    }
                }
            }
        }
    }

    private var header: some View {
        headerLayout {
            HStack(spacing: LumenSpacing.sm) {
                PlaygroundAppMark(size: 28)
                LumenText("Lumen Playground", variant: .label)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if !dynamicTypeSize.isAccessibilitySize {
                Spacer(minLength: LumenSpacing.sm)
            }
            LumenBadge(.verbatim(PlaygroundLinks.lumenRelease), tone: .neutral)
        }
        .accessibilityElement(children: .combine)
    }

    private var headerLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(spacing: LumenSpacing.sm))
    }

    @ViewBuilder
    private func hero(wide: Bool) -> some View {
        if wide {
            HStack(alignment: .center, spacing: LumenSpacing.size2xl) {
                heroCopy
                    .frame(maxWidth: .infinity, alignment: .leading)
                PlaygroundLivePreview(notifications: $notifications, projectName: $projectName, savedProject: $savedProject)
                    .frame(width: 340)
            }
        } else {
            VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                heroCopy
                PlaygroundLivePreview(notifications: $notifications, projectName: $projectName, savedProject: $savedProject)
            }
        }
    }

    private var heroCopy: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                PlaygroundDisplayTitle("Explore Lumen")
                LumenText(
                    "Native SwiftUI components. Try them, change the theme, and make them yours.",
                    tone: .soft
                )
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: 520, alignment: .leading)
            }
            FlowLayout {
                LumenButton("Browse components") { openCategory(.all) }
                LumenButton("Open examples", intent: .secondary) { openDestination(.examples) }
            }
        }
    }

    private var themeShowcase: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundSectionHeader(
                "Try a theme",
                description: "See the same components in a different light."
            )
            PlaygroundThemeSwatchStrip(selection: $themePreset, scheme: theme.scheme)
            LumenText(.verbatim(themePreset.summary), variant: .caption, tone: .soft)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel(Text(verbatim: "\(themePreset.title): \(themePreset.summary)"))
        }
    }

    private var categorySection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundSectionHeader(
                "Browse by category",
                description: "\(PlaygroundCatalog.componentNames.count) components in \(PlaygroundComponentCategory.allCases.count - 1) groups.",
                actionTitle: "View all",
                action: { openCategory(.all) }
            )
            LazyVGrid(columns: categoryColumns, alignment: .leading, spacing: LumenSpacing.md) {
                ForEach(PlaygroundComponentCategory.allCases.filter { $0 != .all }) { category in
                    categoryTile(category)
                }
            }
        }
    }

    private var categoryColumns: [GridItem] {
        let column = GridItem(.flexible(), spacing: LumenSpacing.md, alignment: .topLeading)
        return dynamicTypeSize.isAccessibilitySize ? [column] : [column, column]
    }

    private func categoryTile(_ category: PlaygroundComponentCategory) -> some View {
        let count = PlaygroundCatalog.count(in: category)
        return LumenCard(variant: .muted, padding: .md, radius: .lg, action: { openCategory(category) }) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenIcon(name: category.showcaseIcon, size: .md, color: theme.colors.brand)
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(LocalizedStringKey(category.title), variant: .label)
                    LumenText("\(count) components", variant: .caption, tone: .muted)
                }
            }
        }
        .accessibilityLabel("\(category.title), \(count) components")
        .accessibilityHint("Opens the component catalog filtered to this category")
    }

    private var examplesSection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundSectionHeader(
                "Product examples",
                description: "See how the pieces work together."
            )
            LumenCard(padding: .none, radius: .lg) {
                VStack(spacing: 0) {
                    ForEach(PlaygroundExamplePattern.allCases) { pattern in
                        if pattern != PlaygroundExamplePattern.allCases.first {
                            LumenDivider()
                                .padding(.leading, 64)
                        }
                        exampleRow(pattern)
                    }
                }
            }
        }
    }

    private func exampleRow(_ pattern: PlaygroundExamplePattern) -> some View {
        Button {
            openExample(pattern)
        } label: {
            LumenListRow {
                LumenSurface(tone: .muted, padding: .sm, radius: .sm) {
                    LumenIcon(name: pattern.icon, size: .sm, color: theme.colors.ink)
                        .frame(width: 20, height: 20)
                }
            } content: {
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(LocalizedStringKey(pattern.title), variant: .label)
                    LumenText(pattern.summary, variant: .caption, tone: .muted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            } trailing: {
                LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
            }
        }
        .playgroundInteractionStyle(cornerRadius: LumenRadius.sm * theme.appearance.radiusScale)
        .accessibilityHint("Opens this example")
    }
}

/// A small, local composition of real controls. Create confirms the name in memory only.
private struct PlaygroundLivePreview: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Binding var notifications: Bool
    @Binding var projectName: String
    @Binding var savedProject: String?

    var body: some View {
        LumenCard(padding: .lg, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                previewHeaderLayout {
                    VStack(alignment: .leading, spacing: 2) {
                        LumenText("Create a project", variant: .label)
                        LumenText("A little space for your next idea.", variant: .caption, tone: .muted)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    if !dynamicTypeSize.isAccessibilitySize {
                        Spacer(minLength: LumenSpacing.sm)
                    }
                    LumenBadge("Live preview", tone: .neutral)
                }
                LumenTextField("Project name", text: $projectName)
                    .onChange(of: projectName) { _ in savedProject = nil }
                LumenToggle(isOn: $notifications) {
                    LumenText("Project notifications")
                }
                .onChange(of: notifications) { _ in savedProject = nil }
                if let savedProject {
                    LumenToast(
                        "Project ready",
                        description: LocalizedStringKey("\(savedProject) · \(notifications ? "Notifications on" : "Notifications off"). Preview only."),
                        variant: .success
                    )
                    .accessibilityIdentifier("home-project-feedback")
                }
                previewFooterLayout {
                    HStack(spacing: LumenSpacing.sm) {
                        LumenAvatar(fallback: "LM", size: .sm, label: "Workspace owner")
                        LumenText("Your workspace", variant: .caption, tone: .soft)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    if !dynamicTypeSize.isAccessibilitySize {
                        Spacer(minLength: LumenSpacing.xs)
                    }
                    LumenButton(
                        savedProject == nil ? "Create" : "Created",
                        size: .sm,
                        disabled: trimmedName.isEmpty || savedProject != nil
                    ) {
                        savedProject = trimmedName
                    }
                }
            }
        }
        .accessibilityIdentifier("home-project-preview")
    }

    private var previewHeaderLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: LumenSpacing.sm))
    }

    private var previewFooterLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.md))
            : AnyLayout(HStackLayout(spacing: LumenSpacing.sm))
    }

    private var trimmedName: String {
        projectName.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

extension PlaygroundComponentCategory {
    /// The category icon shared with the Compose and React Native playground home screens.
    var showcaseIcon: LumenIconName {
        switch self {
        case .all: .blocks
        case .foundations: .palette
        case .actions: .mousePointerClick
        case .forms: .textCursorInput
        case .feedback: .bell
        case .data: .chartColumn
        case .ai: .sparkles
        case .navigation: .compass
        }
    }
}
