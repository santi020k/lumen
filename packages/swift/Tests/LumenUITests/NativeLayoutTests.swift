#if os(macOS)
import AppKit
import SwiftUI
import Testing
@testable import LumenUI

@MainActor
private func measuredSize<Content: View>(of content: Content) -> CGSize {
    NSHostingView(rootView: content.fixedSize()).fittingSize
}

@MainActor
@Test func navigationRailStacksTheSameDestinationsWithTheirTouchTargets() {
    let items = [
        LumenNavigationItem("Inbox", value: 0),
        LumenNavigationItem("Archive", value: 1, badge: .count(8)),
        LumenNavigationItem("Settings", value: 2, disabled: true)
    ]
    let bar = measuredSize(of: LumenNavigationBar(selection: .constant(1), items: items))
    let rail = measuredSize(of: LumenNavigationBar(selection: .constant(1), items: items, orientation: .vertical))
    #expect(rail.height >= 48 * CGFloat(items.count))
    #expect(rail.height > bar.height)
    #expect(rail.width < bar.width)
}

@MainActor
@Test func accessibilityRowsStackIndependentActionsWithinTheirAvailableWidth() {
    let row = LumenListRow {
        LumenAvatar(fallback: "LM")
    } content: {
        Text("Workspace shared with your household")
    } trailing: {
        LumenButton("Review workspace membership", action: {})
    }
    let ordinary = measuredSize(of: row.environment(\.dynamicTypeSize, .large).frame(width: 320))
    let accessible = measuredSize(of: row.environment(\.dynamicTypeSize, .accessibility3).frame(width: 320))

    #expect(accessible.width == 320)
    #expect(accessible.height < ordinary.height)
    #expect(accessible.height < 300)
}

@MainActor
@Test func relatedActionsStackForAccessibilityTextAndFitCompactWidths() {
    let group = LumenButtonGroup {
        LumenButton("Cancel changes", action: {})
        LumenButton("Save workspace", action: {})
    }
    let ordinary = measuredSize(of: group.environment(\.dynamicTypeSize, .large).frame(width: 320))
    let accessible = measuredSize(of: group.environment(\.dynamicTypeSize, .accessibility3).frame(width: 320))

    let compact = measuredSize(of: group.environment(\.dynamicTypeSize, .large).frame(width: 140))
    #expect(compact.width == 140)
    #expect(compact.height > ordinary.height)
    #expect(accessible.width == 320)
    #expect(accessible.height > ordinary.height)
    let cancel = measuredSize(of: LumenButton("Cancel changes", action: {}).environment(\.dynamicTypeSize, .accessibility3))
    let save = measuredSize(of: LumenButton("Save workspace", action: {}).environment(\.dynamicTypeSize, .accessibility3))
    #expect(accessible.height >= cancel.height + save.height)
}

@MainActor
@Test func twoCompactStatsFitAMenuBarWindowAndLongValuesCanWrap() {
    let cellWidth = (360 - LumenStatGroupColumns.gap) / 2
    for scheme in [LumenColorScheme.light, .dark] {
        for spanish in [true, false] {
            let locale = Locale(identifier: spanish ? "es_ES" : "en_US")
            let duration: LocalizedStringKey = spanish ? "Duración" : "Duration"
            let count: LocalizedStringKey = spanish ? "Sesiones" : "Sessions"
            let first = LumenStat(duration, value: "2:15", density: .compact, systemName: "clock")
            let second = LumenStat(count, value: "12", density: .compact)
            let firstSize = measuredSize(of: first.lumenThemeScope(.paper, scheme: scheme).environment(\.locale, locale))
            let secondSize = measuredSize(of: second.lumenThemeScope(.paper, scheme: scheme).environment(\.locale, locale))
            #expect(max(firstSize.width, secondSize.width) <= cellWidth)

            let pair = LumenStatGroup("Activity") {
                first
                second
            }
            .frame(width: 360)
            .lumenThemeScope(.paper, scheme: scheme)
            .environment(\.locale, locale)
            let compact = measuredSize(of: pair)
            #expect(compact.width == 360)
            #expect(compact.height <= max(firstSize.height, secondSize.height) + 1)

            for density in [LumenStatDensity.compact, .default] {
                let value = 1234567890.12.formatted(.currency(code: "EUR").locale(locale))
                let expanded = LumenStat(duration, value: value, density: density)
                    .frame(width: cellWidth)
                    .lumenThemeScope(.paper, scheme: scheme)
                    .environment(\.locale, locale)
                    .environment(\.dynamicTypeSize, .accessibility3)
                let longValue = measuredSize(of: expanded)
                #expect(longValue.height > secondSize.height)
            }
        }
    }
}

