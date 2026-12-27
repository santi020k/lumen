import Foundation
import SwiftUI
import Testing
@testable import LumenUI

/// One line of the shared reference values: `name|inputs|outputs`.
private struct DotReference {
    let name: String
    let inputs: [Double]
    let outputs: [Double]

    static let all: [DotReference] = lumenDotReference.split(separator: "\n").map { line in
        let parts = line.split(separator: "|", omittingEmptySubsequences: false)
        func numbers(_ part: Int) -> [Double] { parts[part].split(separator: ",").compactMap { Double($0) } }
        return DotReference(name: String(parts[0]), inputs: numbers(1), outputs: numbers(2))
    }

    static func named(_ name: String) -> [DotReference] {
        let matches = all.filter { $0.name == name }
        #expect(!matches.isEmpty, "No reference values for \(name)")
        return matches
    }

    /// Compares every output. `distances` lists the outputs measured in points.
    func check(_ values: [Double], distances: (Int) -> Bool = { _ in false }) {
        #expect(values.count == outputs.count, "\(name) \(inputs)")
        for (index, (value, expected)) in zip(values, outputs).enumerated() {
            let tolerance = distances(index) ? 0.01 : 0.001
            #expect(abs(value - expected) <= tolerance, "\(name) \(inputs) output \(index): \(value), not \(expected)")
        }
    }
}

/// The dots the generator sampled. Each one starts with its index.
private func sampledIndexes(_ outputs: [Double], fields: Int) -> [Int] {
    stride(from: 2, to: outputs.count, by: fields).map { Int(outputs[$0]) }
}

/// The shape cases use a circle in the middle of the area as their mask.
private func circleLayout(_ inputs: [Double]) -> (points: [LumenDotPoint], gap: Double) {
    LumenDotShapeModel.layout(width: inputs[0], height: inputs[1], count: inputs[3] == 0 ? nil : Int(inputs[3]),
                              gap: inputs[4]) { x, y in
        hypot(x - inputs[0] / 2, y - inputs[1] / 2) <= inputs[2]
    }
}

@Test func dotReferenceHoldsOnlyCasesTheseTestsCover() {
    let covered: Set = ["random", "follow", "field-layout", "field-lift", "field-near", "surface-layout", "surface-dot",
                        "surface-shake", "shape-layout", "shape-dot", "shape-push", "status-lattice", "status-pulse"]
    #expect(Set(DotReference.all.map(\.name)) == covered)
    #expect(DotReference.all.count == 61)
}

@Test func dotRandomAndFollowMatchTheWeb() {
    for reference in DotReference.named("random") {
        var random = LumenDotRandom(seed: UInt32(reference.inputs[0]))
        reference.check(reference.outputs.map { _ in random.next() })
    }
    for reference in DotReference.named("follow") {
        let inputs = reference.inputs
        let frame = LumenDotFrame(elapsed: inputs[2], isStill: false, time: 0)
        reference.check([frame.follow(inputs[0], inputs[1], rate: inputs[3])])
        #expect(LumenDotFrame.still.follow(inputs[0], inputs[1], rate: inputs[3]) == inputs[1])
    }
}

@Test func dotFieldMatchesTheWeb() {
    let densities: [LumenDotDensity] = [.low, .medium, .high]
    for reference in DotReference.named("field-layout") {
        let inputs = reference.inputs
        let quiet = inputs.count < 7 ? [] : [LumenDotRect(left: inputs[3], top: inputs[4], right: inputs[5],
                                                          bottom: inputs[6])]
        let (dots, gap) = LumenDotFieldModel.layout(width: inputs[0], height: inputs[1],
                                                    spacing: densities[Int(inputs[2])].spacing, quiet: quiet)
        var values = [gap, Double(dots.count)]
        for index in sampledIndexes(reference.outputs, fields: 4) where dots.indices.contains(index) {
            values += [Double(index), dots[index].x, dots[index].y, dots[index].presence]
        }
        reference.check(values) { $0 > 1 && [1, 2].contains(($0 - 2) % 4) }
    }
    for reference in DotReference.named("field-lift") {
        let inputs = reference.inputs
        let ripples = stride(from: 3, to: inputs.count, by: 3).map {
            LumenDotFieldRipple(age: inputs[$0], x: inputs[$0 + 1], y: inputs[$0 + 2])
        }
        let lift = LumenDotFieldModel.lift(x: inputs[0], y: inputs[1], time: inputs[2], ripples: ripples)
        reference.check([lift, LumenDotFieldModel.alpha(lift: lift),
                         LumenDotFieldModel.radius(presence: 1, gap: 16, lift: lift)])
    }
    for reference in DotReference.named("field-near") {
        reference.check([LumenDotFieldModel.near(reference.inputs[0])])
    }
}

