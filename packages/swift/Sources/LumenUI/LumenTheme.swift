import SwiftUI

/// Store this preference in settings. Installed themes expose a concrete light or dark scheme.
public enum LumenColorScheme: String, CaseIterable, Sendable {
    case system
    case light
    case dark

    /// The window preference for SwiftUI's preferredColorScheme(_:).
    public var preferredColorScheme: ColorScheme? {
        switch self {
        case .system: nil
        case .light: .light
        case .dark: .dark
        }
    }

    /// Resolve against the surrounding SwiftUI appearance, including any local override.
    public func resolved(for systemScheme: ColorScheme) -> Self {
        (preferredColorScheme ?? systemScheme) == .dark ? .dark : .light
    }
}

public enum LumenSurfaceMaterial: Sendable {
    case solid
    case glass
}

public struct LumenAppearance: Sendable {
    public let radiusScale: CGFloat
    public let spacingScale: CGFloat
    public let borderWidth: CGFloat
    public let elevationScale: CGFloat
    public let material: LumenSurfaceMaterial

    public init(
        radiusScale: CGFloat = 1, spacingScale: CGFloat = 1,
        borderWidth: CGFloat = 1, elevationScale: CGFloat = 1,
        material: LumenSurfaceMaterial = .solid
    ) {
        precondition([radiusScale, spacingScale, borderWidth, elevationScale].allSatisfy { $0.isFinite && $0 >= 0 })
        self.radiusScale = radiusScale
        self.spacingScale = spacingScale
        self.borderWidth = borderWidth
        self.elevationScale = elevationScale
        self.material = material
    }
}

public struct LumenTextStyles: Sendable {
    public let body: Font
    public let caption: Font
    public let label: Font
    public let title: Font

    public init(
        body: Font = .body, caption: Font = .caption,
        label: Font = .callout.weight(.semibold), title: Font = .title2.weight(.bold)
    ) {
        self.body = body
        self.caption = caption
        self.label = label
        self.title = title
    }
}

public struct LumenTheme: Sendable {
    private var preset: LumenThemePreset?
    private(set) var named: LumenNamedTheme? = nil
    /// The theme's enabled font family, resolved once when the theme is built; nil uses system fonts.
    private(set) var fontFamily: String? = nil
    private(set) var headingFontFamily: String? = nil
    /// Set by the theme environment when the system asks for increased contrast. Brand fills then
    /// stay solid.
    private(set) var increasedContrast = false
    /// Set when the named definition carries the built-in Dots treatments, palette overrides
    /// included: halftone card edges and dotted loading placeholders.
    var dotsTreatments: Bool { named?.dotsTreatments == true }
    public let colors: LumenColorPalette
    public let scheme: LumenColorScheme
    public let appearance: LumenAppearance
    public let textStyles: LumenTextStyles

    /// A single palette stays fixed in both appearances. For a pair, use LumenNamedTheme.
    public init(
        colors: LumenColorPalette, scheme: LumenColorScheme,
        appearance: LumenAppearance = LumenAppearance(),
        textStyles: LumenTextStyles = LumenTextStyles()
    ) {
        self.colors = colors
        self.scheme = scheme
        self.appearance = appearance
        self.textStyles = textStyles
    }

    /// A foundation preset. Text uses Inter, as on the web, once `LumenFonts.register()` or
    /// `LumenFontRegistry.enable(family:)` enables it; until then it uses the system font.
    public init(
        preset: LumenThemePreset, scheme: LumenColorScheme,
        appearance: LumenAppearance? = nil,
        textStyles: LumenTextStyles = LumenTextStyles()
    ) {
        self.init(preset: preset, scheme: scheme, appearance: appearance, textStyles: textStyles,
                  fontEnabled: LumenFontRegistry.isEnabled(family:))
    }

