import SwiftUI
import Testing
@testable import LumenUI

@Test func themesPreserveTheirRequestedScheme() {
    #expect(LumenTheme.light.scheme == .light)
    #expect(LumenTheme.dark.scheme == .dark)
}

@Test func systemPreferenceFollowsTheHostWithoutEnforcingAnAppearance() {
    #expect(LumenColorScheme.allCases.map(\.rawValue) == ["system", "light", "dark"])
    #expect(LumenColorScheme(rawValue: "system") == .system)
    #expect(LumenColorScheme.system.preferredColorScheme == nil)
    #expect(LumenTheme.system.resolvedPreferredColorScheme(enforceColorScheme: true) == nil)
    for host in [ColorScheme.light, .dark] {
        let expected: LumenColorScheme = host == .dark ? .dark : .light
        #expect(LumenColorScheme.system.resolved(for: host) == expected)
        #expect(LumenColorScheme.light.resolved(for: host) == .light)
        #expect(LumenColorScheme.dark.resolved(for: host) == .dark)
        #expect(LumenTheme.system.resolved(for: host).scheme == expected)
        #expect(LumenTheme.dark.resolved(for: host).scheme == .dark)
        #expect(LumenTheme.light.resolved(for: host).scheme == .light)
    }
}

@Test func systemThemesKeepCustomTreatmentsAndResolveBothPalettes() {
    let named = LumenNamedTheme.aura.overridingColors { colors, scheme in
        colors.overriding(accent: scheme == .dark ? .pink : .purple)
    }
    let custom = LumenTheme(named, scheme: .system, textStyles: LumenTextStyles(title: .headline),
                            fontEnabled: { _ in true })
    let glass = LumenTheme(preset: .glass, scheme: .system, appearance: LumenAppearance(radiusScale: 2))
    let fixed = LumenTheme(colors: LumenColors.light.overriding(brand: .green), scheme: .system)
    for host in [ColorScheme.dark, .light, .dark] {
        let scheme: LumenColorScheme = host == .dark ? .dark : .light
        let resolved = custom.resolved(for: host)
        #expect(resolved.colors.accent == (host == .dark ? .pink : .purple))
        #expect(resolved.textStyles.title == .headline)
        #expect(resolved.fontFamily == named.typography?.family)
        #expect(resolved.named?.motionIntensity == .expressive)
        #expect(resolved.brandGradient?.stops == named.brandGradient?.stops(for: scheme))
        let contrast = resolved.increasingContrast()
        #expect(contrast.colors.line == resolved.colors.inkSoft)
        #expect(contrast.brandGradient == nil)
        #expect(glass.resolved(for: host).appearance.radiusScale == 2)
        #expect(glass.resolved(for: host).colors.canvas == LumenThemePreset.glass.colors(for: scheme).canvas)
        #expect(fixed.resolved(for: host).colors.brand == .green)
        #expect(fixed.resolved(for: host).scheme == scheme)
    }
    #expect(custom.scheme == .system)
}

@MainActor @Test func glassPresetsPreserveStatusRolesAndUseSharedAppearance() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(preset: .glass, scheme: scheme)
        let defaults = scheme == .dark ? LumenColors.dark : LumenColors.light
        #expect(theme.colors.brandSolid == defaults.brandSolid)
        #expect(theme.colors.danger == defaults.danger)
        #expect(theme.appearance.radiusScale == 1.4)
        #expect(theme.appearance.elevationScale == 1)
        #expect(theme.appearance.material == .glass)
        #expect(theme.scheme == scheme)
    }
    let custom = LumenTheme(preset: .glass, scheme: .light,
                            appearance: LumenAppearance(radiusScale: 2, borderWidth: 0))
    #expect(custom.appearance.radiusScale == 2)
    #expect(custom.appearance.borderWidth == 0)
    #expect(LumenTheme(preset: .default, scheme: .light).appearance.material == .solid)
    _ = LumenSurface(material: .glass) { LumenText("Preview") }
    _ = LumenCard(material: .glass) { LumenText("Controls") }
}

