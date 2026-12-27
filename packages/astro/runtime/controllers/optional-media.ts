import { matchesScope } from '../scope.js'

const initMediaSelection = async (scope: ParentNode): Promise<void> => {
  const { initMediaSelectionControllers } = await import('./media-selection.js')

  initMediaSelectionControllers(scope)
}

const initMediaViewport = async (scope: ParentNode): Promise<void> => {
  const { initMediaViewportControllers } = await import('./media-viewport.js')

  initMediaViewportControllers(scope)
}

const initImageComparison = async (scope: ParentNode): Promise<void> => {
  const { initImageComparisonControllers } = await import('./image-comparison.js')

  initImageComparisonControllers(scope)
}

const initFileUpload = async (scope: ParentNode): Promise<void> => {
  const { initFileUploadControllers } = await import('./file-upload.js')

  initFileUploadControllers(scope)
}

const initWorldMap = async (scope: ParentNode): Promise<void> => {
  const { initWorldMapControllers } = await import('./world-map.js')

  initWorldMapControllers(scope)
}

export const initOptionalMediaControllers = async (scope: ParentNode): Promise<void> => {
  const pending: Promise<void>[] = []

  if (matchesScope(scope, '[data-ui-media-thumbnail]')) {
    pending.push(initMediaSelection(scope))
  }

  if (matchesScope(scope, '[data-ui-media-viewport]')) {
    pending.push(initMediaViewport(scope))
  }

  if (matchesScope(scope, '[data-ui-image-comparison]')) pending.push(initImageComparison(scope))

  if (matchesScope(scope, '[data-ui-file-upload]')) pending.push(initFileUpload(scope))

  if (matchesScope(scope, '[data-ui-world-map]')) pending.push(initWorldMap(scope))

  await Promise.all(pending)
}
