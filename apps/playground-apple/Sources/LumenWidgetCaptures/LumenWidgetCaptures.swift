#if os(macOS)
import AppKit
import LumenWidgetUI
import SwiftUI
import WidgetKit

/// Render actual widget primitives for documentation. These are SwiftUI previews,
/// not captures of a WidgetKit extension or proof of its timeline/provider behavior.
@main
struct LumenWidgetCaptures {
    @MainActor
    static func main() throws {
        let output = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? "Screenshots/widgets")
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        for scheme in [ColorScheme.light, .dark] {
            let suffix = scheme == .dark ? "-dark" : ""
            try capture("widget-text\(suffix)", output: output, scheme: scheme) {
                VStack(alignment: .leading, spacing: LumenWidgetSpacing.md) {
                    LumenWidgetText(.verbatim("Current session"), style: .title)
                    LumenWidgetText(.verbatim("Ready when you are"), style: .body)
                    LumenWidgetText(.verbatim("Updated just now"), style: .caption, tone: .secondary)
                }
            }
            try capture("widget-icon\(suffix)", output: output, scheme: scheme) {
                HStack(spacing: LumenWidgetSpacing.xl) {
                    LumenWidgetIcon(systemName: "timer", label: .verbatim("Active timer"), tone: .accent, size: 32)
                    LumenWidgetIcon(systemName: "checkmark.circle", label: .verbatim("Completed"), tone: .success, size: 32)
                }
            }
            try capture("widget-badge\(suffix)", output: output, scheme: scheme) {
                VStack(alignment: .leading, spacing: LumenWidgetSpacing.md) {
                    LumenWidgetBadge(.verbatim("Ready"), iconSystemName: "checkmark.circle.fill", tone: .success)
                    LumenWidgetBadge(.verbatim("In progress"), iconSystemName: "timer", tone: .accent)
                }
            }
            try capture("widget-compact-stat\(suffix)", output: output, scheme: scheme) {
                LumenWidgetCompactStat(
                    label: .verbatim("Duration"),
                    value: .verbatim("01:15"),
                    iconSystemName: "timer"
                )
            }
            try capture("widget-session-stat\(suffix)", output: output, scheme: scheme) {
                LumenWidgetCompactStat(
                    label: .verbatim("Minutes left"),
                    value: .verbatim("07:00"),
                    iconSystemName: "timer",
                    tone: .primary,
                    detail: .verbatim("One thing at a time")
                )
            }
            try capture("widget-progress\(suffix)", output: output, scheme: scheme) {
                progressExamples
            }
            try capture("widget-placeholder\(suffix)", output: output, scheme: scheme) {
                progressExamples.redacted(reason: .placeholder)
            }
        }
        try capture("widget-progress-rtl", output: output) {
            progressExamples.environment(\.layoutDirection, .rightToLeft)
        }
        try capture("widget-progress-accented", output: output, renderingMode: .accented) {
            progressExamples
        }
        try capture("widget-progress-vibrant", output: output, renderingMode: .vibrant) {
            progressExamples
        }
        try capture("widget-large-text", output: output, height: 420) {
            VStack(alignment: .leading, spacing: LumenWidgetSpacing.md) {
                LumenWidgetBadge(.verbatim("Ready for your next session"), iconSystemName: "checkmark", tone: .success)
                LumenWidgetCompactStat(
                    label: .verbatim("Minutes remaining"),
                    value: .verbatim("07:00"),
                    tone: .primary
                )
                LumenWidgetProgress(.verbatim("Session"), value: 18, maximum: 25)
            }
            .environment(\.dynamicTypeSize, .accessibility1)
        }
    }

    @MainActor
    private static var progressExamples: some View {
        VStack(alignment: .leading, spacing: LumenWidgetSpacing.lg) {
            LumenWidgetProgress(.verbatim("Session"), value: 18, maximum: 25)
            LumenWidgetProgress(
                .verbatim("Daily goal"),
                value: 4,
                maximum: 4,
                tone: .success,
                valueLabel: .verbatim("4 of 4 sessions")
            )
        }
    }

    @MainActor
    private static func capture<Content: View>(
        _ slug: String,
        output: URL,
        scheme: ColorScheme = .light,
        renderingMode: WidgetRenderingMode = .fullColor,
        height: CGFloat = 180,
        @ViewBuilder content: () -> Content
    ) throws {
        let renderer = ImageRenderer(content: content()
            .padding(LumenWidgetSpacing.xl)
            .frame(width: 360, height: height, alignment: .leading)
            .background(scheme == .dark ? LumenWidgetColors.dark.canvas : LumenWidgetColors.light.canvas)
            .environment(\.colorScheme, scheme)
            .environment(\.widgetRenderingMode, renderingMode))
        renderer.scale = 2
        guard let image = renderer.cgImage,
              let data = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else {
            throw CocoaError(.fileWriteUnknown)
        }
        try data.write(to: output.appendingPathComponent("\(slug).png"))
        print("Captured \(slug) SwiftUI preview")
    }
}
#endif
