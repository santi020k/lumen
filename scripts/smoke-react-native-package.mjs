import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const repositoryRoot = resolve(import.meta.dirname, '..')
const corePackageDirectory = join(repositoryRoot, 'packages', 'core')
const packageDirectory = join(repositoryRoot, 'packages', 'react-native')
const coreManifest = JSON.parse(await readFile(join(corePackageDirectory, 'package.json'), 'utf8'))
const sourceManifest = JSON.parse(await readFile(join(packageDirectory, 'package.json'), 'utf8'))
const temporaryRoot = await mkdtemp(join(tmpdir(), 'lumen-react-native-consumer-'))
const coreArchiveDirectory = join(temporaryRoot, 'core-archive')
const packageArchiveDirectory = join(temporaryRoot, 'package-archive')
const consumerDirectory = join(temporaryRoot, 'consumer')

const run = (command, arguments_, cwd = repositoryRoot) => {
  const result = spawnSync(command, arguments_, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe'
  })

  if (result.status !== 0) {
    process.stderr.write(result.stdout)

    process.stderr.write(result.stderr)

    throw new Error(`${command} ${arguments_.join(' ')} failed with status ${result.status}`)
  }

  return result.stdout
}

try {
  await Promise.all([
    mkdir(coreArchiveDirectory, { recursive: true }),
    mkdir(packageArchiveDirectory, { recursive: true }),
    mkdir(consumerDirectory, { recursive: true })
  ])

  run('pnpm', ['pack', '--pack-destination', coreArchiveDirectory], corePackageDirectory)

  run('pnpm', ['pack', '--pack-destination', packageArchiveDirectory], packageDirectory)

  const coreArchives = (await readdir(coreArchiveDirectory)).filter(name => name.endsWith('.tgz'))
  const packageArchives = (await readdir(packageArchiveDirectory)).filter(name => name.endsWith('.tgz'))

  assert.equal(coreArchives.length, 1, 'Expected one Core package archive')

  assert.equal(packageArchives.length, 1, 'Expected one React Native package archive')

  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify({ name: 'lumen-react-native-consumer-smoke', private: true, type: 'module' }, null, 2)}\n`
  )

  run(
    'npm',
    [
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      join(coreArchiveDirectory, coreArchives[0]),
      join(packageArchiveDirectory, packageArchives[0]),
      '@types/react@19.2.18',
      'react@19.3.0',
      'react-native@0.86.2',
      'react-native-svg@15.15.4',
      'typescript@6.0.3'
    ],
    consumerDirectory
  )

  const installedPackageDirectory = join(consumerDirectory, 'node_modules', '@santi020k', 'lumen-react-native')

  const installedCoreDirectory = join(consumerDirectory, 'node_modules', '@santi020k', 'lumen-core')

  const installedManifest = JSON.parse(await readFile(join(installedPackageDirectory, 'package.json'), 'utf8'))

  const installedCoreManifest = JSON.parse(await readFile(join(installedCoreDirectory, 'package.json'), 'utf8'))

  assert.equal(installedManifest.version, sourceManifest.version)

  assert.equal(installedCoreManifest.version, coreManifest.version)

  assert.deepEqual(installedManifest.peerDependencies, sourceManifest.peerDependencies)

  assert.deepEqual(installedManifest.peerDependenciesMeta, sourceManifest.peerDependenciesMeta)

  assert.equal(installedManifest.exports['./datetime'].import, './dist/datetime.js')
  assert.equal(installedManifest.exports['./icons'].import, './dist/icons.js')
  assert.equal(installedManifest.exports['./phone'].import, './dist/phone.js')

  await Promise.all([
    access(join(installedPackageDirectory, 'dist', 'datetime.d.ts')),
    access(join(installedPackageDirectory, 'dist', 'datetime.js')),
    access(join(installedPackageDirectory, 'dist', 'index.js')),
    access(join(installedPackageDirectory, 'dist', 'index.d.ts')),
    access(join(installedPackageDirectory, 'dist', 'icons.js')),
    access(join(installedPackageDirectory, 'dist', 'icons.d.ts')),
    access(join(installedPackageDirectory, 'dist', 'phone.js')),
    access(join(installedPackageDirectory, 'dist', 'phone.d.ts')),
    access(join(installedPackageDirectory, 'AGENTS.md')),
    access(join(installedPackageDirectory, 'LICENSE')),
    access(join(installedPackageDirectory, 'README.md')),
    access(join(installedPackageDirectory, 'THIRD_PARTY_NOTICES.md')),
    access(join(installedPackageDirectory, 'FONT_NOTICES.md')),
    access(join(installedPackageDirectory, 'dist', 'fonts.js')),
    access(join(installedPackageDirectory, 'fonts', 'BricolageGrotesque.ttf')),
    access(join(installedPackageDirectory, 'fonts', 'Geist.ttf')),
    access(join(installedPackageDirectory, 'fonts', 'Inter.ttf')),
    access(join(installedPackageDirectory, 'fonts', 'Manrope.ttf')),
    access(join(installedPackageDirectory, 'fonts', 'Montserrat.ttf'))
  ])

  // Metro resolves the font assets relative to the compiled module, so the packed layout must keep them reachable.
  const packedFonts = await readFile(join(installedPackageDirectory, 'dist', 'theme-fonts.js'), 'utf8')

  for (const file of ['BricolageGrotesque.ttf', 'Geist.ttf', 'Inter.ttf', 'Manrope.ttf', 'Montserrat.ttf']) {
    assert.ok(packedFonts.includes(`'../fonts/${file}'`), `dist/theme-fonts.js must reference ../fonts/${file}`)
  }

  // The foundations entry draws brand gradients with the platform background image, not an SVG renderer.
  const packedBrandFill = await readFile(join(installedPackageDirectory, 'dist', 'brand-fill.js'), 'utf8')

  assert.ok(
    packedBrandFill.includes('experimental_backgroundImage'),
    'dist/brand-fill.js must set the background image'
  )
  assert.ok(!packedBrandFill.includes('react-native-svg'), 'dist/brand-fill.js must not import react-native-svg')

  await assert.rejects(
    access(join(consumerDirectory, 'node_modules', '@react-native-community', 'datetimepicker', 'package.json')),
    { code: 'ENOENT' },
    'The root React Native consumer must not install the optional datetime picker'
  )

  await writeFile(
    join(consumerDirectory, 'tsconfig.json'),
    `${JSON.stringify(
      {
        compilerOptions: {
          exactOptionalPropertyTypes: true,
          jsx: 'react-jsx',
          lib: ['ES2022'],
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          noEmit: true,
          noUncheckedIndexedAccess: true,
          skipLibCheck: true,
          strict: true,
          target: 'ES2022',
          verbatimModuleSyntax: true
        },
        include: ['index.tsx']
      },
      null,
      2
    )}\n`
  )

  await writeFile(
    join(consumerDirectory, 'index.tsx'),
    `import { type ReactElement, useState } from 'react'

