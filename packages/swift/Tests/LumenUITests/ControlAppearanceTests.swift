#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

private let appearanceThemes: [LumenTheme] = [.light, .dark]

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