@Test func productPalettesAndAppearanceOwnershipRemainApplicationControlled() {
    let defaults = LumenColors.light
    let productPalette = defaults.overriding(
        brand: .red,
        brandSolid: .purple,
        brandSoft: .pink
    )
    let productTheme = LumenTheme(colors: productPalette, scheme: .light)

    #expect(productTheme.colors.brand == .red)
    #expect(productTheme.colors.brandSolid == .purple)
    #expect(productTheme.colors.brandSoft == .pink)
    #expect(productTheme.colors.canvas == defaults.canvas)
    #expect(productTheme.colors.danger == defaults.danger)
    #expect(productTheme.resolvedPreferredColorScheme(enforceColorScheme: true) == .light)
    #expect(productTheme.resolvedPreferredColorScheme(enforceColorScheme: false) == nil)
}

@Test func foundationDimensionsUseNativePoints() {
    #expect(LumenSpacing.lg == 16)
    #expect(LumenRadius.md == 10)
    #expect(LumenRadius.xl == 16)
    #expect(LumenRadius.size2xl == 20)
    #expect(LumenRadius.size3xl == 24)
    #expect(LumenSurfacePadding.xl.value == LumenSpacing.xl)
    #expect(LumenSurfaceRadius.size2xl.value == LumenRadius.size2xl)
    #expect(LumenSurfaceRadius.size3xl.value == LumenRadius.size3xl)
    #expect(LumenMotion.standardDuration == 0.16)
    #expect(LumenMotion.standardEasing == LumenCubicBezier(x1: 0.32, y1: 0.72, x2: 0, y2: 1))
    #expect(LumenMotion.emphasizedEasing == LumenCubicBezier(x1: 0.22, y1: 1, x2: 0.36, y2: 1))
    #expect(LumenElevation.resting == 1)
    #expect(LumenElevation.raised == 3)
    #expect(LumenElevation.overlay == 6)
}

@Test func validationMessagesImplyInvalidStateWithoutReplacingFieldValues() {
    #expect(!LumenValidationState.isInvalid(error: false, errorMessage: nil))
    #expect(LumenValidationState.isInvalid(error: true, errorMessage: nil))
    #expect(LumenValidationState.isInvalid(error: false, errorMessage: "Required"))
    #expect(LumenValidationState.message(error: true, errorMessage: nil) == "Invalid value")
    #expect(LumenValidationState.message(error: false, errorMessage: "Required") == "Required")
}

@Test func chartFoundationsMatchSharedLightAndDarkTokens() {
    #expect(LumenChartColors.light.series1 == LumenColors.light.brand)
    #expect(LumenChartColors.dark.series1 == LumenColors.dark.brand)
    #expect(LumenChartMetrics.seriesStrokeWidth == 2)
    #expect(LumenChartMetrics.areaOpacity == 0.18)
}

@Test func chartSummariesReportAvailableAndMissingValues() {
    let series = LumenChartSeries(
        id: "views",
        label: "Views",
        data: [
            LumenChartDatum(id: "a", x: .category("A"), y: 2),
            LumenChartDatum(id: "b", x: .category("B"), y: nil),
            LumenChartDatum(id: "c", x: .category("C"), y: 8)
        ]
    )
    let summary = LumenChartSummary.resolve(series: [series])

    #expect(summary.availablePointCount == 2)
    #expect(summary.missingPointCount == 1)
    #expect(summary.minimum == 2)
    #expect(summary.maximum == 8)
    #expect(summary.spokenDescription.contains("1 missing value"))
}

@Test func chartSummariesTreatNonfiniteAndEmptyValuesAsMissing() {
    let nonfinite = LumenChartSeries(
        id: "quality",
        label: "Quality",
        data: [
            LumenChartDatum(id: "negative", x: .number(-1), y: -8),
            LumenChartDatum(id: "nan", x: .number(0), y: .nan),
            LumenChartDatum(id: "infinite", x: .number(1), y: .infinity)
        ]
    )
    let summary = LumenChartSummary.resolve(series: [nonfinite])
    let empty = LumenChartSummary.resolve(series: [])

    #expect(summary.availablePointCount == 1)
    #expect(summary.missingPointCount == 2)
    #expect(summary.minimum == -8)
    #expect(summary.maximum == -8)
    #expect(empty.spokenDescription == "No chart data available.")
}

@Test func chartsExcludeNonfiniteNumericCategoriesFromMarksAndReadableData() {
    let series = LumenChartSeries(
        id: "quality",
        label: "Quality",
        data: [
            LumenChartDatum(id: "finite", x: .number(1), y: 8),
            LumenChartDatum(id: "nan", x: .number(.nan), y: 10),
            LumenChartDatum(id: "infinite", x: .number(.infinity), y: 12)
        ]
    )
    let summary = LumenChartSummary.resolve(series: [series])

    #expect(lumenChartCategories([series]) == [.number(1)])
    #expect(lumenDataWithValidX(series.data).map(\.id) == ["finite"])
    #expect(summary.availablePointCount == 1)
    #expect(summary.missingPointCount == 0)
}

