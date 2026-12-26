package com.santi020k.lumen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

internal fun validateLumenMultiSelectOptions(options: List<LumenSelectionOption>) {
    require(options.all { it.value.isNotBlank() && it.label.isNotBlank() }) { "Options need non-empty values and labels." }
    require(options.map { it.value }.toSet().size == options.size) { "Option values must be unique." }
}

internal fun toggleLumenMultiSelection(values: Set<String>, value: String): Set<String> =
    if (value in values) values - value else values + value

/** The trigger summary: the choose prompt while nothing is selected, else the selection count. */
internal fun lumenMultiSelectSummary(count: Int, chooseLabel: String, selectionLabel: (Int) -> String): String =
    if (count == 0) chooseLabel else selectionLabel(count)

/**
 * Immediate controlled selection, with caller-owned search and results. Closing does not roll back edits.
 * Unknown selected values stay visible and removable while filtered or asynchronously loaded options change.
 * A field-styled trigger summarizes the selection and opens the options, which mark every selected
 * value with a check; selected values also show as removable chips.
 */
@Composable
fun LumenMultiSelect(
    label: String,
    options: List<LumenSelectionOption>,
    values: Set<String>,
    onValuesChange: (Set<String>) -> Unit,
    query: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    description: String? = null,
    errorMessage: String? = null,
    loading: Boolean = false,
    resultsErrorMessage: String? = null,
    onRetry: (() -> Unit)? = null,
    chooseLabel: String = "Choose options",
    searchLabel: String = "Search options",
    clearSearchLabel: String = "Clear search",
    doneLabel: String = "Done",
    emptyLabel: String = "No matching options",
    loadingLabel: String = "Loading options",
    retryLabel: String = "Retry",
    selectionLabel: (Int) -> String = { "$it selected" },
    removeLabel: (String) -> String = { "Remove $it" }
) {
    validateLumenMultiSelectOptions(options)
    var open by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(enabled, readOnly) { if (!enabled || readOnly) open = false }
    val editable = enabled && !readOnly
    val optionsByValue = options.associateBy { it.value }
    val summary = lumenMultiSelectSummary(values.size, chooseLabel, selectionLabel)
    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    // The description sits under a label on top, and under the control once the label moves.
    val describesAbove = look.placement == LumenLabelPlacement.Top
    LumenTriggerFieldStack(
        label = label,
        look = look,
        modifier = modifier.fillMaxWidth().lumenFieldCell(cell).semantics { if (errorMessage != null) error(errorMessage) },
        below = {
            if (!describesAbove && description != null) LumenFieldMessage(description, isError = false)
            if (values.isNotEmpty()) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    values.forEach { value ->
                        val option = optionsByValue[value]
                        val text = option?.label ?: value
                        LumenChip(label = text, selected = false, enabled = editable && option?.enabled != false,
                            removeLabel = removeLabel(text),
                            onRemove = if (editable && option?.enabled != false) {
                                { onValuesChange(values - value) }
                            } else null)
                    }
                }
            }
            if (errorMessage != null) LumenFieldMessage(errorMessage, isError = true,
                modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        }
    ) {
        if (describesAbove && description != null) LumenFieldMessage(description, isError = false)
        LumenFieldTrigger(
            text = summary,
            trailingIcon = LumenChromeIcons.ChevronDown,
            placeholder = values.isEmpty(),
            expanded = open && editable,
            enabled = enabled,
            readOnly = readOnly,
            invalid = errorMessage != null,
            clickEnabled = editable,
            labelInside = look.labelInside,
            cell = cell,
            onClick = { open = true },
            modifier = Modifier.semantics { contentDescription = "$label: $summary" }
        )
    }
    if (open && editable) {
        LumenOverlayScope {
            AlertDialog(
                onDismissRequest = { open = false },
                title = {
                    LumenDialogScrim()
                    LumenText(label, variant = LumenTextVariant.Title)
                },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                        LumenSearchField(query, onQueryChange, prompt = searchLabel, clearLabel = clearSearchLabel)
                        when {
                            loading -> Row(
                                modifier = Modifier.fillMaxWidth().padding(LumenListOptionPadding),
                                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                LumenSpinner(modifier = Modifier.size(LumenListCheckSize), label = loadingLabel)
                                Text(
                                    loadingLabel,
                                    modifier = Modifier.clearAndSetSemantics {},
                                    color = LocalLumenTheme.current.colors.inkMuted,
                                    style = lumenTextStyle(14.sp, lineHeight = 20.sp)
                                )
                            }
                            resultsErrorMessage != null -> {
                                LumenListStatus(resultsErrorMessage)
                                if (onRetry != null) {
                                    LumenButton(onClick = onRetry, intent = LumenButtonIntent.Secondary) { Text(retryLabel) }
                                }
                            }
                            options.isEmpty() -> LumenListStatus(emptyLabel)
                            else -> LazyColumn(Modifier.heightIn(max = LumenListMaxHeight)) {
                                items(options, key = { it.value }) { option ->
                                    LumenListOption(
                                        label = option.label,
                                        description = option.description,
                                        selected = option.value in values,
                                        enabled = option.enabled,
                                        checkable = true,
                                        onClick = { onValuesChange(toggleLumenMultiSelection(values, option.value)) }
                                    )
                                }
                            }
                        }
                    }
                },
                confirmButton = { LumenButton(onClick = { open = false }) { Text(doneLabel) } },
                containerColor = LocalLumenTheme.current.colors.surface,
                tonalElevation = 0.dp
            )
        }
    }
}
