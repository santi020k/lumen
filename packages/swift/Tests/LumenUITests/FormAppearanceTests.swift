#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

/// The 8-bit sRGB channels a color resolves to.
private func rgb(_ color: Color) throws -> [Int] {
    let value = try #require(LumenRGB(color))
    return [value.red, value.green, value.blue].map { Int($0.rounded()) }
}

private let everyFieldState = [
    LumenFieldState(), LumenFieldState(focused: true), LumenFieldState(invalid: true),
    LumenFieldState(focused: true, invalid: true), LumenFieldState(readOnly: true), LumenFieldState(disabled: true)
]

// MARK: - Defaults

@Test func formFieldsKeepTheirBoxAndTopLabelUntilAContainerChangesThem() {
    let values = EnvironmentValues()
    #expect(values.lumenFieldVariant == .outline)
    #expect(values.lumenLabelPlacement == .top)
    #expect(values.lumenFieldSetScope == nil)
    #expect(values.lumenInsideFieldLabel?.required == nil)
    #expect(LumenFieldVariant.allCases.map(\.rawValue) == ["outline", "filled", "underline", "quiet", "soft", "inset"])
    #expect(LumenFieldVariant.allCases.filter(\.tracksHover) == [.quiet, .soft])
    #expect(LumenLabelPlacement.allCases.map(\.rawValue) == ["top", "inside", "start"])
    #expect(LumenFieldSpan.allCases.map(\.units) == [6, 3, 2])
}

@Test func outlineIgnoresHoverContrastAndPointerSoTheDefaultNeverChanges() {
    for theme in [LumenTheme.light, .dark, LumenTheme(.signal, scheme: .light)] {
        for state in everyFieldState {
            let legacy = LumenFieldChrome.resolve(theme: theme, focused: state.focused, invalid: state.invalid,
                                                  readOnly: state.readOnly, disabled: state.disabled)
            let resolved = LumenFieldChrome.resolve(theme: theme, state: state, variant: .outline, hovered: true,
                                                    hasPointer: true, increasedContrast: true)
            #expect(resolved == legacy)
            #expect(resolved.bottomLine == nil)
            #expect(!resolved.square)
        }
    }
}

@Test func fieldStateDropsFocusItCannotShow() {
    #expect(LumenFieldState(focused: true).focused)
    #expect(!LumenFieldState(focused: true, readOnly: true).focused)
    #expect(!LumenFieldState(focused: true, disabled: true).focused)
}

// MARK: - Looks

@Test func filledFieldsRestOnATintWithAFullStrengthLine() throws {
    let theme = LumenTheme.light
    let colors = theme.colors
    let rest = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(), variant: .filled)
    #expect(try rgb(rest.background) == rgb(lumenColorMix(colors.surfaceStrong, 0.62, colors.surfaceMuted)))
    #expect(rest.border == .clear)
    #expect(rest.shadow == nil)
    let line = try #require(rest.bottomLine)
    #expect(line.width == 1.5)
    #expect(try rgb(line.color) == rgb(lumenColorMix(colors.inkMuted, 0.7, colors.line)))

    let focused = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(focused: true), variant: .filled)
    #expect(focused.border == colors.brand)
    #expect(focused.borderWidth == LumenControlMetrics.focusRingWidth)
    #expect(focused.haloColor == colors.brand)
    #expect(focused.bottomLine == nil)

    // An error draws the same border as the default box.
    let invalid = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(invalid: true), variant: .filled)
    let boxed = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(invalid: true))
    #expect(try rgb(invalid.border) == rgb(boxed.border))
}

@Test func underlinedFieldsKeepOnlyTheirLineInEveryState() throws {
    let theme = LumenTheme.dark
    for state in everyFieldState {
        let chrome = LumenFieldChrome.resolve(theme: theme, state: state, variant: .underline)
        #expect(chrome.border == .clear)
        #expect(chrome.haloColor == nil)
        #expect(chrome.square)
        #expect(chrome.background == (state.muted ? theme.colors.surfaceMuted : .clear))
        #expect(chrome.bottomLine?.width == (state.focused ? 3 : 1.5))
    }
    let focused = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(focused: true), variant: .underline)
    #expect(focused.bottomLine?.color == theme.colors.brand)
    let failed = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(focused: true, invalid: true),
                                          variant: .underline)
    #expect(failed.bottomLine?.color == theme.colors.danger)
}

