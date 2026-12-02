#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

/// The 8-bit sRGB channels a color resolves to.
private func channels(_ color: Color) throws -> [Int] {
    let value = try #require(LumenRGB(color))
    return [value.red, value.green, value.blue].map { Int($0.rounded()) }
}

// MARK: - Option list

private func option(_ theme: LumenTheme = .light, selected: Bool = false, highlighted: Bool = false,
                    disabled: Bool = false) -> LumenOptionStyle {
    LumenOptionStyle.resolve(theme: theme, selected: selected, highlighted: highlighted, disabled: disabled)
}

@Test func optionRowsRestClearInInkWithoutACheck() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(option(theme) == LumenOptionStyle(fill: .clear, foreground: colors.ink, weight: .regular,
                                                  showsCheck: false, checkColor: colors.brand, opacity: 1))
    }
}

@Test func pressedAndActiveOptionsUseTheNeutralFill() {
    let colors = LumenTheme.light.colors
    let highlighted = option(highlighted: true)
    #expect(highlighted.fill == colors.surfaceMuted)
    #expect(highlighted.foreground == colors.ink)
    #expect(highlighted.weight == .regular)
    #expect(!highlighted.showsCheck)
}

@Test func selectedOptionsTakeTheBrandWithATrailingCheck() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        let selected = LumenOptionStyle(fill: colors.brandSoft, foreground: colors.brand, weight: .medium,
                                        showsCheck: true, checkColor: colors.brand, opacity: 1)
        #expect(option(theme, selected: true) == selected)
        // Selection wins over the pressed highlight.
        #expect(option(theme, selected: true, highlighted: true) == selected)
    }
}

@Test func disabledOptionsFadeWithoutHighlightOrBrand() {
    let colors = LumenTheme.light.colors
    #expect(option(highlighted: true, disabled: true)
        == LumenOptionStyle(fill: .clear, foreground: colors.ink, weight: .regular, showsCheck: false,
                            checkColor: colors.brand, opacity: LumenControlMetrics.disabledOpacity))
    // A disabled selected option keeps its check but drops the brand fill and text.
    let disabledSelected = option(selected: true, disabled: true)
    #expect(disabledSelected.fill == .clear)
    #expect(disabledSelected.foreground == colors.ink)
    #expect(disabledSelected.showsCheck)
    #expect(disabledSelected.opacity == 0.55)
}

@Test func optionListMetricsMatchTheWebList() {
    #expect(LumenOptionListMetrics.surfacePadding == 6)
    #expect(LumenOptionListMetrics.optionVerticalPadding == 10)
    #expect(LumenOptionListMetrics.optionHorizontalPadding == 12)
    #expect(LumenOptionListMetrics.checkSize == 16)
    #expect(LumenOptionListMetrics.headerTracking == 0.04)
    #expect(LumenOptionListMetrics.maxHeight == 256)
}

// MARK: - One-time code

@Test func otpCodesOfSixAndEightSplitIntoTwoHalves() {
    #expect(LumenOTPLayout.groups(length: 6) == [0..<3, 3..<6])
    #expect(LumenOTPLayout.groups(length: 8) == [0..<4, 4..<8])
    #expect(LumenOTPLayout.groups(length: 4) == [0..<4])
    #expect(LumenOTPLayout.groups(length: 7) == [0..<7])
    #expect(LumenOTPLayout.groups(length: 1) == [0..<1])
    #expect(LumenOTPLayout.groups(length: 0).isEmpty)
    #expect(LumenOTPLayout.groups(length: -3).isEmpty)
}

@Test func otpActiveCellFollowsTheEntryAndClampsToTheLastCell() {
    #expect(LumenOTPLayout.activeIndex(filled: 0, length: 6) == 0)
    #expect(LumenOTPLayout.activeIndex(filled: 3, length: 6) == 3)
    #expect(LumenOTPLayout.activeIndex(filled: 6, length: 6) == 5)
    #expect(LumenOTPLayout.activeIndex(filled: .max, length: 6) == 5)
    #expect(LumenOTPLayout.activeIndex(filled: .min, length: 6) == 0)
    #expect(LumenOTPLayout.activeIndex(filled: 2, length: 0) == 0)
}

