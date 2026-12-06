#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

@Test func statusIconsFollowTheSharedToneMap() {
    #expect(LumenStatusIcon.resolve(.accent) == .info)
    #expect(LumenStatusIcon.resolve(.brand) == .info)
    #expect(LumenStatusIcon.resolve(.danger) == .octagonX)
    #expect(LumenStatusIcon.resolve(.neutral) == .circle)
    #expect(LumenStatusIcon.resolve(.success) == .circleCheck)
    #expect(LumenStatusIcon.resolve(.warning) == .triangleExclamationPoint)
}

@Test func bannerVariantsDefaultToTheirToneIcons() {
    let variants: [LumenBannerVariant] = [.accent, .default, .destructive, .success, .warning]

    #expect(variants.map { LumenStatusIcon.resolve($0.metricTone) }
        == [.info, .info, .octagonX, .circleCheck, .triangleExclamationPoint])
}

@Test func navigationItemsResolveCatalogAndSystemIconsBySelection() {
    let catalog = LumenNavigationItem("Home", value: 1, icon: .house, selectedIcon: .houseHeart)
    #expect(catalog.icon == .house)
    #expect(catalog.systemName == nil)
    #expect(catalog.iconSource(selected: false) == .catalog(.house))
    #expect(catalog.iconSource(selected: true) == .catalog(.houseHeart))

    let unselectedOnly = LumenNavigationItem("Inbox", value: 2, icon: .inbox)
    #expect(unselectedOnly.selectedIcon == nil)
    #expect(unselectedOnly.iconSource(selected: true) == .catalog(.inbox))

    let system = LumenNavigationItem("Home", value: 1, systemName: "house", selectedSystemName: "house.fill")
    #expect(system.icon == nil)
    #expect(system.iconSource(selected: false) == .system("house"))
    #expect(system.iconSource(selected: true) == .system("house.fill"))

    let selectedSystemOnly = LumenNavigationItem("Saved", value: 4, selectedSystemName: "bookmark.fill")
    #expect(selectedSystemOnly.iconSource(selected: false) == nil)
    #expect(selectedSystemOnly.iconSource(selected: true) == .system("bookmark.fill"))

    #expect(LumenNavigationItem("Plain", value: 3).iconSource(selected: true) == nil)
}

@MainActor @Test func catalogIconInitializersSitBesideSymbolInitializers() {
    _ = LumenEmptyState("No results", icon: .searchX).body
    _ = LumenEmptyState("No results", icon: .searchX, description: "Try another term", layout: .compact) {
        LumenButton("Clear filters") {}
    }.body
    _ = LumenEmptyState("Nothing here", systemName: "tray").body
    _ = LumenBanner("Saved", icon: .circleCheck, variant: .success).body
    _ = LumenBanner("Heads up", variant: .warning, onDismiss: {}).body
    _ = LumenStat("Revenue", value: "$12k", icon: .chartLine, tone: .success).body
    _ = LumenStat("Revenue", value: "$12k", detail: "This month", density: .compact, icon: .chartLine).body
    _ = LumenGauge("Storage", value: 40, valueLabel: "40%", icon: .hardDrive).body
    _ = LumenStatusBar("Ready", tone: .success, icon: .badgeCheck).body
    _ = LumenStatusBar("Syncing", icon: .refreshCw) { Text("2 of 3") }.body
    _ = LumenMenuItem("Archive", icon: .archive, disabled: true, action: {})
    _ = LumenMenuItem("Delete", icon: .trash, role: .destructive, action: {})
    _ = Image(lumenIcon: .house)
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor @Test func settingsRowsAcceptCatalogIcons() {
    _ = LumenSettingsRow("Privacy", description: "No data collected", icon: .shieldCheck) { EmptyView() }.body
    _ = LumenSettingsRow("Privacy", systemName: "hand.raised") { EmptyView() }.body
}

@Test func searchClearButtonStaysInsideRegularAndCompactFields() {
    let regular = LumenSearchFieldMetrics.resolve(fieldHeight: LumenButtonMetrics.resolve(.md, density: .regular).minHeight)
    #expect(regular.clearVisualSize == LumenQuietControlMetrics.ghostIconSize)
    #expect(regular.clearOverhang == 0)

    let compact = LumenSearchFieldMetrics.resolve(fieldHeight: LumenButtonMetrics.resolve(.md, density: .compact).minHeight)
    #expect(compact.clearVisualSize == 24)
    // The 44-point hit target overhangs the 32-point field by 6 points on each side.
    #expect(compact.clearOverhang == 6)
}
#endif

#if os(macOS)
private enum IconRenderError: Error { case image, context, color }

/// Device RGB bytes of a view rendered at 2x, as the timeline parity test reads them.
private struct RenderedPixels {
    let width: Int
    let height: Int
    let bytes: [UInt8]

    func rgb(x: Int, y: Int) -> [Int] {
        let offset = (y * width + x) * 4
        return (0..<3).map { Int(bytes[offset + $0]) }
    }

    func count(matching target: [Int], columns: Range<Int>, rows: Range<Int>) -> Int {
        var matches = 0
        for y in rows where y < height {
            for x in columns where x < width && isClose(rgb(x: x, y: y), target) { matches += 1 }
        }
        return matches
    }
}

@MainActor private func render(_ view: some View) throws -> RenderedPixels {
    let renderer = ImageRenderer(content: view)
    renderer.scale = 2
    guard let image = renderer.cgImage else { throw IconRenderError.image }
    var pixels = [UInt8](repeating: 0, count: image.width * image.height * 4)
    try pixels.withUnsafeMutableBytes { bytes in
        guard let context = CGContext(data: bytes.baseAddress, width: image.width, height: image.height,
            bitsPerComponent: 8, bytesPerRow: image.width * 4, space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue)
        else { throw IconRenderError.context }
        context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    }
    return RenderedPixels(width: image.width, height: image.height, bytes: pixels)
}

private func rgb(_ color: Color) throws -> [Int] {
    guard let target = NSColor(color).usingColorSpace(.deviceRGB) else { throw IconRenderError.color }
    return [target.redComponent, target.greenComponent, target.blueComponent].map { Int(($0 * 255).rounded()) }
}

private func isClose(_ pixel: [Int], _ target: [Int]) -> Bool {
    zip(pixel, target).allSatisfy { abs($0 - $1) <= 3 }
}

@MainActor @Test func radioIndicatorDrawsTheWebRingAndDot() throws {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let selected = try render(LumenRadioIndicator(selected: true).environment(\.lumenTheme, theme))
        let clear = try render(LumenRadioIndicator(selected: false).environment(\.lumenTheme, theme))
        // An 18-point mark at 2x: the center dot, a point on the ring, and the clear well.
        #expect(isClose(selected.rgb(x: 18, y: 18), try rgb(theme.colors.onBrand)))
        #expect(isClose(selected.rgb(x: 29, y: 18), try rgb(theme.colors.brandSolid)))
        #expect(isClose(clear.rgb(x: 18, y: 18), try rgb(theme.colors.surface)))
    }
}