@Test func quietFieldsShowTheirPlaceOnHoverOrKeepATintOnTouch() {
    let theme = LumenTheme.light
    let muted = theme.colors.surfaceMuted
    func quiet(_ state: LumenFieldState = LumenFieldState(), hovered: Bool = false, hasPointer: Bool) -> LumenFieldChrome {
        .resolve(theme: theme, state: state, variant: .quiet, hovered: hovered, hasPointer: hasPointer)
    }
    let rest = quiet(hasPointer: true)
    #expect(rest.background == .clear)
    #expect(rest.border == .clear)
    #expect(rest.bottomLine == nil)
    #expect(quiet(hovered: true, hasPointer: true).background == muted)
    #expect(quiet(hasPointer: false).background == muted)
    #expect(quiet(LumenFieldState(disabled: true), hasPointer: true).background == muted)

    // Focus and errors always draw the frame, with or without a pointer.
    for hasPointer in [true, false] {
        let focused = quiet(LumenFieldState(focused: true), hovered: true, hasPointer: hasPointer)
        #expect(focused.border == theme.colors.brand)
        #expect(focused.haloColor == theme.colors.brand)
        #expect(quiet(LumenFieldState(invalid: true), hasPointer: hasPointer).border != .clear)
    }
}

@Test func softFieldsRestOnABrandTintAndShowTheirFrameOnlyWhenNeeded() throws {
    let theme = LumenTheme.light
    let colors = theme.colors
    func soft(_ state: LumenFieldState = LumenFieldState(), hovered: Bool = false, hasPointer: Bool = true,
              increasedContrast: Bool = false) -> LumenFieldChrome {
        .resolve(theme: theme, state: state, variant: .soft, hovered: hovered, hasPointer: hasPointer,
                 increasedContrast: increasedContrast)
    }
    let rest = soft()
    #expect(try rgb(rest.background) == rgb(lumenColorMix(colors.brandSoft, 0.45, colors.surfaceMuted)))
    #expect(rest.border == .clear)
    #expect(rest.shadow == nil)
    #expect(rest.innerShadow == nil)
    #expect(rest.bottomLine == nil)
    #expect(rest.roundCorners)
    #expect(LumenFieldLook.cornerRadius(rest, theme: theme) == theme.surfaceRadius(.md))
    #expect(LumenFieldLook.cornerRadius(rest, theme: theme) > theme.controlRadius)

    // A pointer deepens the tint; touch keeps the resting tint, and focus never takes the hover tint.
    let hover = try rgb(lumenColorMix(colors.brandSoft, 0.55, colors.surfaceStrong))
    #expect(try rgb(soft(hovered: true).background) == hover)
    #expect(try rgb(soft(hovered: true, hasPointer: false).background) == rgb(rest.background))
    #expect(try rgb(soft(LumenFieldState(focused: true), hovered: true).background) == rgb(rest.background))
    #expect(soft(LumenFieldState(readOnly: true), hovered: true).background == colors.surfaceMuted)
    #expect(soft(LumenFieldState(disabled: true)).background == colors.surfaceMuted)

    // Focus and errors draw the same edge as the default box.
    for state in [LumenFieldState(focused: true), LumenFieldState(invalid: true), LumenFieldState(focused: true, invalid: true)] {
        let boxed = LumenFieldChrome.resolve(theme: theme, state: state)
        let chrome = soft(state)
        #expect(try rgb(chrome.border) == rgb(boxed.border))
        #expect(chrome.borderWidth == boxed.borderWidth)
        #expect(chrome.haloColor == boxed.haloColor)
    }
}

