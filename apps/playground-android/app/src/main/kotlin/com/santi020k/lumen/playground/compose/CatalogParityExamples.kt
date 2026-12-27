package com.santi020k.lumen.playground.compose

import androidx.compose.runtime.Composable

internal val parityExampleNames = setOf("Timeline", "Table", "Stepper", "Breadcrumb", "Mentions", "Rating", "Data table", "Tour", "Command", "Tree grid", "Carousel", "Tooltip", "Tree select", "Transfer", "Color picker", "Schedule", "Tree", "QR code", "Cascader", "Calendar", "Agenda", "Kanban board", "Kanban column",
    "Message", "Stream message", "Prompt composer", "Reasoning", "Message actions", "Prompt suggestions", "Tool activity",
    "Approval card", "Source citation", "Timer") + dotExampleNames + everydayExampleNames + workflowExampleNames + utilityExampleNames

@Composable
internal fun CatalogParityExamples(names: List<String>) {
    for (name in names) {
        if (name in dotExampleNames) {
            DotParityExample(name)
            continue
        }
        if (name in everydayExampleNames) {
            EverydayParityExample(name)
            continue
        }
        if (name in workflowExampleNames) {
            WorkflowParityExample(name)
            continue
        }
        if (name in utilityExampleNames) {
            UtilityParityExample(name)
            continue
        }
        when (name) {
            "Timer" -> TimerParityExample()
            "Timeline" -> TimelineParityExample()
            "Table" -> TableParityExample()
            "Stepper" -> StepperParityExample()
            "Breadcrumb" -> BreadcrumbParityExample()
            "Mentions" -> MentionsParityExample()
            "Rating" -> RatingParityExample()
            "Data table" -> DataTableParityExample()
            "Tour" -> TourParityExample()
            "Command" -> CommandParityExample()
            "Tree grid" -> TreeGridParityExample()
            "Carousel" -> CarouselParityExample()
            "Tooltip" -> TooltipParityExample()
            "Tree select" -> TreeSelectParityExample()
            "Transfer" -> TransferParityExample()
            "Color picker" -> ColorPickerParityExample()
            "Schedule" -> ScheduleParityExample()
            "Calendar" -> CalendarParityExample()
            "Agenda" -> AgendaParityExample()
            "Kanban board" -> KanbanBoardParityExample()
            "Kanban column" -> KanbanColumnParityExample()

            "Cascader" -> CascaderParityExample()
            "Tree" -> TreeParityExample()
            "QR code" -> QRCodeParityExample()

            "Message" -> MessageParityExample()
            "Stream message" -> StreamMessageParityExample()
            "Prompt composer" -> PromptComposerParityExample()
            "Reasoning" -> ReasoningParityExample()
            "Message actions" -> MessageActionsParityExample()
            "Prompt suggestions" -> PromptSuggestionsParityExample()
            "Tool activity" -> ToolActivityParityExample()
            "Approval card" -> ApprovalCardParityExample()
            "Source citation" -> SourceCitationParityExample()
        }
    }
}
