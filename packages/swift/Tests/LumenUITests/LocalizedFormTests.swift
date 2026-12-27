// cspell:words Observaciones adicionales Intensidad fuerte
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

@MainActor
@Test func localizedFormRendersAtNarrowAndRegularWidths() throws {
    for spanish in [false, true] {
        let notes = spanish ? "Observaciones adicionales" : "Additional notes"
        let intensity = spanish ? "Intensidad" : "Intensity"
        let value = spanish ? "7 de 10, fuerte" : "7 of 10, strong"
        for width in [CGFloat(320), 768] {
            for theme in [LumenTheme.light, .dark] {
                let form = VStack(alignment: .leading) {
                    LumenTextarea(.verbatim(notes), text: .constant(""), lineLimit: 2...6)
                    LumenSlider(
                        LocalizedStringKey(intensity), value: Binding<Double>.constant(7), in: 1...10,
                        step: 1, valueLabel: value, activeColor: .orange
                    )
                }
                .padding()
                .frame(width: width)
                .dynamicTypeSize(.accessibility3)
                .environment(\.locale, Locale(identifier: spanish ? "es" : "en"))
                .lumenTheme(theme)
                let image = try #require(ImageRenderer(content: form).cgImage)
                #expect(image.width == Int(width))
                #expect(image.height > 0)
            }
        }
    }
}
#endif