import {
  LumenButton,
  LumenProvider,
  LumenThemeScope,
  LumenSurface,
  LumenText,
  LumenTextField,
  LumenToggle,
  type LumenThemeBrandGradient,
  type LumenThemeElevation
} from '@santi020k/lumen-react-native'
import { type LumenDateRangeValue } from '@santi020k/lumen-react-native/datetime'
import { LumenButton as FoundationButton } from '@santi020k/lumen-react-native/foundations'
import { LumenIcon as GraphicIcon, type LumenIconGraphicProps } from '@santi020k/lumen-react-native/graphics'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'
import { LumenBrandGithubIconGraphic } from '@santi020k/lumen-react-native/icons/brand-github'
import { LumenIcon as NamedIcon, type LumenIconName } from '@santi020k/lumen-react-native/icons'
import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountry,
  LumenPhoneInput,
  type LumenPhoneNumber
} from '@santi020k/lumen-react-native/phone'

import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'
import { classicTheme } from '@santi020k/lumen-react-native/themes/classic'
import { luminousTheme } from '@santi020k/lumen-react-native/themes/luminous'
import { signalTheme } from '@santi020k/lumen-react-native/themes/signal'
import { studioTheme } from '@santi020k/lumen-react-native/themes/studio'
import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'
import { dotsTheme } from '@santi020k/lumen-react-native/themes/dots'
import { voltageTheme } from '@santi020k/lumen-react-native/themes/voltage'
import { type LumenFontAsset, lumenThemeFonts, lumenThemeFontSources } from '@santi020k/lumen-react-native/fonts'
import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'

