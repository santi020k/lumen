package com.santi020k.lumen

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em

enum class LumenSurfaceMaterial { Solid, Glass }

/** An appearance preference for settings. Pass [isDark] to LumenTheme or LumenThemeScope. */
enum class LumenColorScheme {
    System, Light, Dark;

    fun isDark(systemDark: Boolean): Boolean = when (this) {
        System -> systemDark
        Light -> false
        Dark -> true
    }

    /** Read Android's current appearance for System, including configuration changes. */
    @Composable
    fun isDark(): Boolean = isDark(isSystemInDarkTheme())
}

@Immutable
data class LumenAppearance(
    val radiusScale: Float = 1f,
    val spacingScale: Float = 1f,
    val borderWidth: Float = 1f,
    val elevationScale: Float = 1f,
    val material: LumenSurfaceMaterial = LumenSurfaceMaterial.Solid
) {
    init {
        require(listOf(radiusScale, spacingScale, borderWidth, elevationScale).all { it.isFinite() && it >= 0 })
    }
}

@Immutable
data class LumenThemeValues(
    val colors: LumenColorPalette,
    val isDark: Boolean,
    val chartColors: LumenChartColorPalette = if (isDark) LumenChartColors.Dark else LumenChartColors.Light,
    val appearance: LumenAppearance = LumenAppearance()
) {
    companion object {
        fun preset(preset: LumenThemePreset, isDark: Boolean): LumenThemeValues =
            LumenThemeValues(colors = preset.colors(isDark), isDark = isDark, appearance = preset.appearance)
    }
}

/** Small, medium and large corner radii in density-independent pixels. */
@Immutable
data class LumenThemeRadii(val sm: Float, val md: Float, val lg: Float) {
    init {
        require(listOf(sm, md, lg).all { it.isFinite() && it >= 0 })
    }
}

/**
 * A theme typeface and its heading treatment.
 *
 * [family] names the typeface the theme was designed with. [fontFamily] is the font it draws with;
 * null keeps the inherited family, which is the system font by default. The `lumen-compose-fonts`
 * artifact sets it to the bundled face with `withBundledFont()`. When [LumenThemeScope] inherits its
 * typography, every Material style uses [fontFamily]. A typography passed to the scope keeps its own
 * font families. Display, headline and large title styles always use [headingWeight] and
 * [headingTracking], measured in em.
 */
@Immutable
data class LumenThemeTypography(
    val family: String,
    val headingWeight: Int,
    val headingTracking: Float,
    val fontFamily: FontFamily? = null,
    /** Display, headline and large title face. Defaults to the body font. */
    val headingFamily: FontFamily? = null
) {
    init {
        require(family.isNotBlank())
        require(headingWeight in 1..1000)
        require(headingTracking.isFinite())
    }
}

/** Corner geometry for buttons and icon buttons in a named theme. */
enum class LumenControlShape { Rounded, Pill }

/** Card elevation treatment for a named theme. */
enum class LumenThemeElevation {
    /** A soft shadow tinted with the solid brand color. */
    Soft,

    /** A one-pixel, low-opacity ink outline without blur. */
    Ring,

    /** A solid shadow in the line color, offset toward the bottom end. */
    Offset,

    /**
     * Brand-tinted light: a one-pixel brand hairline on every level, plus a short ink contact
     * shadow and brand-tinted ambient shadows in light schemes, or a lit top edge and a centered
     * brand bloom in dark ones. Cards take the small level, which has no bloom.
     */
    Glow
}

/** Vertical rhythm for named-theme controls. Compact keeps 48 dp touch targets. */
enum class LumenThemeDensity { Comfortable, Compact }