@Test func otpCellsShowDigitsMasksAndACaretOnlyWhileFocused() {
    let typing = LumenOTPCell.cells(text: "123", length: 6, focused: true, masked: false)
    #expect(typing.map(\.character) == ["1", "2", "3", nil, nil, nil])
    #expect(typing.map(\.active) == [false, false, false, true, false, false])

    #expect(LumenOTPCell.cells(text: "123", length: 6, focused: false, masked: false).allSatisfy { !$0.active })
    #expect(LumenOTPCell.cells(text: "12", length: 4, focused: false, masked: true).map(\.character)
        == [LumenOTPMetrics.maskCharacter, LumenOTPMetrics.maskCharacter, nil, nil])

    // A complete code keeps the caret on its last cell, and extra input never adds cells.
    let complete = LumenOTPCell.cells(text: "12345678", length: 6, focused: true, masked: false)
    #expect(complete.count == 6)
    #expect(complete.map(\.character) == ["1", "2", "3", "4", "5", "6"])
    #expect(complete.map(\.active) == [false, false, false, false, false, true])
    #expect(LumenOTPCell.cells(text: "1", length: 0, focused: true, masked: false).isEmpty)
}

@Test func otpCellsMatchTheWebSegmentStates() throws {
    let theme = LumenTheme.light
    let colors = theme.colors
    let resting = LumenOTPCellStyle.resolve(theme: theme, active: false, invalid: false, disabled: false)
    #expect(resting == LumenOTPCellStyle(
        fill: colors.surface, border: colors.line, borderWidth: 1, haloColor: nil,
        shadow: LumenResolvedShadow(color: colors.ink, opacity: 0.05, radius: 1, x: 0, y: 1),
        foreground: colors.ink, opacity: 1))

    // The caret cell trades the resting shadow for a brand edge and halo.
    let active = LumenOTPCellStyle.resolve(theme: theme, active: true, invalid: false, disabled: false)
    #expect(active.border == colors.brand)
    #expect(active.haloColor == colors.brand)
    #expect(active.shadow == nil)

    let invalid = LumenOTPCellStyle.resolve(theme: theme, active: false, invalid: true, disabled: false)
    #expect(try channels(invalid.border)
        == channels(lumenColorMix(colors.danger, LumenColorMix.invalidBorder, colors.line)))
    #expect(LumenOTPCellStyle.resolve(theme: theme, active: true, invalid: true, disabled: false).border == colors.brand)

    let disabled = LumenOTPCellStyle.resolve(theme: theme, active: true, invalid: false, disabled: true)
    #expect(disabled.haloColor == nil)
    #expect(disabled.border == colors.line)
    #expect(disabled.opacity == LumenControlMetrics.disabledOpacity)

    // Outline themes draw no blurred depth on cells.
    #expect(LumenOTPCellStyle.resolve(theme: LumenTheme(.signal, scheme: .light), active: false, invalid: false,
                                      disabled: false).shadow == nil)
}

@Test func otpMetricsMatchTheWebSegments() {
    #expect(LumenOTPMetrics.maxCellWidth == 40)
    #expect(LumenOTPMetrics.minCellHeight == 44)
    #expect(LumenOTPMetrics.digitSize == 18)
    #expect(LumenOTPMetrics.dashWidth == 8)
    #expect(LumenOTPMetrics.dashHeight == 2)
    #expect(LumenOTPMetrics.dashOpacity == 0.6)
}

// MARK: - Rating

@Test func ratingStarsUseWarningForTheScoreAndTheLineForTheRest() {
    let model = LumenRatingModel(maximum: 5)
    #expect((1...5).map { LumenRatingMetrics.isActive($0, value: 3, model: model) } == [true, true, true, false, false])
    #expect((1...5).allSatisfy { !LumenRatingMetrics.isActive($0, value: 0, model: model) })
    #expect((1...5).allSatisfy { LumenRatingMetrics.isActive($0, value: .max, model: model) })
    #expect(!LumenRatingMetrics.isActive(0, value: 3, model: model))

    for theme in [LumenTheme.light, LumenTheme.dark] {
        #expect(LumenRatingMetrics.starColor(active: true, theme: theme) == theme.colors.warning)
        #expect(LumenRatingMetrics.starColor(active: false, theme: theme) == theme.colors.line)
    }
    #expect(LumenRatingMetrics.starSize == 24)
}

@Test func solidStarsStayCenteredInsideTheirFrame() {
    let bounds = LumenSolidStar().path(in: CGRect(x: 0, y: 0, width: 48, height: 24)).boundingRect
    // The 24-unit star keeps the icon's inset and centers in a wider frame.
    #expect(bounds.minX > 12 && bounds.maxX < 36)
    #expect(bounds.minY > 0 && bounds.maxY < 24)
    #expect(abs(bounds.midX - 24) < 0.01)
}

