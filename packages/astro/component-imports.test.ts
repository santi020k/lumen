import { readdir, readFile } from 'node:fs/promises'

import { expect, test } from 'vitest'

const directories = ['components', 'internal', 'runtime'] as const

const readAstroSources = async (): Promise<[string, string][]> => {
  const sources: [string, string][] = []

  for (const directory of directories) {
    const entries = await readdir(new URL(`./${directory}/`, import.meta.url), { recursive: true })

    for (const entry of entries.filter(name => name.endsWith('.astro'))) {
      sources.push([
        `${directory}/${entry}`,
        await readFile(new URL(`./${directory}/${entry}`, import.meta.url), 'utf8')
      ])
    }
  }

  return sources
}

/** Returns components imported with `import type` that the template still renders. */
const typeOnlyRenderedComponents = (source: string): string[] => {
  const [, frontmatter = '', ...template] = source.split('---')
  const markup = template.join('---')
  const names: string[] = []

  for (const match of frontmatter.matchAll(/^import type (\w+) from '[^']+\.astro'/gmu)) {
    const name = match[1]

    if (name !== undefined && new RegExp(`<${name}[\\s/>]`, 'u').test(markup)) names.push(name)
  }

  return names
}

test('rendered components use value imports, not type-only imports', async () => {
  const offenders = (await readAstroSources())
    .map(([path, source]) => [path, typeOnlyRenderedComponents(source)] as const)
    .filter(([, names]) => names.length > 0)
    .map(([path, names]) => `${path}: ${names.join(', ')}`)

  expect(offenders).toEqual([])
})

test('detects a type-only import of a rendered component', () => {
  const source = "---\nimport type Inner from './Inner.astro'\n---\n<Inner />\n"

  expect(typeOnlyRenderedComponents(source)).toEqual(['Inner'])

  expect(typeOnlyRenderedComponents("---\nimport type Inner from './Inner.astro'\n---\n<div />\n")).toEqual([])
})
