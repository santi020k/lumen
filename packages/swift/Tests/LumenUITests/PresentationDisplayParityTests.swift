import SwiftUI
import Testing
@testable import LumenUI

/// The 8-bit sRGB channels a color resolves to.
private func channels(_ color: Color) throws -> [Int] {
    let value = try #require(LumenRGB(color))
    return [value.red, value.green, value.blue].map { Int($0.rounded()) }
}

private let roundedRadii = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark,
                                           radii: LumenThemeRadii(sm: 10, md: 14, lg: 20))

// MARK: - Scrim

@Test func lightScrimIsTheWebInkTintAt48Percent() throws {
    let scrim = LumenScrim.resolve(scheme: .light, reduceTransparency: false)
    // hsl(240 16% 8%) in 8-bit sRGB.
    #expect(try channels(scrim.color) == [17, 17, 24])
    #expect(scrim.opacity == 0.48)
}

@Test func darkScrimIsBlackAt60PercentInEveryTransparencyMode() throws {
    for reduceTransparency in [false, true] {
        let scrim = LumenScrim.resolve(scheme: .dark, reduceTransparency: reduceTransparency)
        #expect(try channels(scrim.color) == [0, 0, 0])
        #expect(scrim.opacity == 0.6)
    }
}

@Test func reducedTransparencyDeepensTheLightScrim() throws {
    let scrim = LumenScrim.resolve(scheme: .light, reduceTransparency: true)
    #expect(try channels(scrim.color) == [17, 17, 24])
    #expect(scrim.opacity == 0.6)
    let alpha = try #require(LumenRGB(scrim.fill)).alpha
    #expect(abs(alpha - 0.6) < 0.001)
}

// MARK: - Section header

@Test func sectionHeaderCountPillsAreMutedCapsulesWithSoftInk() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenCountPillStyle.resolve(theme: theme)
            == LumenCountPillStyle(fill: colors.surfaceMuted, border: colors.line, foreground: colors.inkSoft))
    }
    // `.ui-section-header__count`: 0.75rem bold digits, 0.5rem inline padding, 1.375rem tall.
    #expect(LumenCountPillStyle.fontSize == 12)
    #expect(LumenCountPillStyle.weight == .bold)
    #expect(LumenCountPillStyle.horizontalPadding == 8)
    #expect(LumenCountPillStyle.minHeight == 22)
    #expect(LumenCountPillStyle.borderWidth == 1)
}

@Test func sectionHeaderTypeMatchesTheCompactWebHeader() {
    #expect(LumenSectionHeaderMetrics.titleSize == 18)
    #expect(LumenSectionHeaderMetrics.titleTracking == -0.01)
    #expect(LumenSectionHeaderMetrics.descriptionSize == 14)
}

// MARK: - Sheet

@Test func sheetDividersStayHiddenUntilTheBodyScrolls() {
    // Content that fits never draws a divider, even when it is offset by a bounce.
    #expect(LumenScrollEdges.resolve(offset: 0, contentHeight: 200, viewportHeight: 300) == .none)
    #expect(LumenScrollEdges.resolve(offset: 12, contentHeight: 300, viewportHeight: 300) == .none)
    // An unmeasured viewport reports nothing rather than flashing both dividers.
    #expect(LumenScrollEdges.resolve(offset: 0, contentHeight: 900, viewportHeight: 0) == .none)
    #expect(LumenScrollEdges.resolve(offset: .nan, contentHeight: 900, viewportHeight: 300) == .none)
}

@Test func sheetDividersTrackHiddenContentAboveAndBelow() {
    let top = LumenScrollEdges.resolve(offset: 0, contentHeight: 900, viewportHeight: 300)
    #expect(top == LumenScrollEdges(contentAbove: false, contentBelow: true))
    let middle = LumenScrollEdges.resolve(offset: 200, contentHeight: 900, viewportHeight: 300)
    #expect(middle == LumenScrollEdges(contentAbove: true, contentBelow: true))
    let bottom = LumenScrollEdges.resolve(offset: 600, contentHeight: 900, viewportHeight: 300)
    #expect(bottom == LumenScrollEdges(contentAbove: true, contentBelow: false))
    // Half a point of layout rounding is not scrolling.
    #expect(LumenScrollEdges.resolve(offset: 0.4, contentHeight: 900, viewportHeight: 300).contentAbove == false)
    #expect(LumenScrollEdges.resolve(offset: 599.6, contentHeight: 900, viewportHeight: 300).contentBelow == false)
}

@Test func sheetTypeMatchesTheWebDialog() {
    #expect(LumenSheetMetrics.titleSize == 18)
    #expect(LumenSheetMetrics.descriptionSize == 14)
    #expect(LumenSheetMetrics.framePadding == 24)
    #expect(LumenSheetMetrics.regionGap == 12)
}

// MARK: - Navigation bar

@Test func selectedDestinationsSitOnABrandSoftPillWithAnInkLabel() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenNavigationItemStyle.resolve(theme: theme, selected: true)
            == LumenNavigationItemStyle(pill: colors.brandSoft, icon: colors.brand, label: colors.ink))
        #expect(LumenNavigationItemStyle.resolve(theme: theme, selected: false)
            == LumenNavigationItemStyle(pill: .clear, icon: colors.inkMuted, label: colors.inkMuted))
    }
    #expect(LumenNavigationItemStyle.labelSize == 12)
}

// MARK: - Avatar

