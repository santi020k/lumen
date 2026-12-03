#if os(macOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func reduceMotionKeepsSpinnersStationaryAcrossAnimationFrames() {
    let motion = LumenSpinnerMotion.resolve(reduceMotion: true)
    #expect(!motion.animates)
    let resting = motion.rotation(at: 0)
    for time in [0.125, 0.5, 1.25, 120.0, -0.25, .nan, .infinity] {
        #expect(motion.rotation(at: time) == resting)
    }
}

@Test func spinnerMotionAdvancesAndRepeatsWithoutLosingItsRestingFallback() {
    let motion = LumenSpinnerMotion.resolve(reduceMotion: false)
    #expect(motion.animates)
    #expect(motion.rotation(at: 0) != motion.rotation(at: LumenMotion.sceneDuration / 4))
    #expect(motion.rotation(at: 0) == motion.rotation(at: LumenMotion.sceneDuration))
    #expect(motion.rotation(at: .nan) == motion.rotation(at: 0))
    #expect(motion.rotation(at: .infinity) == motion.rotation(at: 0))
}
#endif