    /// `fontEnabled` stands in for `LumenFontRegistry`, so tests don't depend on process-wide state.
    init(
        preset: LumenThemePreset, scheme: LumenColorScheme,
        appearance: LumenAppearance? = nil,
        textStyles: LumenTextStyles = LumenTextStyles(),
        fontEnabled: (String) -> Bool
    ) {
        // Every foundation preset, Glass included, names Inter as on the web.
        let typography = LumenThemeTypography(family: "Inter")
        let available = fontEnabled(typography.family)
        let defaults = LumenTextStyles()
        let usesDefaultStyles = textStyles.body == defaults.body && textStyles.caption == defaults.caption
            && textStyles.label == defaults.label && textStyles.title == defaults.title
        self.init(colors: preset.colors(for: scheme), scheme: scheme,
                  appearance: appearance ?? preset.appearance,
                  textStyles: available && usesDefaultStyles ? .resolve(typography, familyAvailable: true) : textStyles)
        self.preset = preset
        self.fontFamily = available ? typography.family : nil
    }

    /// Resolve both the semantic palette and the named theme's component appearance. A theme
    /// family draws text only once it is enabled in `LumenFontRegistry`.
    public init(_ definition: LumenNamedTheme, scheme: LumenColorScheme, textStyles: LumenTextStyles? = nil) {
        self.init(definition, scheme: scheme, textStyles: textStyles, fontEnabled: LumenFontRegistry.isEnabled(family:))
    }

    init(_ definition: LumenNamedTheme, scheme: LumenColorScheme, textStyles: LumenTextStyles? = nil,
         fontEnabled: (String) -> Bool) {
        let themeStyles: LumenTextStyles
        let fontFamily: String?
        let headingFamily = definition.typography?.headingFamily.flatMap { fontEnabled($0) ? $0 : nil }
        if let typography = definition.typography {
            let available = fontEnabled(typography.family)
            fontFamily = available ? typography.family : nil
            themeStyles = .resolve(typography, familyAvailable: available, headingFamily: headingFamily)
        } else {
            fontFamily = nil
            themeStyles = LumenTextStyles(title: definition.serifHeadings
                ? .system(.title2, design: .serif, weight: .bold) : .title2.weight(.bold))
        }
        self.init(colors: scheme == .dark ? definition.dark : definition.light, scheme: scheme,
                  appearance: LumenAppearance(borderWidth: definition.borderWidth ?? 1),
                  textStyles: textStyles ?? themeStyles)
        self.named = definition
        self.fontFamily = fontFamily
        self.headingFontFamily = headingFamily
    }

    private func replacing(colors: LumenColorPalette, scheme: LumenColorScheme) -> LumenTheme {
        var theme = LumenTheme(colors: colors, scheme: scheme, appearance: appearance, textStyles: textStyles)
        theme.preset = preset
        theme.named = named
        theme.fontFamily = fontFamily
        theme.headingFontFamily = headingFontFamily
        return theme
    }

    /// Resolve before reading colors outside a view. The view modifier does this on every
    /// appearance change. Until resolution, paired palettes expose their light colors.
    public func resolved(for systemScheme: ColorScheme) -> LumenTheme {
        guard scheme == .system else { return self }
        let resolved = scheme.resolved(for: systemScheme)
        let palette = resolved == .dark ? (named?.dark ?? preset?.colors(for: .dark) ?? colors) : colors
        return replacing(colors: palette, scheme: resolved)
    }

    func increasingContrast() -> LumenTheme {
        guard named != nil else { return self }
        var theme = replacing(colors: colors.overriding(line: colors.inkSoft, inkMuted: colors.ink), scheme: scheme)
        theme.increasedContrast = true
        return theme
    }

    var linkForeground: Color { colors.brand }
    var actionFill: Color { named?.inkActions == true ? colors.ink : colors.brandSolid }
    var actionForeground: Color { named?.inkActions == true ? colors.surface : colors.onBrand }
    var successForeground: Color {
        (scheme == .dark ? named?.darkOnSuccess : named?.lightOnSuccess)
            ?? lumenReadableButtonForeground(background: colors.success, preferred: colors.onBrand)
    }
    func statusText(_ status: Color) -> Color {
        (scheme == .dark ? named?.darkStatusText : named?.lightStatusText) ?? status
    }
    package var controlRadius: CGFloat { named?.radii?.sm ?? LumenRadius.sm }