/** A portable pair of palettes plus the optional treatments applied by [LumenThemeScope]. */
@Immutable
data class LumenNamedTheme(
    val light: LumenColorPalette,
    val dark: LumenColorPalette,
    val radii: LumenThemeRadii? = null,
    val serifHeadings: Boolean = false,
    val inkActions: Boolean = false,
    val lightChartBrand: Color? = null,
    val darkChartBrand: Color? = null,
    val lightOnSuccess: Color? = null,
    val darkOnSuccess: Color? = null,
    val lightStatusText: Color? = null,
    val darkStatusText: Color? = null,
    val typography: LumenThemeTypography? = null,
    val controlShape: LumenControlShape? = null,
    val elevation: LumenThemeElevation? = null,
    /** Structural outline width in density-independent pixels, from 1 to 3. */
    val borderWidth: Float? = null,
    val density: LumenThemeDensity? = null,
    /** Classic surface borders and flat card depth; overlay depth is unchanged. */
    val flatCards: Boolean = false,
    /**
     * A gradient over the solid brand on large filled brand surfaces; null keeps them solid. `copy`
     * keeps it, so a recolored gradient theme should pass null or stops that keep its new `onBrand`
     * readable.
     */
    val brandGradient: LumenBrandGradient? = null
) {
    init {
        require(borderWidth == null || borderWidth in 1f..3f)
    }

    // A palette or gradient override and withBundledFont() keep the preset's motion.
    internal fun hasStyleOf(preset: LumenNamedTheme): Boolean =
        this === preset || (
            radii == preset.radii && controlShape == preset.controlShape && elevation == preset.elevation &&
                borderWidth == preset.borderWidth && density == preset.density && flatCards == preset.flatCards &&
                serifHeadings == preset.serifHeadings && inkActions == preset.inkActions &&
                typography?.copy(fontFamily = null) == preset.typography
            )

    internal fun values(isDark: Boolean): LumenThemeValues {
        val colors = if (isDark) dark else light
        val charts = if (isDark) LumenChartColors.Dark else LumenChartColors.Light
        val chartBrand = if (isDark) darkChartBrand else lightChartBrand
        return LumenThemeValues(
            colors = colors,
            isDark = isDark,
            chartColors = if (chartBrand == null) charts else charts.copy(
                series1 = chartBrand,
                series2 = colors.accent,
                divergingPositive = chartBrand,
                divergingMid = colors.surfaceStrong,
                sequentialHigh = colors.brandSolid,
                sequentialMid = chartBrand,
                sequentialLow = colors.brandSoft
            )
        )
    }
}

private val LocalLumenParentScheme = staticCompositionLocalOf<Boolean?> { null }
internal val LocalLumenNamedTheme = staticCompositionLocalOf<LumenNamedTheme?> { null }

/**
 * Whether a scope's theme carries the built-in Dots treatments: halftone card edges and dotted
 * loading placeholders. A palette override, `copy` of the colors or `withBundledFont()` keeps them.
 */
internal fun LumenNamedTheme?.hasDotsTreatments(): Boolean = this?.hasStyleOf(LumenNamedThemes.Dots) == true

@Composable
internal fun lumenStatusTextColor(fallback: Color): Color {
    val named = LocalLumenNamedTheme.current
    return (if (LocalLumenTheme.current.isDark) named?.darkStatusText else named?.lightStatusText) ?: fallback
}

internal fun LumenSurfaceRadius.inTheme(radii: LumenThemeRadii?, scale: Float): Dp = when {
    radii == null -> value * scale
    this == LumenSurfaceRadius.Sm -> radii.sm.dp * scale
    this == LumenSurfaceRadius.Md -> radii.md.dp * scale
    this == LumenSurfaceRadius.Lg -> radii.lg.dp * scale
    else -> value * scale
}

@Composable
internal fun LumenSurfaceRadius.scoped(scale: Float = 1f): Dp =
    inTheme(LocalLumenNamedTheme.current?.radii, scale)

