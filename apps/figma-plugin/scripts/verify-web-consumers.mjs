import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

import { build } from 'esbuild'

import { lumenCss } from './lumen-css.mjs'

const typecheck = async consumer => {
  await writeFile(
    join(consumer, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        allowJs: true,
        checkJs: true,
        skipLibCheck: true,
        types: [],
        lib: ['ES2022', 'DOM']
      },
      include: ['*.tsx', '*.js', '*.d.ts']
    })
  )

  await writeFile(join(consumer, 'styles.d.ts'), 'declare module "*.css" {}\n')

  const tsc = spawnSync(process.execPath, [join(consumer, 'node_modules/typescript-7/bin/tsc'), '-p', consumer], {
    cwd: consumer,
    stdio: 'inherit'
  })

  if (tsc.error) throw tsc.error

  if (tsc.status !== 0) throw new Error(`Generated consumer failed strict typechecking in ${consumer}.`)
}

const manifests = {
  react: {
    current: import.meta.resolve('@santi020k/lumen-react/package.json'),
    v6: import.meta.resolve('lumen-react-v6/package.json'),
    v7: import.meta.resolve('lumen-react-v7/package.json'),
    'v7.1': import.meta.resolve('lumen-react-v7-1/package.json'),
    baseline: import.meta.resolve('lumen-react-v5/package.json'),
    legacy: import.meta.resolve('lumen-react-v4/package.json')
  },
  elements: {
    current: import.meta.resolve('@santi020k/lumen-elements/package.json'),
    v6: import.meta.resolve('lumen-elements-v6/package.json'),
    v7: import.meta.resolve('lumen-elements-v7/package.json'),
    'v7.1': import.meta.resolve('lumen-elements-v7-1/package.json'),
    baseline: import.meta.resolve('lumen-elements-v5/package.json'),
    legacy: import.meta.resolve('lumen-elements-v4/package.json')
  }
}

const verifiedAdapter = async (platform, pkg, source, expected) => {
  const adapter = dirname(fileURLToPath(manifests[platform][source]))
  const installed = JSON.parse(await readFile(join(adapter, 'package.json'), 'utf8'))

  assert.equal(installed.name, pkg, 'The consumer must resolve the intended adapter package.')

  if (installed.version !== expected) throw new Error(`Expected ${pkg}@${expected}, found ${installed.version}`)

  return adapter
}

// Pin prior releases to their published adapters and check the candidate in this workspace.
export const webConsumerAdapters = async (platform, version) => {
  const pkg = `@santi020k/lumen-${platform}`

  // The two v6 selections share one contract. Exercise both against its published floor.
  if (version === '6.0.0' || version === '6.2.0')
    return [{ adapter: await verifiedAdapter(platform, pkg, 'v6', '6.0.0'), version: '6.0.0', scope: 'baseline' }]

  if (version === '7.0.0')
    return [{ adapter: await verifiedAdapter(platform, pkg, 'v7', version), version, scope: 'baseline' }]

  if (version === '7.1.0')
    return [{ adapter: await verifiedAdapter(platform, pkg, 'v7.1', version), version, scope: 'baseline' }]

  if (version === '7.2.0')
    return [{ adapter: await verifiedAdapter(platform, pkg, 'current', version), version, scope: 'workspace' }]

  if (version !== '5.0.0' && version !== '4.4.0') throw new Error(`Unsupported Lumen export target: ${version}`)

  const legacy = version === '4.4.0'
  const expected = legacy ? '4.3.0' : '5.0.0'
  const baseline = await verifiedAdapter(platform, pkg, legacy ? 'legacy' : 'baseline', expected)
  const adapters = [{ adapter: baseline, version: expected, scope: 'baseline' }]

  if (!legacy) {
    const workspace = JSON.parse(
      await readFile(new URL(`../../../packages/${platform}/package.json`, import.meta.url), 'utf8')
    )
    const candidate = await verifiedAdapter(platform, pkg, 'current', workspace.version)

    adapters.push({ adapter: candidate, version: workspace.version, scope: 'workspace' })
  }

  return adapters
}

