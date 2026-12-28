// cspell:words nodechange currentpagechange
import manifest from '../manifest.json'

import { collectSelection } from './collect.js'
import { analyzeSelection } from './convert.js'
import { isNodeId, isRecord, noticeMessage, type PluginMessage, readExportTarget, resultMessage } from './model.js'
import { type ExportTarget, readTarget } from './targets.js'

figma.showUI(__html__, { width: 480, height: 720, themeColors: true })

const registration: { id?: string; name: string } = manifest

if (registration.id && registration.id === figma.pluginId) {
  figma.root.setRelaunchData({ inspect: 'Inspect Lumen components and export a web or native starter.' })
}

const send = (message: PluginMessage) => {
  figma.ui.postMessage(message)
}

let inspected: { selectionId: string; nodeIds: ReadonlySet<string> } | null = null
let revision = 0
let busy = false

const selectionChanged = () => {
  revision += 1
  inspected = null

  const selection = figma.currentPage.selection

  send({ type: 'selection', name: selection.length === 1 ? (selection[0]?.name ?? null) : null })
}

figma.on('selectionchange', selectionChanged)

let observedPage = figma.currentPage

observedPage.on('nodechange', selectionChanged)

figma.on('currentpagechange', () => {
  observedPage.off('nodechange', selectionChanged)

  observedPage = figma.currentPage

  observedPage.on('nodechange', selectionChanged)

  selectionChanged()
})

// Export preferences hold only the validated target fields. Design data never reaches client storage.
const preferencesKey = 'lumen.export-target.v1'

// One queue orders every storage call, so a slow read can't overwrite a newer choice and writes land in order.
let storage: Promise<void> = Promise.resolve()
let rememberRequests = 0
let pendingTarget: ExportTarget | null = null

const enqueue = (task: () => Promise<void>) => {
  storage = storage.then(task, task)
}

const loadPreferences = () => {
  const requestsAtStart = rememberRequests

  enqueue(async () => {
    let stored: unknown

    try {
      stored = await figma.clientStorage.getAsync(preferencesKey)
    } catch {
      return
    }

    // The panel already chose a target after it opened; its choice wins over the stored one.
    if (rememberRequests !== requestsAtStart) return

    const target = readExportTarget(stored)

    if (target) {
      send({ type: 'preferences', target })

      return
    }

    // Drop values an older or newer plugin version wrote in a shape this version can't read.
    if (stored !== undefined) await figma.clientStorage.deleteAsync(preferencesKey).catch(() => undefined)
  })
}

const remember = (target: ExportTarget) => {
  rememberRequests += 1
  pendingTarget = target

  enqueue(async () => {
    const latest = pendingTarget

    // An earlier queued write already saved the newest choice.
    if (!latest) return

    pendingTarget = null

    try {
      await figma.clientStorage.setAsync(preferencesKey, latest)
    } catch {
      send(noticeMessage('Could not save your export choices. They apply to this session only.'))
    }
  })
}

// Only layers from the latest successful inspection of the current selection can be located.

const isCurrentSelection = (selectionId: string) => {
  const selection = figma.currentPage.selection

  return selection.length === 1 && selection[0]?.id === selectionId
}

const locate = async (nodeId: string) => {
  const latest = inspected

  if (!latest || !isCurrentSelection(latest.selectionId)) {
    send(noticeMessage('The selection changed. Inspect it again to locate its findings.'))

    return
  }

  if (!latest.nodeIds.has(nodeId)) {
    send(noticeMessage('That layer is not part of the latest inspection.'))

    return
  }

  const node = await figma.getNodeByIdAsync(nodeId)

  if (inspected !== latest || !isCurrentSelection(latest.selectionId)) {
    send(noticeMessage('The selection changed. Inspect it again to locate its findings.'))

    return
  }

  if (!node || node.removed || node.type === 'DOCUMENT' || node.type === 'PAGE') {
    send(noticeMessage('That layer no longer exists. Inspect the selection again.'))

    return
  }

  // Scrolling leaves the selection, and so the panel's review, untouched.
  figma.viewport.scrollAndZoomIntoView([node])
}

const inspect = async (target: ExportTarget) => {
  const selection = figma.currentPage.selection
  const node = selection[0]

  if (selection.length !== 1 || !node) {
    send({ type: 'error', message: 'Select one frame or component to inspect.' })

    return
  }

  busy = true
  inspected = null

  const startedAt = revision

  try {
    const snapshot = await collectSelection(node)

    if (revision !== startedAt || node.removed) {
      send({ type: 'error', message: 'The design changed during analysis. Inspect the selection again.' })

      return
    }

    const analysis = analyzeSelection(snapshot, target)

    inspected = { selectionId: node.id, nodeIds: new Set(analysis.findings.map(finding => finding.nodeId)) }

    send(resultMessage(analysis))
  } catch (error) {
    send({
      type: 'error',
      message: error instanceof Error ? error.message : 'Could not inspect this selection. Try a smaller frame.'
    })
  } finally {
    busy = false
  }
}

figma.ui.onmessage = (message: unknown) => {
  if (!isRecord(message)) return

  if (message.type === 'ready') {
    selectionChanged()
    loadPreferences()

    return
  }

  if (message.type === 'remember') {
    const target = readExportTarget(message.target)

    if (target) remember(target)

    return
  }

  if (message.type === 'locate') {
    if (!isNodeId(message.nodeId)) return

    locate(message.nodeId).catch(() => {
      send(noticeMessage('Could not locate that layer. Inspect the selection again.'))
    })

    return
  }

  if (message.type !== 'analyze' || busy) return

  const target = readTarget(message.platform, message.version, message.appearance, message.scheme, message.palette)

  if (!target) {
    send({
      type: 'error',
      message: 'Choose a supported platform, adapter version, appearance, starting mode and brand palette.'
    })

    return
  }

  inspect(target).catch(() => {
    busy = false

    send({ type: 'error', message: 'Could not inspect this selection. Try a smaller frame.' })
  })
}
