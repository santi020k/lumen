#if os(macOS)
import AppKit
import SwiftUI
import Testing
@testable import LumenUI

@MainActor
@Test("Menu picker reserves space for its selected option without a custom value label")
func pickerSelectedOptionRemainsVisible() {
    for selection in [0, 1] {
        let picker = LumenPicker("Theme", selection: .constant(selection), style: .menu, showsLabel: false) {
            Text("Normal").tag(0)
            Text("A longer descriptive appearance preset").tag(1)
        }
        let reference = Picker("Theme", selection: .constant(selection)) {
            Text("Normal").tag(0)
            Text("A longer descriptive appearance preset").tag(1)
        }.pickerStyle(.menu).labelsHidden()
        let actualWidth = NSHostingView(rootView: picker.fixedSize()).fittingSize.width
        let expectedWidth = NSHostingView(rootView: reference.fixedSize()).fittingSize.width
        #expect(expectedWidth > 40)
        #expect(abs(actualWidth - expectedWidth) < 1)
    }
}

@MainActor
@Test func richPickerKeepsNativeLabelAndValueWithAnOppositeEnvironmentLocale() {
    guard #available(macOS 15, *) else { return }
    let selection = Binding.constant(0)
    let label = Label("Notify me", systemImage: "clock")
    let value = Text(verbatim: "Una hora antes de la reunión")
    let items = Group {
        Text(verbatim: "Una hora").tag(0)
        Text(verbatim: "Dos horas").tag(1)
    }
    let actual = LumenPicker(selection: selection, style: .menu) {
        label
    } currentValueLabel: {
        value
    } content: {
        items
    }
    let expected = Picker(selection: selection) {
        items
    } label: {
        label
    } currentValueLabel: {
        value
    }
    .pickerStyle(.menu)

    func measure(_ view: some View, density: LumenControlDensity, disabled: Bool) -> CGSize {
        let content = view
            .lumenControlDensity(density)
            .environment(\.locale, Locale(identifier: "en_US"))
            .environment(\.dynamicTypeSize, .accessibility2)
            .disabled(disabled)
            .fixedSize()
        return NSHostingView(rootView: content).fittingSize
    }
    for density in [LumenControlDensity.compact, .regular] {
        for disabled in [true, false] {
            let rich = measure(actual, density: density, disabled: disabled)
            let native = measure(expected, density: density, disabled: disabled)
            #expect(rich.width > 0)
            #expect(abs(rich.width - native.width) < 1)
            #expect(abs(rich.height - native.height) < 1)
        }
    }
}
#endif
