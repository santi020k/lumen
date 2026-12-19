import SwiftUI
import Testing
@testable import LumenUI

@Test func watchValueStepperNormalizesBoundsAndNonpositiveSteps() {
    let model = LumenWatchValueStepperModel(minimum: 10, maximum: -10, step: 0)
    #expect(model.minimum == -10)
    #expect(model.maximum == 10)
    #expect(model.step == 1)
    #expect(model.incremented(0) == 1)
    #expect(model.decremented(0) == -1)
    #expect(LumenWatchValueStepperModel(minimum: 0, maximum: 10, step: Int.min).step == 1)
}

@Test func watchValueStepperClampsInputAndSaturatesAtBothBounds() {
    let model = LumenWatchValueStepperModel(minimum: 2, maximum: 11, step: 4)
    #expect(model.resolved(Int.min) == 2)
    #expect(model.resolved(Int.max) == 11)
    #expect(model.incremented(2) == 6)
    #expect(model.incremented(10) == 11)
    #expect(model.incremented(11) == 11)
    #expect(model.incremented(-20) == 6)
    #expect(model.decremented(11) == 7)
    #expect(model.decremented(3) == 2)
    #expect(model.decremented(2) == 2)
    #expect(model.decremented(50) == 7)
}

@Test func watchValueStepperAvoidsIntegerOverflowAcrossTheFullDomain() {
    let model = LumenWatchValueStepperModel(minimum: Int.min, maximum: Int.max, step: Int.max)
    #expect(model.incremented(Int.max - 1) == Int.max)
    #expect(model.decremented(Int.min + 1) == Int.min)
    #expect(model.incremented(Int.min) == -1)
    #expect(model.decremented(Int.max) == 0)
    #expect(model.incremented(0) == Int.max)
    #expect(model.decremented(0) == -Int.max)
}

@Test func watchValueStepperKeepsEqualBoundsAndClampsOversizedSteps() {
    let fixed = LumenWatchValueStepperModel(minimum: 7, maximum: 7, step: Int.max)
    #expect(fixed.resolved(0) == 7)
    #expect(fixed.incremented(Int.max) == 7)
    #expect(fixed.decremented(Int.min) == 7)
    let coarse = LumenWatchValueStepperModel(minimum: -2, maximum: 3, step: Int.max)
    #expect(coarse.incremented(-2) == 3)
    #expect(coarse.decremented(3) == -2)
}

#if os(watchOS)
@Test @MainActor func watchControlsAcceptControlledAndRuntimeContent() {
    _ = LumenWatchActionRow("Start", detail: "A quick action", action: {})
    _ = LumenWatchActionRow(.verbatim("Stop"), enabled: false, role: .destructive, action: {}) {
        LumenIcon(systemName: "square", size: .md)
    }
    _ = LumenWatchToggle("Reminders", isOn: .constant(true), detail: "Daily")
    _ = LumenWatchToggle(.verbatim("Reminders"), isOn: .constant(false), enabled: false)
    _ = LumenWatchValueStepper("Minutes", value: .constant(5), minimum: 1, maximum: 60, step: 5)
    _ = LumenWatchValueStepper(.verbatim("Count"), value: .constant(Int.max), minimum: Int.max,
                              maximum: Int.min, step: Int.max, enabled: false,
                              decrementLabel: .verbatim("Fewer"), incrementLabel: .verbatim("More"),
                              formatValue: { "\($0) items" })
}
#endif
