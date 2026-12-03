import LumenUI
import SwiftUI

struct TimerParityExample: View {
    @State private var deadline = Date().addingTimeInterval(65)
    @State private var start = Date().addingTimeInterval(-3_665)
    @State private var completed = false

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            LumenTimer("Time remaining", to: deadline, units: [.minutes, .seconds],
                       announce: .complete, completeLabel: "Countdown finished") {
                completed = true
            }
            LumenText(completed ? "Countdown finished" : "Absolute time continues in the background.")
            LumenButton(action: {
                completed = false
                deadline = Date().addingTimeInterval(5)
            }) { LumenText("Restart five-second countdown") }
            LumenTimer("Elapsed time", mode: .elapsed, from: start, format: .units)
                .environment(\.locale, Locale(identifier: "es_CO"))
            LumenTimer("Waiting for a deadline")
        }
        .accessibilityIdentifier("timer-parity-example")
    }
}
