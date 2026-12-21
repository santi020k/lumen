import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

// The broad web smoke installs with --legacy-peer-deps. Exercise this adapter separately
// so an incompatible Lumen React peer fails the install, including on a partial release.
export const checkHookFormConsumer = async ({ archives, publishedPackageSpecs, temporaryRoot, run }) => {
  const adapter = archives.find(path => basename(path).startsWith('santi020k-lumen-react-hook-form-'))

  if (!adapter) return

  const peers = [
    ...archives.filter(path => /^santi020k-lumen-(?:react|core)-\d/u.test(basename(path))),
    ...publishedPackageSpecs.filter(spec => /^@santi020k\/lumen-(?:react|core)@/u.test(spec))
  ]

  assert.equal(peers.length, 2, 'Install the matching React and Core packages')

  const directory = join(temporaryRoot, 'hook-form')

  await mkdir(directory)

  await writeFile(
    join(directory, 'package.json'),
    JSON.stringify({
      name: 'lumen-hook-form-smoke',
      private: true,
      type: 'module',
      // Keep the smoke fixture's React and renderer versions aligned throughout the graph.
      overrides: { react: '19.2.3', 'react-dom': '19.2.3' }
    })
  )

  run(
    'npm',
    [
      'install',
      '--ignore-scripts',
      '--strict-peer-deps',
      '--no-audit',
      '--no-fund',
      adapter,
      ...peers,
      'react@19.2.3',
      'react-dom@19.2.3',
      'react-hook-form@7.89.0',
      'motion@14.6.0',
      '@types/node@26.6.4',
      '@types/react@19.2.18',
      '@types/react-dom@19.2.7',
      'typescript@6.0.3'
    ],
    directory
  )

  const manifest = JSON.parse(
    await readFile(join(directory, 'node_modules/@santi020k/lumen-react-hook-form/package.json'), 'utf8')
  )

  assert.equal(manifest.peerDependencies['@santi020k/lumen-react'], '^7.0.0')

  await writeFile(
    join(directory, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
        jsx: 'react-jsx',
        outDir: 'dist',
        types: ['node']
      },
      include: ['fixture.tsx']
    })
  )

  await writeFile(
    join(directory, 'fixture.tsx'),
    `import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { useForm } from 'react-hook-form'
import {
  LumenAmountFieldController, LumenDatePickerController, LumenInputOTPController,
  LumenListBoxController, LumenSelectController
} from '@santi020k/lumen-react-hook-form'

const Fixture = () => {
  const { control } = useForm({ defaultValues: {
    amount: '1234.50', date: '2026-11-05', code: '123456', role: 'engineer', members: ['amina']
  } })
  return <form>
    <LumenAmountFieldController control={control} name="amount" locale="en-US" />
    <LumenDatePickerController control={control} name="date" />
    <LumenInputOTPController control={control} name="code" length={6} />
    <LumenSelectController control={control} name="role" options={[{ label: 'Engineer', value: 'engineer' }]} />
    <LumenListBoxController control={control} name="members" multiple options={[{ label: 'Amina', value: 'amina' }]} />
  </form>
}
const markup = renderToStaticMarkup(<Fixture />)
for (const name of ['amount', 'date', 'code', 'role', 'members']) assert.ok(markup.includes('name="' + name + '"'))
assert.ok(markup.includes('value="1234.50"'))
assert.ok(markup.includes('value="2026-11-05"'))
assert.ok(markup.includes('value="123456"'))
assert.ok(markup.includes('<option value="engineer" selected="">Engineer</option>'))
assert.ok(markup.includes('<option value="amina" selected="">Amina</option>'))
console.log('Packed React Hook Form supports the Lumen 7 peer, types and rendered values.')
`
  )

  run(process.execPath, [join(directory, 'node_modules/typescript/bin/tsc'), '--project', 'tsconfig.json'], directory)

  const output = run(process.execPath, ['dist/fixture.js'], directory)

  assert.match(output, /supports the Lumen 7 peer, types and rendered values/)

  process.stdout.write(output)
}
