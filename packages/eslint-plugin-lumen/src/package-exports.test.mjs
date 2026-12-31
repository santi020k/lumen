import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import {
  findPackageExports,
  hasInternalSegment,
  isExportedSubpath,
  lintDirectory,
  parseLumenSpecifier,
  suggestSubpath
} from './package-exports.js'

const reactExports = {
  '.': { import: './dist/index.js', types: './dist/index.d.ts' },
  './components/*': null,
  './components/button': { import: './dist/entries/button.js', types: './dist/entries/button.d.ts' },
  './icons': { import: './dist/icons.js', types: './dist/icons.d.ts' },
  './legacy/': './legacy/',
  './package.json': './package.json',
  './styles/*': './styles/*',
  './styles/components/*.css': './styles/components/*.css',
  './styles/private/*': null
}

describe('parseLumenSpecifier', () => {
  it('splits Lumen packages into name and subpath', () => {
    assert.deepEqual(parseLumenSpecifier('@santi020k/lumen'), { name: '@santi020k/lumen', subpath: '.' })
    assert.deepEqual(parseLumenSpecifier('@santi020k/lumen-react/icons'), {
      name: '@santi020k/lumen-react',
      subpath: './icons'
    })
  })

  it('drops bundler queries', () => {
    assert.deepEqual(parseLumenSpecifier('@santi020k/lumen-react/styles/components/card.css?url'), {
      name: '@santi020k/lumen-react',
      subpath: './styles/components/card.css'
    })
  })

  it('ignores other packages, including look-alike names', () => {
    for (const specifier of ['react', './dist/index.js', '@santi020k/lumens/dist/a.js', '@santi020k/theme/site.css']) {
      assert.equal(parseLumenSpecifier(specifier), undefined)
    }
  })
})

describe('isExportedSubpath', () => {
  it('accepts exact keys and patterns', () => {
    for (const subpath of ['.', './icons', './components/button', './styles/components/card.css', './legacy/a.js']) {
      assert.equal(isExportedSubpath(reactExports, subpath), true, subpath)
    }
  })

  it('rejects paths outside the exports and null exclusions', () => {
    for (const subpath of ['./dist/index.js', './components/card', './styles/private/x.css', './src/index.ts']) {
      assert.equal(isExportedSubpath(reactExports, subpath), false, subpath)
    }
  })

  it('treats a string, an array or a condition object as a root-only export', () => {
    for (const exportsField of ['./index.js', ['./index.js'], { import: './index.js' }]) {
      assert.equal(isExportedSubpath(exportsField, '.'), true)
      assert.equal(isExportedSubpath(exportsField, './index.js'), false)
    }
  })

  it('rejects a malformed exports field', () => {
    assert.equal(isExportedSubpath(null, '.'), false)
    assert.equal(isExportedSubpath(7, '.'), false)
  })

  it('stays linear on long adversarial subpaths', () => {
    const subpath = `./styles/${'a/'.repeat(50_000)}x.css`
    const started = performance.now()

    assert.equal(isExportedSubpath(reactExports, subpath), true)
    assert.equal(hasInternalSegment(`./${'x/'.repeat(50_000)}y`), false)
    assert.ok(performance.now() - started < 1000)
  })
})

describe('suggestSubpath', () => {
  it('maps build output to the public entry it came from', () => {
    assert.equal(suggestSubpath(reactExports, './dist/index.js'), '.')
    assert.equal(suggestSubpath(reactExports, './dist/icons.js'), './icons')
    assert.equal(suggestSubpath(reactExports, './src/icons.ts'), './icons')
  })

  it('suggests nothing when no export matches', () => {
    assert.equal(suggestSubpath(reactExports, './dist/entries/card.js'), undefined)
    assert.equal(suggestSubpath(reactExports, './components/card'), undefined)
  })
})

describe('hasInternalSegment', () => {
  it('flags implementation folders anywhere in the subpath', () => {
    for (const subpath of ['./dist/index.js', './src/a.ts', './components/internal/x', './styles/../dist/a.css']) {
      assert.equal(hasInternalSegment(subpath), true, subpath)
    }
  })

  it('leaves public-looking paths alone', () => {
    for (const subpath of ['.', './icons', './styles/components/build.css', './components/Distance']) {
      assert.equal(hasInternalSegment(subpath), false, subpath)
    }
  })
})

describe('findPackageExports', () => {
  it('walks up node_modules folders and rereads a changed manifest', () => {
    const root = mkdtempSync(join(tmpdir(), 'lumen-eslint-'))

    try {
      const packageDirectory = join(root, 'node_modules', '@santi020k', 'lumen-react')
      const nested = join(root, 'apps', 'web', 'src')

      mkdirSync(packageDirectory, { recursive: true })
      mkdirSync(nested, { recursive: true })
      writeFileSync(join(packageDirectory, 'package.json'), JSON.stringify({ exports: { '.': './a.js' } }))

      assert.deepEqual(findPackageExports('@santi020k/lumen-react', nested)?.exports, { '.': './a.js' })
      assert.equal(findPackageExports('@santi020k/lumen-astro', nested), undefined)

      writeFileSync(join(packageDirectory, 'package.json'), JSON.stringify({ name: 'no-exports' }))
      // Move the mtime explicitly so file systems with coarse timestamps still see a change.
      const later = new Date(Date.now() + 5000)

      utimesSync(join(packageDirectory, 'package.json'), later, later)

      assert.equal(findPackageExports('@santi020k/lumen-react', nested), undefined)
    } finally {
      rmSync(root, { force: true, recursive: true })
    }
  })
})

describe('lintDirectory', () => {
  it('starts from the linted file, or the working directory for virtual files', () => {
    assert.equal(lintDirectory({ cwd: '/work', filename: '/work/src/page.ts' }), '/work/src')
    assert.equal(lintDirectory({ cwd: '/work', filename: '<input>' }), '/work')
    assert.equal(
      lintDirectory({ cwd: '/work', filename: '/work/README.md/0.js', physicalFilename: '/work/README.md' }),
      '/work'
    )
  })
})
