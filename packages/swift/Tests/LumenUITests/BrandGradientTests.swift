import Foundation
import SwiftUI
import Testing
@testable import LumenUI

private let solidNamedThemes: [LumenNamedTheme] = [.paper, .luminous, .voltage, .signal, .classic, .studio, .santi020k]

private func near(_ value: CGFloat, _ expected: Double) -> Bool {
    abs(Double(value) - expected) < 1e-9
}

// MARK: - Geometry

@Test func brandGradientEndpointsFollowTheCSSAngleOnASquare() {
    let square = CGSize(width: 1, height: 1)
    let diagonal = LumenResolvedBrandGradient.endpoints(angle: 135, size: square)
    #expect(near(diagonal.start.x, 0) && near(diagonal.start.y, 0))
    #expect(near(diagonal.end.x, 1) && near(diagonal.end.y, 1))
    let right = LumenResolvedBrandGradient.endpoints(angle: 90, size: square)
    #expect(near(right.start.x, 0) && near(right.start.y, 0.5))
    #expect(near(right.end.x, 1) && near(right.end.y, 0.5))
    let top = LumenResolvedBrandGradient.endpoints(angle: 0, size: square)
    #expect(near(top.start.x, 0.5) && near(top.start.y, 1))
    #expect(near(top.end.x, 0.5) && near(top.end.y, 0))
    let bottom = LumenResolvedBrandGradient.endpoints(angle: 180, size: square)
    #expect(near(bottom.start.x, 0.5) && near(bottom.start.y, 0))
    #expect(near(bottom.end.x, 0.5) && near(bottom.end.y, 1))
    // Empty and non-finite sizes fall back to the square.
    for size in [CGSize.zero, CGSize(width: CGFloat.infinity, height: 10), CGSize(width: -4, height: 8)] {
        let fallback = LumenResolvedBrandGradient.endpoints(angle: 135, size: size)
        #expect(near(fallback.start.x, 0) && near(fallback.end.y, 1))
    }
}

@Test func brandGradientLineReachesOppositeCornersAtAnyAspectRatio() {
    for size in [CGSize(width: 200, height: 44), CGSize(width: 36, height: 36), CGSize(width: 40, height: 300)] {
        for angle in [0.0, 30, 45, 90, 135, 180, 225, 270, 315, 360] {
            let points = LumenResolvedBrandGradient.endpoints(angle: angle, size: size)
            let radians = angle * .pi / 180
            let direction = (x: sin(radians), y: -cos(radians))
            let width = Double(size.width)
            let height = Double(size.height)
            let start = (x: Double(points.start.x) * width, y: Double(points.start.y) * height)
            let end = (x: Double(points.end.x) * width, y: Double(points.end.y) * height)
            func project(_ point: (x: Double, y: Double)) -> Double { point.x * direction.x + point.y * direction.y }
            let corners = [(x: 0.0, y: 0.0), (x: width, y: 0), (x: 0, y: height), (x: width, y: height)].map(project)
            // The line runs along the angle through the center, from the nearest to the farthest corner.
            let cross = (end.x - start.x) * direction.y - (end.y - start.y) * direction.x
            #expect(abs(cross) < 1e-6)
            #expect(abs((start.x + end.x) / 2 - width / 2) < 1e-6)
            #expect(abs((start.y + end.y) / 2 - height / 2) < 1e-6)
            #expect(abs(project(start) - (corners.min() ?? 0)) < 1e-6)
            #expect(abs(project(end) - (corners.max() ?? 0)) < 1e-6)
        }
    }
}

@Test func brandGradientResolvesStopsPerScheme() throws {
    let gradient = LumenBrandGradient(angle: 45, light: [.red, .blue], dark: [.orange, .purple, .pink])
    #expect(gradient.stops(for: .light) == [.red, .blue])
    #expect(gradient.stops(for: .dark) == [.orange, .purple, .pink])
    #expect(gradient.resolved(for: .dark) == LumenResolvedBrandGradient(angle: 45, stops: [.orange, .purple, .pink]))
    _ = gradient.linearGradient(for: .light)
    _ = gradient.linearGradient(for: .dark, size: CGSize(width: 120, height: 40))
    let aura = try #require(LumenNamedTheme.aura.brandGradient)
    #expect(aura.stops(for: .light).count == 3 && aura.stops(for: .dark).count == 3)
    #expect(aura.stops(for: .light) != aura.stops(for: .dark))
}

// MARK: - Themes