@Test func insetFieldsKeepTheirFrameAndAWellInsideIt() throws {
    let theme = LumenTheme.light
    let colors = theme.colors
    func inset(_ state: LumenFieldState = LumenFieldState()) -> LumenFieldChrome {
        .resolve(theme: theme, state: state, variant: .inset, hovered: true, hasPointer: true)
    }
    let rest = inset()
    #expect(try rgb(rest.background) == rgb(lumenColorMix(colors.surfaceMuted, 0.7, colors.canvas)))
    #expect(try rgb(rest.border) == rgb(LumenFieldLook.restingEdge(theme)))
    #expect(rest.shadow == nil)
    #expect(rest.innerShadow == LumenFieldLook.well)
    #expect(!rest.roundCorners)
    #expect(!rest.square)

    // Focus keeps the well under the ring, as the web focus shadow does.
    let focused = inset(LumenFieldState(focused: true))
    #expect(focused.border == colors.brand)
    #expect(focused.haloColor == colors.brand)
    #expect(focused.innerShadow == LumenFieldLook.well)
    let failed = inset(LumenFieldState(focused: true, invalid: true))
    #expect(failed.border == colors.danger)
    #expect(failed.haloColor == colors.danger)
    #expect(try rgb(inset(LumenFieldState(invalid: true)).border)
        == rgb(LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(invalid: true)).border))

    // Read-only and disabled fields lose the well with the rest of the muted looks.
    for state in [LumenFieldState(readOnly: true), LumenFieldState(disabled: true)] {
        #expect(inset(state).innerShadow == nil)
        #expect(inset(state).background == colors.surfaceMuted)
    }
    // Hover never changes an inset field.
    #expect(LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(), variant: .inset) == rest)
}

@Test func softAndInsetFieldsDrawEveryStateInEveryTheme() {
    for theme in [LumenTheme.light, .dark, LumenTheme(.signal, scheme: .light), LumenTheme(.paper, scheme: .dark)] {
        for variant in [LumenFieldVariant.soft, .inset] {
            for state in everyFieldState {
                let chrome = LumenFieldChrome.resolve(theme: theme, state: state, variant: variant)
                #expect(chrome.foreground == state.foreground(theme))
                #expect(chrome.background != .clear)
                #expect(chrome.bottomLine == nil)
                #expect((chrome.haloColor != nil) == state.focused)
                if state.focused || state.invalid { #expect(chrome.border != .clear) }
            }
        }
    }
}

@Test func fieldSetsFollowTheTintedLooks() throws {
    let theme = LumenTheme.light
    #expect(LumenFieldLook.setFill(theme, variant: .outline) == theme.colors.surface)
    #expect(LumenFieldLook.setFill(theme, variant: .underline) == theme.colors.surface)
    #expect(LumenFieldLook.setFill(theme, variant: .quiet) == theme.colors.surface)
    #expect(try rgb(LumenFieldLook.setFill(theme, variant: .filled)) == rgb(LumenFieldLook.tint(theme)))
    #expect(try rgb(LumenFieldLook.setFill(theme, variant: .soft)) == rgb(LumenFieldLook.softTint(theme)))
    #expect(try rgb(LumenFieldLook.setFill(theme, variant: .inset)) == rgb(LumenFieldLook.insetFill(theme)))
}

@Test func increasedContrastGivesFilledQuietAndSoftFieldsTheirBorderBack() throws {
    let theme = LumenTheme.light
    let edge = try rgb(LumenFieldLook.restingEdge(theme))
    for variant in [LumenFieldVariant.filled, .quiet, .soft, .inset] {
        let chrome = LumenFieldChrome.resolve(theme: theme, state: LumenFieldState(), variant: variant,
                                              increasedContrast: true)
        #expect(try rgb(chrome.border) == edge)
        #expect(chrome.borderWidth == 1)
    }
}

@Test func fieldsJoinedToASetLeaveTheirStateToTheCell() {
    let theme = LumenTheme.light
    for variant in LumenFieldVariant.allCases {
        for state in everyFieldState {
            let chrome = LumenFieldChrome.resolve(theme: theme, state: state, variant: variant, joined: true)
            #expect(chrome.background == .clear)
            #expect(chrome.border == .clear)
            #expect(chrome.haloColor == nil)
            #expect(chrome.shadow == nil)
            #expect(chrome.bottomLine == nil)
            #expect(chrome.foreground == state.foreground(theme))
        }
    }
}

@Test func hairlineFieldsOnlyRecolorTheirEdge() {
    let theme = LumenTheme.light
    let rest = LumenFieldChrome.hairline(theme: theme, state: LumenFieldState())
    #expect(rest.background == theme.colors.surface)
    #expect(rest.border == theme.colors.line)
    #expect(rest.borderWidth == 0.5)
    #expect(rest.shadow == nil)
    #expect(LumenFieldChrome.hairline(theme: theme, state: LumenFieldState(focused: true)).border == theme.colors.brand)
    let failed = LumenFieldChrome.hairline(theme: theme, state: LumenFieldState(focused: true, invalid: true))
    #expect(failed.border == theme.colors.danger)
    #expect(failed.haloColor == nil)
    #expect(LumenFieldChrome.hairline(theme: theme, state: LumenFieldState(readOnly: true)).background
        == theme.colors.surfaceMuted)
}

