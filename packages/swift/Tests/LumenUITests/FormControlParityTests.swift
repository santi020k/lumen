#if os(iOS) || os(macOS) || os(visionOS)
import Foundation
import SwiftUI
import Testing
@testable import LumenUI

@Test func switchKnobRemainsInsideTrackAndContrastsInBothSchemes() {
    #expect(LumenSwitchMetrics.knobSize + 2 * LumenSwitchMetrics.knobInset == LumenSwitchMetrics.trackHeight)
    #expect(LumenSwitchMetrics.travel + LumenSwitchMetrics.knobSize + 2 * LumenSwitchMetrics.knobInset == LumenSwitchMetrics.trackWidth)
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let checked = LumenSwitchPalette.resolve(theme: theme, isOn: true)
        #expect(checked.track == theme.colors.brandSolid)
        #expect(checked.knob == theme.colors.onBrand)
        #expect(checked.track != checked.knob)
        #expect(LumenSwitchPalette.resolve(theme: theme, isOn: false).knobShadow == nil)
    }
}

private let switchNamedThemes: [String: LumenNamedTheme] = [
    "paper": .paper, "luminous": .luminous, "voltage": .voltage, "signal": .signal, "classic": .classic,
    "studio": .studio, "mono": .mono, "aura": .aura, "dots": .dots, "santi020k": .santi020k
]

/// The WCAG contrast ratio between two opaque colors.
private func switchContrast(_ first: Color, _ second: Color) throws -> Double {
    func luminance(_ color: Color) throws -> Double {
        let rgb = try #require(LumenRGB(color))
        let channels = [rgb.red, rgb.green, rgb.blue].map { channel in
            let value = channel / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    let (a, b) = (try luminance(first), try luminance(second))
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)
}

/// The generated source lists every theme, so a new one must join the contrast test below.
@Test func switchContrastMeasuresEveryPackagedTheme() throws {
    let package = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    let source = try String(contentsOf: package.appending(path: "Sources/LumenUI/NamedThemes.generated.swift"),
                            encoding: .utf8)
    let packaged = source.matches(of: #/static let (\w+) = LumenNamedTheme\(/#).map { String($0.1) }
    #expect(Set(switchNamedThemes.keys) == Set(packaged))
}

/// WCAG 1.4.11 asks for 3:1 between a control's parts and what they sit on.
@Test func uncheckedSwitchKeepsItsKnobAndEdgeAtThreeToOneInEveryTheme() throws {
    for scheme in [LumenColorScheme.light, .dark] {
        let named = switchNamedThemes.map { ($0.key, LumenTheme($0.value, scheme: scheme)) }
        for (name, theme) in [("default", scheme == .dark ? LumenTheme.dark : .light)] + named {
            let colors = theme.colors
            let off = LumenSwitchPalette.resolve(theme: theme, isOn: false)
            #expect(off.knob == colors.inkMuted)
            #expect(off.border == colors.inkMuted)
            #expect(off.track == colors.surfaceStrong)
            #expect(try switchContrast(off.knob, off.track) >= 3, "\(name) \(scheme) knob")
            for background in [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong] {
                #expect(try switchContrast(off.border, background) >= 3, "\(name) \(scheme) edge")
            }

            let on = LumenSwitchPalette.resolve(theme: theme, isOn: true)
            #expect(try switchContrast(on.knob, on.track) >= 3, "\(name) \(scheme) checked knob")
        }
    }
}

/// On and off differ by where the knob sits, not only by color.
@Test func switchStatesDifferByKnobPosition() {
    #expect(LumenSwitchMetrics.travel >= LumenSwitchMetrics.knobSize / 2)
}

@Test func sliderTonesUseTheInstalledPaletteAndMuteWhenDisabled() {
    for theme in [LumenTheme.light, LumenTheme.dark,
                  LumenTheme(colors: LumenColors.dark.overriding(warning: .purple), scheme: .dark)] {
        let colors = theme.colors
        let tones: [(LumenMetricTone, Color)] = [
            (.brand, colors.brand), (.accent, colors.accent), (.neutral, colors.inkMuted),
            (.success, colors.success), (.warning, colors.warning), (.danger, colors.danger)
        ]
        for (tone, color) in tones {
            #expect(LumenSliderMetrics.activeColor(theme: theme, tone: tone, enabled: true) == color)
            #expect(LumenSliderMetrics.activeColor(theme: theme, tone: tone, enabled: true, overrideColor: .pink) == .pink)
            #expect(LumenSliderMetrics.activeColor(theme: theme, tone: tone, enabled: false, overrideColor: .pink) == colors.inkMuted)
            #expect(LumenSliderMetrics.activeColor(theme: theme, tone: tone, enabled: false) == colors.inkMuted)
        }
    }
}

@Test func sliderTicksStaySparseAndRespectReachableSteps() {
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...100, step: 1).isEmpty)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: nil).isEmpty)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: .nan).isEmpty)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: 0).isEmpty)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...10, step: 2) == [0, 0.2, 0.4, 0.6, 0.8, 1])
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...0.3, step: 0.1).count == 4)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: 0.3).count == 4)
}

