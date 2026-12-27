package com.santi020k.lumen

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.clickable
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.google.i18n.phonenumbers.NumberParseException
import com.google.i18n.phonenumbers.PhoneNumberUtil
import java.util.Locale

private const val REGIONAL_INDICATOR_A = 0x1F1E6

/** Localized metadata for one ISO region in the phone-country picker. */
@Immutable
data class LumenPhoneCountry(
    val regionCode: String,
    val callingCode: String,
    val displayName: String
) {
    init {
        require(regionCode.length == 2 && regionCode.all { it in 'A'..'Z' }) {
            "regionCode must be an uppercase ISO 3166-1 alpha-2 code."
        }
        val hasValidCallingCode = callingCode.length >= 2 &&
            callingCode.first() == '+' &&
            callingCode.drop(1).all(Char::isDigit)
        require(hasValidCallingCode) {
            "callingCode must start with + and contain only digits after it."
        }
        require(displayName.isNotBlank()) { "displayName must not be blank." }
    }

    val flag: String
        get() = regionCode.uppercase(Locale.ROOT).map { character ->
            String(Character.toChars(REGIONAL_INDICATOR_A + (character - 'A')))
        }.joinToString("")

    val pickerLabel: String
        get() = "$flag $displayName ($callingCode)"
}

/** Controlled phone input state. [e164] is present only when [isValid] is true. */
@Immutable
data class LumenPhoneNumber(
    val country: LumenPhoneCountry,
    val nationalNumber: String,
    val e164: String?,
    val isValid: Boolean
) {
    companion object {
        fun empty(country: LumenPhoneCountry): LumenPhoneNumber = LumenPhoneNumber(
            country = country,
            nationalNumber = "",
            e164 = null,
            isValid = false
        )
    }
}

/** Generates phone countries from the libphonenumber metadata bundled with Lumen Compose. */
object LumenPhoneCountries {
    fun all(locale: Locale = Locale.getDefault()): List<LumenPhoneCountry> =
        PhoneNumberUtil.getInstance().supportedRegions
            .mapNotNull { regionCode -> forRegion(regionCode, locale) }
            .sortedWith(compareBy(String.CASE_INSENSITIVE_ORDER) { it.displayName })

    fun forRegion(
        regionCode: String,
        locale: Locale = Locale.getDefault()
    ): LumenPhoneCountry? {
        val normalizedRegion = regionCode.uppercase(Locale.ROOT)
        val phoneNumberUtil = PhoneNumberUtil.getInstance()
        if (normalizedRegion !in phoneNumberUtil.supportedRegions) return null

        val regionLocale = Locale.Builder().setRegion(normalizedRegion).build()
        val displayName = regionLocale.getDisplayCountry(locale).ifBlank { normalizedRegion }
        return LumenPhoneCountry(
            regionCode = normalizedRegion,
            callingCode = "+${phoneNumberUtil.getCountryCodeForRegion(normalizedRegion)}",
            displayName = displayName
        )
    }
}

/** Formats and validates [input] for [country], returning E.164 only when valid. */
fun resolveLumenPhoneNumber(
    country: LumenPhoneCountry,
    input: String,
    locale: Locale = Locale.getDefault()
): LumenPhoneNumber {
    val phoneNumberUtil = PhoneNumberUtil.getInstance()
    val formattedInput = formatLumenPhoneInput(country, input, phoneNumberUtil)
    if (formattedInput.isBlank()) return LumenPhoneNumber.empty(country)

    return try {
        val parsed = phoneNumberUtil.parse(formattedInput, country.regionCode)
        val parsedRegion = phoneNumberUtil.getRegionCodeForNumber(parsed)
        val isInternational = formattedInput.startsWith('+')
        val resolvedCountry = if (isInternational && parsedRegion != null) {
            LumenPhoneCountries.forRegion(parsedRegion, locale) ?: country
        } else {
            country
        }
        // Without a plus sign the number stays in the selected country, so an international
        // dialing prefix such as 00 can't produce another country's E.164.
        val isValid = phoneNumberUtil.isValidNumber(parsed) && (
            isInternational ||
                parsed.countryCode == phoneNumberUtil.getCountryCodeForRegion(country.regionCode)
            )
        LumenPhoneNumber(
            country = resolvedCountry,
            nationalNumber = if (formattedInput.startsWith('+') && isValid) {
                phoneNumberUtil.format(parsed, PhoneNumberUtil.PhoneNumberFormat.NATIONAL)
            } else {
                formattedInput
            },
            e164 = if (isValid) {
                phoneNumberUtil.format(parsed, PhoneNumberUtil.PhoneNumberFormat.E164)
            } else {
                null
            },
            isValid = isValid
        )
    } catch (_: NumberParseException) {
        LumenPhoneNumber(country, formattedInput, e164 = null, isValid = false)
    }
}

