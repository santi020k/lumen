import type { ElementType, ReactNode } from 'react'
import type { PreviewNode } from './playground-jsx'

const isTree = (node: unknown): node is PreviewNode => {
  if (
    typeof node !== 'object' ||
    !node ||
    !('tag' in node) ||
    typeof node.tag !== 'string' ||
    !('props' in node) ||
    typeof node.props !== 'object' ||
    !node.props
  )
    return false
  return (
    'children' in node &&
    Array.isArray(node.children) &&
    node.children.every((child: unknown) => typeof child === 'string' || isTree(child))
  )
}

const isComponent = (value: unknown): value is ElementType =>
  typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value)

const mountReact = async (host: HTMLElement, tree: PreviewNode) => {
  const [components, react, dom, client] = await Promise.all([
    import('@santi020k/lumen-react'),
    import('react'),
    import('react-dom'),
    import('react-dom/client')
  ])
  const registry = new Map<string, unknown>(Object.entries(components))
  const render = (node: PreviewNode | string): ReactNode => {
    if (typeof node === 'string') return node
    const children = node.children.map(render)
    if (!node.tag) return react.createElement(react.Fragment, null, ...children)
    if (/^[a-z]/u.test(node.tag)) return react.createElement(node.tag, node.props, ...children)
    const target = registry.get(node.tag)
    if (!isComponent(target)) throw new Error('Unsupported component')
    return react.createElement(target, node.props, ...children)
  }
  const content = render(tree)
  const root = client.createRoot(host, {
    onUncaughtError: () => {
      host.dataset.failed = 'true'
    }
  })
  dom.flushSync(() => {
    root.render(content)
  })
  if (host.dataset.failed || !host.childNodes.length) {
    root.unmount()
    return
  }
  return () => {
    root.unmount()
  }
}

export const mountRuntime = async (host: HTMLElement, framework: 'React' | 'Elements', code: string, plan?: string) => {
  if (framework === 'React') {
    if (!plan) return
    const tree: unknown = JSON.parse(plan)
    if (!isTree(tree)) return
    return mountReact(host, tree)
  }
  // Only the unedited, repository-owned HTML goes through the parser. Never execute
  // scripts from the snippet. Lumen registers the elements in this document.
  const parsed = new DOMParser().parseFromString(code, 'text/html')
  for (const script of parsed.querySelectorAll('script')) {
    if (!script.textContent.includes('@santi020k/lumen-elements') || script.textContent.includes('document.')) return
    script.remove()
  }
  if (parsed.querySelector('iframe,object,embed,style,link')) return
  const elements = Array.from(parsed.body.querySelectorAll('*')).filter(item => item.localName.startsWith('lumen-'))
  if (!elements.length) return
  const { defineLumenElements } = await import('@santi020k/lumen-elements/define')
  defineLumenElements()
  if (elements.some(item => !customElements.get(item.localName))) return
  host.append(...parsed.body.childNodes)
  return () => {
    host.replaceChildren()
  }
}
