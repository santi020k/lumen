import { normalizeLumenProgress, setLumenButtonLoading } from '@santi020k/lumen-core'

import type { PlaygroundControl } from './playground-engine'
import { toSlug } from './routes'

type PreviewUpdate = (value: string) => void

const previewAttributes: Partial<Record<string, string>> = { ariaLabel: 'aria-label', placeholder: 'placeholder' }

// Bind to existing text nodes, preserving listeners, SVG structure and the original markup on reset.
export const bindPreview = (host: HTMLElement, controls: PlaygroundControl[]) => {
  const nodes: Text[] = []
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (node instanceof Text && node.data.trim() && !node.parentElement?.closest('script,style,noscript'))
      nodes.push(node)
  }
  const updates = controls.map((control): PreviewUpdate | null => {
    const [path = '', index = '1'] = control.key.split('#')
    const [owner = '', prop = ''] = path.split('.')
    if (control.key === 'Progress.value') {
      const bar = host.querySelector<HTMLElement>('[role="progressbar"]')
      const indicator = bar?.querySelector<HTMLElement>('[data-slot="progress-indicator"]')
      if (bar && indicator) {
        const max = Number(bar.getAttribute('aria-valuemax') ?? 100)
        return value => {
          const progress = normalizeLumenProgress(max, Number(value))
          bar.setAttribute('aria-valuenow', String(progress.value))
          indicator.style.width = `${progress.percentage}%`
        }
      }
    }
    const slug = toSlug(owner)
    const candidates = Array.from(
      host.querySelectorAll<HTMLElement>('[data-slot],details,input,button,lumen-button')
    ).filter(item => item.dataset.slot === slug || item.localName === slug || item.localName === `lumen-${slug}`)
    const element =
      control.kind === 'choice'
        ? candidates.find(
            item =>
              item.getAttribute(prop) === control.value ||
              Array.from(item.classList).some(token => token.endsWith(`--${control.value}`))
          )
        : candidates[Number(index) - 1]
    if (control.key === 'preview.preset')
      return (value: string) => {
        if (value === 'Inherit' || !control.options?.includes(value)) delete host.dataset.lumenPreset
        else host.dataset.lumenPreset = value.toLowerCase()
      }
    const attribute = previewAttributes[prop]
    if (attribute) {
      const target = Array.from(host.querySelectorAll(`[${attribute}]`)).find(
        item => item.getAttribute(attribute) === control.value
      )
      if (target)
        return (value: string) => {
          target.setAttribute(attribute, value)
        }
    }
    const position = nodes.findIndex(node => node.data.trim() === control.value)
    if (position >= 0 && (control.kind === 'text' || control.kind === 'number')) {
      const [node] = nodes.splice(position, 1)
      if (node) {
        const original = node.data
        return (value: string) => {
          node.data = original.replaceAll(control.value, () => value)
        }
      }
    }
    if (control.key === 'Button.loading') {
      const button = candidates.find(item => item.getAttribute('aria-busy') === control.value)
      if (button instanceof HTMLButtonElement)
        return value => {
          setLumenButtonLoading(button, value === 'true')
        }
      if (button?.localName === 'lumen-button')
        return value => {
          button.toggleAttribute('loading', value === 'true')
        }
      return null
    }
    if (
      control.kind === 'toggle' &&
      ['disabled', 'open', 'checked', 'required', 'readonly', 'multiple'].includes(prop)
    ) {
      // A prop may first appear on a later example. Leave all unrelated controls untouched.
      const target = candidates.find(item => item.hasAttribute(prop) === (control.value === 'true'))
      if (!target) return null
      return value => {
        target.toggleAttribute(prop, value === 'true')
        if (target instanceof HTMLInputElement && prop === 'checked') target.checked = value === 'true'
      }
    }
    if (!element || control.kind !== 'choice') return null
    const original = Array.from(element.classList).find(
      item => item.endsWith(`--${control.value}`) || item.endsWith(`--${prop}-${control.value}`)
    )
    const attr = element.localName.startsWith('lumen-') ? toSlug(prop) : `data-${toSlug(prop)}`
    const initial = element.getAttribute(attr)
    let previous = original
    return (value: string) => {
      if (!control.options?.includes(value)) return
      if (original && previous) {
        const next = original.slice(0, -control.value.length) + value
        element.classList.replace(previous, next)
        previous = next
      }
      if (initial !== null) element.setAttribute(attr, value === control.value ? initial : value)
    }
  })
  const lastValues = controls.map(control => (control.key === 'Progress.value' ? '' : control.value))
  return (values: Record<string, string>) => {
    let partial = false
    controls.forEach((control, index) => {
      const value = values[control.key] || control.value
      const apply = updates[index]
      if (apply && value !== lastValues[index]) {
        apply(value)
        lastValues[index] = value
      } else if (!apply && value !== control.value) partial = true
    })
    return partial
  }
}
