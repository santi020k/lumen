import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createThemeBuilderTokens } from '../packages/core/dist/theme-builder.js'
import { createLumenThemePack } from '../packages/core/dist/theme-pack.js'
import { exportLumenThemePackNative } from '../packages/core/dist/theme-pack-native.js'

const repo = fileURLToPath(new URL('../', import.meta.url))
const target = process.argv[2]

assert.ok(['react-native', 'swiftui', 'compose'].includes(target), 'Choose react-native, swiftui or compose.')

const pack = createLumenThemePack({
  name: 'Native compilation fixture',
  rootFontSize: 20,
  brandGradient: {
    light: { angle: 135, stops: ['262 72% 52%', '245 67% 55%', '222 82% 46%'] },
    dark: { angle: 90.25, stops: ['262 90% 78%', '245 84% 75%', '222 96% 72%'] }
  },
  modes: {
    light: createThemeBuilderTokens({ hue: 210, scheme: 'light', radiusScale: 1.5, spacingScale: 1.25 }).tokens,
    dark: createThemeBuilderTokens({ hue: 210, scheme: 'dark', radiusScale: 2, borderWidth: 2 }).tokens
  }
})

const result = exportLumenThemePackNative(pack, target)
const temp = await mkdtemp(join(tmpdir(), 'lumen-theme-consumer-'))
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit' })

const writeCreateComposeFixtures = async app => {
  const { createLumenConfig, lumenCreateThemes } = await import('../packages/lumen/dist/create.js')
  const { planLumenProject } = await import('../packages/lumen/dist/create-project.js')
  const prefix = 'package com.example.lumen.starter\n'

  for (const theme of lumenCreateThemes.filter(value => value !== 'custom')) {
    for (const scheme of ['light', 'dark']) {
      const plan = await planLumenProject(createLumenConfig({ framework: 'compose', theme, scheme }))
      const starter = plan.files.find(file => file.path === 'LumenStarter.kt')

      assert.ok(starter?.source.startsWith(prefix), 'Review the generated Compose starter package.')

      const directory = join(app, 'app/src/main/kotlin/com/example/lumen/starter', theme, scheme)

      await mkdir(directory, { recursive: true })

      // Namespace fixtures independently; compile the exact generated imports and screen body.
      await writeFile(
        join(directory, 'LumenStarter.kt'),
        `package com.example.lumen.starter.${theme}.${scheme}\n${starter.source.slice(prefix.length)}`
      )
    }
  }
}

try {
  if (target === 'react-native') {
    const app = join(repo, 'apps/playground-react-native')
    const fixture = await mkdtemp(join(app, 'src/theme-pack-consumer-'))

    try {
      await writeFile(join(fixture, result.filename), result.source)

      await writeFile(
        join(fixture, 'Preview.tsx'),
        `import { LumenProvider } from '@santi020k/lumen-react-native/foundations'
import { lumenThemes } from './lumen-theme'
export const ThemePackPreview = ({ dark = false }: { dark?: boolean }) => (
  <LumenProvider theme={dark ? lumenThemes.dark : lumenThemes.light}>{null}</LumenProvider>
)
`
      )

      run('pnpm', ['run', 'typecheck'], app)
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  } else if (target === 'swiftui') {
    const sources = join(temp, 'Sources/ThemePackConsumer')

    await mkdir(sources, { recursive: true })

    await writeFile(join(sources, result.filename), result.source)

    // Serialize the quoted source path without shell interpolation.
    const path = JSON.stringify(repo)

    await writeFile(
      join(temp, 'Package.swift'),
      `// swift-tools-version: 6.0
import PackageDescription
let package = Package(name: "ThemePackConsumer", platforms: [.macOS(.v13)],
  dependencies: [.package(name: "LumenUI", path: ${path})],
  targets: [.target(name: "ThemePackConsumer", dependencies: [.product(name: "LumenUI", package: "LumenUI")])])
`
    )

    run('swift', ['build', '--package-path', temp, '--jobs', '2'], repo)
  } else {
    const paths = execFileSync('git', ['ls-files', '-z', '--', 'apps/playground-android'], {
      cwd: repo,
      encoding: 'utf8'
    })
      .split('\0')
      .filter(Boolean)

    assert.ok(paths.length, 'The Android playground source is required.')

    for (const path of paths) {
      const destination = join(temp, path)

      await mkdir(dirname(destination), { recursive: true })

      await copyFile(join(repo, path), destination)
    }

    await symlink(join(repo, 'packages'), join(temp, 'packages'), 'dir')

    const app = join(temp, 'apps/playground-android')
    const source = join(app, 'app/src/main/kotlin/com/santi020k/lumen/playground/compose', result.filename)

    await writeFile(source, `package com.santi020k.lumen.playground.compose\n\n${result.source}`)

    if (process.argv.includes('--include-create')) await writeCreateComposeFixtures(app)

    run(
      join(repo, 'packages/compose/gradlew'),
      ['-p', app, ':app:compileDebugKotlin', '--no-daemon', '--max-workers=2'],
      app
    )
  }

  process.stdout.write(`Generated ${target} theme source compiled against the current Lumen adapter.\n`)
} finally {
  await rm(temp, { recursive: true, force: true })
}
