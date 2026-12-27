#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// Opaque #RGB or #RRGGBB colors and an optional local image.
public struct LumenQRCodeStyle {
    let shape: String
    let corners: String?
    let color: String
    let background: String
    let cornerColor: String?
    let gradientColor: String?
    let gradient: String
    let logo: Image?
    let logoSize: Double

    public init(shape: String = "square", corners: String? = nil, color: String = "#000000",
                background: String = "#ffffff", cornerColor: String? = nil, gradientColor: String? = nil,
                gradient: String = "linear", logo: Image? = nil, logoSize: Double = 0.2) {
        self.shape = shape
        self.corners = corners
        self.color = color
        self.background = background
        self.cornerColor = cornerColor
        self.gradientColor = gradientColor
        self.gradient = gradient
        self.logo = logo
        self.logoSize = logoSize
    }
}

struct QRColors {
    let background: Color
    let ink: Color
    let accent: Color?
    let end: Color?

    init(_ style: LumenQRCodeStyle) {
        func parse(_ hex: String?) -> (color: Color, light: Double)? {
            guard let hex, hex.first == "#", hex.utf8.count == 4 || hex.utf8.count == 7,
                  hex.dropFirst().allSatisfy({ $0.isASCII && $0.isHexDigit }) else { return nil }
            let digits = hex.dropFirst()
            let full = digits.count == 3 ? digits.map { "\($0)\($0)" }.joined() : String(digits)
            guard let rgb = Int(full, radix: 16) else { return nil }
            func channel(_ shift: Int) -> Double { Double((rgb >> shift) & 255) / 255 }
            func linear(_ c: Double) -> Double { c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
            let r = channel(16), g = channel(8), b = channel(0)
            let light = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
            return (Color(.sRGB, red: r, green: g, blue: b), light)
        }
        let field = parse(style.background).flatMap { ($0.light + 0.05) / 0.05 >= 3 ? $0 : nil }
        background = field?.color ?? .white
        func readable(_ hex: String?) -> Color? {
            guard let rgb = parse(hex), ((field?.light ?? 1) + 0.05) / (rgb.light + 0.05) >= 3 else { return nil }
            return rgb.color
        }
        ink = readable(style.color) ?? .black
        accent = readable(style.cornerColor)
        end = readable(style.gradientColor)
    }
}

// Both the Canvas path and the web parity fixtures use these integer drawing commands.
enum QRCommand {
    case move(Int, Int), horizontal(Int), vertical(Int), arc(Int, Int, Int, Bool), close

    static func path(_ commands: [QRCommand]) -> Path {
        var path = Path()
        var x = 0, y = 0
        for command in commands {
            switch command {
            case let .move(a, b):
                x = a; y = b
                path.move(to: CGPoint(x: x, y: y))
            case let .horizontal(d):
                x += d
                path.addLine(to: CGPoint(x: x, y: y))
            case let .vertical(d):
                y += d
                path.addLine(to: CGPoint(x: x, y: y))
            case let .arc(r, dx, dy, clockwise):
                let horizontal = (dx.signum() == dy.signum()) == clockwise
                let tangent = CGPoint(x: horizontal ? x + dx : x, y: horizontal ? y : y + dy)
                x += dx; y += dy
                path.addArc(tangent1End: tangent, tangent2End: CGPoint(x: x, y: y), radius: CGFloat(r))
            case .close: path.closeSubpath()
            }
        }
        return path
    }
}

struct QRDrawing {
    let modules: [QRCommand]
    let markers: [QRCommand]
    let side: Int
    let logo: Int