@MainActor
@Test func everyChartAcceptsMissingDataAndReadableFallbackConfiguration() {
    let series = LumenChartSeries(
        id: "values",
        label: "Values",
        data: [LumenChartDatum(id: "missing", x: .category("Missing"), y: nil)]
    )
    let range = [LumenRangeDatum(id: "range", x: .category("Today"), low: nil, high: 10)]
    let heatmap = [LumenHeatmapDatum(id: "cell", column: "Mon", row: "AM", value: nil)]
    let selection = Binding<LumenChartSelection?>.constant(nil)

    _ = LumenSparkline(label: "Trend", values: [])
    _ = LumenLineChart(label: "Line", series: [series], selection: selection)
    _ = LumenBarChart(label: "Bar", series: [series], selection: selection)
    _ = LumenPieChart(label: "Pie", series: series, selection: selection)
    _ = LumenScatterChart(label: "Scatter", series: [series], selection: selection)
    _ = LumenRangeChart(label: "Range", data: range, showData: true)
    _ = LumenHeatmap(label: "Heatmap", data: heatmap, showData: true)
    _ = LumenComboChart(label: "Combo", series: [series], selection: selection)
}

@Test func heatmapsOmitUnavailableMarksWhileKeepingSourceDataReadable() {
    let data = [
        LumenHeatmapDatum(id: "finite", column: "Mon", row: "AM", value: 8),
        LumenHeatmapDatum(id: "missing", column: "Tue", row: "AM", value: nil),
        LumenHeatmapDatum(id: "infinite", column: "Wed", row: "AM", value: .infinity)
    ]

    #expect(lumenAvailableHeatmapData(data).map(\.id) == ["finite"])
}

@Test func pieChartsOmitNonPositiveAndUnavailableSlices() {
    let data = [
        LumenChartDatum(id: "positive", x: .category("Positive"), y: 8),
        LumenChartDatum(id: "zero", x: .category("Zero"), y: 0),
        LumenChartDatum(id: "negative", x: .category("Negative"), y: -2),
        LumenChartDatum(id: "missing", x: .category("Missing"), y: nil)
    ]

    #expect(lumenAvailablePieData(data).map(\.id) == ["positive"])
}

@Test func scatterDataLabelsExposeBubbleSize() {
    let series = LumenChartSeries(id: "quality", label: "Quality", data: [])
    let datum = LumenChartDatum(id: "aug", x: .number(1), y: 98, size: 64)
    let negativeDatum = LumenChartDatum(id: "invalid-size", x: .number(2), y: 95, size: -64)

    #expect(lumenChartDataLabel(series: series, datum: datum, includeSize: true).contains("Size: 64"))
    #expect(
        lumenChartDataLabel(series: series, datum: negativeDatum, includeSize: true)
            .contains("Size: Not available")
    )
    #expect(lumenScatterSymbolSize(64) == 64)
    #expect(lumenScatterSymbolSize(-64) == 36)
}

@Test func lineAndRangeChartsSplitAtMissingCategories() {
    let categories: [LumenChartX] = [.category("Monday"), .category("Tuesday"), .category("Wednesday")]
    let series = LumenChartSeries(
        id: "temperature",
        label: "Temperature",
        data: [
            LumenChartDatum(id: "mon", x: categories[0], y: 4),
            LumenChartDatum(id: "tue", x: categories[1], y: nil),
            LumenChartDatum(id: "wed", x: categories[2], y: 8)
        ]
    )
    let ranges = [
        LumenRangeDatum(id: "mon", x: categories[0], low: 2, high: 6),
        LumenRangeDatum(id: "tue", x: categories[1], low: nil, high: 7),
        LumenRangeDatum(id: "wed", x: categories[2], low: 5, high: 10)
    ]

    #expect(
        lumenSegmentedLineData(series: series, categories: categories).map(\.segmentID)
            == ["temperature:0", "temperature:1"]
    )
    #expect(lumenSegmentedRangeData(ranges).map(\.segmentID) == ["range:0", "range:1"])
}

