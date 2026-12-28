import { analyzeSelection } from './convert.js'
import { settingsFixture } from './fixtures.js'
import { type PluginMessage, readExportTarget, resultMessage } from './model.js'
import { mountPanel } from './mount.js'

const previewKey = 'lumen.figma.preview.settings'
let receive: ((message: PluginMessage) => void) | undefined

mountPanel(
  {
    analyze: target => receive?.(resultMessage(analyzeSelection(settingsFixture, target))),
    remember: target => {
      try {
        localStorage.setItem(previewKey, JSON.stringify(target))
      } catch {
        receive?.({ type: 'notice', message: 'Export settings apply to this tab only.' })
      }
    },
    subscribe: listener => {
      receive = listener
      try {
        const saved = localStorage.getItem(previewKey)
        const target = saved && readExportTarget(JSON.parse(saved))
        if (target) listener({ type: 'preferences', target })
      } catch {
        // The local preview also works with browser storage disabled.
      }

      listener({ type: 'selection', name: 'Workspace settings' })

      return () => {
        receive = undefined
      }
    }
  },
  true
)
