// cspell:words Observaciones adicionales Intensidad fuerte
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

private struct LocalizedNotesForm: View {
    @Environment(\.locale) private var locale

    var body: some View {
        let spanish = locale.language.languageCode?.identifier == "es"
        let notes = spanish ? "Observaciones adicionales" : "Additional notes"
        let intensity = spanish ? "Intensidad" : "Intensity"
        let value = spanish ? "7 de 10, fuerte" : "7 of 10, strong"
        VStack(alignment: .leading) {
            LumenTextarea(.verbatim(notes), text: .constant(""), lineLimit: 2...6)
            LumenSlider(
                LocalizedStringKey(intensity), value: Binding<Double>.constant(7), in: 1...10,
                step: 1, valueLabel: value, activeColor: .orange
            )
        }
        .padding()
    }
}

@MainActor
@Test func localizedFormRendersAtNarrowAndRegularWidths() throws {
    for width in [CGFloat(320), 768] {
        for theme in [LumenTheme.light, .dark] {
            func render(_ language: String) throws -> Data {
                let form = LocalizedNotesForm()
                    .frame(width: width)
                    .dynamicTypeSize(.accessibility3)
                    .environment(\.locale, Locale(identifier: language))
                    .lumenTheme(theme)
                let image = try #require(ImageRenderer(content: form).cgImage)
                #expect(image.width == Int(width))
                return try #require(image.dataProvider?.data) as Data
            }
            let english = try render("en")
            let spanish = try render("es")
            #expect(english != spanish)
        }
    }
}
#endif