@Test func sliderKeyboardAllowsSystemArrowFlagsButRejectsShortcutModifiers() {
    let shortcutModifiers: EventModifiers = [.command, .control, .option, .shift]
    let systemModifiers = EventModifiers.all.subtracting(shortcutModifiers)
    #expect(LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: []))
    #expect(LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: .numericPad))
    #expect(LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: [.numericPad, .capsLock]))
    #expect(LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: systemModifiers))
    for modifier in [EventModifiers.command, .control, .option, .shift] {
        #expect(!LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: modifier))
        #expect(!LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: systemModifiers.union(modifier)))
    }
}

@Test func sliderKeyboardArrowsFollowVisualDirectionAndReachableSteps() {
    for rightToLeft in [false, true] {
        #expect(LumenSliderMetrics.keyboardValue(50, in: 0...100, step: 10, direction: .right,
                                                rightToLeft: rightToLeft) == (rightToLeft ? 40 : 60))
        #expect(LumenSliderMetrics.keyboardValue(50, in: 0...100, step: 10, direction: .left,
                                                rightToLeft: rightToLeft) == (rightToLeft ? 60 : 40))
        #expect(LumenSliderMetrics.keyboardValue(50, in: 0...100, step: 10, direction: .up,
                                                rightToLeft: rightToLeft) == 60)
        #expect(LumenSliderMetrics.keyboardValue(50, in: 0...100, step: 10, direction: .down,
                                                rightToLeft: rightToLeft) == 40)
    }
    #expect(LumenSliderMetrics.keyboardValue(85, in: 5...96, step: 10, direction: .right, rightToLeft: false) == 95)
    #expect(LumenSliderMetrics.keyboardValue(95, in: 5...96, step: 10, direction: .right, rightToLeft: false) == 95)
    #expect(LumenSliderMetrics.keyboardValue(5, in: 5...96, step: 10, direction: .left, rightToLeft: false) == 5)
    #expect(LumenSliderMetrics.keyboardValue(3, in: 3...3, step: nil, direction: .up, rightToLeft: false) == 3)
}

@Test func continuousSliderKeyboardMovementUsesOnePercentWithoutOverflow() {
    let next = LumenSliderMetrics.keyboardValue(0, in: -10...10, step: nil, direction: .right, rightToLeft: false)
    #expect(abs(next - 0.2) < 1e-12)
    let upper = Double.greatestFiniteMagnitude
    #expect(LumenSliderMetrics.keyboardValue(upper, in: (upper / 2)...upper, step: nil,
                                            direction: .right, rightToLeft: false) == upper)
}

@MainActor
@Test func sliderKeyboardUpdatesBalanceEditingAndRespectDisabledAndBoundaryStates() {
    var value = 10.0
    var events: [String] = []
    let binding = Binding(get: { value }, set: { value = $0; events.append("value") })
    let configuration = LumenSliderConfiguration.resolve(bounds: 0...20, step: 10)
    func adjust(_ direction: LumenSliderMetrics.KeyboardDirection, enabled: Bool = true) {
        LumenSliderMetrics.adjustKeyboardValue(binding, configuration: configuration, direction: direction,
                                               rightToLeft: false, enabled: enabled) {
            events.append($0 ? "begin" : "end")
        }
    }
    adjust(.right, enabled: false)
    #expect(value == 10)
    #expect(events.isEmpty)
    adjust(.right)
    #expect(value == 20)
    #expect(events == ["begin", "value", "end"])
    events = []
    adjust(.right)
    #expect(value == 20)
    #expect(events.isEmpty)
    adjust(.left)
    #expect(value == 10)
    #expect(events == ["begin", "value", "end"])
}

