// cspell:words subheadline abierto cerrado
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

// MARK: - Stepper

@Test func stepperStatesResolveTheWebMarkerAndTitleColors() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors

        let upcoming = LumenStepperStyle.resolve(.upcoming, theme: theme)
        #expect(upcoming == LumenStepperStyle(markerFill: colors.surface, markerBorder: colors.line,
                                              markerForeground: colors.inkMuted, ring: nil, showsCheck: false,
                                              title: colors.inkMuted, connector: colors.line))

        let current = LumenStepperStyle.resolve(.current, theme: theme)
        #expect(current == LumenStepperStyle(markerFill: colors.brandSoft, markerBorder: colors.brand,
                                             markerForeground: colors.brand, ring: colors.brand, showsCheck: false,
                                             title: colors.ink, connector: colors.line))

        // Complete steps trade their number for a check on the solid brand.
        let complete = LumenStepperStyle.resolve(.complete, theme: theme)
        #expect(complete == LumenStepperStyle(markerFill: colors.brandSolid, markerBorder: colors.brandSolid,
                                              markerForeground: colors.onBrand, ring: nil, showsCheck: true,
                                              title: colors.inkSoft, connector: colors.brand))
    }
    #expect(LumenStepperMetrics.ringOpacity == 0.1)
    #expect(LumenStepperMetrics.markerSize == 28)
}

@Test func stepperConnectorsTurnBrandOnlyAfterCompletedSteps() {
    let theme = LumenTheme.light
    let connectors = (0..<4).map {
        LumenStepperStyle.resolve(LumenStepState.resolve(index: $0, currentStep: 2, count: 4), theme: theme).connector
    }
    #expect(connectors == [theme.colors.brand, theme.colors.brand, theme.colors.line, theme.colors.line])
}

// MARK: - Calendar

private func calendarDay(_ theme: LumenTheme = .light, selected: Bool = false, today: Bool = false,
                         outside: Bool = false, selectable: Bool = true, hasEvents: Bool = false,
                         highlighted: Bool = false) -> LumenCalendarDayStyle {
    LumenCalendarDayStyle.resolve(theme: theme, selected: selected, today: today, outside: outside,
                                  selectable: selectable, hasEvents: hasEvents, highlighted: highlighted)
}

@Test func calendarDaysResolveRestingOutsideAndTodayStates() {
    let colors = LumenTheme.light.colors
    #expect(calendarDay() == LumenCalendarDayStyle(fill: .clear, foreground: colors.ink, weight: .regular,
                                                   todayMarker: nil, eventMarker: nil, opacity: 1))
    #expect(calendarDay(outside: true).foreground == colors.inkMuted)
    let today = calendarDay(today: true)
    #expect(today.foreground == colors.ink)
    #expect(today.weight == .semibold)
    #expect(today.todayMarker == colors.brand)
    // Today keeps ink even when it falls outside the visible month.
    #expect(calendarDay(today: true, outside: true).foreground == colors.ink)
}

@Test func calendarSelectionUsesTheSolidBrandAndOnBrandMarkers() {
    let colors = LumenTheme.light.colors
    let selected = calendarDay(selected: true, today: true, hasEvents: true, highlighted: true)
    #expect(selected.fill == colors.brandSolid)
    #expect(selected.foreground == colors.onBrand)
    #expect(selected.weight == .semibold)
    #expect(selected.todayMarker == colors.onBrand)
    #expect(selected.eventMarker == colors.onBrand)
    #expect(calendarDay(hasEvents: true).eventMarker == colors.inkMuted)
}

@Test func calendarPressedAndDisabledDaysMatchTheWebStates() {
    let colors = LumenTheme.dark.colors
    #expect(calendarDay(.dark, highlighted: true).fill == colors.surfaceMuted)
    // Unavailable days never highlight and fade to 42%.
    let unavailable = calendarDay(.dark, selectable: false, highlighted: true)
    #expect(unavailable.fill == .clear)
    #expect(unavailable.opacity == 0.42)
}

// MARK: - Tables

@Test func tableColumnsDefaultToStartAndEndAlignmentUsesTabularDigits() {
    #expect(LumenTableColumn(key: "name", label: "Name").align == .start)
    let amount = LumenTableColumn(key: "amount", label: "Amount", sortable: true, align: .end)
    #expect(amount.align == .end)
    #expect(amount.sortable)
    #expect(LumenTableColumn(key: "a", label: "A") != LumenTableColumn(key: "a", label: "A", align: .end))

    #expect(LumenTableAlignmentLayout.resolve(.start) ==
            LumenTableAlignmentLayout(frame: .leading, text: .leading, monospacedDigits: false))
    #expect(LumenTableAlignmentLayout.resolve(.end) ==
            LumenTableAlignmentLayout(frame: .trailing, text: .trailing, monospacedDigits: true))
}