    func surfaceRadius(_ radius: LumenSurfaceRadius) -> CGFloat {
        if let radii = named?.radii {
            switch radius {
            case .sm: return radii.sm
            case .md: return radii.md
            case .lg: return radii.lg
            default: break
            }
        }
        return radius.value * appearance.radiusScale
    }

    // Computed, so fonts enabled at launch apply even when SwiftUI reads the default theme first.
    public static var system: LumenTheme { LumenTheme(preset: .default, scheme: .system) }
    public static var light: LumenTheme { LumenTheme(preset: .default, scheme: .light) }
    public static var dark: LumenTheme { LumenTheme(preset: .default, scheme: .dark) }
}

public extension LumenColorPalette {
    /// Derive one scheme's complete brand family from an opaque, resolved accent.
    /// Pass an explicit foreground for dynamic colors that have no fixed RGB value.
    func overriding(brandAccent: Color, brandSolid: Color? = nil, onBrand: Color? = nil) -> LumenColorPalette {
        let fill = brandSolid ?? brandAccent
        let foreground = onBrand ?? lumenReadableButtonForeground(background: fill, preferred: self.onBrand)
        return overriding(brand: brandAccent, brandSolid: fill, brandSoft: lumenColorMix(brandAccent, 0.12, surface),
                          onBrand: foreground, accent: brandAccent)
    }

    func overriding(
        canvas: Color? = nil,
        surface: Color? = nil,
        surfaceMuted: Color? = nil,
        surfaceStrong: Color? = nil,
        line: Color? = nil,
        ink: Color? = nil,
        inkSoft: Color? = nil,
        inkMuted: Color? = nil,
        brand: Color? = nil,
        brandSolid: Color? = nil,
        brandSoft: Color? = nil,
        onBrand: Color? = nil,
        accent: Color? = nil,
        success: Color? = nil,
        warning: Color? = nil,
        danger: Color? = nil,
        onDanger: Color? = nil
    ) -> LumenColorPalette {
        LumenColorPalette(
            canvas: canvas ?? self.canvas,
            surface: surface ?? self.surface,
            surfaceMuted: surfaceMuted ?? self.surfaceMuted,
            surfaceStrong: surfaceStrong ?? self.surfaceStrong,
            line: line ?? self.line,
            ink: ink ?? self.ink,
            inkSoft: inkSoft ?? self.inkSoft,
            inkMuted: inkMuted ?? self.inkMuted,
            brand: brand ?? self.brand,
            brandSolid: brandSolid ?? self.brandSolid,
            brandSoft: brandSoft ?? self.brandSoft,
            onBrand: onBrand ?? self.onBrand,
            accent: accent ?? self.accent,
            success: success ?? self.success,
            warning: warning ?? self.warning,
            danger: danger ?? self.danger,
            onDanger: onDanger ?? self.onDanger
        )
    }
}

extension LumenTheme {
    func resolvedPreferredColorScheme(enforceColorScheme: Bool) -> ColorScheme? {
        enforceColorScheme ? scheme.preferredColorScheme : nil
    }
}

private struct LumenThemeKey: EnvironmentKey {
    static let defaultValue: LumenTheme? = nil
}

public extension EnvironmentValues {
    var lumenTheme: LumenTheme {
        get { self[LumenThemeKey.self]?.resolved(for: colorScheme) ?? .light }
        set { self[LumenThemeKey.self] = newValue }
    }
}

private struct LumenThemeEnvironment: ViewModifier {
    @Environment(\.colorScheme) private var systemScheme
    @Environment(\.colorSchemeContrast) private var contrast
    let theme: LumenTheme
    let applyTint: Bool

    func body(content: Content) -> some View {
        let resolved = theme.resolved(for: systemScheme)
        let installed = contrast == .increased ? resolved.increasingContrast() : resolved
        let themed = content.environment(\.lumenTheme, installed)
        if applyTint {
            themed.tint(installed.linkForeground)
        } else {
            themed
        }
    }
}

