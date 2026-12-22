import Testing
import SwiftUI
@testable import LumenUI

@Test func tooltipGuardsDisabledAndMissingAccessibleContent() {
    let topic = LumenTooltipTopic(text: "Context")
    let content = LumenTooltipContent(label: "Help", topics: [topic])
    #expect(content.canShow(enabled: true, disabled: false))
    #expect(!content.canShow(enabled: false, disabled: false))
    #expect(!content.canShow(enabled: true, disabled: true))

    let unnamed = LumenTooltipContent(label: " \n", topics: [topic])
    #expect(!unnamed.hasLabel)
    #expect(!unnamed.canShow(enabled: true, disabled: false))
    let emptyGroups: [[LumenTooltipTopic]] = [[], [.init(title: "Details", text: " \n", systemName: "info.circle")]]
    for topics in emptyGroups {
        let empty = LumenTooltipContent(label: "Help", topics: topics)
        #expect(empty.hasLabel)
        #expect(!empty.canShow(enabled: true, disabled: false))
    }
}

@Test func tooltipKeepsReadableTopicsInOrderAndOmitsEmptyHeadings() {
    let viewers = LumenTooltipTopic(title: "Viewers", text: "Can read.", systemName: "eye")
    let editors = LumenTooltipTopic(title: "Editors", text: "Can edit.", systemName: "pencil")
    let note = LumenTooltipTopic(title: " \n", text: "Ask the owner to change roles.")
    let content = LumenTooltipContent(label: "About roles", topics: [
        .init(title: "Empty", text: " \n"), viewers, .init(text: ""), editors, note
    ])
    #expect(content.topics == [viewers, editors, note])
    #expect(note.title == nil)
    #expect(content.canShow(enabled: true, disabled: false))
}

@MainActor @Test func tooltipPreservesBothTextInitializerReferences() {
    let labeled: (String, String, Binding<Bool>, Bool, String) -> LumenTooltip =
        LumenTooltip.init(_:text:isPresented:disabled:dismissLabel:)
    let symbol: (String, String, String, Binding<Bool>, Bool, String) -> LumenTooltip =
        LumenTooltip.init(_:systemName:text:isPresented:disabled:dismissLabel:)
    _ = labeled("Help", "Details", .constant(false), false, "Close")
    _ = symbol("Help", "info.circle", "Details", .constant(false), false, "Close")
}

@MainActor @Test func tooltipControlledPopoverCompilesWithLocalizedLabels() {
    var presented = false
    let binding = Binding(get: { presented }, set: { presented = $0 })
    _ = LumenTooltip("More information", text: "Only synthetic project information", isPresented: binding, dismissLabel: "Close help")
    #expect(!presented)
    binding.wrappedValue = true
    #expect(presented)
    _ = LumenTooltip("More information", text: "Context", isPresented: binding, disabled: true)
    #expect(presented)
}

@MainActor @Test func iconTooltipAcceptsAControlledPresentation() {
    var presented = true
    let binding = Binding(get: { presented }, set: { presented = $0 })
    _ = LumenTooltip("About retention", systemName: "info.circle", text: "Events are kept for 30 days.",
                     isPresented: binding, dismissLabel: "Close explanation")
    #expect(presented)
    presented = false
    _ = LumenTooltip("About retention", systemName: "info.circle", text: "Events are kept for 30 days.",
                     isPresented: binding, disabled: true)
    #expect(!presented)
}

@MainActor @Test func tooltipTopicsAcceptDefaultAndCustomTriggersWithoutChangingHostState() {
    var presented = true
    let binding = Binding(get: { presented }, set: { presented = $0 })
    let topics = [LumenTooltipTopic(title: "Viewers", text: "Can read.", systemName: "eye")]
    _ = LumenTooltip("About roles", topics: topics, isPresented: binding, dismissLabel: "Close roles")
        .dynamicTypeSize(.accessibility3)
    #expect(presented)
    _ = LumenTooltip("About roles", systemName: "eye", topics: topics, isPresented: binding, disabled: true)
    #expect(presented)
}
