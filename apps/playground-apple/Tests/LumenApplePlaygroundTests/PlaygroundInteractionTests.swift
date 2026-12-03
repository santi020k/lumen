#if os(macOS)
import CoreGraphics
import Foundation
import LumenUI
import SwiftUI
import Testing
@testable import LumenApplePlayground

private enum SelectionBadgeRenderError: Error { case image, colorSpace, context }

private struct SelectionBadgeRGB: Hashable {
    let red: UInt8
    let green: UInt8
    let blue: UInt8

    private var luminance: Double {
        let channels = [red, green, blue].map { channel in
            let value = Double(channel) / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }

    func contrast(with other: Self) -> Double {
        (max(luminance, other.luminance) + 0.05) / (min(luminance, other.luminance) + 0.05)
    }
}

@MainActor
private func renderSelectionBadge(theme: LumenTheme) throws -> [SelectionBadgeRGB: Int] {
    let content = PlaygroundThemeSelectionBadge()
        .environment(\.lumenTheme, theme)
        .environment(\.colorScheme, theme.scheme == .dark ? .dark : .light)
    let renderer = ImageRenderer(content: content)
    renderer.scale = 4
    guard let image = renderer.cgImage else { throw SelectionBadgeRenderError.image }
    guard let colorSpace = CGColorSpace(name: CGColorSpace.sRGB) else {
        throw SelectionBadgeRenderError.colorSpace
    }
    var pixels = [UInt8](repeating: 0, count: image.width * image.height * 4)
    try pixels.withUnsafeMutableBytes { bytes in
        guard let context = CGContext(
            data: bytes.baseAddress,
            width: image.width,
            height: image.height,
            bitsPerComponent: 8,
            bytesPerRow: image.width * 4,
            space: colorSpace,
            bitmapInfo: CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { throw SelectionBadgeRenderError.context }
        context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    }

    var colors: [SelectionBadgeRGB: Int] = [:]
    for offset in stride(from: 0, to: pixels.count, by: 4) where pixels[offset + 3] == 255 {
        let color = SelectionBadgeRGB(red: pixels[offset], green: pixels[offset + 1], blue: pixels[offset + 2])
        colors[color, default: 0] += 1
    }
    return colors
}

@Suite("Playground interaction feedback")
struct PlaygroundInteractionTests {
    @Test("selected theme checks remain visible against their rendered circle in every appearance")
    @MainActor
    func themeSelectionBadgeContrast() throws {
        for preset in PlaygroundThemePreset.allCases {
            for scheme in [LumenColorScheme.light, .dark] {
                let context = "\(preset.rawValue), \(scheme)"
                let colors = try renderSelectionBadge(theme: preset.theme(for: scheme))
                let fill = try #require(colors.max { $0.value < $1.value },
                                        "The selected badge needs a visible opaque circle: \(context)")
                #expect(fill.value >= colors.values.reduce(0, +) / 2,
                        "The circle must remain a visible solid surface: \(context)")

                // At 4x, 32 equal opaque pixels cover two square points. Ignore tiny antialiased
                // edge samples so they cannot stand in for a missing or unreadable check glyph.
                let glyph = try #require(colors.filter { $0.key != fill.key && $0.value >= 32 }.max {
                    $0.key.contrast(with: fill.key) < $1.key.contrast(with: fill.key)
                }, "The selected badge needs a visible check glyph: \(context)")
                let contrast = glyph.key.contrast(with: fill.key)
                #expect(contrast >= 3,
                        "The rendered check needs at least 3:1 contrast; got \(contrast):1 for \(context)")
            }
        }
    }
}
#endif