@Test func rangeChartsExcludeMissingAndNonFiniteIntervals() {
    let ranges = [
        LumenRangeDatum(id: "finite", x: .category("Monday"), low: 2, high: 6),
        LumenRangeDatum(id: "missing", x: .category("Tuesday"), low: nil, high: 7),
        LumenRangeDatum(id: "infinite", x: .category("Wednesday"), low: 5, high: .infinity)
    ]

    #expect(lumenAvailableRangeData(ranges).map(\.id) == ["finite"])
}

@Test func chartCategoriesAlignSparseSeriesByIdentity() {
    let january = LumenChartX.category("January")
    let february = LumenChartX.category("February")
    let revenue = LumenChartSeries(
        id: "revenue",
        label: "Revenue",
        data: [
            LumenChartDatum(id: "jan", x: january, y: 10),
            LumenChartDatum(id: "feb", x: february, y: 20)
        ],
        mark: .bar
    )
    let margin = LumenChartSeries(
        id: "margin",
        label: "Margin",
        data: [LumenChartDatum(id: "feb-margin", x: february, y: 5)],
        mark: .line
    )

    #expect(lumenChartCategories([revenue, margin]) == [january, february])
    #expect(
        lumenSegmentedLineData(series: margin, categories: [january, february]).map(\.point.id)
            == ["feb-margin"]
    )
}

@Test func buttonMetricsAdaptToDesktopAndMobileInputs() {
    #expect(LumenButtonMetrics.resolve(.sm, density: .compact).minHeight == 28)
    #expect(LumenButtonMetrics.resolve(.md, density: .compact).minHeight == 32)
    #expect(LumenButtonMetrics.resolve(.lg, density: .compact).minHeight == 40)
    #expect(LumenButtonMetrics.resolve(.sm, density: .regular).minHeight == 36)
    #expect(LumenButtonMetrics.resolve(.md, density: .regular).minHeight == 44)
    #expect(LumenButtonMetrics.resolve(.lg, density: .regular).minHeight == 48)
}

@MainActor
@Test func cardsAndStatusBarsAcceptProductSurfaceConfiguration() {
    _ = LumenCard(variant: .muted) {
        Text("Compatible card")
    }
    _ = LumenCard(padding: .lg, radius: .size2xl) {
        Text("Product card")
    }
    _ = LumenStatusBar("Compatible", tone: .neutral)
    _ = LumenStatusBar("Ready", tone: .success, systemName: "checkmark.seal.fill")
    _ = Text("Themed").lumenTheme(.light)
    _ = Text("Product themed").lumenTheme(.light, applyTint: false)
}

@Test func iconMetricsStayConsistentAndAccessible() {
    #expect(LumenIconButtonMetrics.resolve(.sm, density: .compact).touchTarget == 28)
    #expect(LumenIconButtonMetrics.resolve(.md, density: .compact).touchTarget == 32)
    #expect(LumenIconButtonMetrics.resolve(.lg, density: .compact).touchTarget == 40)
    #expect(LumenIconButtonMetrics.resolve(.sm, density: .regular).iconSize == .sm)
    #expect(LumenIconButtonMetrics.resolve(.sm, density: .regular).touchTarget == 44)
    #expect(LumenIconButtonMetrics.resolve(.md, density: .regular).touchTarget == 44)
    #expect(LumenIconButtonMetrics.resolve(.lg, density: .regular).touchTarget == 52)
}

@Test func progressValuesAreFiniteAndClamped() {
    #expect(LumenProgressValue.resolve(value: 120, max: 100).value == 100)
    #expect(LumenProgressValue.resolve(value: -10, max: 0) == LumenProgressValue(max: 100, value: 0))
    #expect(LumenProgressValue.resolve(value: .nan, max: .nan) == LumenProgressValue(max: 100, value: 0))
}

@Test func avatarDimensionsMatchTheSharedContract() {
    #expect(LumenAvatarSize.sm.dimension == 32)
    #expect(LumenAvatarSize.md.dimension == 40)
    #expect(LumenAvatarSize.lg.dimension == 56)
}

