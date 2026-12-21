package com.santi020k.lumen

import android.os.Build
import androidx.annotation.FontRes
import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight

/** One bundled variable font and the range its weight axis covers. */
internal data class LumenBundledFontFace(@param:FontRes val resource: Int, val minWeight: Int, val maxWeight: Int)

/** Android reads weight variations from Android 8.0 (API 26); earlier releases draw one weight. */
internal const val LumenVariableFontMinSdk = Build.VERSION_CODES.O

/** The body weights Material styles use, plus a heading weight. */
internal fun lumenFontWeights(vararg headingWeights: Int): List<Int> =
    (listOf(400, 500, 600, 700) + headingWeights.toList()).distinct().sorted()

/** One family entry per weight, each a named instance of the variable font's weight axis. */
internal fun LumenBundledFontFace.fontFamily(weights: List<Int>): FontFamily = FontFamily(
    weights.map { weight ->
        Font(
            resId = resource,
            weight = FontWeight(weight),
            variationSettings = FontVariation.Settings(FontVariation.weight(weight.coerceIn(minWeight, maxWeight)))
        )
    }
)

/** The bundled face for [family], or null before API 26 or when no face is bundled by that name. */
internal fun lumenBundledFontFamily(family: String, weights: List<Int>, sdkInt: Int): FontFamily? =
    if (sdkInt < LumenVariableFontMinSdk) null else lumenBundledFontFaces[family]?.fontFamily(weights)

/**
 * The open-licensed variable fonts Lumen themes are designed with: Inter, Manrope, Bricolage
 * Grotesque, Montserrat, Geist and JetBrains Mono. The foundation draws the system font. Add this artifact and opt
 * in to draw these instead.
 */
object LumenFonts {
    /** The family names with a bundled face, as [LumenThemeTypography.family] spells them. */
    val families: Set<String> get() = lumenBundledFontFaces.keys

    /**
     * The bundled face for [family], with the body weights and [headingWeight]. Returns null when
     * no face is bundled by that name, or before Android 8.0, which ignores weight variations.
     */
    fun fontFamily(family: String, headingWeight: Int = 700): FontFamily? =
        lumenBundledFontFamily(family, lumenFontWeights(headingWeight), Build.VERSION.SDK_INT)
}

/**
 * This typography drawn with its bundled face. It is unchanged when no face is bundled for
 * [LumenThemeTypography.family], or before Android 8.0.
 */
fun LumenThemeTypography.withBundledFont(): LumenThemeTypography = withBundledFont(Build.VERSION.SDK_INT)

internal fun LumenThemeTypography.withBundledFont(sdkInt: Int): LumenThemeTypography =
    lumenBundledFontFamily(family, lumenFontWeights(headingWeight), sdkInt)?.let { copy(fontFamily = it) } ?: this

/**
 * This theme with its typography drawn in the bundled face, such as Manrope for Luminous. A theme
 * without typography, such as Paper, is unchanged.
 */
fun LumenNamedTheme.withBundledFont(): LumenNamedTheme =
    typography?.let { copy(typography = it.withBundledFont()) } ?: this

/**
 * [base] with the bundled [family] on every Material style, for a scope without a named theme:
 * `LumenTheme(typography = lumenBundledTypography())` draws Inter, as the web does. Returns [base]
 * when no face is bundled by that name, or before Android 8.0.
 */
fun lumenBundledTypography(family: String = "Inter", base: Typography = Typography()): Typography =
    lumenBundledTypography(family, base, Build.VERSION.SDK_INT)

internal fun lumenBundledTypography(family: String, base: Typography, sdkInt: Int): Typography {
    val fontFamily = lumenBundledFontFamily(family, lumenFontWeights(800), sdkInt) ?: return base
    fun TextStyle.inFamily() = copy(fontFamily = fontFamily)

    return base.copy(
        displayLarge = base.displayLarge.inFamily(),
        displayMedium = base.displayMedium.inFamily(),
        displaySmall = base.displaySmall.inFamily(),
        headlineLarge = base.headlineLarge.inFamily(),
        headlineMedium = base.headlineMedium.inFamily(),
        headlineSmall = base.headlineSmall.inFamily(),
        titleLarge = base.titleLarge.inFamily(),
        titleMedium = base.titleMedium.inFamily(),
        titleSmall = base.titleSmall.inFamily(),
        bodyLarge = base.bodyLarge.inFamily(),
        bodyMedium = base.bodyMedium.inFamily(),
        bodySmall = base.bodySmall.inFamily(),
        labelLarge = base.labelLarge.inFamily(),
        labelMedium = base.labelMedium.inFamily(),
        labelSmall = base.labelSmall.inFamily()
    )
}