@MainActor
@Test func groupedCardsKeepRowTargetsAndDividerThicknessAtNarrowWidths() {
    let options = [LumenSelectionOption("Monthly", value: 1), LumenSelectionOption("Yearly", value: 12)]
    let group = LumenCard(padding: .none) {
        VStack(spacing: 0) {
            ForEach(options) { option in
                if option.id != options.first?.id { LumenDivider() }
                LumenListRow(isSelected: option.id == 1, action: {}) {
                    LumenIcon(systemName: "calendar")
                } content: {
                    LumenText(.verbatim(option.title)).frame(minHeight: 44)
                }
            }
        }
    }
    for size in [DynamicTypeSize.large, .accessibility3] {
        let card = measuredSize(of: group.environment(\.dynamicTypeSize, size).frame(width: 280))
        #expect(card.width == 280)
        #expect(card.height >= 2 * 44 + 1)
    }
    let horizontal = measuredSize(of: LumenDivider().frame(width: 280))
    let vertical = measuredSize(of: LumenDivider(orientation: .vertical).frame(height: 44))
    #expect(horizontal == CGSize(width: 280, height: 1))
    #expect(vertical == CGSize(width: 1, height: 44))
}

@MainActor
@Test func aToastReflowsWithoutDroppingItsActionsOrDismissControl() {
    let toast = LumenToast(.verbatim("Informe sin enviar"), onDismiss: {}, dismissLabel: .verbatim("Cerrar")) {
        LumenButtonGroup {
            LumenButton(.verbatim("Reintentar"), action: {})
            LumenButton(.verbatim("Guardar borrador"), intent: .quiet, action: {})
        }
    }
    let wide = measuredSize(of: toast.frame(width: 700))
    let narrow = measuredSize(of: toast.frame(width: 240))
    let largeText = measuredSize(of: toast.environment(\.dynamicTypeSize, .accessibility3).frame(width: 700))
    #expect(narrow.height > wide.height)
    #expect(largeText.height > wide.height)
}

@MainActor
@Test func sheetCompositionSupportsScrollingAndDismissalPolicies() {
    let content = Text("An editable application-owned form")
    _ = content.lumenSheet(
        isPresented: .constant(true),
        title: "Edit workspace",
        dismissible: false,
        scrollable: true,
        actions: { LumenButton("Save changes", action: {}) }
    ) { content }
    _ = content.lumenSheet(
        isPresented: .constant(true),
        scrollable: false
    ) { List { Text("Application-owned collection") } }

    for textSize: DynamicTypeSize in [.large, .accessibility5] {
        let layout = LumenSheetLayout(
            title: .localizedKey("Edit workspace"),
            description: .localizedKey("Long content remains scrollable"),
            scrollable: true,
            sheetContent: VStack { ForEach(0..<20) { Text("Field \($0)") } },
            actions: LumenButton("Save changes", action: {})
        )
        let size = measuredSize(of: layout.environment(\.dynamicTypeSize, textSize).frame(width: 320, height: 300))
        #expect(size.width == 320)
        #expect(size.height == 300)
    }
}

@MainActor
@Test func sectionCountsPreserveApplicationResolvedMarkdownCharacters() {
    let literal = measuredSize(of: LumenSectionHeader("Items", count: "**3**") { EmptyView() })
    let plain = measuredSize(of: LumenSectionHeader("Items", count: "3") { EmptyView() })

    #expect(literal.width > plain.width)
}

