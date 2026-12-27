#if os(iOS) || os(macOS) || os(visionOS)
import Testing
import SwiftUI
import ImageIO
import UniformTypeIdentifiers
import CoreImage
import Vision
@testable import LumenUI

@Test func qrCodeHasDeterministicFinderPatternsAndQuietZone() throws {
    let matrix = try LumenQRCodeMatrix(value: "HELLO WORLD")
    #expect(matrix == (try LumenQRCodeMatrix(value: "HELLO WORLD")))
    #expect(matrix.dimension == 29)
    #expect(matrix.modules.prefix(4).allSatisfy { $0.allSatisfy { !$0 } })
    let right = matrix.dimension - 4 - 7
    #expect(matrix.modules[4][right..<(right + 7)].allSatisfy { $0 })
    #expect(Array(matrix.modules[5][right..<(right + 7)]) == [true, false, false, false, false, false, true])
    #expect(Array(matrix.modules[4][4..<11]) == [true, true, true, true, true, true, true])
    #expect(Array(matrix.modules[5][4..<11]) == [true, false, false, false, false, false, true])
}

@Test func qrCodeRejectsInvalidInputs() throws {
    #expect(try LumenQRCodeMatrix(value: String(repeating: "1", count: 3000), correction: .low).dimension > 0)
    #expect(throws: LumenQRCodeError.empty) { try LumenQRCodeMatrix(value: "") }
    #expect(throws: LumenQRCodeError.options) { try LumenQRCodeMatrix(value: "A", quietZone: 3) }
    #expect(throws: LumenQRCodeError.capacity) { try LumenQRCodeMatrix(value: String(repeating: "A", count: 100000)) }
    #expect(throws: LumenQRCodeError.capacity) { try LumenQRCodeMatrix(value: String(repeating: "🌞", count: 1000)) }
}

@Test func qrCodeInteroperatesWithVisionDecoder() throws {
    let value = "https://lumen.santi020k.com/日本語?name=Molina🌞"
    for correction in LumenQRCodeCorrection.allCases {
        let matrix = try LumenQRCodeMatrix(value: value, correction: correction)
        let scale = 8
        let side = matrix.dimension * scale
        var pixels = [UInt8](repeating: 255, count: side * side * 4)
        for y in 0..<side {
            for x in 0..<side where matrix.modules[y / scale][x / scale] {
                let offset = (y * side + x) * 4
                pixels[offset] = 0; pixels[offset + 1] = 0; pixels[offset + 2] = 0
            }
        }
        let image = CIImage(bitmapData: Data(pixels), bytesPerRow: side * 4,
                            size: CGSize(width: side, height: side), format: .RGBA8,
                            colorSpace: CGColorSpaceCreateDeviceRGB())
        let request = VNDetectBarcodesRequest()
        request.symbologies = [.qr]
        try VNImageRequestHandler(ciImage: image).perform([request])
        #expect(request.results?.first?.payloadStringValue == value)
    }
}
@Test @MainActor func qrCodeNativeSwiftUIRenderingCanBeScannedAtNarrowAndDesktopWidths() throws {
    let directory = ProcessInfo.processInfo.environment["LUMEN_QRCODE_CAPTURE_DIR"]
    let value = "https://lumen.santi020k.com/日本語?name=Molina🌞"
    for width in [390, 1280] {
        for dark in [false, true] {
            let theme = dark ? LumenTheme.dark : LumenTheme.light
            let view = LumenQRCode("Example QR code", value: value)
                .frame(width: CGFloat(width) - 32, alignment: .leading).padding(16)
                .background(theme.colors.canvas).environment(\.lumenTheme, theme)
            let renderer = ImageRenderer(content: view)
            renderer.scale = 2
            guard let image = renderer.cgImage else { throw LumenQRCodeError.options }
            #expect(image.width == width * 2)
            let request = VNDetectBarcodesRequest()
            request.symbologies = [.qr]
            try VNImageRequestHandler(cgImage: image).perform([request])
            #expect(request.results?.contains { $0.payloadStringValue == value } == true)
            if let directory {
                let url = URL(fileURLWithPath: directory).appendingPathComponent("swift-\(width)-\(dark ? "dark" : "light")-unicode.png")
                guard let destination = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { throw LumenQRCodeError.options }
                CGImageDestinationAddImage(destination, image, nil)
                #expect(CGImageDestinationFinalize(destination))
            }
        }
    }
}
#endif

#if os(iOS) || os(macOS) || os(visionOS)
private func qrPathData(_ commands: [QRCommand]) -> String {
    commands.map { command in
        switch command {
        case let .move(x, y): return "M\(x) \(y)"
        case let .horizontal(d): return "h\(d)"
        case let .vertical(d): return "v\(d)"
        case let .arc(r, dx, dy, cw): return "a\(r) \(r) 0 0 \(cw ? 1 : 0) \(dx) \(dy)"
        case .close: return "z"
        }
    }.joined()
}

@Test func qrDrawingsMatchWeb() {
    for line in lumenQRReference.split(separator: "\n") {
        let fields = line.split(separator: "|").map(String.init)
        let cells = fields[3].split(separator: ",").map { $0.map { $0 == "1" } }
        let drawing = QRDrawing(cells, quiet: 4, shape: fields[0], corners: fields[1] == "-" ? nil : fields[1],
                                logoSize: fields[2] == "0" ? nil : 0.2)
        #expect(String(drawing.logo) == fields[2])
        #expect(qrPathData(drawing.modules) == fields[4])
        #expect(qrPathData(drawing.markers) == fields[5])
    }
    let colors = QRColors(LumenQRCodeStyle(color: "#eee", background: "#000", gradientColor: "#123"))
    #expect(colors.ink == .black)
    #expect(colors.background == .white)
    #expect(colors.end != nil)
}

@Test @MainActor func styledQRScansWithVision() throws {
    let value = "https://lumen.santi020k.com/qr/example"
    for shape in ["square", "rounded", "dots", "fluid", "bars", "leaf"] {
        let style = LumenQRCodeStyle(shape: shape, color: "#123", cornerColor: "#111",
                                     gradientColor: "#254795", gradient: "radial",
                                     logo: Image(systemName: "star.fill"))
        let renderer = ImageRenderer(content: LumenQRCode("QR", value: value, style: style, size: 320, showValue: false))
        renderer.scale = 2
        let image = try #require(renderer.cgImage)
        let request = VNDetectBarcodesRequest()
        request.symbologies = [.qr]
        try VNImageRequestHandler(cgImage: image).perform([request])
        #expect(request.results?.contains { $0.payloadStringValue == value } == true, "Shape: \(shape)")
    }
}
#endif