// System symbols keep these renders independent of whether the runner compiled the asset catalog.
@MainActor @Test func lumenIconsInTimelineDotsTakeTheBrandMarkerColor() throws {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let item = LumenTimelineItem(isLast: true, dot: { LumenIcon(systemName: "checkmark", size: .sm) }) {
            Text("Synthetic event").frame(width: 200, height: 40)
        }
        let pixels = try render(item.environment(\.lumenTheme, theme).background(theme.colors.canvas))
        // The marker column is the leftmost 20 points; the event text starts at 24 points.
        #expect(pixels.count(matching: try rgb(theme.colors.brand), columns: 0..<40, rows: 0..<60) > 10)
    }
}

// Button styles and rows tint a glyph through the parent foreground style. A nil color must keep
// that tint instead of resetting it to the default primary, as `.foregroundStyle(.foreground)` did.
@MainActor @Test func glyphFillWithoutAColorKeepsTheParentForegroundStyle() throws {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let inherited = try render(Rectangle().foregroundStyle(LumenGlyph.fill(nil))
            .frame(width: 12, height: 12)
            .foregroundStyle(theme.colors.brand))
        #expect(isClose(inherited.rgb(x: 12, y: 12), try rgb(theme.colors.brand)))

        let explicit = try render(Rectangle().foregroundStyle(LumenGlyph.fill(theme.colors.danger))
            .frame(width: 12, height: 12)
            .foregroundStyle(theme.colors.brand))
        #expect(isClose(explicit.rgb(x: 12, y: 12), try rgb(theme.colors.danger)))
    }
}

@MainActor @Test func glyphWithoutAColorNeverDrawsTheDefaultInk() throws {
    let theme = LumenTheme.light
    let pixels = try render(LumenGlyph(.plus, size: 24)
        .foregroundStyle(theme.colors.brand)
        .frame(width: 32, height: 32)
        .background(theme.colors.canvas))
    // Catalog glyphs draw only where the runner compiled the asset catalog; the fill test above
    // covers runners that copy it. Blends of the violet brand and the canvas never read as neutral
    // dark ink, so any such pixel is the default primary showing through.
    var defaultInk = 0
    for y in 0..<pixels.height {
        for x in 0..<pixels.width {
            let pixel = pixels.rgb(x: x, y: y)
            if let high = pixel.max(), let low = pixel.min(), high < 100, high - low <= 16 { defaultInk += 1 }
        }
    }
    #expect(defaultInk == 0)
}
#endif
