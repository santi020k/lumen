import LumenWidgetUI
import SwiftUI
import WidgetKit

private struct LumenWidgetEntry: TimelineEntry {
  let date: Date
  var isPlaceholder = false

  // This is a sample snapshot, not a running timer or a health measurement.
  let completedMinutes = 18.0
  let sessionMinutes = 25.0
}

private struct LumenWidgetProvider: TimelineProvider {
  func placeholder(in _: Context) -> LumenWidgetEntry {
    LumenWidgetEntry(date: Date(), isPlaceholder: true)
  }

  func getSnapshot(in _: Context, completion: @escaping (LumenWidgetEntry) -> Void) {
    completion(LumenWidgetEntry(date: Date()))
  }

  func getTimeline(in _: Context, completion: @escaping (Timeline<LumenWidgetEntry>) -> Void) {
    completion(Timeline(entries: [LumenWidgetEntry(date: Date())], policy: .never))
  }
}

private struct LumenWidgetPlaygroundView: View {
  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.dynamicTypeSize) private var dynamicTypeSize
  @Environment(\.widgetFamily) private var family

  let entry: LumenWidgetEntry

  @ViewBuilder
  var body: some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(for: .widget) { backgroundColor }
    } else {
      content.background(backgroundColor)
    }
  }

  private var backgroundColor: Color {
    colorScheme == .dark ? LumenWidgetColors.dark.canvas : LumenWidgetColors.light.canvas
  }

  private var content: some View {
    Group {
      switch family {
      case .systemMedium where !dynamicTypeSize.isAccessibilitySize:
        mediumContent
      case .accessoryRectangular:
        rectangularContent
      case .accessoryCircular:
        circularContent
      case .accessoryInline:
        Label("Focus demo · 7 min left", systemImage: "timer")
      default:
        compactContent
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .redacted(reason: entry.isPlaceholder ? .placeholder : [])
    .accessibilityElement(children: .contain)
  }

  private var compactContent: some View {
    VStack(alignment: .leading, spacing: LumenWidgetSpacing.sm) {
      if !dynamicTypeSize.isAccessibilitySize {
        LumenWidgetBadge(.verbatim("Focus demo"), iconSystemName: "sparkles", tone: .accent)
      }
      Spacer(minLength: LumenWidgetSpacing.zero)
      LumenWidgetCompactStat(
        label: .verbatim("Minutes left"),
        value: .verbatim("07:00"),
        tone: .primary
      )
      Spacer(minLength: LumenWidgetSpacing.zero)
      if !dynamicTypeSize.isAccessibilitySize {
        sessionProgress(showsValue: false)
      }
    }
  }

  private var mediumContent: some View {
    HStack(alignment: .top, spacing: LumenWidgetSpacing.xl) {
      VStack(alignment: .leading, spacing: LumenWidgetSpacing.sm) {
        LumenWidgetBadge(.verbatim("Focus demo"), iconSystemName: "sparkles", tone: .accent)
        Spacer(minLength: LumenWidgetSpacing.zero)
        LumenWidgetCompactStat(
          label: .verbatim("Minutes left"),
          value: .verbatim("07:00"),
          tone: .primary,
          detail: .verbatim("One thing at a time")
        )
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)

      VStack(alignment: .leading, spacing: LumenWidgetSpacing.md) {
        LumenWidgetIcon(systemName: "timer", tone: .accent, size: 24)
        Spacer(minLength: LumenWidgetSpacing.zero)
        sessionProgress(showsValue: true)
        LumenWidgetText(.verbatim("18 of 25 minutes"), style: .caption, tone: .secondary)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
  }

  private var rectangularContent: some View {
    VStack(alignment: .leading, spacing: LumenWidgetSpacing.xs) {
      LumenWidgetText(.verbatim("Focus demo · 7 min left"), style: .label)
      LumenWidgetProgress(
        .verbatim("Session"),
        value: entry.completedMinutes,
        maximum: entry.sessionMinutes,
        showsValue: false,
        valueLabel: .verbatim("18 of 25 minutes")
      )
    }
  }

  private var circularContent: some View {
    Gauge(value: entry.completedMinutes, in: 0...entry.sessionMinutes) {
      Image(systemName: "timer")
    } currentValueLabel: {
      Text("7").monospacedDigit()
    }
    .gaugeStyle(.accessoryCircularCapacity)
    .widgetAccentable()
    .accessibilityLabel(Text("Focus demo"))
    .accessibilityValue(Text("7 minutes remaining"))
  }

  private func sessionProgress(showsValue: Bool) -> some View {
    LumenWidgetProgress(
      .verbatim("Session"),
      value: entry.completedMinutes,
      maximum: entry.sessionMinutes,
      showsValue: showsValue
    )
  }
}

private struct LumenWidgetPlayground: Widget {
  let kind = "LumenWidgetPlayground"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: LumenWidgetProvider()) { entry in
      LumenWidgetPlaygroundView(entry: entry)
    }
    .configurationDisplayName("Lumen Widget")
    .description("A sample focus session with adaptive metrics and progress.")
    .supportedFamilies([
      .systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline
    ])
  }
}

@main
private struct LumenWidgetPlaygroundBundle: WidgetBundle {
  var body: some Widget {
    LumenWidgetPlayground()
  }
}
