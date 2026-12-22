package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

private const val ExampleAnswer =
    "Lumen includes chat messages, a prompt composer, reasoning, tool activity, and approvals."

@Composable
private fun AIExampleColumn(content: @Composable () -> Unit) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) { content() }
}

/** One example control row: quiet buttons that change the preview's state. */
@Composable
private fun AIExampleControls(content: @Composable () -> Unit) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        itemVerticalAlignment = Alignment.CenterVertically
    ) { content() }
}

@Composable
internal fun MessageParityExample() {
    AIExampleColumn {
        LumenMessage(avatar = { LumenAvatar(fallback = "AI", size = LumenAvatarSize.Sm) }) {
            Text("Hi! I can summarize documents, draft replies, and explain code.")
        }
        LumenMessage(from = LumenMessageSender.User, avatar = { LumenAvatar(fallback = "SM", size = LumenAvatarSize.Sm) }) {
            Text("Summarize the Lumen ${playgroundLumenVersion} release notes in two sentences.")
        }
        LumenMessage { Text(ExampleAnswer) }
        LumenMessage(from = LumenMessageSender.User) { Text("Thanks!") }
    }
}

@Composable
internal fun StreamMessageParityExample() {
    val statuses = LumenStreamStatus.entries
    var status by remember { mutableStateOf(LumenStreamStatus.Complete) }
    var feedback by remember { mutableStateOf<LumenMessageFeedback?>(null) }
    val statusLabel = when (status) {
        LumenStreamStatus.Idle -> "Waiting to start"
        LumenStreamStatus.Streaming -> "Writing…"
        LumenStreamStatus.Complete -> "Answered in 4 seconds"
        LumenStreamStatus.Error -> "The answer stopped. Try again."
        LumenStreamStatus.Canceled -> "Stopped"
    }
    AIExampleColumn {
        LumenStreamMessage(
            statusLabel = statusLabel,
            status = status,
            actions = {
                LumenMessageActions(
                    messageId = "answer-1",
                    copyValue = ExampleAnswer,
                    retry = true,
                    feedback = feedback,
                    onFeedback = { _, next -> feedback = next },
                    enabled = status != LumenStreamStatus.Streaming
                )
            },
            sources = {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    LumenSourceCitation("Lumen docs", "https://lumen.santi020k.com/docs")
                    LumenSourceCitation("Release notes", "https://lumen.santi020k.com/blog")
                }
            }
        ) {
            Text(ExampleAnswer)
        }
        AIExampleControls {
            LumenButton(
                onClick = { status = statuses[(statuses.indexOf(status) + 1) % statuses.size] },
                intent = LumenButtonIntent.Secondary,
                size = LumenControlSize.Sm
            ) { LumenText("Status: ${status.name} · Next") }
        }
    }
}

