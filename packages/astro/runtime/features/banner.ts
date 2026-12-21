import { connectLumenBanner } from '@santi020k/lumen-core'
import { queryScope } from '../scope.js'

const active = new Map<HTMLElement, () => void>()

export function initBanners(scope: ParentNode) {
  for (const [root, release] of active) {
    if (root.isConnected && root.hasAttribute('data-ui-banner')) continue
    release()
    active.delete(root)
  }
  for (const root of queryScope(scope, '[data-ui-banner]')) {
    if (active.has(root) || root.closest('[data-ui-owner], lumen-banner')) continue
    active.set(root, connectLumenBanner(root))
  }
}

export function cleanupBanners() {
  for (const release of active.values()) release()
  active.clear()
}

export const runtimeController = { init: initBanners, cleanup: cleanupBanners }
