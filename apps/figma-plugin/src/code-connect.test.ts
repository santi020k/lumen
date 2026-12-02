import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'

import { build } from 'esbuild'
import { beforeAll, expect, test } from 'vitest'

let script: Script
beforeAll(async () => {
  const output = await build({
    entryPoints: [fileURLToPath(new URL('../../../figma/ButtonTone.figma.ts', import.meta.url))],
    bundle: true,
    external: ['figma'],
    format: 'cjs',
    platform: 'node',
    write: false
  })
  const source = output.outputFiles[0]?.text
  if (!source) throw new Error('Missing Button tone template.')
  script = new Script(source)
})

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const renderSection = (value: unknown): string => {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(renderSection).join('')
  if (record(value) && value.type === 'CODE' && typeof value.code === 'string') return value.code
  throw new Error('Unexpected Code Connect result section.')
}

const renderTemplate = (tone: string, variant = 'Outline', size = 'Sm', connected = true) => {
  const child = {
    type: 'INSTANCE',
    getString: (name: string) => {
      if (name !== 'Label') throw new Error(`Unexpected text property ${name}.`)
      return 'Confirm changes'
    },
    getEnum: (name: string, mapping: Record<string, string>) => {
      if (name !== 'Variant' && name !== 'Size') throw new Error(`Unexpected variant property ${name}.`)
      return mapping[name === 'Variant' ? variant : size]
    },
    getBoolean: (name: string) => {
      if (name !== 'Loading' && name !== 'Disabled') throw new Error(`Unexpected boolean property ${name}.`)
      return true
    },
    getInstanceSwap: (name: string) => {
      if (name !== 'Icon') throw new Error(`Unexpected instance property ${name}.`)
      return {
        type: 'INSTANCE',
        executeTemplate: () => ({ example: [{ type: 'CODE', code: '<Icon name="check" />' }] })
      }
    }
  }
  const figma = {
    selectedInstance: {
      getEnum: (name: string, mapping: Record<string, string>) => {
        if (name !== 'Tone') throw new Error(`Unexpected wrapper property ${name}.`)
        return mapping[tone]
      },
      findConnectedInstance: (id: string) => {
        if (id !== 'lumen-astro-button') throw new Error('Unexpected nested component identity.')
        return connected ? child : { type: 'ERROR' }
      }
    },
    code: (strings: TemplateStringsArray, ...values: unknown[]) => [
      { type: 'CODE', code: strings.reduce((output, part, index) => output + part + renderSection(values[index]), '') }
    ]
  }
  const templateModule: { exports: unknown } = { exports: {} }
  script.runInNewContext({
    module: templateModule,
    require: (name: string) => {
      if (name !== 'figma') throw new Error(`Unexpected template dependency ${name}.`)
      return figma
    }
  })
  if (!record(templateModule.exports) || !record(templateModule.exports.default))
    throw new Error('Missing template export.')
  return renderSection(templateModule.exports.default.example)
}

test.each(['Default', 'Danger', 'Success'])('renders %s tone with one Button and the nested icon snippet', tone => {
  const code = renderTemplate(tone)
  expect(code.match(/<Button\b/gu)).toHaveLength(1)
  expect(code).toContain('variant="outline"')
  expect(code).toContain('size="sm"')
  expect(code).toContain('loading')
  expect(code).toContain('disabled')
  expect(code).toContain('<Icon name="check" />Confirm changes')
  expect(code.includes('tone=')).toBe(tone !== 'Default')
  expect(code).not.toContain('[object Object]')
})

test.each([
  ['Default', 'default', 'Default', 'default'],
  ['Destructive', 'destructive', 'Icon', 'icon'],
  ['Ghost', 'ghost', 'Lg', 'lg'],
  ['Link', 'link', 'Sm', 'sm'],
  ['Outline', 'outline', 'Default', 'default'],
  ['Secondary', 'secondary', 'Default', 'default']
])('preserves nested %s and %s properties', (variant, codeVariant, size, codeSize) => {
  const code = renderTemplate('Danger', variant, size)
  expect(code).toContain(`variant="${codeVariant}"`)
  expect(code).toContain(`size="${codeSize}"`)
  expect(code).toContain('tone="danger"')
})

test('requires the existing canonical Button connection', () => {
  expect(() => renderTemplate('Danger', 'Outline', 'Sm', false)).toThrow(
    'Button / Tone requires its connected canonical Button instance.'
  )
})