@Test func avatarInitialsKeepTheWebProportion() {
    #expect(LumenAvatarSize.md.fallbackFontSize == 14)
    #expect(LumenAvatarSize.sm.fallbackFontSize == 12)
    #expect(LumenAvatarSize.lg.fallbackFontSize == 20)
}

#if os(iOS) || os(macOS) || os(visionOS)
// MARK: - Skeleton

@Test @MainActor func skeletonDotsStayCenteredOnShortLinesAndLargerBlocks() {
    let thin = LumenSkeleton.dotPath(in: CGSize(width: 20, height: 3))
    #expect(thin.contains(CGPoint(x: 2.5, y: 1.5)))
    #expect(thin.contains(CGPoint(x: 17.5, y: 1.5)))
    #expect(!thin.contains(CGPoint(x: 5, y: 1.5)))
    let block = LumenSkeleton.dotPath(in: CGSize(width: 16, height: 16))
    #expect(block.contains(CGPoint(x: 8, y: 8)))
    #expect(block.contains(CGPoint(x: 13, y: 13)))
    #expect(LumenSkeleton.dotPath(in: .zero).isEmpty)
}

@Test func skeletonsPulseFromFullOpacityTo55PercentOver1Point6Seconds() {
    let motion = LumenSkeletonMotion.resolve(reduceMotion: false)
    #expect(motion.animates)
    #expect(motion.cycleDuration == 1.6)
    #expect(motion.opacity(dimmed: false) == 1)
    #expect(motion.opacity(dimmed: true) == 0.55)
    #expect(motion.animation != nil)
}

@Test func reduceMotionHoldsSkeletonsStillAtFullOpacity() {
    let motion = LumenSkeletonMotion.resolve(reduceMotion: true)
    #expect(!motion.animates)
    #expect(motion.animation == nil)
    // Even a pulse already dimmed when Reduce Motion turns on settles at full opacity.
    #expect(motion.opacity(dimmed: true) == 1)
    #expect(motion.opacity(dimmed: false) == 1)
}

// MARK: - Schedule

@Test func scheduleEventsAreBrandSoftBlocksWithABrandBar() {
    for theme in [LumenTheme.light, LumenTheme.dark] {
        let colors = theme.colors
        #expect(LumenScheduleEventChrome.resolve(theme: theme)
            == LumenScheduleEventChrome(fill: colors.brandSoft, bar: colors.brand, title: colors.ink,
                                        time: colors.inkSoft, cornerRadius: 3))
    }
    #expect(LumenScheduleEventChrome.barWidth == 3)
    #expect(LumenScheduleEventChrome.titleSize == 13)
    #expect(LumenScheduleEventChrome.timeSize == 12)
    #expect(LumenScheduleEventChrome.verticalPadding == 6)
    #expect(LumenScheduleEventChrome.horizontalPadding == 8)
}

@Test func scheduleEventCornersHalveTheNamedThemeSmallRadius() {
    let theme = LumenTheme(roundedRadii, scheme: .light)
    #expect(LumenScheduleEventChrome.resolve(theme: theme).cornerRadius == 5)
}

// MARK: - Kanban

@Test func kanbanColumnsAreQuietMutedFillsAroundBorderedCards() throws {
    let theme = LumenTheme.light
    let chrome = LumenKanbanChrome.resolve(theme: theme, increasedContrast: false)
    #expect(chrome.columnFill == theme.colors.surfaceMuted)
    #expect(chrome.columnRadius == LumenRadius.lg)
    #expect(chrome.card.fill == theme.colors.surface)
    #expect(try channels(chrome.card.border) == channels(theme.cardBorder(increasedContrast: false)))
    #expect(chrome.cardRadius == LumenRadius.lg)
    #expect(chrome.cardTitle == theme.colors.ink)
    // `.ui-kanban__column > .ui-card`: 0.75rem × 0.875rem padding and 0.875rem text.
    #expect(LumenKanbanChrome.columnPadding == 12)
    #expect(LumenKanbanChrome.cardVerticalPadding == 12)
    #expect(LumenKanbanChrome.cardHorizontalPadding == 14)
    #expect(LumenKanbanChrome.cardTitleSize == 14)
    #expect(LumenKanbanChrome.headerSize == 13)
    #expect(LumenKanbanChrome.boardSpacing == 14)
}

@Test func kanbanCardsRestoreTheFullLineForIncreasedContrast() {
    let theme = LumenTheme.dark
    #expect(LumenKanbanChrome.resolve(theme: theme, increasedContrast: true).card.border == theme.colors.line)
}

@Test func kanbanRadiiFollowNamedThemes() {
    let chrome = LumenKanbanChrome.resolve(theme: LumenTheme(roundedRadii, scheme: .dark), increasedContrast: false)
    #expect(chrome.columnRadius == 20)
    #expect(chrome.cardRadius == 20)
}

@Test func kanbanMoveIconsPointTowardTheirDestination() {
    // Within a column, earlier positions move up and later ones down.
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 1, targetColumn: 1, sourceIndex: 2, position: 1) == .chevronUp)
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 1, targetColumn: 1, sourceIndex: 2, position: 3) == .chevronDown)
    // Adjacent columns take a single chevron; columns further away take a double one.
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 1, targetColumn: 0, sourceIndex: 0, position: 4) == .chevronLeft)
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 1, targetColumn: 2, sourceIndex: 0, position: 0) == .chevronRight)
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 3, targetColumn: 0, sourceIndex: 0, position: 0) == .chevronsLeft)
    #expect(LumenKanbanMoveIcon.resolve(sourceColumn: 0, targetColumn: 3, sourceIndex: 0, position: 0) == .chevronsRight)
}
#endif