const checkStaticExport = async (compiled, result, react, out) => {
  const catalog = Object.keys(compiled.metafile.inputs).filter(path =>
    /(?:lumen-|packages\/)(?:react|elements)\/dist\/(?:index|define)\.js$/u.test(path)
  )

  assert.deepEqual(catalog, [], 'Static exports must avoid the adapter catalog.')

  if (react) assert(!result.code.includes('use client'), 'Static React exports must remain server-compatible.')
  else {
    const bytes = gzipSync(await readFile(join(out, 'app.js')), { level: 9 }).length

    assert(bytes < 12_000, `Static Elements export exceeds its JavaScript budget: ${bytes} gzip bytes.`)

    process.stdout.write(`Static Elements export: ${bytes} gzip JavaScript bytes.\n`)
  }
}

const verifyWebConsumer = async ({
  version,
  root,
  fixture,
  selection,
  analyzeSelection,
  linkDependency,
  scenario,
  platform,
  adapter,
  installedVersion,
  scope
}) => {
  const legacy = version === '4.4.0'
  const pkg = `@santi020k/lumen-${platform}`
  const segments = scope === 'workspace' ? ['workspace', platform, scenario] : [platform, scenario]
  const consumer = join(fixture, 'consumers', ...segments)
  const modules = join(consumer, 'node_modules')
  const out = join(fixture, 'dist', ...segments)

  await mkdir(out, { recursive: true })

  await linkDependency(modules, pkg, adapter)

  // `typescript-7` is the TypeScript 7 compiler; the workspace's `typescript` is TypeScript 6 for API consumers.
  for (const name of ['react', 'react-dom', '@types/react', '@types/react-dom', 'typescript-7']) {
    await linkDependency(modules, name, join(root, 'node_modules', name))
  }

  // The interactive v6 and v7 consumers also exercise santi020k Mono (Elements) and a generated palette
  // (React). The React 7.1 and 7.2 consumers apply that palette over the Dots theme introduced in 7.1.
  const current = (version.startsWith('6.') || version.startsWith('7.')) && !scenario
  const dots = version === '7.1.0' || version === '7.2.0'
  let target = { platform, version, appearance: legacy ? 'santi020k-dark' : 'paper' }

  if (current && platform === 'elements') target = { ...target, appearance: 'santi020k-mono-dark' }

  if (current && platform === 'react') target = { ...target, ...(dots ? { appearance: 'dots' } : {}), palette: 'field' }

  const result = analyzeSelection(selection, target)
  const react = platform === 'react'

  await writeFile(join(consumer, 'lumen-setup.js'), result.layout)

  await writeFile(join(consumer, react ? 'LumenSelection.tsx' : 'LumenSelection.html'), result.code)

  const entry = react ? 'main.tsx' : 'lumen-setup.js'

  if (react) {
    await writeFile(
      join(consumer, entry),
      `import './lumen-setup.js'
import { createRoot } from 'react-dom/client'
import LumenSelection from './LumenSelection'
const root = document.getElementById('root')
if (!root) throw new Error('Missing React root')
createRoot(root).render(<LumenSelection />)
`
    )
  }

  await typecheck(consumer)

  const compiled = await build({
    absWorkingDir: consumer,
    entryPoints: [entry],
    outfile: join(out, 'app.js'),
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    loader: { '.woff2': 'dataurl' }, // cspell:word dataurl
    minify: scenario === 'static',
    metafile: true,
    plugins: [lumenCss],
    define: { 'process.env.NODE_ENV': '"production"' }
  })

  if (scenario === 'static') await checkStaticExport(compiled, result, react, out)

  await writeFile(
    join(out, 'index.html'),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lumen ${platform} consumer</title><link rel="stylesheet" href="./app.css"></head><body><main>${react ? '<div id="root"></div>' : result.code}</main><script type="module" src="./app.js"></script></body></html>`
  )

  process.stdout.write(
    `Built and typechecked generated ${pkg}@${installedVersion} ${scope} consumer for Lumen ${version}.\n`
  )
}

export const verifyWebConsumers = async options => {
  for (const platform of ['react', 'elements']) {
    for (const { adapter, version: installedVersion, scope } of await webConsumerAdapters(platform, options.version)) {
      await verifyWebConsumer({ ...options, platform, adapter, installedVersion, scope })
    }
  }
}
