#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

@Test func derivedBrandColorsReachSolidControlsInBothSchemes() {
    let night = Color(red: 0.349, green: 0.773, blue: 0.573)
    let day = Color(red: 0.102, green: 0.439, blue: 0.294)
    let theme = LumenNamedTheme.paper.overridingColors { colors, scheme in
        colors.overriding(onBrand: .white).overriding(brandAccent: scheme == .dark ? night : day)
    }
    for scheme in [LumenColorScheme.light, .dark] {
        let active = LumenTheme(theme, scheme: scheme)
        let fill = scheme == .dark ? night : day
        let ink = scheme == .dark ? Color.black : Color.white
        #expect(active.colors.accent == fill)
        #expect(active.colors.brand == fill)
        #expect(active.colors.brandSoft == lumenColorMix(fill, 0.12, active.colors.surface))
        for (enabled, loading, pressed) in [(true, false, false), (true, false, true), (false, true, false)] {
            let state = LumenButtonVisualState.resolve(theme: active, intent: .primary, tone: nil, enabled: enabled,
                                                      loading: loading, hovered: false, pressed: pressed)
            #expect(state.palette.background == fill)
            #expect(state.palette.foreground == ink)
        }
        let disabled = LumenButtonPalette.resolve(theme: active, intent: .primary, tone: nil, enabled: false)
        #expect(disabled.background != fill)
        let badge = LumenBadgePalette.resolve(theme: active, tone: .neutral, variant: .solid)
        #expect(badge.fill == fill)
        #expect(badge.foreground == ink)
        let explicit = active.colors.overriding(brandAccent: night, brandSolid: day, onBrand: .white)
        #expect(explicit.accent == night)
        #expect(explicit.brandSolid == day)
        #expect(explicit.onBrand == Color.white)
    }
}

@Test func progressUsesTheCurrentLocaleAndSuppliesAClampedFractionToTheHost() {
    let progress = LumenProgressValue.resolve(value: 2, max: 3)
    let english = Locale(identifier: "en_US")
    let french = Locale(identifier: "fr_FR")
    #expect(progress.percent(in: english, format: nil) == "67%")
    let localized = progress.percent(in: french, format: nil)
    #expect(localized == (2.0 / 3).formatted(.percent.precision(.fractionLength(0)).locale(french)))
    #expect(localized != progress.percent(in: english, format: nil))
    let over = LumenProgressValue.resolve(value: 7, max: 5)
    let label = over.percent(in: french) { fraction, locale in
        #expect(fraction == 1)
        #expect(locale == french)
        return "Terminé"
    }
    #expect(label == "Terminé")
    #expect(LumenProgressValue.resolve(value: .nan, max: 0).percent(in: english, format: nil) == "0%")
}

@Test func sectionAndStatusActionsMoveBelowTheirTextOnlyWhenNeeded() {
    let regular = LumenInlineActionsLayout(forceStack: false, spacing: 12)
    #expect(!regular.stacks(width: 272, idealWidths: [160, 100]))
    #expect(regular.stacks(width: 271, idealWidths: [160, 100]))
    #expect(regular.stacks(width: 320, idealWidths: [160, 100, 40]))
    #expect(!regular.stacks(width: nil, idealWidths: [160, 100]))
    let accessible = LumenInlineActionsLayout(forceStack: true, spacing: 12)
    #expect(accessible.stacks(width: 800, idealWidths: [160, 100]))
    #expect(!accessible.stacks(width: 200, idealWidths: [160]))
}

@Test @MainActor func resolvedStatusAndActionLabelsPreserveTheHostLanguage() throws {
    let label = LumenTextContent.verbatim("Informe **1**")
    let progress: (Double, Double, String?) -> LumenProgress = LumenProgress.init(value:max:label:)
    _ = progress(3, 4, "Upload").body
    _ = LumenProgress(value: 3).body
    _ = LumenProgress(value: 3, max: 4, label: label) { _, _ in "Tres de cuatro" }.body
    _ = LumenBadge(label, tone: .success).accessory { LumenIcon(systemName: "checkmark") }.body
    _ = LumenStatusBar(label, tone: .warning) { LumenButton("Retry", action: {}) }.body
    _ = LumenButton(label, loading: true, loadingAccessibilityValue: .verbatim("Guardando"), action: {})
        .loadingPresentation(showsSpinner: false).body
    _ = LumenButton(loading: true, action: {}) { LumenSpinner().accessibilityHidden(true) }
        .loadingPresentation(showsSpinner: false, disablesInteraction: false).body
    #if !os(tvOS)
    let url = try #require(URL(string: "https://example.com"))
    _ = LumenShareButton(label, item: url).fullWidth(alignment: .leading).body
    _ = LumenShareButton(label, item: "Informe").fullWidth().body
    _ = LumenShareButton(item: url) { label.text }.fullWidth(alignment: .trailing).body
    #endif
    #if !os(watchOS)
    if #available(tvOS 17, *) {
        _ = LumenMenu(items: [LumenMenuItem("Delete", role: .destructive, action: {})],
                      accessibilityLabel: label) {
            LumenIcon(systemName: "ellipsis")
        }.disabled(true)
    }
    #endif
}

