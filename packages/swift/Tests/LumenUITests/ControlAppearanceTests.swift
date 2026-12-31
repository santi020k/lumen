#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

private let appearanceThemes: [LumenTheme] = [.light, .dark]

@Test func radioTilesFillAnOrphanedLastRow() {
    let layout = LumenRadioTileLayout(minimum: 132)
    let widths = layout.widths(count: 3, available: 320)
    #expect(widths[0] == widths[1])
    #expect(widths[0] * 2 + LumenSpacing.sm == 320)
    #expect(widths[2] == 320)
    #expect(layout.widths(count: 2, available: 240) == [240, 240])
}

@Test func controlAppearanceCaseNamesMatchOtherPlatforms() {
    #expect(LumenCheckboxAppearance.allCases.map(\.rawValue) == ["solid", "tinted", "outlined", "compact"])
    #expect(LumenRadioGroupAppearance.allCases.map(\.rawValue) == ["ring", "solid", "trailing", "row"])
    #expect(LumenTabsAppearance.allCases.map(\.rawValue) == ["track", "underline", "pill"])
    #expect(LumenSegmentedControlAppearance.allCases.map(\.rawValue) == ["compact", "fill", "icons"])
    #expect(LumenToggleAppearance.allCases.map(\.rawValue) == ["standard", "compact", "icon"])
    #expect(LumenToggleGroupAppearance.allCases.map(\.rawValue) == ["connected", "separated", "pill"])
    #expect(LumenSliderAppearance.allCases.map(\.rawValue) == ["continuous", "stepped", "labeled"])
    #expect(LumenRatingAppearance.allCases.map(\.rawValue) == ["stars", "hearts", "numbers"])
    #expect(LumenTextFieldAppearance.allCases.map(\.rawValue) == ["outlined", "filled", "minimal"])
}

@Test func defaultCheckboxMarkKeepsItsSolidFill() {
    for theme in appearanceThemes {
        let empty = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: nil, marked: false, enabled: true)
        #expect(empty.border == theme.colors.inkMuted)
        #expect(empty.fill == theme.colors.surface)
        let disabled = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: nil, marked: false, enabled: false)
        #expect(disabled.border == theme.colors.line)
        let checked = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: nil, marked: true, enabled: true)
        #expect(checked.fill == theme.colors.brandSolid)
        #expect(checked.glyph == theme.colors.onBrand)
    }
}

@Test func checkboxAppearancesStrengthenOnlyTheEnabledEmptyEdge() {
    for theme in appearanceThemes {
        for appearance in LumenCheckboxAppearance.allCases {
            let enabled = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: appearance, marked: false,
                                                             enabled: true)
            #expect(enabled.border == theme.colors.inkMuted)
            let disabled = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: appearance, marked: false,
                                                              enabled: false)
            #expect(disabled.border == theme.colors.line)
        }
    }
}

@Test func checkboxAppearancesDrawDistinctMarkedStates() {
    let theme = LumenTheme.light
    let solid = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: .solid, marked: true, enabled: true)
    let tinted = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: .tinted, marked: true, enabled: true)
    let outlined = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: .outlined, marked: true, enabled: true)
    let compact = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: .compact, marked: true, enabled: true)
    #expect(tinted.fill == theme.colors.brandSoft)
    #expect(tinted.glyph == theme.colors.brand)
    #expect(outlined.fill == theme.colors.surface)
    #expect(outlined.border == theme.colors.brandSolid)
    #expect(compact == solid)
    #expect(solid.fill != tinted.fill)
    #expect(solid.fill != outlined.fill)
}

@Test func mixedCheckboxActivationStillSelects() {
    #expect(lumenCheckboxNextValue(isChecked: false, isIndeterminate: true))
    #expect(lumenCheckboxNextValue(isChecked: true, isIndeterminate: true))
    #expect(!lumenCheckboxNextValue(isChecked: true, isIndeterminate: false))
}

