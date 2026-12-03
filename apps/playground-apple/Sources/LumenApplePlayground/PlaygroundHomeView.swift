import LumenUI
import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// Open Lumen 6 home: a focal hero, an open metric strip, the theme showcase, categories,
/// and one grouped list of product examples. Wide windows place a live preview beside the hero
/// and the two discovery sections side by side.
struct PlaygroundHomeView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    @Binding var themePreset: PlaygroundThemePreset

    let openDestination: (PlaygroundDestination) -> Void
    let openCategory: (PlaygroundComponentCategory) -> Void
    let openExample: (PlaygroundExamplePattern) -> Void

    var body: some View {
        GeometryReader { proxy in
            let contentWidth = min(proxy.size.width, playgroundPageMaximumWidth)
                - playgroundPageInset(horizontalSizeClass) * 2
            PlaygroundScrollPage {
                VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                    VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                        header
                        hero(wide: contentWidth >= 720 && !dynamicTypeSize.isAccessibilitySize)
                    }
                    metricStrip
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
        HStack(spacing: LumenSpacing.sm) {
            PlaygroundAppMark(size: 28)
            LumenText("Lumen Playground", variant: .label)
            Spacer(minLength: LumenSpacing.sm)
            LumenBadge(.verbatim(PlaygroundLinks.lumenRelease), tone: .neutral)
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder
    private func hero(wide: Bool) -> some View {
        if wide {
            HStack(alignment: .center, spacing: LumenSpacing.size2xl) {
                heroCopy
                    .frame(maxWidth: .infinity, alignment: .leading)
                PlaygroundLivePreview()
                    .frame(width: 340)
            }
        } else {
            heroCopy
        }
    }

    private var heroCopy: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xl) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                PlaygroundDisplayTitle(verbatim: "\(PlaygroundLinks.lumenRelease) on \(deviceName)")
                LumenText(
                    "Native SwiftUI components with Lumen’s shared tokens, themes, and accessibility contract.",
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

    private var deviceName: String {
        #if os(macOS)
        "Mac"
        #else
        UIDevice.current.userInterfaceIdiom == .pad ? "iPad" : "iPhone"
        #endif
    }

    private var metricStrip: some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .top, spacing: LumenSpacing.lg) {
                metricItems(rule: PlaygroundVerticalRule())
                Spacer(minLength: 0)
            }
            .fixedSize(horizontal: false, vertical: true)
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                metricItems(rule: LumenDivider())
            }
        }
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder
    private func metricItems<Rule: View>(rule: Rule) -> some View {
        metric(String(PlaygroundCatalog.componentNames.count), label: "Components")
        rule
        metric(String(PlaygroundThemePreset.allCases.count), label: "Themes")
        rule
        metric("Light · Dark", label: "Every theme")
    }

    private func metric(_ value: String, label: LocalizedStringKey) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            LumenText(.verbatim(value), variant: .title)
            LumenText(label, variant: .caption, tone: .muted)
        }
        .fixedSize()
        .accessibilityElement(children: .combine)
    }

    private var themeShowcase: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundSectionHeader(
                "Try a theme",
                description: "Each swatch restyles the whole playground right away."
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
                description: "\(PlaygroundCatalog.componentNames.count) components in six groups.",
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
                description: "Complete flows composed only from Lumen components."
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
        .buttonStyle(.plain)
        .accessibilityHint("Opens this example")
    }
}

/// A small, local composition of real controls. Create confirms the name in memory only.
private struct PlaygroundLivePreview: View {
    @State private var notifications = true
    @State private var projectName = "My next great idea"
    @State private var savedProject: String?

    var body: some View {
        LumenCard(padding: .lg, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                HStack(alignment: .firstTextBaseline) {
                    VStack(alignment: .leading, spacing: 2) {
                        LumenText("Create a project", variant: .label)
                        LumenText("Every control here is live.", variant: .caption, tone: .muted)
                    }
                    Spacer(minLength: LumenSpacing.sm)
                    LumenBadge("Preview", tone: .accent)
                }
                LumenTextField("Project name", text: $projectName)
                    .onChange(of: projectName) { _ in savedProject = nil }
                LumenToggle(isOn: $notifications) {
                    Text("Project notifications")
                }
                if let savedProject {
                    LumenToast("Project created", description: LocalizedStringKey(savedProject), variant: .success)
                }
                HStack(spacing: LumenSpacing.sm) {
                    LumenAvatar(fallback: "LM", size: .sm, label: "Workspace owner")
                    LumenText("Your workspace", variant: .caption, tone: .soft)
                    Spacer(minLength: LumenSpacing.xs)
                    LumenButton("Create", size: .sm, disabled: trimmedName.isEmpty) {
                        savedProject = trimmedName
                    }
                }
            }
        }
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
