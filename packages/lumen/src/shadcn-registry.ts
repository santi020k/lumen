import { getFilesForItem } from './installer.js'
import { getLumenRegistryItem, type LumenRegistry, lumenRegistry } from './registry.js'

export interface LumenShadcnRegistryItem {
  $schema: string
  name: string
  type: 'registry:block'
  title: string
  description: string
  dependencies: string[]
  files: { path: string; target: string; type: 'registry:file'; content: string }[]
}

/** Adapt canonical React recipes without copying or replacing maintained primitives. */
export const createLumenShadcnRegistryItem = async (name: string): Promise<LumenShadcnRegistryItem> => {
  const item = getLumenRegistryItem(name)

  if (item?.type !== 'recipe' || !item.setup?.react) {
    throw new Error(`No supported React recipe: ${name}`)
  }

  const files = await getFilesForItem(item, 'react')

  if (!files.length) throw new Error(`React recipe has no installable files: ${name}`)

  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: item.name,
    type: 'registry:block',
    title: item.name,
    description: `Editable Lumen React composition. ${item.setup.react.instructions.join(' ')}`,
    dependencies: [...new Set(item.setup.react.dependencies ?? item.dependencies ?? ['@santi020k/lumen-react'])],
    files: files.map(file => ({ path: file.path, target: file.path, type: 'registry:file', content: file.source }))
  }
}

export const listLumenShadcnRecipes = (): string[] =>
  (lumenRegistry as LumenRegistry).items
    .filter(item => item.type === 'recipe' && item.setup?.react)
    .map(item => item.name)