@Test func onlyRowRadioGroupsDrawRowsAndTintTheSelectedRow() {
    let theme = LumenTheme.light
    for appearance in [nil, .ring, .solid, .trailing] as [LumenRadioGroupAppearance?] {
        #expect(LumenRadioRowPalette.resolve(theme: theme, appearance: appearance, selected: true) == nil)
    }
    let selected = LumenRadioRowPalette.resolve(theme: theme, appearance: .row, selected: true)
    let rest = LumenRadioRowPalette.resolve(theme: theme, appearance: .row, selected: false)
    #expect(selected?.fill == theme.colors.brandSoft)
    #expect(selected?.border == theme.colors.brand)
    #expect(rest?.fill == theme.colors.surface)
    #expect(rest?.border == theme.colors.line)
}

@Test func tabAppearancesResolveSelectionPalettes() {
    let theme = LumenTheme.light
    let base = LumenSelectionInteractionPalette.resolve(theme: theme, trackFill: theme.colors.surface, selected: true,
                                                        enabled: true, hovered: false, pressed: false)
    #expect(LumenTabSelectionPalette.resolve(theme: theme, appearance: .track, base: base, selected: true) == base)
    let underline = LumenTabSelectionPalette.resolve(theme: theme, appearance: .underline, base: base, selected: true)
    #expect(underline.fill == .clear)
    #expect(underline.foreground == theme.colors.ink)
    let pill = LumenTabSelectionPalette.resolve(theme: theme, appearance: .pill, base: base, selected: true)
    #expect(pill.fill == theme.colors.brandSoft)
    #expect(pill.foreground == theme.colors.brand)
    let rest = LumenSelectionInteractionPalette.resolve(theme: theme, trackFill: theme.colors.surface, selected: false,
                                                        enabled: true, hovered: false, pressed: false)
    #expect(LumenTabSelectionPalette.resolve(theme: theme, appearance: .pill, base: rest, selected: false) == rest)
}

@Test func segmentedAppearancesKeepTheDefaultGeometryAndHitTarget() {
    let standard = LumenSegmentedMetrics.Option.resolve(nil)
    #expect(standard.minHeight == LumenSegmentedMetrics.optionMinHeight)
    #expect(standard.horizontalPadding == LumenSegmentedMetrics.optionHorizontalPadding)
    #expect(LumenSegmentedMetrics.Option.resolve(.fill) == standard)
    let compact = LumenSegmentedMetrics.Option.resolve(.compact)
    #expect(compact.minHeight < standard.minHeight)
    #expect(compact.minHeight + 2 * compact.hitOutset == standard.minHeight + 2 * standard.hitOutset)
    let icons = LumenSegmentedMetrics.Option.resolve(.icons)
    #expect(icons.minWidth == icons.minHeight)
    #expect(icons.horizontalPadding == icons.verticalPadding)
}

@Test func compactSwitchKeepsTheKnobInsideItsTrack() {
    #expect(LumenSwitchMetrics.Size.resolve(nil) == LumenSwitchMetrics.Size.resolve(.standard))
    #expect(LumenSwitchMetrics.Size.resolve(.icon) == LumenSwitchMetrics.Size.resolve(.standard))
    let standard = LumenSwitchMetrics.Size.resolve(nil)
    #expect(standard.trackWidth == LumenSwitchMetrics.trackWidth)
    #expect(standard.knobInset == LumenSwitchMetrics.knobInset)
    let compact = LumenSwitchMetrics.Size.resolve(.compact)
    #expect(compact.trackWidth < standard.trackWidth)
    #expect(compact.knobSize + 2 * compact.knobInset == compact.trackHeight)
}

@Test func separatedAndPillToggleGroupItemsDrawTheirOwnEdge() {
    let theme = LumenTheme.light
    #expect(LumenToggleGroupItemPalette.border(theme: theme, appearance: nil, active: false) == .clear)
    #expect(LumenToggleGroupItemPalette.border(theme: theme, appearance: .connected, active: false) == .clear)
    #expect(LumenToggleGroupItemPalette.border(theme: theme, appearance: .separated, active: false) == theme.colors.line)
    #expect(LumenToggleGroupItemPalette.border(theme: theme, appearance: .pill, active: false) == theme.colors.line)
    #expect(LumenToggleGroupItemPalette.border(theme: theme, appearance: .pill, active: true)
        == theme.colors.brand.opacity(0.28))
}