@MainActor
@Test func roundedAvatarsUseABoundedThemeRadius() {
    #expect(LumenAvatarSize.md.cornerRadius(rounded: false, themeRadius: 12) == 20)
    #expect(LumenAvatarSize.md.cornerRadius(rounded: true, themeRadius: 12) == 10)
    #expect(LumenAvatarSize.sm.cornerRadius(rounded: true, themeRadius: 40) == 8)
    #expect(LumenAvatarSize.lg.cornerRadius(rounded: true, themeRadius: -4) == 0)
    #expect(LumenAvatarSize.lg.cornerRadius(rounded: true, themeRadius: .nan) == 14)
    #expect(LumenAvatarSize.md.cornerRadius(rounded: true, themeRadius: LumenTheme.light.surfaceRadius(.md)) < 20)

    _ = LumenAvatar(fallback: "LM")
    _ = LumenAvatar(image: Image(systemName: "person"), fallback: "LM", size: .lg, label: "Lumen", rounded: true)
}

@MainActor
@Test func progressSegmentsAreBoundedAndDefaultToAPlainTrack() {
    #expect(LumenProgressSegments.count(1) == 1)
    #expect(LumenProgressSegments.count(0) == 1)
    #expect(LumenProgressSegments.count(-8) == 1)
    #expect(LumenProgressSegments.count(Int.max) == 24)
    #expect(LumenProgressSegments.count(Int.min) == 1)
    #expect(LumenProgressSegments.count(5) == 5)
    #expect(LumenProgressSegments.gap(width: 200, count: 1) == 0)
    #expect(LumenProgressSegments.gap(width: 200, count: 5) == 3)
    // A narrow track shrinks the gap so cells stay at least as wide as it.
    #expect(LumenProgressSegments.gap(width: 47, count: 24) == 1)
    #expect(LumenProgressSegments.cellWidth(width: 47, count: 24) == 1)
    for width in [0, -10, CGFloat.nan, .infinity] as [CGFloat] {
        #expect(LumenProgressSegments.gap(width: width, count: 4) == 0)
        #expect(LumenProgressSegments.fillExtent(fraction: 0.5, width: width, count: 4) == 0)
    }

    _ = LumenProgress(value: 40)
    _ = LumenProgress(value: 40, max: 100, label: "Upload", segments: 6)
    _ = LumenProgress(value: 1, max: 3, label: .verbatim("Steps"), segments: 3) { fraction, _ in "\(fraction)" }
}

@Test func segmentedProgressFillsCellsContinuously() {
    // Four 47.75-point cells with 3-point gaps on a 200-point track.
    let width: CGFloat = 200
    #expect(LumenProgressSegments.cellWidth(width: width, count: 4) == 47.75)
    #expect(LumenProgressSegments.fillExtent(fraction: 0, width: width, count: 4) == 0)
    #expect(LumenProgressSegments.fillExtent(fraction: 1, width: width, count: 4) == width)
    // A whole cell ends where the next cell starts, so no partial cell shows.
    #expect(LumenProgressSegments.fillExtent(fraction: 0.25, width: width, count: 4) == 50.75)
    // Half of the third cell.
    let halfThirdCellExtent: CGFloat = 2 * 50.75 + 47.75 / 2
    #expect(LumenProgressSegments.fillExtent(fraction: 0.625, width: width, count: 4) == halfThirdCellExtent)
    #expect(LumenProgressSegments.fillExtent(fraction: .nan, width: width, count: 4) == 0)
    #expect(LumenProgressSegments.fillExtent(fraction: 2, width: width, count: 4) == width)
    // One segment matches the plain track.
    #expect(LumenProgressSegments.fillExtent(fraction: 0.4, width: width, count: 1) == 80)

    var previous: CGFloat = -1
    for step in 0...96 {
        let extent = LumenProgressSegments.fillExtent(fraction: Double(step) / 96, width: width, count: 4)
        #expect(extent >= previous)
        previous = extent
    }
}

@Test func navigationBadgesCapVisibleCountsAndRetainAccessibleValues() {
    let badge = LumenNavigationBadge.count(128)

    #expect(badge.displayText == "99+")
    #expect(badge.spokenLabel == "128 new items")
    #expect(LumenNavigationBadge.dot().displayText == nil)
}

@Test func navigationSelectionSeparatesChangesFromReselection() {
    var changes: [String] = []
    var reselectionEvents: [String] = []

    dispatchLumenNavigationSelection(
        itemValue: "search",
        selectedValue: "home",
        onValueChange: { changes.append($0) },
        onReselect: { reselectionEvents.append($0) }
    )
    dispatchLumenNavigationSelection(
        itemValue: "home",
        selectedValue: "home",
        onValueChange: { changes.append($0) },
        onReselect: { reselectionEvents.append($0) }
    )

    #expect(changes == ["search"])
    #expect(reselectionEvents == ["home"])
}

