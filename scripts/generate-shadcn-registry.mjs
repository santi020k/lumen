import { mkdir, readFile, writeFile } from 'node:fs/promises'

import { createLumenShadcnRegistryItem, listLumenShadcnRecipes } from '../packages/lumen/dist/shadcn-registry.js'

const destination = new URL('../apps/docs/public/r/', import.meta.url)
const checkOnly = process.argv.includes('--check')
const items = await Promise.all(listLumenShadcnRecipes().map(createLumenShadcnRegistryItem))

const outputs = [
  ['registry.json', {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'lumen',
    homepage: 'https://lumen.santi020k.com',
    items
  }],
  ...items.map(item => [`${item.name}.json`, item])
]

if (!checkOnly) await mkdir(destination, { recursive: true })

for (const [name, value] of outputs) {
  const url = new URL(name, destination)
  const source = `${JSON.stringify(value, null, 2)}\n`

  if (checkOnly) {
    if (await readFile(url, 'utf8') !== source) throw new Error(`Stale registry artifact: ${name}`)
  } else {
    await writeFile(url, source)
  }
}

process.stdout.write(`${checkOnly ? 'Checked' : 'Generated'} ${outputs.length} Lumen registry files.\n`)