@Test func sliderAppearancesReuseTheStepTickRule() {
    #expect(LumenSliderMetrics.showsTicks(nil))
    #expect(LumenSliderMetrics.showsTicks(.stepped))
    #expect(LumenSliderMetrics.showsTicks(.labeled))
    #expect(!LumenSliderMetrics.showsTicks(.continuous))
    #expect(LumenSliderMetrics.showsBoundLabels(.labeled))
    #expect(!LumenSliderMetrics.showsBoundLabels(nil))
    #expect(!LumenSliderMetrics.showsBoundLabels(.stepped))
}

@Test func ratingAppearancesResolveColors() {
    let theme = LumenTheme.light
    #expect(LumenRatingMetrics.heartColor(active: true, theme: theme) == theme.colors.danger)
    #expect(LumenRatingMetrics.heartColor(active: false, theme: theme) == theme.colors.line)
    let chosen = LumenRatingMetrics.numberColors(selected: true, theme: theme)
    #expect(chosen.fill == theme.colors.brandSolid)
    #expect(chosen.text == theme.colors.onBrand)
    let other = LumenRatingMetrics.numberColors(selected: false, theme: theme)
    #expect(other.border == theme.colors.line)
    #expect(other.text == theme.colors.ink)
}

@Test func textFieldAppearancesMapToFieldVariants() {
    #expect(LumenTextFieldAppearance.outlined.fieldVariant == .outline)
    #expect(LumenTextFieldAppearance.filled.fieldVariant == .filled)
    #expect(LumenTextFieldAppearance.minimal.fieldVariant == .underline)
}

@Test func swiftVariantCaseNamesAreStable() {
    #expect(LumenCheckboxMarkShape.allCases.map(\.rawValue) == ["square", "rounded", "circular"])
    #expect(LumenCheckboxLayout.allCases.map(\.rawValue) == ["inline", "card", "row"])
    #expect(LumenRadioGroupLayout.allCases.map(\.rawValue) == ["vertical", "horizontal", "tiles"])
    #expect(LumenTabsLabelStyle.allCases.map(\.rawValue) == ["title", "icon", "iconAndTitle"])
}

@Test func checkboxMarkShapesKeepTheDefaultBoxAndRoundTheOthers() {
    #expect(LumenCheckIndicatorPalette.cornerRadius(.square, side: 18, compact: false) == 4)
    #expect(LumenCheckIndicatorPalette.cornerRadius(.square, side: 16, compact: true) == 3)
    #expect(LumenCheckIndicatorPalette.cornerRadius(.rounded, side: 18, compact: false) == 6)
    #expect(LumenCheckIndicatorPalette.cornerRadius(.circular, side: 18, compact: false) == 9)
}

@Test func emptyRadioRingsMatchTheStrongerCheckboxEdge() {
    for theme in appearanceThemes {
        #expect(LumenRadioIndicatorStyle.emptyBorder(theme, enabled: true) == theme.colors.inkMuted)
        #expect(LumenRadioIndicatorStyle.emptyBorder(theme, enabled: false) == theme.colors.line)
        let checkbox = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: nil, marked: false, enabled: true)
        #expect(LumenRadioIndicatorStyle.emptyBorder(theme, enabled: true) == checkbox.border)
    }
}

@Test func selectableCardsAndTilesTintOnlyWhenSelected() {
    let theme = LumenTheme.light
    #expect(LumenSelectionFramePalette.resolve(theme: theme, framed: false, selected: true) == nil)
    let selected = LumenSelectionFramePalette.resolve(theme: theme, framed: true, selected: true)
    let rest = LumenSelectionFramePalette.resolve(theme: theme, framed: true, selected: false)
    #expect(selected?.fill == theme.colors.brandSoft)
    #expect(selected?.border == theme.colors.brand)
    #expect(rest?.fill == theme.colors.surface)
    #expect(rest?.border == theme.colors.line)
}