    init(_ matrix: [[Bool]], quiet: Int, shape: String, corners: String?, logoSize: Double?) {
        let n = matrix.count
        let size = n - quiet * 2
        side = n * 40
        var cells = matrix
        let share = logoSize.flatMap { $0.isFinite ? min(0.22, max(0.1, $0)) : nil } ?? 0.2
        let span = logoSize == nil ? 0 : (Int(ceil(Double(size) * share + 1)) | 1)
        logo = max(0, span - 1) * 40
        let start = (n - span) / 2, end = start + span
        for y in start..<end { for x in start..<end { cells[y][x] = false } }
        let matches = ["dots": "circle", "leaf": "leaf", "bars": "rounded", "fluid": "rounded", "rounded": "rounded"]
        let kind = corners.flatMap { ["circle", "leaf", "rounded", "square"].contains($0) ? $0 : nil }
            ?? matches[shape] ?? "square"
        var path = [QRCommand]()
        func rect(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ radius: Int, sharp: Int = 0) {
            func r(_ i: Int) -> Int { sharp & (1 << i) == 0 ? radius : 0 }
            func arc(_ r: Int, _ dx: Int, _ dy: Int) {
                if r > 0 { path.append(.arc(r, dx * r, dy * r, true)) }
            }
            path.append(.move(x + r(0), y))
            path.append(.horizontal(w - r(0) - r(1)))
            arc(r(1), 1, 1)
            path.append(.vertical(h - r(1) - r(2)))
            arc(r(2), -1, 1)
            path.append(.horizontal(r(2) + r(3) - w))
            arc(r(3), -1, -1)
            path.append(.vertical(r(3) + r(0) - h))
            arc(r(0), 1, -1)
            path.append(.close)
        }
        func marker(_ x: Int, _ y: Int, _ width: Int, _ sharp: Int) {
            if span > 0 && x < end && y < end && x + width > start && y + width > start { return }
            for j in y..<(y + width) { for i in x..<(x + width) { cells[j][i] = false } }
            let radii: [Int]
            switch kind {
            case "circle": radii = [width * 20, width * 20 - 40, width * 20 - 80]
            case "leaf": radii = width == 7 ? [80, 44, 28] : [56, 24, 12]
            case "rounded": radii = width == 7 ? [88, 52, 32] : [56, 24, 12]
            default: radii = [0, 0, 0]
            }
            for (i, r) in radii.enumerated() {
                let w = (width - i * 2) * 40
                rect((x + i) * 40, (y + i) * 40, w, w, r, sharp: kind == "leaf" ? 1 << sharp : 0)
            }
        }
        marker(quiet, quiet, 7, 2)
        marker(n - quiet - 7, quiet, 7, 3)
        marker(quiet, n - quiet - 7, 7, 1)
        let version = (size - 17) / 4
        if version > 1 {
            let count = version / 7 + 2
            let step = version == 32 ? 26 : 2 * Int(ceil(Double(version * 2 + 2) / Double(count - 1)))
            let centers = (0..<count).map { $0 == 0 ? 6 : size - 7 - (count - 1 - $0) * step }
            for y in centers {
                for x in centers {
                    if (x == 6 && (y == 6 || y == size - 7)) || (y == 6 && x == size - 7) { continue }
                    marker(x + quiet - 2, y + quiet - 2, 5, 0)
                }
            }
        }
        markers = path
        path = []
        switch shape {
        case "bars":
            for x in 0..<n {
                var y = 0
                while y < n {
                    let first = y
                    while y < n && cells[y][x] { y += 1 }
                    if y > first { rect(x * 40 + 2, first * 40 + 1, 36, (y - first) * 40 - 2, 18) }
                    y += 1
                }
            }
        case "rounded", "dots", "leaf":
            for y in 0..<n {
                for x in 0..<n where cells[y][x] {
                    if shape == "dots" { rect(x * 40, y * 40, 40, 40, 20) }
                    else if shape == "leaf" { rect(x * 40 + 1, y * 40 + 1, 38, 38, 18, sharp: 10) }
                    else { rect(x * 40 + 1, y * 40 + 1, 38, 38, 12) }
                }
            }
        default: path = Self.outline(cells, radius: shape == "fluid" ? 20 : 0)
        }
        modules = path
    }

    private static func outline(_ cells: [[Bool]], radius r: Int) -> [QRCommand] {
        let n = cells.count
        var path = [QRCommand]()
        var seen = [Bool](repeating: false, count: n * n)
        func dark(_ x: Int, _ y: Int) -> Bool { (0..<n).contains(x) && (0..<n).contains(y) && cells[y][x] }
        for j in 0..<n {
            for i in 0..<n where dark(i, j) && !dark(i, j - 1) && !seen[j * n + i] {
                path.append(.move(i * 40 + r, j * 40))
                var x = i, y = j, dx = 1, dy = 0, length = 0
                repeat {
                    if dx == 1 { seen[y * n + x] = true }
                    x += dx; y += dy; length += 1
                    let cw = !dark(dx == 1 || dy == -1 ? x : x - 1, dx == 1 || dy == 1 ? y : y - 1)
                    if cw || dark(dx == 1 || dy == 1 ? x : x - 1, dx == -1 || dy == 1 ? y : y - 1) {
                        let d = length * 40 - 2 * r
                        if d > 0 { path.append(dy == 0 ? .horizontal(dx * d) : .vertical(dy * d)) }
                        let turn = cw ? 1 : -1
                        let nx = -dy * turn, ny = dx * turn
                        if r > 0 { path.append(.arc(r, (dx + nx) * r, (dy + ny) * r, cw)) }
                        dx = nx; dy = ny; length = 0
                    }
                } while x != i || y != j || dx != 1
                path.append(.close)
            }
        }
        return path
    }
}
#endif