/** Applies the heading treatment, and [family] when it is not null, to every Material style. */
internal fun Typography.withLumenTypography(
    theme: LumenThemeTypography,
    family: FontFamily?,
    headingFamily: FontFamily? = theme.headingFamily
): Typography {
    val headingWeight = FontWeight(theme.headingWeight)
    val headingTracking = theme.headingTracking.em
    fun TextStyle.body() = copy(fontFamily = family ?: fontFamily)
    fun TextStyle.heading() =
        copy(fontFamily = headingFamily ?: family ?: fontFamily, fontWeight = headingWeight, letterSpacing = headingTracking)

    return copy(
        displayLarge = displayLarge.heading(),
        displayMedium = displayMedium.heading(),
        displaySmall = displaySmall.heading(),
        headlineLarge = headlineLarge.heading(),
        headlineMedium = headlineMedium.heading(),
        headlineSmall = headlineSmall.heading(),
        titleLarge = titleLarge.heading(),
        titleMedium = titleMedium.body(),
        titleSmall = titleSmall.body(),
        bodyLarge = bodyLarge.body(),
        bodyMedium = bodyMedium.body(),
        bodySmall = bodySmall.body(),
        labelLarge = labelLarge.body(),
        labelMedium = labelMedium.body(),
        labelSmall = labelSmall.body()
    )
}

internal fun lumenActionShape(theme: LumenNamedTheme?): Shape =
    if (theme?.controlShape == LumenControlShape.Pill) {
        CircleShape
    } else {
        RoundedCornerShape(LumenSurfaceRadius.Sm.inTheme(theme?.radii, 1f))
    }

internal fun lumenStructuralBorderWidth(theme: LumenNamedTheme?, fallback: Dp): Dp =
    theme?.borderWidth?.dp ?: fallback

internal const val LumenRingOpacity = 0.08f
internal const val LumenSoftShadowOpacity = 0.2f
internal val LumenOffsetShadowDistance = 2.dp

/** A step of the canonical shadow scale. */
internal enum class LumenShadowLevel { Sm, Md, Lg }

internal fun lumenShadowScale(isDark: Boolean): LumenShadowScale =
    if (isDark) LumenShadows.Dark else LumenShadows.Light

internal fun LumenShadowScale.at(level: LumenShadowLevel): LumenShadowToken = when (level) {
    LumenShadowLevel.Sm -> sm
    LumenShadowLevel.Md -> md
    LumenShadowLevel.Lg -> lg
}

/** Scales the shadow geometry; the opacity stays the token's. */
internal fun LumenShadowToken.scaled(scale: Float): LumenShadowToken = if (scale == 1f) this else copy(
    offsetX = offsetX * scale,
    offsetY = offsetY * scale,
    blur = blur * scale,
    spread = spread * scale
)

/** How a surface separates from what lies beneath it. */
internal sealed interface LumenDepth {
    /** Flat: no shadow or outline. */
    data object None : LumenDepth

    /** One CSS box-shadow layer from the canonical scale. */
    data class Token(val shadow: LumenShadowToken) : LumenDepth

    /** A Material shadow tinted with [color]. */
    data class Soft(val color: Color, val elevation: Dp) : LumenDepth

    /** A one-pixel outline drawn outside the shape. */
    data class Ring(val color: Color) : LumenDepth

    /** A solid copy of the shape offset toward the bottom end. */
    data class Offset(val color: Color, val distance: Dp) : LumenDepth

    /**
     * Brand-tinted light: a one-pixel [hairline] outside the shape over blurred [shadows], listed
     * in CSS order with the topmost first, and an optional one-pixel lit [topEdge] inside the shape.
     */
    data class Glow(val hairline: Color, val shadows: List<LumenShadowToken>, val topEdge: Color?) : LumenDepth
}

/**
 * Resolves the depth of a surface at [level]. The default treatment draws the scheme's token shadow;
 * named themes keep their soft, ring, offset, or glow treatment. A dark soft shadow uses the dark
 * token, because the dark solid brand is near white and would glow; the glow mode is the one that
 * means to. An elevation scale of zero is flat.
 */
internal fun lumenDepth(
    elevation: LumenThemeElevation?,
    level: LumenShadowLevel,
    colors: LumenColorPalette,
    isDark: Boolean,
    elevationScale: Float = 1f
): LumenDepth {
    if (elevationScale <= 0f) return LumenDepth.None

    return when (elevation) {
        null -> LumenDepth.Token(lumenShadowScale(isDark).at(level).scaled(elevationScale))
        LumenThemeElevation.Soft -> if (isDark) {
            LumenDepth.Token(LumenShadows.Dark.at(level).scaled(elevationScale))
        } else {
            LumenDepth.Soft(
                color = colors.brandSolid.copy(alpha = LumenSoftShadowOpacity),
                elevation = (if (level == LumenShadowLevel.Lg) LumenElevation.Overlay else LumenElevation.Raised) *
                    elevationScale
            )
        }
        LumenThemeElevation.Ring -> LumenDepth.Ring(colors.ink.copy(alpha = LumenRingOpacity))
        LumenThemeElevation.Offset -> LumenDepth.Offset(colors.line, LumenOffsetShadowDistance)
        LumenThemeElevation.Glow -> lumenGlowDepth(level, colors, isDark, elevationScale)
    }
}

