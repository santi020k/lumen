#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func everydaySelectionPreservesUnknownHostValuesAndHonorsDisabledState() {
    #expect(lumenEverydaySelection(["unknown"], id: "email", selected: true, enabled: true) == ["unknown", "email"])
    #expect(lumenEverydaySelection(["unknown", "email"], id: "email", selected: false, enabled: true) == ["unknown"])
    #expect(lumenEverydaySelection(["email"], id: "email", selected: false, enabled: false) == ["email"])
    #expect(lumenEverydaySelection([], id: "email", selected: true, enabled: false).isEmpty)
}

@Test func everydayCollectionsRejectAmbiguousIDs() {
    #expect(lumenEverydayValidIDs([]))
    #expect(lumenEverydayValidIDs(["a", "b"]))
    #expect(!lumenEverydayValidIDs(["a", "a"]))
    #expect(!lumenEverydayValidIDs(["a", " \n"]))
}

@Test func accordionSupportsIndependentAndExclusiveExpansion() {
    #expect(lumenAccordionSelection(["first"], id: "second", mode: .multiple, enabled: true) == ["first", "second"])
    #expect(lumenAccordionSelection(["first"], id: "second", mode: .single, enabled: true) == ["second"])
    #expect(lumenAccordionSelection(["first"], id: "first", mode: .single, enabled: true).isEmpty)
    #expect(lumenAccordionSelection(["first"], id: "second", mode: .single, enabled: false) == ["first"])
}

@Test func switchingAccordionToSingleModeUsesItemOrderAndClosesTheEffectiveItem() {
    let items = [LumenAccordionItem(id: "second", title: "Second"), .init(id: "first", title: "First")]
    let host: Set<String> = ["first", "second", "unknown"]
    #expect(lumenAccordionEffectiveSelection(host, items: items, mode: .multiple) == host)
    let single = lumenAccordionEffectiveSelection(host, items: items, mode: .single)
    #expect(single == ["second"])
    #expect(lumenAccordionSelection(single, id: "second", mode: .single, enabled: true).isEmpty)
    #expect(lumenAccordionSelection(single, id: "first", mode: .single, enabled: true) == ["first"])
    #expect(lumenAccordionEffectiveSelection(["unknown"], items: items, mode: .single).isEmpty)
}

@Test func flushAccordionMarksOnlyTheOpenSectionFromTheLeadingGutter() {
    #expect(LumenAccordionFlushMarker.isVisible(variant: .flush, open: true))
    #expect(!LumenAccordionFlushMarker.isVisible(variant: .flush, open: false))
    #expect(!LumenAccordionFlushMarker.isVisible(variant: .default, open: true))
    #expect(!LumenAccordionFlushMarker.isVisible(variant: .hairline, open: true))
    // The bar ends before the header's leading edge, so it can never overlap the title.
    #expect(LumenAccordionFlushMarker.width < LumenAccordionFlushMarker.gutter)
    // The web bar hangs 0.875rem (14 CSS px) outside the summary.
    #expect(LumenAccordionFlushMarker.gutter == 14)
}

@Test func tagRemovalFocusSkipsUnavailableTagsAndFallsBackToPrevious() {
    let tags: [LumenTagItem] = [
        .init(id: "first", label: "First"), .init(id: "fixed", label: "Fixed", removable: false),
        .init(id: "disabled", label: "Disabled", isDisabled: true), .init(id: "last", label: "Last")
    ]
    #expect(lumenTagRemovalFocusOrder(tags, removing: "first") == ["last"])
    #expect(lumenTagRemovalFocusOrder(tags, removing: "last") == ["first"])
    #expect(lumenTagRemovalFocusOrder([tags[0]], removing: "first").isEmpty)
    #expect(lumenTagRemovalFocusOrder(tags, removing: "missing").isEmpty)
}

@Test func descriptionsClampColumnCountsWithoutUnboundedAllocation() {
    #expect(lumenDescriptionColumnCount(0, itemCount: 4) == 1)
    #expect(lumenDescriptionColumnCount(-3, itemCount: 4) == 1)
    #expect(lumenDescriptionColumnCount(2, itemCount: 4) == 2)
    #expect(lumenDescriptionColumnCount(Int.max, itemCount: 4) == 4)
    #expect(lumenDescriptionColumnCount(Int.max, itemCount: 0) == 1)
}

@Test func statusDotPulseRepeatsAndHandlesInvalidClockValues() {
    let first = lumenStatusDotPulse(0)
    let middle = lumenStatusDotPulse(0.8)
    let repeated = lumenStatusDotPulse(1.6)
    #expect(abs(first.scale - 1) < 0.0001)
    #expect(abs(first.opacity - 0.7) < 0.0001)
    #expect(middle.scale > 1.7 && middle.scale < 2.4)
    #expect(middle.opacity >= 0 && middle.opacity < 0.35)
    #expect(first.scale == repeated.scale)
    #expect(lumenStatusDotPulse(.nan).opacity == 0)
}

@MainActor
@Test func everydayPublicInitializersSupportControlledAndConvenienceForms() {
    let items = [LumenAccordionItem(id: "one", title: "One")]
    _ = LumenAccordion(items: items, expanded: .constant(["one"]), mode: .single) { Text(verbatim: $0.title) }.body
    _ = LumenAccordion(items: items, defaultExpanded: [], variant: .hairline, icon: .none) { _ in EmptyView() }.body
    _ = LumenToggleButton("Italic", isPressed: .constant(true), systemName: "italic", iconOnly: true).body
    _ = LumenToggleGroup("Formatting", selection: .constant([]), items: [.init(id: "bold", label: "Bold")]).body
    _ = LumenCheckboxGroup("Channels", selection: .constant([]), options: [.init("Email", value: "email")],
                           orientation: .horizontal, required: true).body
    _ = LumenCheckboxCard("One", isOn: .constant(false), variant: .soft, invalid: true).body
    _ = LumenCheckboxCard("Two", isOn: .constant(true)) { Text("Addon") }.body
    _ = LumenRadioCardGroup("Plan", selection: .constant("one"), options: [.init(id: "one", label: "One")]).body
    _ = LumenTagGroup("Topics", tags: [], onRemove: { _ in }).body
    _ = LumenDescriptions(items: [.init("Name", value: "Lumen")], columns: 2, label: "Project").body
    _ = LumenStatusDot(tone: .success, pulse: true, label: "Ready").body
    _ = Text("Anchor").lumenPopover(isPresented: .constant(false), placement: .topEnd) { Text("Panel") }
}
#endif
