#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func disclosureBodiesEaseOverTheStandardDurationScaledByIntensity() {
    let standard = LumenDisclosureMotion.resolve(reduceMotion: false, intensity: .standard)
    #expect(standard.animates)
    #expect(standard.duration == LumenMotion.standardDuration)
    #expect(standard.animation != nil)
    #expect(LumenDisclosureMotion.resolve(reduceMotion: false, intensity: .calm).duration
        == LumenMotion.standardDuration * 0.75)
    #expect(LumenDisclosureMotion.resolve(reduceMotion: false, intensity: .expressive).duration
        == LumenMotion.standardDuration * 1.2)
}

@Test func reduceMotionSnapsDisclosureBodiesAtEveryIntensity() {
    for intensity in LumenMotionIntensity.allCases {
        let motion = LumenDisclosureMotion.resolve(reduceMotion: true, intensity: intensity)
        #expect(!motion.animates)
        #expect(motion.duration == 0)
        #expect(motion.animation == nil)
    }
}

@MainActor
@Test func rapidDisclosureReversalsApplyEveryBindingChangeImmediately() {
    for reduced in [false, true] {
        var selection: Set<String> = []
        for id in ["outer", "nested", "outer", "outer"] {
            let prior = selection
            LumenDisclosureMotion.toggle(reduceMotion: reduced, intensity: .expressive) {
                selection = lumenAccordionSelection(selection, id: id, mode: .multiple, enabled: true)
            }
            #expect(selection == prior.symmetricDifference([id]))
        }
        #expect(selection == ["outer", "nested"])
    }
}
#endif
