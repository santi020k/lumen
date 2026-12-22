package com.santi020k.lumen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ensureActive

/** A controlled form. Apply the content slot's enabled flag to each field while a submission runs. */
@Composable
fun LumenDialogForm(
    visible: Boolean,
    title: String,
    submitLabel: String,
    onSubmit: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    pending: Boolean = false,
    submitEnabled: Boolean = true,
    cancelLabel: String = stringResource(R.string.lumen_cancel),
    pendingLabel: String = stringResource(R.string.lumen_saving),
    invalidField: FocusRequester? = null,
    content: @Composable (enabled: Boolean) -> Unit
) {
    if (!visible) return
    val colors = LocalLumenTheme.current.colors
    LumenOverlayScope {
        AlertDialog(
            modifier = modifier,
            onDismissRequest = { if (!pending) onDismiss() },
            properties = DialogProperties(dismissOnBackPress = !pending, dismissOnClickOutside = !pending),
            title = { LumenOverlayHeading(title) },
            text = {
                Column(
                    Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
                ) {
                    content(!pending)
                }
                LaunchedEffect(invalidField, pending) {
                    if (!pending) invalidField?.requestFocus()
                }
            },
            confirmButton = {
                LumenButton(
                    onClick = onSubmit,
                    enabled = submitEnabled && !pending,
                    loading = pending,
                    loadingLabel = pendingLabel
                ) { LumenText(submitLabel) }
            },
            dismissButton = {
                LumenButton(onClick = onDismiss, enabled = !pending, intent = LumenButtonIntent.Quiet) {
                    LumenText(cancelLabel)
                }
            },
            shape = lumenScopedShape(LumenSurfaceRadius.Lg),
            containerColor = colors.surface,
            titleContentColor = colors.ink,
            textContentColor = colors.inkSoft,
            tonalElevation = 0.dp
        )
    }
}

@Composable
private fun LumenOverlayHeading(title: String) {
    LumenDialogScrim()
    Text(title, modifier = Modifier.semantics { heading() }, style = lumenOverlayTitleStyle())
}

/**
 * Read and edit one value in place. Save and IME Done validate before committing. Cancel and Escape
 * discard the draft. If the host replaces the value during an edit, the new value wins.
 */
@Composable
fun LumenInlineEdit(
    label: String,
    value: String,
    onSave: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    validate: (String) -> String? = { null },
    editLabel: String = stringResource(R.string.lumen_edit),
    saveLabel: String = stringResource(R.string.lumen_save),
    cancelLabel: String = stringResource(R.string.lumen_cancel)
) {
    var draft by rememberSaveable(value) { mutableStateOf<String?>(null) }
    var error by rememberSaveable(value) { mutableStateOf<String?>(null) }
    val focus = remember { FocusRequester() }
    val editFocus = remember { FocusRequester() }
    var restoreFocus by remember { mutableStateOf(false) }

    fun finish() {
        draft = null
        error = null
        restoreFocus = true
    }
    fun commit() {
        val candidate = draft ?: return
        if (!enabled) return
        error = validate(candidate)
        if (error != null) {
            focus.requestFocus()
            return
        }
        finish()
        onSave(candidate)
    }

    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        val current = draft
        if (current == null) {
            LumenFieldLabel(label)
            LumenText(value)
            LumenButton(
                onClick = { draft = value },
                modifier = Modifier.focusRequester(editFocus),
                intent = LumenButtonIntent.Quiet,
                enabled = enabled
            ) { LumenText(editLabel) }
            LaunchedEffect(restoreFocus) {
                if (restoreFocus && enabled) editFocus.requestFocus()
                restoreFocus = false
            }
        } else {
            LumenTextField(
                value = current,
                onValueChange = { draft = it; error = null },
                modifier = Modifier.focusRequester(focus).onPreviewKeyEvent { event ->
                    if (event.type != KeyEventType.KeyDown || event.key != Key.Escape) false
                    else {
                        finish()
                        true
                    }
                },
                label = label,
                enabled = enabled,
                errorMessage = error,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { commit() })
            )
            LaunchedEffect(enabled) { if (enabled) focus.requestFocus() }
            LumenButtonGroup {
                LumenButton(onClick = ::commit, enabled = enabled) { LumenText(saveLabel) }
                LumenButton(onClick = ::finish, intent = LumenButtonIntent.Quiet) { LumenText(cancelLabel) }
            }
        }
    }
}

