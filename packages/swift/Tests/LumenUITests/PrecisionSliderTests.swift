#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func precisionSliderNeutralFractionNeedsAnInBoundsValue() {
    #expect(LumenSliderMetrics.neutralFraction(0, in: -2...2) == 0.5)
    #expect(LumenSliderMetrics.neutralFraction(nil, in: -2...2) == nil)
    #expect(LumenSliderMetrics.neutralFraction(3, in: -2...2) == nil)
    #expect(LumenSliderMetrics.neutralFraction(.nan, in: -2...2) == nil)
    #expect(LumenSliderMetrics.neutralFraction(1, in: 1...1) == nil)
}

@Test func precisionSliderFillsFromTheNeutralMarker() {
    #expect(LumenSliderMetrics.activeSpan(fraction: 0.7, neutral: nil) == 0...0.7)
    #expect(LumenSliderMetrics.activeSpan(fraction: 0.2, neutral: 0.5) == 0.2...0.5)
    #expect(LumenSliderMetrics.activeSpan(fraction: 0.8, neutral: 0.5) == 0.5...0.8)
    #expect(LumenSliderMetrics.activeSpan(fraction: 0.5, neutral: 0.5) == 0.5...0.5)
}

@Test func precisionSliderResetsToTheExplicitNeutralOrLowerBound() {
    #expect(LumenSliderMetrics.resetValue(explicit: 1, neutral: 0, bounds: -2...2) == 1)
    #expect(LumenSliderMetrics.resetValue(explicit: nil, neutral: 0, bounds: -2...2) == 0)
    #expect(LumenSliderMetrics.resetValue(explicit: nil, neutral: nil, bounds: -2...2) == -2)
    #expect(LumenSliderMetrics.resetValue(explicit: .nan, neutral: 0.5, bounds: -2...2) == 0.5)
    #expect(LumenSliderMetrics.resetValue(explicit: 9, neutral: nil, bounds: -2...2) == 2)
}

@Test func precisionSliderDetentsAreFiniteSortedAndInBounds() {
    #expect(LumenSliderMetrics.detents([1, .nan, -5, 0, 1, .infinity], in: -2...2) == [0, 1])
    #expect(LumenSliderMetrics.detents([], in: 0...1).isEmpty)
}

@Test func precisionSliderHapticFiresOnReachingOrCrossingADetent() {
    let detents = [0.0, 1.0]
    #expect(LumenSliderMetrics.crossedDetent(from: -0.4, to: 0.3, detents: detents) == 0)
    #expect(LumenSliderMetrics.crossedDetent(from: -0.4, to: 0, detents: detents) == 0)
    #expect(LumenSliderMetrics.crossedDetent(from: 1.4, to: 0.6, detents: detents) == 1)
    // Leaving a detent or moving between detents is silent.
    #expect(LumenSliderMetrics.crossedDetent(from: 0, to: 0.2, detents: detents) == nil)
    #expect(LumenSliderMetrics.crossedDetent(from: 0.2, to: 0.6, detents: detents) == nil)
    #expect(LumenSliderMetrics.crossedDetent(from: 0.2, to: 0.2, detents: detents) == nil)
    #expect(LumenSliderMetrics.crossedDetent(from: .nan, to: 0.2, detents: detents) == nil)
}

@Test func precisionSliderSnapsContinuousValuesNearADetent() {
    #expect(LumenSliderMetrics.snapped(0.03, to: [0], in: -2...2, step: nil) == 0)
    #expect(LumenSliderMetrics.snapped(0.05, to: [0], in: -2...2, step: nil) == 0.05)
    #expect(LumenSliderMetrics.snapped(0.03, to: [0], in: -2...2, step: 0.01) == 0.03)
    #expect(LumenSliderMetrics.snapped(0.03, to: [], in: -2...2, step: nil) == 0.03)
}

@Test func precisionSliderSessionReportsOneChangePerEdit() {
    let session = LumenSliderEditSession()
    #expect(session.end(at: 1) == nil)
    session.begin(at: 0.2)
    session.begin(at: 0.4)
    #expect(session.isEditing)
    let change = session.end(at: 0.9)
    #expect(change?.initial == 0.2)
    #expect(change?.final == 0.9)
    #expect(!session.isEditing)
    session.begin(at: 0.5)
    #expect(session.end(at: 0.5) == nil)
}

@MainActor @Test func precisionSliderOptionsRender() {
    _ = LumenSlider("Exposure", value: .constant(0.4), in: -2...2, valueLabel: "+0.4")
        .neutralValue(0)
        .resettable()
        .hapticDetents()
        .onEditingCompleted { _, _ in }
        .body
    _ = LumenSlider("Warmth", value: .constant(Float(10)), in: -100...100, step: 5)
        .neutralValue(500)
        .resettable(to: 0, label: "Reset warmth")
        .hapticDetents([0, 50])
        .body
}
#endif
