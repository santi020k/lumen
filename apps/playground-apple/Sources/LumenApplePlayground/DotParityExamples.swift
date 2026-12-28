import LumenUI
import SwiftUI

/// Loose dots mean work is pending, settled dots mean it is done.
struct DotParityExamples: View {
    let matches: (String) -> Bool

    var body: some View {
        if matches("Dot field") {
            PlaygroundSection("Dot field", description: "A lattice of dots with a slow wave, for heroes and empty areas.") {
                DotFieldParityExample()
            }
        }
        if matches("Dot shape") {
            PlaygroundSection("Dot shape", description: "A number or a mark whose dots fly to the next value.") {
                DotShapeParityExample()
            }
        }
        if matches("Dot status") {
            PlaygroundSection("Dot status", description: "A small loader whose dots become a check or a cross.") {
                DotStatusParityExample()
            }
        }
        if matches("Dot surface") {
            PlaygroundSection("Dot surface", description: "Loose dots that settle into the content they were waiting for.") {
                DotSurfaceParityExample()
            }
        }
    }
}

private struct DotFieldParityExample: View {
    @State private var calm = true

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenDotField(calm: calm) {
                VStack(spacing: LumenSpacing.sm) {
                    LumenText("Where I have been", variant: .title)
                    LumenButton("Add a place", action: {})
                }
            }
            .frame(height: 260)
            LumenCheckbox("Keep dots away from the content", isChecked: $calm)
            LumenDotField(density: .high, tone: .accent)
                .frame(height: 120)
        }
    }
}

private struct DotShapeParityExample: View {
    @State private var visits = 320

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenDotShape(text: visits.formatted())
                .frame(maxWidth: .infinity)
            LumenButton("Count another visit") { visits += 7 }
            HStack(spacing: LumenSpacing.lg) {
                LumenDotShape(shape: DotStarShape(), label: "Star", tone: .accent)
                    .frame(width: 120, height: 120)
                LumenDotShape(shape: Circle(), label: "240 people", count: 240, tone: .neutral)
                    .frame(width: 120, height: 120)
            }
            .frame(maxWidth: .infinity)
        }
    }
}

/// A five-pointed star that fills its frame. The Dots studio reuses it.
struct DotStarShape: Shape {
    func path(in rect: CGRect) -> Path {
        let points = (0..<10).map { index in
            let angle = Double(index) * .pi / 5 - .pi / 2
            let radius = min(rect.width, rect.height) / (index.isMultiple(of: 2) ? 2 : 4.4)
            return CGPoint(x: rect.midX + cos(angle) * radius, y: rect.midY + sin(angle) * radius)
        }
        return Path { path in
            path.addLines(points)
            path.closeSubpath()
        }
    }
}

private struct DotStatusParityExample: View {
    @State private var status = LumenDotStatusState.pending

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            HStack(spacing: LumenSpacing.xl) {
                LumenDotStatus(status: status, label: label, size: .lg)
                LumenDotStatus(status: status, pattern: .orbit)
                LumenDotStatus(status: status, pattern: .scan)
                HStack(spacing: LumenSpacing.sm) {
                    LumenDotStatus(status: status, size: .sm)
                    LumenText(.verbatim(label))
                }
            }
            FlowLayout {
                LumenButton("Pending", intent: .outline) { status = .pending }
                LumenButton("Success", intent: .outline) { status = .success }
                LumenButton("Error", intent: .outline) { status = .error }
            }
        }
    }

    private var label: String {
        switch status {
        case .error: "Sync failed"
        case .pending: "Syncing"
        case .success: "Synced"
        }
    }
}

private struct DotSurfaceParityExample: View {
    @State private var status = LumenDotSurfaceStatus.pending

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            LumenDotSurface(status: status, label: label) {
                LumenCard {
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        LumenText("Travel card", variant: .title)
                        LumenText("Ends in 4242", tone: .soft)
                        LumenButton("View card", intent: .secondary, action: {})
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .frame(maxWidth: 340)
            .frame(maxWidth: .infinity)
            LumenText(.verbatim(label), tone: status == .error ? .danger : .soft)
            FlowLayout {
                LumenButton("Pending", intent: .outline) { status = .pending }
                LumenButton("Ready", intent: .outline) { status = .ready }
                LumenButton("Error", intent: .outline) { status = .error }
            }
        }
    }

    private var label: String {
        switch status {
        case .error: "The card could not be added"
        case .pending: "Adding your card"
        case .ready: "Card added"
        }
    }
}