public extension View {
    /// Install `theme` for this subtree. With `enforceColorScheme`, the theme's scheme also becomes
    /// the window's preferred color scheme. A system theme always follows the SwiftUI environment.
    @ViewBuilder
    func lumenTheme(
        _ theme: LumenTheme,
        enforceColorScheme: Bool = false,
        applyTint: Bool = true
    ) -> some View {
        let preferredScheme = theme.resolvedPreferredColorScheme(enforceColorScheme: enforceColorScheme)
        // Emit the optional window preference from a background child so changing enforcement
        // does not move application content between conditional branches and reset its state.
        modifier(LumenThemeEnvironment(theme: theme, applyTint: applyTint)).background {
            if let preferredScheme {
                Color.clear.preferredColorScheme(preferredScheme)
            }
        }
    }
}

/// Small, medium and large corners in native points. Layout and hit targets are independent.
public struct LumenThemeRadii: Sendable {
    let sm, md, lg: CGFloat

    public init(sm: CGFloat, md: CGFloat, lg: CGFloat) {
        precondition([sm, md, lg].allSatisfy { $0.isFinite && $0 >= 0 })
        self.sm = sm
        self.md = md
        self.lg = lg
    }
}

/// A reusable pair of palettes with optional component treatments.
public struct LumenNamedTheme: Sendable {
    let light, dark: LumenColorPalette
    let radii: LumenThemeRadii?
    let serifHeadings, inkActions: Bool
    let lightChartBrand, darkChartBrand: Color?
    let lightOnSuccess, darkOnSuccess: Color?
    let lightStatusText, darkStatusText: Color?
    let typography: LumenThemeTypography?
    let controlShape: LumenControlShape
    let elevation: LumenThemeElevation?
    let borderWidth: CGFloat?
    let density: LumenThemeDensity
    let flatCards: Bool
    let brandGradient: LumenBrandGradient?
    private(set) var motionIntensity: LumenMotionIntensity = .standard

    func withMotionIntensity(_ intensity: LumenMotionIntensity) -> Self {
        var copy = self
        copy.motionIntensity = intensity
        return copy
    }

    /// `typography`, `controlShape`, `elevation`, `borderWidth` and `density` are optional treatments;
    /// their defaults keep Lumen's foundation fonts, rounded controls, v6 depth, borders and spacing.
    /// `flatCards` preserves full card borders and omits card shadows without flattening overlays.
    /// `borderWidth` is 1 to 3 points. `brandGradient` paints large filled brand surfaces, such as
    /// primary actions, over `brandSolid`; ink actions can't also take a gradient.
    public init(
        light: LumenColorPalette, dark: LumenColorPalette, radii: LumenThemeRadii? = nil,
        serifHeadings: Bool = false, inkActions: Bool = false,
        lightChartBrand: Color? = nil, darkChartBrand: Color? = nil,
        lightOnSuccess: Color? = nil, darkOnSuccess: Color? = nil,
        lightStatusText: Color? = nil, darkStatusText: Color? = nil,
        typography: LumenThemeTypography? = nil, controlShape: LumenControlShape = .rounded,
        elevation: LumenThemeElevation? = nil, borderWidth: CGFloat? = nil,
        density: LumenThemeDensity = .comfortable, flatCards: Bool = false,
        brandGradient: LumenBrandGradient? = nil
    ) {
        if let borderWidth { precondition((1...3).contains(borderWidth), "Named theme borders are 1 to 3 points") }
        precondition(brandGradient == nil || !inkActions, "Ink actions can't also take a brand gradient")
        self.light = light
        self.dark = dark
        self.radii = radii
        self.serifHeadings = serifHeadings
        self.inkActions = inkActions
        self.lightChartBrand = lightChartBrand
        self.darkChartBrand = darkChartBrand
        self.lightOnSuccess = lightOnSuccess
        self.darkOnSuccess = darkOnSuccess
        self.lightStatusText = lightStatusText
        self.darkStatusText = darkStatusText
        self.typography = typography
        self.controlShape = controlShape
        self.elevation = elevation
        self.borderWidth = borderWidth
        self.density = density
        self.flatCards = flatCards
        self.brandGradient = brandGradient
    }

