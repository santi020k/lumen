// cspell:words Inspeccionar fotografía Acercar Alejar Ajustar izquierda derecha arriba Fotografías Compensación exposición ilustrativa paisaje ilustrativo seleccionada Alternar estrellas Quitar Herramientas Recortar Modificado paintpalette acciones Luz
import SwiftUI
import Testing
@testable import LumenUI

@Test func mediaViewportNormalizesAndBoundsGestures() {
    #expect(LumenMediaViewportValue(zoom: .nan, x: .infinity, y: -.infinity).normalized() == .init())
    #expect(LumenMediaViewportValue(zoom: 100, x: 2, y: -2).normalized() == .init(zoom: 4, x: 1, y: -1))
    #expect(LumenMediaViewportValue(zoom: 2).normalized(maxZoom: 0) == .init())
    #expect(LumenMediaViewportValue().applying(.zoomIn).zoom == 1.25)
    #expect(LumenMediaViewportValue(zoom: 2).applying(.left).x == -0.25)
    #expect(LumenMediaViewportValue(zoom: 2).applying(.right).x == 0.25)
    #expect(LumenMediaViewportValue(zoom: 2).applying(.up).y == -0.25)
    #expect(LumenMediaViewportValue(zoom: 2).applying(.down).y == 0.25)
    #expect(LumenMediaViewportValue(zoom: 2, x: -1, y: 1).applying(.fit) == .init())
    #expect(LumenMediaViewportValue(zoom: 2).panning(dx: 25, dy: -50, width: 100, height: 200) == .init(zoom: 2, x: 0.5, y: -0.5))
    #expect(LumenMediaViewportValue(zoom: 2).panning(dx: 25, dy: -50, width: 0, height: 200) == .init(zoom: 2))
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor @Test func studioMediaControlsAcceptLocalizedHostState() {
    _ = LumenMediaViewport("Inspeccionar fotografía", value: .constant(.init(zoom: 2)),
                           labels: .init(zoomIn: "Acercar", zoomOut: "Alejar", fit: "Ajustar")) {
        LumenImage(aspectRatio: 1.6, fit: .contain, label: "Paisaje ilustrativo") { Color.gray }
    }.body
    _ = LumenMediaThumbnail("Paisaje ilustrativo", selected: true, order: 1,
                            onSelectionChange: { _ in }) { Color.gray }.body
    _ = LumenMediaFilmstrip("Fotografías", selectionLabel: "1 seleccionada") {
        LumenMediaThumbnail("Paisaje", selected: true, onSelectionChange: { _ in }) { Color.gray }
    }.body
}

@MainActor @Test func studioMediaWorkspaceExtensionsAcceptHostState() {
    _ = LumenMediaViewport("Inspeccionar fotografía", value: .constant(.init()), grid: .thirds,
                           doubleTapZoom: 3, toggleZoomLabel: "Alternar zoom") { Color.gray }.body
    _ = LumenMediaThumbnail("Paisaje", selected: false, score: .init("4.5", accessibilityLabel: "4,5 estrellas", tone: .success),
                            actions: [.init(id: "remove", label: "Quitar", systemName: "trash", isDestructive: true) {}],
                            actionsLabel: "Más acciones", onSelectionChange: { _ in }) { Color.gray }.body
    _ = LumenToolPalette("Herramientas", selection: .constant("light"), tools: [
        .init(id: "crop", label: "Recortar", systemName: "crop"),
        .init(id: "light", label: "Luz", systemName: "sun.max", isModified: true),
        .init(id: "color", label: "Color", systemName: "paintpalette", isDisabled: true),
    ], modifiedLabel: "Modificado").body
}
#endif

@Test func mediaViewportDoubleTapTogglesAroundTheTappedPoint() {
    // A fitted view zooms in and keeps the tapped point in place; the center needs no pan.
    #expect(LumenMediaViewportValue().togglingZoom(atX: 50, y: 50, width: 100, height: 100) == .init(zoom: 2))
    #expect(LumenMediaViewportValue().togglingZoom(atX: 0, y: 100, width: 100, height: 100) == .init(zoom: 2, x: 1, y: -1))
    #expect(LumenMediaViewportValue().togglingZoom(atX: 25, y: 75, width: 100, height: 100) == .init(zoom: 2, x: 0.5, y: -0.5))
    // A zoomed view returns to fit wherever it is tapped.
    #expect(LumenMediaViewportValue(zoom: 1.25, x: 0.4).togglingZoom(atX: 10, y: 10, width: 100, height: 100) == .init())
    // The target respects maxZoom, and an unusable target or stage stays safe.
    #expect(LumenMediaViewportValue().togglingZoom(atX: 50, y: 50, width: 100, height: 100, zoom: 10, maxZoom: 3).zoom == 3)
    #expect(LumenMediaViewportValue().togglingZoom(atX: 50, y: 50, width: 100, height: 100, zoom: 1) == .init())
    #expect(LumenMediaViewportValue().togglingZoom(atX: 50, y: 50, width: 100, height: 100, zoom: .nan) == .init(zoom: 2))
    #expect(LumenMediaViewportValue().togglingZoom(atX: .infinity, y: 25, width: 0, height: 100) == .init(zoom: 2, x: 0, y: 0.5))
}

@Test func mediaViewportGridsPlaceGuidesInsideTheStage() {
    #expect(LumenMediaViewportGrid.none.fractions.isEmpty)
    #expect(LumenMediaViewportGrid.thirds.fractions == [1.0 / 3, 2.0 / 3])
    #expect(LumenMediaViewportGrid.quarters.fractions == [0.25, 0.5, 0.75])
    let golden = LumenMediaViewportGrid.golden.fractions
    #expect(golden.count == 2 && abs(golden[0] - 0.381966) < 0.000001 && abs(golden[1] - 0.618034) < 0.000001)
    #expect(LumenMediaViewportGrid.allCases.allSatisfy { $0.fractions.allSatisfy { $0 > 0 && $0 < 1 } })
    // Each fraction draws one vertical and one horizontal line; out-of-range values are skipped.
    let rect = CGRect(x: 0, y: 0, width: 90, height: 60)
    let lines = LumenMediaViewportGridShape(fractions: [1.0 / 3, 2.0 / 3, 0, 1, .nan]).path(in: rect)
    #expect(lines.boundingRect == rect)
    #expect(LumenMediaViewportGridShape(fractions: []).path(in: rect).isEmpty)
}

@Test func mediaThumbnailAnnouncesOrderStateAndScore() {
    let score = LumenMediaThumbnailScore("★ 4", accessibilityLabel: "4 stars")
    #expect(resolveMediaThumbnailAccessibilityValue(state: .ready, stateLabel: "Loading", order: 2, score: score) == "2, 4 stars")
    #expect(resolveMediaThumbnailAccessibilityValue(state: .ready, stateLabel: "Loading", order: nil, score: nil) == "")
    #expect(resolveMediaThumbnailAccessibilityValue(state: .loading, stateLabel: "Loading", order: 2, score: score) == "Loading, 4 stars")
    #expect(resolveMediaThumbnailAccessibilityValue(state: .error, stateLabel: "Unavailable", order: 2, score: nil) == "Unavailable")
    // The spoken score falls back to the visible text.
    #expect(LumenMediaThumbnailScore("92").accessibilityLabel == "92")
    #expect(LumenMediaThumbnailScore("92", accessibilityLabel: "").accessibilityLabel == "92")
    #expect(LumenMediaThumbnailScore("92").tone == .neutral && LumenMediaThumbnailScore("92").variant == .soft)
}

@Test func mediaThumbnailExposesOnlyUsableActionsToAssistiveTechnologies() {
    let actions = [
        LumenMediaThumbnailAction(id: "favorite", label: "Favorite") {},
        LumenMediaThumbnailAction(id: "share", label: "Share", isDisabled: true) {},
        LumenMediaThumbnailAction(id: "remove", label: "Remove", systemName: "trash", isDestructive: true) {},
    ]
    #expect(resolveMediaThumbnailAccessibilityActions(actions, disabled: false).map(\.id) == ["favorite", "remove"])
    #expect(resolveMediaThumbnailAccessibilityActions(actions, disabled: true).isEmpty)
    #expect(actions[2].isDestructive && actions[2].icon == .system("trash"))
    #expect(LumenMediaThumbnailChrome.actionHitTarget >= 44)
    #expect(LumenMediaThumbnailChrome.actionSize + LumenMediaThumbnailChrome.badgeInset * 2 < LumenMediaThumbnailChrome.tileWidth / 2)
}

@Test func toolPaletteSelectsOnlyEnabledKnownTools() {
    let tools = [
        LumenToolPaletteItem(id: "crop", label: "Crop", systemName: "crop"),
        LumenToolPaletteItem(id: "light", label: "Light", systemName: "sun.max", isModified: true),
        LumenToolPaletteItem(id: "color", label: "Color", systemName: "paintpalette", isDisabled: true),
    ]
    #expect(lumenToolPaletteSelection(current: "crop", choosing: "light", tools: tools) == "light")
    #expect(lumenToolPaletteSelection(current: "crop", choosing: "color", tools: tools) == "crop")
    #expect(lumenToolPaletteSelection(current: nil, choosing: "missing", tools: tools) == nil)
    #expect(lumenToolPaletteSelection(current: "light", choosing: "light", tools: tools) == "light")
    #expect(tools[1].isModified && !tools[0].isModified)
}

@Test func toolPaletteChromeMarksSelectionAndDisabledTools() {
    let theme = LumenTheme.light
    let selected = LumenToolPaletteChrome.resolve(theme: theme, selected: true, highlighted: false, disabled: false)
    #expect(selected.fill == theme.colors.brandSoft)
    #expect(selected.foreground == theme.colors.ink)
    #expect(selected.dot == theme.colors.brandSolid)
    #expect(selected.opacity == 1)
    let resting = LumenToolPaletteChrome.resolve(theme: theme, selected: false, highlighted: false, disabled: false)
    #expect(resting.fill == .clear && resting.border == .clear && resting.foreground == theme.colors.inkSoft)
    let hovered = LumenToolPaletteChrome.resolve(theme: theme, selected: false, highlighted: true, disabled: false)
    #expect(hovered.fill == theme.colors.surfaceMuted)
    let disabled = LumenToolPaletteChrome.resolve(theme: .dark, selected: false, highlighted: true, disabled: true)
    #expect(disabled.fill == .clear && disabled.opacity == LumenQuietControlMetrics.disabledOpacity)
}

@Test func mediaThumbnailDefaultsDistinguishLoadingFromFailure() {
    #expect(resolveMediaThumbnailStateLabel(.loading, label: "") == "Loading")
    #expect(resolveMediaThumbnailStateLabel(.error, label: "") == "Unavailable")
    #expect(resolveMediaThumbnailStateLabel(.loading, label: "Cargando") == "Cargando")
}

@Test func mediaViewportActionsUseCatalogIconsInThreeGroups() {
    let icons = LumenMediaViewportAction.allCases.map(LumenMediaViewportIcon.resolve)
    #expect(icons == [.zoomIn, .zoomOut, .scan, .arrowLeft, .arrowRight, .arrowUp, .arrowDown])
    #expect(Set(icons).count == icons.count)
    // Hairlines close the zoom group and the fit control, leaving pan as the last group.
    #expect(LumenMediaViewportAction.allCases.filter(LumenMediaViewportIcon.endsGroup) == [.zoomOut, .fit])
}

@Test func mediaThumbnailChromeMarksSelectionAndFailure() {
    let ready = LumenMediaThumbnailChrome.resolve(theme: .light, selected: true, state: .ready)
    #expect(ready.selected)
    #expect(ready.ring == LumenTheme.light.colors.brand)
    #expect(ready.grayscale == 0 && ready.mediaOpacity == 1)
    let failed = LumenMediaThumbnailChrome.resolve(theme: .dark, selected: false, state: .error)
    #expect(!failed.selected)
    #expect(failed.grayscale == 1 && failed.mediaOpacity == LumenMediaThumbnailChrome.failedOpacity)
    let loading = LumenMediaThumbnailChrome.resolve(theme: .light, selected: false, state: .loading)
    #expect(loading.grayscale == 0 && loading.mediaOpacity == 1)
    // The media corner sits inside the tile radius and never drops under four points.
    #expect(LumenMediaThumbnailChrome.mediaRadius(theme: .light) == LumenTheme.light.surfaceRadius(.md) - 4)
    #expect(LumenMediaThumbnailChrome.mediaRadius(theme: .light) >= 4)
    #expect(LumenMediaThumbnailChrome.tileWidth == 144)
}
