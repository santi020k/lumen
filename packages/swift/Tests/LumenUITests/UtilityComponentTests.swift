// cspell:words Cambiado Igual
import SwiftUI
import Testing
#if os(macOS)
import AppKit
#endif
@testable import LumenUI

@MainActor
@Test func utilityPublicInitializersAvailableOnEveryApplePlatform() {
    _ = LumenAnimatedNumber(1280).body
    _ = LumenAnimatedNumber(99.5, from: 10, decimals: 1, grouping: false, locale: Locale(identifier: "de_DE"),
                            prefix: "€", suffix: " / mo", variant: .odometer, duration: .entrance).body
    _ = LumenThemeToggle(scheme: .constant(.light)).body
    _ = LumenThemeToggle(scheme: .constant(.dark), label: "Switch theme", disabled: true).body
    _ = LumenLanguageToggle(value: .constant("en")).body
    _ = LumenLanguageToggle(value: .constant("fr"), locales: [LumenLocaleOption("Français", value: "fr")],
                            labelTemplate: "{current} → {next}", disabled: true).body
    _ = LumenChangeSummary(items: [
        LumenChangeSummaryItem(id: "plan", label: "Plan", before: "Pro", after: "Team", changed: true),
        LumenChangeSummaryItem(id: "plan", label: "Plan", before: "Pro", after: "Team", changed: true)
    ]).body
    _ = LumenChangeSummary("Review", items: [], summary: "No changes", beforeLabel: "Antes", afterLabel: "Después",
                           changedLabel: "Cambiado", unchangedLabel: "Igual") {
        Text(verbatim: "Apply")
    }.body
    _ = LumenSecretValue("API key", value: "sk-live-123").body
    _ = LumenSecretValue("API key", value: "sk-live-123", autoHideAfter: 30, copy: false,
                         labels: LumenSecretValueLabels(show: "Mostrar"), mask: "sk-…", maskLength: 12,
                         hidesWhenInactive: false) { _ in }.body
    _ = LumenSecretValue("Token", loadValue: { "token" }).body
    _ = LumenSecretValue("Token", loadValue: { "token" }, autoHideAfter: 10, cacheOnHide: true,
                         onLoadError: { _ in }, onStateChange: { _ in }).body
    let queue = LumenToastQueue()
    _ = LumenToastViewport(queue: queue).body
    _ = LumenToastViewport(queue: queue, placement: .topLeft, maxCount: 5, label: "Alerts",
                           dismissLabel: "Close").body
    _ = Text(verbatim: "App").lumenToastViewport(queue, placement: .bottomRight)
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor
@Test func utilityPointerAndTouchInitializersAvailable() {
    _ = LumenToolbar {
        LumenButton(.verbatim("Comment"), intent: .quiet) {}
    }.body
    _ = LumenToolbar("Formatting", orientation: .vertical) {
        LumenToggleButton("Italic", isPressed: .constant(true), systemName: "italic", iconOnly: true)
        LumenDivider()
        LumenIconButton(systemName: "link", label: .verbatim("Link")) {}
    }.body
    _ = LumenListBox("Assignee", selection: .constant(Optional("amina")), options: ["amina", "bruno"],
                     autoFocus: true).body
    _ = LumenListBox("Reviewers", selection: .constant(Set(["amina"])), options: [
        LumenListBoxOption("Amina", value: "amina", section: "Design", description: "Lead"),
        LumenListBoxOption("Bruno", value: "bruno", disabled: true)
    ], showsLabel: false, disabled: true, loading: true, required: true, requiredLabel: "Obligatorio",
       emptyMessage: "Nobody", loadingMessage: "Loading people", maxHeight: 200).body
    _ = LumenListBox("Reviewers", selection: .constant(Set<String>()), options: ["amina"], autoFocus: false).body
    // The 6.1 initializer names stay available as references.
    let single: (String, Binding<String?>, [LumenListBoxOption], Bool, Bool, Bool, Bool, String, String, String,
                 CGFloat) -> LumenListBox = LumenListBox.init(_:selection:options:showsLabel:disabled:loading:required:requiredLabel:emptyMessage:loadingMessage:maxHeight:)
    let multiple: (String, Binding<Set<String>>, [LumenListBoxOption], Bool, Bool, Bool, Bool, String, String, String,
                   CGFloat) -> LumenListBox = LumenListBox.init(_:selection:options:showsLabel:disabled:loading:required:requiredLabel:emptyMessage:loadingMessage:maxHeight:)
    _ = single("Assignee", .constant(nil), ["amina"], true, false, false, false, "Required", "None", "Loading", 200).body
    _ = multiple("Reviewers", .constant([]), ["amina"], true, false, false, false, "Required", "None", "Loading", 200).body
}
#endif

// MARK: - Toolbar

@Test func toolbarTouchTargetsStopHalfwayToEveryNeighbor() {
    // A wrapping row: neighbors sit 2 points apart and wrapped rows 4, so targets meet without
    // overlapping.
    let row = LumenToolbarMetrics.hitInsets(LumenToolbarScope(vertical: false), density: .regular)
    #expect(row.top == 2)
    #expect(row.bottom == 2)
    #expect(row.leading == 1)
    #expect(row.trailing == 1)
    #expect(row.bottom + row.top == LumenToolbarMetrics.rowGap)
    #expect(row.trailing + row.leading == LumenToolbarMetrics.gap)
    // A column has no neighbor across it, so the target reaches 44 points that way.
    let column = LumenToolbarMetrics.hitInsets(LumenToolbarScope(vertical: true), density: .regular)
    #expect(column.leading == 6)
    #expect(column.trailing == 6)
    #expect(column.top == 1)
    #expect(column.bottom == 1)
    #expect(LumenToolbarMetrics.controlSize + column.leading + column.trailing == LumenQuietControlMetrics.hitTarget)
    let pointer = LumenToolbarMetrics.hitInsets(LumenToolbarScope(vertical: false), density: .compact)
    #expect(pointer.top == 0)
    #expect(pointer.leading == 0)
}

@Test func secretValueActionsKeepATallTouchTarget() {
    let insets = LumenSecretValueMetrics.hitInsets(density: .regular)
    #expect(LumenSecretValueMetrics.actionSize + insets.top + insets.bottom == LumenQuietControlMetrics.hitTarget)
    #expect(insets.leading + insets.trailing == LumenSecretValueMetrics.actionGap)
    let pointer = LumenSecretValueMetrics.hitInsets(density: .compact)
    #expect(pointer.top == 0)
    #expect(pointer.leading == 0)
}

@Test func toolbarMetricsMatchTheWebToolbar() {
    #expect(LumenToolbarMetrics.controlSize == 32)
    #expect(LumenToolbarMetrics.gap == 2)
    #expect(LumenToolbarMetrics.rowGap == 4)
    #expect(LumenToolbarMetrics.inset == 4)
    #expect(LumenToolbarMetrics.separatorLength == 20)
    #expect(LumenToolbarMetrics.horizontalPadding(borderWidth: 1) == 7)
    #expect(LumenToolbarMetrics.horizontalPadding(borderWidth: 2) == 6)
    #expect(LumenToolbarMetrics.horizontalPadding(borderWidth: 20) == 0)
}

@Test func toolbarTogglesFillOnlyWhenPressedOrHighlighted() {
    let colors = LumenTheme.light.colors
    let rest = LumenToolbarToggleColors.resolve(colors, selected: false, highlighted: false)
    #expect(rest.fill == .clear)
    #expect(rest.foreground == colors.inkSoft)
    let hover = LumenToolbarToggleColors.resolve(colors, selected: false, highlighted: true)
    #expect(hover.fill == colors.surfaceMuted)
    #expect(hover.foreground == colors.ink)
    let pressed = LumenToolbarToggleColors.resolve(colors, selected: true, highlighted: false)
    #expect(pressed.fill == colors.brandSoft)
    #expect(pressed.foreground == colors.brand)
    let pressedHover = LumenToolbarToggleColors.resolve(colors, selected: true, highlighted: true)
    #expect(pressedHover.fill != colors.brandSoft)
    #expect(pressedHover.foreground == colors.brand)
}

#if os(macOS)
private enum UtilityRenderError: Error { case image }

@MainActor
private func renderedHeight(_ view: some View) throws -> Int {
    let renderer = ImageRenderer(content: view)
    renderer.scale = 1
    guard let image = renderer.cgImage else { throw UtilityRenderError.image }
    return image.height
}

@MainActor
@Test func toolbarControlsTakeTheCompactSizeOnlyInsideAToolbar() throws {
    let scope = LumenToolbarScope(vertical: false)
    func heights(_ view: some View) throws -> (inside: Int, outside: Int) {
        let control = view.environment(\.lumenControlDensity, .regular)
        return (try renderedHeight(control.environment(\.lumenToolbarScope, scope)), try renderedHeight(control))
    }
    let compact = Int(LumenToolbarMetrics.controlSize)
    let button = try heights(LumenButton(.verbatim("Comment"), intent: .quiet, size: .lg) {})
    #expect(button.inside == compact)
    #expect(button.outside == Int(LumenControlMetrics.lgHeight))
    let icon = try heights(LumenIconButton(systemName: "link", label: .verbatim("Link"), intent: .quiet, size: .lg) {})
    #expect(icon.inside == compact)
    #expect(icon.outside == Int(LumenIconButtonMetrics.resolve(.lg, density: .regular).touchTarget))
    let toggle = try heights(LumenToggleButton("Italic", isPressed: .constant(true), systemName: "italic", iconOnly: true))
    #expect(toggle.inside == compact)
    #expect(toggle.outside == Int(LumenQuietControlMetrics.hitTarget))
}

@MainActor
@Test func listBoxNeverGrowsPastItsCap() throws {
    let options = (1...30).map { index in
        LumenListBoxOption("Person \(index)", value: "p\(index)", section: index <= 15 ? "Design" : "Research",
                           description: "Reviews the release notes and the migration guide before each ship.")
    }
    let list = LumenListBox("Reviewers", selection: .constant(Set<String>()), options: options, showsLabel: false,
                            maxHeight: 200)
    #expect(try renderedHeight(list.frame(width: 320)) <= 200)
    #expect(try renderedHeight(list.frame(width: 320).environment(\.dynamicTypeSize, .accessibility3)) <= 200)
    // A short list hugs its rows instead of taking the cap.
    let short = LumenListBox("Assignee", selection: .constant(Optional("amina")), options: ["amina", "bruno"],
                             showsLabel: false)
    #expect(try renderedHeight(short.frame(width: 320)) < Int(LumenListBoxRules.defaultMaxHeight))
}

@MainActor
@Test func concealedCopiesMarkThePasteboardItem() {
    let pasteboard = NSPasteboard(name: NSPasteboard.Name("com.santi020k.lumen.tests.\(UUID().uuidString)"))
    defer { pasteboard.releaseGlobally() }
    #expect(LumenPasteboard.write("placeholder-secret", concealed: true, to: pasteboard))
    #expect(pasteboard.string(forType: .string) == "placeholder-secret")
    #expect(pasteboard.types?.contains(LumenPasteboard.concealedType) == true)
    #expect(LumenPasteboard.write("plain", concealed: false, to: pasteboard))
    #expect(pasteboard.types?.contains(LumenPasteboard.concealedType) == false)
}

@MainActor
@Test func presentedContentLeavesTheToolbarScope() throws {
    // A divider in a toolbar row is a 20-point upright hairline; elsewhere it is a 1-point rule.
    let scope = LumenToolbarScope(vertical: false)
    let divider = LumenDivider()
    let standalone = try renderedHeight(divider)
    let inToolbar = try renderedHeight(divider.environment(\.lumenToolbarScope, scope))
    let presented = try renderedHeight(divider.lumenOutsideToolbar().environment(\.lumenToolbarScope, scope))
    #expect(inToolbar == Int(LumenToolbarMetrics.separatorLength))
    #expect(inToolbar != standalone)
    #expect(presented == standalone)
}
#endif

// MARK: - Toggles

@Test func themeToggleFallsBackToItsDefaultLabel() {
    #expect(LumenThemeToggleMetrics.label("  ") == "Toggle color theme")
    #expect(LumenThemeToggleMetrics.label(" Theme ") == "Theme")
    #expect(LumenThemeToggleMetrics.size == LumenQuietControlMetrics.hitTarget)
}

// MARK: - Toast viewport

@Test func toastViewportWidthFollowsTheWebViewport() {
    #expect(LumenToastViewportMetrics.width(available: 1024, placement: .bottomRight) == 384)
    #expect(LumenToastViewportMetrics.width(available: 393, placement: .bottomCenter) == 361)
    #expect(LumenToastViewportMetrics.width(available: 500, placement: .topLeft) == 468)
    #expect(LumenToastViewportMetrics.width(available: 500, placement: .topCenter) == 384)
    #expect(LumenToastViewportMetrics.width(available: 10, placement: .bottomRight) == 0)
    #expect(LumenToastPlacement.topLeft.alignment == .topLeading)
    #expect(LumenToastPlacement.bottomCenter.alignment == .bottom)
}

// MARK: - Change summary

@Test func changeSummaryWidensAtTheWebBreakpoint() {
    #expect(LumenChangeSummaryMetrics.wideContentWidth == 736)
    #expect(LumenChangeSummaryMetrics.wideWeights == [1.1, 1, 1])
}