/** The depth at [level] for the enclosing theme scope. */
@Composable
internal fun lumenScopedDepth(level: LumenShadowLevel): LumenDepth {
    val theme = LocalLumenTheme.current
    return lumenDepth(
        elevation = LocalLumenNamedTheme.current?.elevation,
        level = level,
        colors = theme.colors,
        isDark = theme.isDark,
        elevationScale = theme.appearance.elevationScale
    )
}

/** Converts a token to a Compose drop shadow; blur, spread, and offsets keep CSS box-shadow meaning. */
internal fun LumenShadowToken.toShadow(): Shadow = Shadow(
    radius = blur,
    color = color,
    spread = spread,
    offset = DpOffset(offsetX, offsetY),
    alpha = opacity
)

/** Draws [depth] behind [shape]. Place it before any clip so the shadow stays outside the shape. */
internal fun Modifier.lumenDepth(depth: LumenDepth, shape: Shape): Modifier = when (depth) {
    LumenDepth.None -> this
    is LumenDepth.Token -> this.dropShadow(shape, depth.shadow.toShadow())
    is LumenDepth.Soft -> this.shadow(
        elevation = depth.elevation,
        shape = shape,
        clip = false,
        ambientColor = depth.color,
        spotColor = depth.color
    )
    is LumenDepth.Ring -> this.drawBehind { drawLumenRing(shape, depth.color) }
    is LumenDepth.Offset -> this.drawBehind {
        val offset = depth.distance.toPx()
        translate(offset, offset) {
            drawOutline(outline = shape.createOutline(size, layoutDirection, this), color = depth.color)
        }
    }
    is LumenDepth.Glow -> this.lumenGlow(depth, shape)
}

/** Draws a one-pixel [color] outline just outside [shape]. */
internal fun DrawScope.drawLumenRing(shape: Shape, color: Color) {
    val ring = 1.dp.toPx()
    translate(-ring, -ring) {
        drawOutline(
            outline = shape.createOutline(
                Size(size.width + ring * 2, size.height + ring * 2),
                layoutDirection,
                this
            ),
            color = color,
            style = Stroke(width = ring)
        )
    }
}

/**
 * Material shape roles from Lumen radii, so Material dialogs, sheets, and menus match the web:
 * fields and menus use the small radius, cards the medium and large ones, and dialogs and sheets
 * the large radius instead of Material's 28 dp.
 */
internal fun lumenMaterialShapes(radii: LumenThemeRadii?, scale: Float): Shapes {
    val sm = RoundedCornerShape(LumenSurfaceRadius.Sm.inTheme(radii, scale))
    val lg = RoundedCornerShape(LumenSurfaceRadius.Lg.inTheme(radii, scale))
    return Shapes(
        extraSmall = sm,
        small = sm,
        medium = RoundedCornerShape(LumenSurfaceRadius.Md.inTheme(radii, scale)),
        large = lg,
        extraLarge = lg
    )
}

private val MaterialDefaultShapes = Shapes()

/** Shapes a scope resolved from Lumen radii; a nested scope that inherits them resolves its own. */
private val LocalLumenScopedShapes = staticCompositionLocalOf<Shapes?> { null }

/** True when [shapes] are Material's defaults or the Lumen shapes of the enclosing scope. */
internal fun lumenInheritsShapes(shapes: Shapes, scoped: Shapes?): Boolean =
    shapes == MaterialDefaultShapes || (scoped != null && shapes === scoped)

/** The typography of the enclosing scope without a named theme font, and the themed value it provided. */
private class LumenScopedTypography(val base: Typography, val resolved: Typography)