@Test func fieldTextFollowsTheEdgeOfEachLook() {
    func padding(_ resting: CGFloat, _ variant: LumenFieldVariant, joined: Bool = false) -> CGFloat {
        LumenFieldLook.horizontalPadding(resting: resting, variant: variant, joined: joined)
    }
    #expect(LumenFieldVariant.allCases.map { padding(12, $0) } == [12, 12, 0, 8, 12, 12])
    // An editor with its own insets shifts by the same distance, so its text still lines up.
    #expect(LumenFieldVariant.allCases.map { padding(8, $0) } == [8, 8, -4, 4, 8, 8])
    // Parts that pad themselves stay flush, and cells keep the boxed padding.
    #expect(LumenFieldVariant.allCases.allSatisfy { padding(0, $0) == 0 })
    #expect(LumenFieldVariant.allCases.allSatisfy { padding(12, $0, joined: true) == 12 })
}

#if os(iOS) || os(macOS) || os(visionOS)
@Test func codeCellsKeepAnEdgeInEveryLook() throws {
    let theme = LumenTheme.light
    func cell(_ variant: LumenFieldVariant, active: Bool = false) -> LumenOTPCellStyle {
        .resolve(theme: theme, active: active, invalid: false, disabled: false, variant: variant)
    }
    #expect(cell(.outline) == LumenOTPCellStyle.resolve(theme: theme, active: false, invalid: false, disabled: false))
    let edge = try rgb(LumenFieldLook.restingEdge(theme))
    #expect(try rgb(cell(.filled).border) == edge)
    #expect(try rgb(cell(.quiet).border) == edge)
    let underlined = cell(.underline)
    let line = try #require(underlined.bottomLine)
    #expect(underlined.border == .clear)
    #expect(try rgb(line.color) == edge)
    #expect(cell(.underline, active: true).bottomLine == LumenFieldLine(color: theme.colors.brand, width: 3))
    #expect(cell(.quiet, active: true).haloColor == theme.colors.brand)

    // Soft cells mark themselves with a tint and take their edge back for the caret, errors and contrast.
    let soft = cell(.soft)
    #expect(soft.border == .clear)
    #expect(try rgb(soft.fill) == rgb(LumenFieldLook.softTint(theme)))
    #expect(soft.cornerRadius(theme: theme) == theme.surfaceRadius(.md))
    #expect(cell(.soft, active: true).border == theme.colors.brand)
    #expect(cell(.soft, active: true).haloColor == theme.colors.brand)
    #expect(LumenOTPCellStyle.resolve(theme: theme, active: false, invalid: true, disabled: false, variant: .soft).border
        != .clear)
    let contrasted = LumenOTPCellStyle.resolve(theme: theme, active: false, invalid: false, disabled: false,
                                               variant: .soft, increasedContrast: true)
    #expect(try rgb(contrasted.border) == edge)

    // Inset cells keep their edge and a well, with no outer shadow.
    let inset = cell(.inset)
    #expect(try rgb(inset.border) == edge)
    #expect(try rgb(inset.fill) == rgb(LumenFieldLook.insetFill(theme)))
    #expect(inset.innerShadow == LumenFieldLook.well)
    #expect(inset.shadow == nil)
    #expect(cell(.inset, active: true).haloColor == theme.colors.brand)
    #expect(inset.cornerRadius(theme: theme) == theme.controlRadius)
}
#endif

// MARK: - Label placement

@Test func labelsFollowThePlacementOnlyWhereAFrameCanHoldThem() {
    func arrangement(_ placement: LumenLabelPlacement, scope: LumenFieldSetScope? = nil,
                     labelOnTop: Bool = false) -> LumenFieldArrangement {
        .resolve(placement: placement, scope: scope, labelOnTop: labelOnTop)
    }
    #expect(LumenLabelPlacement.allCases.map { arrangement($0) } == [.top, .inside, .start])
    for placement in LumenLabelPlacement.allCases {
        #expect(arrangement(placement, labelOnTop: true) == .top)
        // A field set names its own fields, and content deeper in a cell starts over.
        #expect(arrangement(placement, scope: .cell, labelOnTop: true) == .cell)
        #expect(arrangement(placement, scope: .content) == .top)
    }
}

