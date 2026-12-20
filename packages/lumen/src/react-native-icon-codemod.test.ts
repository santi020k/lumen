import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { formatIconCodemod, runIconCodemod } from './react-native-icon-codemod.js'

const adapter = '@santi020k/lumen-react-native'
const rootImport = `import { LumenIcon, LumenIconButton } from '${adapter}'`
let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lumen-icons-'))

  const installed = join(root, 'node_modules', adapter)
  const graphics = join(installed, 'dist', 'static-icons')

  await mkdir(graphics, { recursive: true })
  await writeFile(
    join(installed, 'package.json'),
    JSON.stringify({
      name: adapter,
      exports: {
        './icons/*': { types: './dist/static-icons/*.generated.d.ts', import: './dist/static-icons/*.generated.js' }
      }
    })
  )
  await writeFile(join(graphics, 'search.generated.d.ts'), 'export { LumenSearchIconGraphic };')
  await writeFile(join(graphics, 'brand-github.generated.d.ts'), 'export { LumenBrandGithubIconGraphic };')
  await writeFile(
    join(graphics, 'link-2.generated.d.ts'),
    "export { LumenLinkHorizontalIconGraphic as LumenLink2IconGraphic } from './link-horizontal.generated.js';"
  )
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('React Native icon codemod', () => {
  it('previews and applies once, preserving directives, comments, aliases and line endings', async () => {
    const path = join(root, 'App.tsx')
    const directive = '\uFEFF"use client";'
    const imports = `import { LumenIcon as Icon, LumenIconButton } from "${adapter}";`
    const source = [
      directive,
      imports,
      'const search = <Icon name="search" />;',
      'const button = <LumenIconButton label="Go" name={ /* keep */ "search" } />;',
      ''
    ].join('\r\n')

    await writeFile(path, source)
    const preview = await runIconCodemod(root)

    expect(preview.mode).toBe('preview')
    expect(preview.changes.map(change => change.line)).toEqual([3, 4])
    expect(preview.skipped).toEqual([])
    expect(formatIconCodemod(preview)).toContain('App.tsx:3  search → icon={LumenSearchIconGraphic}')
    expect(await readFile(path, 'utf8')).toBe(source)

    const applied = await runIconCodemod(root, true)

    expect(applied).toEqual({ ...preview, mode: 'apply' })
    expect(await readFile(path, 'utf8')).toBe(
      [
        directive,
        `import { LumenSearchIconGraphic } from "${adapter}/icons/search";`,
        imports,
        'const search = <Icon icon={LumenSearchIconGraphic} />;',
        'const button = <LumenIconButton label="Go" icon={ /* keep */ LumenSearchIconGraphic } />;',
        ''
      ].join('\r\n')
    )
    expect((await runIconCodemod(root, true)).changes).toEqual([])
  })

  it('uses the installed export, reuses a graphic alias and avoids shadowed names', async () => {
    const path = join(root, 'Item.jsx')
    const source = [
      `import * as UI from '${adapter}'`,
      `import { LumenSearchIconGraphic as Find } from '${adapter}/icons/search'`,
      'const one = <UI.LumenIcon name="search" />',
      'const two = Find => <UI.LumenIcon name="search" />',
      'const three = LumenLink2IconGraphic => <UI.LumenIconButton name="link-2" />',
      'const four = <UI.LumenIcon name="brand:github"></UI.LumenIcon>'
    ].join('\n')

    await writeFile(path, source)
    const result = await runIconCodemod(root, true)
    const updated = await readFile(path, 'utf8')

    expect(result.changes).toHaveLength(3)
    expect(result.skipped).toMatchObject([{ line: 4 }])
    expect(result.skipped[0]?.reason).toContain('shadowed')
    expect(updated.split('/icons/search')).toHaveLength(2)
    expect(updated).toContain('<UI.LumenIcon icon={Find} />')
    expect(updated).toContain('Find => <UI.LumenIcon name="search" />')
    expect(updated).toContain(
      `import { LumenLink2IconGraphic as LumenLink2IconGraphic2 } from '${adapter}/icons/link-2'`
    )
    expect(updated).toContain('<UI.LumenIconButton icon={LumenLink2IconGraphic2} />')
    expect(updated).toContain(`import { LumenBrandGithubIconGraphic } from '${adapter}/icons/brand-github'`)
    expect(updated).toContain('<UI.LumenIcon icon={LumenBrandGithubIconGraphic}></UI.LumenIcon>')
  })

  it('ignores unrelated components, type-only imports, shadowed bindings and runtime catalog imports', async () => {
    const path = join(root, 'Other.tsx')
    const source = [
      rootImport,
      `import * as UI from '${adapter}'`,
      `import { LumenIcon as NamedIcon } from '${adapter}/icons'`,
      `import type { LumenIcon as TypeIcon } from '${adapter}'`,
      `import { type LumenIcon as AlsoType } from '${adapter}'`,
      "import { LumenIcon as Other } from 'other'",
      'const first = LumenIcon => <LumenIcon name="search" />',
      'const second = UI => <UI.LumenIconButton name="search" />',
      'const third = <Other name="search" />',
      'const fourth = <NamedIcon name="search" />',
      'const fifth = <TypeIcon name="search" />',
      'const sixth = <AlsoType name="search" />',
      'const example = \'<LumenIcon name="search" />\'',
      '// <LumenIconButton name="search" />'
    ].join('\n')

    await writeFile(path, source)
    expect(await runIconCodemod(root, true)).toMatchObject({ changes: [], skipped: [] })
    expect(await readFile(path, 'utf8')).toBe(source)
  })

  it('reports dynamic, conflicting and unknown names without altering the original JSX', async () => {
    const path = join(root, 'Manual.js')
    const source = [
      rootImport,
      'const first = <LumenIcon name={selection} />',
      'const second = <LumenIcon name="search" icon={Graphic} />',
      'const third = <LumenIcon {...props} name="search" />',
      'const fourth = <LumenIconButton name="missing" />',
      'const fifth = <LumenIcon name="../search" />',
      'const sixth = <LumenIcon name="search" name="search" />',
      `const last = <LumenIcon name="${'a-'.repeat(50_000)}!" />`
    ].join('\n')

    await writeFile(path, source)
    const report = await runIconCodemod(root, true)

    expect(report.changes).toEqual([])
    expect(report.skipped.map(item => item.line)).toEqual([2, 3, 4, 5, 6, 7, 8])
    expect(formatIconCodemod(report)).toContain(`${adapter}/icons`)
    expect(await readFile(path, 'utf8')).toBe(source)
  })

  it('converts a literal alongside a runtime name without moving the component to the catalog', async () => {
    const path = join(root, 'Mixed.tsx')
    const dynamic = 'const dynamic = <LumenIcon name={selected} />'

    await writeFile(path, [rootImport, dynamic, 'const fixed = <LumenIcon name={`search`} />'].join('\n'))

    const report = await runIconCodemod(root, true)

    expect(report.changes).toMatchObject([{ line: 3, name: 'search' }])
    expect(report.skipped).toMatchObject([{ line: 2 }])
    expect(await readFile(path, 'utf8')).toContain(
      [rootImport, dynamic, 'const fixed = <LumenIcon icon={LumenSearchIconGraphic} />'].join('\n')
    )
  })

  it('skips malformed files, dependencies, generated directories and symbolic links', async () => {
    const broken = join(root, 'Broken.tsx')
    const original = join(root, 'dist', 'App.tsx')
    const source = `${rootImport}\nconst icon = <LumenIcon name="search" />`

    await mkdir(join(root, 'dist'))
    await writeFile(broken, `${source}\nconst =`)
    await writeFile(original, source)
    await writeFile(join(root, 'node_modules', 'other.jsx'), source)
    await symlink(original, join(root, 'Link.tsx'))

    const report = await runIconCodemod(root, true)

    expect(report.changes).toEqual([])
    expect(report.skipped).toMatchObject([{ file: 'Broken.tsx', line: 3 }])
    expect(report.skipped[0]?.reason).toContain('syntax')
    expect(await readFile(broken, 'utf8')).toBe(`${source}\nconst =`)
    expect(await readFile(original, 'utf8')).toBe(source)
  })
})