/** The theme font when the scope inherits its typography; a supplied typography keeps its families. */
internal fun lumenScopedFontFamily(typography: LumenThemeTypography, inheritsTypography: Boolean): FontFamily? =
    if (inheritsTypography) typography.fontFamily else null

private val LocalLumenScopedTypography = staticCompositionLocalOf<LumenScopedTypography?> { null }

@Immutable
data class LumenMaterialColorOverrides(
    val brand: Color? = null,
    val accent: Color? = null,
    val success: Color? = null,
    val warning: Color? = null
)

val LocalLumenTheme = staticCompositionLocalOf {
    LumenThemeValues(colors = LumenColors.Light, isDark = false)
}

fun ColorScheme.toLumenColorPalette(
    fallback: LumenColorPalette,
    overrides: LumenMaterialColorOverrides = LumenMaterialColorOverrides()
): LumenColorPalette = LumenColorPalette(
    canvas = background,
    surface = surface,
    surfaceMuted = surfaceVariant,
    surfaceStrong = surfaceContainerHigh,
    line = outline,
    ink = onBackground,
    inkSoft = onSurface,
    inkMuted = onSurfaceVariant,
    brand = overrides.brand ?: primary,
    brandSolid = overrides.brand ?: primary,
    brandSoft = primaryContainer,
    onBrand = onPrimary,
    accent = overrides.accent ?: secondary,
    success = overrides.success ?: fallback.success,
    warning = overrides.warning ?: fallback.warning,
    danger = error,
    onDanger = onError
)

fun LumenColorPalette.toMaterialColorScheme(isDark: Boolean): ColorScheme {
    return if (isDark) {
        darkColorScheme(
            primary = brand,
            onPrimary = onBrand,
            primaryContainer = brandSoft,
            onPrimaryContainer = ink,
            secondary = accent,
            secondaryContainer = brandSoft,
            onSecondaryContainer = brand,
            background = canvas,
            onBackground = ink,
            surface = surface,
            onSurface = ink,
            surfaceVariant = surfaceMuted,
            onSurfaceVariant = inkMuted,
            surfaceTint = brand,
            surfaceDim = surfaceMuted,
            surfaceBright = surface,
            surfaceContainerLowest = canvas,
            surfaceContainerLow = surface,
            surfaceContainer = surface,
            surfaceContainerHigh = surfaceStrong,
            surfaceContainerHighest = surfaceStrong,
            error = danger,
            onError = onDanger,
            outline = line
        )
    } else {
        lightColorScheme(
            primary = brand,
            onPrimary = onBrand,
            primaryContainer = brandSoft,
            onPrimaryContainer = ink,
            secondary = accent,
            secondaryContainer = brandSoft,
            onSecondaryContainer = brand,
            background = canvas,
            onBackground = ink,
            surface = surface,
            onSurface = ink,
            surfaceVariant = surfaceMuted,
            onSurfaceVariant = inkMuted,
            surfaceTint = brand,
            surfaceDim = surfaceMuted,
            surfaceBright = surface,
            surfaceContainerLowest = canvas,
            surfaceContainerLow = surface,
            surfaceContainer = surface,
            surfaceContainerHigh = surfaceStrong,
            surfaceContainerHighest = surfaceStrong,
            error = danger,
            onError = onDanger,
            outline = line
        )
    }
}

@Composable
fun LumenTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    values: LumenThemeValues? = null,
    materialColorScheme: ColorScheme? = null,
    materialColorOverrides: LumenMaterialColorOverrides = LumenMaterialColorOverrides(),
    typography: Typography = MaterialTheme.typography,
    shapes: Shapes = Shapes(),
    preset: LumenThemePreset = LumenThemePreset.Default,
    content: @Composable () -> Unit
) {
    LumenThemeScope(
        theme = null, darkTheme = darkTheme, values = values,
        materialColorScheme = materialColorScheme, materialColorOverrides = materialColorOverrides,
        typography = typography, shapes = shapes, preset = preset, content = content
    )
}