@Test func insideLabelsMakeFieldsAtLeastFiftySixPointsTall() {
    #expect(LumenFieldMetrics.frameMinHeight(44, labelInside: false) == 44)
    #expect(LumenFieldMetrics.frameMinHeight(44, labelInside: true) == 56)
    #expect(LumenFieldMetrics.frameMinHeight(28, labelInside: true) == 56)
    #expect(LumenFieldMetrics.frameMinHeight(LumenFieldMetrics.largeHeight, labelInside: true) == 64)
}

@Test func leadingLabelsNeedRoomAndReturnAboveTheControl() {
    #expect(LumenStartLabelLayout.isBeside(width: 400, stacked: false))
    #expect(!LumenStartLabelLayout.isBeside(width: 399, stacked: false))
    #expect(!LumenStartLabelLayout.isBeside(width: 800, stacked: true))
    #expect(!LumenStartLabelLayout.isBeside(width: nil, stacked: false))

    func frames(width: CGFloat?, stacked: Bool = false) -> [CGRect] {
        LumenStartLabelLayout.frames(width: width, stacked: stacked, controlHeight: 44, spacing: 8,
                                     labelSize: { CGSize(width: min($0 ?? 90, 90), height: 20) },
                                     fieldSize: { CGSize(width: $0 ?? 200, height: 70) })
    }
    // The label centers on the control's first row, not on the control and its messages.
    #expect(frames(width: 500) == [CGRect(x: 0, y: 12, width: 90, height: 20), CGRect(x: 180, y: 0, width: 320, height: 70)])
    let above = [CGRect(x: 0, y: 0, width: 90, height: 20), CGRect(x: 0, y: 28, width: 300, height: 70)]
    #expect(frames(width: 300) == above)
    #expect(frames(width: 500, stacked: true)[1] == CGRect(x: 0, y: 28, width: 500, height: 70))
    #expect(frames(width: nil)[1].width == 200)
}

// MARK: - Field set

@Test func fieldSetRowsPackSpansAndStackWhenNarrow() {
    func rows(_ spans: [LumenFieldSpan], width: CGFloat? = 600, stacked: Bool = false) -> [[Int]] {
        LumenFieldSetLayout.rows(spans: spans, width: width, gap: 1, stacked: stacked)
    }
    #expect(rows([]) == [])
    #expect(rows([.full, .half, .half, .third, .third, .third]) == [[0], [1, 2], [3, 4, 5]])
    // A field that doesn't fit starts the next row.
    #expect(rows([.half, .full, .half, .third, .third]) == [[0], [1], [2, 3], [4]])
    #expect(rows([.half, .half, .full], stacked: true) == [[0], [1], [2]])
    // Three cells need 96 points each and two hairlines; halves still fit in the same width.
    #expect(rows([.third, .third, .third, .half, .half], width: 260) == [[0], [1], [2], [3, 4]])
    #expect(rows([.half, .half], width: nil) == [[0, 1]])
}

@Test func fieldSetCellsReachTheFrameOnWholePoints() {
    let thirds = LumenFieldSetLayout.widths(spans: [.third, .third, .third], width: 400, gap: 1)
    #expect(thirds.reduce(0, +) == 398)
    #expect(thirds.allSatisfy { $0 == $0.rounded() && abs($0 - 398.0 / 3) < 1 })
    #expect(LumenFieldSetLayout.widths(spans: [.half], width: 400, gap: 1) == [400])
    #expect(LumenFieldSetLayout.widths(spans: [.half, .third], width: 501, gap: 1) == [300, 200])
}

@Test func fieldSetCellsRingForFocusAndErrors() {
    let theme = LumenTheme.light
    #expect(LumenFieldCellRing.resolve(theme: theme, report: LumenFieldReport(framed: true)) == nil)
    #expect(LumenFieldCellRing.resolve(theme: theme, report: LumenFieldReport(focused: true))
        == LumenFieldCellRing(color: theme.colors.brand, width: 2))
    #expect(LumenFieldCellRing.resolve(theme: theme, report: LumenFieldReport(invalid: true))
        == LumenFieldCellRing(color: theme.colors.danger, width: 1.5))
    #expect(LumenFieldCellRing.resolve(theme: theme, report: LumenFieldReport(focused: true, invalid: true))
        == LumenFieldCellRing(color: theme.colors.danger, width: 2))
}

