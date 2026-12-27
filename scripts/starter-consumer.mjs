import assert from 'node:assert/strict'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

const applications = ['saas', 'finance', 'productivity', 'commerce', 'ai', 'desktop']
const settings = {
  'react-native': [
    'App.tsx',
    'src/settings/ProfileForm.tsx',
    'src/settings/SettingsScreens.tsx',
    'src/settings/profile.ts'
  ],
  swiftui: [
    'Package.swift',
    'Sources/LumenStarter/StarterView.swift',
    'Sources/LumenStarter/ProfileFormView.swift',
    'Sources/LumenStarter/SettingsRootView.swift',
    'Sources/LumenStarter/SettingsScreens.swift',
    'Sources/LumenStarter/Profile.swift'
  ],
  compose: [
    'lumen-dependency.gradle.kts',
    'LumenStarter.kt',
    'ProfileForm.kt',
    'SettingsScreens.kt',
    'SettingsModel.kt'
  ]
}

const readManifest = async directory => JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))

export const checkStarterConsumer = async ({
  archives,
  publishedPackageSpecs,
  consumerDirectory,
  temporaryRoot,
  run
}) => {
  const cli = join(consumerDirectory, 'node_modules/@santi020k/lumen/bin/lumen.mjs')
  const root = join(temporaryRoot, 'starters')
  await mkdir(root)

  const generate = async (framework, template, required) => {
    const directory = join(root, template === 'settings' ? framework : template)
    const args = [cli, 'create', '--framework', framework, '--template', template, '--cwd', directory, '--json']
    const preview = JSON.parse(run(process.execPath, [...args, '--dry-run'], root))
    await assert.rejects(access(directory), { code: 'ENOENT' })
    const created = JSON.parse(run(process.execPath, args, root))
    assert.deepEqual(created.added.toSorted(), preview.plan.files.toSorted())
    await Promise.all(created.added.map(path => access(join(directory, path))))
    for (const path of required) {
      assert.ok(created.plan.files.includes(path), `${framework}/${template} omitted ${path}`)
      assert.ok((await readFile(join(directory, path), 'utf8')).trim(), `Empty ${path}`)
    }
    return directory
  }

  for (const [framework, required] of Object.entries(settings)) {
    await generate(framework, 'settings', required)
  }

  // Share a clean install only when all six generated dependency sets agree. Keep Next,
  // Astro and the repository outside the resolution path so they cannot mask missing imports.
  const directories = []
  for (const template of applications) {
    const directory = await generate('react', template, [
      'src/main.tsx',
      'src/application.css',
      `src/lumen/${template}.tsx`
    ])
    directories.push(directory)
  }
  const { dependencies, devDependencies } = await readManifest(join(root, 'saas'))
  for (const directory of directories) {
    const manifest = await readManifest(directory)
    assert.deepEqual(manifest.dependencies, dependencies)
    assert.deepEqual(manifest.devDependencies, devDependencies)
  }

  // Partial releases use the published pin for whichever adapter was not packed.
  for (const adapter of ['core', 'react']) {
    const name = `@santi020k/lumen-${adapter}`
    const installed = await readManifest(join(consumerDirectory, 'node_modules', name))
    assert.equal(dependencies[name], installed.version, `Stale starter pin for ${name}`)
    const archive = archives.find(path => basename(path) === `santi020k-lumen-${adapter}-${installed.version}.tgz`)
    if (publishedPackageSpecs.includes(`${name}@${installed.version}`)) continue

    assert.ok(archive, `Missing local archive for ${name}`)
    dependencies[name] = `file:${archive}`
  }

  await writeFile(join(root, 'package.json'), JSON.stringify({ private: true, dependencies, devDependencies }))
  run('npm', ['install', '--ignore-scripts', '--strict-peer-deps', '--no-audit', '--no-fund'], root)
  for (const directory of directories) {
    run('npm', ['run', 'build'], directory)
    const html = await readFile(join(directory, 'dist/index.html'), 'utf8')
    assert.match(html, /<script[^>]+src="[^"]+\.js"/u)
    assert.match(html, /<link[^>]+href="[^"]+\.css"/u)
  }
  for (const icon of ['icon.png', 'icon.ico']) {
    assert.ok((await readFile(join(root, 'desktop/src-tauri/icons', icon))).length > 0)
  }
  return join(root, 'desktop/src-tauri/icons/icon.png')
}
