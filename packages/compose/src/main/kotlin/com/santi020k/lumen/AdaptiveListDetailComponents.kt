package com.santi020k.lumen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.adaptive.ExperimentalMaterial3AdaptiveApi
import androidx.compose.material3.adaptive.currentWindowAdaptiveInfoV2
import androidx.compose.material3.adaptive.layout.ListDetailPaneScaffold
import androidx.compose.material3.adaptive.layout.ListDetailPaneScaffoldDefaults
import androidx.compose.material3.adaptive.layout.ListDetailPaneScaffoldRole
import androidx.compose.material3.adaptive.layout.PaneAdaptedValue
import androidx.compose.material3.adaptive.layout.ThreePaneScaffoldDestinationItem
import androidx.compose.material3.adaptive.layout.calculatePaneScaffoldDirective
import androidx.compose.material3.adaptive.layout.calculateThreePaneScaffoldValue
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics

/**
 * Full-window Material list/detail layout, respecting window size and separating hinges.
 * At accessibility font scales of 2 or larger, shows one pane to retain readable content width.
 * Selection, back handling, data loading, and scroll containers belong to the host. The detail slot
 * receives whether its pane is alone, so the host can enable its system BackHandler consistently.
 * A hidden detail pane isn't composed, so [emptyDetail] can hold framed content such as an empty
 * state. A hidden list pane stays composed, keeping its scroll position and host state, but clips
 * to its zero size so nothing draws.
 */
@OptIn(ExperimentalMaterial3AdaptiveApi::class)
@Composable
fun LumenAdaptiveListDetailScaffold(
    selectedKey: String?,
    onBack: () -> Unit,
    listLabel: String,
    detailLabel: String,
    modifier: Modifier = Modifier,
    backLabel: String = "Back",
    listPane: @Composable () -> Unit,
    emptyDetail: @Composable () -> Unit,
    detailPane: @Composable (String, Boolean) -> Unit
) {
    val windowDirective = calculatePaneScaffoldDirective(currentWindowAdaptiveInfoV2())
    val directive = if (LocalDensity.current.fontScale >= 2f) {
        windowDirective.copy(maxHorizontalPartitions = 1, maxVerticalPartitions = 1)
    } else windowDirective
    val role = if (selectedKey == null) ListDetailPaneScaffoldRole.List else ListDetailPaneScaffoldRole.Detail
    val value = calculateThreePaneScaffoldValue(directive.maxHorizontalPartitions,
        ListDetailPaneScaffoldDefaults.adaptStrategies(), ThreePaneScaffoldDestinationItem(role, selectedKey),
        directive.maxVerticalPartitions)
    val detailOnly = value[ListDetailPaneScaffoldRole.List] != PaneAdaptedValue.Expanded
    // The scaffold keeps a hidden pane in its layout at zero size, where unclipped content would draw.
    val listHidden = value[ListDetailPaneScaffoldRole.List] == PaneAdaptedValue.Hidden
    val detailHidden = value[ListDetailPaneScaffoldRole.Detail] == PaneAdaptedValue.Hidden
    ListDetailPaneScaffold(directive = directive, value = value, modifier = modifier,
        listPane = {
            Box(Modifier.fillMaxSize().then(if (listHidden) Modifier.clipToBounds() else Modifier)
                .semantics { paneTitle = listLabel }) { listPane() }
        },
        detailPane = {
            if (!detailHidden) Column(Modifier.fillMaxSize().semantics { paneTitle = detailLabel }) {
                if (selectedKey == null) emptyDetail() else {
                    if (detailOnly) LumenButton(onClick = onBack, intent = LumenButtonIntent.Quiet) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            LumenGlyph(
                                LumenChromeIcons.ChevronLeft,
                                LumenIconSize.Sm.dimension,
                                LocalContentColor.current,
                                mirrored = lumenIsRtl()
                            )
                            Text(backLabel)
                        }
                    }
                    Box(Modifier.weight(1f)) { detailPane(selectedKey, detailOnly) }
                }
            }
        })
}