const SearchGraphic = ({ size }: LumenIconGraphicProps): ReactElement => <LumenText>{size}</LumenText>
const themeFonts: Record<string, LumenFontAsset> = lumenThemeFontSources(luminousTheme, voltageTheme, signalTheme, studioTheme, auraTheme, dotsTheme)
const studioFlatCards: true = studioTheme.flatCards
const auraElevation: LumenThemeElevation = auraTheme.elevation
const auraGradient: LumenThemeBrandGradient = auraTheme.brandGradient
const geistWeights: readonly [number, number] = lumenThemeFonts.geist.weights
const manropeWeights: readonly [number, number] = lumenThemeFonts.manrope.weights
const namedIcon: LumenIconName = 'search'
const phoneCountry = getLumenPhoneCountry('US')

export function PackedConsumer(): ReactElement {
  const [enabled, setEnabled] = useState(false)
  const [name, setName] = useState('')
  const range: LumenDateRangeValue = { end: null, start: null }
  const [phone, setPhone] = useState<LumenPhoneNumber | null>(phoneCountry ? createEmptyLumenPhoneNumber(phoneCountry) : null)

  return (
    <LumenProvider scheme="light" definition={santi020kTheme} fonts="bundled">
      <LumenThemeScope definition={enabled ? paperTheme : classicTheme} scheme="dark">
        <LumenText variant="title">Preview</LumenText>
      </LumenThemeScope>
      <LumenThemeScope definition={luminousTheme} scheme="light">
        <LumenButton onPress={() => setEnabled(true)}>Pill action</LumenButton>
      </LumenThemeScope>
      <LumenThemeScope
        definition={enabled ? luminousTheme : { ...voltageTheme, typography: { ...voltageTheme.typography, androidFamily: 'inter_static' } }}
        scheme="dark"
      >
        <LumenText variant="title">Fonts {Object.keys(themeFonts).length} {manropeWeights[1]}</LumenText>
      </LumenThemeScope>
      <LumenThemeScope definition={{ ...signalTheme, typography: null }} scheme="light">
        <LumenButton onPress={() => setEnabled(false)}>System font</LumenButton>
      </LumenThemeScope>
      <LumenThemeScope definition={studioTheme} scheme={enabled ? 'dark' : 'light'}>
        <LumenButton onPress={() => setEnabled(studioFlatCards)}>Ink action</LumenButton>
      </LumenThemeScope>
      <LumenThemeScope definition={enabled ? auraTheme : { ...auraTheme, brandGradient: null }} scheme="dark">
        <LumenButton onPress={() => setEnabled(auraGradient.angle > 0)}>
          Gradient action {auraElevation} {geistWeights[0]}
        </LumenButton>
      </LumenThemeScope>
      <LumenSurface padding="md">
        <LumenText variant="title">Packed consumer {range.start?.toISOString()}</LumenText>
        <LumenTextField
          accessibilityLabel="Name"
          placeholder="Name"
          value={name}
          onChangeText={setName}
        />
        <LumenToggle label="Enabled" value={enabled} onValueChange={setEnabled} />
        <LumenButton onPress={() => setEnabled(true)}>Continue</LumenButton>
        <GraphicIcon icon={SearchGraphic} label="Search" />
        <GraphicIcon icon={LumenSearchIconGraphic} label="Canonical search" />
        <GraphicIcon icon={LumenBrandGithubIconGraphic} label="GitHub" />
        <NamedIcon name={namedIcon} label="Named search" />
        {phone ? <LumenPhoneInput label="Phone" value={phone} onValueChange={setPhone} /> : null}
        <FoundationButton onPress={() => setEnabled(false)}>Reset</FoundationButton>
      </LumenSurface>
    </LumenProvider>
  )
}
`
  )

  run(process.execPath, [join(consumerDirectory, 'node_modules', 'typescript', 'bin', 'tsc')], consumerDirectory)

  process.stdout.write(
    `Packed @santi020k/lumen-react-native@${sourceManifest.version} passed clean install, peer, ` +
      'contents, and strict TypeScript consumer checks.\n'
  )
} finally {
  await rm(temporaryRoot, { force: true, recursive: true })
}