@Test func graphicDimensionsMatchTheSharedContract() {
    #expect(LumenGraphicSize.sm.dimension == 160)
    #expect(LumenGraphicSize.md.dimension == 240)
    #expect(LumenGraphicSize.lg.dimension == 320)
}

@Test func backdropAndIllustrationMetricsMatchTheSharedContract() {
    #expect(LumenBackdropIntensity.subtle.opacity == 0.4)
    #expect(LumenBackdropIntensity.medium.opacity == 0.68)
    #expect(LumenBackdropIntensity.strong.opacity == 1)
    #expect(LumenIllustrationSize.sm.dimension == 96)
    #expect(LumenIllustrationSize.md.dimension == 128)
    #expect(LumenIllustrationSize.lg.dimension == 176)
}

@Test func imagePresentationUsesSharedFitAndRadiusContracts() {
    #expect(LumenImageFit.contain.contentMode == .fit)
    #expect(LumenImageFit.cover.contentMode == .fill)
    #expect(LumenImageRadius.none.value == 0)
    #expect(LumenImageRadius.sm.value == LumenRadius.sm)
    #expect(LumenImageRadius.md.value == LumenRadius.md)
    #expect(LumenImageRadius.lg.value == LumenRadius.lg)
    #expect(LumenImageRadius.full.value == LumenRadius.full)
}

#if os(iOS) || os(macOS) || os(visionOS)
@Test func sliderConfigurationRejectsInvalidSteps() {
    let bounds = 0.0...100.0

    #expect(LumenSliderConfiguration.resolve(bounds: bounds, step: 5).step == 5)
    #expect(LumenSliderConfiguration.resolve(bounds: bounds, step: 0).step == nil)
    #expect(LumenSliderConfiguration.resolve(bounds: bounds, step: -.infinity).step == nil)
    #expect(LumenSliderConfiguration.resolve(bounds: bounds, step: .nan).step == nil)
}

@Test func dateFieldBoundsClampValuesWithoutChangingUnboundedDates() {
    let lowerBound = Date(timeIntervalSince1970: 1_000)
    let upperBound = Date(timeIntervalSince1970: 2_000)
    let before = Date(timeIntervalSince1970: 500)
    let after = Date(timeIntervalSince1970: 2_500)

    #expect(LumenDateFieldBounds.closed(lowerBound...upperBound).clamped(before) == lowerBound)
    #expect(LumenDateFieldBounds.closed(lowerBound...upperBound).clamped(after) == upperBound)
    #expect(LumenDateFieldBounds.from(lowerBound).clamped(before) == lowerBound)
    #expect(LumenDateFieldBounds.through(upperBound).clamped(after) == upperBound)
    #expect(LumenDateFieldBounds.unbounded.clamped(after) == after)
}

@Test func dateRangesClampBothValuesAndPreventAnEndBeforeTheStart() {
    let lowerBound = Date(timeIntervalSince1970: 1_000)
    let upperBound = Date(timeIntervalSince1970: 2_000)
    let reversed = resolveLumenDateRange(
        start: Date(timeIntervalSince1970: 1_750),
        end: Date(timeIntervalSince1970: 1_500),
        bounds: .closed(lowerBound...upperBound)
    )
    let outside = resolveLumenDateRange(
        start: Date(timeIntervalSince1970: 500),
        end: Date(timeIntervalSince1970: 2_500),
        bounds: .closed(lowerBound...upperBound)
    )

    #expect(reversed.start == reversed.end)
    #expect(outside.start == lowerBound)
    #expect(outside.end == upperBound)
}
#endif

#if os(macOS)
@Test func shortcutsUseMacModifierGlyphsAndSpecialKeyNames() {
    let shortcut = LumenShortcut(
        keyCode: 123,
        modifiers: [.control, .shift]
    )

    #expect(shortcut.display == "⌃⇧←")
}

@Test func commonSymbolsHaveStableUniqueIdentifiers() {
    let symbols = LumenSymbolOption.common

    #expect(!symbols.isEmpty)
    #expect(Set(symbols.map(\.id)).count == symbols.count)
    #expect(symbols.allSatisfy { !$0.category.isEmpty && !$0.label.isEmpty && !$0.name.isEmpty })
}
#endif