@Test func fieldReportsCombineEveryFieldInACell() {
    var report = LumenFieldReport(framed: true)
    LumenFieldReportKey.reduce(value: &report) { LumenFieldReport(focused: true) }
    LumenFieldReportKey.reduce(value: &report) { LumenFieldReport(invalid: true) }
    #expect(report == LumenFieldReport(framed: true, focused: true, invalid: true))
}

// MARK: - Sections and actions

@Test func formSectionsSplitFiveToEightWhenWide() throws {
    #expect(LumenFormSectionLayout.columns(width: 639)?.text == nil)
    #expect(LumenFormSectionLayout.columns(width: nil)?.text == nil)
    let columns = try #require(LumenFormSectionLayout.columns(width: 690))
    #expect(abs(columns.text - 250) < 0.001)
    #expect(abs(columns.fields - 400) < 0.001)
}

@Test func formActionsMoveTheStatusAboveBeforeWrappingButtons() {
    typealias Arrangement = LumenFormActionsLayout.Arrangement
    func arrange(status: CGFloat?, buttons: [CGFloat], width: CGFloat) -> Arrangement {
        LumenFormActionsLayout.arrange(statusWidth: status, buttonWidths: buttons, width: width, spacing: 8)
    }
    #expect(arrange(status: 100, buttons: [80, 80], width: 276) == Arrangement(statusAbove: false, rows: [[0, 1]]))
    #expect(arrange(status: 100, buttons: [80, 80], width: 270) == Arrangement(statusAbove: true, rows: [[0, 1]]))
    #expect(arrange(status: nil, buttons: [80, 80, 80], width: 170) == Arrangement(statusAbove: false, rows: [[0, 1], [2]]))
    // A button wider than the row still gets one.
    #expect(arrange(status: nil, buttons: [300, 80], width: 200) == Arrangement(statusAbove: false, rows: [[0], [1]]))
}

// MARK: - Selection cards

#if os(iOS) || os(macOS) || os(visionOS)
@Test func outlineAndSoftCardsKeepTheirLook() {
    let theme = LumenTheme.light
    let colors = theme.colors
    func card(_ variant: LumenSelectionCardVariant, selected: Bool = false, invalid: Bool = false,
              inactive: Bool = false) -> LumenSelectionCardChrome {
        .resolve(theme: theme, variant: variant, selected: selected, invalid: invalid, inactive: inactive)
    }
    #expect(card(.outline) == LumenSelectionCardChrome(fill: colors.surface, border: colors.line, borderWidth: 1,
                                                       label: colors.ink, icon: colors.inkSoft))
    #expect(card(.soft).fill == colors.surfaceMuted)
    for variant in [LumenSelectionCardVariant.outline, .soft] {
        let selected = card(variant, selected: true)
        #expect(selected.fill == colors.brandSoft)
        #expect(selected.border == colors.brand)
        #expect(selected.borderWidth == 2)
        #expect(card(variant, invalid: true).border == colors.danger)
        #expect(card(variant, selected: true, inactive: true).fill == colors.surfaceMuted)
    }
}

@Test func tilesTintTheirIconAndChipsFillWhenSelected() throws {
    let theme = LumenTheme.light
    let colors = theme.colors
    let tile = LumenSelectionCardChrome.resolve(theme: theme, variant: .tile, selected: false, invalid: false, inactive: false)
    #expect(tile.icon == colors.brand)
    #expect(tile.fill == colors.surface)
    #expect(LumenSelectionCardMetrics.tileIcon == 28)

    func chip(selected: Bool, invalid: Bool = false, inactive: Bool = false) -> LumenSelectionCardChrome {
        .resolve(theme: theme, variant: .chip, selected: selected, invalid: invalid, inactive: inactive)
    }
    #expect(chip(selected: false).label == colors.ink)
    #expect(try rgb(chip(selected: false).border) == rgb(LumenFieldLook.restingEdge(theme)))
    #expect(chip(selected: true).fill == colors.brandSolid)
    #expect(chip(selected: true).label == colors.onBrand)
    #expect(chip(selected: true).icon == colors.onBrand)
    #expect(chip(selected: true, invalid: true).border == colors.danger)
    // The fill is a chip's only sign of its state, so a disabled chip keeps it.
    #expect(chip(selected: true, inactive: true).fill == colors.brandSolid)
    #expect(LumenSelectionCardMetrics.chipMinHeight(.regular) == 44)
    #expect(LumenSelectionCardMetrics.chipMinHeight(.compact) == 40)
}