@Test func sliderTouchMappingMirrorsAndPreservesVerticalScrolling() {
    for rtl in [false, true] {
        for fraction in [0.0, 0.25, 0.5, 1.0] {
            let x = LumenSliderMetrics.thumbCenter(fraction: fraction, width: 220, rightToLeft: rtl)
            #expect(LumenSliderMetrics.fraction(atX: x, width: 220, rightToLeft: rtl) == fraction)
        }
    }
    #expect(LumenSliderMetrics.value(at: -1, in: 10...20, step: 2) == 10)
    #expect(LumenSliderMetrics.value(at: 2, in: 10...20, step: 2) == 20)
    #expect(LumenSliderMetrics.value(at: .nan, in: 10...20, step: 2) == 10)
    #expect(LumenSliderMetrics.dragAxis(translation: CGSize(width: 2, height: 3)) == nil)
    #expect(LumenSliderMetrics.dragAxis(translation: CGSize(width: 8, height: 2)) == .horizontal)
    #expect(LumenSliderMetrics.dragAxis(translation: CGSize(width: 2, height: 8)) == .vertical)
}

@Test func segmentedControlPreservesShortLabelsBeforeCompressingLongOnes() {
    #expect(LumenSegmentedLayout.widths(natural: [40, 100, 60], available: 240, spacing: 4) == [40, 100, 60])
    #expect(LumenSegmentedLayout.widths(natural: [40, 100, 60], available: 168, spacing: 4) == [40, 60, 60])
    #expect(LumenSegmentedLayout.widths(natural: [], available: 0, spacing: 4).isEmpty)
    #expect(LumenSegmentedLayout.widths(natural: [40, 60], available: 0, spacing: 4) == [0, 0])
}

@MainActor
@Test func badgeVariantsKeepSoftDefaultAndAccessibleSolidColors() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        #expect(LumenBadgePalette.resolve(theme: theme, tone: .neutral) ==
                LumenBadgePalette.resolve(theme: theme, tone: .neutral, variant: .soft))
        let solid = LumenBadgePalette.resolve(theme: theme, tone: .neutral, variant: .solid)
        #expect(solid.fill == theme.colors.brandSolid)
        #expect(solid.foreground == theme.colors.onBrand)
        let outline = LumenBadgePalette.resolve(theme: theme, tone: .success, variant: .outline)
        #expect(outline.fill == .clear)
        #expect(outline.foreground == LumenBadgePalette.resolve(theme: theme, tone: .success).foreground)
    }
    _ = LumenBadge("Live", tone: .success, variant: .solid).body
    _ = LumenEmptyState("No projects", systemName: "tray", illustration: .empty).body
}

@MainActor
@Test func calendarMonthHeadingsUseTheRequestedLocale() throws {
    let day = try #require(LumenCalendarDay(key: "2026-07-31"))
    #expect(lumenCalendarMonthLabel(day, locale: Locale(identifier: "en_US")) == "July 2026")
    #expect(lumenCalendarMonthLabel(day, locale: Locale(identifier: "es_CO")) == "julio de 2026")
    _ = LumenCalendar("Month", visibleMonth: .constant(day), selectedDay: .constant(nil),
                      formatMonth: { "Custom \($0.month)" }).body
}

@MainActor
@Test func mixedCheckboxActivationAlwaysSelects() {
    #expect(lumenCheckboxNextValue(isChecked: false, isIndeterminate: true))
    #expect(lumenCheckboxNextValue(isChecked: true, isIndeterminate: true))
    #expect(lumenCheckboxNextValue(isChecked: false, isIndeterminate: false))
    #expect(!lumenCheckboxNextValue(isChecked: true, isIndeterminate: false))
    _ = LumenCheckbox("Mixed selection", isChecked: .constant(false), isIndeterminate: true).body
}

@MainActor
@Test func readOnlyAndDisabledTextBindingsRejectEditsButObserveHostChanges() {
    var value = "Original"
    let host = Binding(get: { value }, set: { value = $0 })
    for (readOnly, enabled) in [(true, true), (false, false), (true, false)] {
        let input = lumenEditableTextBinding(host, readOnly: readOnly, enabled: enabled)
        input.wrappedValue = "Ignored"
        #expect(value == "Original")
        value = "Host update"
        #expect(input.wrappedValue == "Host update")
        value = "Original"
    }
    lumenEditableTextBinding(host, readOnly: false, enabled: true).wrappedValue = "Editable"
    #expect(value == "Editable")
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: true, invalid: false, readOnly: true, disabled: false)
        #expect(chrome.haloColor == nil)
        #expect(chrome.foreground == theme.colors.ink)
    }
    _ = LumenTextField("Read only", text: host, readOnly: true).body
    _ = LumenTextarea("Read only", text: host, readOnly: true).body
}
#endif
