#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import CoreImage
import CoreImage.CIFilterBuiltins

public enum LumenQRCodeCorrection: String, CaseIterable, Sendable { case low = "L", medium = "M", quartile = "Q", high = "H" }
public enum LumenQRCodeError: Error, Equatable { case empty, capacity, options }

public struct LumenQRCodeMatrix: Equatable, Sendable {
    public let modules: [[Bool]]
    public var dimension: Int { modules.count }

    public init(value: String, correction: LumenQRCodeCorrection = .medium, quietZone: Int = 4) throws {
        guard (4...32).contains(quietZone) else { throw LumenQRCodeError.options }
        guard !value.isEmpty else { throw LumenQRCodeError.empty }
        guard value.utf16.count <= 7089 else { throw LumenQRCodeError.capacity }
        let data = Data(value.utf8)
        let filter = CIFilter.qrCodeGenerator()
        filter.message = data
        filter.correctionLevel = correction.rawValue
        guard let image = filter.outputImage else { throw LumenQRCodeError.capacity }
        let width = Int(image.extent.width)
        var pixels = [UInt8](repeating: 0, count: width * width * 4)
        CIContext().render(image, toBitmap: &pixels, rowBytes: width * 4,
                           bounds: image.extent, format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())
        // Core Image supplies a one-module border. Replace it with the requested quiet zone.
        let side = width - 2 + quietZone * 2
        var result = [[Bool]](repeating: [Bool](repeating: false, count: side), count: side)
        // The bitmap rows already run top to bottom. A flip moves the top-right finder
        // into the bottom-right corner and makes styled markers cover data modules.
        for y in 1..<(width - 1) {
            for x in 1..<(width - 1) {
                result[quietZone + y - 1][quietZone + x - 1] = pixels[(y * width + x) * 4] < 128
            }
        }
        modules = result
    }
}

public struct LumenQRCode: View {
    @Environment(\.lumenTheme) private var theme
    private let value: String
    private let label: String
    private let size: CGFloat
    private let errorLabel: String
    private let showValue: Bool
    private let drawing: QRDrawing?
    private let style: LumenQRCodeStyle
    private let colors: QRColors

    public init(_ label: String, value: String, size: CGFloat = 160,
                correction: LumenQRCodeCorrection = .medium, quietZone: Int = 4,
                errorLabel: String = "Unable to generate QR code", showValue: Bool = true) {
        self.init(label, value: value, style: LumenQRCodeStyle(), size: size, correction: correction,
                  quietZone: quietZone, errorLabel: errorLabel, showValue: showValue)
    }

    public init(_ label: String, value: String, style: LumenQRCodeStyle, size: CGFloat = 160,
                correction: LumenQRCodeCorrection = .medium, quietZone: Int = 4,
                errorLabel: String = "Unable to generate QR code", showValue: Bool = true) {
        self.style = style
        colors = QRColors(style)
        self.label = label; self.value = value; self.size = size
        self.errorLabel = errorLabel; self.showValue = showValue
        let level: LumenQRCodeCorrection = style.logo == nil ? correction : .high
        let matrix = try? LumenQRCodeMatrix(value: value, correction: level, quietZone: quietZone)
        drawing = matrix.map { matrix in
            // Core Image chooses the version. A logo needs at least version 3, even for short values.
            let small = style.logo != nil && matrix.dimension - quietZone * 2 < 29
            let cells = small ? lumenQRLogoMatrix(value, quietZone: quietZone) ?? matrix.modules : matrix.modules
            let reserve = style.logo != nil && cells.count - quietZone * 2 >= 29
            return QRDrawing(cells, quiet: quietZone, shape: style.shape, corners: style.corners,
                             logoSize: reserve ? style.logoSize : nil)
        }
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        let valid = size.isFinite && size > 0 && size <= 4096

        // A framed tile with its own quiet zone, the value as a small muted caption under it.
        VStack(alignment: .center, spacing: LumenSpacing.sm) {
            if let drawing, valid {
                Canvas { context, bounds in
                    let side = CGFloat(drawing.side)
                    let unit = min(bounds.width, bounds.height) / side
                    context.scaleBy(x: unit, y: unit)
                    var fill = GraphicsContext.Shading.color(colors.ink)
                    if let end = colors.end {
                        let gradient = Gradient(colors: [colors.ink, end])
                        fill = style.gradient == "radial"
                            ? .radialGradient(gradient, center: CGPoint(x: side / 2, y: side / 2),
                                              startRadius: 0, endRadius: side / 2)
                            : .linearGradient(gradient, startPoint: .zero, endPoint: CGPoint(x: side, y: side))
                    }
                    let rule = FillStyle(eoFill: true)
                    context.fill(QRCommand.path(drawing.modules), with: fill, style: rule)
                    context.fill(QRCommand.path(drawing.markers),
                                 with: colors.accent.map { .color($0) } ?? fill, style: rule)
                }
                .frame(width: size, height: size)
                .overlay {
                    if let logo = style.logo, drawing.logo > 0 {
                        let width = size * CGFloat(drawing.logo) / CGFloat(drawing.side)
                        logo.resizable().scaledToFit().foregroundStyle(colors.ink).frame(width: width, height: width)
                    }
                }
                .padding(LumenSpacing.sm)
                .background(colors.background, in: shape)
                .overlay { shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth) }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(label)).accessibilityValue(Text(value))
                .accessibilityAddTraits(.isImage)
            } else {
                Text(errorLabel)
                    .font(theme.font(.footnote, weight: .regular))
                    .foregroundStyle(theme.colors.inkSoft)
                    .multilineTextAlignment(.center)
                    .padding(LumenSpacing.md)
                    .frame(width: valid ? size : nil, height: valid ? size : nil)
                    .padding(LumenSpacing.sm)
                    .background(theme.colors.surfaceMuted, in: shape)
                    .overlay { shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth) }
            }
            if showValue {
                Text(value)
                    .font(theme.font(.footnote, weight: .regular).monospacedDigit())
                    .foregroundStyle(theme.colors.inkMuted)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }
}
#endif
