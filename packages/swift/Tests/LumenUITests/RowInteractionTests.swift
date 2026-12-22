#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

@Test func sectionHeaderTitlesAreHeadings() {
    #expect(LumenSectionHeaderMetrics.titleTraits.contains(.isHeader))
}

#if os(iOS) || os(macOS) || os(visionOS)
@Test func switchLabelsFollowLabelsVisibilityAndTheSettingsRowDefault() {
    #expect(LumenSwitchLabelVisibility.showsLabel(.automatic, inSettingsRow: false))
    #expect(LumenSwitchLabelVisibility.showsLabel(.visible, inSettingsRow: false))
    #expect(!LumenSwitchLabelVisibility.showsLabel(.hidden, inSettingsRow: false))
    // The row title is the visible label, so a settings row hides the switch label unless asked.
    #expect(!LumenSwitchLabelVisibility.showsLabel(.automatic, inSettingsRow: true))
    #expect(!LumenSwitchLabelVisibility.showsLabel(.hidden, inSettingsRow: true))
    #expect(LumenSwitchLabelVisibility.showsLabel(.visible, inSettingsRow: true))
}

@Test func navigationSettingsRowsUseTheCatalogChevron() {
    #expect(LumenSettingsRowMetrics.navigationIcon == .chevronRight)
    #expect(LumenSettingsRowMetrics.minHeight == 56)
}
#endif

#if os(macOS)
@MainActor
private func fittingSize<Content: View>(of content: Content) -> CGSize {
    NSHostingView(rootView: content.fixedSize()).fittingSize
}

@MainActor
private func sampleRow(selected: Bool, action: (() -> Void)?, size: DynamicTypeSize) -> some View {
    LumenListRow(isSelected: selected, action: action) {
        LumenAvatar(fallback: "LM")
    } content: {
        Text("Workspace shared with your household")
    } trailing: {
        LumenButton("Review", intent: .secondary, size: .sm, action: {})
    }
    .environment(\.dynamicTypeSize, size)
    .frame(width: 320)
}

@MainActor
@Test func listRowActionsAndSelectionKeepTheRowLayout() {
    for size in [DynamicTypeSize.large, .accessibility3] {
        let plain = fittingSize(of: sampleRow(selected: false, action: nil, size: size))
        #expect(fittingSize(of: sampleRow(selected: false, action: {}, size: size)) == plain)
        #expect(fittingSize(of: sampleRow(selected: true, action: nil, size: size)) == plain)
        #expect(fittingSize(of: sampleRow(selected: true, action: {}, size: size)) == plain)
    }
}

@MainActor
@Test func listRowsAcceptActionsWithAndWithoutTrailingContent() {
    _ = LumenListRow(action: {}) { LumenIcon(systemName: "folder") } content: { Text("Projects") }.body
    _ = LumenListRow(isSelected: true) { EmptyView() } content: { Text("Projects") }.body
    _ = LumenListRow(isSelected: true, action: {}) {
        EmptyView()
    } content: {
        Text("Projects")
    } trailing: {
        LumenToggle("Pinned", isOn: .constant(true))
    }
    .disabled(true)
    // Selected rows keep the brand-soft fill over press feedback.
    #expect(LumenRowFill.resolve(theme: .light, selected: true, highlighted: false) == LumenTheme.light.colors.brandSoft)
}

@MainActor
@Test func settingsRowsHideTheirSwitchLabelBesideTheRowTitle() {
    let labeled = fittingSize(of: LumenSettingsRow("Notifications", description: "Release updates") {
        LumenToggle("A long switch label that would otherwise squeeze the row title", isOn: .constant(true))
    }.frame(width: 360))
    let unlabeled = fittingSize(of: LumenSettingsRow("Notifications", description: "Release updates") {
        LumenToggle(isOn: .constant(true)) { EmptyView() }
    }.frame(width: 360))

    #expect(labeled == unlabeled)
    #expect(labeled.height < 120)
}

@MainActor
@Test func switchesRespectLabelsHidden() {
    let visible = fittingSize(of: LumenToggle("Notifications", isOn: .constant(true)))
    #expect(visible.width > LumenSwitchMetrics.trackWidth)

    // `labelsVisibility`, which `labelsHidden()` sets, is readable from macOS 15.
    if #available(macOS 15, *) {
        let hidden = fittingSize(of: LumenToggle("Notifications", isOn: .constant(true)).labelsHidden())
        #expect(hidden.width == LumenSwitchMetrics.trackWidth)
        let shown = fittingSize(of: LumenSettingsRow("Notifications") {
            LumenToggle("Enabled", isOn: .constant(true)).labelsVisibility(.visible)
        })
        let quiet = fittingSize(of: LumenSettingsRow("Notifications") {
            LumenToggle("Enabled", isOn: .constant(true))
        })
        #expect(shown.width > quiet.width)
    }
}

@MainActor
@Test func navigationSettingsRowsAddOnlyTheTrailingChevron() {
    let plain = fittingSize(of: LumenSettingsRow("Language", systemName: "globe") { Text("English") })
    let navigates = fittingSize(of: LumenSettingsRow("Language", systemName: "globe", action: {}) { Text("English") })

    #expect(navigates.width > plain.width)
    #expect(navigates.height == plain.height)
    _ = LumenSettingsRow("Documentation", description: "Guides and references", systemName: "book", action: {}).body
    _ = LumenSettingsRow("Documentation", systemName: "book", action: {}).body
}
#endif