@Test func choiceListRowsDropTheCardBorderAndKeepTheSelectedFill() {
    let theme = LumenTheme.light
    for variant in [LumenSelectionCardVariant.outline, .soft, .tile, .chip] {
        let row = LumenSelectionCardChrome.resolve(theme: theme, variant: variant, selected: true, invalid: false,
                                                   inactive: false, row: true)
        #expect(row.fill == theme.colors.brandSoft)
        #expect(row.borderWidth == 0)
        #expect(row.label == theme.colors.ink)
    }
    let invalid = LumenSelectionCardChrome.resolve(theme: theme, variant: .outline, selected: false, invalid: true,
                                                   inactive: false, row: true)
    #expect(invalid.border == theme.colors.danger)
}
#endif

// MARK: - Views

#if os(macOS)
@MainActor
private func measuredSize<Content: View>(of content: Content, width: CGFloat) -> CGSize {
    NSHostingView(rootView: content.frame(width: width).fixedSize()).fittingSize
}

@MainActor
@Test func labelledFieldsMoveTheirLabelWithoutChangingTheDefault() {
    let field = LumenFieldGroup("Email") { LumenTextField("name@example.com", text: .constant("")) }
    let plain = measuredSize(of: field, width: 500)
    #expect(measuredSize(of: field.lumenFieldVariant(.outline).lumenLabelPlacement(.top), width: 500) == plain)
    for variant in LumenFieldVariant.allCases {
        #expect(measuredSize(of: field.lumenFieldVariant(variant), width: 500) == plain)
    }
    #expect(measuredSize(of: field.lumenLabelPlacement(.inside), width: 500).height == LumenInsideLabelMetrics.fieldHeight)
    // The nearest container wins.
    #expect(measuredSize(of: field.lumenLabelPlacement(.top).lumenLabelPlacement(.inside), width: 500) == plain)

    let leading = field.lumenLabelPlacement(.start)
    #expect(measuredSize(of: leading, width: 500).height < plain.height)
    // Narrow containers and accessibility text sizes put the label back on top.
    #expect(abs(measuredSize(of: leading, width: 320).height - plain.height) < 1)
    #expect(measuredSize(of: leading.environment(\.dynamicTypeSize, .accessibility2), width: 500).height > plain.height - 1)
}

@MainActor
@Test func fieldSetsShareRowsBetweenShortFields() {
    func address(_ span: LumenFieldSpan, legend: LocalizedStringKey? = nil) -> some View {
        LumenFieldSet(legend: legend) {
            LumenFieldGroup("City") { LumenTextField("City", text: .constant("")) }.lumenFieldSpan(span)
            LumenFieldGroup("Postal code") { LumenTextField("Postal code", text: .constant("")) }.lumenFieldSpan(span)
        }
    }
    let shared = measuredSize(of: address(.half), width: 400)
    let stacked = measuredSize(of: address(.full), width: 400)
    #expect(shared.width == 400)
    #expect(stacked.height > shared.height * 1.8)
    // Narrow frames give each field its own row.
    let narrow = measuredSize(of: address(.half), width: 160)
    #expect(narrow == measuredSize(of: address(.full), width: 160))
    #expect(measuredSize(of: address(.half, legend: "Address"), width: 400).height > shared.height)
}

@MainActor
@Test func formLayoutPublicInitializersCoverLocalizedAndVerbatimText() {
    _ = LumenFieldSet { Text(verbatim: "Field") }.body
    _ = LumenFieldSet(legend: "Address") { Text(verbatim: "Field") }.body
    _ = LumenFieldSet(legend: .verbatim("Dirección")) { Text(verbatim: "Field") }.body
    _ = LumenFormSection("Profile", description: "Shown on your page.") { Text(verbatim: "Fields") }.body
    _ = LumenFormSection(.verbatim("Perfil"), showsDivider: false) { Text(verbatim: "Fields") }.body
    _ = LumenFormActions { Text(verbatim: "Save") }.body
    _ = LumenFormActions(status: "Saved", sticky: true) { Text(verbatim: "Save") }.body
    _ = LumenChoiceList(legend: "Alerts") {
        LumenCheckboxCard("Email", isOn: .constant(true), variant: .tile)
        LumenRadioCardGroup("Plan", selection: .constant("one"), options: [.init(id: "one", label: "One")], variant: .chip)
    }.body
    _ = LumenChoiceList(legend: .verbatim("Aviso")) { Text(verbatim: "Row") }.body
}

