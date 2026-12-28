import { createRoot } from 'react-dom/client'

import type { PluginBridge } from './model.js'
import { Panel } from './panel.js'

export const mountPanel = (bridge: PluginBridge, preview = false) => {
  const root = document.getElementById('root')

  if (!root) throw new Error('The Lumen plugin root is missing.')

  const panel = createRoot(root)
  const documentRoot = document.documentElement
  const system = window.matchMedia('(prefers-color-scheme: dark)')

  const syncTheme = () => {
    const classes = documentRoot.classList
    const dark = classes.contains('figma-dark') || (!classes.contains('figma-light') && system.matches)

    documentRoot.dataset.theme = dark ? 'dark' : 'light'
    panel.render(<Panel bridge={bridge} editorDark={dark} preview={preview} />)
  }

  syncTheme()

  // Figma updates the root class when the editor theme changes while the plugin is open.
  new MutationObserver(syncTheme).observe(documentRoot, { attributes: true, attributeFilter: ['class'] })

  system.addEventListener('change', syncTheme)
}
