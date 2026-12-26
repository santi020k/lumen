package com.santi020k.lumen

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.RememberObserver
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** A label sits beside its control only from this container width up, as the web's 25 rem query. */
internal val LumenStartLabelMinContainer: Dp = 400.dp

/** The leading column that labels share, so controls line up from one field to the next. */
internal val LumenStartLabelWidth: Dp = 160.dp

/** The gap between the label column and the control. */
internal val LumenStartLabelGap: Dp = 20.dp

/** The horizontal text inset of each field look: none for an underline, and a tighter one for quiet fields. */
internal fun lumenFieldHorizontalPadding(variant: LumenFieldVariant): Dp = when (variant) {
    LumenFieldVariant.Outline, LumenFieldVariant.Filled, LumenFieldVariant.Soft, LumenFieldVariant.Inset -> LumenSpacing.Md
    LumenFieldVariant.Underline -> 0.dp
    LumenFieldVariant.Quiet -> LumenSpacing.Sm
}

/**
 * The field look the nearest containers set. [cell] is true inside a [LumenFieldSet], where the
 * set draws the frame and every label sits inside its cell.
 */
@Immutable
internal data class LumenFieldLook(
    val variant: LumenFieldVariant = LumenFieldVariant.Outline,
    val placement: LumenLabelPlacement = LumenLabelPlacement.Top,
    val increasedContrast: Boolean = false,
    val cell: Boolean = false
) {
    val labelInside: Boolean get() = placement == LumenLabelPlacement.Inside

    /** The space between the frame's edge and the text. A cell shares its edges, so it always keeps an inset. */
    val horizontalPadding: Dp get() = if (cell) LumenSpacing.Md else lumenFieldHorizontalPadding(variant)

    /** True when a field draws something other than its default box with the label outside it. */
    val changesFrame: Boolean get() = cell || labelInside || variant != LumenFieldVariant.Outline
}

/** Containers replace only the values they set, so null keeps the enclosing one. */
internal fun LumenFieldLook.adjusted(fieldVariant: LumenFieldVariant?, labelPlacement: LumenLabelPlacement?): LumenFieldLook =
    copy(variant = fieldVariant ?: variant, placement = labelPlacement ?: placement)

/** Only filled, quiet and soft fields rest without an edge all around, so only they answer increased contrast. */
internal fun lumenFieldVariantUsesContrast(variant: LumenFieldVariant): Boolean =
    variant == LumenFieldVariant.Filled || variant == LumenFieldVariant.Quiet || variant == LumenFieldVariant.Soft

/**
 * The look of one field. A control without a single frame ([framed] false) or without a visible
 * label ([labelled] false) keeps the label on top. A cell always names its field inside, and a
 * leading label column gives its room back at accessibility text sizes.
 */
internal fun LumenFieldLook.forField(
    largeText: Boolean,
    framed: Boolean = true,
    labelled: Boolean = true
): LumenFieldLook = copy(
    placement = when {
        !framed || !labelled -> LumenLabelPlacement.Top
        cell -> LumenLabelPlacement.Inside
        placement == LumenLabelPlacement.Start && largeText -> LumenLabelPlacement.Top
        else -> placement
    }
)

/** True when a container is wide enough for a label column beside its control. */
internal fun lumenLabelFitsBeside(containerWidth: Dp): Boolean = containerWidth >= LumenStartLabelMinContainer

internal val LocalLumenFieldLook = compositionLocalOf { LumenFieldLook() }

/** The enclosing look, resolved for one field. */
@Composable
internal fun lumenFieldLook(framed: Boolean = true, labelled: Boolean = true): LumenFieldLook =
    LocalLumenFieldLook.current.forField(largeText = lumenUsesLargeText(), framed = framed, labelled = labelled)

/**
 * What a field reports to the frame around it. A [LumenFieldSet] draws each cell's state from it,
 * and a [LumenFieldGroup] ([labelled]) learns that its control reserved room for the label inside.
 */
