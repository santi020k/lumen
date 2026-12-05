import { constants } from 'node:fs'
import { open } from 'node:fs/promises'

import { componentCssName } from '@santi020k/lumen-core/component-delivery'

import { isSafeRegistryComponentName } from './registry-component-name.js'
import { lumenRegistry } from './registry-data.js'
import { isSafeRegistryFilePath } from './registry-path.js'
import type {
  LumenRegistry,
  LumenRegistryComponent,
  LumenRegistryComponentContract,
  LumenRegistryEntry,
  LumenRegistryFile,
  LumenRegistryItem,
  LumenRegistryLoadOptions
} from './registry-types.js'

export type {
  LumenRegistry,
  LumenRegistryComponent,
  LumenRegistryComponentContract,
  LumenRegistryEntry,
  LumenRegistryFile,
  LumenRegistryItem,
  LumenRegistryLoadOptions
}
export { lumenRegistry }

const defaultRegistryTimeoutMs = 30_000
const defaultRegistryMaxBytes = 5 * 1024 * 1024

const resolvePositiveInteger = (value: number | undefined, fallback: number, name: string): number => {
  const resolved = value ?? fallback

  if (!Number.isSafeInteger(resolved) || resolved <= 0) {
    throw new Error(`${name} must be a positive integer.`)
  }

  return resolved
}

const normalizeRegistryEntryName = (name: string) =>
  name
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll(/[\s_]+/g, '-')
    .toLowerCase()

export const getLumenRegistryEntries = (registry: LumenRegistry = lumenRegistry): LumenRegistryEntry[] => [
  ...(registry.components ?? []),
  ...registry.items
]

export const getLumenRegistryItem = (
  name: string,
  registry: LumenRegistry = lumenRegistry
): LumenRegistryEntry | undefined => {
  const normalizedName = normalizeRegistryEntryName(name)
  const entries = getLumenRegistryEntries(registry)

  return (
    entries.find(item => item.name === name) ??
    entries.find(item => normalizeRegistryEntryName(item.name) === normalizedName) ??
    entries.find(item => item.type === 'component' && componentCssName(item.name) === normalizedName)
  )
}

const isRegistryFile = (value: unknown): value is LumenRegistryFile | string => {
  if (typeof value === 'string') return value.length > 0

  if (!value || typeof value !== 'object') return false

  const file = value as Partial<LumenRegistryFile>

  return typeof file.path === 'string' && isSafeRegistryFilePath(file.path) && typeof file.source === 'string'
}

const isString = (entry: unknown): entry is string => typeof entry === 'string'
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(isString)
const isRegistryFileArray = (value: unknown): boolean => Array.isArray(value) && value.every(isRegistryFile)

const isRecipeDependencies = (value: unknown): boolean =>
  isStringArray(value) && value.every(dependency => dependency.length > 0)

const isRecipeSetupValue = (value: unknown): boolean => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const setup = value as { dependencies?: unknown; runtime?: unknown; instructions?: unknown }

  return (
    Object.keys(value).every(key => ['dependencies', 'runtime', 'instructions'].includes(key)) &&
    isRecipeDependencies(setup.instructions) &&
    (setup.dependencies === undefined || isRecipeDependencies(setup.dependencies)) &&
    (setup.runtime === undefined || (typeof setup.runtime === 'string' && setup.runtime.length > 0))
  )
}

const isRecipeSetup = (value: unknown): boolean => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const candidate = value as Record<string, unknown>

  return Object.entries(candidate).every(
    ([framework, setup]) => ['astro', 'react', 'elements'].includes(framework) && isRecipeSetupValue(setup)
  )
}

const isRecipeMetadata = (item: Partial<LumenRegistryItem>): boolean =>
  (item.dependencies === undefined || isRecipeDependencies(item.dependencies)) &&
  (item.setup === undefined || isRecipeSetup(item.setup))

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0

const registryItemTypes = new Set(['component-set', 'documentation', 'recipe'])

const isRegistryItemIdentity = (item: Partial<LumenRegistryItem>): boolean =>
  typeof item.name === 'string' &&
  item.name.trim().length > 0 &&
  typeof item.type === 'string' &&
  registryItemTypes.has(item.type)

const isRegistryItem = (value: unknown): value is LumenRegistryItem => {
  if (!value || typeof value !== 'object') return false

  const item = value as Partial<LumenRegistryItem>

  return (
    isRegistryItemIdentity(item) &&
    isRecipeMetadata(item) &&
    (item.description === undefined || isNonEmptyString(item.description)) &&
    (item.components === undefined || isStringArray(item.components)) &&
    (item.files === undefined || isRegistryFileArray(item.files))
  )
}

