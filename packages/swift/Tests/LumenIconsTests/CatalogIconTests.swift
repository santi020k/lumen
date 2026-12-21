import SwiftUI
import Testing
@testable import LumenIcons
@testable import LumenUI

@Test func sharedIconCatalogHasStableUniqueNames() {
    let icons = LumenIconName.allCases

    #expect(icons.count == 2_782)
    #expect(icons.contains(.bangladeshiTaka))
    #expect(icons.contains(.layoutGridCircles))
    #expect(icons.contains(.letters))
    #expect(icons.contains(.printer3d))
    #expect(icons.contains(.squareBookmark))
    #expect(icons.contains(.trash))
    #expect(["album", "trash-2", "triangle-alert", "brand:x"].allSatisfy { LumenIconName(rawValue: $0) == nil })
    #expect(Set(icons.map(\.rawValue)).count == icons.count)
    #expect(icons.filter { $0.rawValue.hasPrefix("brand:") }.count == 572)
    #expect(icons.contains(.search))
    #expect(icons.contains(.settings))
    #expect(icons.contains(.brandGithub))
}

@Test func catalogIconsComeFromTheLumenIconsBundle() {
    guard case let .asset(name, bundle) = LumenIconName.house.source else {
        Issue.record("Catalog icons should be asset sources")
        return
    }
    #expect(name == "lumen-house-glyph")
    // SwiftPM names a target's resource bundle after the package and the target.
    #expect(bundle.bundleURL.lastPathComponent.contains("LumenIcons"))
    #expect(LumenIconName.brandGithub.assetName == "lumen-brand-github-glyph")
}

@Test func navigationItemsResolveCatalogIconsBySelection() {
    let catalog = LumenNavigationItem("Home", value: 1, icon: .house, selectedIcon: .houseHeart)
    #expect(catalog.icon == LumenIconName.house.source)
    #expect(catalog.systemName == nil)
    #expect(catalog.iconSource(selected: false) == LumenIconName.house.source)
    #expect(catalog.iconSource(selected: true) == LumenIconName.houseHeart.source)

    let unselectedOnly = LumenNavigationItem("Inbox", value: 2, icon: .inbox)
    #expect(unselectedOnly.selectedIcon == nil)
    #expect(unselectedOnly.iconSource(selected: true) == LumenIconName.inbox.source)
}

@MainActor @Test func catalogIconInitializersSitBesideSymbolInitializers() {
    _ = LumenIcon(name: .search, size: .sm).body
    _ = LumenIcon(name: .circleCheck, size: .sm, tone: .success).body
    _ = LumenStatusBar(.verbatim("Listo"), tone: .success, icon: .circleCheck).body
    _ = LumenIconButton(name: .link, label: "Connect", action: {}).body
    _ = LumenIconButton(name: .copy, label: .verbatim("Copy"), loading: true, action: {}).body
    _ = LumenEmptyState("No results", icon: .searchX).body
    _ = LumenEmptyState("No results", icon: .searchX, description: "Try another term", layout: .compact) {
        LumenButton("Clear filters") {}
    }.body
    _ = LumenEmptyState(.verbatim("No results"), icon: .inbox, description: .verbatim("Nothing yet")).body
    _ = LumenBanner("Saved", icon: .circleCheck, variant: .success).body
    _ = LumenStat("Revenue", value: "$12k", icon: .chartLine, tone: .success).body
    _ = LumenStat("Revenue", value: "$12k", detail: "This month", density: .compact, icon: .chartLine).body
    _ = LumenGauge("Storage", value: 40, valueLabel: "40%", icon: .hardDrive).body
    _ = LumenStatusBar("Ready", tone: .success, icon: .badgeCheck).body
    _ = LumenStatusBar("Syncing", icon: .refreshCw) { Text("2 of 3") }.body
    _ = LumenMenuItem("Archive", icon: .archive, disabled: true, action: {})
    _ = LumenMenuItem("Delete", icon: .trash, role: .destructive, action: {})
    _ = LumenAttachment("photo.heic", meta: "Uploading", icon: .image, busy: true, action: {}) {
        LumenIconButton(name: .x, label: "Cancel") {}
    }.body
    _ = LumenAttachment("notes.txt", icon: .fileText).body
    _ = LumenNavigationItem("Home", value: 1, icon: .house)
    _ = Image(lumenIcon: .house)
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor @Test func formAndHelpComponentsAcceptCatalogIcons() {
    _ = LumenEmptyState("No projects", icon: .inbox, illustration: .empty).body
    _ = LumenSettingsRow("Privacy", description: "No data collected", icon: .shieldCheck) { EmptyView() }.body
    _ = LumenSettingsRow("Documentation", icon: .bookOpen, action: {}).body
    _ = LumenToggleButton("Italic", isPressed: .constant(true), icon: .italic, iconOnly: true).body
    _ = LumenCheckboxCard("Email", isOn: .constant(true), icon: .mail).body
    _ = LumenSelectionCardOption(id: "email", label: "Email", icon: .mail)
    _ = LumenSpeedDial(actions: [LumenSpeedDialAction("Share", icon: .share)], onAction: { _ in }).body
    #expect(LumenSpeedDialAction("Share", value: "share", icon: .share).icon == LumenIconName.share.source)

    let topic = LumenTooltipTopic(title: "Viewers", text: "Can read.", icon: .eye)
    #expect(topic.icon == LumenIconName.eye.source)
    _ = LumenTooltip("About roles", icon: .eye, topics: [topic], isPresented: .constant(false))
    let catalog: (String, LumenIconName, String, Binding<Bool>, Bool, String) -> LumenTooltip =
        LumenTooltip.init(_:icon:text:isPresented:disabled:dismissLabel:)
    _ = catalog("Help", .info, "Details", .constant(false), false, "Close")
}
#endif

#if os(watchOS)
@MainActor @Test func watchStatusAcceptsCatalogIcons() {
    _ = LumenWatchStatus("Phone unavailable", icon: .unplug, tone: .warning).body
    _ = LumenSettingsRow("Reminders", icon: .settings) { LumenToggle("Reminders", isOn: .constant(true)) }.body
}
#endif