internal fun resolveLumenPhoneInputValue(
    countries: List<LumenPhoneCountry>,
    country: LumenPhoneCountry,
    input: String,
    locale: Locale = Locale.getDefault()
): LumenPhoneNumber {
    val resolved = resolveLumenPhoneNumber(country, input, locale)
    val allowedRegionCodes = countries.mapTo(mutableSetOf(), LumenPhoneCountry::regionCode)
    if (!normalizeLumenPhoneInput(input).startsWith('+') || resolved.country.regionCode in allowedRegionCodes) {
        return resolved
    }

    // A disallowed international paste must not silently become a different local contact.
    return LumenPhoneNumber(country, resolved.nationalNumber, e164 = null, isValid = false)
}

internal fun constrainLumenPhoneInputValue(
    countries: List<LumenPhoneCountry>,
    value: LumenPhoneNumber,
    locale: Locale = Locale.getDefault()
): LumenPhoneNumber {
    val country = countries.firstOrNull { it.regionCode == value.country.regionCode }
        ?: countries.firstOrNull()
        ?: return value
    if (country.regionCode == value.country.regionCode) return value

    return resolveLumenPhoneNumber(country, value.nationalNumber, locale)
}

private fun formatLumenPhoneInput(
    country: LumenPhoneCountry,
    input: String,
    phoneNumberUtil: PhoneNumberUtil
): String {
    val normalized = normalizeLumenPhoneInput(input)
    // Avoid feeding an unbounded paste to the incremental formatter one prefix at a time.
    if (normalized.isBlank() || normalized == "+" || normalized.length > 32) return normalized

    val formatter = phoneNumberUtil.getAsYouTypeFormatter(country.regionCode)
    return normalized.fold("") { _, character -> formatter.inputDigit(character) }
}

/**
 * One linear scan that keeps Unicode decimal digits as ASCII and a plus or fullwidth plus before
 * the first digit. A letter, `#`, `;` or `,` after a digit ends the number, so
 * `tel:+1-212-555-0123;ext=45` and `+57 601 555 0123 ext. 9` never put extension digits in E.164.
 */
internal fun normalizeLumenPhoneInput(input: String): String = buildString {
    var index = 0
    var sawDigit = false
    while (index < input.length) {
        val codePoint = input.codePointAt(index)
        index += Character.charCount(codePoint)
        val digit = Character.digit(codePoint, 10)
        if (digit >= 0) {
            append('0' + digit)
            sawDigit = true
        } else if ((codePoint == '+'.code || codePoint == FULLWIDTH_PLUS) && isEmpty()) {
            append('+')
        } else if (sawDigit && (Character.isLetter(codePoint) || codePoint in EXTENSION_MARKS)) {
            break
        }
    }
}

private const val FULLWIDTH_PLUS = 0xFF0B
private val EXTENSION_MARKS = setOf('#'.code, ';'.code, ','.code)

/** Bundled artwork for a country; unsupported codes remain visible as text. */
@Composable
fun LumenCountryFlag(regionCode: String, modifier: Modifier = Modifier, contentDescription: String? = regionCode) {
    val resource = lumenPhoneFlagResources[regionCode.uppercase(Locale.ROOT)]
    if (resource != null) {
        Image(painterResource(resource), contentDescription, modifier.size(width = 24.dp, height = 18.dp).clip(RoundedCornerShape(2.dp)))
    } else {
        Text(regionCode.uppercase(Locale.ROOT).take(2), modifier = modifier.clearAndSetSemantics {
            if (contentDescription != null) this.contentDescription = contentDescription
        })
    }
}