#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
@Test func floatSlidersKeepTheirFinalReachableStep() {
    let tenth = lumenSliderStep(Float(0.1), in: 0...1)
    #expect(LumenSliderMetrics.value(at: 1, in: 0...1, step: tenth) == 1)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: tenth).count == 11)
    let third = lumenSliderStep(Float(0.3), in: 0...1)
    #expect(LumenSliderMetrics.tickFractions(bounds: 0...1, step: third).count == 4)
}

@MainActor @Test func floatSlidersRespectBindingEditsAndCommitOnlyChangedValues() {
    var host: Float = 0.5
    var edits: [String] = []
    let value = Binding(get: { host }, set: { host = $0; edits.append("write") })
    let bridge = lumenSliderBinding(value)
    let configuration = LumenSliderConfiguration.resolve(bounds: 0...1, step: 0.25)
    LumenSliderMetrics.adjustKeyboardValue(bridge, configuration: configuration, direction: .right,
                                           rightToLeft: true, enabled: true) {
        edits.append($0 ? "begin" : "end")
    }
    #expect(host == 0.25)
    bridge.wrappedValue = 0.25
    bridge.wrappedValue = .infinity
    #expect(edits == ["begin", "write", "end"])
    host = 0.75
    #expect(bridge.wrappedValue == 0.75)
    _ = LumenSlider("Gain", value: value, in: 0...1, step: 0.25, tone: .success).body
    _ = LumenSlider("Width", value: .constant(CGFloat(5)), in: 0...10).body
}

@MainActor @Test func sharedFormControlsComposeAtWatchWidths() throws {
    let destination = try #require(URL(string: "https://example.com"))
    let options = [
        LumenSelectionOption("Postal", value: 0),
        LumenSelectionOption("Correo", value: 1, accessibilityValue: .verbatim("Dos cambios")) {
            Label("Correo", systemImage: "envelope")
        },
        LumenSelectionOption("Fax", value: 2, isDisabled: true)
    ]
    #expect(options.map(\.id) == [0, 1, 2])
    #expect(options[1].customLabel != nil)
    #expect(options[2].isDisabled)
    let settings = LumenScreen {
        LumenSettingsSection("Delivery") {
            LumenSettingsRow("Enabled") { LumenToggle(.verbatim("Activo"), isOn: .constant(true)) }
            LumenSettingsLink("Help", destination: destination)
            LumenSettingsNavigationLink("Details") { LumenSearchField(text: .constant("Query")) }
        }
        LumenCheckbox("Reminders", isChecked: .constant(false))
        LumenRadioGroup("Send via", selection: .constant(1), options: options)
        LumenSegmentedControl("Send via", selection: .constant(1), options: options)
        LumenTabs("Send via", selection: .constant(1), options: options) { Text("\($0)") }
        LumenPicker("Send via", selection: .constant(1), style: .segmented) {
            ForEach(options) { Text(verbatim: $0.title).tag($0.id) }
        }
        LumenSlider("Volume", value: .constant(0.5), in: 0...1, valueLabel: "50%")
    }
    _ = settings.body.frame(width: 184).environment(\.locale, Locale(identifier: "es_CO"))
}
#endif

#if os(macOS)
@MainActor @Test func segmentedChoicesStackWhenTheirTitlesCannotFitAndAtAccessibilitySizes() {
    let control = LumenSegmentedControl("Options", selection: .constant(0), options: [
        LumenSelectionOption("Original image", value: 0),
        LumenSelectionOption("Adjusted image", value: 1)
    ], showsLabel: false)
    func height(_ width: CGFloat, _ size: DynamicTypeSize) -> CGFloat {
        NSHostingView(rootView: control.frame(width: width).environment(\.dynamicTypeSize, size)).fittingSize.height
    }
    let wide = height(560, .large)
    #expect(height(144, .large) > wide)
    #expect(height(560, .accessibility3) > wide)
}

@MainActor @Test func busyButtonsCanKeepTheRestingLabelGeometry() {
    let resting = LumenButton("Send", action: {})
    let busy = LumenButton("Send", loading: true, action: {}).loadingPresentation(showsSpinner: false)
    #expect(NSHostingView(rootView: resting.fixedSize()).fittingSize == NSHostingView(rootView: busy.fixedSize()).fittingSize)
    let circle = LumenSkeleton(width: 120, height: 44, shape: .circle)
    #expect(NSHostingView(rootView: circle.fixedSize()).fittingSize == CGSize(width: 44, height: 44))
}
#endif