const isRegistryComponent = (value: unknown): value is LumenRegistryComponent => {
  if (!value || typeof value !== 'object') return false

  const component = value as Partial<LumenRegistryComponent>

  return (
    isSafeRegistryComponentName(component.name) &&
    component.type === 'component' &&
    isNonEmptyString(component.description) &&
    isNonEmptyString(component.category) &&
    isRegistryFileArray(component.files) &&
    (component.dependencies === undefined || isStringArray(component.dependencies))
  )
}

const isRegistryComponents = (value: unknown): value is LumenRegistryComponent[] =>
  Array.isArray(value) && value.every((component: unknown) => isRegistryComponent(component))

const isPositiveSafeInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0

const isLumenRegistry = (value: unknown): value is LumenRegistry => {
  if (!value || typeof value !== 'object') return false

  const registry = value as Partial<LumenRegistry>

  return (
    isNonEmptyString(registry.name) &&
    isPositiveSafeInteger(registry.version) &&
    isNonEmptyString(registry.description) &&
    isStringArray(registry.packages) &&
    Array.isArray(registry.items) &&
    registry.items.every(item => isRegistryItem(item)) &&
    (registry.components === undefined || isRegistryComponents(registry.components))
  )
}

const getResponseBody = (response: Response): ReadableStream<Uint8Array> | null => response.body

const readBoundedResponse = async (response: Response, maxBytes: number): Promise<string> => {
  const contentLength = Number(response.headers.get('content-length'))

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    await response.body?.cancel()

    throw new Error(`Lumen registry exceeds the ${maxBytes} byte limit.`)
  }

  const body = getResponseBody(response)

  if (!body) return ''

  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0

  try {
    let chunk = await reader.read()

    while (!chunk.done) {
      totalBytes += chunk.value.byteLength

      if (totalBytes > maxBytes) {
        await reader.cancel()

        throw new Error(`Lumen registry exceeds the ${maxBytes} byte limit.`)
      }

      chunks.push(chunk.value)

      chunk = await reader.read()
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(totalBytes)
  let offset = 0

  for (const chunk of chunks) {
    bytes.set(chunk, offset)

    offset += chunk.byteLength
  }

  return new TextDecoder().decode(bytes)
}

const fetchRegistrySource = async (
  source: string,
  options: LumenRegistryLoadOptions,
  maxBytes: number
): Promise<string> => {
  if (options.token && source.startsWith('http://')) {
    throw new Error('Refusing to send a Lumen registry token over plain HTTP. Use an https:// registry URL.')
  }

  const response = await fetch(source, {
    headers: {
      ...options.headers,
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {})
    },
    signal: AbortSignal.timeout(resolvePositiveInteger(options.timeoutMs, defaultRegistryTimeoutMs, 'timeoutMs'))
  })

  if (!response.ok) {
    throw new Error(`Failed to load Lumen registry: ${response.status} ${response.statusText}`)
  }

  return readBoundedResponse(response, maxBytes)
}

const readRegistrySource = async (source: string | URL, maxBytes: number): Promise<string> => {
  const handle = await open(source, constants.O_RDONLY | constants.O_NONBLOCK)

  try {
    const details = await handle.stat()

    if (!details.isFile()) throw new Error('Expected a regular file for the local Lumen registry.')

    const limitError = () => new Error(`Lumen registry exceeds the ${maxBytes} byte limit.`)

    if (details.size > maxBytes) throw limitError()

    // The file can grow after stat, and some virtual files report a zero size.
    const chunks: Buffer[] = []
    let total = 0

    for (;;) {
      const buffer = Buffer.allocUnsafe(Math.min(65536, maxBytes - total + 1))
      const { bytesRead } = await handle.read(buffer)

      if (bytesRead === 0) return Buffer.concat(chunks, total).toString('utf8')

      total += bytesRead

      if (total > maxBytes) throw limitError()

      chunks.push(buffer.subarray(0, bytesRead))
    }
  } finally {
    await handle.close()
  }
}

export const loadLumenRegistry = async (
  source: string | URL,
  options: LumenRegistryLoadOptions = {}
): Promise<LumenRegistry> => {
  const sourceValue = String(source)
  const maxBytes = resolvePositiveInteger(options.maxBytes, defaultRegistryMaxBytes, 'maxBytes')

  const raw =
    sourceValue.startsWith('http://') || sourceValue.startsWith('https://')
      ? await fetchRegistrySource(sourceValue, options, maxBytes)
      : await readRegistrySource(source, maxBytes)

  let parsed: unknown

  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    throw new Error('Invalid Lumen registry JSON', { cause: error })
  }

  if (!isLumenRegistry(parsed)) {
    throw new Error('Invalid Lumen registry manifest')
  }

  return parsed
}

export {
  addLumenRegistryItem,
  type LumenAddOptions,
  type LumenAddResult,
  type LumenAddTarget,
  type LumenMergeConflict
} from './installer.js'