@Composable
internal fun PromptComposerParityExample() {
    var value by remember { mutableStateOf("Summarize the release notes") }
    var pending by remember { mutableStateOf(false) }
    var disabled by remember { mutableStateOf(false) }
    var submitOnEnter by remember { mutableStateOf(false) }
    var last by remember { mutableStateOf("Nothing sent yet") }
    AIExampleColumn {
        LumenPromptComposer(
            value = value,
            onValueChange = { value = it },
            onSubmit = { text -> last = "Sent: $text"; value = ""; pending = true },
            label = "Ask Lumen",
            pending = pending,
            enabled = !disabled,
            submitOnEnter = submitOnEnter,
            maxLength = 200,
            onStop = { pending = false; last = "Stopped the reply" },
            actions = {
                LumenIconButton(
                    name = LumenIcons.Paperclip,
                    contentDescription = "Attach a file",
                    onClick = { last = "Attach requested" },
                    size = LumenControlSize.Sm,
                    enabled = !disabled
                )
            }
        )
        LumenText(last, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenCheckbox("Pending reply", pending, { pending = it })
        LumenCheckbox("Disabled", disabled, { disabled = it })
        LumenCheckbox("Send with hardware Enter", submitOnEnter, { submitOnEnter = it })
    }
}

@Composable
internal fun ReasoningParityExample() {
    var streaming by remember { mutableStateOf(true) }
    AIExampleColumn {
        LumenReasoning(
            label = if (streaming) "Thinking…" else "Thought for 12 seconds",
            status = if (streaming) LumenStreamStatus.Streaming else LumenStreamStatus.Complete
        ) {
            Text("The person wants a short summary, so I'll lead with the new AI components.")
            Text("Then I'll mention that every native adapter shares the same behavior rules.")
        }
        LumenReasoning(label = "Thought for 4 seconds") {
            Text("Checked the release notes and the component catalog before answering.")
        }
        AIExampleControls {
            LumenButton(onClick = { streaming = !streaming }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                LumenText(if (streaming) "Finish thinking" else "Think again")
            }
        }
    }
}

@Composable
internal fun MessageActionsParityExample() {
    var feedback by remember { mutableStateOf<LumenMessageFeedback?>(LumenMessageFeedback.Positive) }
    var disabled by remember { mutableStateOf(false) }
    var last by remember { mutableStateOf("Rated as a good response") }
    AIExampleColumn {
        LumenMessageActions(
            messageId = "answer-1",
            copyValue = ExampleAnswer,
            onCopy = { _, _ -> last = "Copied the answer" },
            retry = true,
            onRetry = { id -> last = "Retry requested for $id" },
            feedback = feedback,
            onFeedback = { _, next ->
                feedback = next
                last = when (next) {
                    LumenMessageFeedback.Positive -> "Rated as a good response"
                    LumenMessageFeedback.Negative -> "Rated as a bad response"
                    null -> "Rating cleared"
                }
            },
            enabled = !disabled
        )
        LumenText(last, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenCheckbox("Disabled while streaming", disabled, { disabled = it })
    }
}

@Composable
internal fun PromptSuggestionsParityExample() {
    var disabled by remember { mutableStateOf(false) }
    var selected by remember { mutableStateOf("Choose a prompt") }
    AIExampleColumn {
        LumenPromptSuggestions(
            suggestions = listOf(
                LumenPromptSuggestion("Summarize this page"),
                LumenPromptSuggestion("Draft a reply", "Draft a short, friendly reply to this message."),
                LumenPromptSuggestion("Explain the code"),
                LumenPromptSuggestion("Find related issues")
            ),
            onSuggestionSelect = { selected = "Selected: $it" },
            enabled = !disabled
        )
        LumenText(selected, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenCheckbox("Disabled", disabled, { disabled = it })
    }
}

@Composable
internal fun ToolActivityParityExample() {
    var searchExpanded by remember { mutableStateOf(true) }
    var running by remember { mutableStateOf(true) }
    AIExampleColumn {
        LumenToolActivity(
            label = "Search the documentation",
            statusLabel = if (running) "Searching 3 sources…" else "Found 3 results",
            status = if (running) LumenToolStatus.Running else LumenToolStatus.Success,
            expanded = searchExpanded,
            onExpandedChange = { searchExpanded = it }
        ) {
            Text("Query: \"prompt composer accessibility\"")
        }
        LumenToolActivity(label = "Read release notes", statusLabel = "Done", status = LumenToolStatus.Success) {
            Text("Read 2,400 words from the Lumen ${playgroundLumenVersion} release notes.")
        }
        AIExampleControls {
            LumenButton(onClick = { running = !running }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                LumenText(if (running) "Finish search" else "Search again")
            }
        }
    }
}

@Composable
internal fun ApprovalCardParityExample() {
    var status by remember { mutableStateOf(LumenApprovalStatus.Pending) }
    var disabled by remember { mutableStateOf(false) }
    val statusLabel = when (status) {
        LumenApprovalStatus.Pending -> "Waiting for your decision"
        LumenApprovalStatus.Approved -> "Approved. Deleting the projects…"
        LumenApprovalStatus.Rejected -> "Rejected. Nothing was deleted."
    }
    AIExampleColumn {
        LumenApprovalCard(
            label = "Delete 3 archived projects?",
            requestId = "request-42",
            statusLabel = statusLabel,
            status = status,
            enabled = !disabled,
            onResponse = { _, response ->
                status = if (response == LumenApprovalResponse.Approve) LumenApprovalStatus.Approved else LumenApprovalStatus.Rejected
            }
        ) {
            Text("The assistant wants to permanently delete Atlas, Beacon, and Comet. This can't be undone.")
        }
        LumenCheckbox("Disabled", disabled, { disabled = it })
        AIExampleControls {
            LumenButton(onClick = { status = LumenApprovalStatus.Pending }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                LumenText("Reset request")
            }
        }
    }
}

@Composable
internal fun SourceCitationParityExample() {
    AIExampleColumn {
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
            itemVerticalAlignment = Alignment.CenterVertically
        ) {
            LumenSourceCitation("Lumen docs", "https://lumen.santi020k.com/docs")
            LumenSourceCitation("Compose accessibility", "https://developer.android.com/develop/ui/compose/accessibility")
            // Unsafe or missing destinations render the same chip as inert text.
            LumenSourceCitation("Team notes", "javascript:alert(1)")
            LumenSourceCitation("Offline source", null)
        }
        LumenText("Linked chips open in the browser; the last two stay inert.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
}