@Test func softPillTabsDrawAFaintBrandEdgeAndBadgesFollowSelection() {
    let theme = LumenTheme.light
    let base = LumenSelectionInteractionPalette.resolve(theme: theme, trackFill: theme.colors.surface, selected: true,
                                                        enabled: true, hovered: false, pressed: false)
    let pill = LumenTabSelectionPalette.resolve(theme: theme, appearance: .pill, base: base, selected: true)
    #expect(pill.border == LumenTabSelectionPalette.pillEdge(theme))
    #expect(pill.border != .clear)
    #expect(LumenTabBadgePalette.resolve(theme: theme, selected: true).fill == theme.colors.brandSolid)
    #expect(LumenTabBadgePalette.resolve(theme: theme, selected: true).foreground == theme.colors.onBrand)
    #expect(LumenTabBadgePalette.resolve(theme: theme, selected: false).fill == theme.colors.surfaceStrong)
}

@Test func overflowCuesShowOnlyOnEdgesWithHiddenContent() {
    #expect(LumenOverflowEdges.resolve(contentMinX: 0, contentWidth: 200, viewportWidth: 300)
        == LumenOverflowEdges(left: false, right: false))
    #expect(LumenOverflowEdges.resolve(contentMinX: 0, contentWidth: 500, viewportWidth: 300)
        == LumenOverflowEdges(left: false, right: true))
    #expect(LumenOverflowEdges.resolve(contentMinX: -100, contentWidth: 500, viewportWidth: 300)
        == LumenOverflowEdges(left: true, right: true))
    #expect(LumenOverflowEdges.resolve(contentMinX: -200, contentWidth: 500, viewportWidth: 300)
        == LumenOverflowEdges(left: true, right: false))
    #expect(LumenOverflowEdges.resolve(contentMinX: .nan, contentWidth: 500, viewportWidth: 300)
        == LumenOverflowEdges(left: false, right: false))
}

@MainActor @Test func steppedSlidersDrawAndLabelTheSnappedValue() {
    #expect(LumenSliderMetrics.displayedValue(63, in: 0...100, step: 10) == 60)
    #expect(LumenSliderMetrics.displayedValue(66, in: 0...100, step: 10) == 70)
    #expect(LumenSliderMetrics.displayedValue(63, in: 0...100, step: nil) == 63)
    #expect(LumenSliderMetrics.displayedValue(140, in: 0...100, step: 10) == 100)
    #expect(LumenSlider.displayedValue(72, in: 0...100, step: 10) == 70)
    #expect(LumenSlider.displayedValue(72, in: 0...100, step: -1) == 72)
}

@Test func numericRatingsMarkOnlyTheChosenNumber() {
    let model = LumenRatingModel()
    let numbers = (1...5).filter { LumenRatingMetrics.isHighlighted($0, value: 4, model: model, appearance: .numbers) }
    #expect(numbers == [4])
    let stars = (1...5).filter { LumenRatingMetrics.isHighlighted($0, value: 4, model: model, appearance: .stars) }
    #expect(stars == [1, 2, 3, 4])
    #expect((1...5).allSatisfy { !LumenRatingMetrics.isHighlighted($0, value: 0, model: model, appearance: .numbers) })
}

@MainActor @Test func optionBadgesDropEmptyText() {
    let option = LumenSelectionOption("Inbox", value: "inbox")
    #expect(option.badgeText == nil)
    #expect(option.badge("3").badgeText == "3")
    #expect(option.badge("").badgeText == nil)
    #expect(option.badge("3").badge(nil).badgeText == nil)
    #expect(option.iconView == nil)
    #expect(option.icon { Text(verbatim: "*") }.iconView != nil)
}

