// cspell:words Terminado Ahora
import SwiftUI
import Testing
@testable import LumenUI

@Test func classicCardsKeepFullBordersAndNoShadowWithoutFlatteningOverlays() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.classic, scheme: scheme)
        #expect(theme.cardBorder(increasedContrast: false) == theme.colors.line)
        #expect(theme.cardShadow(.sm) == nil)
        #expect(theme.depthShadow(.lg) != nil)
        let derived = LumenTheme(LumenNamedTheme.classic.overridingColors { colors, _ in colors }, scheme: scheme)
        #expect(derived.cardShadow(.sm) == nil)
        #expect(derived.cardBorder(increasedContrast: false) == derived.colors.line)
    }
    #expect(LumenTheme.light.cardShadow(.sm) != nil)
}

@Test func statTrendsUseIndependentToneAndDirectionalIcons() {
    for theme in [LumenTheme.light, .dark] {
        let style = LumenStatTrendStyle.resolve(theme: theme, tone: .success)
        #expect(style.fill == lumenColorMix(theme.colors.success, 0.12, theme.colors.surface))
        #expect(style.text == theme.toneText(theme.colors.success, weight: 0.6))
        let neutral = LumenStatTrendStyle.resolve(theme: theme, tone: .neutral)
        #expect(neutral.fill == lumenColorMix(theme.colors.inkMuted, 0.08, theme.colors.surface))
        #expect(neutral.text == theme.colors.inkMuted)
    }
    #expect(LumenStatTrendDirection.up.icon == .arrowUp)
    #expect(LumenStatTrendDirection.down.icon == .arrowDown)
}

@Test func kanbanMovesPreserveOptionalLocalizedMetadata() throws {
    let card = LumenKanbanCard(id: "design", label: "Diseño", meta: "Ana · Hoy")
    let model = LumenKanbanModel(columns: [
        .init(id: "todo", label: "Pendiente", cards: [card]),
        .init(id: "done", label: "Terminado", cards: [])
    ])
    let moved = try #require(model.moving(card.id, toColumnId: "done", toIndex: 0))
    #expect(moved[1].cards[0].meta == "Ana · Hoy")
    #expect(LumenKanbanCard(id: "old", label: "Existing call").meta == nil)
}

@Test func nowLineUsesHostTimeAndOmitsOtherDaysAndOutOfRangeMinutes() throws {
    let day = try #require(LumenCalendarDay(key: "2026-03-08"))
    let tomorrow = try #require(day.addingDays(1))
    let now = LumenScheduleNow(day: day, minute: 615, label: "Ahora, 10:15")
    #expect(now.offset(on: day, startHour: 8, endHour: 18) == 135)
    #expect(now.offset(on: tomorrow, startHour: 8, endHour: 18) == nil)
    #expect(now.offset(on: day, startHour: 11, endHour: 18) == nil)
    #expect(LumenScheduleNow(day: day, minute: -1, label: "Now").offset(on: day, startHour: 0, endHour: 24) == nil)
    #expect(LumenScheduleNow(day: day, minute: 1440, label: "Now").offset(on: day, startHour: 0, endHour: 24) == nil)
    #expect(LumenScheduleNow(day: day, minute: 480, label: "Now").offset(on: day, startHour: 8, endHour: 18) == 0)
    #expect(LumenScheduleNow(day: day, minute: 1080, label: "Now").offset(on: day, startHour: 8, endHour: 18) == nil)
}

#if os(macOS)
@MainActor @Test func optionalPresentationAndSettingsCompositionKeepExistingCalls() {
    _ = LumenStat("Revenue", value: "$12k")
    _ = LumenStat("Revenue", value: "$12k", trend: .init("12% this month", direction: .up, tone: .success))
    _ = Text("Edit").lumenSheet(isPresented: .constant(true), closeLabel: "Cerrar") { Text("Contents") }
    _ = Text("Edit").lumenSheet(isPresented: .constant(true), dismissible: false, closeLabel: "Cerrar",
                               actions: { Text("Save") }) { Text("Contents") }
    _ = LumenSettingsGroup {
        LumenSettingsRow("Notifications") { LumenToggle("Enabled", isOn: .constant(true)) }
        LumenSettingsRow("Sync") { LumenToggle("Enabled", isOn: .constant(false)) }
    }
}
#endif