@Composable
fun LumenPhoneNumberView(value: LumenPhoneNumber, modifier: Modifier = Modifier) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenCountryFlag(value.country.regionCode, contentDescription = null)
        Text(if (value.isValid) value.e164 ?: value.nationalNumber else value.nationalNumber)
    }
}

/** The flag, calling code and chevron that open the country picker. */
@Composable
private fun LumenPhoneCountryTrigger(
    country: LumenPhoneCountry,
    description: String,
    enabled: Boolean,
    minHeight: Dp,
    horizontalPadding: Dp,
    onClick: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val hovered by interaction.collectIsHoveredAsState()

    Row(
        modifier = Modifier
            .hoverable(interaction, enabled = enabled)
            .background(if (hovered && enabled) colors.surfaceMuted else androidx.compose.ui.graphics.Color.Transparent)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .heightIn(min = minHeight)
            .padding(horizontal = horizontalPadding)
            .semantics { contentDescription = description },
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenCountryFlag(country.regionCode, contentDescription = null)
        Text(country.callingCode)
        Icon(
            painter = lumenIconPainter(LumenPhoneIcons.ChevronDown),
            contentDescription = null,
            modifier = Modifier.size(12.dp),
            tint = colors.inkMuted
        )
    }
}

/**
 * Presents a controlled phone editor with a searchable country sheet and metadata-backed
 * formatting and validation.
 */