@MainActor
@Test func sheetHeadingsPreserveApplicationResolvedMarkdownCharacters() {
    let literal = measuredSize(of: LumenSheetLayout(
        title: .verbatim("**Status**"), description: nil, scrollable: false,
        sheetContent: EmptyView(), actions: EmptyView()
    ))
    let plain = measuredSize(of: LumenSheetLayout(
        title: .verbatim("Status"), description: nil, scrollable: false,
        sheetContent: EmptyView(), actions: EmptyView()
    ))

    #expect(literal.width > plain.width)
}

@MainActor
@Test func loadingButtonsKeepTheirLabelBesideALeadingSpinner() {
    // As web `.ui-button--loading`: a labelled action keeps its label and gains a leading 1rem spinner
    // at the 0.5rem button gap, while an icon-only action swaps its icon for the spinner in place.
    let spinnerWidth: CGFloat = 16
    for size: LumenControlSize in [.sm, .md, .lg] {
        let idle = measuredSize(of: LumenButton(size: size, action: {}) {
            Label("Connect workspace", systemImage: "link")
        })
        let loading = measuredSize(of: LumenButton(size: size, loading: true, action: {}) {
            Label("Connect workspace", systemImage: "link")
        })

        #expect(idle.width > 0)
        #expect(loading.width == idle.width + spinnerWidth + LumenSpacing.sm)
        #expect(loading.height == idle.height)

        let icon = measuredSize(of: LumenIconButton(systemName: "link", label: "Connect", size: size, action: {}))
        let iconLoading = measuredSize(of: LumenIconButton(systemName: "link", label: "Connect", size: size,
                                                           loading: true, action: {}))
        #expect(icon.width > 0)
        #expect(iconLoading == icon)
    }
}

@MainActor
@Test func compactSlidersRemoveOnlyTheirVisualHeadingSpace() {
    let labelled = measuredSize(of: LumenSlider(
        "Manual minimum",
        value: .constant(1600),
        in: 1000...4000,
        step: 100,
        valueLabel: "1,600 RPM"
    ).frame(width: 240))
    let compact = measuredSize(of: LumenSlider(
        "Manual minimum",
        value: .constant(1600),
        in: 1000...4000,
        step: 100,
        valueLabel: "1,600 RPM",
        showsLabel: false,
        tone: .warning
    ).frame(width: 240))

    #expect(compact.height > 0)
    #expect(compact.height < labelled.height)
    #expect(compact.width == labelled.width)
    _ = LumenSlider("Native value", value: .constant(0.5), in: 0...1, showsLabel: false).body
}

@MainActor
@Test func compactChartsRespectRequestedPlotHeightAndBareFrame() {
    let series = [LumenChartSeries(id: "cpu", label: "CPU", data: [
        LumenChartDatum(id: "a", x: .category("A"), y: 25),
        LumenChartDatum(id: "b", x: .category("B"), y: 50)
    ])]
    let line = measuredSize(of: LumenLineChart(
        label: "CPU history", series: series, showData: false, bare: true, height: 110
    ).frame(width: 320))
    let framed = measuredSize(of: LumenLineChart(
        label: "CPU history", series: series, showData: false, height: 110
    ).frame(width: 320))
    let bar = measuredSize(of: LumenBarChart(
        label: "CPU samples", series: series, showData: false, bare: true, height: 130
    ).frame(width: 320))
    let invalidHeight = measuredSize(of: LumenLineChart(
        label: "CPU history", series: series, showData: false, bare: true, height: .nan
    ).frame(width: 320))

    #expect(line.height == 110)
    #expect(framed.height == line.height + 2 * LumenSpacing.lg)
    #expect(bar.height == 130)
    #expect(invalidHeight.height == 220)
}

@MainActor
@Test func symbolSelectionPublishesTheUpdatedBindingIncludingRepeatedChoice() {
    var selected = "folder"
    var observed: [String] = []
    let binding = Binding(get: { selected }, set: { selected = $0 })
    let picker = LumenSymbolPicker(selectedName: binding, tint: .orange) { name in
        #expect(selected == name)
        observed.append(name)
    }

    picker.select("star")
    picker.select("star")

    #expect(selected == "star")
    #expect(observed == ["star", "star"])
    _ = LumenSymbolPickerButton(
        selectedName: binding, tint: .orange, dismissOnSelection: false, onSelection: { _ in }
    ).body
}
#endif