/**
 * Modal search over an app-owned query. A new query, retry or dismissal cancels the running search.
 * The provider owns ranking. Stable, unique item ids preserve keyboard selection and list identity.
 */
@Composable
fun LumenSearchDialog(
    visible: Boolean,
    title: String,
    query: String,
    onQueryChange: (String) -> Unit,
    search: suspend (String) -> List<LumenCommandItem>,
    onSelect: (LumenCommandItem) -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    prompt: String = stringResource(R.string.lumen_search),
    clearLabel: String = stringResource(R.string.lumen_clear_search),
    closeLabel: String = stringResource(R.string.lumen_close),
    emptyLabel: String = stringResource(R.string.lumen_no_results),
    failureLabel: String = stringResource(R.string.lumen_search_unavailable),
    retryLabel: String = stringResource(R.string.lumen_retry),
    loadingLabel: String = stringResource(R.string.lumen_searching)
) {
    if (!visible) return
    val colors = LocalLumenTheme.current.colors
    val term = query.trim()
    val provider by rememberUpdatedState(search)
    var attempt by remember { mutableIntStateOf(0) }
    var results by remember(term, attempt) { mutableStateOf<List<LumenCommandItem>?>(null) }
    var failed by remember(term, attempt) { mutableStateOf(false) }
    var active by remember(term, attempt) { mutableStateOf<String?>(null) }
    val focus = remember { FocusRequester() }
    val listState = rememberLazyListState()
    LaunchedEffect(term, attempt) {
        if (term.isEmpty()) return@LaunchedEffect
        try {
            val found = provider(term).toList()
            ensureActive()
            if (isLumenCommandGroupsValid(listOf(LumenCommandGroup("results", "", found)))) {
                results = found
                active = found.firstOrNull { !it.disabled }?.id
            } else {
                failed = true
            }
        } catch (error: CancellationException) {
            throw error
        } catch (_: Exception) {
            ensureActive()
            failed = true
        }
    }
    val items = results.orEmpty()
    val current = items.firstOrNull { it.id == active && !it.disabled }
    fun choose(item: LumenCommandItem) {
        if (item.disabled) return
        onSelect(item)
        onDismiss()
    }

    LumenOverlayScope {
        AlertDialog(
            onDismissRequest = onDismiss,
            modifier = modifier,
            title = { LumenOverlayHeading(title) },
            text = {
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenSearchField(
                        value = query,
                        onValueChange = onQueryChange,
                        prompt = prompt,
                        clearLabel = clearLabel,
                        modifier = Modifier.focusRequester(focus).onPreviewKeyEvent { event ->
                            if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                            when (event.key) {
                                Key.DirectionDown, Key.DirectionUp -> {
                                    val direction = if (event.key == Key.DirectionDown) LumenCommandNavigation.Next
                                        else LumenCommandNavigation.Previous
                                    val group = LumenCommandGroup("results", "", items)
                                    active = moveLumenCommandActive(listOf(group), "", active, direction)
                                    true
                                }
                                Key.Enter, Key.NumPadEnter -> {
                                    current?.let(::choose)
                                    current != null
                                }
                                else -> false
                            }
                        }
                    )
                    LaunchedEffect(attempt) { focus.requestFocus() }
                    val status = when {
                        term.isEmpty() -> null
                        failed -> failureLabel
                        results == null -> loadingLabel
                        items.isEmpty() -> emptyLabel
                        else -> null
                    }
                    if (status != null) {
                        LumenText(status, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                    }
                    if (failed) {
                        LumenButton(onClick = { attempt += 1 }) { LumenText(retryLabel) }
                    }
                    if (items.isNotEmpty()) {
                        LazyColumn(Modifier.weight(1f, fill = false), state = listState) {
                            items(items, key = { it.id }) { item ->
                                LumenCommandRow(item, item.label.ifEmpty { item.id }, item.id == active, !item.disabled) {
                                    choose(item)
                                }
                            }
                        }
                        LaunchedEffect(active, term) {
                            val index = items.indexOfFirst { it.id == active }
                            if (index >= 0) listState.scrollToItem(index)
                        }
                    }
                }
            },
            confirmButton = {
                LumenButton(onClick = onDismiss, intent = LumenButtonIntent.Quiet) { LumenText(closeLabel) }
            },
            shape = lumenScopedShape(LumenSurfaceRadius.Lg),
            containerColor = colors.surface,
            titleContentColor = colors.ink,
            textContentColor = colors.inkSoft,
            tonalElevation = 0.dp
        )
    }
}