@Test func dotSurfaceMatchesTheWeb() {
    for reference in DotReference.named("surface-layout") {
        let inputs = reference.inputs
        let (dots, gap) = LumenDotSurfaceModel.layout(width: inputs[0], height: inputs[1], radius: inputs[2])
        var values = [gap, Double(dots.count)]
        for index in sampledIndexes(reference.outputs, fields: 8) where dots.indices.contains(index) {
            let dot = dots[index]
            values += [Double(index), dot.x, dot.y, dot.drift, dot.hue, dot.phase, dot.scale, dot.speed]
        }
        reference.check(values) { $0 > 1 && [1, 2].contains(($0 - 2) % 8) }
    }
    for reference in DotReference.named("surface-dot") {
        let inputs = reference.inputs
        let (dots, gap) = LumenDotSurfaceModel.layout(width: inputs[0], height: inputs[1], radius: inputs[2])
        let moment = LumenDotSurfaceMoment(gap: gap, width: inputs[0], height: inputs[1], scatter: inputs[4], time: inputs[5])
        let placed = LumenDotSurfaceModel.place(dots[Int(inputs[3])], at: moment)
        reference.check([placed.x, placed.y, placed.radius, placed.flatness, placed.alpha, placed.loose]) { $0 < 2 }
    }
    for reference in DotReference.named("surface-shake") {
        reference.check([LumenDotSurfaceModel.shake(failure: reference.inputs[0], time: reference.inputs[1])])
    }
}

@Test func dotShapeMatchesTheWeb() {
    for reference in DotReference.named("shape-layout") {
        let (points, gap) = circleLayout(reference.inputs)
        var values = [gap, Double(points.count)]
        for index in sampledIndexes(reference.outputs, fields: 3) where points.indices.contains(index) {
            values += [Double(index), points[index].x, points[index].y]
        }
        reference.check(values) { $0 > 1 && ($0 - 2) % 3 != 0 }
    }
    for reference in DotReference.named("shape-dot") {
        let inputs = reference.inputs
        var random = LumenDotRandom(seed: 11)
        let dots = LumenDotShapeModel.gather(circleLayout(inputs).points, from: [], width: inputs[0], height: inputs[1],
                                             random: &random)
        var dot = dots[Int(inputs[5])]
        dot.move(age: inputs[6])
        reference.check([dot.bend, dot.delay, dot.fromX, dot.fromY, dot.x, dot.y]) { $0 != 1 }
    }
    for reference in DotReference.named("shape-push") {
        reference.check([LumenDotShapeModel.push(reference.inputs[0])])
    }
}

@Test func dotStatusMatchesTheWeb() {
    let patterns: [LumenDotStatusPattern] = [.ripple, .orbit, .scan]
    for reference in DotReference.named("status-lattice") {
        let lattice = LumenDotStatusModel.lattice(patterns[Int(reference.inputs[0])], isSmall: reference.inputs[1] == 5)
        #expect(lattice.grid == Int(reference.inputs[1]))
        #expect(lattice.dots.map { [$0.column, $0.row] } == (0..<lattice.dots.count).map { [$0 % lattice.grid, $0 / lattice.grid] })
        reference.check([Double(lattice.steps)] + lattice.dots.flatMap {
            [Double($0.step), ($0.success ? 1 : 0) + ($0.error ? 2 : 0)]
        })
    }
    for reference in DotReference.named("status-pulse") {
        let step = Int(reference.inputs[0]), steps = Int(reference.inputs[1])
        reference.check([LumenDotStatusModel.pulse(step: step, steps: steps, time: reference.inputs[2]),
                         LumenDotStatusModel.still(step: step, steps: steps)])
    }
}