// MARK: - Stat

@Test func statValuesStayInkBrandOrInkMixedStatusTones() throws {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenStatStyle.resolve(theme: theme, tone: .brand)
            == LumenStatStyle(value: colors.brand, iconFill: colors.brandSoft, icon: colors.brand))

        let neutral = LumenStatStyle.resolve(theme: theme, tone: .neutral)
        #expect(neutral.value == colors.ink)
        #expect(neutral.iconFill == colors.brandSoft)
        #expect(neutral.icon == colors.brand)

        for (tone, hue) in [(LumenMetricTone.success, colors.success), (.warning, colors.warning), (.danger, colors.danger)] {
            let style = LumenStatStyle.resolve(theme: theme, tone: tone)
            #expect(try channels(style.value) == channels(lumenColorMix(hue, 0.55, colors.ink)))
            #expect(try channels(style.iconFill) == channels(lumenColorMix(hue, 0.12, colors.surface)))
            #expect(style.icon == style.value)
        }
    }
    #expect(LumenStatMetrics.padding == 20)
    #expect(LumenStatMetrics.valueSize == 28)
    #expect(LumenStatMetrics.iconTileSize == 32)
    #expect(LumenStatMetrics.valueTracking(.light) == -0.02)
}

// MARK: - Empty and error states

@Test func emptyPanelsMixAQuietDashedBorderAndFill() throws {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        let style = LumenEmptyStateStyle.resolve(theme: theme)
        #expect(try channels(style.border) == channels(lumenColorMix(colors.inkMuted, 0.35, colors.line)))
        #expect(try channels(style.fill) == channels(lumenColorMix(colors.surfaceMuted, 0.55, colors.surface)))
    }
    #expect(LumenStatePanelMetrics.emptyPadding == 32)
    #expect(LumenStatePanelMetrics.emptyCompactPadding == 12)
    #expect(LumenStatePanelMetrics.errorCompactPadding == 20)
    #expect(LumenStatePanelMetrics.errorGap == 20)
}

// MARK: - Disclosure

@Test func disclosureIndicatorIsANeutralCircleThatTurnsOver() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenDisclosureIndicatorStyle.resolve(theme: theme, expanded: false)
            == LumenDisclosureIndicatorStyle(fill: colors.surfaceMuted, icon: colors.inkSoft, rotation: 0))
        #expect(LumenDisclosureIndicatorStyle.resolve(theme: theme, expanded: true).rotation == 180)
    }
    #expect(LumenDisclosureMetrics.headerMinHeight == 56)
    #expect(LumenDisclosureMetrics.inset == 16)
    #expect(LumenDisclosureMetrics.indicatorSize == 32)
}

// MARK: - Composition

@MainActor @Test func selectionAndFeedbackComponentsComposeInEveryState() {
    _ = LumenInputOTP("Code", text: .constant("1234"), length: 8, errorMessage: "Wrong code").body
    _ = LumenInputOTP("Code", text: .constant(""), masked: true).disabled(true)
    _ = LumenStat("Revenue", value: "$12k", detail: "This month", systemName: "chart.bar", tone: .success).body
    _ = LumenStat("Visitors", value: "1,204", density: .compact, tone: .neutral).body
    _ = LumenEmptyState("Nothing here", systemName: "tray", layout: .compact).body
    _ = LumenEmptyState("Nothing here", systemName: "tray", description: "Add an item", layout: .page).body
    _ = LumenErrorState("Offline", kind: .offline, layout: .page).body
    _ = LumenDisclosure("Details", initiallyExpanded: true) { Text(verbatim: "Body") }.body
    _ = LumenRating("Score", value: .constant(4)).body
    _ = LumenChip("Design", removeLabel: "Remove Design", onRemove: {}).body
    _ = LumenAutocomplete("City", query: .constant("bo"), selection: .constant("bogota" as String?),
                          options: [LumenAutocompleteOption(value: "bogota", label: "Bogotá", description: "Colombia"),
                                    LumenAutocompleteOption(value: "boston", label: "Boston", disabled: true)]).body
    _ = LumenMultiSelect("Teams", values: .constant(["one"]), query: .constant(""),
                         options: [LumenAutocompleteOption(value: "one", label: "One")]).body
}
#endif
