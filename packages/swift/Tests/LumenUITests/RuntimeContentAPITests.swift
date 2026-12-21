import SwiftUI
import Testing
@testable import LumenUI

@MainActor
@Test func statusAndActionContractsAcceptRuntimeContentAndKeepLocalizedCalls() {
    let title = LumenTextContent.verbatim("**Runtime title**")
    let detail = LumenTextContent.verbatim("[Resolved detail]")
    _ = LumenEmptyState(title, systemName: "tray", description: detail).body
    _ = LumenEmptyState(title, systemName: "magnifyingglass", description: detail) { LumenButton("Search", action: {}) }.body
    _ = LumenEmptyState("No items", systemName: "magnifyingglass").body
    _ = LumenErrorState(title, description: detail, reference: "**123**", referenceLabel: .verbatim("Ticket")) {
        Image(systemName: "exclamationmark.triangle")
    } actions: {
        LumenButton("Try again", action: {})
    }.body
    _ = LumenErrorState("Unavailable", graphic: { EmptyView() }, actions: { EmptyView() }).body
    _ = LumenSectionHeader(title, subtitle: detail, count: "**3**").body
    _ = LumenWorkspacePanel(title, description: detail, rail: true, actions: {
        LumenButton("History", action: {})
    }) {
        LumenSectionHeader("Details").sectionHelp(.verbatim("Help"), message: detail, inline: true)
    }.body
    _ = LumenWorkspacePanel("Feedback", padded: false, content: {
        LumenSectionHeader(title).sectionHelp(.verbatim("Help"), message: detail)
    }).body
    _ = LumenNavigationBar(selection: .constant(1), items: [
        LumenNavigationItem("Home", value: 1), LumenNavigationItem("Support", value: 2)
    ], orientation: .vertical).body
    _ = LumenSectionHeader(title, leading: { LumenIcon(systemName: "magnifyingglass") }, actions: {
        LumenButton("Show all", action: {})
    }).body
    _ = LumenSectionHeader("Items", leading: { LumenIcon(systemName: "magnifyingglass") }, actions: { EmptyView() }).body
    _ = LumenToast(title, description: detail, onDismiss: {}, dismissLabel: .verbatim("Close result")).body
    _ = LumenToast(title) { LumenButton("Undo", action: {}) }.body
    _ = LumenToast("Saved", onDismiss: {}).body
    _ = LumenIconButton(systemName: "magnifyingglass", label: title, loading: true, action: {}).body
    _ = LumenIconButton(systemName: "magnifyingglass", label: title, action: {}).body
    _ = LumenIconButton(systemName: "magnifyingglass", label: "Search", action: {}).body
    _ = LumenDivider().body
    _ = LumenDivider(orientation: .vertical).body
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor
@Test func dateAndErrorConveniencesKeepRuntimeAndCustomLabelContracts() {
    let date = Date(timeIntervalSince1970: 0)
    for bounds: LumenDateFieldBounds in [.unbounded, .from(date), .through(date), .closed(date...date)] {
        _ = LumenDateField(.verbatim("**Date**"), selection: .constant(date), bounds: bounds,
                           description: .verbatim("Application language"), errorMessage: .verbatim("Pick a date")).body
        for accessibleName: LumenTextContent in [.verbatim("**Due date**"), .localized(LocalizedStringKey("Due date"))] {
            _ = LumenDateField(selection: .constant(date), accessibilityLabel: accessibleName, bounds: bounds,
                               description: .verbatim("Application language"), errorMessage: .verbatim("Pick a date")) {
                HStack {
                    LumenIcon(systemName: "calendar").accessibilityHidden(true)
                    LumenText(.verbatim("**Due date**"), variant: .label)
                }
            }.body
        }
    }
    _ = LumenDateField("Due date", selection: .constant(date)).body
    _ = LumenErrorState(.verbatim("Unavailable"), description: .verbatim("Try again"),
                        reference: "ID-123", referenceLabel: .verbatim("Case")).body
    _ = LumenErrorState(.verbatim("Offline"), kind: .offline) { LumenButton("Retry", action: {}) }.body
    _ = LumenTextarea(.verbatim("Notes"), text: .constant("Emoji 👍🏽"), characterLimit: 5,
                      characterCountLabel: { .verbatim("\($0.count) / \($0.max ?? 0)") }) {
        LumenButton("Assist", action: {})
    }.body
}
#endif

#if os(macOS)
import AppKit

@MainActor
@Test func runtimeSectionHeadingsPreserveLiteralMarkdown() {
    let literal = NSHostingView(rootView: LumenSectionHeader(.verbatim("**Title**")).fixedSize()).fittingSize
    let plain = NSHostingView(rootView: LumenSectionHeader(.verbatim("Title")).fixedSize()).fittingSize
    #expect(literal.width > plain.width)
    #expect(literal.height == plain.height)
}

@MainActor
@Test func dividerOrientationUsesOnlyItsCrossAxisThickness() {
    let horizontal = NSHostingView(rootView: LumenDivider().frame(width: 100).fixedSize()).fittingSize
    let vertical = NSHostingView(rootView: LumenDivider(orientation: .vertical).frame(height: 44).fixedSize()).fittingSize
    #expect(horizontal == CGSize(width: 100, height: 1))
    #expect(vertical == CGSize(width: 1, height: 44))
}
#endif