@Test func namedThemesResolvePaletteTypeShapesAndComponentActionsIndependently() {
    for scheme in [LumenColorScheme.light, .dark] {
        let site = LumenTheme(.santi020k, scheme: scheme, fontEnabled: { _ in true })
        #expect(site.actionFill == site.colors.ink)
        #expect(site.actionForeground == site.colors.surface)
        #expect(site.statusText(site.colors.danger) == (scheme == .light ? site.colors.ink : site.colors.danger))
        #expect(site.statusText(site.colors.success) == (scheme == .light ? site.colors.ink : site.colors.success))
        #expect(site.statusText(site.colors.warning) == (scheme == .light ? site.colors.ink : site.colors.warning))
        #expect(site.successForeground == (scheme == .light ? site.colors.onBrand : site.colors.canvas))
        #expect(site.actionFill != site.linkForeground)
        #expect(site.linkForeground == site.colors.brand)
        #expect(site.chartColors.series1 == site.chartColors.sequentialMid)
        #expect(site.chartColors.series1 == site.chartColors.divergingPositive)
        #expect(site.chartColors.series2 == site.colors.accent)
        #expect(site.chartColors.sequentialHigh == site.colors.brandSolid)
        #expect(site.increasingContrast().colors.line == site.colors.inkSoft)

        let paper = LumenTheme(.paper, scheme: scheme)
        #expect(paper.surfaceRadius(.lg) < site.surfaceRadius(.lg))
        #expect(paper.controlRadius < site.controlRadius)
        #expect(paper.actionFill == paper.colors.brandSolid)
        #expect(paper.textStyles.title != site.textStyles.title)
        // Paper keeps the system body font; santi020k sets bundled Inter, as the site does.
        #expect(paper.textStyles.body == LumenTextStyles().body)
        #expect(site.textStyles.body == lumenCustomFont("Inter", .body, weight: .regular))
        let baseChart = scheme == .dark ? LumenChartColors.dark : LumenChartColors.light
        #expect(paper.chartColors.series1 == baseChart.series1)

        let classic = LumenTheme(.classic, scheme: scheme)
        #expect(classic.actionFill == classic.colors.brandSolid)
        #expect(paper.controlRadius < classic.controlRadius)

        // Studio reaches ink actions through its solid brand, so its action text stays on-brand.
        let studio = LumenTheme(.studio, scheme: scheme)
        #expect(studio.actionFill == studio.colors.ink)
        #expect(studio.actionForeground == studio.colors.onBrand)
        #expect(studio.controlRadius < classic.controlRadius)
    }
}

@Test func applicationsSupplyBothPalettesAndRetainTheirOwnTypography() {
    let harbor = LumenNamedTheme.paper.overridingColors { palette, scheme in
        palette.overriding(accent: scheme == .dark ? .mint : .teal)
    }
    let theme = LumenTheme(harbor, scheme: .dark, textStyles: LumenTextStyles(title: .headline))
    #expect(theme.colors.accent == .mint)
    #expect(theme.colors.danger == LumenTheme(.paper, scheme: .dark).colors.danger)
    #expect(theme.controlRadius == LumenTheme(.paper, scheme: .dark).controlRadius)
    #expect(theme.textStyles.title == .headline)
    #expect(theme.actionFill == theme.colors.brandSolid)
}


@Test func customSuccessButtonForegroundSurvivesPaletteDerivationInBothSchemes() {
    let named = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark,
                                lightOnSuccess: .black, darkOnSuccess: .white, lightStatusText: .purple)
    let derived = named.overridingColors { colors, _ in colors.overriding(accent: .teal) }
    #expect(LumenTheme(derived, scheme: .light).successForeground == .black)
    #expect(LumenTheme(derived, scheme: .dark).successForeground == .white)
    #expect(LumenTheme(derived, scheme: .light).statusText(.red) == .purple)
    #expect(LumenTheme(derived, scheme: .dark).statusText(.red) == .red)
    #expect(LumenTheme.light.successForeground == LumenColors.light.onBrand)
}

@Test func defaultLinksUseAccentSeparatelyFromSolidActions() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(preset: .default, scheme: scheme)
        #expect(theme.linkForeground == theme.colors.brand)
        #expect(theme.linkForeground != theme.actionFill)
        #expect(theme.actionFill == theme.colors.brandSolid)
    }
}
