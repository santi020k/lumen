export interface LumenRegistryFile {
  path: string
  source: string
}

export interface LumenRegistryComponentContract {
  composition?: readonly string[]
  events?: readonly string[]
  imports: Readonly<Record<string, string>>
  props?: readonly {
    default?: string
    name: string
    required?: boolean
    type: string
  }[]
  runtime?: string
  slots?: readonly string[]
  stylingParts?: readonly string[]
  tokens?: readonly string[]
  usage: Readonly<Record<string, string>>
}

export interface LumenRegistryComponent {
  category: string
  contract?: LumenRegistryComponentContract
  dependencies?: readonly string[]
  description: string
  files: readonly (LumenRegistryFile | string)[]
  name: string
  type: 'component'
}

export interface LumenRegistryItem {
  dependencies?: readonly string[]
  /** One-line summary that `lumen list recipes` and the MCP recipe results show. */
  description?: string
  setup?: Readonly<
    Partial<
      Record<
        'astro' | 'react' | 'elements',
        {
          dependencies?: readonly string[]
          runtime?: string
          instructions: readonly string[]
        }
      >
    >
  >
  components?: readonly string[]
  files?: readonly (LumenRegistryFile | string)[]
  name: string
  type: 'component-set' | 'documentation' | 'recipe'
}

export type LumenRegistryEntry = LumenRegistryComponent | LumenRegistryItem

export interface LumenRegistry {
  components?: readonly LumenRegistryComponent[]
  description: string
  items: readonly LumenRegistryItem[]
  name: string
  packages: readonly string[]
  version: number
}

export interface LumenRegistryLoadOptions {
  headers?: Record<string, string>
  maxBytes?: number
  timeoutMs?: number
  token?: string
}
