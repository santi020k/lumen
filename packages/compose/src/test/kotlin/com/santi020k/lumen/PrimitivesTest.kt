package com.santi020k.lumen

import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class PrimitivesTest {
    @Test
    fun solidSemanticInkRetainsContrastForCustomFills() {
        assertEquals(Color.Black, lumenReadableButtonForeground(Color.White, Color.White))
        assertEquals(Color.White, lumenReadableButtonForeground(Color.Black, Color.Black))
        assertEquals(Color.White, lumenReadableButtonForeground(Color(0xFF004400), Color.White))
        assertEquals(Color(0xFF182325), lumenReadableButtonForeground(Color.White, Color(0xFF182325)))
    }

    @Test
    fun semanticButtonToneKeepsHierarchyAcrossColorSchemes() {
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            for (tone in LumenButtonTone.entries) {
                val accent = if (tone == LumenButtonTone.Danger) colors.danger else colors.success
                val toneText = lumenColorMix(accent, colors.ink, LumenToneTextMix)
                val quiet = lumenToneButtonPalette(colors, LumenButtonIntent.Quiet, tone)
                assertEquals(Color.Transparent, quiet.background)
                assertEquals(toneText, quiet.foreground)
                val secondary = lumenToneButtonPalette(colors, LumenButtonIntent.Secondary, tone)
                assertEquals(lumenColorMix(accent, colors.surface, LumenToneButtonSurfaceMix), secondary.background)
                assertEquals(Color.Transparent, secondary.border)
                assertEquals(toneText, secondary.foreground)
                val primary = lumenToneButtonPalette(colors, LumenButtonIntent.Primary, tone)
                assertEquals(accent, primary.background)
                assertEquals(if (tone == LumenButtonTone.Danger) colors.onDanger else colors.onBrand, primary.foreground)
                assertEquals(primary, lumenToneButtonPalette(colors, LumenButtonIntent.Danger, tone))
                assertEquals(colors.ink, lumenToneButtonPalette(colors, LumenButtonIntent.Quiet, tone, colors.ink).foreground)
            }
        }
    }

    @Test
    fun glassPresetsRetainStatusRolesAndAllowAppearanceOverrides() {
        for (isDark in listOf(false, true)) {
            val theme = LumenThemeValues.preset(LumenThemePreset.Glass, isDark)
            val defaults = if (isDark) LumenColors.Dark else LumenColors.Light
            assertEquals(defaults.brandSolid, theme.colors.brandSolid)
            assertEquals(defaults.danger, theme.colors.danger)
            assertEquals(1.4f, theme.appearance.radiusScale)
            assertEquals(1f, theme.appearance.elevationScale)
            assertEquals(LumenSurfaceMaterial.Glass, theme.appearance.material)
            assertEquals(isDark, theme.isDark)
        }
        val custom = LumenThemeValues.preset(LumenThemePreset.Glass, false)
            .copy(appearance = LumenAppearance(radiusScale = 2f, borderWidth = 0f))
        assertEquals(2f, custom.appearance.radiusScale)
        assertEquals(0f, custom.appearance.borderWidth)
        assertThrows(IllegalArgumentException::class.java) { LumenAppearance(radiusScale = -1f) }
    }

    @Test
    fun validationMessagesImplyInvalidFieldState() {
        assertEquals(false, resolveLumenFieldError(error = false, errorMessage = null))
        assertEquals(true, resolveLumenFieldError(error = true, errorMessage = null))
        assertEquals(true, resolveLumenFieldError(error = false, errorMessage = "Required"))
    }

    @Test
    fun dateFieldsClampBoundsAndFormatUtcDates() {
        assertEquals(1_000L, clampLumenDateMillis(500L, 1_000L, 2_000L))
        assertEquals(2_000L, clampLumenDateMillis(2_500L, 1_000L, 2_000L))
        assertEquals(1_500L, clampLumenDateMillis(1_500L, 1_000L, 2_000L))
        assertEquals("Jan 1, 1970", formatLumenDateMillis(0L, Locale.US))
        assertEquals("01.01.1970", formatLumenDateMillis(0L, Locale.GERMANY))
        assertEquals(null, formatLumenDateMillis(null, Locale.US))
        assertThrows(IllegalArgumentException::class.java) {
            validateLumenDateBounds(2_000L, 1_000L)
        }
    }

    @Test
    fun foundationMotionAndElevationMatchCanonicalTokens() {
        assertEquals(160, LumenMotion.StandardDurationMillis)
        assertEquals(LumenCubicBezier(0.32f, 0.72f, 0f, 1f), LumenMotion.StandardEasing)
        assertEquals(LumenCubicBezier(0.22f, 1f, 0.36f, 1f), LumenMotion.EmphasizedEasing)
        assertEquals(1.dp, LumenElevation.Resting)
        assertEquals(3.dp, LumenElevation.Raised)
        assertEquals(6.dp, LumenElevation.Overlay)
    }

    @Test
    fun materialColorSchemesMapToLumenSemanticRoles() {
        val material = lightColorScheme(
            primary = Color(0xFF112233),
            secondary = Color(0xFF445566),
            background = Color(0xFFF8F9FA),
            error = Color(0xFFAA0000)
        )
        val palette = material.toLumenColorPalette(
            fallback = LumenColors.Light,
            overrides = LumenMaterialColorOverrides(
                brand = Color(0xFF123456),
                success = Color(0xFF008844),
                warning = Color(0xFFFFAA00)
            )
        )

        assertEquals(Color(0xFF123456), palette.brand)
        assertEquals(Color(0xFF445566), palette.accent)
        assertEquals(Color(0xFF008844), palette.success)
        assertEquals(Color(0xFFFFAA00), palette.warning)
        assertEquals(Color(0xFFAA0000), palette.danger)
        assertEquals(Color(0xFFF8F9FA), palette.canvas)
    }

    @Test
    fun lumenPalettesMapBackToMaterialSemanticRoles() {
        val material = LumenColors.Dark.toMaterialColorScheme(isDark = true)

        assertEquals(LumenColors.Dark.brand, material.primary)
        assertEquals(LumenColors.Dark.brandSoft, material.primaryContainer)
        assertEquals(LumenColors.Dark.accent, material.secondary)
        assertEquals(LumenColors.Dark.canvas, material.background)
        assertEquals(LumenColors.Dark.surfaceMuted, material.surfaceVariant)
        assertEquals(LumenColors.Dark.surfaceStrong, material.surfaceContainerHigh)
        assertEquals(LumenColors.Dark.inkMuted, material.onSurfaceVariant)
        assertEquals(LumenColors.Dark.danger, material.error)
    }

    @Test
    fun materialNavigationColorsFollowEveryLumenPresetInBothSchemes() {
        for (preset in LumenThemePreset.entries) {
            for (isDark in listOf(false, true)) {
                val palette = preset.colors(isDark)
                val material = palette.toMaterialColorScheme(isDark)
                assertEquals(palette.surface, material.surfaceContainer)
                assertEquals(palette.surface, material.surfaceContainerLow)
                assertEquals(palette.canvas, material.surfaceContainerLowest)
                assertEquals(palette.surfaceStrong, material.surfaceContainerHighest)
                assertEquals(palette.brandSoft, material.secondaryContainer)
                assertEquals(palette.brand, material.onSecondaryContainer)
                assertEquals(palette.brand, material.surfaceTint)
                assertEquals(palette.inkMuted, material.onSurfaceVariant)
            }
        }
    }

    @Test
    fun materialMappingsKeepCanonicalSuccessAndWarningWithoutOverrides() {
        val palette = lightColorScheme().toLumenColorPalette(fallback = LumenColors.Dark)

        assertEquals(LumenColors.Dark.success, palette.success)
        assertEquals(LumenColors.Dark.warning, palette.warning)
    }

    @Test
    fun buttonMetricsPreserveNativeTouchTargets() {
        assertEquals(36.dp, LumenButtonMetrics.resolve(LumenControlSize.Sm).minHeight)
        assertEquals(44.dp, LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight)
        assertEquals(48.dp, LumenButtonMetrics.resolve(LumenControlSize.Lg).minHeight)
    }

    @Test
    fun disabledQuietButtonContainersStayTransparentAcrossThemes() {
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            val disabled = lumenDisabledButtonPalette(colors, LumenButtonIntent.Quiet)
            assertEquals(Color.Transparent, disabled.background)
            assertEquals(Color.Transparent, disabled.border)
            assertEquals(colors.inkMuted, disabled.foreground)
        }
    }

    @Test
    fun disabledFilledButtonsUseOpaqueNeutralColors() {
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            for (intent in LumenButtonIntent.entries.filter { it != LumenButtonIntent.Quiet }) {
                val disabled = lumenDisabledButtonPalette(colors, intent)
                assertEquals(LumenButtonPalette(colors.surfaceMuted, colors.line, colors.inkMuted), disabled)
                assertEquals(1f, disabled.background.alpha)
                assertEquals(1f, disabled.foreground.alpha)
            }
        }
    }

    @Test
    fun spinnersUseBrandByDefaultAndHonorNestedSemanticTints() {
        assertEquals(LumenColors.Light.brand, lumenSpinnerColor(LumenColors.Light, tint = null))
        assertEquals(LumenColors.Dark.brand, lumenSpinnerColor(LumenColors.Dark, tint = null))
        assertEquals(
            LumenColors.Light.onBrand,
            lumenSpinnerColor(LumenColors.Light, tint = LumenColors.Light.onBrand)
        )
        assertEquals(
            LumenColors.Dark.onDanger,
            lumenSpinnerColor(LumenColors.Dark, tint = LumenColors.Dark.onDanger)
        )
    }

    @Test
    fun iconMetricsStayConsistentAndAccessible() {
        assertEquals(LumenIconSize.Sm, LumenIconButtonMetrics.resolve(LumenControlSize.Sm).iconSize)
        assertEquals(44.dp, LumenIconButtonMetrics.resolve(LumenControlSize.Sm).touchTarget)
        assertEquals(44.dp, LumenIconButtonMetrics.resolve(LumenControlSize.Md).touchTarget)
        assertEquals(48.dp, LumenIconButtonMetrics.resolve(LumenControlSize.Lg).touchTarget)
    }

    @Test
    fun floatingActionButtonsUseMaterialMetricsAndSemanticIntents() {
        assertEquals(
            LumenFloatingActionButtonMetrics(40.dp, LumenIconSize.Md),
            LumenFloatingActionButtonMetrics.resolve(LumenFloatingActionButtonSize.Small)
        )
        assertEquals(
            LumenFloatingActionButtonMetrics(56.dp, LumenIconSize.Lg),
            LumenFloatingActionButtonMetrics.resolve(LumenFloatingActionButtonSize.Regular)
        )
        assertEquals(
            LumenFloatingActionButtonPalette(LumenColors.Light.brandSolid, LumenColors.Light.onBrand),
            lumenFloatingActionButtonPalette(LumenColors.Light, LumenFloatingActionButtonIntent.Brand)
        )
        assertEquals(
            LumenFloatingActionButtonPalette(LumenColors.Dark.danger, LumenColors.Dark.onDanger),
            lumenFloatingActionButtonPalette(LumenColors.Dark, LumenFloatingActionButtonIntent.Danger)
        )
    }

    @Test
    fun navigationDestinationsUseControlledSelection() {
        assertEquals(true, isLumenNavigationItemSelected("home", "home"))
        assertEquals(false, isLumenNavigationItemSelected("search", "home"))
    }

    @Test
    fun navigationSelectionSeparatesChangesFromReselection() {
        val changes = mutableListOf<String>()
        val reselectionEvents = mutableListOf<String>()

        dispatchLumenNavigationSelection("search", "home", changes::add, reselectionEvents::add)
        dispatchLumenNavigationSelection("home", "home", changes::add, reselectionEvents::add)

        assertEquals(listOf("search"), changes)
        assertEquals(listOf("home"), reselectionEvents)
    }

    @Test
    fun navigationBadgesCapVisibleCountsAndRetainAccessibleValues() {
        assertEquals(LumenNavigationBadge(text = "7", accessibilityLabel = "7 new items"), LumenNavigationBadge.count(7))
        assertEquals(
            LumenNavigationBadge(text = "99+", accessibilityLabel = "128 new items"),
            LumenNavigationBadge.count(128)
        )
        assertEquals(LumenNavigationBadge(), LumenNavigationBadge.dot())
    }

    @Test
    fun navigationBarScrollStateUsesThresholdAndDirectionChanges() {
        val state = LumenNavigationBarScrollState(initiallyVisible = true, thresholdPx = 16f)

        state.recordScrollDelta(-8f)
        assertEquals(true, state.isVisible)
        state.recordScrollDelta(-8f)
        assertEquals(false, state.isVisible)

        state.recordScrollDelta(8f)
        state.recordScrollDelta(-4f)
        state.recordScrollDelta(12f)
        assertEquals(false, state.isVisible)
        state.recordScrollDelta(4f)
        assertEquals(true, state.isVisible)
    }

    @Test
    fun navigationBarScrollStateSupportsExplicitVisibilityAndIgnoresInvalidDeltas() {
        val state = LumenNavigationBarScrollState(initiallyVisible = false, thresholdPx = 16f)

        state.recordScrollDelta(Float.NaN)
        assertEquals(false, state.isVisible)
        state.show()
        assertEquals(true, state.isVisible)
        state.hide()
        assertEquals(false, state.isVisible)
    }

    @Test
    fun floatingActionsCanHideOrFollowNavigationVisibility() {
        assertEquals(
            false,
            lumenFloatingActionButtonVisible(
                LumenFloatingActionButtonNavigationBehavior.HideWithNavigation,
                navigationVisible = false
            )
        )
        assertEquals(
            true,
            lumenFloatingActionButtonVisible(
                LumenFloatingActionButtonNavigationBehavior.AlwaysVisible,
                navigationVisible = false
            )
        )
        assertEquals(
            16.dp,
            lumenFloatingActionButtonOffset(
                LumenFloatingActionButtonNavigationBehavior.FollowNavigation,
                navigationVisible = false
            )
        )
    }

    @Test
    fun sharePayloadsRequireTextOrAContentUri() {
        assertEquals(false, LumenSharePayload().hasContent)
        assertEquals(false, LumenSharePayload(text = "   ").hasContent)
        assertEquals(true, LumenSharePayload(text = "Share this report").hasContent)
    }

    @Test
    fun progressValuesAreFiniteAndClamped() {
        assertEquals(LumenProgressValue(100f, 100f), LumenProgressValue.resolve(120f, 100f))
        assertEquals(LumenProgressValue(100f, 0f), LumenProgressValue.resolve(-10f, 0f))
        assertEquals(LumenProgressValue(100f, 0f), LumenProgressValue.resolve(Float.NaN, Float.NaN))
    }

    @Test
    fun avatarDimensionsMatchTheSharedContract() {
        assertEquals(32.dp, LumenAvatarSize.Sm.dimension)
        assertEquals(40.dp, LumenAvatarSize.Md.dimension)
        assertEquals(56.dp, LumenAvatarSize.Lg.dimension)
    }

    @Test
    fun roundedAvatarsUseABoundedThemeRadius() {
        assertEquals(20.dp, LumenAvatarSize.Md.cornerRadius(rounded = false, themeRadius = 12.dp))
        assertEquals(10.dp, LumenAvatarSize.Md.cornerRadius(rounded = true, themeRadius = 12.dp))
        assertEquals(8.dp, LumenAvatarSize.Sm.cornerRadius(rounded = true, themeRadius = 40.dp))
        assertEquals(0.dp, LumenAvatarSize.Lg.cornerRadius(rounded = true, themeRadius = (-4).dp))
        assertEquals(14.dp, LumenAvatarSize.Lg.cornerRadius(rounded = true, themeRadius = Float.NaN.dp))
    }

    @Test
    fun progressSegmentsAreBoundedAndDefaultToAPlainTrack() {
        assertEquals(1, LumenProgressSegments.count(1))
        assertEquals(1, LumenProgressSegments.count(0))
        assertEquals(1, LumenProgressSegments.count(Int.MIN_VALUE))
        assertEquals(24, LumenProgressSegments.count(Int.MAX_VALUE))
        assertEquals(5, LumenProgressSegments.count(5))
        assertEquals(0f, LumenProgressSegments.gap(200f, 1, 3f), 0f)
        assertEquals(3f, LumenProgressSegments.gap(200f, 5, 3f), 0f)
        // A narrow track shrinks the gap so cells stay at least as wide as it.
        assertEquals(1f, LumenProgressSegments.gap(47f, 24, 3f), 0f)
        assertEquals(1f, LumenProgressSegments.cellWidth(47f, 24, 3f), 0f)
        for (width in listOf(0f, -10f, Float.NaN, Float.POSITIVE_INFINITY)) {
            assertEquals(0f, LumenProgressSegments.gap(width, 4, 3f), 0f)
            assertEquals(0f, LumenProgressSegments.fillExtent(0.5f, width, 4, 3f), 0f)
        }
    }

    @Test
    fun segmentedProgressFillsCellsContinuously() {
        // Four 47.75 px cells with 3 px gaps on a 200 px track.
        assertEquals(47.75f, LumenProgressSegments.cellWidth(200f, 4, 3f), 0f)
        assertEquals(0f, LumenProgressSegments.fillExtent(0f, 200f, 4, 3f), 0f)
        assertEquals(200f, LumenProgressSegments.fillExtent(1f, 200f, 4, 3f), 0f)
        // A whole cell ends where the next cell starts, so no partial cell shows.
        assertEquals(50.75f, LumenProgressSegments.fillExtent(0.25f, 200f, 4, 3f), 0.0001f)
        // Half of the third cell.
        assertEquals(2 * 50.75f + 47.75f / 2, LumenProgressSegments.fillExtent(0.625f, 200f, 4, 3f), 0.0001f)
        assertEquals(0f, LumenProgressSegments.fillExtent(Float.NaN, 200f, 4, 3f), 0f)
        assertEquals(200f, LumenProgressSegments.fillExtent(2f, 200f, 4, 3f), 0f)
        // One segment matches the plain track.
        assertEquals(80f, LumenProgressSegments.fillExtent(0.4f, 200f, 1, 3f), 0.0001f)

        var previous = -1f
        for (step in 0..96) {
            val extent = LumenProgressSegments.fillExtent(step / 96f, 200f, 4, 3f)
            assertTrue(extent >= previous)
            previous = extent
        }
    }

    @Test
    fun graphicDimensionsMatchTheSharedContract() {
        assertEquals(160.dp, LumenGraphicSize.Sm.dimension)
        assertEquals(240.dp, LumenGraphicSize.Md.dimension)
        assertEquals(320.dp, LumenGraphicSize.Lg.dimension)
    }

    @Test
    fun backdropAndIllustrationMetricsMatchTheSharedContract() {
        assertEquals(0.4f, LumenBackdropIntensity.Subtle.opacity)
        assertEquals(0.68f, LumenBackdropIntensity.Medium.opacity)
        assertEquals(1f, LumenBackdropIntensity.Strong.opacity)
        assertEquals(96.dp, LumenIllustrationSize.Sm.dimension)
        assertEquals(128.dp, LumenIllustrationSize.Md.dimension)
        assertEquals(176.dp, LumenIllustrationSize.Lg.dimension)
        assertEquals(
            LumenColors.Light.success,
            lumenIllustrationColor(
                LumenColors.Light,
                LumenIllustrationTone.Auto,
                LumenIllustrationVariant.Success
            )
        )
    }

    @Test
    fun imagePresentationUsesSharedFitAndRadiusContracts() {
        assertEquals(listOf(LumenImageFit.Contain, LumenImageFit.Cover), LumenImageFit.entries)
        assertEquals(
            listOf(
                LumenImageRadius.Full,
                LumenImageRadius.Lg,
                LumenImageRadius.Md,
                LumenImageRadius.None,
                LumenImageRadius.Sm
            ),
            LumenImageRadius.entries
        )
        assertEquals(3.dp, LumenGraphics.StandardStrokeWidth)
        assertEquals(0.1f, LumenGraphics.WashOpacity)
    }

    @Test
    fun structuredComponentsUseSemanticToneColors() {
        assertEquals(LumenColors.Light.accent, lumenMetricColor(LumenColors.Light, LumenMetricTone.Accent))
        assertEquals(LumenColors.Dark.inkMuted, lumenMetricColor(LumenColors.Dark, LumenMetricTone.Neutral))
        assertEquals(
            LumenColors.Light.brand,
            lumenBannerPalette(LumenColors.Light, LumenBannerVariant.Default).accent
        )
        assertEquals(
            LumenColors.Dark.success,
            lumenBannerPalette(LumenColors.Dark, LumenBannerVariant.Success).accent
        )
    }

    @Test
    fun searchFieldOnlyClearsEditableQueries() {
        assertEquals(true, LumenSearchFieldState.resolve("lumen", true).showClearAction)
        assertEquals(false, LumenSearchFieldState.resolve("", true).showClearAction)
        assertEquals(false, LumenSearchFieldState.resolve("lumen", false).showClearAction)
    }

    @Test
    fun selectionAndSkeletonModelsUseSafeDefaults() {
        assertEquals(
            LumenSelectionOption(value = "balanced", label = "Balanced"),
            LumenSelectionOption(value = "balanced", label = "Balanced", enabled = true)
        )
        assertEquals(24.dp, resolveLumenSkeletonHeight(24.dp))
        assertEquals(16.dp, resolveLumenSkeletonHeight(0.dp))
        assertEquals(16.dp, resolveLumenSkeletonHeight(Float.NaN.dp))
    }

    @Test
    fun pickerAndAdditionalComponentModelsPreserveStableDefaults() {
        assertEquals(
            LumenPickerOption(value = "balanced", label = "Balanced"),
            LumenPickerOption(value = "balanced", label = "Balanced", enabled = true)
        )
        assertEquals(LumenProgressValue(100f, 72f), LumenProgressValue.resolve(72f, 100f))
    }

    @Test
    fun cardVariantsUseSemanticSurfaces() {
        assertEquals(
            LumenCardPalette(LumenColors.Light.surfaceMuted, Color.Transparent),
            lumenCardPalette(LumenColors.Light, LumenCardVariant.Muted)
        )
        assertEquals(
            lumenColorMix(LumenColors.Dark.warning, LumenColors.Dark.line, LumenColorMix.WarningToneBorder),
            lumenCardPalette(LumenColors.Dark, LumenCardVariant.Warning).border
        )
    }
}
