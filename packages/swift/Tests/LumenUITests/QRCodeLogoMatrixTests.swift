#if os(iOS) || os(macOS) || os(visionOS)
import Testing
import CoreImage
import Vision
@testable import LumenUI

private func decode(_ modules: [[Bool]]) throws -> String? {
    let scale = 8
    let side = modules.count * scale
    var pixels = [UInt8](repeating: 255, count: side * side * 4)
    for y in 0..<side {
        for x in 0..<side where modules[y / scale][x / scale] {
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
    return request.results?.first?.payloadStringValue
}

@Test func qrLogoMatrixIsVersionThreeWithQuietZone() throws {
    let matrix = try #require(lumenQRLogoMatrix("A1", quietZone: 4))
    #expect(matrix.count == 37 && matrix.allSatisfy { $0.count == 37 })
    #expect(matrix == lumenQRLogoMatrix("A1", quietZone: 4))
    #expect(matrix.prefix(4).allSatisfy { $0.allSatisfy { !$0 } })
    #expect(Array(matrix[4][4..<11]) == [true, true, true, true, true, true, true])
    #expect(Array(matrix[5][4..<11]) == [true, false, false, false, false, false, true])
    // Alignment pattern centered on module (22, 22).
    #expect(matrix[26][26] && !matrix[25][26] && matrix[24][26])
}

@Test func qrLogoMatrixPreservesShortPayloads() throws {
    let values = [
        "7", "42", String(repeating: "9", count: 34), String(repeating: "1234567890", count: 5) + "12345678",
        "A", "HELLO WORLD", "AB-12 $%*+./:", String(repeating: "Z", count: 20),
        "a", "hi!", "Molina🌞", "https://x.y/abc"
    ]
    for value in values {
        let matrix = try #require(lumenQRLogoMatrix(value, quietZone: 4), "\(value)")
        #expect(matrix.count == 37)
        #expect(try decode(matrix) == value)
    }
}

@Test func qrLogoMatrixRejectsValuesThatDoNotFit() {
    #expect(lumenQRLogoMatrix("", quietZone: 4) == nil)
    #expect(lumenQRLogoMatrix("A", quietZone: -1) == nil)
    #expect(lumenQRLogoMatrix(String(repeating: "1", count: 59), quietZone: 4) == nil)
    #expect(lumenQRLogoMatrix(String(repeating: "A", count: 36), quietZone: 4) == nil)
    #expect(lumenQRLogoMatrix(String(repeating: "a", count: 25), quietZone: 4) == nil)
    #expect(lumenQRLogoMatrix(String(repeating: "a", count: 24), quietZone: 4)?.count == 37)
    #expect(lumenQRLogoMatrix(String(repeating: "A", count: 35), quietZone: 4)?.count == 37)
    #expect(lumenQRLogoMatrix(String(repeating: "1", count: 100_000), quietZone: 4) == nil)
}
#endif
