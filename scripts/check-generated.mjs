// Runs every offline generator in --check mode and reports all drift at once. Generators that read
// built package output (Dioxus fixtures, shadcn registry) run through their own check:* scripts.
// Use it before pushing after touching tokens, icons, registry data, or native catalogs.
// `pnpm run validate` remains the complete release gate.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

export const generatedChecks = [
  ['platform tokens', 'scripts/generate-platform-tokens.mjs'],
  ['platform fonts', 'scripts/generate-platform-fonts.mjs'],
  ['platform icons', 'scripts/generate-platform-icons.mjs'],
  ['web icons', 'scripts/generate-web-icons.mjs'],
  ['platform graphics', 'scripts/generate-platform-graphics.mjs'],
  ['phone flags', 'scripts/generate-phone-flags.mjs'],
  ['Swift phone metadata', 'scripts/generate-swift-phone-metadata.mjs'],
  ['world map data', 'scripts/generate-world-map-data.mjs'],
  ['critical web CSS', 'scripts/generate-critical-web-css.mjs'],
  ['component CSS', 'scripts/generate-component-css.mjs'],
  ['Dioxus CSS', 'scripts/generate-dioxus-css.mjs'],
  ['Dioxus icons', 'scripts/generate-dioxus-icons.mjs'],
  ['Dioxus docs', 'scripts/generate-dioxus-docs.mjs'],
  ['Dot globe', 'scripts/generate-dot-globe.mjs'],
  ['Dioxus dots', 'scripts/generate-dioxus-dots.mjs'],
  ['dot reference values', 'scripts/generate-dot-fixtures.mjs'],
  ['Dioxus illustrations', 'scripts/generate-dioxus-motion-illustrations.mjs'],
  ['Dioxus world map', 'scripts/generate-dioxus-data-world-map.mjs'],
  ['Dioxus phone metadata', 'scripts/generate-dioxus-pickers-phone.mjs'],
  ['Dioxus number formats', 'scripts/generate-dioxus-content-number-data.mjs'],
  ['Dioxus graphemes', 'scripts/generate-dioxus-inputs-graphemes.mjs'],
  ['GPUI theme', 'scripts/generate-gpui-theme.mjs'],
  ['GPUI icons', 'scripts/generate-gpui-icons.mjs'],
  ['GPUI version', 'scripts/sync-gpui-version.mjs'],
  ['ArkUI QR fixtures', 'packages/arkui/scripts/generate-qr-fixtures.mjs'],
  ['ArkUI examples', 'scripts/generate-arkui-examples.mjs'],
  ['native playground catalogs', 'scripts/generate-native-playground-catalogs.mjs'],
  ['native CLI registry', 'scripts/sync-native-cli-registry.mjs'],
  ['registry', 'scripts/sync-registry.mjs'],
  ['release manifest', 'scripts/generate-release-manifest.mjs'],
  ['Compose version', 'scripts/sync-compose-version.mjs'],
  ['Swift version', 'scripts/sync-swift-version.mjs'],
  ['plugin package', 'scripts/generate-plugin-package.mjs']
]

const run = ([name, script]) =>
  new Promise(resolve => {
    const started = performance.now()
    const child = spawn(process.execPath, [script, '--check'], { cwd: repositoryRoot })
    let output = ''

    child.stdout.on('data', chunk => {
      output += chunk
    })

    child.stderr.on('data', chunk => {
      output += chunk
    })

    child.on('close', code => {
      resolve({ code, name, output: output.trim(), seconds: (performance.now() - started) / 1000 })
    })
  })

const runAll = async (checks, concurrency) => {
  const results = []
  const queue = [...checks]

  const worker = async () => {
    for (let check = queue.shift(); check; check = queue.shift()) {
      const result = await run(check)

      results.push(result)

      process.stdout.write(`${result.code === 0 ? 'ok  ' : 'FAIL'} ${result.name} (${result.seconds.toFixed(1)}s)\n`)
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker))

  return results
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const concurrency = Math.max(1, Math.min(4, availableParallelism() - 1))
  const failures = (await runAll(generatedChecks, concurrency)).filter(result => result.code !== 0)

  for (const failure of failures) {
    process.stderr.write(`\n--- ${failure.name} ---\n${failure.output}\n`)
  }

  if (failures.length > 0) {
    process.stderr.write(`\n${failures.length} generated output check(s) failed. Run the matching generate:* script.\n`)

    process.exitCode = 1
  } else {
    process.stdout.write(`\nAll ${generatedChecks.length} generated outputs are current.\n`)
  }
}
