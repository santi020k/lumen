package com.santi020k.lumen

import android.os.Build
import androidx.annotation.FontRes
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em

enum class LumenSurfaceMaterial { Solid, Glass }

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
 * A bundled theme typeface and its heading treatment.
 *
 * [fontResource] is a variable font resource with a weight axis. When [LumenThemeScope] inherits
 * its typography, every Material style uses this font. A typography passed to the scope keeps its
 * own font families. Display, headline and large title styles always use [headingWeight] and
 * [headingTracking], measured in em. Weight variations need Android 8.0 (API 26); earlier releases
 * keep the inherited font family instead of a variable font's default instance.
 */
@Immutable
data class LumenThemeTypography(
    val family: String,
    @param:FontRes val fontResource: Int,
    val headingWeight: Int,
    val headingTracking: Float
) {
    init {
        require(family.isNotBlank())
        require(fontResource != 0)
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
    Offset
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
    val density: LumenThemeDensity? = null
) {
    init {
        require(borderWidth == null || borderWidth in 1f..3f)
    }

    /** Preserves the 4.1 binary constructor for consumers compiled before the theme treatments. */
    @Deprecated("Binary compatibility with Lumen Compose 4.1.", level = DeprecationLevel.HIDDEN)
    constructor(
        light: LumenColorPalette,
        dark: LumenColorPalette,
        radii: LumenThemeRadii? = null,
        serifHeadings: Boolean = false,
        inkActions: Boolean = false,
        lightChartBrand: Color? = null,
        darkChartBrand: Color? = null,
        lightOnSuccess: Color? = null,
        darkOnSuccess: Color? = null,
        lightStatusText: Color? = null,
        darkStatusText: Color? = null
    ) : this(
        light = light,
        dark = dark,
        radii = radii,
        serifHeadings = serifHeadings,
        inkActions = inkActions,
        lightChartBrand = lightChartBrand,
        darkChartBrand = darkChartBrand,
        lightOnSuccess = lightOnSuccess,
        darkOnSuccess = darkOnSuccess,
        lightStatusText = lightStatusText,
        darkStatusText = darkStatusText,
        typography = null
    )

    /** Preserves the 4.1 binary `copy`; the theme treatments are kept from this value. */
    @Deprecated("Binary compatibility with Lumen Compose 4.1.", level = DeprecationLevel.HIDDEN)
    fun copy(
        light: LumenColorPalette = this.light,
        dark: LumenColorPalette = this.dark,
        radii: LumenThemeRadii? = this.radii,
        serifHeadings: Boolean = this.serifHeadings,
        inkActions: Boolean = this.inkActions,
        lightChartBrand: Color? = this.lightChartBrand,
        darkChartBrand: Color? = this.darkChartBrand,
        lightOnSuccess: Color? = this.lightOnSuccess,
        darkOnSuccess: Color? = this.darkOnSuccess,
        lightStatusText: Color? = this.lightStatusText,
        darkStatusText: Color? = this.darkStatusText
    ): LumenNamedTheme = copy(
        light = light,
        dark = dark,
        radii = radii,
        serifHeadings = serifHeadings,
        inkActions = inkActions,
        lightChartBrand = lightChartBrand,
        darkChartBrand = darkChartBrand,
        lightOnSuccess = lightOnSuccess,
        darkOnSuccess = darkOnSuccess,
        lightStatusText = lightStatusText,
        darkStatusText = darkStatusText,
        typography = typography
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

internal val LumenThemeTypography.fontWeights: List<Int>
    get() = (listOf(400, 500, 600, 700) + headingWeight).distinct().sorted()

/** Builds one family entry per used weight from the variable font's weight axis. */
internal const val LumenVariableFontMinSdk = Build.VERSION_CODES.O

/**
 * Returns the theme family, or null to keep the inherited family. Before API 26 Android ignores
 * weight variations and would render every weight as the font's default instance.
 */
internal fun LumenThemeTypography.fontFamilyOrNull(sdkInt: Int): FontFamily? =
    if (sdkInt >= LumenVariableFontMinSdk) fontFamily() else null

internal fun LumenThemeTypography.fontFamily(): FontFamily = FontFamily(
    fontWeights.map { weight ->
        Font(
            resId = fontResource,
            weight = FontWeight(weight),
            variationSettings = FontVariation.Settings(FontVariation.weight(weight))
        )
    }
)

/** Applies the heading treatment, and [family] when it is not null, to every Material style. */
internal fun Typography.withLumenTypography(theme: LumenThemeTypography, family: FontFamily?): Typography {
    val headingWeight = FontWeight(theme.headingWeight)
    val headingTracking = theme.headingTracking.em
    fun TextStyle.body() = copy(fontFamily = family ?: fontFamily)
    fun TextStyle.heading() =
        copy(fontFamily = family ?: fontFamily, fontWeight = headingWeight, letterSpacing = headingTracking)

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

/** Draws a named theme's card elevation behind [shape]; existing themes are unchanged. */
internal fun Modifier.lumenThemeElevation(
    elevation: LumenThemeElevation?,
    shape: Shape,
    colors: LumenColorPalette
): Modifier = when (elevation) {
    null -> this
    LumenThemeElevation.Soft -> this.shadow(
        elevation = LumenElevation.Raised,
        shape = shape,
        clip = false,
        ambientColor = colors.brandSolid.copy(alpha = LumenSoftShadowOpacity),
        spotColor = colors.brandSolid.copy(alpha = LumenSoftShadowOpacity)
    )
    LumenThemeElevation.Ring -> this.drawBehind {
        val ring = 1.dp.toPx()
        translate(-ring, -ring) {
            drawOutline(
                outline = shape.createOutline(
                    Size(size.width + ring * 2, size.height + ring * 2),
                    layoutDirection,
                    this
                ),
                color = colors.ink.copy(alpha = LumenRingOpacity),
                style = Stroke(width = ring)
            )
        }
    }
    LumenThemeElevation.Offset -> this.drawBehind {
        val offset = LumenOffsetShadowDistance.toPx()
        translate(offset, offset) {
            drawOutline(outline = shape.createOutline(size, layoutDirection, this), color = colors.line)
        }
    }
}

/** The typography of the enclosing scope without a named theme font, and the themed value it provided. */
private class LumenScopedTypography(val base: Typography, val resolved: Typography)

internal fun lumenScopedFontFamily(
    typography: LumenThemeTypography,
    inheritsTypography: Boolean,
    sdkInt: Int
): FontFamily? = if (inheritsTypography) typography.fontFamilyOrNull(sdkInt) else null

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
    typography: Typography = Typography(),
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
    val themeTypography = theme?.typography
    val resolvedTypography = remember(baseTypography, themeTypography, inheritsTypography) {
        themeTypography?.let {
            baseTypography.withLumenTypography(it, lumenScopedFontFamily(it, inheritsTypography, Build.VERSION.SDK_INT))
        } ?: baseTypography
    }
    val scopedTypography = remember(baseTypography, resolvedTypography) {
        LumenScopedTypography(baseTypography, resolvedTypography)
    }

    CompositionLocalProvider(
        LocalLumenTheme provides resolvedValues,
        LocalLumenParentScheme provides resolvedValues.isDark,
        LocalLumenNamedTheme provides theme,
        LocalLumenScopedTypography provides scopedTypography
    ) {
        MaterialTheme(
            colorScheme = resolvedColorScheme,
            typography = resolvedTypography,
            shapes = shapes,
            content = content
        )
    }
}
