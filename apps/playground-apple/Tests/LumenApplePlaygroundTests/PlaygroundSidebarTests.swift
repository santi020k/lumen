#if os(macOS)
import AppKit
import CoreGraphics
import LumenUI
import SwiftUI
import Testing
@testable import LumenApplePlayground

private enum SidebarRenderError: Error { case image, context, color }

private struct SidebarRendering {
    let width: Int
    let height: Int
    let pixels: [UInt8]

    @MainActor
    func matchingPixels(_ color: Color) throws -> Int {
        guard let target = NSColor(color).usingColorSpace(.deviceRGB) else {
            throw SidebarRenderError.color
        }
        let expected = [target.redComponent, target.greenComponent, target.blueComponent]
            .map { Int(($0 * 255).rounded()) }
        return stride(from: 0, to: pixels.count, by: 4).filter { offset in
            pixels[offset + 3] > 240
                && (0..<3).allSatisfy { abs(Int(pixels[offset + $0]) - expected[$0]) <= 3 }
        }.count
    }
}

@MainActor
private func renderSidebarRow(
    _ item: PlaygroundDestination,
    selected: Bool,
    width: CGFloat,
    theme: LumenTheme
) throws -> SidebarRendering {
    let content = PlaygroundSidebarRow(item: item, selected: selected)
        .frame(width: width)
        .environment(\.lumenTheme, theme)
        .environment(\.colorScheme, theme.scheme == .dark ? .dark : .light)
        .background(theme.colors.surfaceMuted)
    let renderer = ImageRenderer(content: content)
    renderer.scale = 2
    guard let image = renderer.cgImage else { throw SidebarRenderError.image }
    var pixels = [UInt8](repeating: 0, count: image.width * image.height * 4)
    try pixels.withUnsafeMutableBytes { bytes in
        guard let context = CGContext(
            data: bytes.baseAddress,
            width: image.width,
            height: image.height,
            bitsPerComponent: 8,
            bytesPerRow: image.width * 4,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { throw SidebarRenderError.context }
        context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    }
    return SidebarRendering(width: image.width, height: image.height, pixels: pixels)
}

@Suite("Mac playground sidebar")
struct PlaygroundSidebarTests {
    @Test("selected destinations retain readable title and detail colors in every theme")
    @MainActor
    func selectedRowRendering() throws {
        for preset in PlaygroundThemePreset.allCases {
            for scheme in [LumenColorScheme.light, .dark] {
                let theme = preset.theme(for: scheme)
                for item in PlaygroundDestination.allCases {
                    for width in [CGFloat(196), CGFloat(256)] {
                        let selected = try renderSidebarRow(item, selected: true, width: width, theme: theme)
                        let unselected = try renderSidebarRow(item, selected: false, width: width, theme: theme)
                        let context = "\(preset.rawValue), \(scheme), \(item.rawValue), \(width)pt"

                        #expect(try selected.matchingPixels(theme.colors.inkSoft) > 20,
                                "Selected labels must remain readable: \(context)")
                        #expect(try selected.matchingPixels(theme.colors.brand) > 10,
                                "Selected destinations need a visible accent: \(context)")
                        #expect(try selected.matchingPixels(theme.colors.surface) > 100,
                                "Selection must use a readable surface: \(context)")
                        #expect(selected.pixels != unselected.pixels,
                                "Selection must have a visible indication: \(context)")
                        #expect(selected.width == unselected.width && selected.height == unselected.height,
                                "Selecting a destination must not shift the rows: \(context)")
                        #expect(selected.width == Int(width * 2))
                        #expect(selected.height >= 88, "Rows need at least a 44pt target: \(context)")
                    }
                }
            }
        }
    }

    @Test("narrow sidebars preserve the full destination description")
    @MainActor
    func descriptionsWrapWithoutClipping() throws {
        for preset in PlaygroundThemePreset.allCases {
            for scheme in [LumenColorScheme.light, .dark] {
                let theme = preset.theme(for: scheme)
                for item in PlaygroundDestination.allCases {
                    let narrow = try renderSidebarRow(item, selected: true, width: 196, theme: theme)
                    let wide = try renderSidebarRow(item, selected: true, width: 256, theme: theme)
                    let narrowDetail = try narrow.matchingPixels(theme.colors.inkSoft)
                    let wideDetail = try wide.matchingPixels(theme.colors.inkSoft)
                    let context = "\(preset.rawValue), \(scheme), \(item.rawValue)"

                    #expect(narrow.height >= wide.height,
                            "Wrapped descriptions must be allowed to grow: \(context)")
                    // Wrapping can change glyph antialiasing, but must not drop a line of text.
                    #expect(Double(narrowDetail) >= Double(wideDetail) * 0.85,
                            "Narrow rows must retain their description text: \(context)")
                }
            }
        }
    }

    @Test("arrow navigation follows destination order and stops at either boundary")
    func arrowNavigation() {
        let destinations = PlaygroundDestination.allCases
        for (index, item) in destinations.enumerated() {
            let previous = destinations[max(0, index - 1)]
            let next = destinations[min(destinations.count - 1, index + 1)]
            #expect(PlaygroundSidebarNavigation.destination(after: item, direction: .up) == previous)
            #expect(PlaygroundSidebarNavigation.destination(after: item, direction: .down) == next)
            #expect(PlaygroundSidebarNavigation.destination(after: item, direction: .left) == item)
            #expect(PlaygroundSidebarNavigation.destination(after: item, direction: .right) == item)
        }
    }
}
#endif
