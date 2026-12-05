// Usage: node export-replicates.mjs <bench-root> <provenance.json> <run>…
// Writes ../replicate-results.json from each run's summarize-compare.mjs output (<bench-root>/<run>/results.json),
// and copies each session's app source and host verification into ../apps/replicates/<run>/.
// App source is copied unedited, apart from the Lumen tarball dependencies, which become ^<version>.
import fs from 'node:fs'
import path from 'node:path'

const [root, provenanceFile, ...runs] = process.argv.slice(2)
if (!root || !provenanceFile || runs.length === 0) {
  console.error('Usage: node export-replicates.mjs <bench-root> <provenance.json> <run>…')
  process.exit(1)
}
// Each run name becomes a folder this script deletes and rewrites, so accept only names like r1.
const invalidRun = runs.find(run => !/^r\d+$/u.test(run))
if (invalidRun !== undefined) {
  console.error(`Run names look like r1; got ${JSON.stringify(invalidRun)}.`)
  process.exit(1)
}
const out = path.join(path.dirname(new URL(import.meta.url).pathname), '..')
const apps = { build: 'fieldnote', grow: 'grow', ledger: 'ledger' }
// The same files the comparison round kept: app config and source, not installs, builds, lockfiles or agent setup.
const keep = ['index.html', 'package.json', 'components.json', 'postcss.config.cjs', 'tsconfig.json', 'vite.config.ts', 'src']
const tarball = /^file:\S*\/santi020k-[a-z-]+-(\d+\.\d+\.\d+)\.tgz$/u
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))

const replicates = {}
for (const run of runs) {
  const { arms } = read(path.join(root, run, 'results.json'))
  replicates[run] = arms
  const runOut = path.join(out, 'apps', 'replicates', run)
  fs.rmSync(runOut, { recursive: true, force: true })
  for (const arm of Object.keys(arms)) {
    for (const [phase, app] of Object.entries(apps)) {
      const from = path.join(root, run, arm, app)
      const to = path.join(runOut, arm, app)
      fs.mkdirSync(to, { recursive: true })
      for (const name of keep) {
        if (fs.existsSync(path.join(from, name))) fs.cpSync(path.join(from, name), path.join(to, name), { recursive: true })
      }
      const packageFile = path.join(to, 'package.json')
      const manifest = read(packageFile)
      for (const deps of [manifest.dependencies, manifest.devDependencies]) {
        for (const [name, spec] of Object.entries(deps ?? {})) {
          const match = tarball.exec(spec)
          if (match) deps[name] = `^${match[1]}`
        }
      }
      fs.writeFileSync(packageFile, `${JSON.stringify(manifest, null, 2)}\n`)
      fs.copyFileSync(path.join(root, run, `verify-${arm}-${phase}`, 'verify.json'), path.join(runOut, `verify-${arm}-${phase}.json`))
    }
  }
}
fs.writeFileSync(path.join(out, 'replicate-results.json'), `${JSON.stringify({ provenance: read(provenanceFile), replicates }, null, 2)}\n`)
console.log(`Exported ${runs.length} runs to ${path.relative(process.cwd(), out) || '.'}`)
