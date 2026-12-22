package com.santi020k.lumen

import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class UtilityModelsTest {
    // Motion intensity

    @Test fun motionIntensityFollowsTheNamedPresetWithOrWithoutBundledFonts() {
        assertEquals(LumenMotionIntensity.Standard, lumenPresetMotionIntensity(null))
        assertEquals(LumenMotionIntensity.Standard, lumenPresetMotionIntensity(LumenNamedThemes.Paper))
        assertEquals(LumenMotionIntensity.Expressive, lumenPresetMotionIntensity(LumenNamedThemes.Aura))
        assertEquals(LumenMotionIntensity.Expressive, lumenPresetMotionIntensity(LumenNamedThemes.Signal))
        val recolored = LumenNamedThemes.Aura.copy(
            light = LumenColors.Light, dark = LumenColors.Dark, brandGradient = null
        )
        assertEquals(LumenMotionIntensity.Expressive, lumenPresetMotionIntensity(recolored))
        val studio = LumenNamedThemes.Studio
        val font = androidx.compose.ui.text.font.FontFamily.SansSerif
        val bundled = studio.copy(typography = requireNotNull(studio.typography).copy(fontFamily = font))
        assertEquals(LumenMotionIntensity.Calm, lumenPresetMotionIntensity(studio))
        assertEquals(LumenMotionIntensity.Calm, lumenPresetMotionIntensity(bundled))
    }

    @Test fun motionIntensityScalesDurationsAndPicksSpringsAsTheWebModel() {
        assertEquals(listOf("Calm", "Standard", "Expressive"), LumenMotionIntensity.entries.map { it.name })
        assertEquals(LumenMotion.StandardDurationMillis, LumenMotionIntensity.Standard.millis(LumenMotionDuration.Standard))
        assertEquals(90, LumenMotionIntensity.Calm.millis(LumenMotionDuration.Fast))
        assertEquals(1200, LumenMotionIntensity.Expressive.millis(LumenMotionDuration.Scene))
        assertEquals(288, LumenMotionIntensity.Expressive.scaleMillis(240))
        assertEquals(LumenMotion.FastSpring, LumenMotionIntensity.Calm.moveSpring)
        assertEquals(LumenMotion.StandardSpring, LumenMotionIntensity.Standard.moveSpring)
        assertEquals(LumenMotion.BouncySpring, LumenMotionIntensity.Expressive.moveSpring)
        assertEquals(LumenMotion.FastSpring, LumenMotionIntensity.Standard.pressSpring)
        assertEquals(0f, LumenMotionIntensity.Calm.hoverLiftDp)
        assertTrue(LumenMotionIntensity.Expressive.pressScale < LumenMotionIntensity.Standard.pressScale)
    }

    // Animated number

    @Test fun animatedNumberFormatsFixedDecimalsWithHalfUpRoundingAndOptionalGrouping() {
        val grouped = lumenAnimatedNumberFormat(decimals = 2, grouping = true, locale = Locale.US)
        assertEquals("$1,234.57 USD", formatLumenAnimatedNumber(1234.567, grouped, "$", " USD"))
        assertEquals("0.00", formatLumenAnimatedNumber(0.0, grouped, "", ""))
        assertEquals("3", formatLumenAnimatedNumber(2.5, lumenAnimatedNumberFormat(0, true, Locale.US), "", ""))
        assertEquals("1234567", formatLumenAnimatedNumber(1_234_567.0, lumenAnimatedNumberFormat(0, false, Locale.US), "", ""))
        assertEquals("1.234,5", formatLumenAnimatedNumber(1234.5, lumenAnimatedNumberFormat(1, true, Locale.GERMANY), "", ""))
    }

    @Test fun animatedNumberClampsDecimalsAndPicksTheVariantDuration() {
        assertEquals(0, resolveLumenAnimatedNumberDecimals(-3))
        assertEquals(20, resolveLumenAnimatedNumberDecimals(99))
        assertEquals(4, resolveLumenAnimatedNumberDecimals(4))
        assertEquals(LumenMotionDuration.Slow, resolveLumenAnimatedNumberDuration(null, LumenAnimatedNumberVariant.Count))
        assertEquals(LumenMotionDuration.Scene, resolveLumenAnimatedNumberDuration(null, LumenAnimatedNumberVariant.Odometer))
        assertEquals(LumenMotionDuration.Fast, resolveLumenAnimatedNumberDuration(LumenMotionDuration.Fast, LumenAnimatedNumberVariant.Odometer))
        assertEquals(listOf(120, 160, 300, 700, 1000), LumenMotionDuration.entries.map { it.millis })
    }

    @Test fun countEasingIsEaseOutCubic() {
        assertEquals(0f, LumenCountEasing.transform(0f), 0.0001f)
        assertEquals(0.875f, LumenCountEasing.transform(0.5f), 0.0001f)
        assertEquals(1f, LumenCountEasing.transform(1f), 0.0001f)
    }

    @Test fun odometerSplitsAsciiDigitsIntoIndexedReelsAndKeepsEverythingElseAsText() {
        assertEquals(
            listOf(
                LumenOdometerPart.Text("$"),
                LumenOdometerPart.Digit(1, 0),
                LumenOdometerPart.Text(","),
                LumenOdometerPart.Digit(2, 1),
                LumenOdometerPart.Digit(3, 2),
                LumenOdometerPart.Digit(4, 3),
                LumenOdometerPart.Text(" ms")
            ),
            splitLumenOdometer("$1,234 ms")
        )
        assertEquals(listOf(LumenOdometerPart.Text("١٢٣")), splitLumenOdometer("١٢٣"))
        assertEquals(emptyList<LumenOdometerPart>(), splitLumenOdometer(""))
        assertEquals(10, lumenOdometerRestRow(0))
        assertEquals(19, lumenOdometerRestRow(9))
    }

    @Test fun odometerCapsReelsAtTwentyFourAndHandlesAdversarialLengthLinearly() {
        val parts = splitLumenOdometer("9".repeat(30))
        assertEquals(LumenOdometerMaxReels, parts.count { it is LumenOdometerPart.Digit })
        assertEquals(LumenOdometerPart.Text("999999"), parts.last())

        val long = "1,".repeat(200_000)
        val started = System.nanoTime()
        val split = splitLumenOdometer(long)
        val elapsedMillis = (System.nanoTime() - started) / 1_000_000
        assertEquals(LumenOdometerMaxReels, split.count { it is LumenOdometerPart.Digit })
        assertEquals(long.length, split.sumOf { part ->
            when (part) {
                is LumenOdometerPart.Digit -> 1
                is LumenOdometerPart.Text -> part.value.length
            }
        })
        assertTrue("split took $elapsedMillis ms", elapsedMillis < 2_000)
    }

    // Language toggle

    @Test fun localesTrimDropBlanksAndRepeatsAndFallBackToTheDefaults() {
        assertEquals(
            listOf(LumenLocaleOption("English", "en"), LumenLocaleOption("Français", "fr")),
            normalizeLumenLocales(
                listOf(
                    LumenLocaleOption(" English ", " en "),
                    LumenLocaleOption("English again", "en"),
                    LumenLocaleOption("", "de"),
                    LumenLocaleOption("Blank", " "),
                    LumenLocaleOption("Français", "fr")
                )
            )
        )
        assertEquals(LumenDefaultLocales, normalizeLumenLocales(emptyList()))
        assertEquals(LumenDefaultLocales, normalizeLumenLocales(listOf(LumenLocaleOption(" ", " "))))
    }

    @Test fun localePairWrapsAndTreatsAnUnknownValueAsTheFirstLocale() {
        val locales = listOf(LumenLocaleOption("English", "en"), LumenLocaleOption("Español", "es"), LumenLocaleOption("Deutsch", "de"))
        assertEquals(locales[1] to locales[2], getLumenLocalePair(locales, "es"))
        assertEquals(locales[2] to locales[0], getLumenLocalePair(locales, "de"))
        assertEquals(locales[0] to locales[1], getLumenLocalePair(locales, "pt"))
        assertEquals(locales[0] to locales[1], getLumenLocalePair(locales, null))
        val single = listOf(LumenLocaleOption("English", "en"))
        assertEquals(single[0] to single[0], getLumenLocalePair(single, "en"))
    }

    @Test fun languageLabelFillsTokensOnceWithoutExpandingLabelText() {
        val english = LumenLocaleOption("English", "en")
        val spanish = LumenLocaleOption("Español", "es")
        assertEquals("Change language from English to Español", lumenLanguageToggleName(LumenLanguageLabelTemplate, english, spanish).text)
        val tricky = LumenLocaleOption("{next}", "xx")
        assertEquals("From {next} to English", lumenLanguageToggleName("From {current} to {next}", tricky, english).text)
        assertEquals("No tokens {nex", lumenLanguageToggleName("No tokens {nex", english, spanish).text)
        val long = "{current}".repeat(50_000)
        assertEquals("English".length * 50_000, lumenLanguageToggleName(long, english, spanish).text.length)
    }

    @Test fun languageNameTagsEachFilledLabelWithItsLocale() {
        val name = lumenLanguageToggleName(LumenLanguageLabelTemplate, LumenLocaleOption("English", "en"), LumenLocaleOption("Español", "es"))
        val spans = name.spanStyles.map { Triple(name.text.substring(it.start, it.end), it.item.localeList?.first()?.toLanguageTag(), it.start) }
        assertEquals(listOf(Triple("English", "en", 21), Triple("Español", "es", 32)), spans)
    }

    @Test fun languageLabelLeavesAnInvalidOrBlankTagUntagged() {
        assertEquals(listOf("pt-BR"), lumenLanguageLabel(LumenLocaleOption("Português", "pt-BR")).spanStyles.map { it.item.localeList?.first()?.toLanguageTag() })
        for (tag in listOf("", " ", "!!", "en_US", "-")) {
            val label = lumenLanguageLabel(LumenLocaleOption("Label", tag))
            assertEquals("Label", label.text)
            assertTrue("$tag must stay untagged", label.spanStyles.isEmpty())
        }
    }

    // Secret value

    @Test fun secretMaskIgnoresTheValueLengthClampsAndLetsANonBlankMaskWin() {
        assertEquals("••••••••", createLumenSecretValueMask(null, LumenSecretValueDefaultMaskLength))
        assertEquals("••••", createLumenSecretValueMask(null, 4))
        assertEquals("•".repeat(64), createLumenSecretValueMask(null, 500))
        assertEquals("••••••••", createLumenSecretValueMask(null, 0))
        assertEquals("•••", createLumenSecretValueMask("   ", 3))
        assertEquals("sk-••••", createLumenSecretValueMask("sk-••••", 3))
    }

    @Test fun secretAutoHideNeedsAPositiveDelay() {
        assertNull(resolveLumenSecretValueAutoHide(0L))
        assertNull(resolveLumenSecretValueAutoHide(-5L))
        assertEquals(30_000L, resolveLumenSecretValueAutoHide(30_000L))
    }

    @Test fun secretLabelsFallBackPerFieldAndNameTheActions() {
        val defaults = LumenSecretValueLabels()
        assertEquals("Copy", defaults.copy)
        assertEquals("Copied", defaults.copied)
        assertEquals("Could not copy", defaults.copyError)
        assertEquals("Could not load the value.", defaults.error)
        assertEquals("Value hidden", defaults.hidden)
        assertEquals("Hide", defaults.hide)
        assertEquals("Loading value", defaults.loading)
        assertEquals("Try again", defaults.retry)
        assertEquals("Show", defaults.show)

        val resolved = resolveLumenSecretValueLabels(LumenSecretValueLabels(copy = " ", show = "Reveal"))
        assertEquals("Copy", resolved.copy)
        assertEquals("Reveal", resolved.show)
        assertEquals("Copy API key", getLumenSecretValueCopyLabel(resolved, "API key"))
        assertEquals("Reveal API key", lumenSecretValueToggleLabel(resolved, "API key", expanded = false))
        assertEquals("Hide API key", lumenSecretValueToggleLabel(resolved, "API key", expanded = true))
    }

    // Change summary

    @Test fun changeSummaryRowReadsAsOneSentence() {
        val item = LumenChangeSummaryItem(id = "plan", label = "Plan", before = "Starter", after = "Team", changed = true)
        assertEquals(
            "Plan, Changed, Before Starter, After Team",
            lumenChangeSummaryRowDescription(item, "Changed", "Unchanged", "Before", "After")
        )
        assertEquals(
            "Seats, Unchanged, Before 5, After 5",
            lumenChangeSummaryRowDescription(item.copy(label = "Seats", before = "5", after = "5", changed = false), "Changed", "Unchanged", "Before", "After")
        )
    }

    // Toast viewport

    @Test fun toastDefaultsResolveTitleDurationAndAnnouncement() {
        assertEquals("Notification", resolveLumenToastTitle("  "))
        assertEquals("Saved", resolveLumenToastTitle(" Saved "))
        assertNull(resolveLumenToastDuration(0L))
        assertNull(resolveLumenToastDuration(-1L))
        assertEquals(5_000L, resolveLumenToastDuration(LumenToastDefaultDurationMillis))
        assertEquals(LumenToastAnnouncement.Assertive, lumenToastDefaultAnnouncement(LumenBannerVariant.Destructive))
        assertEquals(LumenToastAnnouncement.Polite, lumenToastDefaultAnnouncement(LumenBannerVariant.Success))
    }

    @Test fun toastAnnouncementsReadTitleThenDescriptionAndAlwaysChange() {
        assertEquals("Notification", lumenToastAnnouncement(" ", null))
        assertEquals("Saved", lumenToastAnnouncement("Saved", "  "))
        assertEquals("Saved\nAll files synced", lumenToastAnnouncement("Saved", " All files synced "))

        assertEquals("Saved", lumenToastAnnouncerText("", "Saved", merge = false))
        val repeated = lumenToastAnnouncerText("Saved", "Saved", merge = false)
        assertTrue("a repeated message must change the live region", repeated != "Saved" && repeated.trim() == "Saved")
        assertEquals("Saved", lumenToastAnnouncerText(repeated, "Saved", merge = false))
        assertEquals("Saved\nUploaded", lumenToastAnnouncerText("Saved", "Uploaded", merge = true))
        assertEquals("Uploaded", lumenToastAnnouncerText(" ", "Uploaded", merge = true))
    }

    @Test fun toastOverflowClosesTheOldestAndAlwaysKeepsOne() {
        assertEquals(emptyList<String>(), lumenToastOverflow(listOf("a", "b", "c"), 3))
        assertEquals(listOf("a", "b"), lumenToastOverflow(listOf("a", "b", "c", "d", "e"), 3))
        assertEquals(listOf("a", "b"), lumenToastOverflow(listOf("a", "b", "c"), 0))
    }

    @Test fun toastStateShowsUpdatesAndDismissesById() {
        val state = LumenToastViewportState()
        val first = state.show("Saved")
        val second = state.show("Upload failed", variant = LumenBannerVariant.Destructive, durationMillis = 0L)
        assertEquals(listOf(first, second), state.openIds)
        assertEquals(LumenToastAnnouncement.Assertive, state.entries[1].announce)
        assertEquals(LumenToastAnnouncement.Polite, state.entries[0].announce)

        assertTrue(state.update(first, description = "All files synced"))
        assertEquals("Saved", state.entries[0].title)
        assertEquals("All files synced", state.entries[0].description)
        assertEquals(1, state.entries[0].version)
        assertFalse(state.update("missing", title = "Nope"))

        state.dismiss(first)
        assertEquals(listOf(second), state.openIds)
        state.dismiss("missing")
        state.remove(second)
        assertEquals("an open toast is never removed", 2, state.entries.size)
        state.remove(first)
        assertEquals(listOf(second), state.entries.map { it.id })

        state.dismissAll()
        assertEquals(emptyList<String>(), state.openIds)
    }

    @Test fun reshowingAnExistingIdUpdatesAndReopensItAsTheNewest() {
        val state = LumenToastViewportState()
        state.show("Syncing", id = "sync", durationMillis = 0L)
        state.show("Other")
        state.dismiss("sync")
        assertEquals("sync", state.show("Synced", id = "sync", variant = LumenBannerVariant.Success))
        assertEquals(2, state.entries.size)
        assertEquals("sync", state.entries.last().id)
        assertEquals("Synced", state.entries.last().title)
        assertEquals(LumenToastDefaultDurationMillis, state.entries.last().durationMillis)
        assertTrue(state.entries.last().open)
        assertTrue(state.show("Fresh").startsWith("lumen-toast-"))
    }

    @Test fun reshowingAnOpenIdMovesItToTheNewestButAnUpdateKeepsItsPlace() {
        val state = LumenToastViewportState()
        state.show("First", id = "first")
        state.show("Second", id = "second")
        state.show("Third", id = "third")
        state.update("first", title = "First, updated")
        assertEquals(listOf("first", "second", "third"), state.openIds)
        assertEquals("first", state.show("First again", id = "first"))
        assertEquals(listOf("second", "third", "first"), state.openIds)
        assertEquals("First again", state.entries.last().title)

        state.dismiss("second")
        state.update("second", title = "Second, reopened")
        assertEquals("a closing toast reopens as the newest", listOf("third", "first", "second"), state.openIds)
    }

    @Test fun anUpdateToDestructiveTurnsAssertiveUnlessTheHostChoseTheAnnouncement() {
        val state = LumenToastViewportState()
        val derived = state.show("Uploading")
        val chosen = state.show("Syncing", announce = LumenToastAnnouncement.Off)
        state.update(derived, variant = LumenBannerVariant.Destructive)
        state.update(chosen, variant = LumenBannerVariant.Destructive)
        assertEquals(LumenToastAnnouncement.Assertive, state.entries[0].announce)
        assertEquals(LumenToastAnnouncement.Off, state.entries[1].announce)

        state.update(chosen, announce = LumenToastAnnouncement.Polite, variant = LumenBannerVariant.Success)
        assertEquals(LumenToastAnnouncement.Polite, state.entries[1].announce)
        state.show("Synced", id = chosen, variant = LumenBannerVariant.Destructive)
        assertEquals("re-showing without an announcement derives it again", LumenToastAnnouncement.Assertive, state.entries[1].announce)
    }

    @Test fun generatedIdsSkipIdsTheHostAlreadyUses() {
        val state = LumenToastViewportState()
        state.show("Host one", id = "lumen-toast-1")
        state.show("Host two", id = "lumen-toast-2")
        val generated = state.show("Generated")
        assertEquals("lumen-toast-3", generated)
        assertEquals(3, state.entries.map { it.id }.toSet().size)
    }

    // List box

    @Test fun listBoxKeepsTheFirstRepeatedValueAndGroupsConsecutiveSections() {
        val options = listOf(
            LumenListBoxOption("Inbox", section = "Mail"),
            LumenListBoxOption("Sent", section = "Mail"),
            LumenListBoxOption("Inbox copy", value = "Inbox", section = "Mail"),
            LumenListBoxOption("Calendar"),
            LumenListBoxOption("Drafts", section = "Mail")
        )
        val normalized = normalizeLumenListBoxOptions(options)
        assertEquals(listOf("Inbox", "Sent", "Calendar", "Drafts"), normalized.map { it.label })
        assertEquals(
            listOf(LumenListBoxGroup("Mail", listOf(0, 1)), LumenListBoxGroup(null, listOf(2)), LumenListBoxGroup("Mail", listOf(3))),
            groupLumenListBoxOptions(normalized)
        )
        assertEquals(emptyList<LumenListBoxGroup>(), groupLumenListBoxOptions(emptyList()))
    }

    @Test fun listBoxSingleSelectionCannotClearAndMultipleToggles() {
        assertEquals(listOf("b"), lumenListBoxSelection(listOf("a"), "b", multiple = false))
        assertEquals(listOf("a"), lumenListBoxSelection(listOf("a"), "a", multiple = false))
        assertEquals(listOf("a", "b"), lumenListBoxSelection(listOf("a"), "b", multiple = true))
        assertEquals(listOf("b"), lumenListBoxSelection(listOf("a", "b"), "a", multiple = true))
    }

    @Test fun listBoxKeyboardHighlightWrapsAndSkipsDisabledOptions() {
        val options = listOf(
            LumenListBoxOption("Alpha", disabled = true),
            LumenListBoxOption("Beta"),
            LumenListBoxOption("Gamma", disabled = true),
            LumenListBoxOption("Delta")
        )
        assertEquals(1, resolveLumenListBoxActive(options, emptyList()))
        assertEquals(3, resolveLumenListBoxActive(options, listOf("Delta")))
        assertEquals(1, resolveLumenListBoxActive(options, listOf("Alpha")))
        assertEquals(3, moveLumenListBoxActive(options, 1, 1))
        assertEquals(1, moveLumenListBoxActive(options, 3, 1))
        assertEquals(3, moveLumenListBoxActive(options, 1, -1))
        assertEquals(1, moveLumenListBoxActive(options, -1, 1))
        assertEquals(3, moveLumenListBoxActive(options, -1, -1))
        assertEquals(1, lumenListBoxEdge(options, first = true))
        assertEquals(3, lumenListBoxEdge(options, first = false))
        val allDisabled = listOf(LumenListBoxOption("A", disabled = true))
        assertEquals(-1, moveLumenListBoxActive(allDisabled, 0, 1))
        assertEquals(-1, resolveLumenListBoxActive(allDisabled, emptyList()))
        assertEquals(-1, moveLumenListBoxActive(emptyList(), -1, 1))
    }

    @Test fun listBoxTypeaheadCyclesMatchesAndExtendsQueries() {
        val options = listOf(
            LumenListBoxOption("Banana"),
            LumenListBoxOption("Blueberry"),
            LumenListBoxOption("Cherry"),
            LumenListBoxOption("Blackberry", disabled = true),
            LumenListBoxOption("Bilberry")
        )
        assertEquals(0, findLumenListBoxTypeahead(options, "b", -1, Locale.US))
        assertEquals(1, findLumenListBoxTypeahead(options, "b", 0, Locale.US))
        assertEquals(4, findLumenListBoxTypeahead(options, "b", 1, Locale.US))
        assertEquals(0, findLumenListBoxTypeahead(options, "b", 4, Locale.US))
        assertEquals(1, findLumenListBoxTypeahead(options, "bl", 1, Locale.US))
        assertEquals(-1, findLumenListBoxTypeahead(options, "bla", 0, Locale.US))
        assertEquals(2, findLumenListBoxTypeahead(options, "CH", 0, Locale.US))
        assertEquals(-1, findLumenListBoxTypeahead(options, "", 0, Locale.US))
        assertEquals(-1, findLumenListBoxTypeahead(emptyList(), "b", 0, Locale.US))
    }
}