@Composable
fun LumenPhoneInput(
    value: LumenPhoneNumber,
    onValueChange: (LumenPhoneNumber) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    countries: List<LumenPhoneCountry>? = null,
    locale: Locale = LocalLocale.current.platformLocale,
    description: String? = null,
    errorMessage: String? = null,
    showValidationError: Boolean = true,
    invalidNumberMessage: String = stringResource(R.string.lumen_phone_invalid),
    numberLabel: String = stringResource(R.string.lumen_phone_number),
    countrySelectorLabel: String = stringResource(R.string.lumen_phone_country_code),
    countryPickerTitle: String = stringResource(R.string.lumen_phone_select),
    countrySearchLabel: String = stringResource(R.string.lumen_phone_search),
    required: Boolean = false,
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    var numberFocused by remember { mutableStateOf(false) }
    var pickerVisible by rememberSaveable { mutableStateOf(false) }
    var countryQuery by rememberSaveable { mutableStateOf("") }
    val availableCountries = countries ?: remember(locale) { LumenPhoneCountries.all(locale) }
    val pickerEnabled = enabled && !readOnly && availableCountries.isNotEmpty()
    val displayValue = remember(availableCountries, locale, value) {
        constrainLumenPhoneInputValue(availableCountries, value, locale)
    }
    val effectiveError = errorMessage ?: invalidNumberMessage.takeIf {
        showValidationError &&
        displayValue.nationalNumber.isNotBlank() && !displayValue.isValid
    }
    val filteredCountries = remember(availableCountries, countryQuery) {
        val query = countryQuery.trim()
        if (query.isBlank()) {
            availableCountries
        } else {
            availableCountries.filter { country ->
                country.displayName.contains(query, ignoreCase = true) ||
                    country.regionCode.contains(query, ignoreCase = true) ||
                    country.callingCode.contains(query)
            }
        }
    }

    LaunchedEffect(pickerEnabled) {
        if (!pickerEnabled) {
            pickerVisible = false
            countryQuery = ""
        }
    }

    val onNumberChange: (String) -> Unit = { input ->
        onValueChange(
            resolveLumenPhoneInputValue(
                availableCountries,
                displayValue.country,
                input,
                locale
            )
        )
    }
    val countryDescription = "$countrySelectorLabel, ${displayValue.country.displayName}, ${displayValue.country.callingCode}"

    LumenFieldGroup(
        label = label,
        modifier = modifier,
        description = description,
        errorMessage = effectiveError,
        required = required
    ) {
        if (lumenUsesFormLook()) {
            // The input group follows the field look and holds the label inside its frame.
            LumenInputGroup(
                value = displayValue.nationalNumber,
                onValueChange = onNumberChange,
                label = numberLabel,
                modifier = Modifier.fillMaxWidth(),
                leading = {
                    LumenPhoneCountryTrigger(
                        country = displayValue.country,
                        description = countryDescription,
                        enabled = pickerEnabled,
                        minHeight = 24.dp,
                        horizontalPadding = 0.dp,
                        onClick = { pickerVisible = true }
                    )
                },
                invalid = effectiveError != null,
                invalidLabel = effectiveError ?: invalidNumberMessage,
                readOnly = readOnly,
                enabled = enabled,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
            )
        } else Row(
            modifier = Modifier.fillMaxWidth()
                .alpha(if (enabled) 1f else 0.55f)
                .clip(RoundedCornerShape(LumenRadius.Sm))
                .background(if (readOnly) colors.surfaceMuted else colors.surface)
                .border(1.dp, if (effectiveError != null) colors.danger else if (numberFocused) colors.brand else colors.line, RoundedCornerShape(LumenRadius.Sm)),
            horizontalArrangement = Arrangement.spacedBy(0.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            LumenPhoneCountryTrigger(
                country = displayValue.country,
                description = countryDescription,
                enabled = pickerEnabled,
                minHeight = 56.dp,
                horizontalPadding = LumenSpacing.Md,
                onClick = { pickerVisible = true }
            )
            Box(Modifier.width(1.dp).heightIn(min = 56.dp).background(colors.line))
            OutlinedTextField(
                value = displayValue.nationalNumber,
                onValueChange = onNumberChange,
                modifier = Modifier
                    .weight(1f)
                    .onFocusChanged { numberFocused = it.isFocused }
                    .semantics {
                        if (effectiveError != null) error(effectiveError)
                    },
                enabled = enabled,
                readOnly = readOnly,
                isError = effectiveError != null,
                singleLine = true,
                label = { Text(numberLabel) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                shape = RoundedCornerShape(LumenRadius.Sm),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = colors.surface,
                    unfocusedContainerColor = colors.surface,
                    disabledContainerColor = colors.surface,
                    focusedTextColor = colors.ink,
                    unfocusedTextColor = colors.ink,
                    focusedBorderColor = androidx.compose.ui.graphics.Color.Transparent,
                    unfocusedBorderColor = androidx.compose.ui.graphics.Color.Transparent,
                    disabledBorderColor = androidx.compose.ui.graphics.Color.Transparent,
                    errorBorderColor = androidx.compose.ui.graphics.Color.Transparent,
                    cursorColor = colors.brand
                )
            )
        }
    }

    LumenSheet(
        visible = pickerVisible && pickerEnabled,
        onDismiss = {
            pickerVisible = false
            countryQuery = ""
        },
        title = countryPickerTitle
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenSearchField(
                value = countryQuery,
                onValueChange = { countryQuery = it },
                prompt = countrySearchLabel,
                enabled = pickerEnabled
            )
            LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 440.dp)) {
                items(filteredCountries, key = LumenPhoneCountry::regionCode) { country ->
                    val isSelected = country.regionCode == displayValue.country.regionCode
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable(
                                enabled = pickerEnabled,
                                role = Role.RadioButton,
                                onClick = {
                                    onValueChange(
                                        resolveLumenPhoneNumber(
                                            country,
                                            displayValue.nationalNumber,
                                            locale
                                        )
                                    )
                                    pickerVisible = false
                                    countryQuery = ""
                                }
                            )
                            .heightIn(min = 48.dp)
                            .padding(horizontal = LumenSpacing.Sm)
                            .semantics { selected = isSelected },
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                            LumenCountryFlag(country.regionCode, contentDescription = null)
                            Text("${country.displayName} (${country.callingCode})", style = MaterialTheme.typography.bodyLarge)
                        }
                        if (isSelected) {
                            LumenIcon(
                                name = LumenPhoneIcons.Check,
                                contentDescription = null,
                                tint = colors.brand
                            )
                        }
                    }
                }
            }
        }
    }
}
