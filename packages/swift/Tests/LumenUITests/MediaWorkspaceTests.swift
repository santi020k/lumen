// cspell:words Inspeccionar fotografía Acercar Alejar Ajustar izquierda derecha arriba Fotografías Compensación exposición ilustrativa paisaje ilustrativo seleccionada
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
import SwiftUI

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
#endif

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