@MainActor
@Test func formActionsWrapInNarrowBars() {
    let actions = LumenFormActions(status: "Every change is saved") {
        LumenButton("Discard", action: {})
        LumenButton("Save changes", action: {})
    }
    #expect(measuredSize(of: actions, width: 260).height > measuredSize(of: actions, width: 640).height)
}

@MainActor
@Test func radioCardsJoinAChoiceListAndChipsShareRows() {
    let options = ["One", "Two", "Three"].map { LumenSelectionCardOption(id: $0, label: $0) }
    func group(_ variant: LumenSelectionCardVariant) -> LumenRadioCardGroup {
        LumenRadioCardGroup("Plan", selection: .constant("One"), options: options, variant: variant)
    }
    let cards = measuredSize(of: group(.outline), width: 400)
    #expect(measuredSize(of: group(.chip), width: 400).height < cards.height / 2)
    // Rows have no gaps between them, and a legend replaces the group's own label.
    let listed = measuredSize(of: LumenChoiceList { group(.outline) }, width: 400)
    #expect(listed.height < cards.height)
    #expect(measuredSize(of: LumenChoiceList(legend: "Plan") { group(.outline) }, width: 400).height < cards.height)
}

/// Renders a view at one pixel per point and reads its opaque sRGB channels.
@MainActor
private func pixels(of view: some View, width: CGFloat) throws -> (size: CGSize, channels: (Int, Int) throws -> [Int]) {
    let renderer = ImageRenderer(content: view.frame(width: width))
    renderer.scale = 1
    let bitmap = NSBitmapImageRep(cgImage: try #require(renderer.cgImage))
    return (CGSize(width: bitmap.pixelsWide, height: bitmap.pixelsHigh), { x, y in
        let color = try #require(bitmap.colorAt(x: x, y: y)?.usingColorSpace(.sRGB))
        return [color.redComponent, color.greenComponent, color.blueComponent].map { Int(($0 * 255).rounded()) }
    })
}

private func isClose(_ left: [Int], _ right: [Int]) -> Bool {
    zip(left, right).allSatisfy { abs($0 - $1) <= 2 }
}

/// A plain color background takes the shape of a rounded background around it, which would round
/// every cell and leave wedges of the divider color where they meet.
@MainActor
@Test func joinedCellsMeetInSquareCornersInsideRoundedCards() throws {
    let theme = EnvironmentValues().lumenTheme
    let set = LumenFieldSet {
        Text(verbatim: "Street").padding(LumenSpacing.lg)
        Text(verbatim: "City").padding(LumenSpacing.lg)
    }
    let card = set.background(theme.colors.surface, in: RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg)))
    for (size, channels) in [try pixels(of: set, width: 240), try pixels(of: card, width: 240)] {
        let surface = try rgb(theme.colors.surface)
        let corner = Int(theme.surfaceRadius(.md).rounded(.up)) + 1
        // Just inside the frame's edge, below its own corners, only the hairline between the rows shows.
        let edge = Int(theme.controlBorderWidth.rounded(.up)) + 1
        let lines = try (corner..<Int(size.height) - corner).filter { !isClose(try channels(edge, $0), surface) }
        #expect(lines.count == Int(theme.controlBorderWidth.rounded(.up)))
    }
}

@MainActor
@Test func disabledChoiceRowsFadeOverTheSurface() throws {
    let theme = EnvironmentValues().lumenTheme
    let list = LumenChoiceList {
        LumenRadioCardGroup("Speed", selection: .constant("standard"), options: [
            .init(id: "standard", label: "Standard"), .init(id: "pickup", label: "Pickup", isDisabled: true)
        ])
    }
    let (size, channels) = try pixels(of: list, width: 240)
    let chrome = LumenSelectionCardChrome.resolve(theme: theme, variant: .outline, selected: false, invalid: false,
                                                  inactive: true, row: true)
    let row = try channels(Int(size.width) / 2, Int(size.height) - 6)
    // The row mixes only its own fill and the surface. The frame's darker line color stays out of it.
    for (index, fill) in try rgb(chrome.fill).enumerated() {
        let surface = try rgb(theme.colors.surface)[index]
        #expect((min(fill, surface) - 2...max(fill, surface) + 2).contains(row[index]), "\(row)")
    }
}
#endif
