export const mountDotEditor = (root: HTMLElement, art: boolean) => {
  let active = true
  let cleanup: (() => void) | undefined
  const module = art
    ? import('./dot-studio.js').then(m => m.bindDotComposition)
    : import('./dot-editor.js').then(m => m.bindDotEditor)
  module
    .then(bind => {
      if (active) cleanup = bind(root)
      return cleanup
    })
    .catch(() => undefined)
  return () => {
    active = false
    cleanup?.()
  }
}