/**
 * The foundation heading style, weight 700 and no tracking, in the inherited font. The web draws
 * Inter; `lumen-compose-fonts` bundles it for apps that opt in.
 */
internal val LumenFoundationTypography = LumenThemeTypography("Inter", 700, 0f)

/**
 * Every foundation preset, Glass included, takes the foundation heading style. A named theme brings
 * its own typography; a theme without one, such as Paper, keeps the inherited style.
 */
internal fun lumenScopeTypography(theme: LumenNamedTheme?): LumenThemeTypography? =
    if (theme == null) LumenFoundationTypography else theme.typography

/** Applies a named theme to an application or subtree. A nested scope follows the parent scheme. */
@Composable
fun LumenThemeScope(
    theme: LumenNamedTheme?,
    darkTheme: Boolean? = null,
    values: LumenThemeValues? = null,
    materialColorScheme: ColorScheme? = null,
    materialColorOverrides: LumenMaterialColorOverrides = LumenMaterialColorOverrides(),
    typography: Typography = MaterialTheme.typography,
    shapes: Shapes = MaterialTheme.shapes,
    preset: LumenThemePreset = LumenThemePreset.Default,
    content: @Composable () -> Unit
) {
    val scheme = darkTheme ?: LocalLumenParentScheme.current ?: isSystemInDarkTheme()
    val defaultValues = theme?.values(scheme) ?: LumenThemeValues.preset(preset, scheme)
    val resolvedValues = values ?: materialColorScheme?.let { colorScheme ->
        defaultValues.copy(colors = colorScheme.toLumenColorPalette(defaultValues.colors, materialColorOverrides))
    } ?: defaultValues
    val resolvedColorScheme = materialColorScheme ?: resolvedValues.colors.run {
        val base = toMaterialColorScheme(resolvedValues.isDark)
        if (theme == null) base else base.copy(primary = brandSolid, onPrimary = onBrand)
    }
    // A typography inherited from a parent scope carries its theme font; start from its base.
    // Only an inherited typography takes the theme font; a supplied one keeps its families.
    val inheritsTypography = typography === MaterialTheme.typography
    val parentTypography = LocalLumenScopedTypography.current
    val baseTypography = parentTypography?.takeIf { it.resolved === typography }?.base ?: typography
    val themeTypography = lumenScopeTypography(theme)
    val resolvedTypography = remember(baseTypography, themeTypography, inheritsTypography) {
        themeTypography?.let {
            baseTypography.withLumenTypography(
                it, lumenScopedFontFamily(it, inheritsTypography), it.headingFamily.takeIf { inheritsTypography }
            )
        } ?: baseTypography
    }
    val scopedTypography = remember(baseTypography, resolvedTypography) {
        LumenScopedTypography(baseTypography, resolvedTypography)
    }
    // Material's default shapes, or the Lumen shapes of a parent scope, follow this scope's radii.
    // Shapes a consumer supplies are kept as they are.
    val inheritsShapes = lumenInheritsShapes(shapes, LocalLumenScopedShapes.current)
    val radiusScale = resolvedValues.appearance.radiusScale
    val resolvedShapes = remember(shapes, inheritsShapes, theme?.radii, radiusScale) {
        if (inheritsShapes) lumenMaterialShapes(theme?.radii, radiusScale) else shapes
    }
    // Only gradient and Dots themes follow Android's contrast settings, which draw gradients solid
    // and drop the decorative halftone card edge.
    val followsContrast = theme?.brandGradient != null || theme.hasDotsTreatments()
    val increasedContrast = if (followsContrast) rememberLumenIncreasedContrast() else false

    CompositionLocalProvider(
        LocalLumenTheme provides resolvedValues,
        LocalLumenParentScheme provides resolvedValues.isDark,
        LocalLumenNamedTheme provides theme,
        LocalLumenIncreasedContrast provides increasedContrast,
        LocalLumenScopedTypography provides scopedTypography,
        LocalLumenScopedShapes provides (if (inheritsShapes) resolvedShapes else null)
    ) {
        MaterialTheme(
            colorScheme = resolvedColorScheme,
            typography = resolvedTypography,
            shapes = resolvedShapes,
            content = content
        )
    }
}