@Test func onlyThemesWithAGradientPaintBrandFillsOrGlow() {
    #expect(LumenTheme.light.brandGradient == nil)
    #expect(LumenTheme.dark.brandGradient == nil)
    #expect(LumenTheme(preset: .glass, scheme: .dark).brandGradient == nil)
    #expect(LumenTheme.light.glowLayers(.md) == nil)
    for definition in solidNamedThemes {
        #expect(definition.brandGradient == nil)
        #expect(definition.elevation != .glow)
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(definition, scheme: scheme)
            #expect(theme.brandGradient == nil)
            #expect(theme.glowLayers(.sm) == nil)
            let primary = LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: nil)
            #expect(primary.gradient == nil)
            #expect(primary.border == theme.actionFill)
            #expect(LumenBadgePalette.resolve(theme: theme, tone: .neutral, variant: .solid).gradient == nil)
            #if os(iOS) || os(macOS) || os(visionOS)
            #expect(LumenSwitchPalette.resolve(theme: theme, isOn: true).gradient == nil)
            #expect(LumenSwitchPalette.resolve(theme: theme, isOn: true).border == theme.colors.brandSolid)
            #endif
        }
    }
    for scheme in [LumenColorScheme.light, .dark] {
        #expect(LumenTheme(.aura, scheme: scheme).brandGradient != nil)
    }
}

@Test func increasedContrastDrawsTheSolidBrand() {
    for scheme in [LumenColorScheme.light, .dark] {
        let aura = LumenTheme(.aura, scheme: scheme)
        let increased = aura.increasingContrast()
        #expect(aura.brandGradient != nil)
        #expect(increased.brandGradient == nil)
        // The fill and label are today's solid pair.
        let primary = LumenButtonPalette.resolve(theme: increased, intent: .primary, tone: nil)
        #expect(primary == LumenButtonPalette(background: increased.colors.brandSolid, border: increased.colors.brandSolid,
                                              foreground: increased.colors.onBrand))
        #expect(LumenBadgePalette.resolve(theme: increased, tone: .neutral, variant: .solid).gradient == nil)
        #if os(iOS) || os(macOS) || os(visionOS)
        #expect(LumenSwitchPalette.resolve(theme: increased, isOn: true).gradient == nil)
        #endif
        // Increased contrast keeps the theme's treatments, including glow.
        #expect(increased.elevation == .glow)
        #expect(increased.fontFamily == aura.fontFamily)
    }
}

// MARK: - Components

@Test func primaryActionsCarryTheGradientWhileTonesAndDisabledStaySolid() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.aura, scheme: scheme)
        let gradient = theme.brandGradient
        #expect(gradient != nil)

        // The solid background stays for the shadow copy; the gradient reaches the edge.
        let primary = LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: nil)
        #expect(primary.gradient == gradient)
        #expect(primary.background == theme.colors.brandSolid)
        #expect(primary.border == Color.clear)
        #expect(primary.foreground == theme.colors.onBrand)
        #expect(LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: nil, hovered: true).gradient == gradient)

        for tone in [LumenButtonTone.danger, .success] {
            for intent in [LumenButtonIntent.primary, .secondary, .outline, .quiet] {
                #expect(LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone).gradient == nil)
            }
        }
        for intent in [LumenButtonIntent.danger, .success, .secondary, .outline, .quiet] {
            #expect(LumenButtonPalette.resolve(theme: theme, intent: intent, tone: nil).gradient == nil)
        }
        for intent in [LumenButtonIntent.primary, .danger, .secondary] {
            let disabled = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: nil, enabled: false)
            #expect(disabled.gradient == nil)
            #expect(disabled.background == theme.colors.surfaceMuted)
        }

        // Loading keeps the enabled resting palette, gradient included, as on the web.
        let loading = LumenButtonVisualState.resolve(theme: theme, intent: .primary, tone: nil, enabled: true,
                                                     loading: true, hovered: false, pressed: false)
        #expect(loading.palette.gradient == gradient)
        #expect(loading.opacity == LumenButtonPalette.loadingOpacity)
    }
}

@Test func solidBrandBadgesSwitchesAndCalendarDaysTakeTheGradient() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.aura, scheme: scheme)
        let gradient = theme.brandGradient

        let badge = LumenBadgePalette.resolve(theme: theme, tone: .neutral, variant: .solid)
        #expect(badge.gradient == gradient)
        #expect(badge.fill == theme.colors.brandSolid)
        #expect(badge.border == Color.clear)
        #expect(badge.foreground == theme.colors.onBrand)
        #expect(LumenBadgePalette.resolve(theme: theme, tone: .neutral).gradient == nil)
        for tone in [LumenBadgeTone.accent, .danger, .success, .warning] {
            #expect(LumenBadgePalette.resolve(theme: theme, tone: tone, variant: .solid).gradient == nil)
        }

        #if os(iOS) || os(macOS) || os(visionOS)
        let on = LumenSwitchPalette.resolve(theme: theme, isOn: true)
        #expect(on.gradient == gradient)
        #expect(on.track == theme.colors.brandSolid)
        #expect(on.border == Color.clear)
        #expect(on.knob == theme.colors.onBrand)
        #expect(LumenSwitchPalette.resolve(theme: theme, isOn: false).gradient == nil)

        func day(selected: Bool) -> LumenCalendarDayStyle {
            LumenCalendarDayStyle.resolve(theme: theme, selected: selected, today: false, outside: false,
                                          selectable: true, hasEvents: false, highlighted: false)
        }
        #expect(day(selected: true).gradient == gradient)
        #expect(day(selected: true).fill == theme.colors.brandSolid)
        #expect(day(selected: true).foreground == theme.colors.onBrand)
        #expect(day(selected: false).gradient == nil)
        #endif
    }
}