@Stable
internal class LumenFieldSlot(val labelled: Boolean) {
    var focused: Boolean by mutableStateOf(false)
        private set
    private var controlInvalid: Boolean by mutableStateOf(false)
    var muted: Boolean by mutableStateOf(false)
        private set
    private var claimant: Any? by mutableStateOf<Any?>(null)

    /** True while the group around the control shows an error. */
    var groupInvalid: Boolean by mutableStateOf(false)

    val invalid: Boolean get() = controlInvalid || groupInvalid

    /** True while a control inside keeps room for the label at the top of its frame. */
    val claimed: Boolean get() = claimant != null

    fun report(focused: Boolean, invalid: Boolean, muted: Boolean) {
        this.focused = focused
        controlInvalid = invalid
        this.muted = muted
    }

    /** The first control takes the label; the others keep their own layout. */
    fun claim(owner: Any): Boolean {
        if (claimant == null) claimant = owner
        return claimant === owner
    }

    fun release(owner: Any) {
        if (claimant === owner) claimant = null
    }
}

/** The slot of the enclosing [LumenFieldGroup], while it places its label inside a control. */
internal val LocalLumenFieldSlot = compositionLocalOf<LumenFieldSlot?> { null }

/** True for the direct content of a [LumenChoiceList], where selection cards are rows of one frame. */
internal val LocalLumenChoiceRow = compositionLocalOf { false }

/** The slot that reports this field to its cell, or null outside a [LumenFieldSet]. */
@Composable
internal fun rememberLumenFieldCell(look: LumenFieldLook): LumenFieldSlot? {
    val own = remember { LumenFieldSlot(labelled = false) }
    return if (look.cell) LocalLumenFieldSlot.current ?: own else null
}

/** Reports a field's state to its cell once the composition is applied, and clears it when the field leaves. */
@Composable
internal fun LumenFieldStateReport(cell: LumenFieldSlot?, focused: Boolean, invalid: Boolean, muted: Boolean) {
    if (cell == null) return
    SideEffect { cell.report(focused = focused, invalid = invalid, muted = muted) }
    DisposableEffect(cell) {
        onDispose { cell.report(focused = false, invalid = false, muted = false) }
    }
}

/** Holds a group's label for one control and gives it back when the control leaves. */
private class LumenFieldLabelClaim(private val slot: LumenFieldSlot) : RememberObserver {
    val held: Boolean = slot.claim(this)

    override fun onRemembered() = Unit

    override fun onForgotten() = slot.release(this)

    override fun onAbandoned() = slot.release(this)
}

/**
 * True when the enclosing [LumenFieldGroup] draws its label over this control, which then keeps
 * room for it above the value.
 */
@Composable
internal fun rememberLumenLabelClaim(look: LumenFieldLook): Boolean {
    val slot = LocalLumenFieldSlot.current
    if (slot == null || !slot.labelled || !look.labelInside) return false
    return remember(slot) { LumenFieldLabelClaim(slot) }.held
}

/** What one child of a [LumenFieldSet] tells it: its share of the row and where it reports its state. */
@Immutable
internal data class LumenFieldCellData(
    val span: LumenFieldSpan = LumenFieldSpan.Full,
    val slot: LumenFieldSlot? = null
)

private data class LumenFieldSpanModifier(private val span: LumenFieldSpan) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any =
        (parentData as? LumenFieldCellData ?: LumenFieldCellData()).copy(span = span)
}

private data class LumenFieldSlotModifier(private val slot: LumenFieldSlot) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any =
        (parentData as? LumenFieldCellData ?: LumenFieldCellData()).copy(slot = slot)
}

internal fun Modifier.lumenFieldSpanData(span: LumenFieldSpan): Modifier = then(LumenFieldSpanModifier(span))

/** Hands [cell] to the enclosing [LumenFieldSet]; put it on the root of the field. */
internal fun Modifier.lumenFieldCell(cell: LumenFieldSlot?): Modifier =
    if (cell == null) this else then(LumenFieldSlotModifier(cell))