/// The SwiftUI variants are modifiers, so every existing initializer keeps its signature.
@MainActor @Test func swiftVariantsComposeWithExistingInitializers() {
    var checked = false
    var choice = "a"
    var text = ""
    let isChecked = Binding(get: { checked }, set: { checked = $0 })
    let selection = Binding(get: { choice }, set: { choice = $0 })
    let field = Binding(get: { text }, set: { text = $0 })
    let options = [LumenSelectionOption("A", value: "a").badge("2"), LumenSelectionOption("B", value: "b")]

    _ = LumenCheckbox("Accept", isChecked: isChecked).markShape(.circular).layout(.card)
    _ = LumenCheckbox("Accept", isChecked: isChecked, description: "Detail", appearance: .tinted).layout(.row)
    _ = LumenRadioGroup("Plan", selection: selection, options: options).layout(.tiles)
    _ = LumenRadioGroup("Plan", selection: selection, options: options, appearance: .row).layout(.horizontal)
    _ = LumenTabs("Sections", selection: selection, options: options) { Text($0) }.tabLabels(.iconAndTitle).fillsWidth()
    _ = LumenTextField("Name", text: field).persistentLabel(placeholder: "Ada")
}

/// Existing call sites, including trailing closures, compile unchanged next to the new parameter.
@MainActor @Test func appearanceParametersKeepExistingCallSitesSourceCompatible() {
    var checked = false
    var choice = "a"
    var on = false
    var level = 0.5
    var score = 3
    var text = ""
    var pressed: Set<String> = []
    let isChecked = Binding(get: { checked }, set: { checked = $0 })
    let selection = Binding(get: { choice }, set: { choice = $0 })
    let isOn = Binding(get: { on }, set: { on = $0 })
    let value = Binding(get: { level }, set: { level = $0 })
    let rating = Binding(get: { score }, set: { score = $0 })
    let field = Binding(get: { text }, set: { text = $0 })
    let group = Binding(get: { pressed }, set: { pressed = $0 })
    let options = [LumenSelectionOption("A", value: "a"), LumenSelectionOption("B", value: "b")]
    let items = [LumenSelectionCardOption(id: "a", label: "A")]

    _ = LumenCheckbox("Accept", isChecked: isChecked)
    _ = LumenCheckbox("Accept", isChecked: isChecked, isIndeterminate: true, appearance: .tinted)
    _ = LumenRadioGroup("Plan", selection: selection, options: options)
    _ = LumenRadioGroup("Plan", selection: selection, options: options, appearance: .row)
    _ = LumenTabs("Sections", selection: selection, options: options) { Text($0) }
    _ = LumenTabs("Sections", selection: selection, options: options, appearance: .underline) { Text($0) }
    _ = LumenSegmentedControl("View", selection: selection, options: options)
    _ = LumenSegmentedControl("View", selection: selection, options: options, showsLabel: false, appearance: .fill)
    _ = LumenToggle(isOn: isOn) { Text("Wi-Fi") }
    _ = LumenToggle(isOn: isOn, appearance: .icon) { Text("Wi-Fi") }
    _ = LumenToggle("Wi-Fi", isOn: isOn, appearance: .compact)
    _ = LumenToggleGroup("Format", selection: group, items: items)
    _ = LumenToggleGroup("Format", selection: group, items: items, appearance: .pill)
    _ = LumenSlider("Volume", value: value, in: 0...1) { _ in }
    _ = LumenSlider("Volume", value: value, in: 0...1, step: 0.1, appearance: .labeled) { _ in }
    _ = LumenSlider("Volume", value: value, in: 0...1, tone: .success, appearance: .continuous)
    _ = LumenRating("Score", value: rating) { "\($0) of \($1)" }
    _ = LumenRating("Score", value: rating, appearance: .hearts) { "\($0) of \($1)" }
    _ = LumenTextField("Name", text: field)
    _ = LumenTextField("Name", text: field, appearance: .minimal, characterLimit: 20)
}
#endif