@Test func tableSortIndicatorsShowTheDirectionInTheBrand() {
    let theme = LumenTheme.light
    let colors = theme.colors
    let resting = LumenTableSortIndicator(icon: .chevronsUpDown, iconColor: colors.inkMuted, textColor: colors.inkMuted)
    #expect(LumenTableSortIndicator.resolve(nil, key: "amount", theme: theme) == resting)
    #expect(LumenTableSortIndicator.resolve(.init(key: "name", direction: .ascending), key: "amount", theme: theme) == resting)
    #expect(LumenTableSortIndicator.resolve(.init(key: "amount", direction: .ascending), key: "amount", theme: theme) ==
            LumenTableSortIndicator(icon: .chevronUp, iconColor: colors.brandSolid, textColor: colors.ink))
    #expect(LumenTableSortIndicator.resolve(.init(key: "amount", direction: .descending), key: "amount", theme: theme) ==
            LumenTableSortIndicator(icon: .chevronDown, iconColor: colors.brandSolid, textColor: colors.ink))
}

@Test func tableRowDividersMixTheLineTowardTheSurface() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        #expect(LumenTableMetrics.rowDivider(theme: theme) ==
                lumenColorMix(theme.colors.line, 0.72, theme.colors.surface))
    }
}

// MARK: - Tree

@Test func treeIndentationStepsTwentyPointsAndStopsAfterEightLevels() {
    #expect(LumenTreeIndentation.offset(depth: 0) == 0)
    #expect(LumenTreeIndentation.offset(depth: 1) == 20)
    #expect(LumenTreeIndentation.offset(depth: 8) == 160)
    #expect(LumenTreeIndentation.offset(depth: 9_999) == 160)
    #expect(LumenTreeIndentation.offset(depth: -3) == 0)
    #expect(LumenTreeIndentation.offset(depth: .max) == 160)
}

@Test func treeGuidesRunUnderEachAncestorChevron() {
    #expect(LumenTreeIndentation.guideOffsets(depth: 0).isEmpty)
    #expect(LumenTreeIndentation.guideOffsets(depth: 2) == [15, 35])
    #expect(LumenTreeIndentation.guideOffsets(depth: 50).count == 8)
    #expect(LumenTreeIndentation.guideOffsets(depth: .min).isEmpty)
}

// MARK: - Shared chrome

@Test func quietRowsFillOnlyWhilePressedOrSelected() {
    let theme = LumenTheme.light
    #expect(LumenRowFill.resolve(theme: theme, selected: false, highlighted: false) == .clear)
    #expect(LumenRowFill.resolve(theme: theme, selected: false, highlighted: true) == theme.colors.surfaceMuted)
    #expect(LumenRowFill.resolve(theme: theme, selected: true, highlighted: true) == theme.colors.brandSoft)
}

@Test func segmentedSelectionLiftsWithInkAtTwelvePercent() throws {
    let theme = LumenTheme.light
    let lift = try #require(LumenSegmentedMetrics.selectedShadow(theme: theme))
    #expect(lift == LumenResolvedShadow(color: theme.colors.ink, opacity: 0.12, radius: 1, x: 0, y: 1))
    // Flat appearances and outline themes keep the selected segment flat.
    #expect(LumenSegmentedMetrics.selectedShadow(theme: LumenTheme(colors: LumenColors.light, scheme: .light, appearance: LumenAppearance(elevationScale: 0))) == nil)
    #expect(LumenSegmentedMetrics.selectedShadow(theme: LumenTheme(.signal, scheme: .light)) == nil)
}

@Test func bundledFontsSizeSmallTextStylesBelowBody() {
    let body = lumenBasePointSize(.body)
    #expect(lumenBasePointSize(.footnote) < body)
    #expect(lumenBasePointSize(.subheadline) < body)
    #expect(lumenBasePointSize(.caption2) <= lumenBasePointSize(.caption))
    #expect(lumenBasePointSize(.title3) > lumenBasePointSize(.caption))
}

// MARK: - Public contracts

@Test @MainActor func restyledComponentsKeepTheirPublicInitializers() throws {
    let month = try #require(LumenCalendarDay(year: 2026, month: 3, day: 1))
    let nodes = [LumenTreeNode(id: "root", label: "Root"), LumenTreeNode(id: "leaf", label: "Leaf", parentId: "root")]
    _ = LumenTree("Files", nodes: nodes, expandedIds: .constant(["root"]), selectedIds: .constant(["leaf"]))
    _ = LumenTreeSelect("Team", nodes: nodes, value: .constant("leaf"))
    _ = LumenCascader("Region", nodes: nodes, selectedPath: .constant(["root", "leaf"]), readOnly: true,
                      expandedLabel: "Abierto", collapsedLabel: "Cerrado")
    _ = LumenCommand("Commands", groups: [LumenCommandGroup(id: "g", label: "General", items: [.init(id: "open", label: "Open")])],
                     open: .constant(true), query: .constant(""), activeId: .constant("open"), onSelect: { _ in })
    _ = LumenDataTable("Totals", columns: [.init(key: "amount", label: "Amount", sortable: true, align: .end)],
                       rows: [.init(id: "one", label: "One", cells: ["amount": .init("1,200")])],
                       layout: .scroll, sort: .constant(.init(key: "amount", direction: .descending)),
                       selection: .constant(["one"]))
    _ = LumenCalendar("Dates", visibleMonth: .constant(month), selectedDay: .constant(nil))
}
#endif
