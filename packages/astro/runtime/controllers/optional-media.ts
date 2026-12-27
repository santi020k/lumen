import { matchesScope } from '../scope.js'

const load = async <T>(request: Promise<T>, init: (module: T) => void): Promise<void> => {
  init(await request)
}

export const initOptionalMediaControllers = async (scope: ParentNode): Promise<void> => {
  const pending: Promise<void>[] = []

  if (matchesScope(scope, '[data-ui-media-thumbnail]')) {
    pending.push(
      load(import('./media-selection.js'), module => {
        module.initMediaSelectionControllers(scope)
      })
    )
  }

  if (matchesScope(scope, '[data-ui-media-viewport]')) {
    pending.push(
      load(import('./media-viewport.js'), module => {
        module.initMediaViewportControllers(scope)
      })
    )
  }

  if (matchesScope(scope, '[data-ui-image-comparison]')) {
    pending.push(
      load(import('./image-comparison.js'), module => {
        module.initImageComparisonControllers(scope)
      })
    )
  }

  if (matchesScope(scope, '[data-ui-file-upload]')) {
    pending.push(
      load(import('./file-upload.js'), module => {
        module.initFileUploadControllers(scope)
      })
    )
  }

  if (matchesScope(scope, '[data-ui-world-map]')) {
    pending.push(
      load(import('./world-map.js'), module => {
        module.initWorldMapControllers(scope)
      })
    )
  }

  await Promise.all(pending)
}