    /// Derive an app theme from a named appearance while retaining its shape, type, elevation and action treatments.
    ///
    /// The brand gradient stays while both schemes keep their `brandSolid`. A new solid brand drops
    /// it, so filled actions follow the new brand; set a matching one with `overridingBrandGradient(_:)`.
    public func overridingColors(_ transform: (LumenColorPalette, LumenColorScheme) -> LumenColorPalette) -> Self {
        let derivedLight = transform(light, .light)
        let derivedDark = transform(dark, .dark)
        let keepsBrand = derivedLight.brandSolid == light.brandSolid && derivedDark.brandSolid == dark.brandSolid
        return rebuilt(light: derivedLight, dark: derivedDark, brandGradient: keepsBrand ? brandGradient : nil)
    }

    /// Set or remove the brand gradient while keeping the colors and every other treatment.
    public func overridingBrandGradient(_ brandGradient: LumenBrandGradient?) -> Self {
        rebuilt(light: light, dark: dark, brandGradient: brandGradient)
    }

    private(set) var dotsTreatments = false

    func withDotsTreatments(_ enabled: Bool = true) -> Self {
        var copy = self
        copy.dotsTreatments = enabled
        return copy
    }

    private func rebuilt(light: LumenColorPalette, dark: LumenColorPalette, brandGradient: LumenBrandGradient?) -> Self {
        Self(light: light, dark: dark, radii: radii,
             serifHeadings: serifHeadings, inkActions: inkActions,
             lightChartBrand: lightChartBrand, darkChartBrand: darkChartBrand,
             lightOnSuccess: lightOnSuccess, darkOnSuccess: darkOnSuccess,
             lightStatusText: lightStatusText, darkStatusText: darkStatusText,
             typography: typography, controlShape: controlShape, elevation: elevation,
             borderWidth: borderWidth, density: density, flatCards: flatCards, brandGradient: brandGradient)
            .withMotionIntensity(motionIntensity)
            .withDotsTreatments(dotsTreatments)
    }
}

private struct LumenScopedSchemeKey: EnvironmentKey {
    static let defaultValue: ColorScheme? = nil
}

extension EnvironmentValues {
    var lumenScopedScheme: ColorScheme? {
        get { self[LumenScopedSchemeKey.self] }
        set { self[LumenScopedSchemeKey.self] = newValue }
    }

    fileprivate var installedLumenTheme: LumenTheme? { self[LumenThemeKey.self] }
}

private struct LumenThemeScope: ViewModifier {
    @Environment(\.colorScheme) private var systemScheme
    @Environment(\.installedLumenTheme) private var parent
    let definition: LumenNamedTheme
    let scheme: LumenColorScheme?
    let applyTint: Bool

    func body(content: Content) -> some View {
        let resolved = (scheme ?? parent?.scheme ?? .system).resolved(for: systemScheme)
        let localScheme: ColorScheme = resolved == .dark ? .dark : .light
        content
            .lumenTheme(LumenTheme(definition, scheme: resolved), enforceColorScheme: false, applyTint: applyTint)
            .environment(\.colorScheme, localScheme)
            .environment(\.lumenScopedScheme, localScheme)
    }
}

public extension View {
    /// Theme a subtree using its nearest Lumen scheme, or the system at an application root.
    /// Pass .system to follow SwiftUI even under a parent with a different Lumen palette.
    /// A pinned scheme applies to controls and presentations inside this scope.
    func lumenThemeScope(_ definition: LumenNamedTheme, scheme: LumenColorScheme? = nil,
                         applyTint: Bool = true) -> some View {
        modifier(LumenThemeScope(definition: definition, scheme: scheme, applyTint: applyTint))
    }
}
