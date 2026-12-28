import { exportScene, toSceneExportSource } from './scene-export'

export { exportFrameworks } from './scene-export'

const examples = new Map<string, Promise<{ label: string; code: string }[]>>()
const source = async (slug: string) => {
  const previous = examples.get(slug)
  if (previous) return previous
  const request = fetch(`/scene-examples/${encodeURIComponent(slug)}.json`)
    .then(async response => {
      if (!response.ok) throw new Error('Example unavailable')
      const data: unknown = await response.json()
      if (!Array.isArray(data)) throw new Error('Invalid examples')
      return data.filter((item: unknown): item is { label: string; code: string } =>
        Boolean(
          item &&
            typeof item === 'object' &&
            'label' in item &&
            typeof item.label === 'string' &&
            'code' in item &&
            typeof item.code === 'string'
        )
      )
    })
    .catch(() => {
      examples.delete(slug)
      return []
    })
  examples.set(slug, request)
  return request
}

export const generateCode = async (root: HTMLElement, settings: URLSearchParams, platform: string) => {
  const slugs = new Set(settings.get('add')?.split(','))
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-catalog] [data-slug]')).filter(item =>
    slugs.has(item.dataset.slug ?? '')
  )
  const sources = await Promise.all(
    items.map(async item => {
      const slug = item.dataset.slug ?? ''
      return [slug, toSceneExportSource(item.dataset.name ?? slug, await source(slug))] as const
    })
  )
  return exportScene(settings, platform, Object.fromEntries(sources))
}