// MARK: - Glow

@Test func glowFollowsTheWebRecipeInEachScheme() throws {
    let light = LumenTheme(.aura, scheme: .light)
    let lightSmall = try #require(light.glowLayers(.sm))
    #expect(lightSmall.hairline == light.colors.brandSolid)
    #expect(lightSmall.hairlineOpacity == 0.1)
    #expect(lightSmall.topEdgeOpacity == nil)
    #expect(lightSmall.shadows == [LumenResolvedShadow(color: light.colors.ink, opacity: 0.06, radius: 1, x: 0, y: 1)])
    #expect(light.glowLayers(.md)?.shadows.count == 2)
    #expect(light.glowLayers(.lg)?.shadows.count == 3)
    let ambient = try #require(light.glowLayers(.md)?.shadows.last)
    #expect(ambient.color == light.colors.brandSolid)
    #expect(ambient.opacity == 0.22)
    #expect(ambient.y == 8)

    let dark = LumenTheme(.aura, scheme: .dark)
    let darkSmall = try #require(dark.glowLayers(.sm))
    #expect(darkSmall.hairlineOpacity == 0.22)
    #expect(darkSmall.topEdgeOpacity == 0.08)
    #expect(darkSmall.shadows.isEmpty)
    let bloom = try #require(dark.glowLayers(.md)?.shadows.last)
    #expect(bloom.color == dark.colors.brandSolid)
    #expect(bloom.opacity == 0.35)
    #expect(bloom.x == 0 && bloom.y == 0)
    #expect(dark.glowLayers(.lg)?.shadows.last?.opacity == 0.4)

    // Single-shadow surfaces cast the step's last glow layer, or the shared token where there is none.
    for theme in [light, dark] {
        for level in [LumenDepthLevel.md, .lg] {
            #expect(theme.depthShadow(level) == theme.glowLayers(level)?.shadows.last)
        }
    }
    #expect(light.depthShadow(.sm) == lightSmall.shadows.last)
    #expect(dark.depthShadow(.sm) == dark.tokenShadow(.sm))
    #expect(light.cardShadow(.sm) == light.depthShadow(.sm))
}

@Test func solidActionsGlowAtRestAndOnHover() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.aura, scheme: scheme)
        func state(_ intent: LumenButtonIntent, enabled: Bool = true, hovered: Bool = false) -> LumenButtonVisualState {
            LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: nil, enabled: enabled,
                                           loading: false, hovered: hovered, pressed: false)
        }
        #expect(state(.primary).glow == theme.glowLayers(.sm))
        #expect(state(.primary, hovered: true).glow == theme.glowLayers(.md))
        #expect(state(.danger, hovered: true).glow == theme.glowLayers(.md))
        #expect(state(.danger).glow == nil)
        #expect(state(.quiet, hovered: true).glow == nil)
        #expect(state(.primary, enabled: false).glow == nil)
        // Glow gives hover feedback, so solid actions need no hover border.
        #expect(state(.primary, hovered: true).hoverBorder == nil)
    }
    // Other elevations draw no glow layers.
    for definition in solidNamedThemes {
        let theme = LumenTheme(definition, scheme: .light)
        #expect(LumenButtonVisualState.resolve(theme: theme, intent: .primary, tone: nil, enabled: true,
                                               loading: false, hovered: true, pressed: false).glow == nil)
    }
}

@MainActor @Test func auraGradientAndGlowSurfacesRender() {
    for scheme in [LumenColorScheme.light, .dark] {
        let content = VStack(spacing: 12) {
            LumenButton("Continue") {}
            LumenButton("Saving", loading: true) {}
            LumenIconButton(systemName: "plus", label: "Add", intent: .primary) {}
            LumenBadge("New", variant: .solid)
            #if os(iOS) || os(macOS) || os(visionOS)
            LumenToggle("Sync", isOn: .constant(true))
            #endif
            LumenProgress(value: 40, label: "Upload")
            LumenCard { LumenText("Glow card") }
        }
        .padding(24)
        .frame(width: 280)
        .lumenThemeScope(.aura, scheme: scheme)
        let renderer = ImageRenderer(content: content)
        #expect(renderer.cgImage != nil)
    }
}
